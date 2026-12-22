import { Camera, dither, through } from "../lib/camera.wgsl"
import { receive } from "../lib/shadow.wgsl"
import { dust, sky, young } from "./air.wgsl"
import { puffs } from "./dust.wgsl"
import { beneath, beside, reached } from "./route.wgsl"
import { noise } from "../lib/noise.wgsl"
import { SUN } from "./sun.wgsl"

// Jezero crater on Mars, from the maps NASA and USGS made to land there. One unit is a hundred
// metres, x is east, z is north, and the origin is the rock Perseverance found in the river
// valley. Heights are true to scale.
struct Params {
  camera: Camera,
  elapsed: f32,
  water: f32, // height of the lake
  air: f32, // how much of its first air is back
  cover: f32, // how much of the picture is the ground's
  rover: vec4f, // where it is, reach of its shadow map
  route: vec4f, // where it stops, x and z, and its heading there as a unit vector
  field: vec4f, // centre of the wide shadow map, and its reach
  act: f32, // dust off the wheels
}
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var crater: texture_2d<f32>; // height, slopes: 41 km across
@group(0) @binding(2) var delta: texture_2d<f32>; // the same, finer: 10 km across
@group(0) @binding(3) var crater_photo: texture_2d<f32>;
@group(0) @binding(4) var delta_photo: texture_2d<f32>;
@group(0) @binding(5) var tile: texture_2d<f32>;
@group(0) @binding(6) var sand: texture_2d<f32>; // scanned gravel and sand, for what is too small for a satellite
@group(0) @binding(7) var tone: texture_2d<f32>;
@group(0) @binding(8) var clamped: sampler;
@group(0) @binding(9) var wrapped: sampler;
@group(0) @binding(10) var nearby: texture_2d<f32>; // 237 km across: lighter and darker than its surroundings
@group(0) @binding(11) var under: texture_2d<f32>; // the view from space, while one gives way to the other
@group(0) @binding(12) var machine: texture_2d<f32>;
@group(0) @binding(13) var shadow: texture_2d<f32>;
@group(0) @binding(14) var wide_shadow: texture_2d<f32>;

fn wideUv(p: vec2f) -> vec2f { return vec2f(p.x+170.9,241.76-p.y)/409.6; }
fn fineUv(p: vec2f) -> vec2f { return vec2f(p.x+10.34,57.55-p.y)/102.4; }
fn inside(uv: vec2f) -> f32 {
  return smoothstep(0.,.08,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
}
// The wide map lets go of its surroundings slowly, or its outline would show from high up.
fn edge(uv: vec2f) -> f32 { return smoothstep(0.,.3,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y))); }
fn land(p: vec2f) -> vec3f { // height, slopes
  let uv = fineUv(p);
  let k = inside(uv);
  if (k >= 1.) { return textureSampleLevel(delta,clamped,uv,0.).rgb; }
  let wide = wideUv(p);
  let far = mix(vec3f(1.,0.,0.),textureSampleLevel(crater,clamped,wide,0.).rgb,edge(wide));
  if (k <= 0.) { return far; }
  return mix(far,textureSampleLevel(delta,clamped,uv,0.).rgb,k);
}
fn soft(uv: vec2f) -> vec3f { return textureSampleLevel(tile,wrapped,uv,0.).rgb; }

// Wheels press the sand down and push a little of it aside.
fn rut(p: vec2f) -> f32 {
  let s = beside(params.route,p);
  let off = abs(abs(s.y)-.0112)+(soft(p*21.).r-.45)*.0007;
  let run = smoothstep(.0002,-.0002,s.x-reached(params.route,params.rover.xyz)-.0106)*smoothstep(-.9,-.4,s.x);
  if (off > .0045 || run <= 0.) { return 0.; }
  let press = smoothstep(.0020,.0014,off);
  // Its cleats are curved bars, a hand apart.
  let bar = smoothstep(.2,.8,.5+.5*sin((s.x+abs(off)*.22)*12000.));
  return run*(press*(-.00011-.00007*bar)+.00007*smoothstep(.0013,.0022,off)*smoothstep(.0042,.0024,off));
}
// Wind draws the sand into low ripples: sharp crests, wandering, dying out in patches.
fn ripple(p: vec2f) -> f32 {
  let drift = soft(p*2.3);
  let warp = (drift.r-.45)*34.+(soft(p*9.7).g-.45)*7.;
  let c = p.x*790.+p.y*1330.+warp*3.;
  let crest = 1.-abs(sin(c*.5));
  let laid = smoothstep(.40,.56,drift.b+.25*(soft(p*.7).g-.45));
  return (pow(crest,1.6)*.00021)*laid;
}
fn grains(p: vec2f, footprint: f32) -> f32 {
  return (textureSampleLevel(sand,wrapped,p/.024,max(0.,log2(footprint*2048./.024))).b-.3)*.00016;
}
fn shape(p: vec2f) -> f32 { // sand as the wind and the wheels left it
  let s = beside(params.route,p);
  // Nothing stands up in the tracks.
  let kept = max(smoothstep(.0020,.0034,abs(abs(s.y)-.0112)),step(reached(params.route,params.rover.xyz)+.0106,s.x));
  return ripple(p)*kept+rut(p);
}
fn bump(p: vec2f, t: f32) -> f32 {
  if (t > 2.) { return 0.; }
  let h = (shape(p)+grains(p,params.camera.eye.w*t))*(1.-smoothstep(1.,2.,t));
  return h;
}

fn tone_of(photo: f32) -> vec3f { return mix(vec3f(.085,.05,.036),vec3f(.58,.315,.175),smoothstep(.05,.92,photo)); }
struct Ground { color: vec3f, height: f32 }
fn ground(p: vec3f, d: vec3f, t: f32) -> Ground {
  let here = land(p.xz);
  let footprint = params.camera.eye.w*t;
  let uv = fineUv(p.xz);
  let k = inside(uv);
  let far = textureSampleLevel(crater_photo,clamped,wideUv(p.xz),max(0.,log2(footprint/.2))).r;
  // Past the crater's own map: the wider survey, around the same middle tone.
  let around = vec2f((p.x-82.2)/2249.,-(p.z+30.9)/2371.)+.5;
  let mean = textureSampleLevel(crater_photo,clamped,vec2f(.5),9.).r;
  let outer = mean*(textureSampleLevel(nearby,clamped,around,max(0.,log2(footprint/1.16))).r*2.);
  let near = textureSampleLevel(delta_photo,clamped,uv,max(0.,log2(footprint/.025))).r;
  var photo = mix(mix(outer,far,edge(wideUv(p.xz))),near,k);
  var slope = here.yz;
  // Below what the satellite could see, the crater's own ground stands in at a seventh of
  // its size: the same dunes and broken rock. Mirrored, so its edges always meet.
  let mid = 1.-smoothstep(.008,.05,footprint);
  if (mid > 0.) {
    let m = 1.-abs(fract(uv*3.65+.21)*2.-1.);
    let level = max(0.,log2(footprint/.0034));
    photo += (textureSampleLevel(delta_photo,clamped,m,level).r-textureSampleLevel(delta_photo,clamped,m,6.).r)*.55*mid;
    slope += textureSampleLevel(delta,clamped,m,0.).yz*vec2f(sign(.5-fract(uv.x*3.65+.21)),sign(.5-fract(uv.y*3.65+.21)))*.7*mid;
  }
  // Beyond the sharpest survey the wide one goes soft, so its neighbour's ground fills in.
  let bare = (1.-k)*(1.-smoothstep(.10,.45,footprint));
  if (bare > 0.) {
    let m = 1.-abs(fract(vec2f(.8*uv.x-.6*uv.y,.6*uv.x+.8*uv.y)*.83+.13)*2.-1.);
    let level = max(0.,log2(footprint/.032));
    photo += (textureSampleLevel(delta_photo,clamped,m,level).r-textureSampleLevel(delta_photo,clamped,m,6.).r)*.6*bare;
  }
  let beyond = (1.-edge(wideUv(p.xz)))*(1.-smoothstep(1.2,3.5,footprint))+bare*.5;
  if (beyond > 0.) {
    let m = 1.-abs(fract(vec2f(.6*uv.x+.8*uv.y,-.8*uv.x+.6*uv.y)*.19+.31)*2.-1.);
    let level = max(0.,log2(footprint/.14));
    photo += (textureSampleLevel(delta_photo,clamped,m,level).r-textureSampleLevel(delta_photo,clamped,m,7.).r)*.55*beyond;
  }
  // And once more, a seventh of that, turned so the two never line up.
  let close = 1.-smoothstep(.0015,.014,footprint);
  let hand = 1.-smoothstep(.00012,.0016,footprint);
  if (close > 0. && hand < 1.) {
    let q = vec2f(.8*uv.x-.6*uv.y,.6*uv.x+.8*uv.y)*23.7+.37;
    let m = 1.-abs(fract(q)*2.-1.);
    let level = max(0.,log2(footprint/.00053));
    photo += (textureSampleLevel(delta_photo,clamped,m,level).r-textureSampleLevel(delta_photo,clamped,m,6.).r)*.42*close*(1.-hand);
  }
  // Within a few hundred metres, the sand the camera stands on.
  var shut = 1.;
  if (hand > 0.) {
    let q = vec2f(.8*p.x-.6*p.z,.6*p.x+.8*p.z);
    let fine = max(0.,log2(footprint*2048./.024));
    let broad = max(0.,log2(footprint*2048./.083));
    let a = textureSampleLevel(sand,wrapped,p.xz/.024,fine);
    let b = textureSampleLevel(sand,wrapped,q/.083,broad);
    let seen = textureSampleLevel(tone,wrapped,p.xz/.024,max(0.,fine-1.)).rg;
    let wide = textureSampleLevel(tone,wrapped,q/.083,max(0.,broad-1.)).rg;
    let e = max(footprint,.00004);
    let here_shape = shape(p.xz);
    let lay = vec2f(shape(p.xz+vec2f(e,0.))-here_shape,shape(p.xz+vec2f(0.,e))-here_shape)/e;
    let track = smoothstep(.0021,.0013,abs(abs(beside(params.route,p.xz).y)-.0112))*step(beside(params.route,p.xz).x,reached(params.route,params.rover.xyz)+.0106);
    // Coarse grains gather in some places and sift out in others.
    let coarse = smoothstep(.36,.60,soft(p.xz*4.1).g+.3*(soft(p.xz*31.).b-.45))*(1.-.7*track);
    slope = mix(slope,slope*.30+lay-(a.xy*2.-1.)*vec2f(1.,-1.)*mix(.22,.85,coarse)-(b.xy*2.-1.)*vec2f(1.,-1.)*mix(.1,.5,coarse),hand);
    shut = mix(1.,mix(1.,seen.y,.5+.5*coarse)*mix(1.,wide.y,.4),hand);
    let crest = clamp(here_shape*2600.,-.3,.5);
    photo = mix(photo,.47+(seen.x-.46)*mix(.35,.85,coarse)+(wide.x-.46)*mix(.2,.5,coarse)+(photo-.45)*.40+crest*.10-track*.055+(soft(p.xz*1.3).r-.45)*.16,hand);
  }
  let n = normalize(vec3f(-slope.x,1.,-slope.y));
  // The photographs carry their own shadows, so the light only leans on them.
  let sun = max(dot(n,SUN),0.);
  let color = tone_of(photo)*(mix(vec3f(1.75,1.6,1.42),vec3f(1.72,1.68,1.62),young)*sun*mix(.5,1.,shut)+mix(vec3f(.30,.215,.155),vec3f(.24,.29,.37),young)*(.6+.4*n.y)*shut);
  return Ground(color,here.x);
}

// A ray over the terrain. Nothing here is steep, so long strides are safe.
fn trace(o: vec3f, d: vec3f, first: f32, steps: i32, reach: f32) -> f32 {
  var t = first;
  if (o.y > 11.) { t = max(t,(11.-o.y)/min(d.y,-1e-4)*step(d.y,0.)); }
  var last = t;
  let low = o.y-land(o.xz).x < 2. && first < .1;
  for (var i = 0; i < steps; i++) {
    let p = o+d*t;
    var gap = p.y-land(p.xz).x;
    // Sand stands less than five centimetres tall: only look at its shape from close above it.
    if (low && t < 2.) { if (gap < .0012) { gap -= bump(p.xz,t); } else { gap -= .0005; } }
    if (gap < select(.0007,.00025,low && t < 2.)*t) {
      var a = last;
      var b = t;
      for (var j = 0; j < 9; j++) {
        let m = .5*(a+b);
        let q = o+d*m;
        if (q.y < land(q.xz).x+select(0.,bump(q.xz,m),low)) { b = m; } else { a = m; }
      }
      return b;
    }
    last = t;
    t += select(max(gap*mix(1.2,.8,abs(d.y)),.015*t),max(gap*.7,mix(.0045,.013,smoothstep(.1,.8,t))*t),low && t < 4.);
    // Looking down, there is ground however far off. The dust hides it.
    if (t > reach || (d.y > 0. && p.y > 11.)) { return select(-1.,t,d.y < 0.); }
  }
  // Out of steps: still skimming the ground, also where it rises.
  let end = o+d*t;
  return select(-1.,t,d.y < .01 || end.y-land(end.xz).x < .05*t);
}

@fragment fn fs_main(@location(0) uv: vec2f, @builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let d = through(params.camera,uv);
  let o = params.camera.eye.xyz;
  young = params.air;
  let reach = 330.+o.y*9.;
  let jitter = dither(params.camera,pixel.xy);
  var color = sky(d,o.y);
  var t = -1.;
  if (d.y < .12 || o.y < 1.) { t = trace(o,d,.004,240,reach); }
  let wet = params.water > -2.45;
  let flat = (params.water-o.y)/min(d.y,-1e-5);
  let lake = wet && d.y < 0. && (t < 0. || flat < t) && flat < reach && params.water > land((o+d*flat).xz).x;
  if (t > 0.) {
    let p = o+d*t;
    let g = ground(p,d,t);
    color = g.color;
    // A ridge between here and the Sun puts this in shadow.
    var open = 1.;
    var s = .25;
    for (var i = 0; i < 9; i++) {
      let q = vec3f(p.x,g.height,p.z)+SUN*s;
      open = min(open,(q.y-land(q.xz).x)/s*9.+.9);
      s *= 1.75;
    }
    var sky_seen = 1.;
    if (t < 6.) {
      let top = vec3f(p.x,g.height+bump(p.xz,t),p.z);
      let close = (top-params.rover.xyz)/params.rover.w;
      if (max(abs(close.x),abs(close.z)) < .7) {
        open = min(open,receive(shadow,clamped,close,SUN,jitter,.0014,.0016));
        sky_seen = beneath(params.route,params.rover.xyz,p.xz);
      } else { open = min(open,receive(wide_shadow,clamped,(top-params.field.xyz)/params.field.w,SUN,jitter,.0007,.0007)); }
    }
    color *= mix(vec3f(.22,.19,.18),vec3f(1.),clamp(open,0.,1.))*sky_seen;
    if (wet) {
      // Damp ground is darker just above the waterline, and the river still runs to the lake.
      let above = g.height-params.water;
      color *= mix(.5,1.,smoothstep(.0,.10,above+.05*soft(p.xz*.5).b));
    }
  }
  if (lake) {
    let p = o+d*flat;
    let bottom = land(p.xz).x;
    let through = select(9.,max(t-flat,0.),t > 0.);
    // Two sets of ripples cross. They flatten out before they turn to noise.
    let calm = 1./(1.+flat*params.camera.eye.w*260.);
    let drift = params.elapsed*.006;
    let a = soft(p.xz*.9+vec2f(drift,drift*.4))-soft(p.xz*.9+vec2f(drift+.004,drift*.4+.003));
    let b = soft(p.xz*3.7-vec2f(drift*1.6,-drift))-soft(p.xz*3.7-vec2f(drift*1.6-.004,-drift+.003));
    let n = normalize(vec3f((a.b+b.b*.6)*1.1*calm,1.,(a.g*1.4+b.b*.5)*1.1*calm));
    let bounce = reflect(d,n);
    let up = vec3f(bounce.x,abs(bounce.y),bounce.z);
    var mirror = sky(up,0.);
    let shore = trace(vec3f(p.x,params.water+.01,p.z),up,.3,26,120.);
    if (shore > 0.) {
      let q = vec3f(p.x,params.water,p.z)+up*shore;
      mirror = mix(sky(up,0.),vec3f(.30,.17,.10)*(.5+land(q.xz).x*.06),exp(-shore*.0045));
    }
    // Each wave mirrors the Sun when it tilts just right. Counting how many do gives the glitter.
    let half = normalize(SUN-d);
    let tilt = half.xz/half.y-n.xz/n.y;
    let sparkle = .25+1.5*pow(max(a.r*30.+b.g*22.+.5,0.),2.)*calm+.75*(1.-calm);
    // From far off single waves are too small to see, but wind still draws streaks of rough and calm water.
    let px = flat*params.camera.eye.w;
    let q = vec2f(.8*p.x-.6*p.z,(.6*p.x+.8*p.z)*.35);
    let wind = .15+1.7*smoothstep(.30,.75,noise(vec3f(q*.22,drift*6.))*.6+noise(vec3f(q*1.1,drift*14.))*.4);
    let flecks = pow(noise(vec3f(p.xz/max(px*2.2,.02),params.elapsed*.9)),4.)*7.;
    let glint = (exp(-dot(tilt,tilt)/.0035)*7.+exp(-dot(tilt,tilt)/.018)*2.6)*sparkle*wind*mix(flecks,1.,.25);
    // River silt keeps the shallows brown. The deep water turns dark and green.
    let deep = max(params.water-bottom,0.);
    let silt = mix(vec3f(.13,.115,.070),vec3f(.006,.040,.072),smoothstep(.0,.75,deep));
    let seen = exp(-vec3f(5.5,3.4,3.)*(through*.35+deep));
    let fresnel = .02+.98*pow(1.-max(dot(n,-d),0.),5.);
    color = mix(color*seen+silt*(1.-seen),mirror+vec3f(1.,.93,.82)*glint,clamp(fresnel,0.,1.));
    // Its edge breaks white while it comes in, and hardly at all once it lies still.
    let front = smoothstep(.075,.0,deep+.05*(soft(p.xz*.35+drift).b-.45))*smoothstep(.25,.6,soft(p.xz*1.7-drift).r);
    color = mix(color,vec3f(.78,.80,.80),front*(.12+.75*clamp(4.*params.air*(1.-params.air),0.,1.)));
    t = flat;
  }
  let thing = textureLoad(machine,vec2i(pixel.xy),0);
  // Rocks stand still. The rover carries a minus sign.
  let there = abs(thing.a) > 0. && (t < 0. || abs(thing.a) < t);
  let shown = there && thing.a < 0.;
  if (there) {
    // Sand banks up against a stone, so the two meet softly.
    let buried = select(1.,smoothstep(0.,.0003,t-abs(thing.a)),t > 0. && t < 1. && !shown);
    t = abs(thing.a);
    color = mix(color,thing.rgb,buried);
  }
  if (t > 0.) { 
    // Standing on the ground, what lies far below the horizon keeps a little of its own colour.
    let low = (1.-smoothstep(-.012,.004,d.y))*(1.-smoothstep(.3,3.,o.y));
    color = mix(sky(vec3f(d.x,max(d.y,.01),d.z),0.)*mix(mix(vec3f(.92,.9,.88),vec3f(1.),min(young*4.,1.)),vec3f(.66,.60,.55),low),color,dust(o.y,d.y,t)*(1.-min(young*4.,1.)*smoothstep(reach*.35,reach*.92,t)));
  }
  let clear = select(1e4,t,t > 0.);
  let lit = vec3f(.80,.53,.33)*(.75+.7*pow(max(dot(d,SUN),0.),3.));
  color = mix(color,lit,puffs(params.rover.xyz,params.route,params.act,params.elapsed,o,d,clear)*.8);
  let above = textureLoad(under,vec2i(pixel.xy),0).rgb;
  return vec4f(mix(above,max(color,vec3f(0.)),params.cover),select(select(6e4,t,t > 0.),-t,shown));
}
