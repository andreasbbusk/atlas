import { dither, through } from "../lib/camera.wgsl"
import { noise, fbm } from "../lib/noise.wgsl"
import { atmosphere } from "./atmosphere.wgsl"
import { atlantic } from "./earth.wgsl"
import { moon } from "./moon.wgsl"
import { Params } from "./params.wgsl"
import { ringBand } from "./rings.wgsl"
import { rounded } from "./rounded.wgsl"
import { background } from "./sky.wgsl"
import { Frame, PI, frame, sphere, sunward } from "./sphere.wgsl"

// Everything seen from space: a world close by, its air and rings, and what lies beyond.

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var globe: texture_2d<f32>;
@group(0) @binding(2) var detail: texture_2d<f32>; // beside the Earth, the Moon
@group(0) @binding(3) var clouds: texture_2d<f32>;
@group(0) @binding(4) var cities: texture_2d<f32>;
@group(0) @binding(5) var rings: texture_2d<f32>;
@group(0) @binding(6) var region: texture_2d<f32>; // Mars around Jezero crater, 24 degrees across. Beside the Earth, the heights of the Moon
@group(0) @binding(7) var sky: texture_2d<f32>;
@group(0) @binding(8) var nearby: texture_2d<f32>; // and 4 degrees across. Beside the Earth, a photograph of the Atlantic
@group(0) @binding(9) var smooth_sampler: sampler;

// Fast spin flattens the big planets. The scene is stretched until such a world is a sphere again.
fn stretch(v: vec3f) -> vec3f {
  let id = i32(params.id);
  let height = select(select(select(1.,.98,id > 6),.935,id == 5),.902,id == 6);
  return v+params.axis.xyz*dot(v,params.axis.xyz)*(1./height-1.);
}
fn relief(n: vec3f, st: vec2f, lod: f32) -> f32 {
  return rounded(detail,smooth_sampler,st,lod)*.05+fbm(n*110.,3)*.0014;
}
// Sharper views laid over the globe where the story lands. Each holds how much lighter or
// darker a spot is than its surroundings, so the globe keeps its own colours.
fn inset(map: texture_2d<f32>, st: vec2f, degrees: f32, footprint: f32) -> vec2f {
  let uv = (st-vec2f(.5+77.4508/360.,.5-18.4447/180.))*vec2f(360.,180.)/degrees+.5;
  let edge = min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
  if (edge <= 0.) { return vec2f(1.,0.); }
  let k = smoothstep(0.,.18,edge);
  let texel = degrees/57.3/2048.;
  let v = textureSampleLevel(map,smooth_sampler,uv,max(0.,log2(footprint/texel))).r*2.;
  return vec2f(mix(1.,v,k),k);
}

fn shade(id: i32, n: vec3f, f: Frame, lon: f32, d: vec3f, t: f32, height: f32) -> vec3f {
  let local = vec3f(dot(n,f.east),dot(n,f.north),dot(n,f.face));
  var st = vec2f(lon+atan2(local.x,local.z)/(2.*PI),.5-asin(clamp(local.y,-1.,1.))/PI);
  let view = max(dot(n,-d),0.);
  let footprint = params.camera.eye.w*t/max(view,.12);
  let lod = max(0.,log2(footprint*f32(textureDimensions(globe).x)/(2.*PI)));
  let sun = sunward;
  let east = normalize(cross(f.north,n)+vec3f(1e-5));
  let up = cross(n,east);
  var albedo = textureSampleLevel(globe,smooth_sampler,st,lod).rgb;
  albedo = pow(albedo,vec3f(1.8));
  var normal = n;
  let close = 1.-smoothstep(.004,.02,footprint);
  if (id == 4) {
    let wide = inset(region,st,24.,footprint);
    let fine = inset(nearby,st,4.,footprint);
    albedo *= wide.x*fine.x;
    // Real slopes catch real light: tilt the normal by the relief.
    let e = max(footprint*.9,.0007);
    let h0 = relief(local,st,lod);
    let le = vec3f(dot(east,f.east),dot(east,f.north),dot(east,f.face));
    let lu = vec3f(dot(up,f.east),dot(up,f.north),dot(up,f.face));
    let step = e/(2.*PI);
    let hx = relief(normalize(local+le*e),st+vec2f(step/max(.05,sqrt(1.-local.y*local.y)),0.),lod);
    let hy = relief(normalize(local+lu*e),st-vec2f(0.,step*2.),lod);
    // The insets are photographs: their slopes are lit already.
    let strength = .58*(1.-.85*wide.y);
    normal = normalize(n-strength*(east*(hx-h0)+up*(hy-h0))/e);
  }
  if (id == 6) {
    // Belts finer than the map, sheared into waves where neighbours slide past each other.
    let wave = local.y+.0035*(noise(vec3f(local.x*13.+params.elapsed*.01,local.y*60.,local.z*13.))-.5);
    let belts = (noise(vec3f(wave*46.,1.,2.))-.5)*.16+(noise(vec3f(wave*150.,5.,2.))-.5)*.10+(noise(vec3f(wave*420.,7.,1.))-.5)*.07*close;
    let warm = noise(vec3f(wave*19.,3.,8.))-.5;
    albedo = pow(albedo,vec3f(1.25))*(1.+belts)*vec3f(1.24+.10*warm,1.08,.84-.12*warm)*1.12;
  }

  let raw = dot(n,sun);
  var diffuse = max(dot(normal,sun),0.)*smoothstep(-.03,.1,raw);
  var emission = vec3f(0);
  var gloss = 0.;
  if (id == 2) {
    let drift = vec2f(.0011*params.elapsed,0.);
    let billow = vec2f(noise(vec3f(st*vec2f(60.,40.),params.elapsed*.03)),noise(vec3f(st*vec2f(60.,40.),9.)))-.5;
    let veil = pow(textureSampleLevel(detail,smooth_sampler,st+drift+billow*.004,max(0.,lod-1.)).rgb,vec3f(2.1))*vec3f(1.05,1.,.86);
    albedo = mix(vec3f(dot(veil,vec3f(.35,.5,.15))),veil,.72)*1.02;
  }
  let cells = close*(1.-smoothstep(.12,.8,height));
  if (id == 2 && cells > 0.) {
    // Closer than the photographs go: cells of cloud, lit from the side, sheared by the wind.
    let q = vec3f(local.x*38.,local.y*64.,local.z*38.);
    let warp = noise(q*.3+params.elapsed*.02)*1.1;
    let low = vec3f(dot(sun-n*raw,f.east),dot(sun-n*raw,f.north),dot(sun-n*raw,f.face));
    let step = vec3f(low.x*38.,low.y*64.,low.z*38.)*.012;
    let here = fbm(q+warp,5);
    albedo *= 1.+cells*((here-.47)*.32+clamp((here-fbm(q+step+warp,5))*.75,-.16,.16));
  }
  if (id == 2) {
    // Take on the paler, softer look the clouds have from just above them.
    albedo = mix(albedo,vec3f(1.42,1.25,.92),.75*(1.-smoothstep(.12,.9,height)));
  }
  if (id == 4) {
    albedo = mix(vec3f(dot(albedo,vec3f(.4,.45,.15))),albedo,.52)*vec3f(1.30,1.09,.66);
    // Close in, take on the colours the crater has from the ground, through the same dust.
    let photo = .44*inset(region,st,24.,footprint).x*inset(nearby,st,4.,footprint).x;
    let dust = mix(vec3f(.085,.05,.036),vec3f(.58,.315,.175),smoothstep(.05,.92,photo));
    albedo = mix(albedo,(dust*2.1)*.8+vec3f(.2,.145,.095),1.-smoothstep(log(.03),log(1.6),log(height)));
  }
  if (id == 3) {
    let swirl = vec2f(noise(vec3f(st*vec2f(160.,90.),params.elapsed*.02)),noise(vec3f(st*vec2f(160.,90.),4.)))-.5;
    let cst = st+vec2f(.0002*params.elapsed,0.)+swirl*.0016;
    let sunward = vec2f(dot(sun,east),-dot(sun,up)*2.)*.0016;
    var cloud = textureSampleLevel(clouds,smooth_sampler,cst,lod).r;
    cloud = clamp(cloud*(1.+(fbm(local*170.,3)-.44)*1.1*close),0.,1.);
    let shadow = textureSampleLevel(clouds,smooth_sampler,cst+sunward,lod+.6).r;
    let ocean = smoothstep(.0,.06,albedo.b-albedo.r);
    let swell = vec3f(noise(local*500.+params.elapsed*.4),noise(local*500.-params.elapsed*.3),0.)-.5;
    let wave = normalize(n+(east*swell.x+up*swell.y)*.07*close);
    let land = albedo;
    let bright = dot(land,vec3f(.3,.5,.2));
    albedo = mix(mix(vec3f(bright),land,.86)*vec3f(1.22,1.14,1.02),vec3f(.004,.015,.038)+land*.10,ocean*.86);
    gloss = ocean*(1.-cloud)*(pow(max(dot(wave,normalize(sun-d)),0.),110.)*.045+pow(max(dot(n,normalize(sun-d)),0.),20.)*.022);
    cloud = min(1.,smoothstep(.06,.95,cloud)*1.05);
    albedo = mix(albedo*(1.-.55*shadow*(1.-cloud)),vec3f(.86,.89,.93),cloud);
    // Where the story starts and ends, one day of it as a satellite saw it.
    let toSun = vec2f(dot(sun,east)/max(.2,sqrt(1.-local.y*local.y)),-dot(sun,up))/max(raw,.25);
    let day = atlantic(nearby,smooth_sampler,st,toSun,footprint);
    albedo = mix(albedo,day.ground,day.shown);
    cloud = mix(cloud,day.cloud,day.shown);
    gloss *= 1.-cloud;
    let dark = 1.-smoothstep(-.14,.05,raw);
    var night = textureSampleLevel(cities,smooth_sampler,st,max(0.,lod-1.)).rgb;
    // The photograph shows moonlit ice in blue. Only what is warmer than that is a lamp.
    night *= smoothstep(-.03,.03,night.r-night.b);
    night = pow(night,vec3f(1.7))*vec3f(2.7,1.95,1.25);
    let sparkle = .55+.9*noise(local*900.);
    // Lamps are a million times fainter than daylight. They show only while the Sun is out of sight, as in
    // every photograph.
    let eyes = normalize(params.camera.eye.xyz);
    let hidden = 1.-smoothstep(-.80,-.66,dot(eyes,sun));
    emission += night*mix(1.,sparkle,close)*dark*(1.-cloud*.72)*hidden;
  }
  if (id == 6) {
    let mu = dot(sun,f.north);
    let s = -dot(n,f.north)/select(mu,.0001,abs(mu)<.0001);
    if (s > 0.) { diffuse *= 1.-.9*ringBand(rings,smooth_sampler,length(n+s*sun),.002).a; }
    // Sunlight scattered by the rings fills in the night side.
    emission += albedo*vec3f(1.,.86,.62)*.016*smoothstep(-.9,.4,dot(n,f.north)*sign(mu)+.3);
  }
  // Ground keeps a trace of starlight, and Earth's sky still glows past sunset. Limbs of deep atmospheres darken.
  let deep = id == 2 || id > 4;
  let limb = select(1.,.62+.38*pow(view,.4),deep);
  let gain = select(1.05,1.2,id == 3);
  let dusk = select(vec3f(.0016,.0022,.0042),vec3f(.009,.019,.034)+vec3f(.010,.026,.060)*pow(smoothstep(-.34,.06,raw),3.),id == 3);
  return (albedo*diffuse*gain+vec3f(1.,.94,.82)*gloss*4.*smoothstep(0.,.1,raw))*limb+albedo*dusk+emission;
}

@fragment fn fs_main(@location(0) uv: vec2f, @builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let look = through(params.camera,uv);
  let o = stretch(params.camera.eye.xyz);
  let long = length(stretch(look));
  let d = stretch(look)/long;
  sunward = normalize(stretch(params.sun.xyz));
  let jitter = dither(params.camera,pixel.xy);
  let id = i32(params.id);
  let f = frame(params.axis.xyz);
  var color = vec3f(0.);
  var near = 1e9;
  // From very far away a world is only its point of light.
  let here = dot(o,o) < 9e8;
  let ball = sphere(o,d,1.);
  if (here && ball.x < ball.y && ball.x > 0.) {
    near = ball.x;
    color = shade(id,normalize(o+d*ball.x),f,params.axis.w,d,ball.x,max(length(o)-1.,1e-4));
  } else { color = background(params,sky,smooth_sampler,look); }
  if (!here) { return vec4f(max(color,vec3f(0)),6e4); }
  if (id == 3) {
    let far = sphere(o-params.moon.xyz,d,params.moon.w);
    if (far.x < far.y && far.x > 0. && far.x < near) {
      near = far.x;
      color = moon(detail,region,smooth_sampler,params.moon,params.camera.eye.w,normalize(o+d*near-params.moon.xyz),d,near);
    }
  }
  var shell = atmosphere(o,d,near,id,jitter,14);
  // The air is drawn ten times too deep so that its edge shows. Looking down through it, take that back.
  if (id == 3 && here && near == ball.x) { shell.light *= mix(1.,.34,smoothstep(.12,.6,-dot(normalize(o+d*near),d))); }
  color = color*shell.through+shell.light;

  // Rings. In transmitted light, thin bands glow and dense ones go dark.
  if (id == 6) {
    let slope = dot(d,f.north);
    let t = -dot(o,f.north)/select(slope,1e-5,abs(slope)<1e-5);
    if (t > 0. && t < near) {
      let p = o+d*t;
      let r = length(p);
      let lod = params.camera.eye.w*t/max(abs(slope),.03);
      var band = ringBand(rings,smooth_sampler,r,lod);
      let sun = sunward;
      let mu = abs(dot(sun,f.north));
      let behind = slope*dot(sun,f.north) > 0.;
      let depth = -log(1.-band.a);
      let forward = pow(max(dot(d,sun),0.),6.);
      let reflect = (1.-exp(-2.6*depth))*(.55+.5*mu)*1.3;
      let filtered = 2.*depth*exp(-1.9*depth)*(.35+3.*forward);
      let b = dot(p,sun);
      let shade = select(smoothstep(.975,1.02,length(p-b*sun)),1.,b>0.);
      var glow = mix(vec3f(dot(band.rgb,vec3f(.33))),band.rgb,.6)*select(vec3f(1.12,1.,.82),vec3f(1.18,.98,.70),behind)*select(reflect,filtered,behind)*(shade+.012);
      color = mix(color,glow,select(band.a,band.a*.92,behind));
      if (band.a > .3) { near = t; }
    }
  }
  return vec4f(max(color,vec3f(0)),min(near/long,6e4));
}
