import { fbm } from "../lib/noise.wgsl"
import { SUN } from "./sun.wgsl"

// How much of its first air Mars has: none today. With it come a blue sky, clouds and clear light.
export var<private> young: f32;

const SCALE = 60.; // dust thins to a third over six kilometres
export fn sky(d: vec3f, y: f32) -> vec3f {
  let up = max(d.y,0.);
  let toSun = max(dot(d,SUN),0.);
  // Dust makes the Martian sky tan, and blue only close to the Sun.
  let dusty = mix(vec3f(.62,.44,.29),vec3f(.25,.165,.105),1.-exp(-up*3.4))
    +vec3f(.42,.40,.38)*pow(toSun,14.)*.5+vec3f(.8,.86,1.)*pow(toSun,220.)*.9;
  var seen = dusty;
  if (young > 0.) {
    var early = mix(vec3f(.60,.70,.80),vec3f(.12,.25,.50),1.-exp(-up*3.))+vec3f(1.,.93,.80)*(pow(toSun,10.)*.35+pow(toSun,400.)*6.);
    if (up > .01) {
      let q = d.xz/(up+.10);
      let cloud = smoothstep(.46,.74,fbm(vec3f(q*1.1,3.),4))*smoothstep(.01,.12,up);
      early = mix(early,vec3f(.92,.91,.90)*(.75+.6*pow(toSun,6.)),cloud*.85);
    }
    seen = mix(dusty,early,young);
  }
  return seen*mix(1.,exp(-max(y,0.)/SCALE),smoothstep(-.02,.2,d.y));
}
// Dust between here and there.
export fn dust(y: f32, slope: f32, t: f32) -> f32 {
  let start = exp(-max(y,0.)/SCALE);
  let thick = mix(.0042,.0017,young);
  if (abs(slope*t) < 1.) { return exp(-thick*start*t); }
  return exp(-thick*SCALE/slope*(start-exp(-max(y+slope*t,0.)/SCALE)));
}
