import { hash, noise } from "../lib/noise.wgsl"

// Soft balls of dust the wheels leave hanging, each fading as it grows.
export fn puffs(rover: vec3f, route: vec4f, act: f32, elapsed: f32, o: vec3f, d: vec3f, t: f32) -> f32 {
  let to = rover-o;
  let b = dot(to,d);
  if (act <= 0. || dot(to,to)-b*b > .0036) { return 0.; }
  let side = vec3f(route.w,0.,-route.z);
  let back = -vec3f(route.z,0.,route.w);
  var sum = 0.;
  for (var i = 0; i < 18; i++) {
    let age = (f32(i/2)+fract(elapsed*3.))/9.;
    let born = floor(elapsed*3.)-f32(i/2);
    let h = hash(vec3f(born,f32(i%2),4.));
    let at = rover+side*(f32(i%2)*2.-1.)*(.0112+.004*(h.x-.5))+back*(.011+.016*age+.012*(h.z-.5))
      +vec3f(.006*age,.0016+.006*age*(.4+h.y),.004*age);
    let r = .0016+.0065*age*(.6+.7*h.y);
    let c = at-o;
    let m = dot(c,d);
    let off = dot(c,c)-m*m;
    sum += exp(-off/(r*r))*(1.-age)*(1.-age)*smoothstep(0.,.12,age)*smoothstep(-r,r,t-m)*.34;
  }
  return 1.-exp(-sum*act);
}
