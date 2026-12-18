struct Params {
  first: vec4f, second: vec4f, moon: vec4f, // projected centre, radius, sun angle
  look: vec4f,
  inspection: vec2f,
  bodies: vec2f, aspect: f32, travel: f32,
  spin: f32, tilt: f32, focus: f32, angle: f32, elapsed: f32, cooling: f32, reveal: f32,
}
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var globe: texture_2d<f32>;
@group(0) @binding(2) var clouds: texture_2d<f32>;
@group(0) @binding(3) var cities: texture_2d<f32>;
@group(0) @binding(4) var rings: texture_2d<f32>;
@group(0) @binding(7) var europa: texture_2d<f32>;
@group(0) @binding(8) var enceladus: texture_2d<f32>;
@group(0) @binding(6) var neighbor: texture_2d<f32>;
@group(0) @binding(9) var detail: texture_2d<f32>;
@group(0) @binding(5) var linearSampler: sampler;

fn turn(p: vec2f, a: f32) -> vec2f {
  return vec2f(p.x*cos(a)-p.y*sin(a), p.x*sin(a)+p.y*cos(a));
}

fn ring(r: f32) -> vec4f {
  let u = (r - 1.15) / 1.18;
  if (u < 0 || u > 1) { return vec4f(0); }
  return textureSampleLevel(rings, linearSampler, vec2f(u,0.5), 0);
}

fn planet(uv: vec2f, mark: vec4f, id: i32, surfaceMap: texture_2d<f32>) -> vec4f {
  if (mark.z < .0005) { return vec4f(0); }
  let saturn = id == 6;
  let sun = id == 0;
  let hues = array<vec3f,11>(
    vec3f(1,.34,.045), vec3f(.52,.5,.5), vec3f(1,.53,.12),
    vec3f(.19,.57,1), vec3f(1,.39,.19), vec3f(1,.76,.53),
    vec3f(1,.81,.56), vec3f(.42,.93,1), vec3f(.19,.42,1), vec3f(.82,.71,.55), vec3f(.7,.82,.95));
  let thermalView = params.reveal*(1.-params.focus);
  let oceanStage = select(0.,params.reveal,id==4);
  let hue = mix(hues[id],vec3f(.28,.65,1.),oceanStage);
  let p = (uv-mark.xy)*vec2f(params.aspect,-1)/mark.z;
  if (dot(p,p) > select(2.9,5.5,saturn)) { return vec4f(0); }
  let r = length(p);
  let storyLight = normalize(vec3f(mix(.83,-.63,smoothstep(.35,.8,mark.x)),.72,mark.w));
  let sunDirection = vec3f(turn(vec2f(sin(params.angle),0.),-.22),cos(params.angle));
  let light = normalize(mix(storyLight,sunDirection,params.focus));
  let edge = smoothstep(-.72,.92,dot(p,light.xy));
  let haze = select(select(.03,select(1.,.55,id>4),id!=1 && id<9)*edge,1.,sun);
  let d = abs(1.-r);
  var glow = hue * haze * (.85*exp(-d*80.) + .33*exp(-d*17.) + .085*exp(-d*7.));
  if (sun && d < .7) {
    // Anchor each plume to the limb, independent of surface rotation.
    let angle = atan2(p.y,p.x);
    let t = params.elapsed;
    let stretch = .14*sin(t*1.35 + 3.*sin(angle*9.)) + .08*sin(t*2.1 + 4.*cos(angle*17.));
    let height = d/(1.+stretch*smoothstep(1.,1.025,r));
    let uvRay = vec2f(angle/3.141593 + .47 + height*height*.13, .47 + height*.65);
    let rays = textureSampleLevel(surfaceMap,linearSampler,uvRay,0).g;
    glow = hue * ((.46+.55*rays)*exp(-height*64.) + (.16+.42*rays*rays)*exp(-height*13.) + .085*exp(-d*6.)) + vec3f(1.,.63,.32)*.105*exp(-d*5.);
  }
  if (id == 3) {
    glow += vec3f(1.,.26,.04)*thermalView*.43*exp(-d*14.);
  }
  var result = vec4f(glow,max(glow.r,max(glow.g,glow.b)));
  var look = select(params.look.zw,params.look.xy,f32(id)==params.bodies.x);
  if (id==3 && params.travel>7.) { look += vec2f(.077,.58)*params.reveal; }
  if (id==9) { look = vec2f(.48,.22); }
  if (id==10) { look = vec2f(.34,.58); }
  look += params.inspection*params.focus;
  let tilt = clamp(look.y+params.tilt,-1.52,1.52);
  let pitch = clamp(.225+tilt,.09,.92);
  let axis = vec3f(turn(vec2f(0,cos(pitch)),.406),sin(pitch));
  let z = sqrt(max(0.,1.-r*r));
  if (r <= 1.) {
    let n = vec3f(p,z);
    let xy = turn(p,select(select(.18,1.43,id==7),-.406,saturn));
    let yz = turn(vec2f(xy.y,z),select(tilt,pitch,saturn));
    let st = vec2f(look.x+atan2(xy.x,yz.y)/6.283185-params.spin,.5-asin(clamp(yz.x,-1.,1.))/3.141593);
    var albedo = textureSampleLevel(surfaceMap,linearSampler,st,0).rgb;
    if (id>=9) {
      // The spacecraft mosaics are monochrome. Bring out the fracture lines in grazing light.
      let relief = textureSampleLevel(surfaceMap,linearSampler,st+vec2f(.001,-.001),0).r-albedo.r;
      albedo = (albedo+relief*.65)*hue*1.63;
    }
    var diffuse = dot(n,light);
    var emission = vec3f(0);
    if (id == 2 && params.travel <= 6.) {
      let veil = textureSampleLevel(detail,linearSampler,st+vec2f(.0009*params.elapsed,0.),0).rgb;
      let sweep = params.reveal*1.75 - (.5-.46*p.x+.28*(veil.g-.6));
      let clear = smoothstep(.12,.56,sweep);
      albedo = mix(veil*vec3f(1.05,1.08,1.12),albedo,clear);
    }
    if (oceanStage > 0.) {
      // MOLA heights span -6 to +6 km. Flood the lowlands up to an illustrative -2.5 km.
      let elevation = textureSampleLevel(detail,linearSampler,st,0).r;
      let depth = mix(-.02,3.5/12.,oceanStage) - elevation;
      let sea = smoothstep(-.004,.004,depth);
      let glint = pow(max(dot(n,normalize(light+vec3f(0,0,1))),0.),80.);
      let water = mix(vec3f(.12,.49,.54),vec3f(.025,.12,.23),smoothstep(.0,.08,depth));
      albedo = mix(albedo,water+glint*vec3f(.88,.81,.65),sea);
      let mist = textureSampleLevel(clouds,linearSampler,st+vec2f(.21,.0),0).r;
      albedo = mix(albedo,vec3f(.96,.92,.86),mist*.6*oceanStage);
    }
    if (id == 3) {
      let cloud = textureSampleLevel(clouds,linearSampler,st-vec2f(.03*params.spin,0),0).r;
      let ocean = smoothstep(.015,.14,albedo.b-albedo.r);
      let spec = pow(max(dot(n,normalize(light+vec3f(0,0,1))),0.),44.);
      albedo = mix(albedo*vec3f(.84,.92,1.04)+ocean*spec*.55, vec3f(1),min(1.,cloud*1.35));
      // Illustrate ice spreading from the poles, without predicting its extent.
      let cold = max(params.cooling,0.);
      let latitude = abs(yz.x) + .18*(cloud-.5) + .1*albedo.g;
      let ice = smoothstep(1.2-cold,1.4-cold,latitude);
      albedo = mix(albedo,vec3f(.53,.67,.8)+.32*albedo,ice);
      albedo += max(-params.cooling,0.)*(albedo*vec3f(.48,.28,.08)+vec3f(.09,.04,0.));
      if (thermalView > 0.) {
        // False colour illustration of thermal emission. Cold cloud tops stay dark.
        let heat = clamp(.83-.55*abs(yz.x)-cloud*.5+.15*albedo.r,0.,1.);
        let thermal = mix(vec3f(.04,.026,.13),vec3f(.76,.19,.075),smoothstep(.28,.78,heat))
          + vec3f(.24,.69,.38)*smoothstep(.65,.94,heat);
        let reveal = smoothstep(0.,.42,thermalView*1.42-.5*(1.+p.x));
        albedo *= 1.-reveal;
        emission = thermal*reveal*(.32+.68*z);
      }
      let night = textureSampleLevel(cities,linearSampler,st,0).rgb;
      emission += mix(night*night*1.65,night*vec3f(1.7,1.36,1.1),1.-smoothstep(.2,.8,abs(params.travel-8.)))*(1.-thermalView)*(1.-smoothstep(-.42,.02,diffuse))*(1.-cloud*.75);
    }
    if (saturn) {
      let t = -dot(n,axis)/dot(light,axis);
      if (t>0.) { diffuse *= 1.-.84*ring(length(n+t*light)).a; }
    }
    let day = smoothstep(-.31,.48,diffuse)*(.54+.46*max(0.,diffuse));
    var color = albedo*(.058+day*select(1.17,1.,id>4))+emission+vec3f(.004,.008,.024);
    color += hue*haze*pow(1.-z,2.)*.93;
    if (sun) {
      // Layer progressively finer filaments in rotating surface coordinates.
      let flow = st*vec2f(4.,9.) + albedo.gb*.018;
      let strand = textureSampleLevel(surfaceMap,linearSampler,vec2f(flow.x,.3+.4*abs(fract(flow.y)*2.-1.)),0).gb;
      let grain = textureSampleLevel(surfaceMap,linearSampler,vec2f(st.x*14.,.3+.4*abs(fract(st.y*32.)*2.-1.))+strand*.008,0).g;
      let heat = clamp(dot(albedo,vec3f(.22,.55,.18)) + (strand.x-.55)*.34 + (grain-.55)*.28,0.,1.);
      let plasma = vec3f(.68+.62*heat, .08+.95*heat*heat, .025+.78*pow(heat,5.));
      color = plasma*(.64+.46*z);
    }
    result = vec4f(color+glow,1);
  }
  if (id==10 && r>1.) {
    // Backlit ice jets fan out beyond the south polar limb.
    let pole = turn(p,.18);
    let spread = .017 + d*.18;
    let jets = exp(-abs(pole.x+.06+d*.3)/spread)
             + exp(-abs(pole.x-.04+d*.06)/spread)
             + exp(-abs(pole.x-.14-d*.26)/spread);
    let spray = jets*smoothstep(.75,1.,-pole.y)*exp(-d*6.);
    result += vec4f(.48,.74,1.,1.)*spray;
  }
  if (saturn) {
    // Intersect the viewing ray with the tilted ring plane, then test the ray to the Sun.
    let depth = -dot(axis.xy,p)/axis.z;
    if (r>1. || depth>z) {
      let hit = vec3f(p,depth);
      let band = ring(length(hit));
      let shadow = length(hit-light*min(0.,dot(hit,light)));
      let brightness = .22+1.23*smoothstep(.97,1.04,shadow);
      result = mix(result,vec4f(band.rgb*brightness,1.),band.a);
    }
  }
  if (sun && params.focus > 0.) {
    let separation = params.angle*.66;
    let silhouette = length(p-vec2f(separation,0.)) - 1.005;
    let corona = vec3f(1.,.84,.62)*exp(-d*7.-abs(separation)*5.);
    result += vec4f(corona,corona.r);
    result = mix(result,vec4f(.003,.005,.012,1.),params.focus*(1.-smoothstep(-.003,.003,silhouette)));
  }
  return result;
}

// Project sparse foreground stars past the camera at two depths.
fn stars(view: vec2f, layer: f32) -> f32 {
  let z = fract(params.travel*.23+layer*.53);
  let depth = 1.35-z;
  let coord = (view*depth+vec2f(.16*params.travel,.08*sin(params.travel)))*14.*layer;
  let cell = floor(coord);
  let seed = fract(vec3f(cell.xyx)*vec3f(.1031,.103,.0973));
  let h = seed+dot(seed,seed.yzx+33.33);
  let point = fract((h.xxy+h.yzz)*h.zyx);
  let delta = fract(coord)-(.1+.8*point.xy);
  let size = .012*layer*depth;
  return (.5-.5*cos(z*6.283185)) * point.z*point.z * .65 * exp(-dot(delta,delta)/(size*size));
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let selected = params.bodies.x;
  let lunar = abs(params.travel-13.)<.5 || abs(params.travel-15.)<.5;
  let targetMark = vec4f(.5,.5,select(.37,.2,selected==6.)*min(1.,params.aspect),params.first.w);
  let a = planet(uv,mix(params.first,targetMark,select(params.focus,0.,lunar)),i32(params.bodies.x),globe);
  let b = planet(uv,params.second,i32(params.bodies.y),neighbor);
  var scene = a + b*(1.-a.a)*(1.-params.focus);
  // Follow one light from the horizon to the approaching solar disc.
  if (params.travel > .65 && params.travel < 3.55) {
    let aspect = vec2f(params.aspect,1.);
    var star = select(params.second,params.first,params.travel>=2.);
    if (params.travel < 1.) {
      star = vec4f(params.first.xy+vec2f(.775,-.659)*params.first.z/aspect,0.,0.);
    }
    let close = smoothstep(.01,.22,star.z);
    let offset = (uv-star.xy)*aspect;
    let r = length(offset);
    let bloom = exp(-r*mix(14.,8.,close))*.56 + exp(-r*49.)*1.95;
    let streak = exp(-abs(offset.y)*420.-abs(offset.x)*6.)*.52;
    let visible = smoothstep(.65,.94,params.travel)*(1.-smoothstep(3.,3.55,params.travel));
    let eclipse = 1.-smoothstep(.0,.85,params.cooling);
    let flare = vec3f(1.,.83,.56)*(bloom+streak)*visible*eclipse*(1.-params.focus)*mix(1.,.24,close);
    scene = vec4f(scene.rgb+flare,max(scene.a,min(1.,flare.r)));
  }
  if (lunar) { scene *= 1.-params.focus; }
  if (params.moon.z > 0.) {
    let moonMark = vec4f(params.moon.xy,params.moon.z*min(1.,params.aspect/1.55),params.moon.w);
    let mark = mix(moonMark,select(vec4f(0.),vec4f(.5,.5,.32*min(1.,params.aspect),.78),lunar),params.focus);
    var moon: vec4f;
    if (params.travel < 13.5) {
      moon = planet(uv,mark,9,europa);
    } else {
      moon = planet(uv,mark,10,enceladus);
    }
    scene = moon+scene*(1.-moon.a);
  }
  // A distant Sun ahead of the return flight from Neptune.
  if (abs(params.travel-19.)<.5) {
    let v = (uv-vec2f(.545,.265))*vec2f(params.aspect,1.);
    let r = length(v);
    let shine = exp(-r*620.)*4. + .4*exp(-r*58.) + .3*exp(-abs(v.y)*900.-abs(v.x)*32.);
    scene += vec4f(1.,.89,.7,1.)*shine*(1.-smoothstep(.15,.5,abs(params.travel-19.)))*(1.-params.focus);
  }
  if (scene.a >= 1.) { return scene; }
  let view = (uv-.5)*vec2f(params.aspect,1);
  let dust = stars(view,1.) + stars(view,2.4);
  return scene + vec4f(dust*vec3f(.78,.87,1.),dust)*(1.-scene.a);
}
