'use strict';
const PARAM = new URLSearchParams(location.search);
const ES_DEMO = PARAM.get('demo') === '1' || !window.API_URL;
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plata = n => (n < 0 ? '−' : '') + '$' + Math.abs(Math.round(n || 0)).toLocaleString('es-AR');
const num = n => Number(n || 0).toLocaleString('es-AR', { maximumFractionDigits: 3 });
const MODO = { unidad: 'c/u', porcion: 'porción', kg: 'kg', docena: 'docena' };
const MEDIO = { efectivo: 'Efectivo', transferencia: 'Transferencia', mercadopago: 'Mercado Pago', tarjeta: 'Tarjeta', fiado: 'Fiado' };
const idNuevo = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
const guardarLocal = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } };
const leerLocal = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };

let demoListo = null, codigoDemo = '', demoMemoria = null;
async function servidorDemo() {
  if (!demoListo) demoListo = (async () => {
    if (!window.Demo) await new Promise((ok, mal) => { const s = document.createElement('script'); s.src = 'demo.js?v=' + window.VERSION_APP; s.onload = ok; s.onerror = mal; document.head.append(s); });
    codigoDemo = await (await fetch('Codigo.txt?v=' + window.VERSION_APP)).text();
  })();
  await demoListo;
  let g = leerLocal('rot_demo2') || demoMemoria;
  const s = Demo.arrancar(codigoDemo, g);
  if (!g) { Demo.sembrar(s); demoMemoria = s.m.E; guardarLocal('rot_demo2', s.m.E); }
  return s;
}
async function llamar(accion, datos = {}) {
  const cuerpo = { accion, ...datos };
  let r;
  if (ES_DEMO) { const s = await servidorDemo(); r = s.pedir(cuerpo); demoMemoria = s.m.E; if (!['leer', 'menu', 'fotos', 'seguimiento'].includes(accion)) guardarLocal('rot_demo2', s.m.E); }
  else {
    let resp;
    const corte = new AbortController(), t = setTimeout(() => corte.abort(), 45000);
    try { resp = await fetch(window.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(cuerpo), signal: corte.signal }); r = await resp.json(); }
    catch (e) { throw new Error('No hay conexión con el servidor. Revisá internet y probá de nuevo.'); }
    finally { clearTimeout(t); }
  }
  if (!r.ok) { const e = new Error(r.error || 'No se pudo completar.'); e.sesion = r.sesion; throw e; }
  return r;
}
const PAPEL = { cadena: '#ffffff', parrilla: '#222629', fresca: '#ffffff' };
const brillo = c => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const contraste = (a, b) => { const x = brillo(a), y = brillo(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
function aplicarMarca(c) {
  const e = PAPEL[c.estilo] ? c.estilo : 'cadena', r = document.documentElement, color = c.color; r.dataset.estilo = e;
  ['--marca', '--sobre-marca', '--marca-texto', '--cta', '--sobre-cta'].forEach(k => r.style.removeProperty(k));
  if (c.usarColor === 'si' && /^#[0-9a-f]{6}$/i.test(color || '')) {
    const sobre = contraste(color, '#ffffff') >= contraste(color, '#17211c') ? '#ffffff' : '#17211c';
    r.style.setProperty('--marca', color); r.style.setProperty('--sobre-marca', sobre); r.style.setProperty('--cta', color); r.style.setProperty('--sobre-cta', sobre);
    r.style.setProperty('--marca-texto', contraste(color, PAPEL[e]) >= 4.5 ? color : 'var(--tinta)');
  }
  const m = $('meta[name=theme-color]'); if (m) m.content = getComputedStyle(r).getPropertyValue(e === 'parrilla' ? '--lado' : '--marca').trim();
}
// Dibujo para los platos sin foto: el elegido o uno según el nombre. Archivos en /comida
const DIBUJOS = [['empanada', 'empanada'], ['pizza|fugazz|muzza', 'pizza'], ['hamburg', 'hambur'], ['pancho|chori', 'pancho'], ['sandw|sanguch|lomito|tostado', 'sandwich'], ['wrap|burrito', 'wrap'], ['pollo', 'pollo'], ['pata|muslo|alita', 'pata'], ['pechuga|suprema|pollo al verdeo', 'medpollo'], ['suprema.*napolitana|milanesa.*napolitana|matambre a la pizza', 'milanapo'], ['milanesa|mila', 'mila'], ['papas al horno|papas noisette', 'papa'], ['papas', 'papas'], ['pure', 'pure'], ['ensalada rusa', 'rusa'], ['ensalada de frutas', 'frutas'], ['ensalada', 'ensalada'], ['verdura|zapallito|calabaza|berenjena', 'verdura'], ['tortilla|omelet', 'tortilla'], ['revuelto|huevo', 'huevo'], ['tarta|quiche', 'tarta'], ['pastel', 'pastel'], ['noqui|raviol|sorrentin', 'noquis'], ['canelon', 'canelon'], ['lasa', 'lasagna'], ['fideo|tallar|pasta|spag', 'fideos'], ['arroz con pollo|wok|paella|risot', 'wok'], ['arroz', 'arroz'], ['guiso|locro|lenteja|sopa|estofado|puchero|cazuela', 'guiso'], ['pescado|merluza|filet', 'pescado'], ['rabas|langostino|camaron', 'rabas'], ['albondiga', 'albondig'], ['matambre', 'matambre'], ['asado|costilla|costillita|parrillada|tira', 'asado'], ['carne|bife|vacio|cerdo|bondiola|entrana', 'bife'], ['panceta', 'panceta'], ['queso|picada', 'queso'], ['gaseosa|coca|sprite|fanta|pepsi', 'gaseosa'], ['agua|soda', 'agua'], ['jugo', 'jugo'], ['bebida', 'vaso'], ['cerveza', 'cerveza'], ['vino', 'vino'], ['flan|postre|budin', 'flan'], ['torta', 'torta'], ['helado', 'helado'], ['pan', 'pan']];
const llano = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function dibujo(p) { // gana lo que aparece primero en el nombre y, si empatan, lo más específico
  if (/^[a-z]{3,8}$/.test(p.dibujo || '')) return p.dibujo; let mejor = 'plato', donde = 1e9, largo = 0; const n = llano(p.nombre);
  DIBUJOS.forEach(d => { const m = n.match(new RegExp('\\b(' + d[0] + ')')); if (m && (m.index < donde || (m.index === donde && m[0].length > largo))) { donde = m.index; largo = m[0].length; mejor = d[1]; } }); return mejor;
}
const dib = (k, clase = '') => `<span class="dib ${clase}" aria-hidden="true"><img src="comida/${esc(k)}.png" alt="" loading="lazy"></span>`;
const imagen = (p, clase = '') => p.foto ? `<img class="${clase}" data-foto="${p.foto}" alt="">` : dib(dibujo(p), clase);
const fotosMem = {};
async function ponerFotos(negocio, raiz = document) {
  const imgs = $$('img[data-foto]:not([src])', raiz), poner = () => imgs.forEach(i => { const f = fotosMem[i.dataset.foto]; if (f) { i.src = f; i.classList.add('lista'); } });
  poner();
  const faltan = [...new Set(imgs.map(i => i.dataset.foto))].filter(i => i && !fotosMem[i]);
  for (let i = 0; i < faltan.length; i += 6) {
    try { Object.assign(fotosMem, (await llamar('fotos', { negocio, ids: faltan.slice(i, i + 6) })).fotos); } catch (e) { return; }
    poner();
  }
}
let tAviso;
function avisar(t, mal) { const a = $('#aviso'); a.textContent = t; a.className = 'ver' + (mal ? ' mal' : ''); clearTimeout(tAviso); tAviso = setTimeout(() => a.className = '', mal ? 5000 : 2600); }
function abrirDialogo(html, clase = '') {
  const d = document.createElement('dialog'); d.className = clase; d.innerHTML = html; document.body.append(d);
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-cerrar]')) d.close(); });
  d.showModal(); return d;
}
async function ocupado(boton, f) {
  if (boton?.disabled) return; const t = boton?.innerHTML;
  if (boton) { boton.disabled = true; boton.textContent = 'Guardando…'; }
  try { return await f(); } catch (e) { avisar(e.message, true); if (e.sesion && window.alVencer) window.alVencer(); }
  finally { if (boton) { boton.disabled = false; boton.innerHTML = t; } }
}
