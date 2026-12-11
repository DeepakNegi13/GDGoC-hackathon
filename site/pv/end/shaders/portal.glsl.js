// GLSL shaders for the End Portal cosmic swirling abyss & vertical volumetric shafts.

export const portalVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const portalFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uPulse;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.05;
      a *= 0.5;
    }
    return v;
  }

  float stars(vec2 uv, float scale, float speed) {
    vec2 gv = fract(uv * scale + vec2(uTime * speed, uTime * speed * 0.7)) - 0.5;
    vec2 id = floor(uv * scale + vec2(uTime * speed, uTime * speed * 0.7));
    float h = hash(id);
    if (h < 0.78) return 0.0;
    vec2 offset = vec2(hash(id + 3.1), hash(id + 9.7)) - 0.5;
    float d = length(gv - offset * 0.6);
    float tw = 0.6 + 0.4 * sin(uTime * 3.2 + h * 40.0);
    return smoothstep(0.18, 0.02, d) * tw;
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float angle = atan(p.y, p.x);

    // Spiraling cosmic distortion weighted towards the vortex center.
    float swirl = angle + 2.6 * exp(-r * 1.45) - uTime * 0.55;
    vec2 warped = vec2(cos(swirl), sin(swirl)) * r;

    float n1 = fbm(warped * 3.1 + vec2(uTime * 0.18, -uTime * 0.14));
    float n2 = fbm(warped * 6.2 - vec2(uTime * 0.25, uTime * 0.2));
    float spiralArm = 0.5 + 0.5 * sin(swirl * 3.0 + n1 * 4.5 - r * 5.0 + uTime * 1.1);

    // Abyssal indigo-black core transitioning into vibrant magenta/violet plasma rings.
    vec3 abyss = vec3(0.015, 0.008, 0.035);
    vec3 deepViolet = vec3(0.24, 0.06, 0.48);
    vec3 brightPurple = vec3(0.68, 0.22, 0.96);
    vec3 hotCore = vec3(0.95, 0.78, 1.0);
    vec3 enderTeal = vec3(0.18, 0.82, 0.76);

    float vortexRing = smoothstep(0.05, 0.62, r) * (1.0 - smoothstep(0.74, 1.05, r));
    vec3 col = abyss;
    col = mix(col, deepViolet, n1 * 0.95);
    col = mix(col, brightPurple, pow(spiralArm * n2, 1.35) * 1.15);
    col += enderTeal * smoothstep(0.68, 0.92, n2) * 0.26;

    // Bright edge energy around the portal mouth.
    float rimGlow = smoothstep(0.65, 1.0, max(abs(p.x), abs(p.y)));
    col += brightPurple * (rimGlow * (0.55 + 0.22 * uPulse));
    col += hotCore * (smoothstep(0.84, 1.0, max(abs(p.x), abs(p.y))) * 0.45 + vortexRing * pow(spiralArm, 3.0) * 0.45);

    // Multi-layer parallax End portal stars.
    float st = stars(warped * 0.55, 7.0, 0.04) * 0.9
             + stars(p * 0.5 + 0.5, 13.0, -0.025) * 0.75
             + stars(warped * 0.8, 19.0, 0.06) * 0.55;
    col += mix(vec3(0.75, 0.88, 1.0), hotCore, n1) * st;

    // Central bright whirl highlight under the leaping character.
    float centerGlow = exp(-r * 3.1) * (0.35 + 0.15 * sin(uTime * 2.4));
    col += hotCore * centerGlow;

    gl_FragColor = vec4(col * (0.95 + 0.12 * uPulse), 1.0);
  }
`;

export const rayVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const rayFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    float edgeFade = sin(vUv.x * 3.14159265);
    float vertFade = pow(1.0 - vUv.y, 1.65) * smoothstep(0.0, 0.14, vUv.y);
    float streaks = 0.65 + 0.35 * sin(vUv.x * 24.0 + uTime * 1.4) * cos(vUv.x * 13.0 - uTime * 1.9);
    float alpha = pow(edgeFade, 1.6) * vertFade * streaks * uIntensity;
    gl_FragColor = vec4(uColor * (1.2 + 0.4 * streaks), alpha);
  }
`;
