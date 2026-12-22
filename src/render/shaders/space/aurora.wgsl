import { noise, fbm } from "../lib/noise.wgsl"
import { Frame, sphere, sunward } from "./sphere.wgsl"

// Curtains of light along Earth's magnetic oval.
export fn aurora(o: vec3f, d: vec3f, f: Frame, end: f32, jitter: f32, elapsed: f32) -> vec3f {
  let span = sphere(o,d,1.075);
  if (span.x > span.y || span.y < 0.) { return vec3f(0); }
  let start = max(span.x,0.);
  let dt = (min(span.y,end)-start)/22.;
  if (dt <= 0.) { return vec3f(0); }
  var sum = vec3f(0);
  for (var i = 0; i < 22; i++) {
    let w = o+d*(start+(f32(i)+jitter)*dt);
    let r = length(w);
    let h = (r-1.016)/.05;
    if (h < 0. || h > 1.) { continue; }
    let p = vec3f(dot(w,f.east),dot(w,f.north),dot(w,f.face))/r;
    if (abs(p.y-.915) > .065) { continue; }
    let oval = .915+.022*sin(atan2(p.x,p.z)*3.+elapsed*.05)+.03*(fbm(vec3f(p.xz*9.,elapsed*.05),3)-.45)
      +.006*(fbm(vec3f(p.xz*46.,elapsed*.09),3)-.45);
    // A bright folded sheet, a fainter one behind it, and a glow around both.
    let off = p.y-oval;
    if (abs(off) > .022) { continue; }
    let curtain = exp(-pow(off*620.,2.))*1.5+exp(-pow((off+.007)*480.,2.))*.6+exp(-pow(off*130.,2.))*.13;
    let along = atan2(p.x,p.z);
    let rays = (.15+1.5*pow(noise(vec3f(along*210.,elapsed*.5,2.)),1.6))*(.25+1.5*smoothstep(.3,.75,noise(vec3f(along*7.,elapsed*.07,5.))));
    let dark = smoothstep(.12,-.2,dot(w/r,sunward));
    sum += mix(vec3f(.08,1.,.42),vec3f(.6,.12,.85),smoothstep(.25,.95,h))*curtain*rays*exp(-h*2.3)*dark*dt;
  }
  return sum*2.6;
}
