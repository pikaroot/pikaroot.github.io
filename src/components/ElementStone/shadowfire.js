// Dark flames for the shadow stone's release, deliberately unlike the sun's fire: the orb
// first draws darkness into itself, then an eclipse opens behind it and five black tongues
// with violet edges coil slowly upwards, before everything is swallowed back. Drawn by gl.js.

export default `
precision highp float;
uniform sampler2D scene;   // the stone canvas (premultiplied)
uniform float side;        // canvas size in pixels
uniform float view;        // canvas size in stone units
uniform float time;        // seconds since release
uniform float progress;    // 0..1
uniform float fade;
uniform float lift;
uniform float night;       // 1 on the dark theme

const float CAMERA = 420.0;
const float BOUND = 114.0;
const int STEPS = 46;
const float TAU = 6.2831853;

float hash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x),
                 mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
                 mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}

float turbulence(vec3 p) {
  return 0.57 * noise(p) + 0.29 * noise(p * 2.13) + 0.14 * noise(p * 4.37);
}

// the three acts: gathering (0 - 0.24), eruption, and being swallowed (0.8 - 1)
float gathering() { return 1.0 - smoothstep(0.18, 0.28, progress); }
float erupted() { return smoothstep(0.2, 0.4, progress) * (1.0 - smoothstep(0.78, 0.98, progress)); }

// density of dark flame at p
float gloom(vec3 p) {
  float d = 0.0;

  float in_ = gathering();
  if (in_ > 0.0) {
    // streaks torn from all around, spiralling into the orb
    float k = clamp(progress / 0.24, 0.0, 1.0);
    float r = length(p);
    float a = atan(p.z, p.x) + 90.0 / (r + 22.0) + time * 2.0;
    vec3 q = vec3(cos(a) * 3.2, p.y * 0.075, sin(a) * 3.2 + r * 0.025 + time * 4.0);
    float shell = 1.0 - abs(r - mix(80.0, 38.0, k * k)) / mix(22.0, 13.0, k);
    d = (shell + (turbulence(q) - 0.64) * 5.5) * in_ * smoothstep(0.0, 0.08, progress) * smoothstep(76.0, 52.0, p.y);
  }

  float up = erupted();
  if (up > 0.0) {
    float h = (p.y + 54.0) / (54.0 + 70.0 * up);
    if (h > -0.12 && h < 1.15) {
      float r = length(p.xz);
      // five separate tongues, winding the opposite way to the sun's fire and far slower
      float a = atan(p.z, p.x) - h * 1.5 + time * 1.7;
      vec2 swirl = vec2(cos(a), sin(a)) * r;
      float n = turbulence(vec3(swirl.x * 0.06, p.y * 0.026 - time * 1.4, swirl.y * 0.06));
      float arm = cos(a * 5.0 + (n - 0.5) * 5.0);
      // they lean out like a crown, then curl back in at the tips
      float wall = 44.0 + 24.0 * sin(clamp(h, 0.0, 1.0) * 2.7) - 20.0 * h * h;
      float thick = mix(17.0, 8.0, clamp(h, 0.0, 1.0));
      float tongue = 1.0 - abs(r - wall - (n - 0.5) * 26.0) / thick;
      float t = tongue + (arm - 0.62) * 2.3 + (n - 0.53) * 3.4 - max(h, 0.0) * 0.55;
      t *= smoothstep(-0.12, 0.14, h) * smoothstep(1.15, 0.72, h) * smoothstep(80.0, 58.0, p.y);
      d = max(d, t * smoothstep(0.0, 0.5, up));
    }
  }
  return clamp(d, 0.0, 1.5);
}

// inside out compared with real fire: thin edges burn violet, the dense heart is black
vec3 darkness(float d) {
  vec3 c = mix(vec3(0.46, 0.16, 0.95), vec3(0.95, 0.62, 1.0), smoothstep(0.12, 0.26, d) * (1.0 - smoothstep(0.3, 0.52, d)));
  // on the dark theme the violet edge burns wider, so the black flames stand out from the page
  c *= 1.0 + 0.35 * night;
  c = mix(c, vec3(0.2, 0.03, 0.42), smoothstep(0.36 + 0.1 * night, 0.68 + 0.1 * night, d));
  return mix(c, vec3(0.015, 0.0, 0.035), smoothstep(0.58, 0.95, d));
}

// the eclipse behind the orb: a black disc ringed by a restless violet corona
vec4 eclipse(vec2 at) {
  float open = erupted();
  if (open <= 0.0) return vec4(0.0);
  float r = length(at);
  float a = atan(at.y, at.x);
  vec3 ring = vec3(cos(a) * 4.0, sin(a) * 4.0, time * 0.9);
  float ray = turbulence(ring + vec3(0.0, 0.0, r * 0.016 - time * 1.1));
  float edge = 66.0 * (0.55 + 0.45 * open);
  float disc = smoothstep(edge + 2.0, edge - 12.0, r);
  float rim = exp(-abs(r - edge) / 3.2);
  float corona = smoothstep(edge - 2.0, edge + 4.0, r) * exp(-(r - edge) / (7.0 + 28.0 * pow(ray, 3.0))) * smoothstep(0.28, 0.75, ray);
  // brighter along one side, echoing the crescent carved into the orb
  float crescent = 0.45 + 0.85 * pow(0.5 + 0.5 * cos(a - 3.6 - time * 0.5), 2.0);
  vec3 col = vec3(0.02, 0.0, 0.05) * disc * 0.88;
  float alpha = disc * 0.88;
  float light = clamp((rim * 1.15 + corona * 1.15) * crescent, 0.0, 1.0);
  col = mix(col, mix(vec3(0.52, 0.22, 1.0), vec3(0.96, 0.84, 1.0), rim * rim), light);
  alpha = max(alpha, light);
  col = mix(vec3(0.02, 0.0, 0.05) * alpha, col * alpha, step(0.001, light));
  return vec4(col, alpha) * open * smoothstep(112.0, 90.0, r) * smoothstep(80.0, 64.0, at.y);
}

void main() {
  vec2 uv = gl_FragCoord.xy / side;
  vec2 at = (uv - 0.5) * view;
  vec3 eye = vec3(0.0, 0.0, CAMERA);
  vec3 ray = normalize(vec3(at.x, at.y - lift, 0.0) - eye);
  float solid = smoothstep(0.93, 1.0, texture2D(scene, uv).a);

  vec3 col = vec3(0.0);
  float alpha = 0.0;

  float b = dot(eye, ray);
  float h = b * b - dot(eye, eye) + BOUND * BOUND;
  if (h > 0.0) {
    float stride = 2.0 * sqrt(h) / float(STEPS);
    float t = -b - sqrt(h) + stride * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    for (int i = 0; i < STEPS; i++) {
      vec3 p = eye + ray * t;
      if (solid > 0.5 && p.z < -4.0) break;     // the orb hides what burns behind it
      float d = gloom(p);
      if (d > 0.01) {
        float a = clamp(d * stride * 0.085 * mix(1.0, 0.45, solid), 0.0, 1.0);
        col += (1.0 - alpha) * a * darkness(d);
        alpha += (1.0 - alpha) * a;
        if (alpha > 0.97) break;
      }
      t += stride;
    }
  }

  // the eclipse sits behind both the flames and the stone
  vec4 behind = eclipse(at - vec2(0.0, lift)) * (1.0 - solid);
  col += (1.0 - alpha) * behind.rgb;
  alpha += (1.0 - alpha) * behind.a;

  // a violet flash at the moment it erupts
  float flash = exp(-pow((progress - 0.25) / 0.028, 2.0));
  float burst = flash * exp(-length(at - vec2(0.0, lift)) / 34.0);
  col += vec3(0.82, 0.6, 1.0) * burst;
  alpha = clamp(alpha + burst, 0.0, 1.0);

  if (alpha < 0.004) discard;
  float show = clamp(fade * 1.5, 0.0, 1.0);
  gl_FragColor = vec4(min(col, vec3(alpha)) * show, alpha * show);
}
`;
