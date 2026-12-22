// Turns a height map packed in two bytes into heights with their slopes beside them.
struct Params { step: f32, base: f32, cell: f32 } // units per count, units at zero, units per texel
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var source: texture_2d<f32>;

fn height(p: vec2i) -> f32 {
  let c = textureLoad(source,clamp(p,vec2i(0),vec2i(textureDimensions(source))-1),0).rg*255.;
  return (round(c.r)*256.+round(c.g))*params.step+params.base;
}
@fragment fn fs_main(@builtin(position) at: vec4f) -> @location(0) vec4f {
  let p = vec2i(at.xy);
  // Averaged a little, or the counts would show as terraces in low light.
  var h = 0.;
  var slope = vec2f(0.);
  for (var y = -1; y <= 1; y++) {
    for (var x = -1; x <= 1; x++) {
      let v = height(p+vec2i(x,y));
      let w = f32((2-abs(x))*(2-abs(y)));
      h += v*w/16.;
      slope += vec2f(f32(x*(2-abs(y))),f32(-y*(2-abs(x))))*v/8.;
    }
  }
  return vec4f(h,slope/params.cell,1.);
}
