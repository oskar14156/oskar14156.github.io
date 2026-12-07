/* MONTEVIER ink intro: ported from cloudflare-web/src/scripts/fluid.ts (transpiled with esbuild).
   The document scrolls; the scene does not. WebGL1 with a 2D canvas fallback; reduce motion disables it. */
const stage = document.querySelector("#fluid-stage");
const track = document.querySelector("#experience");
const canvas = document.querySelector("#fluid-canvas");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
if (stage && track && canvas && !prefersReducedMotion.matches) {
  initializeFluid(stage, track, canvas);
}
function initializeFluid(stage2, track2, canvas2) {
  var _a, _b;
  let progress = 0;
  let target = 0;
  let raf = 0;
  let disposed = false;
  let pointerX = 0.5;
  let pointerY = 0.5;
  let pointerInfluence = 0;
  let pointerTarget = 0;
  let pointerTimeout;
  let draw = () => {
  };
  let resize = () => {
  };
  let activeCanvas = canvas2;
  let renderer = createWebGLRenderer(canvas2);
  if (!renderer) {
    const replacement = canvas2.cloneNode(false);
    canvas2.replaceWith(replacement);
    activeCanvas = replacement;
    renderer = createCanvas2DRenderer(replacement);
  }
  if (renderer) {
    draw = renderer.draw;
    resize = renderer.resize;
  } else {
    activeCanvas.style.display = "none";
  }
  const cue = stage2.querySelector(".fluid-scroll-cue");
  // montevier.com: when the page below is dark (dark theme), the ink stays and hands over
  // black-to-black; on the light theme it fades back to paper, as in the original.
  let nextIsDark = false;
  const readTheme = () => {
    const m = getComputedStyle(document.body).backgroundColor.match(/\d+(\.\d+)?/g);
    nextIsDark = !!m && (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) < 110;
  };
  readTheme();
  new MutationObserver(() => { readTheme(); if (!raf) raf = requestAnimationFrame(frame); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", readTheme);
  const apply = (value) => {
    draw(value, pointerX, pointerY, pointerInfluence);
    if (cue) cue.style.opacity = String(Math.max(0, 1 - value * 12));
    // Dark theme: once the ink covers the screen, the paper behind it becomes the page colour,
    // so the fade below hands over ink-black to page-black without a visible edge.
    stage2.style.backgroundColor = nextIsDark && value > 0.6 ? "var(--bg)" : "";
    const fade = Math.min(1, Math.max(0, (value - 0.79) / 0.17));
    activeCanvas.style.opacity = String(1 - fade * fade * (3 - 2 * fade));
  };
  const frame = () => {
    raf = 0;
    if (disposed) return;
    const delta = target - progress;
    progress = Math.abs(delta) < 22e-5 ? target : progress + delta * 0.21;
    pointerInfluence = Math.abs(pointerInfluence - pointerTarget) < 7e-3 ? pointerTarget : pointerInfluence + (pointerTarget - pointerInfluence) * 0.14;
    apply(progress);
    if (progress !== target || pointerInfluence !== pointerTarget) {
      raf = requestAnimationFrame(frame);
    }
  };
  const updateTarget = () => {
    const distance = Math.max(1, track2.offsetHeight - window.innerHeight);
    const offset = track2.getBoundingClientRect().top;
    target = Math.max(0, Math.min(1, -offset / distance));
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const onResize = () => {
    resize();
    updateTarget();
  };
  const onPointerMove = (event) => {
    if (event.pointerType === "touch") return;
    const rect = stage2.getBoundingClientRect();
    pointerX = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    pointerY = Math.max(0, Math.min(1, 1 - (event.clientY - rect.top) / rect.height));
    pointerTarget = 0.7;
    if (pointerTimeout) clearTimeout(pointerTimeout);
    pointerTimeout = setTimeout(() => {
      pointerTarget = 0;
      if (!raf) raf = requestAnimationFrame(frame);
    }, 180);
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const onPointerLeave = () => {
    if (pointerTimeout) clearTimeout(pointerTimeout);
    pointerTarget = 0;
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const onContextLost = (event) => {
    var _a2, _b2;
    event.preventDefault();
    const fallback = activeCanvas.cloneNode(false);
    activeCanvas.replaceWith(fallback);
    activeCanvas = fallback;
    renderer = createCanvas2DRenderer(fallback);
    draw = (_a2 = renderer == null ? void 0 : renderer.draw) != null ? _a2 : () => {
    };
    resize = (_b2 = renderer == null ? void 0 : renderer.resize) != null ? _b2 : () => {
    };
    onResize();
  };
  if (renderer && activeCanvas === canvas2) {
    activeCanvas.addEventListener("webglcontextlost", onContextLost, { once: true });
  }
  const onReduceMotion = (event) => {
    if (event.matches) {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", updateTarget);
      window.removeEventListener("resize", onResize);
      stage2.removeEventListener("pointermove", onPointerMove);
      stage2.removeEventListener("pointerleave", onPointerLeave);
      if (pointerTimeout) clearTimeout(pointerTimeout);
      renderer == null ? void 0 : renderer.dispose();
      activeCanvas.style.display = "none";
      stage2.style.background = "#f6f5f0";
    }
  };
  window.addEventListener("scroll", updateTarget, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  prefersReducedMotion.addEventListener("change", onReduceMotion);
  window.addEventListener("pagehide", (event) => {
    if (disposed) return;
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    if (pointerTimeout) clearTimeout(pointerTimeout);
    if (event.persisted) return;
    disposed = true;
    renderer == null ? void 0 : renderer.dispose();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted && !disposed) onResize();
  });
  resize();
  updateTarget();
  apply(target);
  progress = target;
}
function createWebGLRenderer(canvas2) {
  const gl = canvas2.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: "low-power"
  });
  if (!gl) return null;
  const vertexSource = `
    attribute vec2 a_position;
    void main() {
      gl_Position = vec4(a_position, 0.0, 1.0);
    }
  `;
  const fragmentSource = `
    precision highp float;
    uniform vec2 u_resolution;
    uniform float u_progress;
    uniform vec2 u_pointer;
    uniform float u_pointerInfluence;

    // Smooth, stable procedural material \u2014 no texture fetches.
    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0;
      v += 0.54 * noise(p);
      p = mat2(0.82, -0.57, 0.57, 0.82) * p * 2.01;
      v += 0.29 * noise(p);
      p = mat2(0.82, -0.57, 0.57, 0.82) * p * 2.17;
      v += 0.17 * noise(p);
      return v;
    }

    // Curl-like eddies: smoothly rotate the material within an
    // attenuating radial field, with no abrupt radial seams.
    vec2 eddy(vec2 p, vec2 center, float strength, float radius) {
      vec2 v = p - center;
      float angle = strength * exp(-dot(v, v) / (radius * radius));
      float s = sin(angle);
      float c = cos(angle);
      return center + mat2(c, -s, s, c) * v;
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / u_resolution.xy;
      float aspect = u_resolution.x / u_resolution.y;
      vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

      float t = clamp(u_progress, 0.0, 1.0);
      float journey = t;
      float motion = sin(3.14159265 * journey);
      float drift = t * 5.4;

      // The flow has two changing vortex cores, so the silhouette
      // folds back on itself, instead of looking like a sine-wave wipe.
      vec2 q = p;
      // Localized, very subtle mouse-driven displacement. The brand
      // stays still; only the material responds. No idle render loop.
      vec2 pointer = vec2((u_pointer.x - 0.5) * aspect, u_pointer.y - 0.5);
      vec2 fromPointer = q - pointer;
      float pointerFalloff = exp(-dot(fromPointer, fromPointer) / 0.095);
      q += vec2(-fromPointer.y, fromPointer.x) *
           (0.26 * u_pointerInfluence * pointerFalloff);
      q = eddy(q, vec2(-0.32 * aspect, -0.17 + t * 0.29),
               (2.35 + 0.35 * sin(drift)) * motion, 0.48);
      q = eddy(q, vec2(0.27 * aspect, 0.20 - t * 0.19),
               (-2.05 + 0.25 * cos(drift * 1.3)) * motion, 0.41);

      // Domain-warped fBm supplies the viscous folding and fine tendrils.
      float n1 = fbm(q * 2.55 + vec2(drift * 0.42, -drift * 0.25));
      float n2 = fbm(q * 3.65 + vec2(-drift * 0.28, drift * 0.32) + 12.4);
      vec2 flow = vec2(n1 - 0.5, n2 - 0.5);
      vec2 warped = q + flow * (0.29 * motion + 0.035);

      float broad = sin(warped.x * 3.1 + 2.7 * n1 + drift * 0.75) * 0.10;
      float rolling = sin(warped.x * 7.1 - drift * 1.38 + n2 * 5.0) * 0.065;
      float strands = sin(warped.x * 17.0 + n1 * 7.1 - drift * 2.1) * 0.014;

      float surface = warped.y + broad + rolling + strands
                    + (n2 - 0.5) * (0.23 * motion + 0.05);

      // The front passes from the bottom edge through the center and
      // completely out the top. Scroll position, not time, drives it.
      float level = mix(-0.79, 0.79, journey);
      float signedInk = level - surface;

      // Small streams detach from the main body, then merge back in.
      vec2 dropA = warped - vec2(-0.29 * aspect + t * 0.22, -0.82 + t * 1.12);
      vec2 dropB = warped - vec2(0.28 * aspect - t * 0.24, -0.65 + t * 0.94);
      float beadA = (0.125 - length(dropA)) * 0.85;
      float beadB = (0.092 - length(dropB)) * 0.72;
      float detached = max(beadA, beadB);
      float dropWindow = smoothstep(0.075, 0.25, t) *
                         (1.0 - smoothstep(0.68, 0.90, t));
      signedInk = max(signedInk, detached * dropWindow - (1.0 - dropWindow) * 1.0);

      // A thin, slightly soft interface, like ink meeting porcelain.
      float edgeWidth = 0.013 + 0.003 * motion;
      float ink = smoothstep(-edgeWidth, edgeWidth, signedInk);

      vec3 porcelain = vec3(0.969, 0.964, 0.948);
      float shadow = (n1 * 0.61 + n2 * 0.39 - 0.5) * 0.035;
      vec3 blackInk = vec3(0.044, 0.045, 0.044) + shadow;

      float streaks = sin((warped.x + n1 * 0.13) * 29.0 +
                           warped.y * 11.0 - drift * 1.7);
      blackInk += vec3(streaks * 0.010 * motion);

      // Specular meniscus and a soft darker lip follow the interface.
      float rimFactor = signedInk * 26.0;
      float meniscus = exp(-(rimFactor * rimFactor)) *
                       (0.058 + 0.044 * n1);
      float innerLip = smoothstep(0.004, 0.038, signedInk) *
                       (1.0 - smoothstep(0.04, 0.13, signedInk));

      vec3 color = mix(porcelain, blackInk, ink);
      color += vec3(meniscus * (0.55 + 0.45 * ink));
      color -= vec3(innerLip * 0.021);
      color += (hash(gl_FragCoord.xy * 0.41) - 0.5) * 0.005;

      gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
    }
  `;
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn("MONTEVIER renderer: shader compilation error", gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  };
  const vertex = compile(gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
  if (!vertex || !fragment) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("MONTEVIER renderer: shader linking error", gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  const buffer = gl.createBuffer();
  if (!buffer) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -1,
    -1,
    1,
    -1,
    -1,
    1,
    -1,
    1,
    1,
    -1,
    1,
    1
  ]), gl.STATIC_DRAW);
  gl.useProgram(program);
  const position = gl.getAttribLocation(program, "a_position");
  const resolution = gl.getUniformLocation(program, "u_resolution");
  const scroll = gl.getUniformLocation(program, "u_progress");
  const pointerUniform = gl.getUniformLocation(program, "u_pointer");
  const influenceUniform = gl.getUniformLocation(program, "u_pointerInfluence");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const resize = () => {
    const width = Math.max(1, canvas2.clientWidth);
    const height = Math.max(1, canvas2.clientHeight);
    const density = Math.min(window.devicePixelRatio || 1, 1.4, Math.sqrt(13e5 / (width * height)));
    canvas2.width = Math.round(width * density);
    canvas2.height = Math.round(height * density);
    gl.viewport(0, 0, canvas2.width, canvas2.height);
    gl.useProgram(program);
    gl.uniform2f(resolution, canvas2.width, canvas2.height);
  };
  const draw = (value, pointerX, pointerY, influence) => {
    if (gl.isContextLost()) return;
    gl.useProgram(program);
    gl.uniform1f(scroll, value);
    gl.uniform2f(pointerUniform, pointerX, pointerY);
    gl.uniform1f(influenceUniform, influence);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };
  const dispose = () => {
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
  };
  return { resize, draw, dispose };
}
function createCanvas2DRenderer(canvas2) {
  const ctx = canvas2.getContext("2d", { alpha: false });
  if (!ctx) return null;
  let width = 0;
  let height = 0;
  const resize = () => {
    width = Math.max(1, canvas2.clientWidth);
    height = Math.max(1, canvas2.clientHeight);
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas2.width = Math.round(width * scale);
    canvas2.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  };
  const draw = (progress) => {
    const eased = progress;
    ctx.fillStyle = "#f6f5f0";
    ctx.fillRect(0, 0, width, height);
    const line = (1.22 - eased * 1.44) * height;
    const offset = (x) => {
      const u = x / width;
      const vortex = Math.exp(-Math.pow((u - 0.37 - progress * 0.15) / 0.25, 2));
      return Math.sin(u * Math.PI * 2.6 + progress * 4.1) * height * 0.11 + Math.sin(u * Math.PI * 7.3 - progress * 7.2) * height * 0.046 + Math.sin(u * Math.PI * 14.1 + progress * 5.7) * height * 0.013 + Math.sin(u * Math.PI * 4 - progress * 6.8) * vortex * height * 0.13;
    };
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(width, height);
    for (let x = width; x >= 0; x -= 4) {
      ctx.lineTo(x, line + offset(x));
    }
    ctx.closePath();
    ctx.fillStyle = "#111110";
    ctx.fill();
    ctx.beginPath();
    for (let x = 0; x <= width; x += 4) {
      const y = line + offset(x);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineWidth = Math.max(1, height * 16e-4);
    ctx.strokeStyle = "rgba(220, 218, 211, .45)";
    ctx.stroke();
  };
  return { resize, draw, dispose: () => {
  } };
}
