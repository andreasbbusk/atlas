import { noise } from "../lib/noise.wgsl"

// Round lumps with creases between them, turned so no axis lines up with the view.
export fn billows(p: vec3f) -> f32 {
  let q = vec3f(.8*p.x-.6*p.z,p.y*1.3+.2*p.x,.6*p.x+.8*p.z);
  let bend = noise(q*.05)*2.2;
  let a = abs(2.*noise(q*.13+bend)-1.);
  let b = abs(2.*noise(q*.31+bend)-1.);
  let c = abs(2.*noise(q*.77)-1.);
  return clamp(1.1-1.84*(a*.55+b*.3+c*.15),0.,1.);
}
