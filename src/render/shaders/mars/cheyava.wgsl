import { hash, noise, fbm } from "../lib/noise.wgsl"

// The rock the rover found, over its top in metres: red mudstone, white veins, and pale spots
// with dark rims.
export fn found(q: vec2f) -> vec3f {
  let bands = fbm(vec3f(q.x*3.,q.y*26.+noise(vec3f(q*4.,3.))*3.,1.),4);
  var body = mix(vec3f(.27,.115,.066),vec3f(.46,.235,.145),bands)*(.8+.4*fbm(vec3f(q*60.,7.),3));
  let patchy = smoothstep(.44,.62,noise(vec3f(q*5.5,9.))*.7+.3*noise(vec3f(q*17.,2.)));
  let g = q*66.;
  let cell = floor(g);
  var spot = 9.;
  let rough = .14*(noise(vec3f(g*6.,3.))-.5);
  for (var i = 0; i < 9; i++) {
    let c = cell+vec2f(f32(i%3)-1.,f32(i/3)-1.);
    let h = hash(vec3f(c,3.));
    let off = g-c-.2-.6*h.xy;
    let away = length(off*vec2f(1.,1.+.7*h.x));
    // Too far off to touch this one, whatever its outline.
    if (away > 1.42*mix(.05,.46,h.z*h.z)+.24) { continue; }
    let bent = away+.34*(noise(vec3f(g*2.1,h.z*9.))-.5)+rough;
    spot = min(spot,bent/mix(.05,.46,h.z*h.z));
  }
  let pale = smoothstep(.72,.50,spot)*patchy;
  let ring = smoothstep(.55,.80,spot)*smoothstep(1.55,1.05,spot)*patchy;
  body = mix(body,vec3f(.60,.37,.24),pale*.75)*(1.-.80*ring);
  let vein = min(abs(q.y-.06-.16*(noise(vec3f(q.x*2.6,1.,1.))-.5)-.03*noise(vec3f(q.x*19.,1.,1.))),abs(q.y+.17-.14*(noise(vec3f(q.x*3.,4.,1.))-.5)));
  let white = smoothstep(.020,.005,vein+.026*noise(vec3f(q*13.,2.))+.010*noise(vec3f(q*60.,2.)));
  return mix(body,vec3f(.70,.57,.45),white*.8);
}
