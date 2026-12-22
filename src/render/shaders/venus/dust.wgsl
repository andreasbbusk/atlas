import { hash } from "../lib/noise.wgsl"

// Where the Sun must be, behind it all: that side of the sky is brighter.
export const GLOW = vec3f(.33,.3,.89);

// Droplets hang still while the camera falls past them, so they draw out into streaks.
export fn droplets(o: vec3f, d: vec3f, many: f32) -> f32 {
  if (many <= 0. || abs(d.y) > .93) { return 0.; }
  var sum = 0.;
  let flat = length(d.xz);
  for (var i = 0; i < 4; i++) {
    let away = array<f32,4>(1.1,2.3,4.6,8.)[i];
    let y = (o.y+d.y/flat*away)*array<f32,4>(.9,.7,.45,.3)[i];
    let u = atan2(d.x,d.z)*array<f32,4>(34.,58.,90.,130.)[i];
    let h = hash(vec3f(floor(u),floor(y+hash(vec3f(floor(u),f32(i),1.)).x*7.),f32(i)));
    if (h.x < .72) { continue; }
    let f = fract(y+hash(vec3f(floor(u),f32(i),1.)).x*7.);
    let thin = (fract(u)-.2-.6*h.y)/array<f32,4>(.035,.04,.05,.07)[i];
    sum += exp(-thin*thin)*smoothstep(0.,.25,f)*smoothstep(1.,.35,f)*(.3+.7*h.z)*array<f32,4>(.30,.26,.2,.16)[i];
  }
  return sum*many;
}
// The landing pushes a ring of dust outwards. Air this thick stops it within a few metres, then
// carries it off slowly.
export fn landing(probe: vec3f, a: f32, o: vec3f, d: vec3f, t: f32) -> f32 {
  if (a <= 0. || a > 16.) { return 0.; }
  var sum = 0.;
  for (var i = 0; i < 22; i++) {
    let h = hash(vec3f(f32(i),3.,8.));
    let turn = (f32(i)+h.x)*.2856;
    let out = .9+(1.6+1.8*h.y)*(1.-exp(-a*1.5));
    let c = probe+vec3f(cos(turn)*out+a*.16,.05+(.25+.65*h.z)*(1.-exp(-a*.9)),sin(turn)*out)-o;
    let r = .32+(.5+.6*h.y)*(1.-exp(-a*.8));
    let m = dot(c,d);
    let off = dot(c,c)-m*m;
    sum += exp(-off/(r*r))*smoothstep(-r,r,t-m)*.95;
  }
  return 1.-exp(-sum*smoothstep(0.,.18,a)*exp(-a*.30));
}
