import { Camera, dither, onScreen } from "./lib/camera.wgsl"
import { noise } from "./lib/noise.wgsl"
import { onMap, receive } from "./lib/shadow.wgsl"
import { GLOW } from "./venus/dust.wgsl"

// The two machines: Perseverance, and Venera 13 under its parachute. Drawn before the ground,
// which then hides them, shades them with its air, and takes their shadow.
struct Params {
  camera: Camera,
  at: vec4f, // where it stands; w is the size of one unit of the model
  left: vec4f, top: vec4f, ahead: vec4f, // its own axes; left.w is how far the wheels turned
  sun: vec4f, sunlight: vec4f, // direction, then the reach of the shadow map; colour, then grain of dust
  high: vec4f, low: vec4f, // light from above and from the ground; high.w turns the head
  loose: f32, // parachute drift
  venus: f32,
  arm: vec4f, // how far the shoulder, the elbow and the wrist are turned; for Venera, how far its arm has dropped
}
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var paint_map: texture_2d<f32>;
@group(0) @binding(2) var shadow: texture_2d<f32>;
@group(0) @binding(3) var smooth_sampler: sampler;

struct In {
  @location(0) position: vec4f, @location(1) normal: vec4f, @location(2) uv: vec2f,
  @location(3) paint: vec4f, @location(4) matter: vec4f,
}
struct Out {
  @builtin(position) clip: vec4f,
  @location(0) world: vec3f, @location(1) normal: vec3f, @location(2) uv: vec2f,
  @location(3) paint: vec3f, @location(4) matter: vec4f, @location(5) own: vec3f, @location(6) part: f32,
}

// The robot arm bends at its shoulder, elbow and wrist. Each is a point in the plane it moves in:
// height, then how far ahead.
fn bend(q: vec2f, a: f32) -> vec2f { return vec2f(q.x*cos(a)+q.y*sin(a),q.y*cos(a)-q.x*sin(a)); }
const SHOULDER = vec2f(.823,1.342);
const ELBOW = vec2f(.823,2.161);
const WRIST = vec2f(1.576,2.161);
// Where Venera's arm turns: an angle around the probe, a distance and a height. ARM in tools/venera/instruments.mjs.
const HINGE = vec3f(3.76159,.86,.235);
struct Placed { world: vec3f, normal: vec3f, own: vec3f, part: f32 }
fn place(v: In) -> Placed {
  let part = round(v.position.w*32767.);
  var p = v.position.xyz;
  var n = v.normal.xyz;
  let unit = params.sunlight.w; // metres in one packed unit
  if (params.venus < .5) {
    if (part > .5 && part < 6.5) {
      let hub = array<vec2f,3>(vec2f(.263,-1.165),vec2f(.264,-.090),vec2f(.263,1.095))[i32(part-1.)/2]/unit;
      let a = params.left.w;
      let q = p.yz-hub;
      p = vec3f(p.x,hub+vec2f(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a)));
      n = vec3f(n.x,n.y*cos(a)-n.z*sin(a),n.y*sin(a)+n.z*cos(a));
    }
    if (part > 7.5) {
      let arm = params.arm.xyz;
      let q = p.yz*unit;
      let elbow = SHOULDER+bend(ELBOW-SHOULDER,arm.x);
      let wrist = elbow+bend(WRIST-ELBOW,arm.y);
      let a = select(select(arm.z,arm.y,part < 9.5),arm.x,part < 8.5);
      let r = select(select(wrist+bend(q-WRIST,a),elbow+bend(q-ELBOW,a),part < 9.5),SHOULDER+bend(q-SHOULDER,a),part < 8.5);
      p = vec3f(p.x,r/unit);
      n = vec3f(n.x,bend(n.yz,a));
    } else if (part > 6.5) {
      let neck = vec2f(-.56,.70)/unit;
      let a = params.high.w;
      let q = p.xz-neck;
      let r = vec2f(q.x*cos(a)+q.y*sin(a),-q.x*sin(a)+q.y*cos(a))+neck;
      p = vec3f(r.x,p.y,r.y);
      n = vec3f(n.x*cos(a)+n.z*sin(a),n.y,-n.x*sin(a)+n.z*cos(a));
    }
  } else if (part > 1.5) {
    // The arm that feels the ground drops outward about its hinge.
    let away = vec2f(cos(HINGE.x),sin(HINGE.x));
    let q = p*unit;
    let r = bend(vec2f(q.y-HINGE.z,dot(q.xz,away)-HINGE.y),-params.arm.x);
    let side = q.xz-away*dot(q.xz,away);
    let flat = side+away*(HINGE.y+r.y);
    p = vec3f(flat.x,HINGE.z+r.x,flat.y)/unit;
    let m = bend(vec2f(n.y,dot(n.xz,away)),-params.arm.x);
    let across = n.xz-away*dot(n.xz,away);
    n = vec3f(across.x+away.x*m.y,m.x,across.y+away.y*m.y);
  } else if (part > .5 && params.loose > 0.) {
    // Let go: it slows, the lander does not.
    let t = params.loose;
    p += vec3f(t*t*.5,t*t*2.2+t,-t*t*.3)/unit*.6;
  }
  let own = p*unit;
  let size = params.at.w*unit;
  return Placed(params.at.xyz+(params.left.xyz*p.x+params.top.xyz*p.y+params.ahead.xyz*p.z)*size,
    params.left.xyz*n.x+params.top.xyz*n.y+params.ahead.xyz*n.z,own,part);
}

@vertex fn vs_main(v: In) -> Out {
  let m = place(v);
  return Out(onScreen(params.camera,m.world,params.at.w*.4),m.world,m.normal,v.uv,v.paint.rgb*v.paint.rgb,v.matter,m.own,m.part);
}
struct Lit { @builtin(position) clip: vec4f, @location(0) depth: f32 }
@vertex fn vs_shadow(v: In) -> Lit {
  let m = place(v);
  let clip = onMap((m.world-params.at.xyz)/params.sun.w,params.sun.xyz);
  return Lit(clip,clip.z);
}
@fragment fn fs_shadow(v: Lit) -> @location(0) vec4f { return vec4f(v.depth,0.,0.,1.); }

@fragment fn fs_main(v: Out, @builtin(front_facing) front: bool) -> @location(0) vec4f {
  let view = normalize(params.camera.eye.xyz-v.world);
  var n = normalize(v.normal);
  if (dot(n,view) < 0.) { n = -n; }
  let probe = params.venus > .5;
  // Quilted cloth and thin metal are never quite smooth.
  let crease = select(0.,v.matter.w,probe);
  if (crease > 0.) {
    let q = v.own*vec3f(17.,23.,17.);
    let e = vec2f(.12,0.);
    let w = noise(q);
    n = normalize(n-crease*.55*(vec3f(noise(q+e.xyy),noise(q+e.yxy),noise(q+e.yyx))-w));
  }
  // How much of the sky this spot sees past the rest of the probe.
  let sky = select(1.,v.matter.z*v.matter.z*(3.-2.*v.matter.z),probe);
  let l = params.sun.xyz;
  var albedo = v.paint*pow(textureSampleLevel(paint_map,smooth_sampler,v.uv,0.).rgb,vec3f(2.2));
  var rough = v.matter.x;
  var metal = v.matter.y;
  // Dust settles on what faces up, and climbs from the wheels.
  let grit = noise(v.own*9.)*.6+noise(v.own*41.)*.4;
  let settled = select(
    clamp(smoothstep(.3,1.,n.y)*(.18+.5*grit)+smoothstep(.75,.05,v.own.y)*(.35+.45*grit),0.,.85),
    smoothstep(.6,.0,v.own.y)*.35*grit*step(v.part,.5),params.venus > .5);
  albedo = mix(albedo,params.low.rgb*.9,settled);
  metal *= 1.-settled;
  rough = mix(rough,.95,settled);

  let turn = dither(params.camera,v.clip.xy);
  let open = receive(shadow,smooth_sampler,(v.world-params.at.xyz)/params.sun.w+n*.012,l,turn,mix(.0014,.03,params.venus),mix(.0022,.004,params.venus));
  let nl = max(dot(n,l),0.)*open*mix(1.,sky,.6);
  let nv = max(dot(n,view),.02);
  let h = normalize(l+view);
  let a2 = pow(rough,4.);
  let nh = max(dot(n,h),0.);
  let f0 = mix(vec3f(.04),albedo,metal);
  let fresnel = f0+(1.-f0)*pow(1.-max(dot(h,view),0.),5.);
  let d = a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.));
  let k = pow(rough+1.,2.)/8.;
  let g = 1./(4.*(max(dot(n,l),.02)*(1.-k)+k)*(nv*(1.-k)+k));
  // The sky and the ground in every surface, sharper the smoother it is.
  let round = params.high.rgb*(.5+.5*n.y)+params.low.rgb*params.high.rgb*(.5-.5*n.y);
  let bounce = reflect(-view,n);
  let edge = mix(.05,.8,rough);
  var mirror = mix(params.low.rgb*params.high.rgb*.8,params.high.rgb*1.25,smoothstep(-edge,edge,bounce.y+.1*grit));
  if (probe) {
    // What bare metal shows on Venus: dark ground, a bright rim of haze, and one side of the sky aglow.
    let rim = exp(-abs(bounce.y-.06)*mix(9.,2.5,rough));
    let glow = pow(max(dot(bounce,GLOW)*.5+.5,0.),mix(14.,4.,rough));
    mirror = params.high.rgb*(mix(.16,.5,smoothstep(-edge,edge,bounce.y))+.5*rim*mix(1.,.6,rough)+1.7*glow);
  }
  // Under the body and between parts little light gets in.
  let tucked = mix(.45,1.,smoothstep(-.2,.7,n.y))*mix(.55,1.,open*.5+.5)*sky;
  let glancing = f0+(max(vec3f(1.-rough),f0)-f0)*pow(1.-nv,5.);
  let color = (albedo*(1.-metal)*(1.-fresnel)+min(d*g,12.)*fresnel)*params.sunlight.rgb*nl
    +(albedo*(1.-metal)*round+mirror*glancing)*tucked;
  // Behind the distance, a minus sign: this spot travels with the machine.
  return vec4f(max(color,vec3f(0.)),-distance(v.world,params.camera.eye.xyz));
}
