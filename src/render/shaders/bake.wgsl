import { hash, noise, fbm } from "./lib/noise.wgsl"

// Shapes too costly to compute per pixel per frame, drawn once into textures.
struct Params { kind: f32 }
@group(0) @binding(0) var<uniform> params: Params;

fn ridged(p: vec3f, octaves: i32) -> f32 {
  var q = p;
  var sum = 0.;
  var a = .5;
  for (var i = 0; i < octaves; i++) {
    let r = 1.-abs(2.*noise(q)-1.);
    sum += a*r*r;
    q = q*2.07+vec3f(5.1,1.7,8.3);
    a *= .48;
  }
  return sum;
}

// Noise that repeats without a seam.
fn tiled(p: vec2f, period: f32, seed: f32) -> f32 {
  let i = floor(p);
  let f = p-i;
  let u = f*f*f*(f*(f*6.-15.)+10.);
  let j = (i+1.)%period;
  let k = i%period;
  return mix(mix(hash(vec3f(k,seed)).x,hash(vec3f(j.x,k.y,seed)).x,u.x),
    mix(hash(vec3f(k.x,j.y,seed)).x,hash(vec3f(j,seed)).x,u.x),u.y);
}
fn cloudy(uv: vec2f, first: f32, octaves: i32, seed: f32) -> f32 {
  var sum = 0.;
  var a = .5;
  var n = first;
  for (var i = 0; i < octaves; i++) {
    sum += a*tiled(uv*n,n,seed+f32(i)*3.);
    n *= 2.;
    a *= .5;
  }
  return sum;
}

// The plains of Venus: x across, y ahead.
fn plains(p: vec2f) -> f32 {
  // Flat where the lander stands, low swells beyond. The haze takes everything farther off.
  let away = smoothstep(12.,46.,length(p-vec2f(0.,2.)));
  return fbm(vec3f(p*.09,2.),5)*2.4-1.2+ridged(vec3f(p*.045,7.),7)*1.5*away;
}
@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  if (params.kind < .5) {
    return vec4f(cloudy(uv,4.,8,1.),cloudy(uv,4.,8,40.),cloudy(uv,24.,6,80.),1.);
  }
  // Height with its slopes beside it, so lighting never has to difference rounded heights.
  let p = uv*160.-vec2f(80.,40.);
  let h = plains(p);
  let e = .08;
  return vec4f(h,(plains(p+vec2f(e,0.))-h)/e,(plains(p+vec2f(0.,e))-h)/e,1.);
}
