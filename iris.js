/* ================================================================
   IRIS · Una rueda de color para elegir paletas
   © 2026 Mario D. González Ronda, Abantos Lab. Licencia MIT.

   Sin dependencias. Se monta en <div id="iris"></div>.
   1 Color · 2 Armonías · 3 Dibujo (WebGL2) · 4 Interfaz
   ================================================================ */
(() => {
'use strict';
const raiz = document.getElementById('iris'); if (!raiz) return;
const EN = document.documentElement.lang === 'en', t = (es, en) => (EN ? en : es);

/* ---------- 1. Color ----------
   Se trabaja en OKLCH: luz, intensidad y tono tal como los percibe el ojo.
   En una rueda RGB, el amarillo deslumbra y el azul se apaga; aquí todos pesan igual. */
const rad = Math.PI / 180, vuelta = h => ((h % 360) + 360) % 360, acota = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
function oklch(L, C, h) {          // a RGB lineal
  const a = C * Math.cos(h * rad), b = C * Math.sin(h * rad), l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
}
const cabe = c => c.every(x => x > -.0005 && x < 1.0005);
function color(L, C, h) {          // si la pantalla no puede mostrarlo, baja la intensidad y respeta luz y tono
  let c = oklch(L, C, h); if (!cabe(c)) { let a = 0, b = C; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (cabe(oklch(L, m, h))) a = m; else b = m; } c = oklch(L, a, h); }
  return c.map(x => acota(x));
}
const aSRGB = x => (x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055), byte = x => Math.round(aSRGB(x) * 255);
const hex = c => '#' + c.map(x => byte(x).toString(16).padStart(2, '0')).join('').toUpperCase();
const luz = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
// Contraste WCAG con texto negro o blanco: gana el que mejor se lee
const lectura = c => { const y = luz(c), n = (y + .05) / .05, b = 1.05 / (y + .05); return n > b ? ['#000', n] : ['#FFF', b]; };
// Cómo ven los colores las personas con daltonismo (Machado, Oliveira y Fernandes, 2009)
const VISTA = {
  normal: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  protanopia: [.152286, 1.052583, -.204868, .114503, .786281, .099216, -.003882, -.048116, 1.051998],
  deuteranopia: [.367322, .860646, -.227968, .280085, .672501, .047413, -.01182, .04294, .968881],
  tritanopia: [1.255528, -.076749, -.178779, -.078411, .930809, .147602, .004733, .691367, .3039],
};
const ver = (c, m) => [0, 1, 2].map(i => acota(m[i * 3] * c[0] + m[i * 3 + 1] * c[1] + m[i * 3 + 2] * c[2]));

/* ---------- 2. Armonías ----------
   Cinco colores: cuánto se aparta cada uno del tono principal. El tercero es siempre el principal */
const ARMONIAS = {
  vecinos: [t('Vecinos', 'Neighbours'), [-44, -22, 0, 22, 44]],
  opuestos: [t('Opuestos', 'Opposites'), [-14, 180, 0, 194, 14]],
  abiertos: [t('Opuestos abiertos', 'Split opposites'), [150, -12, 0, 12, 210]],
  tres: [t('Tríada', 'Triad'), [120, 132, 0, 12, 240]],
  cuatro: [t('Cuarteto', 'Tetrad'), [90, 180, 0, 270, 14]],
  uno: [t('Un solo tono', 'Single hue'), [0, 0, 0, 0, 0]],
  libre: [t('Libre', 'Free'), null],
};
const ESCALON = [-.25, -.11, 0, .10, .19], FUERZA = [.82, 1, 1, .92, .6];   // de oscuro a claro, para que la paleta sirva entera
const e = { tono: 38, armonia: 'vecinos', luz: 72, fuerza: 64, fondo: 'oscuro', vista: 'normal', libres: [350, 15, 38, 60, 85] };
const tonos = () => (e.armonia === 'libre' ? e.libres.map(vuelta) : ARMONIAS[e.armonia][1].map(d => vuelta(e.tono + d)));
const nivel = i => acota(e.luz / 100 + ESCALON[i], .16, .97), brio = i => e.fuerza / 100 * .21 * FUERZA[i];
const paleta = () => tonos().map((h, i) => color(nivel(i), brio(i), h));
const calido = h => Math.cos((h - 45) * rad) >= 0;      // el naranja es el centro de lo cálido

/* ---------- 3. Dibujo: cientos de miles de granos ----------
   Unos forman el anillo. Otros caen en espiral desde los cinco colores elegidos y se mezclan en el centro */
const VERT = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uA; uniform float uH[5],uT,uP; uniform vec3 uC[5]; uniform float uN; out vec4 vC;
#define TAU 6.2831853
uvec3 pcg(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
vec3 rn(uint k){ return vec3(pcg(uvec3(uint(gl_VertexID),k,977u))>>8u)/16777216.; }
vec2 ga(vec2 r){ return sqrt(-2.*log(max(r.x,1e-6)))*vec2(cos(TAU*r.y),sin(TAU*r.y)); }
float lej(float a,float b){ return abs(fract(a-b+.5)-.5); }           // distancia entre tonos, en vueltas
vec2 polar(float h,float r){ float a=TAU*(h-.125); return r*vec2(sin(a),cos(a)); }   // el naranja, arriba
void main(){
  vec3 a=rn(1u),b=rn(2u); vec2 g=ga(rn(3u).xy),p; vec3 c; float w=1.;
  if(a.x<.56){                                                       // anillo: surcos finos que ondulan
    float h=a.y, s=floor(a.z*17.)/16.; float on=sin(TAU*(h*3.+s*.9)+uT*.35)*.5+sin(TAU*(h*7.-s*1.7)-uT*.27)*.3+sin(TAU*(h*13.+s*3.1)+uT*.2)*.2;
    float ce=0.; for(int i=0;i<5;i++){ float d=lej(h,uH[i]); ce=max(ce,exp(-d*d*1500.)); }
    float r=.715+s*.165+on*.013*(1.+s)+g.x*.0024; r+=ce*(s-.5)*.055; p=polar(h,r);
    c=texture(uA,vec2(h,.5)).rgb; w=(.62+1.5*ce)*mix(.7,1.3,b.x)*(.72+.5*sin(TAU*(s*2.2+h*2.)+on*3.)*.5);
  } else if(a.x<.965){                                               // caída en espiral
    int k=int(min(b.x*5.,4.999)); float s=pow(b.y,.82), hi=floor(b.z*26.)/25.-.5;
    float gi=(.30+.05*sin(uT*.3))*pow(s,1.25), an=(.010+.11*s*(1.-.35*s)), r=mix(.725,.02,s)+hi*an*.9;
    float h=uH[k]+gi+hi*an*1.5+.010*sin(s*17.+hi*9.+uT*.6)*s; r+=.014*sin(s*23.-hi*14.-uT*.5)*s; r=max(r,.0)+g.x*.0022; p=polar(h,r); p+=g.yx*.0022;
    c=uC[k]; w=1.15*(1.-.45*s)*mix(.35,1.6,pow(fract(hi*7.31+float(k)*.37),2.))*(.4+smoothstep(0.,.12,s));
  } else { p=polar(a.y,sqrt(b.x)*1.0)+g*.02; c=texture(uA,vec2(a.y,.5)).rgb; w=.55; }
  gl_Position=vec4(p*.965,0.,1.); gl_PointSize=uP; vC=vec4(c,1.)*w/(uP*uP); }`;
const FRAG = `#version 300 es
precision highp float; in vec4 vC; out vec4 o; void main(){ o=vC; }`;
const PANT = '#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }';
const REVELA = `#version 300 es
precision highp float; uniform sampler2D uI; uniform float uK,uL,uF; uniform vec3 uB; uniform mat3 uV; out vec4 o;
float az(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){ vec4 a=texelFetch(uI,ivec2(gl_FragCoord.xy),0); float d=a.a*uK, m=1.-exp(-d*.95); vec3 k=a.rgb/max(a.a,1e-6), c;
  if(uL>.5) c=mix(uB,k*mix(1.,.86,m),pow(m,.8)); else c=uB+k*(pow(m,1.15)*1.04)+k*k*max(d-2.6,0.)*.05;
  c=clamp(c*uV,0.,1.); c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
  float l=dot(c,vec3(.3,.6,.1)); c+=(az(gl_FragCoord.xy+uF)-.5)*.085*(.35+sqrt(l)*(1.-l*.6)); o=vec4(clamp(c,0.,1.),1.); }`;
class Rueda {
  constructor(lienzo) {
    const gl = this.gl = lienzo.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true }); if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) throw new Error('WebGL2');
    this.lienzo = lienzo; this.grano = this.programa(VERT, FRAG); this.revela = this.programa(PANT, REVELA); gl.bindVertexArray(gl.createVertexArray());
    this.anillo = this.textura(gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  }
  textura(f) { const gl = this.gl, x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x; }
  programa(v, f) {
    const gl = this.gl, p = gl.createProgram(), u = {}; for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
    gl.linkProgram(p); for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return { p, u };
  }
  medir(lado) {
    if (lado === this.lado) return; const gl = this.gl; this.lado = this.lienzo.width = this.lienzo.height = lado; if (this.bandeja) { gl.deleteTexture(this.bandeja); gl.deleteFramebuffer(this.marco); }
    this.bandeja = this.textura(gl.NEAREST); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, lado, lado); this.marco = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.marco); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.bandeja, 0);
  }
  tenir(L, C) {                     // los 360 tonos del anillo, en RGB lineal
    const gl = this.gl, d = new Uint8Array(360 * 4); for (let i = 0; i < 360; i++) { const c = color(L, C, i + .5); for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.round(c[k] * 255); d[i * 4 + 3] = 255; }
    gl.bindTexture(gl.TEXTURE_2D, this.anillo); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 360, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
  }
  dibujar({ tonos, colores, tiempo, granos, claro, vista }) {
    const gl = this.gl, N = this.lado, { p, u } = this.grano, tam = Math.max(1, N / 760); gl.viewport(0, 0, N, N); gl.bindFramebuffer(gl.FRAMEBUFFER, this.marco); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(p); gl.bindTexture(gl.TEXTURE_2D, this.anillo); gl.uniform1i(u.uA, 0); gl.uniform1fv(u.uH, tonos.map(h => h / 360)); gl.uniform3fv(u.uC, colores.flat()); gl.uniform1f(u.uT, tiempo); gl.uniform1f(u.uP, tam); gl.drawArrays(gl.POINTS, 0, granos); gl.disable(gl.BLEND);
    const r = this.revela; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(r.p); gl.bindTexture(gl.TEXTURE_2D, this.bandeja); gl.uniform1i(r.u.uI, 0); gl.uniform1f(r.u.uK, N * N / granos * .62); gl.uniform1f(r.u.uL, claro ? 1 : 0); gl.uniform1f(r.u.uF, Math.floor(tiempo * 12) % 97 * 7.3); gl.uniform3fv(r.u.uB, claro ? [.80, .765, .70] : [.0027, .0033, .0052]); gl.uniformMatrix3fv(r.u.uV, false, vista); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/* ---------- 4. Interfaz ---------- */
const opciones = (o, v) => Object.entries(o).map(([k, x]) => `<option value="${k}"${k === v ? ' selected' : ''}>${x}</option>`).join('');
raiz.innerHTML = `
  <div class="ir-rueda"><canvas aria-hidden="true"></canvas><div class="ir-asas"></div>
    <span class="ir-temp ir-calido">${t('Cálido', 'Warm')}</span><span class="ir-temp ir-frio">${t('Frío', 'Cool')}</span></div>
  <div class="ir-mandos">
    <fieldset><legend>${t('Armonía', 'Harmony')}</legend><div class="ir-armonias">${Object.entries(ARMONIAS).map(([k, [n]]) => `<label><input type="radio" name="ir-armonia" value="${k}"><span>${n}</span></label>`).join('')}</div></fieldset>
    <label class="ir-barra"><span>${t('Luz', 'Light')}</span><input type="range" data-a="luz" min="40" max="88"></label>
    <label class="ir-barra"><span>${t('Intensidad', 'Intensity')}</span><input type="range" data-a="fuerza" min="0" max="100"></label>
    <div class="ir-pares">
      <label><span>${t('Fondo', 'Background')}</span><select data-a="fondo">${opciones({ oscuro: t('Oscuro', 'Dark'), claro: t('Claro', 'Light') })}</select></label>
      <label><span>${t('Ver como', 'See as')}</span><select data-a="vista">${opciones({ normal: t('Habitual', 'Typical'), protanopia: t('Sin rojo (protanopia)', 'No red (protanopia)'), deuteranopia: t('Sin verde (deuteranopia)', 'No green (deuteranopia)'), tritanopia: t('Sin azul (tritanopia)', 'No blue (tritanopia)') })}</select></label>
    </div>
    <p class="ir-dato" data-a="dato"></p>
    <div class="ir-botones"><button type="button" data-a="azar">${t('Otra paleta', 'Another palette')}</button><button type="button" data-a="css">${t('Copiar CSS', 'Copy CSS')}</button><button type="button" data-a="enlace">${t('Compartir', 'Share')}</button></div>
  </div>
  <div class="ir-paleta"></div><p class="ir-aviso" role="status"></p>`;
const $ = s => raiz.querySelector(s), el = n => $(`[data-a="${n}"]`), caja = $('.ir-rueda'), asas = $('.ir-asas'), muestras = $('.ir-paleta'), aviso = $('.ir-aviso');
for (let i = 0; i < 5; i++) {
  asas.insertAdjacentHTML('beforeend', `<button type="button" class="ir-asa${i === 2 ? ' ir-principal' : ''}" role="slider" aria-valuemin="0" aria-valuemax="359" aria-label="${i === 2 ? t('Tono principal', 'Main hue') : `${t('Tono', 'Hue')} ${i + 1}`}"></button>`);
  muestras.insertAdjacentHTML('beforeend', '<button type="button" class="ir-muestra"><b></b><i></i></button>');
}
const botones = [...asas.children], fichas = [...muestras.children], RADIO = .797 * .965 * 50;
let rueda = null, vistos = tonos(), colores = paleta(), tiempo = 0, antes = 0, ciclo = 0, visible = true, granos = 6e5, lento = 16, tenido = '', borrar;
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const decir = x => { aviso.textContent = x; clearTimeout(borrar); borrar = setTimeout(() => { aviso.textContent = ''; }, 2600); };
const copiar = async (x, dicho) => { try { await navigator.clipboard.writeText(x); decir(dicho); } catch { decir(x); } };
const enlace = () => `${location.origin}${location.pathname}${location.search}#${new URLSearchParams({ tonos: e.armonia === 'libre' ? e.libres.map(Math.round).join('-') : Math.round(e.tono), armonia: e.armonia, luz: e.luz, fuerza: e.fuerza, fondo: e.fondo })}`;
function abrir() {                 // solo acepta valores conocidos
  const q = new URLSearchParams(location.hash.slice(1)), a = q.get('armonia'), T = (q.get('tonos') || '').split('-').map(Number); if (!Object.hasOwn(ARMONIAS, a || '') || !T.every(Number.isFinite) || T.length !== (a === 'libre' ? 5 : 1)) return;
  e.armonia = a; if (a === 'libre') { e.libres = T.map(vuelta); e.tono = e.libres[2]; } else e.tono = vuelta(T[0]);
  for (const [k, x, y] of [['luz', 40, 88], ['fuerza', 0, 100]]) { const n = Number(q.get(k)); if (q.get(k) && Number.isFinite(n)) e[k] = acota(Math.round(n), x, y); } if (['oscuro', 'claro'].includes(q.get('fondo'))) e.fondo = q.get('fondo');
}
function poner() {                 // pasa el estado a la pantalla
  const H = tonos(), P = paleta(), m = VISTA[e.vista]; raiz.dataset.fondo = e.fondo; raiz.querySelectorAll('[name="ir-armonia"]').forEach(r => { r.checked = r.value === e.armonia; }); for (const k of ['luz', 'fuerza', 'fondo', 'vista']) el(k).value = e[k];
  H.forEach((h, i) => {
    const a = (h - 45) * rad, b = botones[i], c = P[i], [tx, con] = lectura(c), f = fichas[i], x = hex(c); b.style.left = `${50 + RADIO * Math.sin(a)}%`; b.style.top = `${50 - RADIO * Math.cos(a)}%`; b.style.setProperty('--c', hex(ver(c, m))); b.setAttribute('aria-valuenow', Math.round(h) % 360); b.setAttribute('aria-valuetext', `${Math.round(h) % 360}°, ${x}`);
    f.style.setProperty('--c', hex(ver(c, m))); f.style.color = tx; f.children[0].textContent = x; f.children[1].textContent = `${tx === '#000' ? t('Texto negro', 'Black text') : t('Texto blanco', 'White text')} ${con.toFixed(1)}`; f.setAttribute('aria-label', `${t('Copiar', 'Copy')} ${x}`);
  });
  const n = H.filter(calido).length; el('dato').textContent = `${Math.round(H[2]) % 360}°, ${calido(H[2]) ? t('cálido', 'warm') : t('frío', 'cool')}. ${n === 5 ? t('Paleta cálida', 'Warm palette') : n === 0 ? t('Paleta fría', 'Cool palette') : t(`${n} cálidos y ${5 - n} fríos`, `${n} warm and ${5 - n} cool`)}`;
  pedir();
}
const pedir = () => { if (!ciclo) ciclo = requestAnimationFrame(pintar); };
function pintar(ahora) {
  ciclo = 0; if (!rueda || !visible) return; const d = Math.min(100, ahora - antes); antes = ahora; lento += (d - lento) * .06; if (lento > 34) granos = Math.max(15e4, granos * .96); else if (lento < 20) granos = Math.min(7e5, granos * 1.01);
  const H = tonos(), P = paleta(), k = quieto.matches ? 1 : 1 - Math.exp(-d / 90); let mueve = false; if (!quieto.matches) tiempo += d / 1000;
  vistos = vistos.map((h, i) => { const x = ((H[i] - h + 540) % 360) - 180; if (Math.abs(x) > .05) mueve = true; return vuelta(h + x * k); }); colores = colores.map((c, i) => c.map((x, j) => x + (P[i][j] - x) * k));
  const clave = `${e.luz}|${e.fuerza}`; if (clave !== tenido) { rueda.tenir(acota(e.luz / 100, .3, .9), e.fuerza / 100 * .21); tenido = clave; }
  rueda.medir(Math.round(Math.min(1200, caja.clientWidth * Math.min(devicePixelRatio || 1, 2)))); rueda.dibujar({ tonos: vistos, colores, tiempo, granos: Math.floor(granos), claro: e.fondo === 'claro', vista: VISTA[e.vista] });
  if (!quieto.matches || mueve) pedir();
}
function girar(i, h) {             // el principal mueve toda la paleta; cualquier otro la vuelve libre
  h = vuelta(h); if (e.armonia !== 'libre' && i === 2) e.tono = h; else { if (e.armonia !== 'libre') { e.libres = tonos(); e.armonia = 'libre'; } e.libres[i] = h; if (i === 2) e.tono = h; } poner();
}
const angulo = ev => { const r = caja.getBoundingClientRect(); return Math.atan2(ev.clientX - r.left - r.width / 2, -(ev.clientY - r.top - r.height / 2)) / rad + 45; };
let coge = -1;
caja.addEventListener('pointerdown', ev => {
  const r = caja.getBoundingClientRect(), d = Math.hypot(ev.clientX - r.left - r.width / 2, ev.clientY - r.top - r.height / 2) / (r.width / 2), i = botones.indexOf(ev.target.closest('.ir-asa')); if (i < 0 && (d < .62 || d > .95)) return;
  coge = i < 0 ? 2 : i; caja.setPointerCapture(ev.pointerId); botones[coge].focus({ preventScroll: true }); if (i < 0) girar(2, angulo(ev)); ev.preventDefault();
});
caja.addEventListener('pointermove', ev => { if (coge >= 0) girar(coge, angulo(ev)); });
for (const x of ['pointerup', 'pointercancel']) caja.addEventListener(x, () => { coge = -1; });
botones.forEach((b, i) => b.addEventListener('keydown', ev => { const p = { ArrowRight: 2, ArrowUp: 2, ArrowLeft: -2, ArrowDown: -2, PageUp: 15, PageDown: -15 }[ev.key]; if (p) { ev.preventDefault(); girar(i, tonos()[i] + p); } }));
raiz.querySelectorAll('[name="ir-armonia"]').forEach(r => r.addEventListener('change', () => { if (r.value === 'libre') e.libres = tonos(); else if (e.armonia === 'libre') e.tono = e.libres[2]; e.armonia = r.value; poner(); }));
for (const k of ['luz', 'fuerza']) el(k).addEventListener('input', () => { e[k] = Number(el(k).value); poner(); });
for (const k of ['fondo', 'vista']) el(k).addEventListener('change', () => { e[k] = el(k).value; poner(); });
fichas.forEach((f, i) => f.addEventListener('click', () => { const x = hex(paleta()[i]); copiar(x, `${x} ${t('copiado', 'copied')}`); }));
el('azar').addEventListener('click', () => { const r = crypto.getRandomValues(new Uint32Array(4)), A = Object.keys(ARMONIAS).filter(k => k !== 'libre' && k !== 'uno'); e.tono = r[0] % 360; e.armonia = A[r[1] % A.length]; e.luz = 62 + r[2] % 17; e.fuerza = 48 + r[3] % 34; poner(); });
el('css').addEventListener('click', () => copiar(`:root {\n${paleta().map((c, i) => `  --color-${i + 1}: ${hex(c)};`).join('\n')}\n}`, t('CSS copiado', 'CSS copied')));
el('enlace').addEventListener('click', () => copiar(enlace(), t('Enlace copiado', 'Link copied')));
addEventListener('hashchange', () => { abrir(); poner(); });
abrir(); vistos = tonos(); colores = paleta();
try { rueda = new Rueda($('canvas')); } catch (x) { console.error(x); raiz.classList.add('ir-plano'); }   // sin WebGL2 queda un anillo de CSS y todo lo demás funciona
poner(); new ResizeObserver(pedir).observe(caja); new IntersectionObserver(l => { visible = l.at(-1).isIntersecting; if (visible) pedir(); }).observe(caja);
})();
