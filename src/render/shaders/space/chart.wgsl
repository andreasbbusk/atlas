import { hash, noise, fbm } from "../lib/noise.wgsl"
import { Params } from "./params.wgsl"
import { PI } from "./sphere.wgsl"

// The orbits as they lie in their plane, and the zone between too hot and too cold.
fn across(params: Params, d: vec3f) -> vec2f { return params.among.xz-d.xz*params.among.y/d.y; }
export fn chart(params: Params, d: vec3f) -> vec3f {
  if (params.chart+params.zone <= 0. || d.y*params.among.y >= 0.) { return vec3f(0.); }
  let p = across(params,d);
  let r = length(p);
  let px = params.camera.eye.w*1.1;
  // How much the distance from the Sun changes from one pixel to the next.
  let grain = length(vec2f(length(across(params,d+params.camera.right.xyz*px)),length(across(params,d+params.camera.up.xyz*px)))-r);
  var sum = vec3f(0.);
  for (var i = 0; i < 8; i++) {
    let orbit = length(params.worlds[i].xyz);
    let off = (r-orbit)/grain;
    if (abs(off) > 4.) { continue; }
    let at = params.worlds[i];
    let behind = fract((atan2(p.x,p.y)-atan2(at.x,at.z))/(2.*PI)*-1.);
    // A wake of light behind each world, fading out long before it has gone round.
    let wake = .035+.95*exp(-behind*7.)*min(1.,at.w*4.);
    let tint = array<vec3f,8>(vec3f(.7,.66,.6),vec3f(1.,.82,.56),vec3f(.46,.72,1.),vec3f(1.,.56,.36),vec3f(.9,.74,.6),vec3f(.95,.82,.6),vec3f(.6,.86,.9),vec3f(.42,.58,1.))[i];
    sum += tint*exp(-off*off*.9)*wake*.62*params.chart*(1.-smoothstep(.08,.4,grain/orbit));
  }
  // Fine dust really does fill this plane, and sunlight picks it out. Too hot it glows amber,
  // farther out it goes blue and dim. Between them lies the zone.
  let turn = atan2(p.x,p.y);
  let streaks = (.35+1.3*fbm(vec3f(cos(turn+r*1.4)*r*1.7,sin(turn+r*1.4)*r*1.7,r*3.),5))*(.7+.6*noise(vec3f(r*31.,cos(turn)*2.,sin(turn)*2.)));
  let edge = .16*(fbm(vec3f(p*3.1,2.),3)-.44);
  // As the Sun grows brighter the whole zone moves outward.
  let place = (r+edge*(1.-.6*params.zone))/(1.+.3*params.age);
  let hot = 1.-smoothstep(mix(.68,.80,params.zone),mix(1.06,.94,params.zone),place);
  let cold = smoothstep(1.40,2.0,place);
  let level = streaks*(exp(-r*.55)/(r+.22)+.05)*(1.-smoothstep(5.,9.,r))*(1.+.35*params.age);
  let hue = mix(mix(vec3f(.12,.36,.36),vec3f(.60,.36,.18),hot),vec3f(.13,.19,.31),cold);
  let lit = mix(.10,mix(.42,.10,max(hot,cold)),params.zone);
  // Seen from inside, the dust has no edge.
  let above = smoothstep(.02,.5,abs(params.among.y));
  sum += hue*level*lit*max(params.chart,params.zone)*above;
  // Where the viewer points: everything as far from the Sun as that.
  if (params.touch.y > 0.) {
    let off = (r-params.touch.x)/grain;
    let tint = mix(mix(vec3f(1.,.56,.24),vec3f(.42,1.,.82),min(params.touch.z,1.)),vec3f(.55,.76,1.),max(params.touch.z-1.,0.));
    sum += tint*(exp(-off*off*.6)*.85+exp(-abs(off)*.09)*.10)*params.touch.y;
  }
  // The asteroid belt: a scatter of grains.
  if (r > 2.05 && r < 3.45) {
    let cell = floor(p/.035);
    let h = hash(vec3f(cell,6.));
    let off = length(p-(cell+.15+.7*h.xy)*.035)/max(grain*.75,.0005);
    let dense = smoothstep(2.05,2.5,r)*smoothstep(3.45,3.,r)*(1.-.75*exp(-pow((r-2.82)/.05,2.)));
    sum += vec3f(.80,.72,.62)*exp(-off*off)*step(1.-.55*dense,h.z)*(.05+.38*pow(h.y,5.))*params.chart*(1.-smoothstep(.012,.04,grain));
  }
  return sum;
}
