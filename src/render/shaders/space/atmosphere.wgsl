import { sphere, sunward } from "./sphere.wgsl"

struct Air { beta: vec3f, mie: f32, height: f32, top: f32 }
fn air(id: i32) -> Air {
  // Scale heights are exaggerated about ten times so the shell reads on screen.
  if (id == 3) { return Air(vec3f(3.8,9.,22.),1.1,.0088,1.06); }
  if (id == 2) { return Air(vec3f(8.,8.4,8.2),7.,.0045,1.028); }
  if (id == 4) { return Air(vec3f(2.6,2.6,2.9),.9,.0050,1.03); }
  if (id == 5 || id == 6) { return Air(vec3f(2.6,4.4,7.6),1.6,.0075,1.04); }
  if (id > 6) { return Air(vec3f(1.8,4.6,8.),1.2,.0065,1.035); }
  return Air(vec3f(0),0.,.01,0.);
}

export struct Scatter { light: vec3f, through: vec3f }
// Single scattering through an exponential atmosphere, lit by one Sun.
export fn atmosphere(o: vec3f, d: vec3f, end: f32, id: i32, jitter: f32, steps: i32) -> Scatter {
  let a = air(id);
  if (a.top == 0.) { return Scatter(vec3f(0),vec3f(1)); }
  let span = sphere(o,d,a.top);
  if (span.x > span.y || span.y < 0.) { return Scatter(vec3f(0),vec3f(1)); }
  let start = max(span.x,0.);
  if (start >= end) { return Scatter(vec3f(0),vec3f(1)); }
  let dt = (min(span.y,end)-start)/f32(steps);
  let mu = dot(d,sunward);
  let rayleigh = .0597*(1.+mu*mu);
  let g = .8;
  let mie = .1194*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
  var depth = 0.;
  var light = vec3f(0);
  for (var i = 0; i < steps; i++) {
    let p = o+d*(start+(f32(i)+jitter)*dt);
    let density = exp((1.-length(p))/a.height)*dt;
    depth += density;
    // The planet's own shadow, softened by refraction.
    let b = dot(p,sunward);
    let miss = length(p-b*sunward);
    let lit = select(smoothstep(.985,1.004,miss),1.,b>0.);
    if (lit > 0.) {
      let exit = sphere(p,sunward,a.top).y/4.;
      var toSun = 0.;
      for (var j = 0; j < 4; j++) {
        toSun += exp((1.-length(p+sunward*exit*(f32(j)+.5)))/a.height)*exit;
      }
      let through = exp(-(a.beta+a.mie*1.1)*min(depth+toSun,8.));
      light += density*through*lit;
    }
  }
  return Scatter(light*(a.beta*rayleigh+a.mie*mie*vec3f(1.,.93,.82))*8.5,exp(-(a.beta+a.mie*1.1)*depth*.8));
}
