struct Params {
  first: vec4f, second: vec4f, moon: vec4f, // projected centre, radius, sun angle
  bodies: vec2f, aspect: f32, travel: f32,
  spin: f32, tilt: f32, focus: f32,
}
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var globe: texture_2d<f32>;
@group(0) @binding(2) var clouds: texture_2d<f32>;
@group(0) @binding(3) var cities: texture_2d<f32>;
@group(0) @binding(4) var rings: texture_2d<f32>;
@group(0) @binding(7) var europa: texture_2d<f32>;
@group(0) @binding(8) var enceladus: texture_2d<f32>;
@group(0) @binding(6) var neighbor: texture_2d<f32>;
@group(0) @binding(5) var linearSampler: sampler;

fn turn(p: vec2f, a: f32) -> vec2f {
  return vec2f(p.x*cos(a)-p.y*sin(a), p.x*sin(a)+p.y*cos(a));
}

fn ring(r: f32) -> vec4f {
  let u = (r - 1.15) / 1.18;
  if (u < 0 || u > 1) { return vec4f(0); }
  return textureSampleLevel(rings, linearSampler, vec2f(u,0.5), 0);
}

fn planet(uv: vec2f, mark: vec4f, id: i32, surfaceMap: texture_2d<f32>) -> vec4f {
  if (mark.z < .0005) { return vec4f(0); }
  let saturn = id == 6;
  let sun = id == 0;
  let hues = array<vec3f,11>(
    vec3f(1,.34,.045), vec3f(.52,.5,.5), vec3f(1,.53,.12),
    vec3f(.19,.57,1), vec3f(1,.39,.19), vec3f(1,.76,.53),
    vec3f(1,.81,.56), vec3f(.42,.93,1), vec3f(.19,.42,1), vec3f(.82,.71,.55), vec3f(.7,.82,.95));
  let hue = hues[id];
  let p = (uv-mark.xy)*vec2f(params.aspect,-1)/mark.z;
  if (dot(p,p) > select(2.9,5.5,saturn)) { return vec4f(0); }
  let r = length(p);
  let light = normalize(vec3f(mix(.83,-.63,smoothstep(.35,.8,mark.x)),.72,mark.w));
  let edge = smoothstep(-.72,.92,dot(p,light.xy));
  let haze = select(select(.03,select(1.,.55,id>4),id!=1 && id<9)*edge,1.,sun);
  let d = abs(1.-r);
  let glow = hue * haze * (.85*exp(-d*80.) + .33*exp(-d*17.) + .085*exp(-d*7.));
  var result = vec4f(glow,max(glow.r,max(glow.g,glow.b)));
  let pitch = clamp(.225+params.tilt,.09,.92);
  let axis = vec3f(turn(vec2f(0,cos(pitch)),.406),sin(pitch));
  let z = sqrt(max(0.,1.-r*r));
  if (r <= 1.) {
    let n = vec3f(p,z);
    let xy = turn(p,select(select(.18,1.43,id==7),-.406,saturn));
    let yz = turn(vec2f(xy.y,z),select(params.tilt,pitch,saturn));
    let st = vec2f(.5+atan2(xy.x,yz.y)/6.283185-params.spin-params.travel*.071,.5-asin(clamp(yz.x,-1.,1.))/3.141593);
    var albedo = textureSampleLevel(surfaceMap,linearSampler,st,0).rgb;
    if (id>=9) {
      // The spacecraft mosaics are monochrome. Bring out the fracture lines in grazing light.
      let relief = textureSampleLevel(surfaceMap,linearSampler,st+vec2f(.001,-.001),0).r-albedo.r;
      albedo = (albedo+relief*.65)*hue*1.63;
    }
    var diffuse = dot(n,light);
    var emission = vec3f(0);
    if (id == 3) {
      let cloud = textureSampleLevel(clouds,linearSampler,st-vec2f(.03*params.spin,0),0).r;
      let ocean = smoothstep(.015,.14,albedo.b-albedo.r);
      let spec = pow(max(dot(n,normalize(light+vec3f(0,0,1))),0.),44.);
      albedo = mix(albedo*vec3f(.84,.92,1.04)+ocean*spec*.55, vec3f(1),min(1.,cloud*1.35));
      let night = textureSampleLevel(cities,linearSampler,st,0).rgb;
      emission = night*night*1.65*(1.-smoothstep(-.42,.02,diffuse))*(1.-cloud);
    }
    if (saturn) {
      let t = -dot(n,axis)/dot(light,axis);
      if (t>0.) { diffuse *= 1.-.84*ring(length(n+t*light)).a; }
    }
    let day = smoothstep(-.31,.48,diffuse)*(.54+.46*max(0.,diffuse));
    var color = albedo*(.058+day*select(1.17,1.,id>4))+emission+vec3f(.004,.008,.024);
    color += hue*haze*pow(1.-z,2.)*.93;
    if (sun) { color = albedo*vec3f(1.15,.97,.72)*(.65+.45*z); }
    result = vec4f(color+glow,1);
  }
  if (saturn) {
    // Intersect the viewing ray with the tilted ring plane, then test the ray to the Sun.
    let depth = -dot(axis.xy,p)/axis.z;
    if (r>1. || depth>z) {
      let hit = vec3f(p,depth);
      let band = ring(length(hit));
      let shadow = length(hit-light*min(0.,dot(hit,light)));
      let brightness = .22+1.23*smoothstep(.97,1.04,shadow);
      result = mix(result,vec4f(band.rgb*brightness,1.),band.a);
    }
  }
  return result;
}

// Project sparse foreground stars past the camera at two depths.
fn stars(view: vec2f, layer: f32) -> f32 {
  let z = fract(params.travel*.23+layer*.53);
  let depth = 1.35-z;
  let coord = (view*depth+vec2f(.16*params.travel,.08*sin(params.travel)))*14.*layer;
  let cell = floor(coord);
  let seed = fract(vec3f(cell.xyx)*vec3f(.1031,.103,.0973));
  let h = seed+dot(seed,seed.yzx+33.33);
  let point = fract((h.xxy+h.yzz)*h.zyx);
  let delta = fract(coord)-(.1+.8*point.xy);
  let size = .012*layer*depth;
  return (.5-.5*cos(z*6.283185)) * point.z*point.z * .65 * exp(-dot(delta,delta)/(size*size));
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let selected = params.bodies.x;
  let targetMark = vec4f(.5,.5,select(.37,.2,selected==6.),.1);
  let a = planet(uv,mix(params.first,targetMark,params.focus),i32(params.bodies.x),globe);
  let b = planet(uv,params.second,i32(params.bodies.y),neighbor);
  var scene = a + b*(1.-a.a)*(1.-params.focus);
  if (params.moon.z > 0. && params.focus < 1.) {
    let mark = vec4f(params.moon.xy,params.moon.z*min(1.,params.aspect/1.55)*(1.-params.focus),params.moon.w);
    var moon: vec4f;
    if (params.travel < 14.) {
      moon = planet(uv,mark,9,europa);
    } else {
      moon = planet(uv,mark,10,enceladus);
    }
    scene = moon+scene*(1.-moon.a);
  }
  if (scene.a >= 1.) { return scene; }
  let view = (uv-.5)*vec2f(params.aspect,1);
  let dust = stars(view,1.) + stars(view,2.4);
  return scene + vec4f(dust*vec3f(.78,.87,1.),dust)*(1.-scene.a);
}
