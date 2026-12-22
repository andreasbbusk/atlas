import { Camera, dither, onScreen } from "../lib/camera.wgsl"
import { noise, fbm } from "../lib/noise.wgsl"
import { onMap, receive } from "../lib/shadow.wgsl"
import { found } from "./cheyava.wgsl"
import { SUN } from "./sun.wgsl"

// The loose rocks of the valley: six scanned stones, scattered, turned and half buried.
struct Params {
  camera: Camera,
  rover: vec4f, // centre and reach of the sharp shadow map
  field: vec4f, // the same for the wide one
  onto: vec4f, // the map being drawn, when drawing one
  laser: vec4f, // how bright the spark is, which spot it is on, how many are done, how far into the pulse
  aim: vec2f, // the first spot, as the viewer aimed it
}
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var delta: texture_2d<f32>;
@group(0) @binding(2) var paint_map: texture_2d<f32>;
@group(0) @binding(3) var shape_map: texture_2d<f32>;
@group(0) @binding(4) var shadow: texture_2d<f32>;
@group(0) @binding(5) var clamped: sampler;

struct In {
  @location(0) position: vec4f, @location(1) normal: vec4f, @location(2) uv: vec2f,
  @location(3) paint: vec4f, @location(4) matter: vec4f,
  @location(5) place: vec4f, // x, z, half its width, how deep it sits in shares of that
  @location(6) turn: vec4f, // yaw, tilt, squash, seed
}
struct Placed { world: vec3f, normal: vec3f, above: f32 }
fn place(v: In) -> Placed {
  let c = vec2f(cos(v.turn.x),sin(v.turn.x));
  let k = vec2f(cos(v.turn.y),sin(v.turn.y));
  let lean = mat3x3f(vec3f(1.,0.,0.),vec3f(0.,k.x,k.y),vec3f(0.,-k.y,k.x));
  let spin = mat3x3f(vec3f(c.x,0.,c.y),vec3f(0.,1.,0.),vec3f(-c.y,0.,c.x));
  let flat = vec3f(1.,v.turn.z,1.);
  // The pack keeps each stone in shares of its largest coordinate, in paint's alpha.
  let p = spin*(lean*(v.position.xyz*flat));
  let n = normalize(spin*(lean*(v.normal.xyz/flat)));
  let uv = vec2f(v.place.x+10.34,57.55-v.place.y)/102.4;
  let g = textureSampleLevel(delta,clamped,uv,0.).rgb;
  let off = p*v.place.z;
  // It follows the slope it lies on.
  let y = g.x+dot(g.yz,off.xz)+off.y-v.place.w*v.place.z;
  return Placed(vec3f(v.place.x+off.x,y,v.place.y+off.z),n,off.y-v.place.w*v.place.z);
}
struct Out {
  @builtin(position) clip: vec4f,
  @location(0) world: vec3f, @location(1) normal: vec3f, @location(2) uv: vec2f, @location(3) above: f32, @location(4) seed: f32, @location(5) own: vec3f,
}
@vertex fn vs_main(v: In) -> Out {
  let m = place(v);
  return Out(onScreen(params.camera,m.world,.004),m.world,m.normal,v.uv,m.above,v.turn.w,v.position.xyz);
}
struct Lit { @builtin(position) clip: vec4f, @location(0) depth: f32 }
@vertex fn vs_shadow(v: In) -> Lit {
  let m = place(v);
  let clip = onMap((m.world-params.onto.xyz)/params.onto.w,SUN);
  return Lit(clip,clip.z);
}
@fragment fn fs_shadow(v: Lit) -> @location(0) vec4f { return vec4f(v.depth,0.,0.,1.); }

// SuperCam shoots a row of spots. Each pulse turns a speck of rock into glowing vapour, and the
// shock blows the dust off around it.
fn spotAt(k: f32) -> vec2f { return params.aim+vec2f(.034*k,.006*sin(k*2.3)); }
@fragment fn fs_main(v: Out) -> @location(0) vec4f {
  var n = normalize(v.normal);
  let far = distance(v.world,params.camera.eye.xyz);
  // The scan's own relief, laid along the way its map runs over the stone.
  let dp = dpdx(v.world);
  let dq = dpdy(v.world);
  let du = dpdx(v.uv);
  let dv = dpdy(v.uv);
  let r1 = cross(dq,n);
  let r2 = cross(n,dp);
  let t = r1*du.x+r2*dv.x;
  let b = r1*du.y+r2*dv.y;
  let size = max(dot(t,t),dot(b,b));
  let lod = clamp(log2(max(length(du),length(dv))*2304.),0.,5.);
  let bent = textureSampleLevel(shape_map,clamped,v.uv,lod).xyz*2.-1.;
  if (size > 0.) { n = normalize(n*bent.z+(t*bent.x-b*bent.y)*inverseSqrt(size)); }
  let shade = textureSampleLevel(paint_map,clamped,v.uv,lod).r;
  let grit = noise(v.world*2600.)*.6+noise(v.world*9000.)*.4;
  // Dark volcanic stone and paler mudstone, both rusted by the same dust.
  let dark = smoothstep(.35,.75,v.seed);
  var color = mix(vec3f(.40,.225,.14),vec3f(.17,.105,.078),dark)*(.35+1.4*shade);
  let dusted = clamp(smoothstep(.45,.95,n.y)*(.35+.7*grit)*mix(.9,.55,dark)+smoothstep(.0006,.00002,v.above)*(.5+.5*grit),0.,.95);
  var settled = dusted;
  if (v.seed > 1.5) {
    color = found(v.own.xz*.5)*(.55+.95*shade);
    settled *= .38*smoothstep(.35,.62,fbm(vec3f(v.own.xz*3.,11.),4))+.62*smoothstep(.0006,.0,v.above);
  }
  var glow = vec3f(0.);
  if (v.seed > 1.5 && n.y > 0.) {
    let q = v.own.xz*.5;
    for (var k = 0.; k < params.laser.z; k += 1.) {
      let off = distance(q,spotAt(k));
      if (off > .03) { continue; }
      let ragged = off*(1.+.5*(noise(vec3f(q*700.,k))-.5));
      settled *= smoothstep(.004,.013,ragged);
      color = mix(color*mix(1.25,1.,smoothstep(.003,.012,ragged)),vec3f(.045,.03,.026),smoothstep(.0046,.0028,ragged)*.9);
    }
    let off = distance(q,spotAt(params.laser.y));
    // A white-hot point, its violet cloud, and the light it throws on the stone around it.
    glow = params.laser.x*(vec3f(.92,.88,1.)*90.*exp(-off*off/.000012)+vec3f(.50,.42,1.)*3.2*exp(-off/.0052)+color*vec3f(.80,.76,1.)*.0085/(off*off+.0006));
    // The dust it blows off, spreading and thinning out.
    if (params.laser.w > 0. && off < .09) {
      let wide = .006+.030*sqrt(params.laser.w);
      let puff = exp(-pow((off*(1.+.4*(noise(vec3f(q*260.,params.laser.y))-.5))-wide)/(.35*wide),2.));
      settled = mix(settled,1.,puff*.6*(1.-params.laser.w));
    }
  }
  color = mix(color,vec3f(.37,.205,.118)*(.85+.3*grit),settled);
  let turn = dither(params.camera,v.clip.xy);
  let open = receive(shadow,clamped,(v.world-params.rover.xyz)/params.rover.w+n*.006,SUN,turn,.0016,.0022);
  let sun = max(dot(n,SUN),0.)*open;
  // The hollow where it meets the ground gets little of the sky.
  let tucked = mix(.35,1.,smoothstep(0.,.0022,v.above+.0008*n.y));
  color *= vec3f(2.05,1.86,1.62)*sun+(vec3f(.42,.315,.235)*(.55+.45*n.y)+vec3f(.16,.085,.05)*(.5-.5*n.y))*tucked;
  return vec4f(color+glow,far);
}
