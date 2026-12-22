export fn hash(p: vec3f) -> vec3f {
  var q = fract(p*vec3f(.1031,.1030,.0973));
  q += dot(q,q.yxz+33.33);
  return fract((q.xxy+q.yxx)*q.zyx);
}

export fn noise(p: vec3f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f*f*(3.-2.*f);
  return mix(
    mix(mix(hash(i).x,hash(i+vec3f(1,0,0)).x,u.x),mix(hash(i+vec3f(0,1,0)).x,hash(i+vec3f(1,1,0)).x,u.x),u.y),
    mix(mix(hash(i+vec3f(0,0,1)).x,hash(i+vec3f(1,0,1)).x,u.x),mix(hash(i+vec3f(0,1,1)).x,hash(i+vec3f(1,1,1)).x,u.x),u.y),
    u.z);
}

export fn fbm(p: vec3f, octaves: i32) -> f32 {
  var q = p;
  var sum = 0.;
  var a = .5;
  for (var i = 0; i < octaves; i++) {
    sum += a*noise(q);
    q = q*2.03+vec3f(17.1,3.7,9.2);
    a *= .5;
  }
  return sum;
}
