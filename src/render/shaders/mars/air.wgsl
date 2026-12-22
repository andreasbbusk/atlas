import { SUN } from "./sun.wgsl"

const SCALE = 60.; // dust thins to a third over six kilometres
export fn sky(d: vec3f, y: f32) -> vec3f {
  let up = max(d.y,0.);
  let toSun = max(dot(d,SUN),0.);
  // Dust makes the Martian sky tan, and blue only close to the Sun.
  let dusty = mix(vec3f(.62,.44,.29),vec3f(.25,.165,.105),1.-exp(-up*3.4))
    +vec3f(.42,.40,.38)*pow(toSun,14.)*.5+vec3f(.8,.86,1.)*pow(toSun,220.)*.9;
  return dusty*mix(1.,exp(-max(y,0.)/SCALE),smoothstep(-.02,.2,d.y));
}
// Dust between here and there.
export fn dust(y: f32, slope: f32, t: f32) -> f32 {
  let start = exp(-max(y,0.)/SCALE);
  if (abs(slope*t) < 1.) { return exp(-.0042*start*t); }
  return exp(-.0042*SCALE/slope*(start-exp(-max(y+slope*t,0.)/SCALE)));
}
