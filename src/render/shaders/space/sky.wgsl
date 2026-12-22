import { hash, noise, fbm } from "../lib/noise.wgsl"
import { chart } from "./chart.wgsl"
import { Params } from "./params.wgsl"
import { PI } from "./sphere.wgsl"

// The worlds from Mercury outwards, as points of light.
const TINTS = array<vec3f,8>(vec3f(.9,.82,.74),vec3f(1.,.86,.62),vec3f(.42,.68,1.),vec3f(1.,.52,.30),vec3f(1.,.84,.66),vec3f(.96,.82,.58),vec3f(.62,.92,.95),vec3f(.36,.56,1.));

// Points, never discs: as sharp as the screen allows, whatever the lens.
fn starfield(d: vec3f, crowd: f32, pixel: f32) -> vec3f {
  var sum = vec3f(0);
  let size = pixel*.62;
  for (var i = 0; i < 3; i++) {
    let scale = array<f32,3>(23.,58.,131.)[i];
    let cell = floor(d*scale);
    let h = hash(cell+f32(i)*31.);
    // The faintest ones crowd together along the Milky Way.
    if (h.x < .87-select(0.,.45*crowd,i == 2)) { continue; }
    let k = hash(cell.yzx+5.);
    let at = normalize(cell+.2+.6*k);
    // Only stars that fall well inside their own cell, or they would be cut in half.
    if (any(abs(fract(at*scale)-.5) > vec3f(.46)) || any(floor(at*scale) != cell)) { continue; }
    let off = (d-at)/size;
    let bright = .025+pow(h.y,16.)*array<f32,3>(2.6,1.2,.45)[i];
    sum += mix(vec3f(1.,.88,.76),vec3f(.80,.88,1.),smoothstep(.1,.8,h.z))*exp(-dot(off,off)*.5)*bright;
  }
  return sum;
}

fn glare(angle: f32, radius: f32, pixel: f32) -> vec3f {
  let size = max(radius,pixel*1.1);
  return vec3f(1.,.92,.78)*(smoothstep(size*1.15,size*.85,angle)*60.+.0011/(angle*angle*28.+.0016)+.040*exp(-angle*7.));
}
// A world too far away to have a shape.
fn world(d: vec3f, at: vec4f, eye: vec3f, pixel: f32, tint: vec3f) -> vec3f {
  if (at.w <= 0.) { return vec3f(0.); }
  let off = length(d-normalize(at.xyz-eye))/pixel;
  return tint*(exp(-off*off*.32)*3.2+.22/(off*off*.5+1.5))*at.w;
}
export fn background(params: Params, sky: texture_2d<f32>, linear: sampler, d: vec3f) -> vec3f {
  // The map is laid out in right ascension and declination. The orbits lie in the ecliptic,
  // 23.4 degrees from it, with longitude counted from +z towards +x.
  let q = vec3f(d.z,d.x*.91748-d.y*.39778,d.x*.39778+d.y*.91748);
  let st = vec2f(.5-atan2(q.y,q.x)/(2.*PI),.5-asin(clamp(q.z,-1.,1.))/PI);
  let lod = max(0.,log2(params.camera.eye.w*4096./(2.*PI)));
  var color = pow(textureSampleLevel(sky,linear,st,lod).rgb,vec3f(2.2));
  // The map lifts even empty sky to grey. Take that away, and what is left is the band.
  let grey = dot(color,vec3f(.3,.5,.2));
  let band = max(grey-.075,0.);
  // Up close the bright parts are clouds of stars too faint to tell apart.
  var mottled = 1.;
  if (band > .02) { mottled = .35+1.3*fbm(d*34.,4)+.5*(noise(d*420.)-.5); }
  // With no bright world in view the eye opens up, and the stars come out.
  let adapted = smoothstep(4.2,6.6,log(length(params.camera.eye.xyz)))*(1.-.75*max(params.chart*params.zone,0.));
  color = mix(vec3f(1.),color/max(grey,.001),.6)*vec3f(1.05,1.,.93)*band*(.03+.05*band)*mottled*(1.+1.6*adapted)
    +starfield(d,smoothstep(.03,.4,band),params.camera.eye.w)*(1.+1.5*adapted);
  let toSun = -normalize(params.among.xyz);
  color += glare(length(d-toSun),params.sun.w,params.camera.eye.w)*params.among.w;
  color += chart(params,d);
  for (var i = 0; i < 8; i++) { color += world(d,params.worlds[i],params.among.xyz,params.camera.eye.w,TINTS[i]); }
  return color;
}
