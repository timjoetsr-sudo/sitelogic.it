// La luce della candela sulla foto: il rilievo del gres viene dalla foto stessa, la fiamma lo sfiora da vicino.
const VERTICI = 'attribute vec2 p; varying vec2 u; void main(){ u = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }';
const PUNTI = `precision highp float; varying vec2 u; uniform sampler2D foto; uniform vec2 candela; uniform float forza, tempo;
float peso(vec2 q){ return dot(texture2D(foto, q).rgb, vec3(.3, .59, .11)); }
vec2 pendenza(vec2 q, float s){ vec2 e = vec2(s / 1800., 0.), f = vec2(0., s / 1200.); return vec2(peso(q + e) - peso(q - e), peso(q + f) - peso(q - f)); }
void main(){
  vec3 c = texture2D(foto, u).rgb; c *= c;
  vec2 g = pendenza(u, 1.6) * 2.2 + pendenza(u, 7.) * 1.4;
  g *= mix(1., .16, smoothstep(.12, .42, peso(u)));  // il cibo e' gia' tondo di suo, basta il gres
  vec3 n = normalize(vec3(-g * 2.6, 1.));
  vec3 l = vec3((candela - u) * vec2(1.5, 1.), .15);
  float d = dot(l, l); l = normalize(l);
  float a = forza * .26 / (d * 2.1 + .055), luce = max(dot(n, l), 0.);
  float lucido = pow(max(dot(n, normalize(l + vec3(0., .25, 1.))), 0.), 26.);
  vec3 caldo = mix(vec3(1., .60, .30), vec3(1., .90, .76), clamp(a * .32, 0., 1.));
  vec3 o = c * (.05 + a * (.22 + .95 * luce) * caldo) + caldo * lucido * a * .02 * smoothstep(.0, .03, peso(u));
  vec2 v = (u - vec2(.27, .1)) * vec2(1.5, 1.); o += c * 1.1 * smoothstep(.17, .06, length(v)) * (.86 + .14 * sin(tempo * 2.7 + sin(tempo * 1.3) * 2.));
  o = o / (1. + o * .35);
  float grana = fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) / 255.;
  gl_FragColor = vec4(sqrt(o) + grana, 1.);
}`;

export function creaLuce(scena, img) {
  const tela = document.createElement('canvas');
  tela.setAttribute('aria-hidden', 'true');
  const gl = tela.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const programma = gl.createProgram();
  for (const [tipo, testo] of [[gl.VERTEX_SHADER, VERTICI], [gl.FRAGMENT_SHADER, PUNTI]]) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, testo); gl.compileShader(s); gl.attachShader(programma, s);
  }
  gl.linkProgram(programma);
  if (!gl.getProgramParameter(programma, gl.LINK_STATUS)) return null;
  gl.useProgram(programma);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(programma, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(programma, 'p'), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
  const u = Object.fromEntries(['candela', 'forza', 'tempo'].map((n) => [n, gl.getUniformLocation(programma, n)]));
  const misura = () => {
    const l = Math.min(1800, Math.round(scena.clientWidth * Math.min(devicePixelRatio, 1.5)));
    if (tela.width !== l) { tela.width = l; tela.height = Math.round(l / 1.5); gl.viewport(0, 0, tela.width, tela.height); }
  };
  misura();
  scena.append(tela);
  let persa = false;
  tela.addEventListener('webglcontextlost', () => { persa = true; document.documentElement.classList.remove('viva'); tela.remove(); });
  return {
    misura,
    disegna(x, y, forza, tempo) {
      if (persa) return;
      gl.uniform2f(u.candela, x, y); gl.uniform1f(u.forza, forza); gl.uniform1f(u.tempo, tempo);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
