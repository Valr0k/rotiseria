'use strict';
const NEG = (PARAM.get('n') || (ES_DEMO ? 'demo' : '')).toLowerCase(), SOLO_CARTA = PARAM.get('carta') === '1';
const K_CARRITO = 'rot_carrito_' + NEG, K_PEDIDO = 'rot_pedido_' + NEG, K_DATOS = 'rot_datos_' + NEG;
const enlace = carta => 'menu.html?n=' + encodeURIComponent(NEG) + (carta ? '&carta=1' : '') + (PARAM.get('demo') ? '&demo=1' : '');
let M = null, carrito = leerLocal(K_CARRITO) || [], enviando = null;
const plato = id => M.platos.find(p => p.id === id);
const precio = i => { const p = plato(i.p); return i.m ? p.media : (p.promo || p.precio); };
const suma = () => carrito.reduce((t, i) => t + Math.round(precio(i) * i.q), 0);
const puedePedir = () => !SOLO_CARTA && M.abierto && M.config.pedidosWeb === 'si' && (M.config.retiro === 'si' || (M.config.conEnvio === 'si' && M.zonas.length));

async function cargar(primera) {
  try { M = await llamar('menu', { negocio: NEG }); } catch (e) { if (primera || !M) $('#app').innerHTML = `<div class="vacio"><h2>No pudimos abrir el menú</h2><p>${esc(e.message)}</p><br><button onclick="cargar(true)">Reintentar</button></div>`; return; }
  carrito = carrito.filter(i => { const p = plato(i.p); return p && !p.agotado && (!i.m || p.media); });
  aplicarMarca(M.config.color); document.title = 'Menú de ' + M.config.nombre; if (!$('dialog')) pintar();
}
function htmlPlato(p) {
  const q = m => carrito.filter(i => i.p === p.id && i.m === m).reduce((t, i) => t + i.q, 0), pedir = puedePedir() && !p.agotado;
  const boton = m => { const c = q(m); return c ? `<span class="pasos"><button data-menos="${p.id}" data-m="${m}" aria-label="Quitar ${esc(p.nombre)}">−</button><span class="num">${m ? '½ × ' : ''}${num(c)}</span><button data-mas="${p.id}" data-m="${m}" aria-label="Agregar ${esc(p.nombre)}">+</button></span>` : `<button data-mas="${p.id}" data-m="${m}">Agregar${m ? ' ½' : ''}</button>`; };
  return `<article class="plato ${p.agotado ? 'apagado' : ''}">${p.foto ? `<img data-foto="${p.foto}" alt="${esc(p.nombre)}">` : ''}<div class="cuerpo">
  <div class="carta-linea"><h3>${esc(p.nombre)}</h3><span class="num cond">${p.promo ? `<s>${plata(p.precio)}</s><span class="oferta">${plata(p.promo)}</span>` : plata(p.precio)}${p.modo === 'unidad' ? '' : ` <small>${p.modo === 'kg' ? 'el kg' : p.modo === 'docena' ? 'la docena' : 'la porción'}</small>`}</span></div>
  ${p.media ? `<div class="carta-linea sub"><span>${p.modo === 'docena' ? 'Media docena' : p.modo === 'porcion' ? 'Media porción' : 'Medio'}</span><span class="num cond">${plata(p.media)}</span></div>` : ''}
  ${p.descripcion ? `<p class="nota">${esc(p.descripcion)}</p>` : ''}${p.agotado ? '<span class="sello no">Agotado por hoy</span>' : ''}${pedir ? `<div class="fila">${boton(0)}${p.media ? boton(1) : ''}</div>` : ''}</div></article>`;
}
const DIAS = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
function pintar() {
  const c = M.config, h = JSON.parse(c.horarios || '{}'), previo = leerLocal(K_PEDIDO), y = scrollY, chips = $('.chips')?.scrollLeft || 0;
  $('#app').innerHTML = `${ES_DEMO ? '<div class="cinta-demo">Menú de demostración: los pedidos no son reales</div>' : ''}<div class="menu"><header class="cabeza"><div class="fila">${c.logo ? `<img data-foto="${c.logo}" alt="">` : ''}<div><h1>${esc(c.nombre)}</h1>${c.direccion ? `<p>${esc(c.direccion)}</p>` : ''}</div></div>
  <span class="estado ${M.abierto ? '' : 'cerrado'}">${M.abierto ? 'Abierto' + (c.demora && !SOLO_CARTA ? ' · demora ' + esc(c.demora) : '') : 'Cerrado ahora'}</span></header>
  ${c.aviso ? `<p class="recado">${esc(c.aviso)}</p>` : ''}
  ${previo && !SOLO_CARTA && Date.now() - previo.cuando < 6 * 36e5 ? `<p class="recado"><button class="link" data-seguir>Ver mi pedido #${esc(previo.numero)}</button></p>` : ''}
  ${M.platos.length ? `<nav class="indice" aria-label="Categorías"><div class="chips">${M.categorias.map(k => `<button data-ir="${k.id}">${esc(k.nombre)}</button>`).join('')}</div></nav>
  ${M.categorias.map(k => `<section id="c-${k.id}"><h2>${esc(k.nombre)}</h2>${M.platos.filter(p => p.categoria === k.id).map(htmlPlato).join('')}</section>`).join('')}` : '<p class="vacio">Todavía no hay platos cargados.</p>'}
  <section><h2>El local</h2>${Object.keys(h).length ? `<table class="tabla">${DIAS.map((d, i) => i ? `<tr><td>${d}</td><td class="d">${esc(h[i] || 'Cerrado')}</td></tr>` : '').join('')}</table>` : ''}
  <p style="margin-top:.8rem">${c.whatsapp ? `<a href="https://wa.me/${c.whatsapp}" target="_blank" rel="noopener">Escribinos por WhatsApp</a>` : ''}${c.instagram ? ` · <a href="https://instagram.com/${encodeURIComponent(c.instagram.replace(/^@|^.*instagram\.com\/|\/$/g, ''))}" target="_blank" rel="noopener">Instagram</a>` : ''}</p>
  ${SOLO_CARTA && M.abierto && c.pedidosWeb === 'si' ? `<p style="margin-top:1rem"><a href="${esc(enlace(false))}">Hacer un pedido desde el celular</a></p>` : ''}</section></div>
  ${carrito.length && puedePedir() ? `<div class="pie-pedido"><button class="pri" data-ver><span>Ver pedido</span><span class="num">${plata(suma())}</span></button></div>` : ''}`;
  scrollTo({ top: y, behavior: 'instant' }); if ($('.chips')) $('.chips').scrollLeft = chips; ponerFotos(NEG);
}
function cambiar(id, m, signo) {
  const p = plato(id), paso = p.modo === 'kg' && !m ? .25 : 1; let i = carrito.find(x => x.p === id && x.m === m);
  if (!i && signo > 0) carrito.push(i = { p: id, m, q: 0, nota: '' });
  if (i) { i.q = Math.min(50, Math.round((i.q + signo * paso) * 100) / 100); if (i.q <= 0) carrito.splice(carrito.indexOf(i), 1); }
  guardarLocal(K_CARRITO, carrito);
}
function verPedido() {
  const c = M.config, d = leerLocal(K_DATOS) || {}, envios = c.conEnvio === 'si' && M.zonas.length; let tipo = c.retiro === 'si' && !(envios && d.tipo === 'envio') ? 'retiro' : 'envio';
  const dlg = abrirDialogo(`<button class="x" data-cerrar aria-label="Cerrar">×</button><h2>Tu pedido</h2><div id="renglones"></div><form><div class="seg" ${c.retiro === 'si' && envios ? '' : 'hidden'}><button type="button" data-tipo="retiro">Paso a buscar</button><button type="button" data-tipo="envio">Con envío</button></div>
  <label>Tu nombre<input name="nombre" required maxlength="60" autocomplete="name" value="${esc(d.nombre)}"></label><label>Teléfono<input name="telefono" type="tel" required maxlength="30" autocomplete="tel" value="${esc(d.telefono)}"></label>
  <div id="envio"><label>Zona<select name="zona"><option value="">Elegí tu zona</option>${M.zonas.map(z => `<option value="${z.id}" ${z.id === d.zona ? 'selected' : ''}>${esc(z.nombre)} · ${z.costo ? plata(z.costo) : 'sin cargo'}${z.minimo ? ` (mínimo ${plata(z.minimo)})` : ''}</option>`).join('')}</select></label><label>Dirección<input name="direccion" maxlength="160" autocomplete="street-address" value="${esc(d.direccion)}" placeholder="Calle, número, piso y depto"></label></div>
  <label>¿Cómo vas a pagar?<select name="medio">${(c.medios || 'efectivo').split(',').filter(m => MEDIO[m] && m !== 'fiado').map(m => `<option value="${m}">${MEDIO[m]}</option>`).join('')}</select></label>
  <label>Aclaraciones <small>(opcional)</small><input name="nota" maxlength="200" placeholder="Ej.: pago con $20.000"></label>
  <div class="total cond"><span>Total</span><span class="num" id="tot"></span></div><button class="pri ancho">Enviar pedido</button></form>`);
  const f = $('form', dlg), zona = () => tipo === 'envio' ? M.zonas.find(z => z.id === f.zona.value) : null;
  const ver = () => {
    if (!carrito.length) return dlg.close();
    $('#renglones', dlg).innerHTML = carrito.map((i, k) => `<div class="linea"><b>${i.m ? '½ ' : ''}${esc(plato(i.p).nombre)}</b><span class="num">${plata(precio(i) * i.q)}</span><div class="fila"><span class="pasos"><button data-q="-1" data-k="${k}" aria-label="Menos">−</button><span class="num">${num(i.q)}${plato(i.p).modo === 'kg' && !i.m ? ' kg' : ''}</span><button data-q="1" data-k="${k}" aria-label="Más">+</button></span><input class="campo" style="flex:1;min-width:120px;margin:0" data-nota="${k}" maxlength="100" value="${esc(i.nota)}" placeholder="Aclaración" aria-label="Aclaración para ${esc(plato(i.p).nombre)}"></div></div>`).join('');
    $$('[data-tipo]', dlg).forEach(b => { b.classList.toggle('si', b.dataset.tipo === tipo); b.setAttribute('aria-pressed', b.dataset.tipo === tipo); }); $('#envio', dlg).hidden = tipo !== 'envio'; f.zona.required = f.direccion.required = tipo === 'envio';
    $('#tot', dlg).textContent = plata(suma() + (zona()?.costo || 0));
  };
  dlg.addEventListener('click', e => { const q = e.target.closest('[data-q]'), t = e.target.closest('[data-tipo]'); if (q) { const i = carrito[q.dataset.k]; cambiar(i.p, i.m, Number(q.dataset.q)); ver(); } if (t) { tipo = t.dataset.tipo; ver(); } });
  dlg.addEventListener('input', e => { if (e.target.dataset.nota) { carrito[e.target.dataset.nota].nota = e.target.value; guardarLocal(K_CARRITO, carrito); } if (e.target.name === 'zona') ver(); });
  dlg.addEventListener('close', pintar);
  f.addEventListener('submit', e => {
    e.preventDefault(); const x = Object.fromEntries(new FormData(f)); guardarLocal(K_DATOS, { ...x, tipo, nota: undefined });
    ocupado($('.pri', f), async () => {
      const firma = JSON.stringify([x, tipo, carrito]); if (enviando?.firma !== firma) enviando = { firma, id: idNuevo() }; // reintentar no duplica
      const lineas = carrito.map(i => `• ${num(i.q)} × ${i.m ? '½ ' : ''}${plato(i.p).nombre}${i.nota ? ' (' + i.nota + ')' : ''}`).join('\n');
      let r; try { r = await llamar('pedir', { negocio: NEG, id: enviando.id, ...x, tipo, items: carrito, subtotalVisto: suma() }); } catch (err) { if (/precios|agot|menú|alcanza|cerrado/i.test(err.message)) { await cargar(); if (carrito.length) ver(); else dlg.close(); } throw err; }
      const ped = { id: enviando.id, numero: r.numero, total: r.total, tipo, medio: x.medio, alias: r.alias, cuando: Date.now(), texto: `¡Hola! Hice el pedido #${r.numero} por la web.\n${lineas}\nTotal: ${plata(r.total)}\n${tipo === 'envio' ? 'Envío a ' + x.direccion : 'Paso a buscarlo'}\nA nombre de ${x.nombre}` };
      guardarLocal(K_PEDIDO, ped); carrito = []; guardarLocal(K_CARRITO, null); enviando = null; dlg.close(); seguir(ped);
    });
  });
  ver();
}
function seguir(p) {
  const d = abrirDialogo(`<button class="x" data-cerrar aria-label="Cerrar">×</button><h2>Pedido #${esc(p.numero)} enviado</h2><p>Total: <b class="num">${plata(p.total)}</b></p>${p.medio === 'transferencia' && p.alias ? `<p>Alias para transferir: <b>${esc(p.alias)}</b></p>` : ''}<ul class="seguir" aria-live="polite"></ul>${M.config.whatsapp ? `<button class="ancho" data-wa>Avisar también por WhatsApp</button>` : ''}`);
  const pasos = p.tipo === 'envio' ? [['nuevo', 'Recibido, falta que el local lo acepte'], ['preparando', 'En preparación'], ['camino', 'En camino'], ['entregado', 'Entregado']] : [['nuevo', 'Recibido, falta que el local lo acepte'], ['preparando', 'En preparación'], ['listo', 'Listo para retirar'], ['entregado', 'Entregado']];
  const ver = e => { if (e === 'cancelado') { $('.seguir', d).innerHTML = '<li class="hecho">El local canceló este pedido</li>'; return; } let k = pasos.findIndex(x => x[0] === e); if (k < 0) k = 1; $('.seguir', d).innerHTML = pasos.map((x, i) => `<li class="${i <= k ? 'hecho' : ''}">${x[1]}</li>`).join(''); };
  const mirar = async () => { try { ver((await llamar('seguimiento', { negocio: NEG, id: p.id })).estado); } catch (e) { /* se reintenta solo */ } };
  ver('nuevo'); mirar(); const t = setInterval(() => document.hidden || mirar(), 30000); d.addEventListener('close', () => { clearInterval(t); pintar(); });
  $('[data-wa]', d)?.addEventListener('click', () => open(`https://wa.me/${M.config.whatsapp}?text=${encodeURIComponent(p.texto)}`, '_blank', 'noopener'));
}
$('#app').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
  if (x.mas || x.menos) { cambiar(x.mas || x.menos, Number(x.m), x.mas ? 1 : -1); pintar(); }
  if (x.ir) $('#c-' + x.ir).scrollIntoView(); if ('ver' in x) verPedido(); if ('seguir' in x) seguir(leerLocal(K_PEDIDO));
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && M) cargar(); });
setInterval(() => { if (!document.hidden && M) cargar(); }, 120000);
if (NEG) cargar(true); else $('#app').innerHTML = '<div class="vacio"><h2>Falta el nombre del local en el link</h2><p>Pedile al local el link completo de su menú.</p></div>';
