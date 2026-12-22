import { PI, sunward } from "./sphere.wgsl"
import { rounded } from "./rounded.wgsl"

// The Moon always turns one face to the Earth, so the camera beyond it sees the far one. Bare
// dust shines nearly as brightly at the edge as in the middle: no air, no soft limb.
fn moonHeight(heights: texture_2d<f32>, linear: sampler, st: vec2f, lod: f32) -> f32 { return rounded(heights,linear,st,lod)*.0114; }
// `p` is the spot on its surface, `place` its own place and size, `pixel` the angle of one pixel.
export fn moon(paint: texture_2d<f32>, heights: texture_2d<f32>, linear: sampler, place: vec4f, pixel: f32, p: vec3f, d: vec3f, t: f32) -> vec3f {
  let face = -normalize(place.xyz);
  let east = normalize(cross(vec3f(0.,1.,0.),face));
  let north = cross(face,east);
  let q = vec3f(dot(p,east),dot(p,north),dot(p,face));
  let st = vec2f(.5+atan2(q.x,q.z)/(2.*PI),.5-asin(clamp(q.y,-1.,1.))/PI);
  let foot = pixel*t/place.w;
  let lod = max(0.,log2(foot*4096./(2.*PI)));
  let albedo = pow(textureSampleLevel(paint,linear,st,lod).rgb,vec3f(2.2));
  let e = max(foot,.0022);
  let u = normalize(cross(vec3f(0.,1.,0.),q));
  let v = cross(q,u);
  let wide = e/(2.*PI)/max(.05,sqrt(1.-q.y*q.y));
  let level = max(0.,lod-1.);
  let slope = vec2f(moonHeight(heights,linear,st+vec2f(wide,0.),level)-moonHeight(heights,linear,st-vec2f(wide,0.),level),moonHeight(heights,linear,st-vec2f(0.,e/PI),level)-moonHeight(heights,linear,st+vec2f(0.,e/PI),level))/(2.*e);
  let bent = normalize(q-1.5*(u*slope.x+v*slope.y));
  let n = normalize(east*bent.x+north*bent.y+face*bent.z);
  let lit = max(dot(n,sunward),0.)*smoothstep(-.02,.06,dot(p,sunward));
  let view = max(dot(n,-d),.0);
  let grey = vec3f(dot(albedo,vec3f(.3,.5,.2)));
  return mix(grey,albedo,.7)*(1.15*lit/(lit+view+.08)+.35*lit)*vec3f(1.05,1.,.94)+albedo*vec3f(.0010,.0016,.0028);
}
