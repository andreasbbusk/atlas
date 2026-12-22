// The way a shadow map lies across the light.
struct Across { a: vec3f, b: vec3f }
fn across(light: vec3f) -> Across {
  let a = normalize(cross(vec3f(0.,1.,.01),light));
  return Across(a,cross(light,a));
}
// Where a spot lands on a shadow map. `r` is measured from its middle, in shares of its reach.
export fn onMap(r: vec3f, light: vec3f) -> vec4f {
  let to = across(light);
  return vec4f(dot(r,to.a),dot(r,to.b),clamp(.5-.5*dot(r,light),0.,1.),1.);
}
// How much light still reaches a spot past the machine standing at the centre of the map.
export fn receive(map: texture_2d<f32>, linear: sampler, r: vec3f, light: vec3f, turn: f32, blur: f32, bias: f32) -> f32 {
  let to = across(light);
  let q = vec2f(dot(r,to.a),-dot(r,to.b))*.5+.5;
  if (any(abs(q-.5) > vec2f(.49))) { return 1.; }
  // Ground farther from the light than the map reaches has nothing beyond it.
  let depth = min(.5-.5*dot(r,light),1.);
  var open = 0.;
  for (var i = 0; i < 8; i++) {
    let angle = turn*6.283+f32(i)*2.4;
    open += step(depth-bias,textureSampleLevel(map,linear,q+vec2f(cos(angle),sin(angle))*sqrt((f32(i)+.5)/8.)*blur,0.).r)/8.;
  }
  return open;
}
