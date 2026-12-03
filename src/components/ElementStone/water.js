// Real-looking water for the water stone's release: a fragment shader ray-marches three
// swirling streams and flying droplets in 3D. It reads the stone canvas as a texture, so the
// stone bends when seen through water. Drawn by gl.js.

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
const float BOUND = 118.0;
const float TAU = 6.2831853;

vec3 pitch(vec3 p, float a) {
  float c = cos(a), s = sin(a);
  return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

// a stream circling the stone: thick at its head, thinning into a tail
float stream(vec3 p, float radius, float height, float thick, float speed, float phase, float wobble) {
  float a = atan(p.z, p.x);
  float along = fract((a + time * speed + phase) / TAU * sign(speed));
  float body = smoothstep(0.0, 0.55, along) * smoothstep(1.0, 0.9, along);
  float y = height + wobble * sin(a + phase * 2.0 + time * 2.3);
  float r = radius + 4.0 * sin(a * 3.0 - time * 7.0 + phase);
  vec2 q = vec2((length(p.xz) - r) * 0.62, p.y - y); // wider than tall: a sheet of water
  return length(q) - thick * body + 0.6 * (1.0 - body);
}

float water(vec3 p) {
  float grow = 1.0 - pow(1.0 - clamp(progress * 2.2, 0.0, 1.0), 3.0);
  float thin = fade * (0.35 + 0.65 * grow);
  float d = stream(p, 38.0 + 30.0 * grow, -22.0, 10.5 * thin, 6.2, 0.0, 6.0);
  d = smin(d, stream(p, 34.0 + 18.0 * grow, 10.0, 7.0 * thin, 5.0, 2.4, 20.0), 8.0);
  d = smin(d, stream(p, 24.0 + 18.0 * grow, -46.0 + 78.0 * grow, 5.2 * thin, 7.6, 4.3, 11.0), 7.0);
  for (int i = 0; i < 10; i++) {
    float n = float(i);
    float a = n * 2.4 + time * (2.6 + mod(n, 3.0) * 0.5);
    float r = 46.0 + progress * (34.0 + mod(n, 4.0) * 9.0);
    float y = -34.0 + mod(n * 17.0, 74.0) + 26.0 * sin(progress * 3.14159) - 30.0 * progress * progress;
    float size = (2.2 + mod(n, 3.0) * 1.1) * fade;
    d = smin(d, length(p - vec3(cos(a) * r, y, sin(a) * r)) - size, 6.0);
  }
  // ripples running over the surface
  d += 0.75 * sin(p.x * 0.23 + time * 11.0) * sin(p.y * 0.29 - time * 9.0) * sin(p.z * 0.21 + time * 7.0);
  return d;
}

vec3 normalAt(vec3 p) {
  const vec2 e = vec2(0.6, -0.6);
  return normalize(e.xyy * water(p + e.xyy) + e.yyx * water(p + e.yyx) +
                   e.yxy * water(p + e.yxy) + e.xxx * water(p + e.xxx));
}

// what the surface mirrors: a bright sky above, deep water below, two soft windows
vec3 sky(vec3 r) {
  vec3 c = mix(vec3(0.04, 0.34, 0.66), vec3(0.72, 0.93, 1.0), smoothstep(-0.5, 0.8, r.y));
  c += vec3(1.0) * pow(max(dot(r, normalize(vec3(-0.55, 0.65, 0.5))), 0.0), 40.0) * 1.5;
  c += vec3(0.8, 0.95, 1.0) * pow(max(dot(r, normalize(vec3(0.75, 0.15, 0.45))), 0.0), 22.0) * 0.8;
  c += vec3(0.5, 0.8, 1.0) * smoothstep(0.07, 0.0, abs(r.y - 0.28)) * 0.35;
  return c;
}

void main() {
  vec2 uv = gl_FragCoord.xy / side;
  vec2 at = (uv - 0.5) * view;          // stone units, y up
  vec3 eye = vec3(0.0, 0.0, CAMERA);
  vec3 ray = normalize(vec3(at.x, at.y - lift, 0.0) - eye);
  // water space leans towards the viewer
  vec3 o = pitch(eye, -0.34);
  vec3 v = pitch(ray, -0.34);

  float b = dot(o, v);
  float h = b * b - dot(o, o) + BOUND * BOUND;
  if (h < 0.0) discard;
  float t = -b - sqrt(h);
  float end = -b + sqrt(h);
  bool hit = false;
  for (int i = 0; i < 90; i++) {
    float d = water(o + v * t);
    if (d < 0.25) { hit = true; break; }
    t += max(d * 0.6, 0.35);
    if (t > end) break;
  }
  if (!hit) discard;

  vec3 p = o + v * t;
  vec3 n = normalAt(p);
  vec3 wn = pitch(n, 0.34);             // back to screen space
  float facing = clamp(dot(wn, -ray), 0.0, 1.0);
  float fresnel = 0.04 + 0.96 * pow(1.0 - facing, 3.0);
  vec3 mirrored = sky(reflect(ray, wn));

  // the stone hides water that passes behind it
  vec4 straight = texture2D(scene, uv);
  float depth = (eye + ray * t).z;
  float solid = smoothstep(0.93, 1.0, straight.a);
  if (depth < -6.0 && solid > 0.5) discard;

  // refraction: look at the stone through the bent surface, slightly split by colour
  vec2 bend = -wn.xy * (0.045 + 0.035 * (1.0 - facing));
  vec4 through = texture2D(scene, uv + bend);
  through.r = texture2D(scene, uv + bend * 0.86).r;
  through.b = texture2D(scene, uv + bend * 1.16).b;
  float covered = smoothstep(0.93, 1.0, through.a) * solid;

  vec3 tint = mix(vec3(0.74, 0.95, 1.0), vec3(0.16, 0.55, 0.86), 1.0 - facing);
  // over empty space: mostly see-through, brighter and bluer towards the edges
  float alpha = clamp(0.16 + 0.78 * fresnel, 0.0, 0.92);
  vec3 col = mix(tint, mirrored, clamp(fresnel * 1.4, 0.0, 1.0)) * alpha;
  // light caught inside the water, so it stays clear and blue on a dark page too
  float rim = pow(1.0 - facing, 2.0);
  float inner = mix(0.15, 1.0, night);
  col += vec3(0.12, 0.46, 0.72) * (0.07 + 0.38 * rim) * inner;
  alpha = clamp(alpha + (0.05 + 0.1 * rim) * inner, 0.0, 0.95);
  // over the stone: show it refracted
  vec3 lens = mix(through.rgb * mix(vec3(1.0), tint, 0.55) + 0.05 * tint, mirrored, fresnel * 0.75);
  col = mix(col, lens, covered);
  alpha = mix(alpha, 1.0, covered);

  float glint = pow(max(dot(reflect(ray, wn), normalize(vec3(-0.4, 0.75, 0.55))), 0.0), 90.0);
  col += vec3(glint);
  alpha = clamp(alpha + glint, 0.0, 1.0);

  float show = clamp(fade * 1.6, 0.0, 1.0);
  gl_FragColor = vec4(min(col, vec3(alpha)) * show, alpha * show);
}
`;
