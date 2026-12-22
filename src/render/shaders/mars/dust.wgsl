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

// A dust devil: a thin column of turning air, wider and fainter as it rises.
// `foot` is where it stands, `much` how clearly it shows.
export fn whirl(foot: vec3f, much: f32, elapsed: f32, o: vec3f, d: vec3f, t: f32, jitter: f32) -> f32 {
  if (much <= 0.) { return 0.; }
  let c = foot-o;
  let flat = max(length(d.xz),1e-4);
  let near = dot(c.xz,d.xz)/(flat*flat);
  if (near < 0. || near-.3 > t) { return 0.; }
  let off = length(c.xz-d.xz*near);
  if (off > .17) { return 0.; }
  var sum = 0.;
  for (var i = 0; i < 12; i++) {
    let p = o+d*(near+(f32(i)+jitter-6.)*.026)-foot;
    let h = p.y/.52;
    if (h < 0. || h > 1.2) { continue; }
    let sway = vec2f(sin(h*5.+elapsed*.7),cos(h*4.+elapsed*.5))*.03*h;
    let q = p.xz-sway;
    let r = length(q);
    let wide = .011+.045*pow(h,1.4)+.026*exp(-h*22.);
    let a = atan2(q.x,q.y)+elapsed*3.2-h*9.;
    let lumps = .35+1.3*noise(vec3f(cos(a)*2.4,sin(a)*2.4,h*13.-elapsed*1.6));
    let wall = exp(-pow((r-wide*.62)/(wide*.45),2.));
    sum += wall*lumps*(1.-smoothstep(.45,1.2,h))*(1.+2.*exp(-h*12.));
  }
  return (1.-exp(-sum*.30))*much;
}
