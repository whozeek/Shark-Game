// Shared shader uniforms and material "patches" that add wet reflections, glass sheen and
// world-space rainbow colour to standard Three.js materials. Every material that should react
// to the atmosphere is patched here, so the look stays consistent across all cities.
import * as THREE from 'three';

export const U = {
  uTime: { value: 0 },
  uRainbow: { value: 0 },
  uRbPhase: { value: 0 },
  uRbSpread: { value: 0.5 },
  uRbSat: { value: 0.85 },
  uRbDir: { value: new THREE.Vector2(0.7, 0.7) },
  uPal0: { value: new THREE.Color('#ff4d6d') },
  uPal1: { value: new THREE.Color('#ffd166') },
  uPal2: { value: new THREE.Color('#06d6a0') },
  uPal3: { value: new THREE.Color('#4d96ff') },
  uPalMode: { value: 0 },
  uFlash: { value: 0 },
  uSkyTop: { value: new THREE.Color(0x0b1020) },
  uSkyHorizon: { value: new THREE.Color(0x2a2f45) },
  uCityGlow: { value: new THREE.Color(0x553a2a) },
  // reflections
  uReflTex: { value: null },
  uReflMat: { value: new THREE.Matrix4() },
  uReflOn: { value: 0 },
  uReflStreet: { value: 1 },
  uReflPuddle: { value: 1 },
  uReflWindow: { value: 0.7 },
  uReflCar: { value: 0.8 },
  uReflBlur: { value: 0.3 },
  uReflLen: { value: 0.5 },
  uReflColor: { value: 1 },
  uReflMotion: { value: 0.5 },
  uWetness: { value: 1 },
  uPuddles: { value: 0.55 },
  uRainAmt: { value: 0.5 },
  uNight: { value: 1 },
  uPoolA: { value: Array.from({ length: 40 }, () => new THREE.Vector4(0, 0, 1, 0)) },
  uPoolC: { value: Array.from({ length: 40 }, () => new THREE.Vector3()) },
  uPoolGain: { value: 1 },
  uHour: { value: 20 },
  uSeason: { value: new THREE.Vector4(0, 0, 1, 0) },
  uSeasonLeaf: { value: 1 },
  uSnowCover: { value: 0 },
  uSnow: { value: 0 },
  uWindAmt: { value: 0.25 },
  uWinFrac: { value: 1 },
};
export const POOL_COUNT = 40;

export const GLSL_COMMON = /* glsl */`
uniform float uTime;
uniform float uRainbow, uRbPhase, uRbSpread, uRbSat, uPalMode, uFlash;
uniform vec2 uRbDir;
uniform vec3 uPal0, uPal1, uPal2, uPal3;
uniform vec3 uSkyTop, uSkyHorizon, uCityGlow;
uniform float uNight;
uniform vec4 uSeason;
uniform float uSnowCover, uSnow, uSeasonLeaf;
float raHash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec3 raHash32(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yxz+33.33); return fract((p3.xxy+p3.yzz)*p3.zyx); }
float raNoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(raHash12(i), raHash12(i+vec2(1,0)), f.x), mix(raHash12(i+vec2(0,1)), raHash12(i+vec2(1,1)), f.x), f.y); }
float raFbm(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<4;i++){ s += a*raNoise(p); p = p*2.03 + 17.1; a *= 0.5; } return s; }
vec3 raHue(float h){ return clamp(abs(fract(h + vec3(0.0, 2.0/3.0, 1.0/3.0))*6.0 - 3.0) - 1.0, 0.0, 1.0); }
vec3 raRainbowCol(vec3 wp){
  float t = dot(wp.xz, uRbDir) * (0.003 + uRbSpread*0.03) + wp.y*0.012 - uRbPhase;
  vec3 c;
  if (uPalMode < 0.5) { c = raHue(fract(t)); }
  else {
    float f = fract(t) * 4.0; float k = fract(f); k = k*k*(3.0-2.0*k);
    if (f < 1.0) c = mix(uPal0, uPal1, k); else if (f < 2.0) c = mix(uPal1, uPal2, k);
    else if (f < 3.0) c = mix(uPal2, uPal3, k); else c = mix(uPal3, uPal0, k);
  }
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  return mix(vec3(l), c, uRbSat);
}
// Snow settles on upward-facing surfaces (roofs, ledges, car roofs, sidewalks).
vec3 raSnowOn(vec3 col, vec3 n, vec3 wp, float amt){
  if (amt <= 0.001) return col;
  float up = smoothstep(0.5, 0.9, n.y);
  float nz = 0.55 + 0.45 * raNoise(wp.xz * 1.7 + wp.y);
  return mix(col, vec3(0.82, 0.85, 0.9), clamp(up * amt * nz * 1.3, 0.0, 1.0));
}
// A cheap "city environment" for vertical glass: sky above, smeared lights below the horizon.
vec3 raEnv(vec3 R, vec3 wp){
  float h = R.y;
  vec3 sky = mix(uSkyHorizon, uSkyTop, clamp(h*1.6, 0.0, 1.0));
  float az = atan(R.z, R.x);
  float lights = smoothstep(0.55, 1.0, raNoise(vec2(az*18.0, h*30.0 + wp.y*0.2))) * smoothstep(0.15, -0.05, h);
  vec3 below = uSkyHorizon*0.35 + uCityGlow*0.6 + lights*vec3(1.0, 0.75, 0.45)*(0.4 + uNight*1.4);
  vec3 c = mix(sky, below, smoothstep(0.04, -0.12, h));
  c += uFlash * vec3(0.7, 0.75, 0.95) * smoothstep(-0.1, 0.3, h) * 2.0;
  c = mix(c, c*0.6 + raRainbowCol(wp + R*8.0)*0.9, uRainbow);
  return c;
}
`;

const GROUND_PARS = /* glsl */`
uniform sampler2D uReflTex;
uniform mat4 uReflMat;
uniform float uReflOn, uReflStreet, uReflPuddle, uReflBlur, uReflLen, uReflColor, uReflMotion, uWetness, uPuddles, uRainAmt;
uniform float uPuddleScale;
uniform vec4 uPoolA[40];
uniform vec3 uPoolC[40];
uniform float uPoolGain;
vec3 raPools(vec3 wp){
  vec3 acc = vec3(0.0);
  for (int i = 0; i < RA_POOLS; i++) {
    vec4 a = uPoolA[i];
    if (a.w <= 0.0) continue;
    vec2 d = wp.xz - a.xy;
    float r2 = dot(d, d) / (a.z * a.z);
    if (r2 > 1.0) continue;
    float f = (1.0 - r2); f *= f;
    acc += uPoolC[i] * f * a.w;
  }
  return acc * uPoolGain;
}
vec2 raRipple(vec2 p, float t){
  vec2 n = vec2(0.0);
  for (int l = 0; l < 2; l++) {
    vec2 q = p + float(l) * vec2(0.37, 0.71);
    vec2 id = floor(q); vec2 f = fract(q);
    vec3 h = raHash32(id + float(l)*13.7);
    float ph = fract(t * (0.8 + 0.5*h.z) + h.z * 7.0);
    vec2 d = f - (0.25 + 0.5*h.xy);
    float r = length(d) + 1e-4;
    float R = ph * 0.42;
    float band = exp(-pow((r - R) * 22.0, 2.0));
    n += (d / r) * sin((r - R) * 70.0) * band * (1.0 - ph) * (1.0 - ph);
  }
  return n;
}
`;

/** How many light pools also light upright things (0 on battery saver). Set per quality before materials are made. */
let objPools = 16;
export function setObjectPools(n) { objPools = n; }
const objParsKey = () => objPools;
const objPars = (declare = true) => (objPools ? `
${declare ? 'uniform vec4 uPoolA[40]; uniform vec3 uPoolC[40]; uniform float uPoolGain;' : ''}
vec3 raGlowOn(vec3 wp, vec3 n){
  vec3 acc = vec3(0.0);
  for (int i = 0; i < ${objPools}; i++) {
    vec4 a = uPoolA[i]; if (a.w <= 0.0) continue;
    vec2 d = a.xy - wp.xz; float r = a.z * 1.5; float r2 = dot(d, d) / (r * r);
    if (r2 > 1.0) continue;
    float f = (1.0 - r2); f *= f * smoothstep(8.5, 1.5, wp.y);
    vec3 L = normalize(vec3(d.x, max(4.5 - wp.y, 0.3), d.y));
    f *= 0.35 + 0.65 * max(dot(n, L), 0.0);
    f *= 1.0 - smoothstep(32.0, 46.0, length(a.xy - cameraPosition.xz));
    acc += uPoolC[i] * f * a.w;
  }
  acc *= uPoolGain;
  return acc / (1.0 + 0.7 * max(acc.r, max(acc.g, acc.b))); // a wall right beside a lamp glows, never burns out
}` : 'vec3 raGlowOn(vec3 wp, vec3 n){ return vec3(0.0); }');

const VERT_PARS = /* glsl */`
varying vec3 vRaWPos;
varying vec3 vRaWNrm;
`;
const VERT_MAIN = /* glsl */`
{
  mat4 raM = modelMatrix;
  #ifdef USE_INSTANCING
    raM = modelMatrix * instanceMatrix;
  #endif
  vRaWPos = (raM * vec4(transformed, 1.0)).xyz;
  vRaWNrm = normalize(mat3(raM) * objectNormal);
}
`;

function injectVertex(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\n' + VERT_PARS)
    .replace('#include <project_vertex>', '#include <project_vertex>\n' + VERT_MAIN);
}

function addUniforms(shader, extra = {}) {
  Object.assign(shader.uniforms, U, extra);
}

/**
 * Wet ground: darkens with moisture, gathers puddles, ripples with rain and samples the shared
 * planar reflection with blur/streak controls.
 */
export function patchGround(mat, { puddleScale = 1, taps = 5, pools = 40 } = {}) {
  const extra = { uPuddleScale: { value: puddleScale } };
  mat.userData.raExtra = extra;
  mat.userData.noReflect = true;
  mat.onBeforeCompile = (shader) => {
    addUniforms(shader, extra);
    injectVertex(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + VERT_PARS + GLSL_COMMON + GROUND_PARS)
      .replace('#include <map_fragment>', /* glsl */`
        #include <map_fragment>
        float raPn = raFbm(vRaWPos.xz * 0.11 + 3.0) * 0.7 + raNoise(vRaWPos.xz * 0.6) * 0.3;
        float raThr = mix(0.78, 0.38, uPuddles * uPuddleScale);
        float raPud = smoothstep(raThr, raThr + 0.06, raPn) * uWetness;
        float raWet = uWetness;
        diffuseColor.rgb *= mix(1.0, 0.55, raWet * 0.8) * mix(1.0, 0.45, raPud);
        {
          // fallen leaves on paths in autumn
          float lfA = uSeason.z * uSeasonLeaf * (uPuddleScale < 1.0 ? 1.0 : 0.35);
          if (lfA > 0.01) {
            // single leaves: one per cell, turned at random, gathered into loose drifts
            float drift = smoothstep(0.35, 0.8, raNoise(vRaWPos.xz * 0.45 + 7.0));
            float soft = clamp(length(fwidth(vRaWPos.xz)) * 9.0, 0.06, 1.0);
            for (int l = 0; l < 2; l++) {
              vec2 q = vRaWPos.xz * (l == 0 ? 6.5 : 8.7) + float(l) * 4.37;
              vec2 id = floor(q); vec3 h3 = raHash32(id + float(l) * 31.0);
              vec2 lp = fract(q) - 0.5 - (h3.xy - 0.5) * 0.35;
              float la = h3.z * 6.2831; lp = mat2(cos(la), -sin(la), sin(la), cos(la)) * lp;
              float along = clamp(lp.x / 0.62 + 0.5, 0.0, 1.0);
              float wid = 0.17 * sin(along * 3.1416) * (1.15 - along * 0.5);
              float lf = smoothstep(soft * 0.12, -soft * 0.05, abs(lp.y) - wid) * step(abs(lp.x), 0.31);
              lf *= step(raHash12(id + 5.5), 0.07 + 0.6 * drift) * lfA;
              vec3 lfc = mix(vec3(0.36, 0.13, 0.04), vec3(0.62, 0.4, 0.1), raHash12(id + 2.2)) * (0.75 + 0.25 * smoothstep(0.0, 0.02, abs(lp.y)));
              diffuseColor.rgb = mix(diffuseColor.rgb, lfc * 0.6, lf * 0.9 * (1.0 - raPud * 0.5));
            }
          }
          // snow: roads stay patchier where traffic runs
          float cover = uSnowCover * (uPuddleScale < 1.0 ? 1.0 : 0.55) * (uPuddleScale > 2.0 ? 0.0 : 1.0);
          float sn = smoothstep(0.25, 0.75, raNoise(vRaWPos.xz * 0.8) * 0.6 + 0.4 * raNoise(vRaWPos.xz * 4.0) + cover * 0.6 - 0.2) * cover;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.83, 0.88), sn);
          raPud *= 1.0 - sn; raWet *= 1.0 - sn * 0.85;
        }
      `)
      .replace('#include <roughnessmap_fragment>', /* glsl */`
        #include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, mix(0.45, 0.06, raPud), raWet);
      `)
      .replace('#include <opaque_fragment>', /* glsl */`
        #include <opaque_fragment>
        if (uReflOn > 0.5) {
          vec3 raV = normalize(cameraPosition - vRaWPos);
          float raFres = 0.04 + 0.96 * pow(1.0 - clamp(raV.y, 0.0, 1.0), 5.0);
          vec2 raRip = raRipple(vRaWPos.xz * 2.2, uTime) * uRainAmt;
          vec2 raRough = (vec2(raNoise(vRaWPos.xz * 3.1), raNoise(vRaWPos.xz * 3.1 + 9.2)) - 0.5);
          float raMot = uReflMotion * (0.5 + 0.5 * sin(uTime * 0.7 + vRaWPos.x * 0.3));
          vec4 raC = uReflMat * vec4(vRaWPos, 1.0);
          vec2 raUv = raC.xy / raC.w;
          raUv += raRip * (0.012 + 0.02 * raPud) + raRough * 0.018 * (1.0 - raPud) * (0.4 + raMot);
          float raLod = uReflBlur * 5.0 * (1.0 - raPud * 0.7) + (1.0 - raPud) * 0.6;
          vec3 raR = vec3(0.0); float raWs = 0.0;
          float raLen = uReflLen * 0.06 * (1.0 - raPud * 0.6);
          for (int i = 0; i < RA_TAPS; i++) {
            float o = (float(i) / float(RA_TAPS - 1) - 0.5);
            float w = 1.0 - abs(o) * 1.2;
            raR += textureLod(uReflTex, raUv + vec2(0.0, o * raLen), raLod + abs(o) * 1.5).rgb * w;
            raWs += w;
          }
          raR /= raWs;
          float raAmt = mix(uReflStreet * (0.1 + 0.6 * raFres), uReflPuddle * (0.45 + 0.55 * raFres), raPud) * raWet;
          vec3 raTint = mix(vec3(1.0), raRainbowCol(vRaWPos) * 1.6, uRainbow * 0.55);
          raR = mix(vec3(dot(raR, vec3(0.333))), raR, uReflColor) * max(uReflColor, 0.6);
          gl_FragColor.rgb += raR * raAmt * raTint;
        }
        {
          vec3 raPl = raPools(vRaWPos);
          gl_FragColor.rgb += raPl * (diffuseColor.rgb * 1.6 + 0.05 + 0.12 * raPud * uWetness);
          // glisten: specks of light twinkle on the wet surface inside lamp light
          vec2 gc = floor(vRaWPos.xz * 38.0);
          float tw = step(0.975, raHash12(gc + floor(uTime * 2.5 + raHash12(gc) * 9.0)));
          // only as bright as its size on screen: far specks melt into the sheen instead of looking like confetti
          tw *= smoothstep(1.0, 0.25, length(fwidth(vRaWPos.xz)) * 38.0) * smoothstep(0.5, 0.2, length(fract(vRaWPos.xz * 38.0) - 0.5));
          gl_FragColor.rgb += raPl * tw * 1.1 * uWetness * (0.4 + 0.6 * raPud);
        }
        gl_FragColor.rgb += raRainbowCol(vRaWPos) * uRainbow * 0.025 * uWetness;
      `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#define RA_TAPS ${taps}\n#define RA_POOLS ${pools}\n#include <common>`);
  };
  mat.customProgramCacheKey = () => `ra-ground-${taps}-${pools}`;
  return mat;
}

/**
 * Building façades: the map's alpha channel marks glass. Glass gets a fake environment
 * reflection (sky, city lights, lightning, rainbow) and walls receive a faint rainbow wash.
 */
export function patchFacade(mat, { parallax = 0.045, shop = false } = {}) {
  mat.onBeforeCompile = (shader) => {
    addUniforms(shader);
    injectVertex(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + VERT_PARS + GLSL_COMMON + 'uniform float uReflWindow, uWetness, uHour, uWinFrac;\n' + objPars())
      .replace('#include <map_fragment>', /* glsl */`
        float raGlass = 0.0;
        #ifdef USE_MAP
          vec4 raS = texture2D(map, vMapUv);
          diffuseColor.rgb *= raS.rgb;
          raGlass = raS.a;
        #endif
        diffuseColor.rgb *= mix(1.0, 0.82, uWetness * (1.0 - raGlass));
        float raOpen = 1.0;
        ${shop ? `
        {
          float oH = vColor.r * 30.0, cH = vColor.g * 30.0;
          raOpen = ((uHour >= oH && uHour < cH) || (uHour + 24.0 < cH)) ? 1.0 : 0.0;
          // closed shops pull down a ribbed metal shutter over the glass
          float rib = 0.82 + 0.18 * step(0.5, fract(vMapUv.y * 70.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.37, 0.39) * rib, raGlass * (1.0 - raOpen));
          raGlass *= raOpen;
        }` : ''}
      `)
      .replace('#include <color_fragment>', shop ? '' : '#include <color_fragment>')
      .replace('#include <roughnessmap_fragment>', /* glsl */`
        #include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.12, raGlass);
      `)
      .replace('#include <emissivemap_fragment>', /* glsl */`
        #ifdef USE_EMISSIVEMAP
        {
          // interior parallax: lit rooms sit behind the glass and shift with the viewing angle
          vec3 raN0 = normalize(vRaWNrm);
          vec3 raT = cross(vec3(0.0, 1.0, 0.0), raN0);
          vec2 raOff = vec2(0.0);
          if (dot(raT, raT) > 0.01) {
            raT = normalize(raT);
            vec3 raVv = normalize(cameraPosition - vRaWPos);
            float raNd = max(dot(raVv, raN0), 0.3);
            raOff = -vec2(dot(raVv, raT), raVv.y) / raNd * ${parallax.toFixed(4)} * raGlass;
          }
          vec4 emissiveColor = texture2D(emissiveMap, vEmissiveMapUv + raOff);
          // soft shadowed reveal near the frame edge
          vec4 raE0 = texture2D(emissiveMap, vEmissiveMapUv);
          totalEmissiveRadiance *= mix(raE0.rgb, emissiveColor.rgb, raGlass) * (0.8 + 0.2 * raGlass);
          ${shop ? 'totalEmissiveRadiance *= mix(0.05, 1.0, raOpen);' : `
          // households go to bed: each window cell has its own bedtime
          float raCell = raHash12(floor(vRaWPos.xz / 2.6) + floor(vRaWPos.y / 3.2) * 17.31);
          totalEmissiveRadiance *= smoothstep(raCell - 0.03, raCell + 0.03, uWinFrac);`}
        }
        #endif
      `)
      .replace('#include <opaque_fragment>', /* glsl */`
        #include <opaque_fragment>
        {
          vec3 raV = normalize(cameraPosition - vRaWPos);
          vec3 raN = normalize(vRaWNrm);
          vec3 raR = reflect(-raV, raN);
          float raF = pow(1.0 - clamp(dot(raN, raV), 0.0, 1.0), 3.0);
          gl_FragColor.rgb += raGlowOn(vRaWPos, raN) * diffuseColor.rgb * (1.0 - raGlass) * 1.5;
          gl_FragColor.rgb += raEnv(raR, vRaWPos) * raGlass * uReflWindow * (0.12 + 0.88 * raF) * 0.6;
          gl_FragColor.rgb += raGlass * uSeason.w * vec3(0.05, 0.06, 0.075) * (0.5 + raNoise(vMapUv * 90.0));
          gl_FragColor.rgb += raRainbowCol(vRaWPos) * uRainbow * (0.035 + 0.25 * raGlass * raF) * (0.4 + uNight * 0.6);
        }
      `);
  };
  mat.customProgramCacheKey = () => 'ra-facade-' + parallax + (shop ? '-shop' : '') + '-' + objParsKey();
  return mat;
}

/** Glossy surfaces such as car paint and car glass: fresnel environment reflection. */
export function patchGlossy(mat, { strengthUniform = 'uReflCar', base = 0.35, rainbowAmt = 0.25 } = {}) {
  mat.onBeforeCompile = (shader) => {
    addUniforms(shader);
    injectVertex(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + VERT_PARS + GLSL_COMMON + `uniform float ${strengthUniform};\n` + objPars())
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = raSnowOn(diffuseColor.rgb, normalize(vRaWNrm), vRaWPos, uSnowCover);')
      .replace('#include <opaque_fragment>', /* glsl */`
        #include <opaque_fragment>
        {
          vec3 raV = normalize(cameraPosition - vRaWPos);
          vec3 raN = normalize(vRaWNrm);
          vec3 raR = reflect(-raV, raN);
          float raF = ${base.toFixed(3)} + (1.0 - ${base.toFixed(3)}) * pow(1.0 - clamp(dot(raN, raV), 0.0, 1.0), 4.0);
          // curved bodywork smears the city into soft bands instead of sharp spots
          vec3 raSky = mix(uSkyHorizon, uSkyTop, clamp(raR.y * 1.6, 0.0, 1.0));
          float raAz = atan(raR.z, raR.x);
          float raBand = smoothstep(0.3, 0.85, raNoise(vec2(raAz * 5.0 + vRaWPos.x * 0.05, 3.0 + vRaWPos.z * 0.05))) * exp(-pow((raR.y + 0.02) * 7.0, 2.0));
          vec3 raLow = uSkyHorizon * 0.3 + uCityGlow * 0.5;
          vec3 raC = mix(raSky, raLow, smoothstep(0.1, -0.2, raR.y)) + raBand * vec3(1.0, 0.75, 0.45) * (0.1 + uNight * 0.5) + uFlash * vec3(1.2, 1.3, 1.6) * smoothstep(-0.1, 0.3, raR.y);
          raC = mix(raC, raC * 0.6 + raRainbowCol(vRaWPos + raR * 8.0) * 0.9, uRainbow);
          gl_FragColor.rgb += raC * ${strengthUniform} * raF * 0.85;
          gl_FragColor.rgb += raGlowOn(vRaWPos, raN) * (diffuseColor.rgb * 1.5 + 0.05 * raF);
          // the glowing sky lays a soft sheen on bonnets, roofs and windscreens
          gl_FragColor.rgb += uSkyHorizon * (0.15 + 0.85 * max(raN.y, 0.0)) * (diffuseColor.rgb * 1.1 + 0.07) * ${strengthUniform};
          gl_FragColor.rgb += raRainbowCol(vRaWPos) * uRainbow * ${rainbowAmt.toFixed(3)} * raF;
        }
      `);
  };
  mat.customProgramCacheKey = () => `ra-glossy-${strengthUniform}-${base}-${rainbowAmt}-${objParsKey()}`;
  return mat;
}

/** Plain walls/props: just a gentle rainbow wash and wet darkening. */
export function patchWash(mat, amt = 0.03, { leaf = false, card = false } = {}) {
  mat.onBeforeCompile = (shader) => {
    addUniforms(shader);
    injectVertex(shader);
    if (leaf) {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime, uWindAmt;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          {
            vec3 base = vec3(0.0);
            #ifdef USE_INSTANCING
              base = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
            #endif
            float sway = (0.25 + uWindAmt * 1.4) * (0.6 + 0.4 * sin(uTime * 0.37 + base.x * 0.05));
            float ph = uTime * (1.1 + uWindAmt) + base.x * 0.31 + base.z * 0.23;
            transformed.x += sin(ph) * 0.05 * sway * (transformed.y + 1.0);
            transformed.z += cos(ph * 0.8) * 0.04 * sway * (transformed.y + 1.0);
          }`);
    }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + VERT_PARS + GLSL_COMMON + objPars())
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${leaf ? `
        {
          float h = clamp(raNoise(vRaWPos.xz * 0.9 + vRaWPos.y * 0.7) * 1.3 - 0.15 + (raNoise(vRaWPos.xz * 9.0 + vRaWPos.y * 11.0) - 0.5) * 0.5, 0.0, 1.0);
          float lum = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
          vec3 autumn = mix(mix(vec3(0.85, 0.32, 0.06), vec3(0.95, 0.66, 0.14), h), vec3(0.62, 0.12, 0.06), smoothstep(0.72, 0.9, h)) * lum * 2.3;
          vec3 spring = mix(vec3(0.5, 0.78, 0.32) * lum * 2.0, vec3(1.0, 0.78, 0.86) * (0.4 + lum), step(0.62, h));
          vec3 summer = diffuseColor.rgb * vec3(0.9, 1.08, 0.85);
          vec3 winter = mix(vec3(0.35, 0.3, 0.26), vec3(0.5, 0.45, 0.38), h) * (0.5 + lum);
          vec3 seasonal = spring * uSeason.x + summer * uSeason.y + autumn * uSeason.z + winter * uSeason.w;
          diffuseColor.rgb = mix(diffuseColor.rgb, seasonal, uSeasonLeaf);
          // bare branches in winter: most foliage drops away
          if (uSeasonLeaf > 0.5 && raHash12(floor(vRaWPos.xz * 3.1) + floor(vRaWPos.y * 3.1) * 3.7) < uSeason.w * 0.8) discard;
        }` : ''}
        diffuseColor.rgb = raSnowOn(diffuseColor.rgb, normalize(vRaWNrm), vRaWPos, uSnowCover);`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n gl_FragColor.rgb += raRainbowCol(vRaWPos) * uRainbow * ${amt.toFixed(3)} * (0.4 + uNight * 0.6);\n gl_FragColor.rgb += raGlowOn(vRaWPos, normalize(vRaWNrm)) * diffuseColor.rgb * 1.4;${leaf ? '\n gl_FragColor.rgb += diffuseColor.rgb * (0.05 + 0.1 * (1.0 - uNight));' : ''}`);
    if (card) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal); nonPerturbedNormal = normal;');
  };
  mat.customProgramCacheKey = () => `ra-wash-${amt}-${leaf}-${card}-${objParsKey()}`;
  return mat;
}
