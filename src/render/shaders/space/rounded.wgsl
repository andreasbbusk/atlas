// Up close a map runs out of pixels. A cubic between them keeps slopes round where a
// straight line would light up as squares.
export fn rounded(map: texture_2d<f32>, linear: sampler, st: vec2f, lod: f32) -> f32 {
  let size = vec2f(textureDimensions(map,i32(lod)));
  let p = st*size-.5;
  let f = fract(p);
  let g = 1.-f;
  let w0 = g*g*g/6.;
  let w1 = 2./3.-.5*f*f*(2.-f);
  let w3 = f*f*f/6.;
  let low = w0+w1;
  let high = 1.-low;
  let a = (floor(p)-.5+w1/low)/size;
  let b = (floor(p)+1.5+w3/high)/size;
  let level = floor(lod);
  return (textureSampleLevel(map,linear,a,level).r*low.x+textureSampleLevel(map,linear,vec2f(b.x,a.y),level).r*high.x)*low.y
    +(textureSampleLevel(map,linear,vec2f(a.x,b.y),level).r*low.x+textureSampleLevel(map,linear,b,level).r*high.x)*high.y;
}
