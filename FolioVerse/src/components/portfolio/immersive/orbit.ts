const vertex = `
attribute vec3 samplePoint;
uniform float time;
uniform float ratio;
uniform float density;
uniform vec2 pointer;
varying vec3 tone;

mat2 rotate(float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, -s, s, c);
}

void main() {
  float u = samplePoint.x;
  float v = samplePoint.y;
  float orbit = samplePoint.z;
  float phase = orbit * 2.16;
  float drift = time * 0.125;
  float wave = 0.16 * sin(3.0 * u + phase + drift);
  float width = 0.105 + 0.044 * sin(4.0 * u - phase);
  vec3 p = vec3(cos(u) * (0.76 + wave + width * cos(v)),
                sin(u) * (0.76 + wave + width * cos(v)),
                0.22 * sin(2.0 * u + phase + drift) + width * sin(v));
  p.yz = rotate(0.56 + phase * 0.28 + pointer.y * 0.24) * p.yz;
  p.xz = rotate(phase * 0.39 + drift + pointer.x * 0.33) * p.xz;
  p.xy = rotate(-0.40 + phase) * p.xy;
  float perspective = 1.0 / (1.16 - p.z * 0.22);
  float flicker = 0.5 + 0.5 * sin(19.0 * u + 9.0 * v - time * 0.77);
  float edge = smoothstep(-0.72, 0.65, p.z);
  float nearPointer = 1.0 - min(0.78, length(p.xy - pointer * 0.6));
  gl_Position = vec4(p.x * perspective * min(1.0, 1.0 / ratio),
                    p.y * perspective * min(1.0, ratio), 0.0, 1.0);
  gl_PointSize = (1.2 + 1.9 * edge + 0.85 * flicker) * density;
  tone = vec3(orbit / 2.0, edge, 0.16 + 0.23 * edge + 0.18 * flicker + 0.14 * nearPointer);
}
`;

const fragment = `
precision mediump float;
uniform vec3 light;
uniform vec3 glow;
varying vec3 tone;
void main() {
  float radius = length(gl_PointCoord - vec2(0.5)) * 2.0;
  float halo = 1.0 - smoothstep(0.06, 0.98, radius);
  vec3 color = mix(glow, light, clamp(tone.x * 0.52 + tone.y * 0.57, 0.0, 1.0));
  gl_FragColor = vec4(color, tone.z * halo);
}
`;

function shader(gl: WebGLRenderingContext, source: string, type: number) {
  const result = gl.createShader(type);
  if (!result) return null;
  gl.shaderSource(result, source);
  gl.compileShader(result);
  if (gl.getShaderParameter(result, gl.COMPILE_STATUS)) return result;
  gl.deleteShader(result);
  return null;
}

const colors: Record<string, [number[], number[]]> = {
  ion: [[0.43, 0.91, 1], [0.36, 0.21, 0.96]],
  ultraviolet: [[0.77, 0.68, 1], [0.59, 0.29, 0.99]],
  tide: [[0.57, 1, 0.87], [0.19, 0.42, 1]],
};

export function mountOrbit(canvas: HTMLCanvasElement, visual: HTMLElement, palette: string, subtle: boolean) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  if (!gl) return;
  const vs = shader(gl, vertex, gl.VERTEX_SHADER);
  const fs = shader(gl, fragment, gl.FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);

  const loops = subtle ? 204 : 315;
  const crossSection = subtle ? 10 : 15;
  const count = loops * crossSection * 3;
  const vertices = new Float32Array(count * 3);
  let i = 0;
  for (let band = 0; band < 3; band++) {
    for (let segment = 0; segment < loops; segment++) {
      for (let point = 0; point < crossSection; point++) {
        vertices[i++] = (segment + point / crossSection) * 2 * Math.PI / loops;
        vertices[i++] = (point + (segment % 3) / 3) * 2 * Math.PI / crossSection;
        vertices[i++] = band;
      }
    }
  }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'samplePoint');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 0, 0);
  const uniforms = ['time', 'ratio', 'density', 'pointer', 'light', 'glow'].map((name) => gl.getUniformLocation(program, name));
  const [clock, ratio, density, pointer, light, glow] = uniforms;
  const [bright, dark] = colors[palette] ?? colors.ion;
  gl.uniform3fv(light, bright);
  gl.uniform3fv(glow, dark);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;
  let frame = 0;
  let last = 0;
  let visible = true;
  let stopped = false;
  const started = performance.now();

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(subtle ? 1.2 : 1.6, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.min(1400, Math.round(rect.width * scale)));
    canvas.height = Math.max(1, Math.min(1400, Math.round(rect.height * scale)));
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.uniform1f(ratio, canvas.width / canvas.height);
    gl!.uniform1f(density, scale);
  }

  function draw(now: number) {
    frame = 0;
    if (stopped || !visible || document.hidden) return;
    frame = requestAnimationFrame(draw);
    if (now - last < (subtle ? 46 : 28)) return;
    last = now;
    x += (targetX - x) * .09;
    y += (targetY - y) * .09;
    gl!.uniform1f(clock, (now - started) / (subtle ? 1800 : 1000));
    gl!.uniform2f(pointer, x, y);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.drawArrays(gl!.POINTS, 0, count);
    visual.toggleAttribute('data-im-rendered', true);
  }

  function resume() {
    if (!frame && !stopped && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function move(event: PointerEvent) {
    const rect = visual.getBoundingClientRect();
    if (rect.width && rect.height) {
      targetX = (event.clientX - rect.left) / rect.width * 2 - 1;
      targetY = 1 - (event.clientY - rect.top) / rect.height * 2;
    }
  }
  function reset() { targetX = 0; targetY = 0; }
  function lost(event: Event) {
    event.preventDefault();
    stopped = true;
    visual.removeAttribute('data-im-rendered');
    visual.dataset.webgl = 'fallback';
  }
  const view = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; resume(); });
  const size = new ResizeObserver(resize);
  view.observe(visual);
  size.observe(visual);
  resize();
  resume();
  if (!subtle) visual.addEventListener('pointermove', move);
  visual.addEventListener('pointerleave', reset);
  document.addEventListener('visibilitychange', resume);
  canvas.addEventListener('webglcontextlost', lost);
  visual.dataset.webgl = 'active';

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    view.disconnect();
    size.disconnect();
    visual.removeEventListener('pointermove', move);
    visual.removeEventListener('pointerleave', reset);
    document.removeEventListener('visibilitychange', resume);
    canvas.removeEventListener('webglcontextlost', lost);
    visual.removeAttribute('data-im-rendered');
    visual.dataset.webgl = 'fallback';
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
  };
}
