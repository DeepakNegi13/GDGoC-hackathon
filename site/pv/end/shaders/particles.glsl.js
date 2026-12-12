// GPU-driven Points vertex & fragment shaders for stars, magic violet motes,
// portal embers, crystal sparks, and Ender Dragon breath.

export const pointsVertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uTwinkleSpeed;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float dist = max(1.0, -mvPos.z);
    gl_PointSize = aSize * uPixelRatio * (18.0 / dist);
    vAlpha = 0.52 + 0.48 * sin(uTime * uTwinkleSpeed + aPhase);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const pointsFragmentShader = /* glsl */ `
  uniform float uSquareMask;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float radial = length(c) * 2.0;
    float soft = exp(-radial * 2.4);
    float px = step(max(abs(c.x), abs(c.y)), 0.44);
    float alpha = mix(soft, px * 0.9, uSquareMask) * vAlpha;
    if (alpha < 0.02) discard;
    gl_FragColor = vec4(vColor, alpha);
  }
`;
