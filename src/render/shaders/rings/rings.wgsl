import { Camera, dither, through } from "../lib/camera.wgsl"
import { hash, noise } from "../lib/noise.wgsl"

// Among the ice of Saturn's rings. Farther off the pieces run together into the sheet that is seen
// from space.
struct Params {
  camera: Camera,
  sun: vec4f,
  elapsed: f32,
  cover: f32, // how much of the picture is the ice's
}
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var under: texture_2d<f32>; // the planet and its rings, from space

const FAR = 105.;
const SCALE = 20000.; // of one radius of Saturn
// The cells are turned so that the camera never looks along a row of them, and sees no aisles.
fn turned(v: vec3f) -> vec3f { return vec3f(.940*v.x-.342*v.z,v.y,.342*v.x+.940*v.z); }
struct Piece { at: vec3f, r: f32, seed: vec3f }
// The largest pieces share one layer of cells, with the camera in its middle.
fn lift(size: f32) -> vec3f { return vec3f(0.,select(0.,size*.5,size > 9.),0.); }
// One piece to a cell at most: many small ones and a few as big as a house.
fn piece(cell: vec3f, size: f32) -> Piece {
  let h = hash(cell+size*31.7);
  let k = hash(cell.zxy+size*17.3+5.);
  let level = abs((cell.y+.5)*size-lift(size).y);
  // The ring is only a few pieces thick.
  if (h.x > .46*exp(-level*level*.10)) { return Piece(vec3f(0.),0.,k); }
  // From afar they shrink to dust in the sheet.
  let r = size*(.045+.33*k.x*k.x*k.x*k.x)*smoothstep(.02,.45,params.cover);
  let slow = params.elapsed*(.1+.2*k.y);
  let at = (cell+.5+(h.yzx-.5)*2.*(.46-r/size)+.03*vec3f(sin(slow+k.z*6.),cos(slow*.8+k.x*6.),sin(slow*.7+k.y*6.)))*size;
  // Nothing hits the camera.
  return Piece(at,r*smoothstep(r+.25,r+1.6,distance(at-lift(size),turned(params.camera.eye.xyz))),k);
}
// Its own axes, slowly tumbling, one radius long.
fn own(p: vec3f, one: Piece) -> vec3f {
  let a = params.elapsed*(one.seed.y-.5)*.25+one.seed.x*6.3;
  let b = one.seed.z*6.3;
  let q = vec3f(cos(a)*p.x-sin(a)*p.z,p.y,sin(a)*p.x+cos(a)*p.z);
  return vec3f(q.x,cos(b)*q.y-sin(b)*q.z,sin(b)*q.y+cos(b)*q.z)/one.r;
}
fn meet(a: f32, b: f32, k: f32) -> f32 { let h = max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
// Two or three lumps that froze together, broken along flat faces, and worn by countless soft knocks.
fn chunk(p: vec3f, one: Piece) -> f32 {
  let q = own(p,one);
  let k = one.seed;
  let aside = normalize(k-.5)*.36;
  var s = meet(length((q+aside)*vec3f(1.,1.1+.4*k.x,1.1))-.64,length((q-aside*1.1)*vec3f(1.1,1.,1.+.4*k.y))-.56,.12);
  for (var i = 0; i < 7; i++) {
    let way = normalize(hash(k*37.+f32(i)*7.1)-.5);
    s = max(s,dot(q,way)-(.36+.30*fract(k.x*9.+f32(i)*.37)));
  }
  let scale = one.r*select(.74,.58,one.r > 1.5);
  // Away from the surface the fine breaks make no difference.
  if (abs(s) > .35) { return (s-.05)*scale; }
  // Broken again and again, down to the same few centimetres on a block as on a pebble.
  let rough = noise(q*3.4+k*9.);
  let step = abs(noise(q*6.7+k*5.)-.5);
  var more = 0.;
  if (one.r > .5) {
    let w = q*one.r;
    more = (.10*abs(noise(w*2.6+k*3.)-.5)+.05*abs(noise(w*7.1)-.5)+.018*noise(w*19.))/one.r;
  }
  return (s+.10*(rough-.5)+.10*step+more)*scale;
}
// Whether a larger piece already fills this place. Sizes go 17, 2.9 and 0.62 metres to a cell.
fn taken(at: vec3f, r: f32, size: f32) -> bool {
  if (size > 9.) { return false; }
  let next = select(2.9,17.,size > 1.);
  let over = at-lift(size)+lift(next);
  let one = piece(floor(over/next),next);
  return one.r > 0. && distance(one.at,over) < one.r*.95+r;
}
struct Hit { t: f32, one: Piece }
fn shown(one: Piece, size: f32) -> Piece { return Piece(one.at-lift(size),one.r,one.seed); }
// Walks the cells the ray passes through. `rough` takes every piece for a ball.
fn walk(from_eye: vec3f, d: vec3f, size: f32, to: f32, steps: i32, rough: bool) -> Hit {
  var none = Hit(-1.,Piece(vec3f(0.),0.,vec3f(0.)));
  let o = from_eye+lift(size);
  // Only within the thickness of the ring.
  let high = 7.;
  let mid = lift(size).y;
  var t = 0.;
  var end = to;
  if (abs(d.y) > 1e-5) {
    let a = (mid-high-o.y)/d.y;
    let b = (mid+high-o.y)/d.y;
    t = max(0.,min(a,b));
    end = min(end,max(a,b));
  } else if (abs(o.y-mid) > high) { return none; }
  let inv = 1./select(d,vec3f(1e-6),abs(d) < vec3f(1e-6));
  let way = sign(inv);
  var cell = floor((o+d*(t+1e-3))/size);
  for (var i = 0; i < steps; i++) {
    if (t > end) { break; }
    let one = piece(cell,size);
    if (one.r > 0.) {
      let c = o-one.at;
      let b = dot(c,d);
      let disc = b*b-dot(c,c)+one.r*one.r;
      let into = -b-sqrt(max(disc,0.));
      if (disc > 0. && into > 0. && into < end && !taken(one.at,one.r,size)) {
        if (rough) { return Hit(into,shown(one,size)); }
        var s = into;
        for (var k = 0; k < 24; k++) {
          let gap = chunk(o+d*s-one.at,one);
          if (gap < .0008*s) { return Hit(s,shown(one,size)); }
          s += gap;
          if (s > into+2.*one.r) { break; }
          if (k == 23 && gap < .02*one.r) { return Hit(s,shown(one,size)); }
        }
      }
    }
    let next = ((cell+.5+.5*way)*size-o)*inv;
    t = min(next.x,min(next.y,next.z));
    cell += way*vec3f(next <= vec3f(t));
  }
  return none;
}

@fragment fn fs_main(@location(0) uv: vec2f, @builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let d = turned(through(params.camera,uv));
  let o = turned(params.camera.eye.xyz);
  var behind = textureLoad(under,vec2i(pixel.xy),0);
  // From space the ring is a sheet. Close by it is pieces, with the dark between them.
  let sheet = -o.y/select(d.y,1e-5,abs(d.y) < 1e-5);
  if (sheet > 0. && sheet < 900.) { behind = vec4f(mix(vec3f(.004,.0045,.006),behind.rgb,max(smoothstep(FAR*.35,FAR*1.6,sheet),1.-params.cover)),behind.a); }
  let jitter = dither(params.camera,pixel.xy);
  var hit = walk(o,d,2.9,FAR,56,false);
  let house = walk(o,d,17.,select(FAR,min(FAR,hit.t),hit.t > 0.),12,false);
  if (house.t > 0.) { hit = house; }
  // Pebbles fill the gaps close by.
  let small = walk(o,d,.62,select(12.,min(12.,hit.t),hit.t > 0.),32,false);
  if (small.t > 0.) { hit = small; }
  let sun = turned(params.sun.xyz);
  // Ice dust between the pieces lights up towards the Sun.
  let ahead = max(dot(d,sun),0.);
  let air = vec3f(.62,.66,.72)*(.012+.10*pow(ahead,6.))*(1.-exp(-select(FAR,hit.t,hit.t > 0.)*.02))*exp(-abs(d.y)*3.);
  if (hit.t < 0.) { return vec4f(behind.rgb+air*params.cover,min(behind.a*SCALE,6e4)); }
  let one = hit.one;
  let p = o+d*hit.t;
  let q = p-one.at;
  let e = max(.0012*hit.t,.006*one.r);
  let base = chunk(q,one);
  let n = normalize(vec3f(chunk(q+vec3f(e,0.,0.),one),chunk(q+vec3f(0.,e,0.),one),chunk(q+vec3f(0.,0.,e),one))-base);
  let shape = own(q,one);
  let fine = 1.-smoothstep(5.,24.,hit.t);
  // Snow packs onto most of it. Where a face broke off, the ice underneath is bare.
  let laid = noise(shape*2.4+one.seed*13.)*.65+noise(shape*9.+one.seed*7.)*.35;
  let frost = smoothstep(.24,.40,laid+.22*(one.seed.y-.40));
  let bumps = (vec3f(noise(q*34.),noise(q*34.+9.),noise(q*34.+17.))-.5)*.6+(vec3f(noise(q*11.),noise(q*11.+9.),noise(q*11.+17.))-.5)*.6;
  let m = normalize(n+bumps*mix(.10,.42,frost)*fine);
  let shade = walk(p+n*(.03+.05*one.r),normalize(sun+(hash(vec3f(pixel.xy,jitter))-.5)*.05),2.9,16.,9,true);
  let open = select(1.,.06,shade.t > 0.);
  // Into the ice: light that comes in from the Sun, scatters off cracks and bubbles, and turns blue
  // the farther it has gone.
  let bent = refract(d,n,.76);
  let stride = one.r*.24;
  var glow = vec3f(0.);
  for (var i = 0; i < select(4,2,hit.t > 30.); i++) {
    let s = (f32(i)+.25+.6*jitter)*stride;
    let at = q+bent*s;
    if (chunk(at,one) > 0. && i > 0) { break; }
    let b = dot(at,sun);
    let out = -b+sqrt(max(b*b-dot(at,at)+one.r*one.r*.72,0.));
    let crack = .22+1.5*smoothstep(.50,.72,noise(own(at,one)*vec3f(4.,11.,5.)+one.seed*3.));
    glow += select(1.,2.,hit.t > 30.)*exp(-vec3f(1.42,1.02,.80)*(s+out)/one.r)*crack;
  }
  glow *= vec3f(.33,.31,.32)*(.55+1.9*pow(ahead,3.));
  let edge = pow(1.-max(dot(m,-d),0.),4.);
  let key = max(dot(m,sun),0.);
  // Saturn fills half the sky, and lights the side that faces it.
  let planet = max(dot(m,turned(vec3f(-.95,.1,0.)))*.6+.4,0.);
  let bounce = reflect(d,m);
  let mirror = vec3f(.30,.21,.12)*smoothstep(.2,.9,dot(bounce,turned(vec3f(-.95,.1,0.))))+vec3f(.02,.025,.035);
  let shine = pow(max(dot(bounce,sun),0.),140.)*7.*open;
  let clear = glow*open+mirror*(.05+.95*edge)+shine*(.12+.88*edge)+vec3f(.010,.020,.032);
  let dirt = mix(vec3f(.70,.62,.52),vec3f(.90,.93,.97),smoothstep(.2,.55,noise(shape*1.7+one.seed*5.)*.6+one.seed.z*.55));
  let spark = step(.982,hash(floor(q*130.)+3.).x)*fine*pow(max(dot(n,normalize(sun-d)),0.),5.)*3.;
  let snow = dirt*(vec3f(1.,.95,.87)*((key*.9+.10*max(dot(m,sun)+.35,0.))*open)+vec3f(.15,.112,.07)*planet+vec3f(.012,.017,.027))+glow*open*.42+spark*open;
  var color = mix(clear,snow,frost)+air;
  color = mix(color,behind.rgb+air,smoothstep(FAR*.3,FAR*.95,hit.t));
  return vec4f(mix(behind.rgb,color,smoothstep(0.,.08,params.cover)),hit.t);
}
