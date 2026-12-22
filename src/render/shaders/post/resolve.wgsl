// Every frame looks through a slightly different part of each pixel. This pass carries the
// earlier frames along with the camera and blends them, so edges and soft matter come out
// smooth, and finer than any single frame was drawn.
struct Params {
  right: vec4f, up: vec4f, forward: vec4f, // now
  wasRight: vec4f, wasUp: vec4f, wasForward: vec4f, // one frame ago
  moved: vec4f, // eye now, minus eye then
  carried: vec4f, // the same for a machine: how far it has moved
  lens: vec2f, wasLens: vec2f,
  shift: vec2f, wasShift: vec2f,
  jitter: vec2f, // in screen units
  fresh: f32, // 1 starts over
  flash: f32, // lightning
}
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var scene: texture_2d<f32>; // colour, distance
@group(0) @binding(2) var history: texture_2d<f32>;
@group(0) @binding(3) var clamped: sampler;

// Compressed, so one blinding pixel cannot outvote its neighbours.
fn pack(c: vec3f) -> vec3f {
  let k = c/(1.+max(c.r,max(c.g,c.b)));
  return vec3f(dot(k,vec3f(.25,.5,.25)),dot(k,vec3f(.5,0.,-.5)),dot(k,vec3f(-.25,.5,-.25)));
}
fn unpack(y: vec3f) -> vec3f {
  let k = max(vec3f(y.x+y.y-y.z,y.x+y.z,y.x-y.y-y.z),vec3f(0.));
  return k/max(1.-max(k.r,max(k.g,k.b)),1e-3);
}
// Bicubic in five reads. Plain filtering would soften the picture a little more every frame.
fn earlier(uv: vec2f) -> vec3f {
  let size = vec2f(textureDimensions(history));
  let p = uv*size;
  let c = floor(p-.5)+.5;
  let f = p-c;
  let w0 = f*(-.5+f*(1.-.5*f));
  let w1 = 1.+f*f*(-2.5+1.5*f);
  let w2 = f*(.5+f*(2.-1.5*f));
  let w3 = f*f*(-.5+.5*f);
  let w12 = w1+w2;
  let a = (c-1.)/size;
  let b = (c+w2/w12)/size;
  let e = (c+2.)/size;
  var sum = vec4f(0.);
  sum += vec4f(textureSampleLevel(history,clamped,vec2f(b.x,a.y),0.).rgb,1.)*w12.x*w0.y;
  sum += vec4f(textureSampleLevel(history,clamped,vec2f(a.x,b.y),0.).rgb,1.)*w0.x*w12.y;
  sum += vec4f(textureSampleLevel(history,clamped,b,0.).rgb,1.)*w12.x*w12.y;
  sum += vec4f(textureSampleLevel(history,clamped,vec2f(e.x,b.y),0.).rgb,1.)*w3.x*w12.y;
  sum += vec4f(textureSampleLevel(history,clamped,vec2f(b.x,e.y),0.).rgb,1.)*w12.x*w3.y;
  return max(sum.rgb/sum.w,vec3f(0.));
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let size = vec2i(textureDimensions(scene));
  // Where this spot landed in the jittered frame, in its pixels.
  let at = (uv-params.jitter)*vec2f(size);
  let middle = vec2i(floor(at));
  var color = vec3f(0.);
  var total = 0.;
  var mean = vec3f(0.);
  var square = vec3f(0.);
  var low = vec3f(9.);
  var high = vec3f(-9.);
  var near = 1e9;
  var best = 0.;
  for (var y = -1; y <= 1; y++) {
    for (var x = -1; x <= 1; x++) {
      let cell = clamp(middle+vec2i(x,y),vec2i(0),size-1);
      let s = textureLoad(scene,cell,0);
      let c = pack(s.rgb);
      let off = vec2f(cell)+.5-at;
      let w = exp(-dot(off,off)*2.6);
      color += c*w;
      total += w;
      best = max(best,w);
      mean += c;
      square += c*c;
      low = min(low,c);
      high = max(high,c);
      // A minus sign marks a machine.
      if (abs(s.a) < abs(near)) { near = s.a; }
    }
  }
  color /= total;
  mean /= 9.;
  let spread = sqrt(max(square/9.-mean*mean,vec3f(0.)));

  let view = ((uv*2.-1.)*vec2f(1.,-1.)-params.shift)*params.lens;
  let d = normalize(params.forward.xyz+params.right.xyz*view.x+params.up.xyz*view.y);
  // The sky is too far away for the camera's own travel to show.
  let ray = select(params.moved.xyz+d*abs(near)-select(vec3f(0.),params.carried.xyz,near < 0.),d,near > 5e4);
  let ahead = dot(ray,params.wasForward.xyz);
  let was = vec2f(dot(ray,params.wasRight.xyz),dot(ray,params.wasUp.xyz))/max(ahead,1e-6)/params.wasLens+params.wasShift;
  let origin = (was*vec2f(1.,-1.)+1.)*.5;
  if (params.fresh > .5 || ahead <= 0. || any(origin < vec2f(0.)) || any(origin > vec2f(1.))) {
    return vec4f(unpack(color),1.);
  }
  // Pull what no longer fits this frame back to what does.
  let old = pack(earlier(origin));
  let still = 1.-smoothstep(.0,4.,length((origin-uv)*vec2f(textureDimensions(history))));
  let reach = max(spread*mix(1.1,1.7,still),vec3f(1e-4));
  let off = (old-mean)/reach;
  let kept = mean+(old-mean)/max(1.,max(abs(off.x),max(abs(off.y),abs(off.z))));
  let bounded = clamp(kept,low-.02*still,high+.02*still);
  // A sample close to this spot counts for more than one that fell beside it.
  // Under lightning the past is the wrong brightness, and would linger along every edge.
  let weight = mix(mix(.13,.065,still),.3,min(params.flash*3.,1.))*clamp(best*1.5,.25,1.);
  return vec4f(unpack(mix(bounded,color,weight)),1.);
}
