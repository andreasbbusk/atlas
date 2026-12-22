import { Camera, dither, through } from "../lib/camera.wgsl"
import { noise } from "../lib/noise.wgsl"
import { receive } from "../lib/shadow.wgsl"
import { GLOW, droplets, landing } from "./dust.wgsl"
import { billows } from "./billows.wgsl"

// Venus, from above the clouds down to the ground.
struct Params {
  camera: Camera,
  elapsed: f32,
  cover: f32, // how much of the picture is the ground's
  probe: vec4f, // where the lander is, reach of its shadow map
  flash: vec4f, // where lightning strikes, and how bright
  act: vec2f, // droplets rushing past, seconds since the landing
}
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var tile: texture_2d<f32>; // repeating noise: two cloudy, one fine
@group(0) @binding(2) var plains: texture_2d<f32>; // height, slopes
@group(0) @binding(3) var slabs: texture_2d<f32>; // scanned rock: normal xy, height
@group(0) @binding(4) var tone: texture_2d<f32>; // colour, occlusion
@group(0) @binding(5) var wrapped: sampler;
@group(0) @binding(6) var under: texture_2d<f32>; // the view from space, while one gives way to the other
@group(0) @binding(7) var machine: texture_2d<f32>;
@group(0) @binding(8) var shadow: texture_2d<f32>;
@group(0) @binding(9) var clamped: sampler;

fn soft(uv: vec2f) -> vec3f { return textureSampleLevel(tile,wrapped,uv,0.).rgb; }
fn level(t: f32, texel: f32) -> f32 { return max(0.,log2(params.camera.eye.w*t/texel)); }

const SLAB = 15.; // width of one scan in the scene
fn broad(p: vec2f) -> vec4f { return textureSampleLevel(plains,wrapped,(p+vec2f(80.,40.))/160.,0.); }
// Two turned copies of the scan, traded by slow noise, so the repeat never shows.
struct Scan { shape: vec3f, tone: vec2f }
fn scan(p: vec2f, lod: f32) -> Scan {
  let k = smoothstep(.42,.56,soft(p*.013).r);
  let q = vec2f(.8*p.x-.6*p.y,.6*p.x+.8*p.y)*1.31+3.7;
  let a = textureSampleLevel(slabs,wrapped,p/SLAB,lod).rgb;
  let b = textureSampleLevel(slabs,wrapped,q/SLAB,lod).rgb;
  let nb = b.xy*2.-1.;
  let turned = vec2f(.8*nb.x-.6*nb.y,.6*nb.x+.8*nb.y);
  let ta = textureSampleLevel(tone,wrapped,p/SLAB,lod).rg;
  let tb = textureSampleLevel(tone,wrapped,q/SLAB,lod).rg;
  return Scan(vec3f(mix(a.xy*2.-1.,turned,k),mix(a.z,b.z,k)),mix(ta,tb,k));
}
fn slabHeight(p: vec2f, lod: f32) -> f32 {
  let k = smoothstep(.42,.56,soft(p*.013).r);
  let q = vec2f(.8*p.x-.6*p.y,.6*p.x+.8*p.y)*1.31+3.7;
  return mix(textureSampleLevel(slabs,wrapped,p/SLAB,lod).b,textureSampleLevel(slabs,wrapped,q/SLAB,lod).b,k);
}
const RELIEF = .5;

// Air this thick is its own light source. It pales with height, from rust to cream.
fn air(d: vec3f, y: f32) -> vec3f {
  let up = clamp(y/60.,0.,1.);
  let low = mix(vec3f(.30,.105,.022),vec3f(.80,.37,.105),pow(max(dot(d,GLOW),0.)*.5+.5,3.));
  let high = mix(vec3f(.42,.27,.115),vec3f(.68,.52,.31),pow(max(dot(d,GLOW),0.)*.5+.5,3.));
  return mix(low,high,up*up*(3.-2.*up));
}
fn overcast(d: vec3f, y: f32) -> vec3f {
  // The underside of the clouds, seen through forty kilometres of haze.
  let p = d.xz/(max(d.y,0.)+.13);
  let n = soft(p*.021+vec2f(params.elapsed*.0008,0.)).r+.5*soft(p*.057-vec2f(0.,params.elapsed*.0011)).g;
  let base = air(d,y)*mix(1.,.24,smoothstep(.03,.40,d.y)*(1.-smoothstep(10.,40.,y)));
  // Lightning high up comes through as a glow that spreads across the haze.
  let way = normalize(vec3f(params.flash.x-params.camera.eye.x,26.,params.flash.z-params.camera.eye.z));
  let glow = params.flash.w*vec3f(1.,.80,.56)*(.7*pow(max(dot(d,way),0.),9.))*smoothstep(-.05,.12,d.y);
  return base*(1.+(n-.74)*1.05*smoothstep(-.02,.3,d.y))+glow*(.6+.8*n);
}

const DECK = 62.;
// Broad swells under small billows, as soft as the real deck.
fn tops(p: vec2f, t: f32) -> f32 {
  let drift = vec2f(params.elapsed*.0003,0.);
  let a = soft(p*.0031+drift);
  let b = soft(p*.0119-drift*2.+a.rg*.05);
  let c = soft(p*.027+b.rg*.06);
  // Folding the noise makes round heads with creases between them.
  let heads = 1.-abs(2.*b.g-1.);
  let small = 1.-abs(2.*c.r-1.);
  return DECK-15.+a.r*20.+heads*heads*7.+(small*small-.4)*4.2*exp(-t*.004);
}
struct Veil { light: vec3f, through: f32, at: f32 }
const HAZE = vec3f(.60,.49,.33);
fn clouds(o: vec3f, d: vec3f, jitter: f32, limit: f32) -> Veil {
  let top = DECK+7.;
  let floor = 34.;
  var t = 0.;
  if (o.y > top) {
    if (d.y > -.004) { return Veil(vec3f(0),1.,6e4); }
    t = (top-o.y)/d.y;
  }
  if (o.y < floor && d.y <= .001) { return Veil(vec3f(0),1.,6e4); }
  // From below, the deck dissolves into the air long before the horizon.
  var seen = 1.;
  if (o.y < floor) {
    t = (floor-o.y)/d.y;
    seen = exp(-t*.022);
    if (seen < .01) { return Veil(vec3f(0),1.,6e4); }
  }
  // Sinking out of it, the deck thins towards the horizon first, or its edge would draw a line there.
  seen *= mix(smoothstep(-.02,.3,d.y),1.,smoothstep(30.,46.,o.y));
  var light = vec3f(0);
  var through = 1.;
  var at = 6e4;
  for (var i = 0; i < 64; i++) {
    if (t > limit) { break; }
    let p = o+d*t;
    if ((p.y < floor && d.y < 0.) || (p.y > top && d.y > 0.)) { break; }
    let h = tops(p.xz,t);
    let gap = p.y-h;
    // Stride through clear air, then take short steps into the cloud.
    if (gap > .9) { t += max(gap*.5,.01*t); continue; }
    let step = (.45+max(-gap,0.)*.22+t*.006)*(.6+.8*jitter)
      // Nearby the mist is too thin to need many samples.
      *mix(4.,1.,smoothstep(10.,50.,t));
    let wisps = billows(p);
    let density = smoothstep(.9,-2.2,gap+(wisps-.5)*5.)*(.2+.5*smoothstep(.3,.7,wisps))*smoothstep(floor,floor+12.,p.y)
      // These clouds are thin mist: things a stone's throw away stay clear.
      *mix(.035,1.,smoothstep(16.,64.,t));
    if (density > .001) {
      // A crest towards the Sun shades the hollow behind it.
      let ahead = max(tops(p.xz+GLOW.xz*3.2,t)-h,0.)+.6*max(tops(p.xz+GLOW.xz*9.,t)-h-1.5,0.);
      let hollow = smoothstep(.2,.75,wisps);
      let lit = mix(.5,1.,hollow)*exp(-max(-gap,0.)*.2)*exp(-ahead*.42*exp(min(gap,0.)*.35));
      let deck = mix(vec3f(.19,.118,.056),vec3f(.90,.75,.51),lit);
      let near = distance(p,vec3f(params.flash.x,DECK-9.,params.flash.z));
      let color = mix(air(d,p.y)*(.8+.4*wisps),deck,smoothstep(46.,57.,p.y))
        +vec3f(1.,.90,.80)*params.flash.w*1.5*exp(-near*.04)*(.3+wisps);
      let part = through*(1.-exp(-density*step*1.5));
      light += mix(color,HAZE,1.-exp(-t*.0025))*part;
      through -= part;
      if (at > 5e4 && through < .6) { at = t; }
      if (through < .01) { break; }
    }
    t += step;
  }
  // Whatever is left before the horizon is haze.
  if (d.y < 0. && o.y > DECK-6. && t < limit) { light += HAZE*through; through = 0.; }
  return Veil(light*seen,mix(1.,through,seen),at);
}

fn venus(o: vec3f, d: vec3f, jitter: f32, thing: vec4f) -> vec4f {
  // Above the clouds the sky is nearly black, with one bright layer along the horizon.
  let above = smoothstep(DECK-6.,DECK+4.,o.y);
  let rim = HAZE*exp(-max(d.y,0.)*16.)+(vec3f(.050,.052,.066)*exp(-max(d.y,0.)*3.)+vec3f(.62,.50,.34)*(.5*pow(max(dot(d,GLOW),0.),5.)+1.6*pow(max(dot(d,GLOW),0.),60.)))*(1.-exp(-max(d.y,0.)*16.));
  var color = mix(overcast(d,o.y),rim,above);
  var t = 0.;
  var hit = false;
  if (o.y < 58. && (d.y < .22 || o.y < 12.)) {
    // Nothing near the path rises above five.
    t = max(.02,(5.-o.y)/min(d.y,-.001)*step(5.,o.y));
    if (o.y > 5. && d.y > -.06) { t = 14.; }
    var last = t;
    for (var i = 0; i < 110; i++) {
      let p = o+d*t;
      let lod = level(t,SLAB/2048.)+1.2;
      let gap = p.y-broad(p.xz).x-slabHeight(p.xz,lod)*RELIEF;
      if (gap < .0012*t) { hit = true; break; }
      last = t;
      t += max(gap*.55,.004*t);
      if (t > 120.) { break; }
    }
    if (hit) {
      // Close in on the crossing, or slab edges come out as stairs.
      var a = last;
      var b = t;
      for (var i = 0; i < 5; i++) {
        let m = .5*(a+b);
        let p = o+d*m;
        if (p.y-broad(p.xz).x-slabHeight(p.xz,level(m,SLAB/2048.)+1.2)*RELIEF < 0.) { b = m; } else { a = m; }
      }
      t = b;
    }
  }
  if (hit) {
    let p = o+d*t;
    let lod = level(t,SLAB/2048.);
    let land = broad(p.xz);
    let rock = scan(p.xz,lod);
    let fine = scan(p.xz*4.7+9.,level(t,SLAB/2048./4.7));
    let near = exp(-t*.13);
    // The scans' green axis points up the image, against ours.
    let slope = land.yz-rock.shape.xy*vec2f(1.,-1.)*1.15*exp(-t*.012)-fine.shape.xy*vec2f(1.,-1.)*.4*near;
    let n = normalize(vec3f(-slope.x,1.,-slope.y));
    // Light comes from the whole sky, a little more from where the Sun must be.
    // The lander takes its share of the sky from the ground beneath it.
    let shade = mix(.14,1.,receive(shadow,clamped,(p-params.probe.xyz)/params.probe.w,vec3f(0.,1.,0.),jitter,.09,.004));
    // Thicker and thinner cloud passes over.
    let passing = 1.+.55*(soft(p.xz*.006+vec2f(params.elapsed*.004,params.elapsed*.0015)).r-.46);
    let sky = (.5+.5*n.y)*shade*passing;
    let key = max(dot(n,normalize(GLOW+vec3f(0.,.25,0.))),0.);
    let open = rock.tone.y*mix(1.,.55+.6*fine.tone.y,near)*smoothstep(-.05,.45,rock.shape.z);
    let basalt = mix(vec3f(.105,.075,.055),vec3f(.40,.285,.20),smoothstep(.12,.62,rock.tone.x*mix(1.,.6+.8*fine.tone.x,near)));
    color = basalt*vec3f(1.5,.74,.3)*(sky*.52+key*1.05*mix(.35,1.,shade))*mix(.22,1.,open);
    // Stone polished by hot, dense wind catches the sky at low angles.
    let shine = pow(1.-max(dot(n,-d),0.),5.)*open;
    color += overcast(reflect(d,n),0.)*shine*.32;
    // Shimmer and haze: far slopes dissolve into the colour of the air.
    // Hot dust creeps over the ground in banks.
    let bank = soft(p.xz*.021-vec2f(params.elapsed*.011,params.elapsed*.004)).r+.4*(soft(p.xz*.09-vec2f(params.elapsed*.03,0.)).g-.45);
    let thick = mix(.030,.019,smoothstep(2.,30.,o.y))*(1.+1.6*smoothstep(.42,.72,bank)*exp(-max(p.y,0.)*.5));
    color = mix(overcast(vec3f(d.x,max(d.y,0.),d.z),min(o.y,34.)),color,exp(-t*thick));
  } else if (o.y < 58. && d.y < 0.) {
    color = mix(color,overcast(vec3f(d.x,0.,d.z),min(o.y,34.)),1.-above);
  }
  var far = select(6e4,t,hit);
  var limit = 1e9;
  if (thing.a < 0. && -thing.a < far) {
    far = -thing.a;
    limit = far;
    color = mix(air(d,min(o.y,34.)),thing.rgb,exp(-far*.012));
  }
  if (o.y > 20.) {
    let veil = clouds(o,d,jitter,limit);
    color = color*veil.through+veil.light;
    if (veil.through < .5) { far = veil.at; }
  }
  return vec4f(color,select(far,-far,limit < 1e8 && far == limit));
}

@fragment fn fs_main(@location(0) uv: vec2f, @builtin(position) pixel: vec4f) -> @location(0) vec4f {
  var d = through(params.camera,uv);
  // Hot air over the plain bends the light that skims it.
  let hot = (1.-smoothstep(4.,12.,params.camera.eye.y))*exp(-pow((d.y+.015)/.045,2.));
  if (hot > .01) {
    let wave = noise(vec3f(d.x*70.+d.z*50.,d.y*240.-params.elapsed*1.5,params.elapsed*.6))-.5;
    d = normalize(d+vec3f(0.,wave*.0052*hot,0.));
  }
  let jitter = dither(params.camera,pixel.xy);
  var seen = venus(params.camera.eye.xyz,d,jitter,textureLoad(machine,vec2i(pixel.xy),0));
  let haze = air(d,min(params.camera.eye.y,34.));
  let dusty = landing(params.probe.xyz,params.act.y,params.camera.eye.xyz,d,abs(seen.a));
  seen = vec4f(mix(seen.rgb,haze*vec3f(.86,.74,.62),dusty*.88)+haze*droplets(params.camera.eye.xyz,d,params.act.x)*.8,seen.a);
  let above = textureLoad(under,vec2i(pixel.xy),0).rgb;
  return vec4f(mix(above,max(seen.rgb,vec3f(0.)),params.cover),seen.a);
}
