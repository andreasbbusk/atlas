// The Atlantic on 25 November 2023, photographed by NOAA-20: 80 by 55 degrees, 64 pixels to a degree.
const CORNER = vec2f(.5-70./360.,.5-40./180.);
const SPAN = vec2f(80./360.,55./180.);
const TEXEL = 1./64./57.3;

struct Day { ground: vec3f, cloud: f32, shown: f32 }
// Clouds are white and the sea is black: the darkest of the three colours tells them apart. Sand
// is yellow, so its blue stays low.
fn white(c: vec3f) -> f32 { return min(c.r,min(c.g,c.b)); }

// `toSun` points along the map towards the Sun, longer the lower it stands.
export fn atlantic(photo: texture_2d<f32>, linear: sampler, st: vec2f, toSun: vec2f, footprint: f32) -> Day {
  let uv = (st-CORNER)/SPAN;
  let edge = min(min(uv.x,1.-uv.x)*SPAN.x*2.,min(uv.y,1.-uv.y)*SPAN.y);
  if (edge <= 0.) { return Day(vec3f(0.),0.,0.); }
  let lod = max(0.,log2(footprint/TEXEL)-.3);
  let seen = textureSampleLevel(photo,linear,uv,lod).rgb;
  let bright = white(seen);
  // Its colours, from the screen's scale to light.
  let light = pow(seen,vec3f(2.2));
  let sea = 1.-smoothstep(.0,.03,max(light.r,light.g)-light.b*1.06);
  let cloud = smoothstep(.12,.72,bright-.12*(1.-sea));
  // A crest hides the Sun from what lies behind it.
  let step = toSun/vec2f(2.,1.)/3.1416/SPAN*max(footprint,TEXEL);
  let near = white(textureSampleLevel(photo,linear,uv+step*2.5,lod).rgb);
  let wide = white(textureSampleLevel(photo,linear,uv+step*7.,lod+1.).rgb);
  let relief = clamp(1.+(bright-near)*1.5+(bright-wide)*.9,.5,1.3);
  let shadow = 1.-.6*smoothstep(.25,.8,wide)*(1.-cloud);
  let water = vec3f(.004,.014,.036)+max(light-vec3f(.004,.005,.012),vec3f(0.))*.25;
  let dry = light*vec3f(1.10,1.0,.80);
  let ground = mix(dry,water,sea)*shadow;
  // Thin cloud lets the ground through, and the thickest is brightest.
  let top = vec3f(.80,.83,.87)*mix(.34,1.,pow(bright,2.2))*relief;
  return Day(mix(ground,top,cloud),cloud,smoothstep(0.,.085,edge));
}
