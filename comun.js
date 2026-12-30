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
const PAPEL = { cadena: '#fffaf3', clasica: '#ffffff', parrilla: '#222629', fresca: '#ffffff' };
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
  const m = $('meta[name=theme-color]'); if (m) m.content = getComputedStyle(r).getPropertyValue('--marca').trim();
}
const llano = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const imagen = (p, clase = '') => p.foto ? `<img class="${clase}" data-foto="${p.foto}" alt="">` : ''; // solo fotos reales
// Domicilio: se guarda en un solo texto («Mitre 120 · Piso 2 B · Entre Alsina y Moreno · Ref. portón verde») y se muestra en campos
const PARTES_DIR = [['calle', '', 'Calle y número', 50, 'Mitre 120', 'address-line1'], ['piso', 'Piso ', 'Piso y depto', 12, '2 B', 'address-line2'], ['entre', 'Entre ', 'Entre calles', 40, 'Alsina y Moreno', 'off'], ['ref', 'Ref. ', 'Barrio o referencia', 30, 'Portón verde', 'off']];
const armarDir = o => PARTES_DIR.map(([k, pre]) => { const v = String(o[k] || '').replace(/\s*·\s*/g, ' ').trim(); return v ? pre + v : ''; }).filter(Boolean).join(' · ');
function partirDir(t) { const o = { calle: '', piso: '', entre: '', ref: '' }; String(t || '').split(' · ').forEach((x, i) => { const p = i && PARTES_DIR.find(q => q[1] && x.startsWith(q[1])); if (p) o[p[0]] = x.slice(p[1].length); else o.calle += (o.calle ? ' ' : '') + x; }); return o; }
const camposDir = (t, atr = 'name') => { const o = partirDir(t); return `<div class="dir">${PARTES_DIR.map(([k, , l, max, ej, ac]) => `<label>${l}${k === 'calle' ? '' : ' <small>(opcional)</small>'}<input ${atr}="${k}" maxlength="${max}" autocomplete="${ac}" placeholder="${ej}" value="${esc(o[k])}"></label>`).join('')}</div>`; };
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
