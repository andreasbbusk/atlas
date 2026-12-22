struct Params { step: vec2f, threshold: f32 }
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var source: texture_2d<f32>;
@group(0) @binding(2) var clamped: sampler;

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  var sum = vec3f(0);
  var total = 0.;
  for (var i = -6; i <= 6; i++) {
    let w = exp(-f32(i*i)*.075);
    var c = min(textureSampleLevel(source,clamped,uv+params.step*f32(i),0.).rgb,vec3f(40.));
    if (params.threshold > 0.) {
      let peak = max(c.r,max(c.g,c.b));
      c *= max(peak-params.threshold,0.)/max(peak,.001);
    }
    sum += c*w;
    total += w;
  }
  return vec4f(sum/total,1.);
}
