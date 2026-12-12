// Lightweight half-resolution selective bloom shaders using pure core Three.js
// (Threshold extract -> Separable 5-tap Gaussian blur -> Additive composite).

export const screenQuadVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const brightExtractFragment = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform float uThreshold;
  varying vec2 vUv;

  void main() {
    vec4 tex = texture2D(tDiffuse, vUv);
    float lum = dot(tex.rgb, vec3(0.2126, 0.7152, 0.0722));
    float maxChan = max(tex.r, max(tex.g, tex.b));
    // Extract bright emissive violet/teal/white highlights without blowing out dark terrain.
    float signal = max(lum, maxChan * 0.88);
    float weight = smoothstep(uThreshold, uThreshold + 0.32, signal);
    gl_FragColor = vec4(tex.rgb * weight, 1.0);
  }
`;

export const blurFragment = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec2 uDirection;
  uniform vec2 uResolution;
  varying vec2 vUv;

  void main() {
    vec2 off1 = vec2(1.3846153846) * uDirection / uResolution;
    vec2 off2 = vec2(3.2307692308) * uDirection / uResolution;
    vec3 c = texture2D(tDiffuse, vUv).rgb * 0.2270270270;
    c += texture2D(tDiffuse, vUv + off1).rgb * 0.3162162162;
    c += texture2D(tDiffuse, vUv - off1).rgb * 0.3162162162;
    c += texture2D(tDiffuse, vUv + off2).rgb * 0.0702702703;
    c += texture2D(tDiffuse, vUv - off2).rgb * 0.0702702703;
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const compositeFragment = /* glsl */ `
  uniform sampler2D tScene;
  uniform sampler2D tBloom;
  uniform float uBloomStrength;
  varying vec2 vUv;

  void main() {
    vec3 sceneCol = texture2D(tScene, vUv).rgb;
    vec3 bloomCol = texture2D(tBloom, vUv).rgb;
    vec3 combined = sceneCol + bloomCol * uBloomStrength;
    gl_FragColor = vec4(combined, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
