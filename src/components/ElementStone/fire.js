// Real-looking fire for the sun stone's release: a fragment shader walks through a volume of
// rising, curling noise around the gem, building up colour from white-hot to deep red.
// Flames behind the stone are hidden by it. Drawn by gl.js.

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
const float BOUND = 116.0;
const int STEPS = 44;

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

// how much is burning at p, 0 (nothing) to about 1.5 (white hot)
float flame(vec3 p) {
  float grow = 1.0 - pow(1.0 - clamp(progress * 3.0, 0.0, 1.0), 3.0);
  float h = (p.y + 52.0) / (66.0 + 66.0 * grow);       // 0 at the foot, 1 at the tips
  if (h < -0.12 || h > 1.15) return 0.0;
  // twist the fire around the gem as it climbs
  float a = h * 2.6 - time * 3.4;
  vec2 xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
  vec3 q = vec3(xz.x, p.y * 0.62, xz.y) * 0.062 - vec3(0.0, time * 3.6, 0.0);
  float n = turbulence(q);
  float r = length(p.xz) + (turbulence(q * 0.55 + 7.3) - 0.5) * 34.0 * clamp(h + 0.2, 0.0, 1.0);

  // a hollow sheath of fire that narrows into tongues
  float wall = mix(48.0, 8.0, clamp(h, 0.0, 1.0)) * (0.55 + 0.45 * grow);
  float thick = mix(21.0, 15.0, clamp(h, 0.0, 1.0));
  float body = 1.0 - abs(r - wall) / thick;
  float d = body + (n - 0.54) * 4.2 - max(h, 0.0) * 0.75;
  d *= smoothstep(-0.12, 0.12, h) * smoothstep(1.15, 0.75, h);

  // the first burst: a ball of fire blown outwards
  float blast = clamp(progress / 0.3, 0.0, 1.0);
  float shell = 1.0 - abs(length(p) - (22.0 + 56.0 * blast)) / 15.0;
  d = max(d, (shell + (n - 0.55) * 4.0) * (1.0 - blast) * 1.4);

  d *= smoothstep(92.0, 66.0, p.y);
  return clamp(d * (0.35 + 0.65 * fade), 0.0, 1.5);
}

vec3 heat(float t) {
  vec3 c = mix(vec3(0.55, 0.04, 0.0), vec3(1.0, 0.32, 0.0), smoothstep(0.05, 0.45, t));
  c = mix(c, vec3(1.0, 0.72, 0.12), smoothstep(0.42, 0.82, t));
  return mix(c, vec3(1.0, 0.98, 0.82), smoothstep(0.82, 1.35, t));
}

void main() {
  vec2 uv = gl_FragCoord.xy / side;
  vec2 at = (uv - 0.5) * view;
  vec3 eye = vec3(0.0, 0.0, CAMERA);
  vec3 ray = normalize(vec3(at.x, at.y - lift, 0.0) - eye);

  float b = dot(eye, ray);
  float h = b * b - dot(eye, eye) + BOUND * BOUND;
  if (h < 0.0) discard;
  float start = -b - sqrt(h);
  float stride = 2.0 * sqrt(h) / float(STEPS);
  // jitter the first sample so the steps do not show as bands
  float t = start + stride * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);

  float solid = smoothstep(0.93, 1.0, texture2D(scene, uv).a);
  vec3 col = vec3(0.0);
  float alpha = 0.0;
  for (int i = 0; i < STEPS; i++) {
    vec3 p = eye + ray * t;
    if (solid > 0.5 && p.z < -4.0) break;     // the gem hides what burns behind it
    float d = flame(p);
    if (d > 0.01) {
      // thinner in front of the gem so it still shows through the blaze
      float a = clamp(d * stride * 0.075 * mix(1.0, 0.45, solid), 0.0, 1.0);
      col += (1.0 - alpha) * a * heat(d);
      alpha += (1.0 - alpha) * a;
      if (alpha > 0.97) break;
    }
    t += stride;
  }
  if (alpha < 0.004) discard;

  // brighten, and let the flames give off light on the dark theme
  vec3 lit = min(col * 1.18, vec3(1.0));
  float cover = clamp(alpha * mix(1.12, 1.0, night), 0.0, 1.0);
  lit = min(lit, vec3(mix(cover, 1.0, night * 0.35)));
  float show = clamp(fade * 1.5, 0.0, 1.0);
  gl_FragColor = vec4(lit * show, cover * show);
}
`;
