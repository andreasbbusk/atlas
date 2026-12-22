export const PI = 3.14159265;
// Towards the Sun, in the axes a flattened world is stretched to. Set once per pixel.
export var<private> sunward: vec3f;

// The axes of a turned world.
export struct Frame { east: vec3f, north: vec3f, face: vec3f }
export fn frame(axis: vec3f) -> Frame {
  let face = normalize(vec3f(0,0,1)-axis*axis.z);
  return Frame(cross(axis,face),axis,face);
}

// Distances along the ray to a sphere at the origin. x > y means a miss.
export fn sphere(o: vec3f, d: vec3f, r: f32) -> vec2f {
  let b = dot(o,d);
  // Measured from the closest point, which keeps far worlds round in 32 bits.
  let q = o-b*d;
  let h = r*r-dot(q,q);
  if (h < 0.) { return vec2f(1.,-1.); }
  let s = sqrt(h);
  return vec2f(-b-s,-b+s);
}
