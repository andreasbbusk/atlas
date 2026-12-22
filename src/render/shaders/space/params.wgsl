import { Camera } from "../lib/camera.wgsl"

export struct Params {
  camera: Camera,
  sun: vec4f, // direction from the world, angular radius from here
  axis: vec4f, // north pole, map longitude at +z
  among: vec4f, // the camera measured from the Sun, in astronomical units; w is the sunlight here
  worlds: array<vec4f,8>, // the same for the planets, from Mercury outwards; w is their glow
  moon: vec4f, // from the middle of the Earth, and its radius
  touch: vec4f, // a distance from the Sun the viewer points at, how clearly to draw it, and the water there: 0 boils, 1 stays, 2 freezes
  id: f32, elapsed: f32, chart: f32, zone: f32, age: f32,
}
