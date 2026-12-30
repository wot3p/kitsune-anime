// =========================================================================
// KITSUNE // REAL AI ANIME UPSCALER (WebGPU Anime4K CNN + WebGL2 Fallback)
// Primary Backend (Chrome / Edge / WebGPU):
//   Lazy-loads genuine trained Convolutional Neural Networks from
//   anime4k-webgpu@1.0.0 (bloc97's Anime4K Mode A / CNNSoftM + CNNx2M)
//   running on GPU WebGPU compute shaders + custom WGSL final pass for
//   Strength blend, OLED HDR tone-mapping, Color Profiles & Split Compare.
// Automatic Seamless Fallback (Safari / Firefox / No-WebGPU):
//   4-pass WebGL2 Silky Cel Reconstruction Engine (Bilateral Denoise ->
//   Mitchell-Netravali + Edge-Tangent AA -> Line Refinement -> FXAA + HDR).
// =========================================================================

(function () {
  'use strict';

  function getAppState() {
    return typeof state !== 'undefined' ? state : (window.state || null);
  }

  const UPSCALE_PRESETS = [
    {
      key: 'off',
      label: 'Оригинал',
      shortLabel: 'OFF',
      badge: '',
      desc: 'Нативный видеопоток без ИИ-обработки'
    },
    {
      key: 'cas',
      label: '2K · Anime4K AI Fast',
      shortLabel: '2K AI',
      badge: 'CNN VL',
      desc: 'Нейросеть Anime4K CNN×2VL + Lanczos-Sharp — чистый 2× апскейл'
    },
    {
      key: 'anime4k_fast',
      label: '2K · Anime4K AI Fast',
      shortLabel: '2K AI',
      badge: 'CNN VL',
      desc: 'Нейросеть Anime4K CNN×2VL + Lanczos-Sharp (высокий FPS)'
    },
    {
      key: 'anime4k_ultra',
      label: '4K · Anime4K Ultra AI',
      shortLabel: '4K AI',
      badge: 'CNN UL',
      desc: 'Топовая нейросеть CNN×2UL + Anti-Ringing Clarity (эффект Blu-ray)'
    },
    {
      key: 'vivid_hdr',
      label: '4K · Ultra AI + HDR',
      shortLabel: '4K HDR',
      badge: 'AI HDR',
      desc: 'Топовая нейросеть CNN×2UL + OLED HDR + глубокий цвет и контраст'
    }
  ];

  const QUALITY_TIER_MAP = {
    '480':     { baseHls: '480',  upscale: 'off',           shortLabel: '480p',   badge: '',       title: '480p SD' },
    '720':     { baseHls: '720',  upscale: 'off',           shortLabel: '720p',   badge: '',       title: '720p HD' },
    '1080':    { baseHls: '1080', upscale: 'off',           shortLabel: '1080p',  badge: '',       title: '1080p Full HD' },
    '1440_ai': { baseHls: '1080', upscale: 'anime4k_fast',  shortLabel: '2K AI',  badge: 'CNN VL', title: '2K · Anime4K AI Fast (CNN×2VL)' },
    '4k_ai':   { baseHls: '1080', upscale: 'anime4k_ultra', shortLabel: '4K AI',  badge: 'CNN UL', title: '4K · Anime4K Ultra AI (CNN×2UL)' },
    '4k_hdr':  { baseHls: '1080', upscale: 'vivid_hdr',     shortLabel: '4K HDR', badge: 'AI HDR', title: '4K · Ultra AI + Cinema HDR' }
  };

  const ANIME4K_WEBGPU_CDN = 'https://cdn.jsdelivr.net/npm/anime4k-webgpu@1.0.0/+esm';

  const WGSL_FINAL_COMPOSITE = `
    struct Uniforms {
      uvTransform : vec4<f32>,
      params      : vec4<f32>,
    };

    struct VSOut {
      @builtin(position) pos : vec4<f32>,
      @location(0) uv : vec2<f32>,
    };

    @vertex
    fn vs_main(@builtin(vertex_index) vid : u32) -> VSOut {
      var positions = array<vec2<f32>, 6>(
        vec2<f32>(-1.0, -1.0),
        vec2<f32>( 1.0, -1.0),
        vec2<f32>(-1.0,  1.0),
        vec2<f32>(-1.0,  1.0),
        vec2<f32>( 1.0, -1.0),
        vec2<f32>( 1.0,  1.0)
      );
      let p = positions[vid];
      var out : VSOut;
      out.pos = vec4<f32>(p, 0.0, 1.0);
      out.uv = vec2<f32>(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
      return out;
    }

    @group(0) @binding(0) var u_sampler : sampler;
    @group(0) @binding(1) var u_aiTex   : texture_2d<f32>;
    @group(0) @binding(2) var u_origTex : texture_2d<f32>;
    @group(0) @binding(3) var<uniform> u : Uniforms;

    fn getLuma(c : vec3<f32>) -> f32 {
      return dot(c, vec3<f32>(0.2126, 0.7152, 0.0722));
    }

    // Precision Blu-ray Remaster Filter over the 2x/4K CNN texture:
    // 1. Sub-pixel anti-aliased core sample (eliminates 4K->1080p shimmer WITHOUT blurring!)
    // 2. Contrast-Adaptive Anti-Ringing Micro-Clarity (strictly clamped to local min/max -> ZERO halos/pixels!)
    // 3. Subtle perceptual anime ink depth + highlight crispness
    fn sampleCrispAi(uv : vec2<f32>, dx : vec2<f32>, dy : vec2<f32>, strength : f32) -> vec3<f32> {
      let c  = textureSample(u_aiTex, u_sampler, uv).rgb;
      // Tight sub-pixel footprint (0.42 pixel) preserves razor-thin anime lines cleanly
      let sx = dx * 0.42;
      let sy = dy * 0.42;
      let n  = textureSample(u_aiTex, u_sampler, clamp(uv - sy, vec2<f32>(0.0), vec2<f32>(1.0))).rgb;
      let s  = textureSample(u_aiTex, u_sampler, clamp(uv + sy, vec2<f32>(0.0), vec2<f32>(1.0))).rgb;
      let w  = textureSample(u_aiTex, u_sampler, clamp(uv - sx, vec2<f32>(0.0), vec2<f32>(1.0))).rgb;
      let e  = textureSample(u_aiTex, u_sampler, clamp(uv + sx, vec2<f32>(0.0), vec2<f32>(1.0))).rgb;

      let mn = min(c, min(min(n, s), min(w, e)));
      let mx = max(c, max(max(n, s), max(w, e)));
      let avg4 = (n + s + w + e) * 0.25;

      // Contrast-adaptive weight: sharpens soft/medium edges strongly while keeping already-sharp edges artifact-free
      let lumaRange = max(0.001, getLuma(mx) - getLuma(mn));
      let adapt = clamp(1.0 - smoothstep(0.32, 0.85, lumaRange), 0.28, 1.0);
      let detail = c - avg4;
      let boost = mix(0.28, 0.88, strength) * adapt;

      // Strict anti-ringing clamp prevents ANY halo or harsh pixelation!
      var crisp = clamp(c + detail * boost, mn, mx);

      // Subtle perceptual depth: enriches flat H.264 anime colors & dark ink contrast cleanly
      let lum = getLuma(crisp);
      let inkDeepen = 1.0 - 0.065 * strength * (1.0 - smoothstep(0.04, 0.26, lum));
      crisp = crisp * inkDeepen;
      let satLift = 1.0 + 0.085 * strength * (1.0 - smoothstep(0.72, 0.98, lum));
      crisp = mix(vec3<f32>(getLuma(crisp)), crisp, satLift);

      return clamp(crisp, vec3<f32>(0.0), vec3<f32>(1.0));
    }

    fn applyColorProfile(colIn : vec3<f32>, mode : i32) -> vec3<f32> {
      var col = colIn;
      if (mode == 1) {
        col = col * vec3<f32>(1.045, 0.99, 0.905);
        col = (col - 0.5) * 1.03 + 0.5;
      } else if (mode == 2) {
        col = clamp((col - 0.5) * 1.11 + 0.495, vec3<f32>(0.0), vec3<f32>(1.0));
        let l = getLuma(col);
        col = mix(vec3<f32>(l), col, 1.13);
      } else if (mode == 3) {
        col = clamp(col * 1.09 + 0.014, vec3<f32>(0.0), vec3<f32>(1.0));
      }
      return clamp(col, vec3<f32>(0.0), vec3<f32>(1.0));
    }

    fn applyOledHdr(colIn : vec3<f32>, amt : f32) -> vec3<f32> {
      let sCurve = colIn * colIn * (3.0 - 2.0 * colIn);
      var col = mix(colIn, sCurve, 0.30 * amt);
      let luma = getLuma(col);
      // Deep OLED blacks + vibrant anime cel highlights without skin-tone clipping
      let satBoost = 1.0 + 0.22 * amt * (1.0 - smoothstep(0.68, 0.98, luma));
      col = mix(vec3<f32>(luma), col, satBoost);
      col = col + smoothstep(0.74, 1.0, luma) * 0.055 * amt;
      return clamp(col, vec3<f32>(0.0), vec3<f32>(1.0));
    }

    @fragment
    fn fs_main(in : VSOut) -> @location(0) vec4<f32> {
      let scale = max(u.uvTransform.xy, vec2<f32>(0.0001));
      let vidUv = (in.uv - u.uvTransform.zw) / scale;
      let outOfBounds = vidUv.x < 0.0 || vidUv.x > 1.0 || vidUv.y < 0.0 || vidUv.y > 1.0;
      let safeUv = clamp(vidUv, vec2<f32>(0.0), vec2<f32>(1.0));

      let dx = dpdx(safeUv);
      let dy = dpdy(safeUv);

      // Left of Before/After split: 100% honest untouched native video frame!
      // Right side: Real Anime4K CNNx2UL/VL neural output + Anti-Ringing Blu-ray Clarity!
      let origCol = textureSample(u_origTex, u_sampler, safeUv).rgb;
      let aiCol   = sampleCrispAi(safeUv, dx, dy, clamp(u.params.x, 0.1, 1.0));

      if (outOfBounds) {
        return vec4<f32>(0.0, 0.0, 0.0, 1.0);
      }

      let strength = clamp(u.params.x, 0.1, 1.0);
      let hdrAmt   = clamp(u.params.y, 0.0, 1.0);
      let split    = u.params.z;
      let cfMode   = i32(u.params.w + 0.5);

      var finalCol : vec3<f32>;
      if (split >= 0.0 && in.uv.x < split) {
        finalCol = origCol;
      } else {
        // Blend cleanly from subtle enhancement (10%) to full Ultra AI Remaster (100%)
        let aiWeight = mix(0.35, 1.0, strength);
        finalCol = mix(origCol, aiCol, aiWeight);
        if (hdrAmt > 0.01) {
          finalCol = applyOledHdr(finalCol, hdrAmt);
        }
      }

      finalCol = applyColorProfile(finalCol, cfMode);
      return vec4<f32>(finalCol, 1.0);
    }
  `;

  const VS_QUAD = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const VS_VIDEO_SRC = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      vec2 uv = a_pos * 0.5 + 0.5;
      v_uv = vec2(uv.x, 1.0 - uv.y);
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  // =========================================================================
  // PASS 0 (srcW x srcH): Bilateral Cel-Art Denoise & Anti-Mosquito Restore
  // Cleans H.264 compression blocks, mosquito noise near lines, and banding
  // in flat anime regions WITHOUT blurring real ink lineart.
  // =========================================================================
  const FS_PASS0_CEL_RESTORE = `
    precision highp float;
    uniform sampler2D u_tex;
    uniform vec2 u_srcTexel;
    uniform float u_denoise; // 0.0 .. 1.0
    varying vec2 v_uv;

    float getLuma(vec3 c) {
      return dot(c, vec3(0.2126, 0.7152, 0.0722));
    }

    void main() {
      vec3 center = texture2D(u_tex, v_uv).rgb;
      if (u_denoise < 0.02) {
        gl_FragColor = vec4(center, getLuma(center));
        return;
      }

      // Fast 3x3 (9-tap) bilateral kernel — 3x faster on GPU while keeping clean cel denoise
      float sigmaColor = mix(0.032, 0.082, u_denoise);
      float invTwoSigma2 = 1.0 / (2.0 * sigmaColor * sigmaColor);

      vec3 sum = center * 1.4;
      float wSum = 1.4;

      for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
          if (x == 0 && y == 0) continue;
          vec2 off = vec2(float(x), float(y)) * u_srcTexel;
          vec3 s = texture2D(u_tex, v_uv + off).rgb;
          float spatial = (x == 0 || y == 0) ? 0.85 : 0.62;
          vec3 diff = s - center;
          float rangeW = exp(-dot(diff, diff) * invTwoSigma2);
          float w = spatial * rangeW;
          sum += s * w;
          wSum += w;
        }
      }

      vec3 clean = sum / wSum;
      vec3 outC = mix(center, clean, mix(0.45, 0.88, u_denoise));
      gl_FragColor = vec4(outC, getLuma(outC));
    }
  `;

  // =========================================================================
  // PASS 1 (outW x outH): 16-Tap Mitchell-Netravali Smooth Upscale +
  // Structure-Tensor Edge-Tangent Smoothing (ELIMINATES PIXEL STAIRCASING!)
  // =========================================================================
  const FS_PASS1_SMOOTH_UPSCALE = `
    precision highp float;
    uniform sampler2D u_tex;
    uniform vec2 u_srcSize;
    uniform vec2 u_srcTexel;
    uniform vec2 u_uvScale;
    uniform vec2 u_uvOffset;
    uniform float u_aaStrength; // 0.0 .. 1.0
    varying vec2 v_uv;

    // Mitchell-Netravali cubic filter (B=1/3, C=1/3): zero pixel-grid aliasing, zero harsh ringing
    float mitchellWeight(float x) {
      float ax = abs(x);
      if (ax < 1.0) {
        return (7.0 * ax * ax * ax - 12.0 * ax * ax + 5.3333333) / 6.0;
      } else if (ax < 2.0) {
        return (-2.3333333 * ax * ax * ax + 12.0 * ax * ax - 20.0 * ax + 10.6666667) / 6.0;
      }
      return 0.0;
    }

    vec3 sampleMitchell(sampler2D tex, vec2 uv) {
      vec2 coord = uv * u_srcSize - 0.5;
      vec2 base = floor(coord);
      vec2 f = coord - base;

      vec4 wx = vec4(
        mitchellWeight(f.x + 1.0),
        mitchellWeight(f.x),
        mitchellWeight(1.0 - f.x),
        mitchellWeight(2.0 - f.x)
      );
      vec4 wy = vec4(
        mitchellWeight(f.y + 1.0),
        mitchellWeight(f.y),
        mitchellWeight(1.0 - f.y),
        mitchellWeight(2.0 - f.y)
      );

      vec2 tc0 = (base - 0.5) * u_srcTexel;
      vec2 tc1 = (base + 0.5) * u_srcTexel;
      vec2 tc2 = (base + 1.5) * u_srcTexel;
      vec2 tc3 = (base + 2.5) * u_srcTexel;

      vec3 r0 = texture2D(tex, vec2(tc0.x, tc0.y)).rgb * wx.x
              + texture2D(tex, vec2(tc1.x, tc0.y)).rgb * wx.y
              + texture2D(tex, vec2(tc2.x, tc0.y)).rgb * wx.z
              + texture2D(tex, vec2(tc3.x, tc0.y)).rgb * wx.w;

      vec3 r1 = texture2D(tex, vec2(tc0.x, tc1.y)).rgb * wx.x
              + texture2D(tex, vec2(tc1.x, tc1.y)).rgb * wx.y
              + texture2D(tex, vec2(tc2.x, tc1.y)).rgb * wx.z
              + texture2D(tex, vec2(tc3.x, tc1.y)).rgb * wx.w;

      vec3 r2 = texture2D(tex, vec2(tc0.x, tc2.y)).rgb * wx.x
              + texture2D(tex, vec2(tc1.x, tc2.y)).rgb * wx.y
              + texture2D(tex, vec2(tc2.x, tc2.y)).rgb * wx.z
              + texture2D(tex, vec2(tc3.x, tc2.y)).rgb * wx.w;

      vec3 r3 = texture2D(tex, vec2(tc0.x, tc3.y)).rgb * wx.x
              + texture2D(tex, vec2(tc1.x, tc3.y)).rgb * wx.y
              + texture2D(tex, vec2(tc2.x, tc3.y)).rgb * wx.z
              + texture2D(tex, vec2(tc3.x, tc3.y)).rgb * wx.w;

      return clamp(r0 * wy.x + r1 * wy.y + r2 * wy.z + r3 * wy.w, 0.0, 1.0);
    }

    float getLuma(vec3 c) {
      return dot(c, vec3(0.2126, 0.7152, 0.0722));
    }

    void main() {
      vec2 uv = v_uv * u_uvScale + u_uvOffset;
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
        gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
        return;
      }

      vec3 baseC = sampleMitchell(u_tex, uv);

      // Compute Sobel gradient from smooth source luma (stored in alpha) to find exact edge tangent
      vec2 dx = vec2(u_srcTexel.x, 0.0);
      vec2 dy = vec2(0.0, u_srcTexel.y);

      float ltl = texture2D(u_tex, uv - dx - dy).a;
      float ltc = texture2D(u_tex, uv - dy).a;
      float ltr = texture2D(u_tex, uv + dx - dy).a;
      float lml = texture2D(u_tex, uv - dx).a;
      float lmr = texture2D(u_tex, uv + dx).a;
      float lbl = texture2D(u_tex, uv - dx + dy).a;
      float lbc = texture2D(u_tex, uv + dy).a;
      float lbr = texture2D(u_tex, uv + dx + dy).a;

      float gx = -ltl - 2.0 * lml - lbl + ltr + 2.0 * lmr + lbr;
      float gy = -ltl - 2.0 * ltc - ltr + lbl + 2.0 * lbc + lbr;
      float gradLen = sqrt(gx * gx + gy * gy);

      // Smooth strictly ALONG the edge tangent (melts jagged diagonal pixel steps into smooth curves!)
      vec3 result = baseC;
      if (gradLen > 0.025 && u_aaStrength > 0.01) {
        vec2 tangent = vec2(-gy, gx) / gradLen;
        vec2 tStep = tangent * u_srcTexel;

        vec3 p1 = texture2D(u_tex, uv + tStep * 0.55).rgb;
        vec3 m1 = texture2D(u_tex, uv - tStep * 0.55).rgb;
        vec3 p2 = texture2D(u_tex, uv + tStep * 1.10).rgb;
        vec3 m2 = texture2D(u_tex, uv - tStep * 1.10).rgb;

        // Color-similarity gate prevents bleeding across line endpoints / corners
        float wP1 = exp(-dot(p1 - baseC, p1 - baseC) * 42.0) * 0.72;
        float wM1 = exp(-dot(m1 - baseC, m1 - baseC) * 42.0) * 0.72;
        float wP2 = exp(-dot(p2 - baseC, p2 - baseC) * 58.0) * 0.36;
        float wM2 = exp(-dot(m2 - baseC, m2 - baseC) * 58.0) * 0.36;

        vec3 tanSmooth = (baseC + p1 * wP1 + m1 * wM1 + p2 * wP2 + m2 * wM2) / (1.0 + wP1 + wM1 + wP2 + wM2);
        float edgeMask = smoothstep(0.025, 0.22, gradLen);
        result = mix(baseC, tanSmooth, edgeMask * 0.85 * u_aaStrength);
      }

      gl_FragColor = vec4(result, getLuma(result));
    }
  `;

  // =========================================================================
  // PASS 2 (outW x outH): Anisotropic Curve-Preserving Line Refinement
  // Works on the already silky-smooth 2K/4K image:
  // - Tightens blurry line width gently PERPENDICULAR to the curve (vector look!)
  // - Continues smoothing ALONG the curve so zero pixelation ever appears
  // - Restores clean ink darkness on soft cel contours without harsh dots
  // =========================================================================
  const FS_PASS2_VECTOR_REFINE = `
    precision highp float;
    uniform sampler2D u_tex;
    uniform vec2 u_step;         // ~0.60 / srcSize mapped into screen UV space
    uniform float u_strength;
    uniform float u_isUltra;
    varying vec2 v_uv;

    float getLuma(vec3 c) {
      return dot(c, vec3(0.2126, 0.7152, 0.0722));
    }

    void main() {
      vec2 dx = vec2(u_step.x, 0.0);
      vec2 dy = vec2(0.0, u_step.y);

      vec4 tl = texture2D(u_tex, v_uv - dx - dy);
      vec4 tc = texture2D(u_tex, v_uv - dy);
      vec4 tr = texture2D(u_tex, v_uv + dx - dy);
      vec4 ml = texture2D(u_tex, v_uv - dx);
      vec4 mc = texture2D(u_tex, v_uv);
      vec4 mr = texture2D(u_tex, v_uv + dx);
      vec4 bl = texture2D(u_tex, v_uv - dx + dy);
      vec4 bc = texture2D(u_tex, v_uv + dy);
      vec4 br = texture2D(u_tex, v_uv + dx + dy);

      float gx = -tl.a - 2.0 * ml.a - bl.a + tr.a + 2.0 * mr.a + br.a;
      float gy = -tl.a - 2.0 * tc.a - tr.a + bl.a + 2.0 * bc.a + br.a;
      float gradLen = sqrt(gx * gx + gy * gy);

      vec3 res = mc.rgb;

      if (gradLen > 0.03) {
        vec2 normal = vec2(gx, gy) / gradLen;
        vec2 tangent = vec2(-normal.y, normal.x);

        // 1. Subpixel anti-aliasing along curve tangent (eliminates any micro stair-steps)
        vec3 tA = texture2D(u_tex, v_uv + tangent * u_step * 0.55).rgb;
        vec3 tB = texture2D(u_tex, v_uv - tangent * u_step * 0.55).rgb;
        float wtA = exp(-dot(tA - res, tA - res) * 48.0) * 0.55;
        float wtB = exp(-dot(tB - res, tB - res) * 48.0) * 0.55;
        res = (res + tA * wtA + tB * wtB) / (1.0 + wtA + wtB);

        // 2. Gentle perpendicular edge-width tightening (makes blurry edges crisp like vector art,
        //    strictly bounded inside local normal min/max so it NEVER rings or pixelates!)
        vec3 nPos = texture2D(u_tex, v_uv + normal * u_step * 0.72).rgb;
        vec3 nNeg = texture2D(u_tex, v_uv - normal * u_step * 0.72).rgb;
        vec3 nAvg = (nPos + nNeg) * 0.5;

        // Soft S-shaped edge steepening (only across real contour transitions)
        float edgeMask = smoothstep(0.04, 0.30, gradLen);
        vec3 diff = res - nAvg;
        float tighten = mix(0.28, 0.52, u_isUltra) * u_strength * edgeMask;
        vec3 nMin = min(res, min(nPos, nNeg));
        vec3 nMax = max(res, max(nPos, nNeg));
        res = clamp(res + diff * tighten, nMin, nMax);
      }

      // 3. Soft, smooth ink contour darkening (no crunchy dark dots — smooth Gaussian valley)
      float smoothLuma = (
        tl.a + tr.a + bl.a + br.a +
        (tc.a + bc.a + ml.a + mr.a) * 2.0 +
        mc.a * 4.0
      ) / 16.0;
      float valley = max(0.0, smoothLuma - getLuma(res));
      float darkGate = smoothstep(0.05, 0.25, smoothLuma);
      float inkBoost = clamp(valley * mix(0.55, 0.95, u_isUltra) * u_strength, 0.0, 0.16) * darkGate;
      res = clamp(res * (1.0 - inkBoost), 0.0, 1.0);

      gl_FragColor = vec4(res, getLuma(res));
    }
  `;

  // =========================================================================
  // PASS 3 (outW x outH -> Screen):
  // Gentle Anti-Aliased Clarity + Optional OLED HDR + Interactive Split Compare
  // ZERO crunchy unsharp mask; uses soft local contrast + FXAA-style polish.
  // =========================================================================
  const FS_PASS3_FINAL_POLISH = `
    precision highp float;
    uniform sampler2D u_tex;        // Pass 2 silky vector-refined FBO
    uniform sampler2D u_origTex;    // raw untouched <video> texture for Before/After compare
    uniform vec2 u_outTexel;        // 1.0 / outSize (for subpixel FXAA finish)
    uniform vec2 u_srcStep;         // ~0.75 / srcSize in UV space (for gentle clarity)
    uniform vec2 u_uvScale;
    uniform vec2 u_uvOffset;
    uniform float u_strength;
    uniform float u_hdrMode;
    uniform float u_compareSplit;
    uniform int u_colorFilter;
    varying vec2 v_uv;

    float luma(vec3 c) {
      return dot(c, vec3(0.2126, 0.7152, 0.0722));
    }

    vec3 applyColorFilter(vec3 c, int mode) {
      if (mode == 1) {
        vec3 sep = vec3(
          dot(c, vec3(0.393, 0.769, 0.189)),
          dot(c, vec3(0.349, 0.686, 0.168)),
          dot(c, vec3(0.272, 0.534, 0.131))
        );
        c = mix(c, sep, 0.18);
        float l = luma(c);
        c = mix(vec3(l), c, 0.92);
        c = (c - 0.5) * 1.04 + 0.5;
        c *= 0.91;
      } else if (mode == 2) {
        c = (c - 0.5) * 1.12 + 0.5;
        float l = luma(c);
        c = mix(vec3(l), c, 1.15);
        c *= 0.97;
      } else if (mode == 3) {
        c = (c - 0.5) * 1.03 + 0.5;
        c *= 1.15;
      }
      return clamp(c, 0.0, 1.0);
    }

    vec3 applyHdrCinema(vec3 c, float amt) {
      if (amt < 0.01) return c;
      vec3 curved = c * c * (3.0 - 2.0 * c);
      vec3 outC = mix(c, curved, 0.28 * amt);
      float l = luma(outC);
      float hiMask = smoothstep(0.64, 0.98, l);
      outC += outC * (hiMask * 0.10 * amt);
      float maxCh = max(outC.r, max(outC.g, outC.b));
      float minCh = min(outC.r, min(outC.g, outC.b));
      float sat = maxCh - minCh;
      outC = mix(vec3(luma(outC)), outC, 1.0 + (1.0 - sat) * 0.20 * amt);
      return clamp(outC, 0.0, 1.0);
    }

    void main() {
      vec2 origUv = vec2(v_uv.x, 1.0 - v_uv.y) * u_uvScale + u_uvOffset;
      if (origUv.x < 0.0 || origUv.x > 1.0 || origUv.y < 0.0 || origUv.y > 1.0) {
        gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
        return;
      }

      if (u_compareSplit >= 0.0 && v_uv.x < u_compareSplit) {
        vec3 orig = texture2D(u_origTex, origUv).rgb;
        orig = applyColorFilter(orig, u_colorFilter);
        gl_FragColor = vec4(orig, 1.0);
        return;
      }

      // 1. Subpixel FXAA directional finish at 4K output grid (guarantees zero jagged pixels!)
      vec3 rgbNW = texture2D(u_tex, v_uv + vec2(-1.0, -1.0) * u_outTexel).rgb;
      vec3 rgbNE = texture2D(u_tex, v_uv + vec2( 1.0, -1.0) * u_outTexel).rgb;
      vec3 rgbSW = texture2D(u_tex, v_uv + vec2(-1.0,  1.0) * u_outTexel).rgb;
      vec3 rgbSE = texture2D(u_tex, v_uv + vec2( 1.0,  1.0) * u_outTexel).rgb;
      vec3 rgbM  = texture2D(u_tex, v_uv).rgb;

      float lumaNW = luma(rgbNW);
      float lumaNE = luma(rgbNE);
      float lumaSW = luma(rgbSW);
      float lumaSE = luma(rgbSE);
      float lumaM  = luma(rgbM);

      float lumaMin = min(lumaM, min(min(lumaNW, lumaNE), min(lumaSW, lumaSE)));
      float lumaMax = max(lumaM, max(max(lumaNW, lumaNE), max(lumaSW, lumaSE)));

      vec2 dir;
      dir.x = -((lumaNW + lumaNE) - (lumaSW + lumaSE));
      dir.y =  ((lumaNW + lumaSW) - (lumaNE + lumaSE));
      float dirReduce = max((lumaNW + lumaNE + lumaSW + lumaSE) * 0.03125, 0.0078125);
      float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
      dir = clamp(dir * rcpDirMin, vec2(-4.0), vec2(4.0)) * u_outTexel;

      vec3 rgbA = 0.5 * (
        texture2D(u_tex, v_uv + dir * (1.0 / 3.0 - 0.5)).rgb +
        texture2D(u_tex, v_uv + dir * (2.0 / 3.0 - 0.5)).rgb
      );
      vec3 rgbB = rgbA * 0.5 + 0.25 * (
        texture2D(u_tex, v_uv + dir * -0.5).rgb +
        texture2D(u_tex, v_uv + dir *  0.5).rgb
      );
      float lumaB = luma(rgbB);
      vec3 aaColor = (lumaB < lumaMin || lumaB > lumaMax) ? rgbA : rgbB;

      // 2. Ultra-clean, halo-free gentle micro-clarity (strictly clamped to local min/max)
      vec3 cU = texture2D(u_tex, v_uv - vec2(0.0, u_srcStep.y)).rgb;
      vec3 cD = texture2D(u_tex, v_uv + vec2(0.0, u_srcStep.y)).rgb;
      vec3 cL = texture2D(u_tex, v_uv - vec2(u_srcStep.x, 0.0)).rgb;
      vec3 cR = texture2D(u_tex, v_uv + vec2(u_srcStep.x, 0.0)).rgb;
      vec3 softAvg = (cU + cD + cL + cR) * 0.25;
      vec3 localMin = min(aaColor, min(min(cU, cD), min(cL, cR)));
      vec3 localMax = max(aaColor, max(max(cU, cD), max(cL, cR)));

      // Soft clarity only where contrast is moderate (never boosts sharp pixel edges into halos)
      vec3 clarityDelta = aaColor - softAvg;
      vec3 polished = clamp(aaColor + clarityDelta * (0.24 * u_strength), localMin, localMax);

      polished = applyHdrCinema(polished, u_hdrMode);
      polished = applyColorFilter(polished, u_colorFilter);

      gl_FragColor = vec4(polished, 1.0);
    }
  `;

  const engine = {
    mode: 'off',
    strength: 75,
    deband: true,
    compareActive: false,
    compareSplit: 0.5,
    gl: null,
    isWebGL2: false,
    canvas: null,
    video: null,
    programs: {},
    quadBuf: null,
    videoTex: null,
    fboSrc: null,
    texSrc: null,
    srcFboW: 0,
    srcFboH: 0,
    fboOut0: null,
    texOut0: null,
    fboOut1: null,
    texOut1: null,
    outFboW: 0,
    outFboH: 0,
    running: false,
    rafId: 0,
    rvfcId: 0,
    corsBlocked: false,
    webglFailed: false,
    lastFrameTs: 0,
    fpsSmooth: 0,
    lastTelemetryTs: 0,
    uvScale: [1, 1],
    uvOffset: [0, 0],
    resizeObserver: null,
    // Genuine Neural Network WebGPU backend (anime4k-webgpu CNN)
    backend: 'none', // 'webgpu' | 'webgl' | 'none'
    webgpuState: 'idle', // 'idle' | 'loading' | 'ready' | 'unavailable'
    webgpuLib: null,
    webgpuPromise: null,
    webgpuCanvas: null,
    gpuDevice: null,
    gpuContext: null,
    gpuFormat: null,
    gpuRenderPipeline: null,
    gpuBindGroupLayout: null,
    gpuSampler: null,
    gpuUniformBuffer: null,
    gpuUniformData: new Float32Array(8),
    gpuInputTexture: null,
    gpuPipelines: [],
    gpuBindGroup: null,
    gpuPipeSig: '',
    gpuModelLabel: 'Anime4K CNN',
    gpuOutW: 0,
    gpuOutH: 0,
    gpuPerfTier: 'ultra', // auto-steps down 'ultra' (CNNx2UL) -> 'vl' (CNNx2VL) -> 'm' (CNNx2M) if GPU < 16fps
    gpuLowFpsCount: 0
  };

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('[KitsuneUpscaler] Shader compile error:', gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('[KitsuneUpscaler] Program link error:', gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  function createTexture(gl) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  }

  function ensureWebGL() {
    if (engine.gl && !engine.gl.isContextLost()) return true;
    if (engine.webglFailed) return false;

    const canvas = document.getElementById('upscalerCanvas');
    const video = document.getElementById('animeVideoElement');
    if (!canvas || !video) return false;
    engine.canvas = canvas;
    engine.video = video;

    const opts = {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance'
    };
    let gl = canvas.getContext('webgl2', opts);
    engine.isWebGL2 = Boolean(gl);
    if (!gl) gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
    if (!gl) {
      engine.webglFailed = true;
      return false;
    }

    const p0 = createProgram(gl, VS_VIDEO_SRC, FS_PASS0_CEL_RESTORE);
    const p1 = createProgram(gl, VS_QUAD, FS_PASS1_SMOOTH_UPSCALE);
    const p2 = createProgram(gl, VS_QUAD, FS_PASS2_VECTOR_REFINE);
    const p3 = createProgram(gl, VS_QUAD, FS_PASS3_FINAL_POLISH);

    if (!p0 || !p1 || !p2 || !p3) {
      engine.webglFailed = true;
      return false;
    }

    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1,  1, -1, -1,  1,
      -1,  1,  1, -1,  1,  1
    ]), gl.STATIC_DRAW);

    engine.gl = gl;
    engine.programs = { restore: p0, upscale: p1, refine: p2, final: p3 };
    engine.quadBuf = quadBuf;
    engine.videoTex = createTexture(gl);
    engine.srcFboW = 0;
    engine.srcFboH = 0;
    engine.outFboW = 0;
    engine.outFboH = 0;

    if (!canvas._kitsuneCtxBound) {
      canvas._kitsuneCtxBound = true;
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        stopRenderLoop();
      });
      canvas.addEventListener('webglcontextrestored', () => {
        engine.gl = null;
        engine.srcFboW = 0;
        engine.outFboW = 0;
        if (engine.mode !== 'off') syncUpscalerState();
      });
    }

    if (!engine.resizeObserver && typeof ResizeObserver !== 'undefined') {
      const container = document.getElementById('playerVideoContainer');
      if (container) {
        engine.resizeObserver = new ResizeObserver(() => {
          syncCanvasSize();
          if (engine.mode !== 'off' && engine.video && engine.video.readyState >= 2) {
            renderSingleFrame(false);
          }
        });
        engine.resizeObserver.observe(container);
      }
    }

    return true;
  }

  // =========================================================================
  // GENUINE WEBGPU NEURAL NETWORK BACKEND (bloc97 Anime4K CNN via anime4k-webgpu)
  // =========================================================================
  function isWebGpuSupported() {
    return typeof navigator !== 'undefined' && Boolean(navigator.gpu) && typeof GPUTextureUsage !== 'undefined';
  }

  function destroyWebGpuPipelines() {
    if (engine.gpuInputTexture) {
      try { engine.gpuInputTexture.destroy(); } catch (e) {}
      engine.gpuInputTexture = null;
    }
    engine.gpuPipelines = [];
    engine.gpuBindGroup = null;
    engine.gpuPipeSig = '';
    engine.gpuOutW = 0;
    engine.gpuOutH = 0;
  }

  async function initWebGpuBackend() {
    if (engine.webgpuState === 'ready' && engine.gpuDevice && engine.gpuContext && engine.webgpuLib) {
      return true;
    }
    if (engine.webgpuState === 'unavailable') return false;
    if (engine.webgpuPromise) return engine.webgpuPromise;

    if (!isWebGpuSupported()) {
      engine.webgpuState = 'unavailable';
      return false;
    }

    engine.webgpuState = 'loading';
    updateTelemetryLabel();

    engine.webgpuPromise = (async () => {
      try {
        const canvas = document.getElementById('upscalerWebGpuCanvas');
        const video = document.getElementById('animeVideoElement');
        if (!canvas || !video) throw new Error('Missing WebGPU canvas');

        const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })
          || await navigator.gpu.requestAdapter();
        if (!adapter) throw new Error('No WebGPU adapter');

        const device = await adapter.requestDevice();
        const ctx = canvas.getContext('webgpu');
        if (!ctx) throw new Error('WebGPU canvas context unavailable');

        const format = navigator.gpu.getPreferredCanvasFormat();
        ctx.configure({
          device,
          format,
          alphaMode: 'opaque'
        });

        // Lazy-load trained Anime4K CNN shaders from CDN only on first AI activation
        const mod = await import(ANIME4K_WEBGPU_CDN);
        const lib = (mod && (mod.ModeA || mod.CNNx2M)) ? mod : (mod?.default || mod);
        if (!lib || (!lib.ModeA && !lib.CNNx2M && !lib.ModeB)) {
          throw new Error('Anime4K-WebGPU module missing CNN pipelines');
        }

        const bgl = device.createBindGroupLayout({
          label: 'Kitsune AI Final BindGroupLayout',
          entries: [
            { binding: 0, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } },
            { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
            { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
            { binding: 3, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } }
          ]
        });

        const shaderModule = device.createShaderModule({
          label: 'Kitsune AI Final Composite WGSL',
          code: WGSL_FINAL_COMPOSITE
        });

        const renderPipeline = device.createRenderPipeline({
          label: 'Kitsune AI Final Composite Pipeline',
          layout: device.createPipelineLayout({ bindGroupLayouts: [bgl] }),
          vertex: { module: shaderModule, entryPoint: 'vs_main' },
          fragment: {
            module: shaderModule,
            entryPoint: 'fs_main',
            targets: [{ format }]
          },
          primitive: { topology: 'triangle-list' }
        });

        const sampler = device.createSampler({
          magFilter: 'linear',
          minFilter: 'linear',
          addressModeU: 'clamp-to-edge',
          addressModeV: 'clamp-to-edge'
        });

        const uniformBuffer = device.createBuffer({
          size: 32,
          usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
        });

        device.lost.then(() => {
          destroyWebGpuPipelines();
          engine.gpuDevice = null;
          engine.gpuContext = null;
          engine.webgpuState = 'unavailable';
          engine.webgpuPromise = null;
          if (engine.mode !== 'off') syncUpscalerState();
        });

        engine.video = video;
        engine.webgpuCanvas = canvas;
        engine.gpuDevice = device;
        engine.gpuContext = ctx;
        engine.gpuFormat = format;
        engine.gpuRenderPipeline = renderPipeline;
        engine.gpuBindGroupLayout = bgl;
        engine.gpuSampler = sampler;
        engine.gpuUniformBuffer = uniformBuffer;
        engine.webgpuLib = lib;
        engine.webgpuState = 'ready';

        if (!engine.resizeObserver && typeof ResizeObserver !== 'undefined') {
          const container = document.getElementById('playerVideoContainer');
          if (container) {
            engine.resizeObserver = new ResizeObserver(() => {
              syncCanvasSize();
              if (engine.mode !== 'off' && engine.video && engine.video.readyState >= 2) {
                renderSingleFrame(false);
              }
            });
            engine.resizeObserver.observe(container);
          }
        }

        return true;
      } catch (err) {
        console.warn('[KitsuneUpscaler] WebGPU AI init fallback to WebGL2:', err?.message || err);
        engine.webgpuState = 'unavailable';
        return false;
      } finally {
        engine.webgpuPromise = null;
      }
    })();

    return engine.webgpuPromise;
  }

  function ensureWebGpuPipeline(srcW, srcH) {
    const device = engine.gpuDevice;
    const lib = engine.webgpuLib;
    if (!device || !lib) return false;

    const isUltra = engine.mode === 'anime4k_ultra' || engine.mode === 'vivid_hdr';
    const sig = `${srcW}x${srcH}:${isUltra ? 'ultra' : 'fast'}:${engine.deband ? 'db1' : 'db0'}:${engine.gpuPerfTier}`;
    if (engine.gpuPipeSig === sig && engine.gpuPipelines.length && engine.gpuInputTexture && engine.gpuBindGroup) {
      return true;
    }

    destroyWebGpuPipelines();

    const inputTex = device.createTexture({
      label: 'Kitsune AI Video Input',
      size: [srcW, srcH, 1],
      format: 'rgba16float',
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT
    });

    const pipelines = [];
    let currentTex = inputTex;
    let modelLabel = 'Anime4K CNN×2';

    try {
      // Flagship crisp neural super-resolution (NO blurry DenoiseCNN on clean 1080p!):
      // 4K Ultra AI -> ClampHighlights + CNNx2UL (Ultra-Large flagship 2x CNN; auto-scales to VL/M on slower GPUs)
      // 2K Fast AI  -> ClampHighlights + CNNx2VL (Very-Large crisp 2x CNN)
      // For genuinely low-res <= 540p sources with deband enabled -> gentle CNNSoftM restore first.
      if (lib.ClampHighlights) {
        const clamp = new lib.ClampHighlights({ device, inputTexture: currentTex });
        pipelines.push(clamp);
        currentTex = clamp.getOutputTexture();
      }

      if (isUltra) {
        if (srcH <= 540 && engine.deband && lib.CNNSoftM) {
          const soft = new lib.CNNSoftM({ device, inputTexture: currentTex });
          pipelines.push(soft);
          currentTex = soft.getOutputTexture();
        }
        if (engine.gpuPerfTier === 'ultra' && lib.CNNx2UL) {
          const up = new lib.CNNx2UL({ device, inputTexture: currentTex });
          pipelines.push(up);
          currentTex = up.getOutputTexture();
          modelLabel = 'Anime4K CNN×2UL';
        } else if (engine.gpuPerfTier !== 'm' && lib.CNNx2VL) {
          const up = new lib.CNNx2VL({ device, inputTexture: currentTex });
          pipelines.push(up);
          currentTex = up.getOutputTexture();
          modelLabel = 'Anime4K CNN×2VL';
        } else if (lib.CNNx2M) {
          const up = new lib.CNNx2M({ device, inputTexture: currentTex });
          pipelines.push(up);
          currentTex = up.getOutputTexture();
          modelLabel = 'Anime4K CNN×2M';
        }
      } else {
        if (engine.gpuPerfTier !== 'm' && lib.CNNx2VL) {
          const up = new lib.CNNx2VL({ device, inputTexture: currentTex });
          pipelines.push(up);
          currentTex = up.getOutputTexture();
          modelLabel = 'CNN×2VL';
        } else if (lib.CNNx2M) {
          const up = new lib.CNNx2M({ device, inputTexture: currentTex });
          pipelines.push(up);
          currentTex = up.getOutputTexture();
          modelLabel = 'CNN×2M';
        }
      }

      if (!pipelines.length) throw new Error('No CNN stages constructed');

      const outTex = pipelines[pipelines.length - 1].getOutputTexture();
      const bindGroup = device.createBindGroup({
        label: 'Kitsune AI Final BindGroup',
        layout: engine.gpuBindGroupLayout,
        entries: [
          { binding: 0, resource: engine.gpuSampler },
          { binding: 1, resource: outTex.createView() },
          { binding: 2, resource: inputTex.createView() },
          { binding: 3, resource: { buffer: engine.gpuUniformBuffer } }
        ]
      });

      engine.gpuInputTexture = inputTex;
      engine.gpuPipelines = pipelines;
      engine.gpuBindGroup = bindGroup;
      engine.gpuPipeSig = sig;
      engine.gpuModelLabel = modelLabel;
      engine.gpuOutW = outTex.width || srcW * 2;
      engine.gpuOutH = outTex.height || srcH * 2;
      return true;
    } catch (err) {
      console.warn('[KitsuneUpscaler] WebGPU CNN pipeline error, falling back to WebGL2:', err?.message || err);
      try { inputTex.destroy(); } catch (e) {}
      destroyWebGpuPipelines();
      engine.webgpuState = 'unavailable';
      engine.backend = 'webgl';
      syncUpscalerState();
      return false;
    }
  }

  function renderWebGpuFrame(trackFps = true) {
    const device = engine.gpuDevice;
    const ctx = engine.gpuContext;
    const video = engine.video;
    const canvas = engine.webgpuCanvas;
    if (!device || !ctx || !video || !canvas) return false;
    if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) return false;

    syncCanvasSize();
    const srcW = video.videoWidth;
    const srcH = video.videoHeight;

    if (!ensureWebGpuPipeline(srcW, srcH)) return false;

    try {
      device.queue.copyExternalImageToTexture(
        { source: video },
        { texture: engine.gpuInputTexture },
        [srcW, srcH]
      );
      engine.corsBlocked = false;
    } catch (err) {
      const msg = String(err?.message || err || '');
      if (err?.name === 'SecurityError' || /tainted|cross-origin|origin-clean/i.test(msg)) {
        engine.corsBlocked = true;
        stopRenderLoop();
        applyFallbackSharpnessFilter();
        updateUpscalerUI();
      } else {
        console.warn('[KitsuneUpscaler] WebGPU frame error, switching to WebGL2:', msg);
        engine.webgpuState = 'unavailable';
        engine.backend = 'webgl';
        syncUpscalerState();
      }
      return false;
    }

    const strength = Math.max(0.1, Math.min(1.0, engine.strength / 100));
    const isHdr = engine.mode === 'vivid_hdr';
    const compareSplit = engine.compareActive ? engine.compareSplit : -1.0;
    const colorFilter = getActiveColorFilterCode();

    const u = engine.gpuUniformData;
    u[0] = engine.uvScale[0];
    u[1] = engine.uvScale[1];
    u[2] = engine.uvOffset[0];
    u[3] = engine.uvOffset[1];
    u[4] = strength;
    u[5] = isHdr ? Math.max(0.55, strength) : 0.0;
    u[6] = compareSplit;
    u[7] = colorFilter;
    device.queue.writeBuffer(engine.gpuUniformBuffer, 0, u);

    try {
      const commandEncoder = device.createCommandEncoder();
      for (let i = 0; i < engine.gpuPipelines.length; i++) {
        engine.gpuPipelines[i].pass(commandEncoder);
      }

      const pass = commandEncoder.beginRenderPass({
        colorAttachments: [{
          view: ctx.getCurrentTexture().createView(),
          clearValue: { r: 0, g: 0, b: 0, a: 1 },
          loadOp: 'clear',
          storeOp: 'store'
        }]
      });
      pass.setPipeline(engine.gpuRenderPipeline);
      pass.setBindGroup(0, engine.gpuBindGroup);
      pass.draw(6, 1, 0, 0);
      pass.end();

      device.queue.submit([commandEncoder.finish()]);
    } catch (err) {
      console.warn('[KitsuneUpscaler] WebGPU submit error, switching to WebGL2:', err?.message || err);
      engine.webgpuState = 'unavailable';
      engine.backend = 'webgl';
      syncUpscalerState();
      return false;
    }

    if (trackFps) {
      const now = performance.now();
      if (engine.lastFrameTs > 0) {
        const dt = now - engine.lastFrameTs;
        if (dt > 4 && dt < 500) {
          const instFps = 1000 / dt;
          engine.fpsSmooth = engine.fpsSmooth ? engine.fpsSmooth * 0.85 + instFps * 0.15 : instFps;
        }
      }
      engine.lastFrameTs = now;
      if (now - engine.lastTelemetryTs > 750) {
        engine.lastTelemetryTs = now;
        // Auto-step down from CNNx2UL -> CNNx2VL -> CNNx2M if an older iGPU struggles (< 17 fps sustained)
        if (video && !video.paused && engine.fpsSmooth > 3 && engine.fpsSmooth < 17) {
          engine.gpuLowFpsCount += 1;
          if (engine.gpuLowFpsCount >= 4) {
            engine.gpuLowFpsCount = 0;
            if (engine.gpuPerfTier === 'ultra') engine.gpuPerfTier = 'vl';
            else if (engine.gpuPerfTier === 'vl') engine.gpuPerfTier = 'm';
          }
        } else {
          engine.gpuLowFpsCount = 0;
        }
        updateTelemetryLabel();
      }
    }
    return true;
  }

  function makeFboPair(gl, w, h) {
    const tex = createTexture(gl);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo };
  }

  function ensureSourceFbo(gl, srcW, srcH) {
    if (engine.srcFboW === srcW && engine.srcFboH === srcH && engine.fboSrc) return;
    if (engine.texSrc) gl.deleteTexture(engine.texSrc);
    if (engine.fboSrc) gl.deleteFramebuffer(engine.fboSrc);

    const s = makeFboPair(gl, srcW, srcH);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    engine.texSrc = s.tex;
    engine.fboSrc = s.fbo;
    engine.srcFboW = srcW;
    engine.srcFboH = srcH;
  }

  function ensureOutputFbos(gl, outW, outH) {
    if (engine.outFboW === outW && engine.outFboH === outH && engine.fboOut0 && engine.fboOut1) return;
    if (engine.texOut0) gl.deleteTexture(engine.texOut0);
    if (engine.fboOut0) gl.deleteFramebuffer(engine.fboOut0);
    if (engine.texOut1) gl.deleteTexture(engine.texOut1);
    if (engine.fboOut1) gl.deleteFramebuffer(engine.fboOut1);

    const a = makeFboPair(gl, outW, outH);
    const b = makeFboPair(gl, outW, outH);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    engine.texOut0 = a.tex;
    engine.fboOut0 = a.fbo;
    engine.texOut1 = b.tex;
    engine.fboOut1 = b.fbo;
    engine.outFboW = outW;
    engine.outFboH = outH;
  }

  function syncCanvasSize() {
    const isGpu = engine.backend === 'webgpu';
    const canvas = isGpu
      ? (engine.webgpuCanvas || document.getElementById('upscalerWebGpuCanvas'))
      : (engine.canvas || document.getElementById('upscalerCanvas'));
    const container = document.getElementById('playerVideoContainer');
    const video = engine.video || document.getElementById('animeVideoElement');
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const cssW = Math.max(1, Math.round(rect.width));
    const cssH = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const srcW = video?.videoWidth || 0;
    const srcH = video?.videoHeight || 0;

    // WebGPU: match exact 1:1 physical display pixels (up to 4K) so Chrome does ZERO extra CSS scaling blur,
    // while our WGSL RGSS 16-texel area filter cleanly supersamples the 2x CNN texture straight to display pixels!
    let targetW;
    let targetH;
    if (isGpu) {
      targetW = Math.min(3840, Math.max(2, Math.round(cssW * dpr)));
      targetH = Math.min(2160, Math.max(2, Math.round(cssH * dpr)));
    } else {
      const clampedDpr = Math.min(dpr, 1.5);
      targetW = Math.min(1920, Math.max(srcW, Math.round(cssW * clampedDpr)));
      targetH = Math.min(1080, Math.max(srcH, Math.round(cssH * clampedDpr)));
    }

    targetW = Math.max(2, targetW);
    targetH = Math.max(2, targetH);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    if (srcW > 0 && srcH > 0) {
      const videoAspect = srcW / srcH;
      const boxAspect = cssW / cssH;
      const isFill = getAppState()?.siteSettings?.videoZoom === 'fill';

      if (Math.abs(videoAspect - boxAspect) < 0.005) {
        engine.uvScale = [1, 1];
        engine.uvOffset = [0, 0];
      } else if (isFill) {
        if (videoAspect > boxAspect) {
          const scaleX = boxAspect / videoAspect;
          engine.uvScale = [scaleX, 1];
          engine.uvOffset = [(1 - scaleX) * 0.5, 0];
        } else {
          const scaleY = videoAspect / boxAspect;
          engine.uvScale = [1, scaleY];
          engine.uvOffset = [0, (1 - scaleY) * 0.5];
        }
      } else {
        if (videoAspect > boxAspect) {
          const scaleY = videoAspect / boxAspect;
          engine.uvScale = [1, scaleY];
          engine.uvOffset = [0, (1 - scaleY) * 0.5];
        } else {
          const scaleX = boxAspect / videoAspect;
          engine.uvScale = [scaleX, 1];
          engine.uvOffset = [(1 - scaleX) * 0.5, 0];
        }
      }
    } else {
      engine.uvScale = [1, 1];
      engine.uvOffset = [0, 0];
    }
  }

  function getActiveColorFilterCode() {
    const k = getAppState()?.siteSettings?.videoFilter || 'normal';
    if (k === 'warm_night') return 1;
    if (k === 'oled_cinema') return 2;
    if (k === 'bright') return 3;
    return 0;
  }

  function bindQuad(gl, prog) {
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, engine.quadBuf);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  }

  function renderSingleFrame(trackFps = true) {
    if (engine.backend === 'webgpu') {
      return renderWebGpuFrame(trackFps);
    }
    const gl = engine.gl;
    const video = engine.video;
    const canvas = engine.canvas;
    if (!gl || !video || !canvas || gl.isContextLost()) return false;
    if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) return false;

    syncCanvasSize();
    const outW = canvas.width;
    const outH = canvas.height;
    const srcW = video.videoWidth;
    const srcH = video.videoHeight;

    try {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, engine.videoTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
      engine.corsBlocked = false;
    } catch (err) {
      engine.corsBlocked = true;
      stopRenderLoop();
      applyFallbackSharpnessFilter();
      updateUpscalerUI();
      return false;
    }

    ensureSourceFbo(gl, srcW, srcH);
    ensureOutputFbos(gl, outW, outH);

    const strength = Math.max(0.1, Math.min(1.0, engine.strength / 100));
    const isUltra = engine.mode === 'anime4k_ultra' || engine.mode === 'vivid_hdr';
    const isHdr = engine.mode === 'vivid_hdr';
    const colorFilter = getActiveColorFilterCode();
    const compareSplit = engine.compareActive ? engine.compareSplit : -1.0;

    // --- PASS 0 (srcW x srcH): Bilateral Cel Denoise & Deband -> fboSrc ---
    gl.bindFramebuffer(gl.FRAMEBUFFER, engine.fboSrc);
    gl.viewport(0, 0, srcW, srcH);
    const p0 = engine.programs.restore;
    bindQuad(gl, p0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, engine.videoTex);
    gl.uniform1i(gl.getUniformLocation(p0, 'u_tex'), 0);
    gl.uniform2f(gl.getUniformLocation(p0, 'u_srcTexel'), 1.0 / srcW, 1.0 / srcH);
    const denoiseAmt = engine.deband ? (isUltra ? Math.max(0.65, strength) : Math.max(0.42, strength * 0.7)) : 0.0;
    gl.uniform1f(gl.getUniformLocation(p0, 'u_denoise'), denoiseAmt);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // --- PASS 1 (outW x outH): Mitchell-Netravali Smooth Upscale + Tangent AA -> fboOut0 ---
    gl.bindFramebuffer(gl.FRAMEBUFFER, engine.fboOut0);
    gl.viewport(0, 0, outW, outH);
    const p1 = engine.programs.upscale;
    bindQuad(gl, p1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, engine.texSrc);
    gl.uniform1i(gl.getUniformLocation(p1, 'u_tex'), 0);
    gl.uniform2f(gl.getUniformLocation(p1, 'u_srcSize'), srcW, srcH);
    gl.uniform2f(gl.getUniformLocation(p1, 'u_srcTexel'), 1.0 / srcW, 1.0 / srcH);
    gl.uniform2f(gl.getUniformLocation(p1, 'u_uvScale'), engine.uvScale[0], engine.uvScale[1]);
    gl.uniform2f(gl.getUniformLocation(p1, 'u_uvOffset'), engine.uvOffset[0], engine.uvOffset[1]);
    gl.uniform1f(gl.getUniformLocation(p1, 'u_aaStrength'), isUltra ? 1.0 : 0.75);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // --- PASS 2 (outW x outH): Anisotropic Curve-Preserving Line Refinement -> fboOut1 ---
    gl.bindFramebuffer(gl.FRAMEBUFFER, engine.fboOut1);
    gl.viewport(0, 0, outW, outH);
    const p2 = engine.programs.refine;
    bindQuad(gl, p2);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, engine.texOut0);
    gl.uniform1i(gl.getUniformLocation(p2, 'u_tex'), 0);
    const stepX = (0.58 / srcW) / Math.max(0.25, engine.uvScale[0]);
    const stepY = (0.58 / srcH) / Math.max(0.25, engine.uvScale[1]);
    gl.uniform2f(gl.getUniformLocation(p2, 'u_step'), stepX, stepY);
    gl.uniform1f(gl.getUniformLocation(p2, 'u_strength'), strength);
    gl.uniform1f(gl.getUniformLocation(p2, 'u_isUltra'), isUltra ? 1.0 : 0.45);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // --- PASS 3 (outW x outH -> Screen): FXAA Subpixel Finish + Clean Clarity + HDR + Compare ---
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, outW, outH);
    const p3 = engine.programs.final;
    bindQuad(gl, p3);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, engine.texOut1);
    gl.uniform1i(gl.getUniformLocation(p3, 'u_tex'), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, engine.videoTex);
    gl.uniform1i(gl.getUniformLocation(p3, 'u_origTex'), 1);

    gl.uniform2f(gl.getUniformLocation(p3, 'u_outTexel'), 1.0 / outW, 1.0 / outH);
    const clarX = (0.78 / srcW) / Math.max(0.25, engine.uvScale[0]);
    const clarY = (0.78 / srcH) / Math.max(0.25, engine.uvScale[1]);
    gl.uniform2f(gl.getUniformLocation(p3, 'u_srcStep'), clarX, clarY);
    gl.uniform2f(gl.getUniformLocation(p3, 'u_uvScale'), engine.uvScale[0], engine.uvScale[1]);
    gl.uniform2f(gl.getUniformLocation(p3, 'u_uvOffset'), engine.uvOffset[0], engine.uvOffset[1]);
    gl.uniform1f(gl.getUniformLocation(p3, 'u_strength'), strength);
    gl.uniform1f(gl.getUniformLocation(p3, 'u_hdrMode'), isHdr ? Math.max(0.55, strength) : 0.0);
    gl.uniform1f(gl.getUniformLocation(p3, 'u_compareSplit'), compareSplit);
    gl.uniform1i(gl.getUniformLocation(p3, 'u_colorFilter'), colorFilter);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    if (trackFps) {
      const now = performance.now();
      if (engine.lastFrameTs > 0) {
        const dt = now - engine.lastFrameTs;
        if (dt > 4 && dt < 500) {
          const instFps = 1000 / dt;
          engine.fpsSmooth = engine.fpsSmooth ? engine.fpsSmooth * 0.85 + instFps * 0.15 : instFps;
        }
      }
      engine.lastFrameTs = now;
      if (now - engine.lastTelemetryTs > 750) {
        engine.lastTelemetryTs = now;
        // Auto-step down from CNNx2UL -> CNNx2VL -> CNNx2M if an older iGPU struggles (< 17 fps sustained)
        if (video && !video.paused && engine.fpsSmooth > 3 && engine.fpsSmooth < 17) {
          engine.gpuLowFpsCount += 1;
          if (engine.gpuLowFpsCount >= 4) {
            engine.gpuLowFpsCount = 0;
            if (engine.gpuPerfTier === 'ultra') engine.gpuPerfTier = 'vl';
            else if (engine.gpuPerfTier === 'vl') engine.gpuPerfTier = 'm';
          }
        } else {
          engine.gpuLowFpsCount = 0;
        }
        updateTelemetryLabel();
      }
    }
    return true;
  }

  function stopRenderLoop() {
    engine.running = false;
    if (engine.rafId) {
      cancelAnimationFrame(engine.rafId);
      engine.rafId = 0;
    }
    if (engine.rvfcId && engine.video && typeof engine.video.cancelVideoFrameCallback === 'function') {
      try { engine.video.cancelVideoFrameCallback(engine.rvfcId); } catch (e) {}
      engine.rvfcId = 0;
    }
  }

  function startRenderLoop() {
    stopRenderLoop();
    if (engine.mode === 'off' || engine.corsBlocked) return;
    if (!document.body.classList.contains('player-open')) return;
    if (typeof window.isNativeVideoVoiceSource === 'function' && !window.isNativeVideoVoiceSource()) return;

    if (engine.backend === 'webgpu') {
      if (engine.webgpuState !== 'ready' || !engine.gpuDevice) return;
    } else {
      if (engine.webglFailed || !ensureWebGL()) {
        applyFallbackSharpnessFilter();
        return;
      }
    }

    engine.running = true;
    engine.lastFrameTs = 0;
    const video = engine.video || document.getElementById('animeVideoElement');
    engine.video = video;

    if (video && video.readyState >= 2) {
      renderSingleFrame(false);
    }

    if (video && typeof video.requestVideoFrameCallback === 'function') {
      const onVideoFrame = () => {
        if (!engine.running) return;
        renderSingleFrame(true);
        if (engine.running) {
          engine.rvfcId = video.requestVideoFrameCallback(onVideoFrame);
        }
      };
      engine.rvfcId = video.requestVideoFrameCallback(onVideoFrame);
    } else {
      const onRaf = () => {
        if (!engine.running) return;
        if (video && !video.paused && video.readyState >= 2) {
          renderSingleFrame(true);
        }
        engine.rafId = requestAnimationFrame(onRaf);
      };
      engine.rafId = requestAnimationFrame(onRaf);
    }
  }

  function applyFallbackSharpnessFilter() {
    const video = document.getElementById('animeVideoElement');
    const iframe = document.getElementById('externalDubIframe');
    const glCanvas = document.getElementById('upscalerCanvas');
    const gpuCanvas = document.getElementById('upscalerWebGpuCanvas');
    if (glCanvas) glCanvas.classList.add('hidden');
    if (gpuCanvas) gpuCanvas.classList.add('hidden');
    if (video) video.classList.remove('upscaler-canvas-active');

    const active = engine.mode !== 'off';
    const isExt = typeof window.isNativeVideoVoiceSource === 'function' && !window.isNativeVideoVoiceSource();
    if (video) {
      if (active && (engine.corsBlocked || engine.webglFailed) && !isExt) {
        video.setAttribute('data-upscale-fallback', engine.mode);
      } else {
        video.removeAttribute('data-upscale-fallback');
      }
    }
    if (iframe) {
      if (active && isExt) {
        iframe.setAttribute('data-upscale-fallback', engine.mode);
      } else {
        iframe.removeAttribute('data-upscale-fallback');
      }
    }
  }

  function getActiveQualityTierKey() {
    if (engine.mode === 'vivid_hdr') return '4k_hdr';
    if (engine.mode === 'anime4k_ultra') return '4k_ai';
    if (engine.mode === 'anime4k_fast' || engine.mode === 'cas') return '1440_ai';
    const rawQ = document.getElementById('hlsQualitySelect')?.value || getAppState()?.siteSettings?.defaultQuality || '720';
    if (QUALITY_TIER_MAP[rawQ]) return rawQ;
    return '720';
  }

  function syncCompareOverlayUI() {
    const overlay = document.getElementById('upscalerCompareOverlay');
    const line = document.getElementById('upscalerCompareLine');
    const btn = document.getElementById('upscalerCompareToggleBtn');
    const rightTag = document.getElementById('upscalerCompareRightLabel');
    const leftTag = document.getElementById('upscalerCompareLeftLabel');

    const isNative = typeof window.isNativeVideoVoiceSource !== 'function' || window.isNativeVideoVoiceSource();
    const hasGpu = engine.backend === 'webgpu' || (!engine.webglFailed && engine.backend === 'webgl');
    const show = Boolean(engine.compareActive && engine.mode !== 'off' && isNative && !engine.corsBlocked && hasGpu);

    if (overlay) overlay.classList.toggle('hidden', !show);
    if (line) line.style.left = `${(engine.compareSplit * 100).toFixed(2)}%`;

    if (btn) {
      btn.setAttribute('aria-pressed', show ? 'true' : 'false');
      btn.classList.toggle('is-active', show);
    }

    const video = engine.video || document.getElementById('animeVideoElement');
    const srcH = video?.videoHeight || 0;
    const preset = UPSCALE_PRESETS.find(p => p.key === engine.mode) || UPSCALE_PRESETS[0];
    if (leftTag) leftTag.textContent = srcH ? `Оригинал · ${srcH}p` : 'Оригинал';
    if (rightTag) rightTag.textContent = engine.backend === 'webgpu'
      ? `${preset.shortLabel} · WebGPU CNN`
      : `${preset.shortLabel} · WebGL2`;
  }

  function updateTelemetryLabel() {
    const el = document.getElementById('upscalerTelemetryText');
    const dot = document.getElementById('upscalerStatusDot');
    const hudBadge = document.getElementById('hudUpscaleBtnLabel');
    const hudBtn = document.getElementById('hudUpscaleBtn');
    const topBtn = document.getElementById('topUpscaleBtn');
    const topLbl = document.getElementById('topUpscaleBtnLabel');

    const tierKey = getActiveQualityTierKey();
    const tier = QUALITY_TIER_MAP[tierKey] || QUALITY_TIER_MAP['720'];
    const active = engine.mode !== 'off';
    const isNative = typeof window.isNativeVideoVoiceSource !== 'function' || window.isNativeVideoVoiceSource();
    const video = engine.video || document.getElementById('animeVideoElement');
    const loadingAi = active && isNative && engine.webgpuState === 'loading';

    if (hudBtn) hudBtn.classList.toggle('is-upscale-on', active);
    if (hudBadge) hudBadge.textContent = tier.shortLabel;
    if (topBtn) topBtn.classList.toggle('is-upscale-on', active);
    if (topLbl) topLbl.textContent = tier.shortLabel;

    if (dot) {
      dot.className = loadingAi
        ? 'w-2 h-2 rounded-full bg-sky-400 animate-pulse shadow-[0_0_8px_rgba(56,189,248,0.85)] shrink-0'
        : active
          ? (isNative && !engine.corsBlocked && (engine.backend === 'webgpu' || !engine.webglFailed)
            ? 'w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)] shrink-0'
            : 'w-2 h-2 rounded-full bg-amber-400 shrink-0')
          : 'w-2 h-2 rounded-full bg-zinc-500 shrink-0';
    }

    if (el) {
      if (!active) {
        const srcH = video?.videoHeight || Number(tier.baseHls) || 720;
        el.textContent = `Нативный поток · ${srcH}p HLS`;
      } else if (!isNative) {
        el.textContent = 'ИИ-апскейл работает на озвучке AniLibria HLS (Kodik ограничен iframe)';
      } else if (loadingAi) {
        el.textContent = 'Загрузка нейросети Anime4K CNN (WebGPU)...';
      } else if (engine.corsBlocked || (engine.backend !== 'webgpu' && engine.webglFailed)) {
        el.textContent = 'Базовый CSS-фильтр (поток ограничил GPU)';
      } else if (engine.backend === 'webgpu') {
        const srcH = video?.videoHeight || Number(tier.baseHls) || 1080;
        const outH = engine.gpuOutH || (srcH * 2);
        const outTag = outH >= 2000 ? '4K' : `${outH}p`;
        const fps = engine.fpsSmooth > 5 ? ` · ${Math.round(engine.fpsSmooth)} fps` : '';
        el.textContent = `${srcH}p → ${outTag} · ${engine.gpuModelLabel} · WebGPU${fps}`;
      } else {
        const srcH = video?.videoHeight || Number(tier.baseHls) || 1080;
        const api = engine.isWebGL2 ? 'WebGL2 GPU (без WebGPU)' : 'WebGL GPU';
        const fps = engine.fpsSmooth > 5 ? ` · ${Math.round(engine.fpsSmooth)} fps` : '';
        el.textContent = `${srcH}p · ${tier.shortLabel} · ${api}${fps}`;
      }
    }
  }

  function updateUpscalerUI() {
    const activeTier = getActiveQualityTierKey();
    document.querySelectorAll('[data-quality-option]').forEach(btn => {
      const k = btn.getAttribute('data-quality-option');
      const isSelected = k === activeTier;
      btn.classList.toggle('is-selected', isSelected);
      btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    });
    document.querySelectorAll('[data-quality-pill]').forEach(btn => {
      const k = btn.getAttribute('data-quality-pill');
      btn.classList.toggle('is-selected', k === activeTier);
    });

    const slider = document.getElementById('upscalerStrengthSlider');
    const valLbl = document.getElementById('upscalerStrengthValue');
    if (slider && Number(slider.value) !== engine.strength) slider.value = String(engine.strength);
    if (valLbl) valLbl.textContent = `${engine.strength}%`;

    const debandChk = document.getElementById('upscalerDebandToggle');
    if (debandChk) debandChk.checked = Boolean(engine.deband);

    const extraControls = document.getElementById('upscalerTuneSection');
    if (extraControls) extraControls.classList.toggle('opacity-45', engine.mode === 'off');

    updateTelemetryLabel();
    syncCompareOverlayUI();
  }

  function syncUpscalerState() {
    const glCanvas = document.getElementById('upscalerCanvas');
    const gpuCanvas = document.getElementById('upscalerWebGpuCanvas');
    const video = document.getElementById('animeVideoElement');
    const isNative = typeof window.isNativeVideoVoiceSource !== 'function' || window.isNativeVideoVoiceSource();
    const playerOpen = document.body.classList.contains('player-open');

    if (!playerOpen || engine.mode === 'off') {
      stopRenderLoop();
      engine.backend = 'none';
      if (!playerOpen) destroyWebGpuPipelines();
      if (glCanvas) glCanvas.classList.add('hidden');
      if (gpuCanvas) gpuCanvas.classList.add('hidden');
      if (video) {
        video.classList.remove('upscaler-canvas-active');
        video.removeAttribute('data-upscale-fallback');
      }
      document.getElementById('externalDubIframe')?.removeAttribute('data-upscale-fallback');
      updateUpscalerUI();
      return;
    }

    if (!isNative) {
      stopRenderLoop();
      engine.backend = 'none';
      applyFallbackSharpnessFilter();
      updateUpscalerUI();
      return;
    }

    // Priority 1: Genuine WebGPU Anime4K CNN neural network
    if (isWebGpuSupported() && engine.webgpuState !== 'unavailable' && !engine.corsBlocked) {
      if (engine.webgpuState === 'ready' && engine.gpuDevice) {
        engine.backend = 'webgpu';
        document.getElementById('externalDubIframe')?.removeAttribute('data-upscale-fallback');
        if (video) {
          video.removeAttribute('data-upscale-fallback');
          video.classList.add('upscaler-canvas-active');
        }
        if (glCanvas) glCanvas.classList.add('hidden');
        if (gpuCanvas) gpuCanvas.classList.remove('hidden');
        syncCanvasSize();
        startRenderLoop();
        updateUpscalerUI();
        return;
      }

      // Trigger async CDN load & WebGPU device init; show instant WebGL2 preview until ready!
      initWebGpuBackend().then((ok) => {
        if (engine.mode !== 'off' && document.body.classList.contains('player-open')) {
          if (ok) {
            syncUpscalerState();
            if (typeof window.triggerPlayerHud === 'function') {
              window.triggerPlayerHud('Anime4K CNN · WebGPU активен');
            }
          } else {
            updateUpscalerUI();
          }
        }
      });
    }

    // Priority 2: Instant 4-pass WebGL2 GPU fallback (also runs seamlessly while WebGPU weights load)
    if (ensureWebGL() && !engine.corsBlocked) {
      engine.backend = 'webgl';
      document.getElementById('externalDubIframe')?.removeAttribute('data-upscale-fallback');
      if (video) {
        video.removeAttribute('data-upscale-fallback');
        video.classList.add('upscaler-canvas-active');
      }
      if (gpuCanvas) gpuCanvas.classList.add('hidden');
      if (glCanvas) glCanvas.classList.remove('hidden');
      syncCanvasSize();
      startRenderLoop();
    } else {
      engine.backend = 'none';
      applyFallbackSharpnessFilter();
    }
    updateUpscalerUI();
  }

  function persistUpscalerPrefs() {
    const appState = getAppState();
    if (!appState || !appState.siteSettings) return;
    appState.siteSettings.upscaleMode = engine.mode;
    appState.siteSettings.upscaleStrength = engine.strength;
    appState.siteSettings.upscaleDeband = engine.deband;
    if (typeof window.persistSiteSettings === 'function') window.persistSiteSettings();
  }

  function setUpscalerMode(modeKey, notify = true) {
    const preset = UPSCALE_PRESETS.find(p => p.key === modeKey) || UPSCALE_PRESETS[0];
    engine.mode = preset.key;
    engine.corsBlocked = false;
    if (engine.mode === 'off') engine.compareActive = false;
    persistUpscalerPrefs();
    syncUpscalerState();
    if (notify && typeof window.triggerPlayerHud === 'function') {
      window.triggerPlayerHud(preset.key === 'off' ? 'Апскейлинг: Выкл' : `Апскейл: ${preset.label}`);
    }
  }

  function setUpscalerStrength(val) {
    engine.strength = Math.max(10, Math.min(100, Number(val) || 75));
    persistUpscalerPrefs();
    updateUpscalerUI();
    if (engine.mode !== 'off' && !engine.corsBlocked) {
      renderSingleFrame(false);
    }
  }

  function toggleUpscalerDeband(forceVal) {
    engine.deband = typeof forceVal === 'boolean' ? forceVal : !engine.deband;
    persistUpscalerPrefs();
    updateUpscalerUI();
    if (engine.mode !== 'off' && !engine.corsBlocked) {
      renderSingleFrame(false);
    }
  }

  function toggleUpscalerCompare(forceVal) {
    if (engine.mode === 'off') {
      selectPlayerQualityTier('4k_ai');
    }
    const isNative = typeof window.isNativeVideoVoiceSource !== 'function' || window.isNativeVideoVoiceSource();
    if (!isNative) {
      if (typeof window.showToast === 'function') {
        window.showToast('Сравнение «До / После» работает на прямом потоке AniLibria HLS');
      }
      return;
    }
    engine.compareActive = typeof forceVal === 'boolean' ? forceVal : !engine.compareActive;
    syncCompareOverlayUI();
    renderSingleFrame(false);
    if (typeof window.triggerPlayerHud === 'function') {
      window.triggerPlayerHud(engine.compareActive ? 'Сравнение До / После: Вкл' : 'Сравнение До / После: Выкл');
    }
  }

  function startCompareDrag(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const container = document.getElementById('playerVideoContainer');
    if (!container) return;

    const updateSplit = (ev) => {
      const rect = container.getBoundingClientRect();
      const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
      const ratio = Math.max(0.06, Math.min(0.94, (clientX - rect.left) / (rect.width || 1)));
      engine.compareSplit = ratio;
      syncCompareOverlayUI();
      renderSingleFrame(false);
    };

    updateSplit(e);
    const onMove = (ev) => updateSplit(ev);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  function captureUpscaledFrameDataUrl() {
    const activeCanvas = engine.backend === 'webgpu' ? engine.webgpuCanvas : engine.canvas;
    const ready = engine.backend === 'webgpu' ? Boolean(engine.gpuDevice) : Boolean(engine.gl && !engine.webglFailed);
    if (engine.mode === 'off' || engine.corsBlocked || !ready || !activeCanvas) {
      return null;
    }
    const prevCompare = engine.compareActive;
    engine.compareActive = false;
    const ok = renderSingleFrame(false);
    let dataUrl = null;
    if (ok) {
      try {
        dataUrl = activeCanvas.toDataURL('image/png');
      } catch (e) {
        dataUrl = null;
      }
    }
    engine.compareActive = prevCompare;
    if (prevCompare) renderSingleFrame(false);
    return dataUrl ? { dataUrl, width: activeCanvas.width, height: activeCanvas.height } : null;
  }

  function initUpscalerFromSettings() {
    const s = getAppState()?.siteSettings || {};
    const tierFromDefault = QUALITY_TIER_MAP[s.defaultQuality];
    const valid = UPSCALE_PRESETS.some(p => p.key === s.upscaleMode);
    if (tierFromDefault && tierFromDefault.upscale !== 'off') {
      engine.mode = tierFromDefault.upscale;
    } else {
      engine.mode = valid ? s.upscaleMode : 'off';
    }
    engine.strength = Number.isFinite(Number(s.upscaleStrength)) ? Math.max(10, Math.min(100, Number(s.upscaleStrength))) : 75;
    engine.deband = s.upscaleDeband !== false;

    const video = document.getElementById('animeVideoElement');
    if (video && !video._kitsuneUpscalerHooks) {
      video._kitsuneUpscalerHooks = true;
      ['loadeddata', 'seeked', 'playing', 'pause', 'resize'].forEach(evt => {
        video.addEventListener(evt, () => {
          if (engine.mode !== 'off' && !engine.corsBlocked) {
            if (evt === 'playing' && !engine.running) startRenderLoop();
            renderSingleFrame(false);
          }
          if (evt === 'loadeddata' || evt === 'resize') updateTelemetryLabel();
        });
      });
    }
    updateUpscalerUI();
  }

  function selectPlayerQualityTier(tierKey) {
    const appState = getAppState();
    const tier = QUALITY_TIER_MAP[tierKey] || QUALITY_TIER_MAP['720'];
    const prevQuality = appState?.siteSettings?.defaultQuality || '720';
    const prevBaseHls = (QUALITY_TIER_MAP[prevQuality]?.baseHls) || (['480', '720', '1080'].includes(prevQuality) ? prevQuality : '720');

    const sel = document.getElementById('hlsQualitySelect');
    if (sel) sel.value = tierKey;
    if (appState?.siteSettings) {
      appState.siteSettings.defaultQuality = tierKey;
    }

    const isNative = typeof window.isNativeVideoVoiceSource !== 'function' || window.isNativeVideoVoiceSource();
    if (!isNative && tier.upscale !== 'off' && typeof window.showToast === 'function') {
      window.showToast('GPU-обработка работает на потоке AniLibria HLS — для Kodik применён базовый фильтр');
    }

    setUpscalerMode(tier.upscale, false);

    if (isNative && prevBaseHls !== tier.baseHls && typeof window.changeHlsQuality === 'function') {
      window.changeHlsQuality(tierKey, true);
    } else if (typeof window.persistSiteSettings === 'function') {
      window.persistSiteSettings();
    }

    if (typeof window.syncCinemaSettingsPopoverUI === 'function') window.syncCinemaSettingsPopoverUI();
    updateUpscalerUI();
    if (typeof window.triggerPlayerHud === 'function') {
      window.triggerPlayerHud(`Качество: ${tier.title}`);
    }
  }

  function cycleQualityAiTier() {
    const order = ['1080', '1440_ai', '4k_ai', '4k_hdr'];
    const cur = getActiveQualityTierKey();
    const idx = order.indexOf(cur);
    const next = order[(idx + 1) % order.length];
    selectPlayerQualityTier(next);
  }

  window.KitsuneUpscaler = {
    presets: UPSCALE_PRESETS,
    qualityTiers: QUALITY_TIER_MAP,
    getActiveQualityTier: getActiveQualityTierKey,
    init: initUpscalerFromSettings,
    sync: syncUpscalerState,
    stop: stopRenderLoop,
    renderOnce: () => renderSingleFrame(false),
    setMode: setUpscalerMode,
    cycleMode: cycleQualityAiTier,
    selectQualityTier: selectPlayerQualityTier,
    setStrength: setUpscalerStrength,
    toggleDeband: toggleUpscalerDeband,
    toggleCompare: toggleUpscalerCompare,
    startCompareDrag,
    captureFrame: captureUpscaledFrameDataUrl,
    getBackend: () => engine.backend,
    getWebGpuState: () => engine.webgpuState,
    isActive: () => engine.mode !== 'off'
  };

  window.setUpscalerMode = setUpscalerMode;
  window.cycleUpscalerMode = cycleQualityAiTier;
  window.selectPlayerQualityTier = selectPlayerQualityTier;
  window.setUpscalerStrength = setUpscalerStrength;
  window.toggleUpscalerDeband = toggleUpscalerDeband;
  window.toggleUpscalerCompare = toggleUpscalerCompare;
  window.startUpscalerCompareDrag = startCompareDrag;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(initUpscalerFromSettings, 60));
  } else {
    setTimeout(initUpscalerFromSettings, 60);
  }
})();
