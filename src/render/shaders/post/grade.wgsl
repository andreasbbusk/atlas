import { hash } from "../lib/noise.wgsl"

// The lens and the print: bloom, tone curve and grain.
struct Params {
  aspect: f32, elapsed: f32,
  flash: f32, // lightning reaches everything alike
}
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var scene: texture_2d<f32>;
@group(0) @binding(2) var bloom: texture_2d<f32>;
@group(0) @binding(3) var halo: texture_2d<f32>;
@group(0) @binding(4) var clamped: sampler;

fn tone(x: vec3f) -> vec3f {
  return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),vec3f(0),vec3f(1));
}

@fragment fn fs_main(@location(0) uv: vec2f, @builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let q = uv-.5;
  let r2 = dot(q*vec2f(params.aspect/1.78,1.),q*vec2f(params.aspect/1.78,1.));
  let grain = hash(vec3f(pixel.xy,floor(params.elapsed*24.)));
  // A trace of colour separation towards the corners, as old glass has.
  let split = q*r2*.003;
  var color = vec3f(
    textureSampleLevel(scene,clamped,uv+split,0.).r,
    textureSampleLevel(scene,clamped,uv,0.).g,
    textureSampleLevel(scene,clamped,uv-split,0.).b);
  color += textureSampleLevel(bloom,clamped,uv,0.).rgb*.17;
  color += textureSampleLevel(halo,clamped,uv,0.).rgb*.17;
  color *= (1.+.5*params.flash)*0.92*(1.-.62*smoothstep(.1,.62,r2));
  color = tone(color);
  // Print stock: cool shadows, warm highlights.
  let luma = dot(color,vec3f(.21,.72,.07));
  color = mix(color,color*color*(3.-2.*color),.4)+(1.-luma)*(1.-luma)*vec3f(.0002,.0006,.0014);
  color = pow(max(color,vec3f(0)),vec3f(1./2.2));
  color += (grain.y+grain.z-1.)*.014*(1.-.5*luma);
  return vec4f(color,1.);
}
