// The camera every scene is seen through. eye.w is the angle of one pixel, right.w and up.w the
// jitter and the shift for the words, forward.w the frame.
export struct Camera { eye: vec4f, right: vec4f, up: vec4f, forward: vec4f, lens: vec2f }

// The way out through a spot of the screen.
export fn through(camera: Camera, uv: vec2f) -> vec3f {
  let view = ((uv*2.-1.)*vec2f(1.,-1.)+vec2f(camera.right.w,camera.up.w))*camera.lens;
  return normalize(camera.forward.xyz+camera.right.xyz*view.x+camera.up.xyz*view.y);
}
// Where a spot lands on the screen. Depth runs backwards from one at the lens to nothing far away,
// where floats are finest.
export fn onScreen(camera: Camera, world: vec3f, near: f32) -> vec4f {
  let r = world-camera.eye.xyz;
  let ndc = vec2f(dot(r,camera.right.xyz),dot(r,camera.up.xyz))/camera.lens;
  let z = dot(r,camera.forward.xyz);
  return vec4f(ndc-vec2f(camera.right.w,camera.up.w)*z,near,z);
}
// A different share of a step for every pixel and frame, spread as evenly as can be.
export fn dither(camera: Camera, pixel: vec2f) -> f32 {
  return fract(52.9829189*fract(dot(pixel+5.588238*camera.forward.w,vec2f(.06711056,.00583715))));
}
