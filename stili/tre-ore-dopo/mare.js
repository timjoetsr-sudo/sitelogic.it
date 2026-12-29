// Il mare si muove: un piccolo WebGL ridisegna la stessa foto e sposta solo acqua e schiuma.
// La sabbia e gli ombrelloni restano fermi. Se qualcosa manca, sotto c'è la foto.
// La battigia letta dalla foto, da cima a fondo (0 = sinistra, 1 = destra): se cambia la foto, va riletta.
const RIVA = [.507, .502, .5, .505, .512, .517, .523, .527, .505, .507, .513, .517, .513, .508, .502, .498, .498];
const VERTICI = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
const COLORI = `precision highp float;
uniform sampler2D foto, piana; uniform vec2 misura, origine, assex, assey; uniform float t, calma, riva[17]; uniform vec3 cerchi[4];
float caso(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float nube(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(caso(i), caso(i + vec2(1, 0)), f.x), mix(caso(i + vec2(0, 1)), caso(i + 1.), f.x), f.y); }
float bordo(float y){ float k = clamp(y, 0., .9999) * 16., r = 0.; for (int i = 0; i < 16; i++) { float d = k - float(i); if (d >= 0. && d < 1.) r = mix(riva[i], riva[i + 1], d); } return r; }
float luccichio(vec2 q){ vec2 p = mod(q, 6.28318) - 250., i = p; float c = 1.;
  for (int n = 0; n < 4; n++) { float k = t * .3 * (1. - 3.5 / float(n + 1)); i = p + vec2(cos(k - i.x) + sin(k + i.y), sin(k - i.y) + cos(k + i.x)); c += 1. / length(vec2(p.x / (sin(i.x + k) / .005), p.y / (cos(i.y + k) / .005))); }
  return clamp(pow(abs(1.17 - pow(c / 4., 1.4)), 8.), 0., 1.); }
void main(){
  vec2 s = vec2(gl_FragCoord.x, misura.y - gl_FragCoord.y) / misura, u = origine + assex * s.x + assey * s.y; if (u.x > 1.) u.x = .78 + abs(mod(u.x - 1., .44) - .22); vec2 m = vec2(u.x * 1.7778, u.y);
  float r = bordo(u.y), acqua = smoothstep(r - .004, r + .05, u.x), largo = smoothstep(r + .17, r + .25, u.x);
  float schiuma = smoothstep(r - .035, r + .012, u.x) * (1. - largo);
  vec2 onda = vec2(nube(m * 21. + vec2(t * .5, t * .22)) - .5, nube(m * 21. + vec2(9. - t * .31, t * .42)) - .5) * .0062;
  onda += vec2(nube(m * 60. - t * .9) - .5, nube(m * 60. + 7. + t * .8) - .5) * .0021;
  float respiro = sin(t * .62 + u.y * 6. + nube(vec2(u.y * 7., t * .12)) * 3.);
  vec2 d = onda * acqua * mix(.75, 1., largo) + vec2(respiro * .0085, sin(t * .4 + u.x * 30.) * .0016) * schiuma;
  float cresta = 0.;
  for (int i = 0; i < 4; i++) { vec2 v = m - vec2(cerchi[i].x * 1.7778, cerchi[i].y); float e = cerchi[i].z, l = length(v), k = l - e * .085, a = exp(-k * k * 5200.) * exp(-e * 1.5) * step(0., e); cresta += a * sin(k * 260.); d += normalize(v + .0001) * a * sin(k * 260.) * .006 * acqua; }
  vec3 c = texture2D(foto, u + d).rgb;
  // dove si legge, l'acqua si fa profonda e liscia: la rete di luce della foto si scioglie
  float liscia = calma * smoothstep(r + .075, r + .13, u.x);
  vec3 fonda = texture2D(piana, vec2(min(u.x, .985), u.y) + d * 3.).rgb;
  fonda *= min(1., .32 / dot(fonda, vec3(.3, .59, .11))); // mai così chiara da mangiarsi le scritte
  c = mix(c, fonda, liscia * .97);
  float verde = smoothstep(.06, .24, c.g - c.r) * largo;
  c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1. + .08 * acqua * largo);
  c += vec3(.4, .95, .88) * luccichio(m * 30.) * (.2 - .05 * calma) * verde;
  c += (onda.x + onda.y) * vec3(8., 13., 12.) * verde * .8 + cresta * acqua * vec3(.16, .2, .19);
  gl_FragColor = vec4(c, 1.);
}`;

function programma(gl) {
  const pr = gl.createProgram();
  for (const [tipo, testo] of [[gl.VERTEX_SHADER, VERTICI], [gl.FRAGMENT_SHADER, COLORI]]) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, testo); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
    gl.attachShader(pr, s);
  }
  gl.linkProgram(pr);
  return gl.getProgramParameter(pr, gl.LINK_STATUS) ? pr : null;
}

async function foto(img) {
  if (!img.complete || !img.naturalWidth) await new Promise((si, no) => { img.addEventListener('load', si, { once: true }); img.addEventListener('error', no, { once: true }); });
  await img.decode();
  return img;
}

/** Accende le onde in un contenitore che ha dentro la foto (.mare) e la tela (.onde). */
export async function accendi(dove) {
  const tela = dove.querySelector('.onde'), img = await foto(dove.querySelector('.mare'));
  const gl = tela.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  const pr = gl && programma(gl);
  if (!pr) return;
  const v = (n) => gl.getUniformLocation(pr, n), cerchi = new Float32Array(12).fill(-1);
  let turno = 0, inizio = 0, vista = false, ultimo = 0, passato = 0;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  // due versioni della foto: quella vera e una minuscola, che ingrandita dà l'acqua liscia
  const mini = Object.assign(document.createElement('canvas'), { width: 48, height: 27 }), k2 = mini.getContext('2d');
  k2.imageSmoothingQuality = 'high'; k2.drawImage(img, 0, 0, 48, 27);
  [img, mini].forEach((fonte, i) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, fonte);
    for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
  });
  gl.uniform1i(v('piana'), 1);
  gl.uniform1fv(v('riva'), RIVA);
  gl.uniform1f(v('calma'), dove.dataset.mare === 'riva' ? 1 : 0);
  let pianta = null;

  const misura = () => {
    const c = tela.getBoundingClientRect(), f = img.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5);
    if (!c.width || !f.width) return;
    tela.width = Math.round(c.width * d); tela.height = Math.round(c.height * d);
    const giu = c.top - f.top, dx = c.left - f.left;
    // foto distesa oppure girata col mare in alto
    pianta = f.width >= f.height
      ? { o: [dx / f.width, giu / f.height], x: [c.width / f.width, 0], y: [0, c.height / f.height] }
      : { o: [1 - giu / f.height, dx / f.width], x: [0, c.width / f.width], y: [-c.height / f.height, 0] };
    gl.viewport(0, 0, tela.width, tela.height);
    gl.uniform2f(v('misura'), tela.width, tela.height);
    gl.uniform2fv(v('origine'), pianta.o); gl.uniform2fv(v('assex'), pianta.x); gl.uniform2fv(v('assey'), pianta.y);
  };
  const disegna = (ora) => {
    if (!vista || document.hidden) { inizio = 0; return; }
    requestAnimationFrame(disegna);
    if (ora - ultimo < 24) return; // a mano d'acqua bastano una quarantina di quadri
    const passo = inizio ? Math.min(.1, (ora - ultimo) / 1000) : .016;
    inizio = 1; ultimo = ora; passato += passo;
    for (let i = 2; i < 12; i += 3) if (cerchi[i] >= 0) cerchi[i] = cerchi[i] > 4 ? -1 : cerchi[i] + passo;
    gl.uniform1f(v('t'), passato); gl.uniform3fv(v('cerchi'), cerchi);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    tela.classList.add('vive');
  };
  const parti = () => { if (vista && !document.hidden && !inizio) requestAnimationFrame(disegna); };
  misura();
  new ResizeObserver(misura).observe(dove);
  new IntersectionObserver(([e]) => { vista = e.isIntersecting; parti(); }).observe(tela);
  document.addEventListener('visibilitychange', parti);
  tela.addEventListener('webglcontextlost', () => { vista = false; tela.classList.remove('vive'); });

  // un tocco sull'acqua fa i cerchi
  let prima = 0;
  const tocca = (e) => {
    if (e.type === 'pointermove' && (e.pointerType !== 'mouse' || e.timeStamp - prima < 380)) return;
    prima = e.timeStamp;
    const c = tela.getBoundingClientRect(), x = (e.clientX - c.left) / c.width, y = (e.clientY - c.top) / c.height, { o, x: a, y: b } = pianta;
    cerchi.set([o[0] + a[0] * x + b[0] * y, o[1] + a[1] * x + b[1] * y, 0], turno * 3);
    turno = (turno + 1) % 4;
  };
  dove.addEventListener('pointerdown', tocca); dove.addEventListener('pointermove', tocca);
}
