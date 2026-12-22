import { noise } from "../lib/noise.wgsl"

// The rings of Saturn at a distance from its middle: colour, and how much they hide.
export fn ringBand(rings: texture_2d<f32>, linear: sampler, r: f32, lod: f32) -> vec4f {
  let u = (r-1.15)/1.18;
  if (u < 0. || u > 1.) { return vec4f(0); }
  var band = textureSampleLevel(rings,linear,vec2f(u,.5),0.);
  // Ringlets finer than the map, faded out before they alias.
  let fine = noise(vec3f(r*340.,0.,1.))-.5;
  let finer = noise(vec3f(r*1500.,0.,4.))-.5;
  let grooves = 1.+fine*.55*(1.-smoothstep(.0006,.003,lod))+finer*.6*(1.-smoothstep(.0001,.0007,lod));
  return vec4f(band.rgb*mix(1.,grooves,.6),clamp(band.a*grooves,0.,.985));
}
