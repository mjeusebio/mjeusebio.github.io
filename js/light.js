// The light behind the page: soft bands of ice and red, bent by a few slow glass prisms.
// Drawn small and stretched, because everything in it is soft anyway.
const canvas = document.querySelector("#light");
const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });

const FRAG = `precision highp float;
uniform vec2 size, mouse; uniform float time, theme, amount, scroll;
const vec3 INK = vec3(.035, .016, .004), ICE = vec3(.714, .878, .965), RED = vec3(.894, .047, .137), DEEP = vec3(.07, .30, .52);

float blob(vec2 p, vec2 c, vec2 r) { p = (p - c) / r; return exp(-dot(p, p)); }

vec3 light(vec2 p, float a) {
  vec2 q = p; q.x += .30 * sin(p.y * 1.7 + time * .22) + .10 * sin(p.y * 3.1 - time * .31); q.y += .16 * sin(p.x * 1.3 + time * .17);
  float side = a > 1. ? a * .42 : .1;
  float sweep = exp(-pow((q.x - side - q.y * .55) / .34, 2.)) * smoothstep(-1.5, .7, q.y);
  float halo = blob(q, vec2(side + .25, .35), vec2(1.15, .95));
  float heat = blob(q, vec2(side - .10 + .2 * sin(time * .13), -.95), vec2(1.05, .46));
  float ember = blob(q, vec2(side + .75, -.35 + .15 * sin(time * .19)), vec2(.42, .55));
  vec3 dark = INK + DEEP * halo * .75 + mix(DEEP * 1.5, ICE, sweep) * sweep * .62 + RED * (heat * .48 + ember * .5);
  vec3 pale = ICE + (vec3(1.) - ICE) * sweep * .9 - (vec3(1.) - vec3(.42, .72, .93)) * halo * .42 + (RED - ICE) * heat * .22;
  return mix(dark, pale, theme);
}

float edge(vec2 v, vec2 a, vec2 b) { vec2 d = b - a; return length(v - a - d * clamp(dot(v - a, d) / dot(d, d), 0., 1.)); }
float cross2(vec2 a, vec2 b) { return a.x * b.y - a.y * b.x; }

// one glass pyramid seen from above: three facets, each bending the light its own way
void prism(inout vec3 col, vec2 p, float a, vec2 c, float r, float turn, float lean) {
  vec2 v = p - c; float s = sin(turn), k = cos(turn); v = mat2(k, -s, s, k) * v;
  vec2 A = vec2(0., r), B = vec2(-.866, -.5) * r, C = vec2(.866, -.5) * r, T = vec2(sin(lean), cos(lean * 1.3)) * r * .24;
  float e0 = cross2(B - A, v - A) / length(B - A), e1 = cross2(C - B, v - B) / length(C - B), e2 = cross2(A - C, v - C) / length(A - C);
  float inside = min(e0, min(e1, e2)), px = 2. / size.y, mask = smoothstep(-px, px, inside); if (mask <= 0.) return;
  float ta = cross2(A - T, v - T), tb = cross2(B - T, v - T), tc = cross2(C - T, v - T); vec2 n; float tone;
  if (ta >= 0. && tb < 0.) { n = vec2(-.8, .5); tone = .10; } else if (tb >= 0. && tc < 0.) { n = vec2(.1, -1.); tone = -.05; } else { n = vec2(.9, .4); tone = .04; }
  n = mat2(k, s, -s, k) * n;
  vec3 g; g.r = light(p + n * .34, a).r; g.g = light(p + n * .43, a).g; g.b = light(p + n * .54, a).b; // colours split like in real glass
  g = g * 1.18 + tone * mix(ICE, vec3(1.), theme) * (.35 + .65 * amount);
  float ridge = min(edge(v, T, A), min(edge(v, T, B), edge(v, T, C)));
  float rim = exp(-inside * 42.) * .55 + exp(-ridge * 130.) * .28;
  g += rim * mix(mix(ICE, RED, smoothstep(.2, -.9, p.y)), vec3(1.), theme) * (.4 + .6 * amount);
  col = mix(col, g, mask * .92);
}

void main() {
  float a = size.x / size.y; vec2 p = (gl_FragCoord.xy / size * 2. - 1.) * vec2(a, 1.); p += mouse * .05;
  vec3 col = light(p, a); float wide = step(1., a);
  prism(col, p, a, vec2(mix(.40, a * .80, wide), mix(.16, .52, wide) + scroll * .5) + mouse * .10, .62, time * .07 + scroll * .9, time * .21);
  prism(col, p, a, vec2(mix(-.40, a * .12, wide), mix(-.08, -.62, wide) + scroll * .9) + mouse * .17, .40, -time * .09 - scroll * 1.3 + 1., time * .26 + 2.);
  prism(col, p, a, vec2(mix(.40, -a * .72, wide), mix(1.15, .95, wide) + scroll * 1.2) + mouse * .06, .34, time * .11 + scroll, time * .18 + 4.);
  vec3 base = mix(INK, ICE, theme); float left = mix(mix(.6, 1., theme), smoothstep(-a * 1.05, a * .15, p.x) * .8 + .2, wide * (1. - theme));
  col = mix(base, col, amount * left);
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .022; // a little grain stops banding
  gl_FragColor = vec4(col, 1.);
}`;

let U = null, on = null;
function setup() {
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, make(gl.VERTEX_SHADER, "attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }")); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 2, gl.FLOAT, false, 0, 0);
  U = Object.fromEntries(["size", "mouse", "time", "theme", "amount", "scroll"].map(n => [n, gl.getUniformLocation(prog, n)]));
}
function fit() { const w = innerWidth, h = innerHeight, s = Math.min(.75, 1100 / Math.max(w, h)); canvas.width = Math.round(w * s); canvas.height = Math.round(h * s); if (gl) gl.viewport(0, 0, canvas.width, canvas.height); on = null; }

if (gl) {
  try { setup(); fit(); addEventListener("resize", fit, { passive: true }); } catch (err) { console.error(err); U = null; }
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); U = null; });
  canvas.addEventListener("webglcontextrestored", () => { setup(); fit(); });
}
if (!U) canvas.hidden = true; // the plain background colour shows instead

const S = { t: 20, theme: 0, amount: 1, x: 0, y: 0, scroll: 0 };
/** Draw one frame. `k` is how many 60ths of a second passed. */
export function drawLight({ k, still, amount, mx, my, scroll }) {
  if (!U) return;
  const ease = f => still ? 1 : 1 - (1 - f) ** k;
  if (!still) S.t += k / 60;
  S.amount += (amount - S.amount) * ease(.06);
  S.x += (mx - S.x) * ease(.05); S.y += (my - S.y) * ease(.05); S.scroll += ((still ? 0 : scroll) - S.scroll) * ease(.08);
  const red = parseFloat(getComputedStyle(document.documentElement).backgroundColor.match(/[\d.]+/)[0]); // follow the page colour itself, so text and light never drift apart
  S.theme = Math.min(1, Math.max(0, (red - 9) / 173));
  const key = [S.t, S.theme, S.amount, S.x, S.y, S.scroll].map(n => n.toFixed(3)).join(); if (key === on) return; on = key;
  gl.uniform2f(U.size, canvas.width, canvas.height); gl.uniform2f(U.mouse, S.x, -S.y); gl.uniform1f(U.time, S.t); gl.uniform1f(U.theme, S.theme); gl.uniform1f(U.amount, S.amount); gl.uniform1f(U.scroll, S.scroll);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
