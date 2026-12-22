// Where a spot lies along the rover's way, and off to its side. The way bends; script.ts knows
// the same curve.
export fn beside(route: vec4f, p: vec2f) -> vec2f {
  let r = p-route.xy;
  let s = dot(r,route.zw);
  let slope = .364*sin(13.*s);
  return vec2f(s,(dot(r,vec2f(route.w,-route.z))-.028*(1.-cos(13.*s)))/sqrt(1.+slope*slope));
}
// How far along it the rover has come.
export fn reached(route: vec4f, rover: vec3f) -> f32 { return dot(rover.xz-route.xy,route.zw); }

// How much of the sky a spot sees past the rover: little under its body, almost none where a
// wheel meets the sand.
export fn beneath(route: vec4f, rover: vec3f, p: vec2f) -> f32 {
  let s = reached(route,rover);
  let ahead = normalize(vec2f(1.,.364*sin(13.*s)));
  let side = vec2f(route.w,-route.z);
  let way = route.zw*ahead.x+side*ahead.y;
  let r = (p-rover.xz)*100.;
  let q = vec2f(dot(r,vec2f(way.y,-way.x)),dot(r,way)); // metres to its side and ahead
  if (max(abs(q.x),abs(q.y)) > 2.6) { return 1.; }
  let body = smoothstep(1.35,.4,abs(q.x))*smoothstep(1.7,.7,abs(q.y));
  var tight = 0.;
  for (var i = 0; i < 3; i++) {
    let at = array<vec2f,3>(vec2f(1.062,-1.165),vec2f(1.184,-.09),vec2f(1.062,1.095))[i];
    let w = (vec2f(abs(q.x),q.y)-at)/vec2f(.24,.21);
    tight = max(tight,exp(-dot(w,w)));
  }
  return (1.-.5*body)*(1.-.72*tight);
}
