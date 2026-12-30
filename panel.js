'use strict';
let NEG = (PARAM.get('n') || (ES_DEMO ? 'demo' : leerLocal('rot_ultimo') || '')).toLowerCase();
const K_SES = () => 'rot_sesion_' + (ES_DEMO ? 'demo_' : '') + NEG;
let sesion = NEG ? leerLocal(K_SES()) : null, D = null, vista = 'inicio', columna = '', filtro = '', catVenta = '', sonados = null, reloj = 0, resumen = null, rango = null, leyendo = null;
const ventaVacia = () => ({ id: idNuevo(), items: [], tipo: 'mostrador', cliente: '', telefono: '', direccion: '', zona: '', nota: '', descuento: 0, clienteId: '', editando: null });
let V = ventaVacia();
const dueno = () => D.rol === 'dueno', cfg = k => D.config[k] || '';
const de = (l, id) => D[l].find(x => x.id === id);
const hora = f => String(f).slice(11, 16), fecha = f => f ? String(f).slice(8, 10) + '/' + String(f).slice(5, 7) : '';
const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date());
const receta = p => { try { return JSON.parse(p.receta || '[]'); } catch (e) { return []; } };
const sinStock = p => cfg('agotarSinStock') === 'si' && receta(p).some(r => { const i = de('insumos', r.i); return i && i.stock + 1e-9 < r.c * (p.media ? .5 : p.modo === 'kg' ? .25 : 1); });
const alcanza = p => { const r = receta(p).filter(x => de('insumos', x.i)); return r.length ? Math.max(0, Math.min(...r.map(x => Math.floor(de('insumos', x.i).stock / x.c + 1e-6)))) : null; };
const txtAlcanza = p => { const n = alcanza(p); return n === null ? '' : `<span class="alcanza ${n < 4 ? 'poco' : ''}">Alcanza para ${num(n)}${p.modo === 'kg' ? ' kg' : ''}</span>`; };
const pocos = () => D.insumos.filter(i => i.stock <= i.minimo);
const urlTele = () => baseUrl() + 'tele.html?n=' + NEG + (PARAM.get('demo') ? '&demo=1' : '');
const ESTADO = { nuevo: 'Nuevo', preparando: 'En preparación', listo: 'Listo', camino: 'En delivery', entregado: 'Entregado', cancelado: 'Cancelado' };
const TIPO = { mostrador: 'Mostrador', retiro: 'Retira', envio: 'Envío' };
const VISTAS = [['inicio', 'Inicio'], ['pedidos', 'Pedidos'], ['delivery', 'Delivery'], ['vender', 'Vender'], ['menu', 'Menú'], ['insumos', 'Stock'], ['caja', 'Caja'], ['clientes', 'Clientes'], ['ventas', 'Ventas', '', 1], ['zonas', 'Zonas de envío', '', 1], ['qr', 'Tele y QR'], ['ajustes', 'Ajustes']];
const ABAJO = ['inicio', 'pedidos', 'delivery', 'vender'];
const ICO = {
  inicio: 'M3 11 12 4l9 7M5 10v10h5v-6h4v6h5V10', pedidos: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', vender: 'M3 4h2l2.5 11h10L20 7H6M9 20h.01M17 20h.01', menu: 'M7 3v7a2 2 0 0 0 4 0V3M9 12v9M16 3c-2 2-2.500 5-2.500 9H17V3zM17 12v9', insumos: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  caja: 'M3 7h18v11H3zM12 15a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5M6 10v5M18 10v5', clientes: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M3 20c0-4 2.500-6 6-6s6 2 6 6M16 4.500a3.500 3.500 0 0 1 0 6M18 14.500c2 .8 3 2.700 3 5.500', ventas: 'M4 20V10M10 20V4M16 20v-7M21 20H3', delivery: 'M2 6h12v10H2zM14 10h4l3 3v3h-7M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4M17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4', zonas: 'M12 21s7-6.5 7-11.5a7 7 0 0 0-14 0C5 14.5 12 21 12 21M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5', qr: 'M3 5h18v11H3zM8 20h8M12 16v4', ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5M9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5',
  camara: 'M4 8h4l2-3h4l2 3h4v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7',
  mas: 'M5 12h.01M12 12h.01M19 12h.01', salir: 'M14 4H5v16h9M10 12h11M17 8l4 4-4 4', sumar: 'M12 5v14M5 12h14', lista: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', lapiz: 'M4 20h4L19 9l-4-4L4 16z', subir: 'M12 20V5M6 11l6-6 6 6', bolsa: 'M5 8h14l-1 13H6zM9 8a3 3 0 0 1 6 0', gasto: 'M12 4v15M6 13l6 6 6-6', contar: 'M5 12l4 4L19 6', reloj: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2'
};
const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[n] || ICO.mas}"/></svg>`;
const baseUrl = () => location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
const urlMenu = carta => baseUrl() + 'menu.html?n=' + NEG + (carta ? '&carta=1' : '') + (PARAM.get('demo') ? '&demo=1' : '');
const api = (accion, d) => llamar(accion, { pase: sesion?.pase, ...d });

window.alVencer = () => { sesion = null; D = null; guardarLocal(K_SES(), null); clearInterval(reloj); $$('dialog').forEach(d => d.close()); entrada(); };
function entrada() {
  $('#app').innerHTML = `<div class="entrada"><div class="tapa" aria-hidden="true"></div><form><h1>Entrá a tu local</h1><p class="nota" style="margin:.3rem 0 1.4rem">Pedidos, menú, stock y caja en un solo lugar.</p>
  <label ${PARAM.get('n') || ES_DEMO ? 'hidden' : ''}>Código del negocio <small>(está en tu link)</small><input name="negocio" required value="${esc(NEG)}" autocapitalize="none"></label>
  <label>Usuario <small>(vacío si sos el dueño)</small><input name="usuario" autocomplete="username" autocapitalize="none"></label><label>Clave<input name="clave" type="password" required autocomplete="current-password" ${ES_DEMO ? 'value="demo1234"' : ''}></label><button class="pri ancho">Entrar</button>${ES_DEMO ? '<p class="nota" style="margin-top:.8rem">Dueño: demo1234. Empleada: Lucía / lucia1234.</p>' : ''}</form></div>`;
  if (NEG) llamar('menu', { negocio: NEG }).then(m => { const t = $('.tapa'); if (!t) return; aplicarMarca(m.config); t.innerHTML = m.config.logo ? `<img data-foto="${m.config.logo}" alt="">` : `<b class="cond">${esc(m.config.nombre)}</b>`; ponerFotos(NEG, t); }).catch(() => {});
  $('form').onsubmit = e => { e.preventDefault(); const x = Object.fromEntries(new FormData(e.target)); ocupado($('.pri', e.target), async () => { NEG = x.negocio.trim().toLowerCase(); const r = await llamar('entrar', x); sesion = { pase: r.pase, rol: r.rol }; guardarLocal(K_SES(), sesion); if (!ES_DEMO) guardarLocal('rot_ultimo', NEG); vista = 'inicio'; await arrancar(); }); };
}
async function arrancar() {
  if (!sesion) return entrada();
  try { await leer(true); } catch (e) { if (e.sesion) return alVencer(); $('#app').innerHTML = `<div class="vacio"><h2>No pudimos cargar tus datos</h2><p>${esc(e.message)}</p><br><button onclick="arrancar()">Reintentar</button></div>`; return; }
  clearInterval(reloj); reloj = setInterval(() => { if (!document.hidden) leer().catch(e => e.sesion && alVencer()); }, 20000);
}
async function leer(forzar) {
  if (leyendo && !forzar) return leyendo; const mio = sesion?.pase;
  leyendo = (async () => {
    const r = await api('leer', { version: forzar ? '' : D?.version }); if (r.igual || sesion?.pase !== mio) return;
    D = r; aplicarMarca(D.config); document.title = cfg('nombre');
    const nuevos = D.pedidos.filter(p => p.estado === 'nuevo').map(p => p.id); if (sonados && nuevos.some(i => !sonados.includes(i))) { sonar(); avisar('Entró un pedido por la web'); } sonados = nuevos;
    const escribe = document.activeElement?.closest('main') && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (forzar || (!$('dialog') && !escribe)) pintar(); else if ($('.panel')) menuLado();
  })().finally(() => leyendo = null);
  return leyendo;
}
let audio; document.addEventListener('pointerdown', () => { try { audio = audio || new AudioContext(); if (audio.state === 'suspended') audio.resume(); } catch (e) { /* sin sonido */ } });
function sonar() { if (!audio) return; [0, .22, .44].forEach((t, i) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = [660, 880, 1100][i]; g.gain.setValueAtTime(.25, audio.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + t + .2); o.connect(g).connect(audio.destination); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + .2); }); }
const hacer = (boton, accion, datos, dicho) => ocupado(boton, async () => { const r = await api(accion, datos); await leer(true); if (dicho) avisar(dicho); return r; });

/* ---------- Estructura ---------- */
const visibles = () => VISTAS.filter(v => !v[3] || dueno());
function menuLado() {
  const n = D.pedidos.filter(p => p.estado === 'nuevo').length, p = pocos().length, enCalle = D.pedidos.filter(x => x.estado === 'camino').length, g = v => v === 'delivery' && enCalle ? `<span class="globo">${enCalle}</span>` : v === 'pedidos' && n ? `<span class="globo">${n}</span>` : v === 'insumos' && p ? `<span class="globo" title="Queda poco">${p}</span>` : '';
  const b = v => `<button data-vista="${v[0]}" class="${vista === v[0] ? 'si' : ''}" ${vista === v[0] ? 'aria-current="page"' : ''}>${ico(v[0])}<span>${v[1]}</span>${g(v[0])}</button>`;
  $('.lado').innerHTML = `<div class="marca-lado">${cfg('logo') ? `<img data-foto="${cfg('logo')}" alt="">` : `<span class="inicial">${esc(cfg('nombre').charAt(0).toUpperCase())}</span>`}<h2>${esc(cfg('nombre'))}</h2></div>` + visibles().map(b).join('') + `<button data-h="salir" class="fin">${ico('salir')}<span>Salir</span></button>`;
  const abajo = visibles().filter(v => ABAJO.includes(v[0])), otra = !abajo.some(v => v[0] === vista);
  $('.abajo').innerHTML = abajo.map(b).join('') + `<button data-h="mas" class="${otra ? 'si' : ''}">${ico('mas')}<span>Más</span>${p ? '<span class="globo punto"></span>' : ''}</button>`; ponerFotos(NEG, $('.lado'));
  document.title = (n ? `(${n}) ` : '') + cfg('nombre');
}
function pintar() {
  if (!$('.panel')) $('#app').innerHTML = `${ES_DEMO ? '<div class="cinta-demo">Demostración: los datos quedan solo en este navegador</div>' : ''}<div class="panel"><nav class="lado" aria-label="Secciones"></nav><main></main></div><nav class="abajo" aria-label="Secciones"></nav>`;
  menuLado(); const y = scrollY; $('main').className = ''; $('main').innerHTML = (D.servidor ? '' : '<p class="recado" style="margin-bottom:1rem;border-radius:8px">Falta actualizar el script de Google. Hasta entonces, la carga rápida, las compras y los estilos no se guardan.</p>') + PANTALLAS[vista](); ponerFotos(NEG); scrollTo({ top: y, behavior: 'instant' });
}
const titulo = (t, b = '') => `<div class="titulo"><h1>${t}</h1><div class="fila">${b}</div></div>`;
const boton = (h, t, clase = '', extra = '') => `<button data-h="${h}" class="${clase}" ${extra}>${t}</button>`;
const botonI = (h, i, t, clase = '') => `<button data-h="${h}" class="con-ico ${clase}">${ico(i)}<span>${t}</span></button>`;
const llave = (si, datos, t) => `<button class="llave ${si ? 'si' : ''}" role="switch" aria-checked="${!!si}" ${datos}><i></i><span>${t}</span></button>`;
const minutos = f => Math.max(0, Math.round((Date.now() - Date.parse(f.slice(0, 19).replace(' ', 'T') + '-03:00')) / 60000));
const espera = p => { const m = minutos(p.fecha); return `<span class="espera ${m >= 40 ? 'tarde' : m >= 20 ? 'ojo' : ''}">${ico('reloj')}${m < 60 ? m + ' min' : m < 1440 ? Math.floor(m / 60) + ' h ' + m % 60 + ' min' : fecha(p.fecha)}</span>`; };

function siguiente(p) { return p.estado === 'nuevo' ? ['preparando', 'Aceptar'] : p.estado === 'preparando' ? (p.tipo === 'mostrador' ? ['entregado', 'Entregar'] : ['listo', 'Está listo']) : p.estado === 'listo' && p.tipo === 'envio' ? ['camino', 'Salió'] : ['entregado', 'Entregado']; }
const itemTxt = i => `${num(i.q)}${i.u === 'kg' && !i.m ? ' kg' : ' ×'} ${i.m ? '½ ' : ''}${i.u === 'docena' ? 'doc. ' : ''}${i.n}`;
function domicilio(p) {
  const d = partirDir(p.direccion), tel = p.telefono.replace(/[^\d+]/g, '');
  return `<div class="domi">${ico('delivery')}<div><b>${esc(d.calle)}</b>${d.piso ? `<span>Piso y depto: <b>${esc(d.piso)}</b></span>` : ''}${d.entre ? `<span>Entre ${esc(d.entre)}</span>` : ''}${d.ref ? `<span>${esc(d.ref)}</span>` : ''}${p.zona ? `<span class="nota">${esc(p.zona)}</span>` : ''}${p.estado === 'camino' ? `<span class="fila"><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.calle)}" target="_blank" rel="noopener">Ver mapa</a>${tel ? `<a href="tel:${esc(tel)}">Llamar</a>` : ''}</span>` : ''}</div></div>`;
}
function tarjetaPedido(p) {
  const s = siguiente(p), fin = ['entregado', 'cancelado'].includes(p.estado);
  return `<article class="ped ${p.estado}"><header><b class="cond">#${p.numero}</b><div><strong>${esc(p.cliente || TIPO[p.tipo])}</strong><span class="nota">${TIPO[p.tipo]}${p.origen === 'web' ? ' · Pidió por la web' : ''}</span></div>${espera(p)}</header>
  <ul>${p.items.map(i => `<li><b>${num(i.q)}${i.u === 'kg' && !i.m ? ' kg' : ''}</b><span>${i.m ? '½ ' : ''}${i.u === 'docena' ? 'doc. ' : ''}${esc(i.n)}${i.nota ? `<i>${esc(i.nota)}</i>` : ''}</span></li>`).join('')}</ul>${p.nota ? `<p class="aclara">${esc(p.nota)}</p>` : ''}
  ${p.direccion ? domicilio(p) : ''}
  <div class="plata">${p.estado === 'camino' ? llave(p.pagado, `data-pago="${p.id}"`, p.pagado ? 'Pagado · ' + MEDIO[p.medio] : 'Falta pagar') : `<span class="sello ${p.pagado ? 'ok' : 'no'}">${p.pagado ? 'Cobrado · ' + MEDIO[p.medio] : 'Falta cobrar'}</span>`}<b class="cond num">${plata(p.total)}</b></div>
  <footer>${fin ? '' : `<button class="pri" data-estado="${s[0]}" data-id="${p.id}">${s[1]}</button>`}${!p.pagado && !['nuevo', 'cancelado', 'camino'].includes(p.estado) ? `<button class="${fin ? 'pri' : ''}" data-cobrar="${p.id}">Cobrar</button>` : ''}<button data-pedido="${p.id}" aria-label="Más opciones del pedido ${p.numero}">${ico('mas')}</button></footer></article>`;
}
const PANTALLAS = {
  inicio() {
    const h = hoy(), l = D.pedidos.filter(p => p.fecha.startsWith(h) && !['nuevo', 'cancelado'].includes(p.estado)), total = l.reduce((t, p) => t + p.total, 0), cu = e => D.pedidos.filter(p => e.includes(p.estado)).length, platos = {};
    l.forEach(p => p.items.forEach(i => { const k = i.n; platos[k] = platos[k] || { q: 0, i }; platos[k].q += i.q * (i.m ? .5 : 1); }));
    const top = Object.entries(platos).sort((a, b) => b[1].q - a[1].q).slice(0, 5), max = top.length ? top[0][1].q : 1, faltan = pocos(), pl = D.platos.filter(p => !p.oculto && alcanza(p) !== null && alcanza(p) < 6).sort((a, b) => alcanza(a) - alcanza(b)).slice(0, 6), dia = new Date().toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', weekday: 'long', day: 'numeric', month: 'long' });
    return `<div class="titulo"><div><p class="nota dia">${esc(dia)}</p><h1>${esc(cfg('nombre'))}</h1></div>${dueno() ? llave(cfg('pedidosWeb') === 'si', 'data-web', cfg('pedidosWeb') === 'si' ? 'Recibiendo pedidos web' : 'Pedidos web pausados') : ''}</div>
    ${dueno() ? `<div class="portada"><button class="hoy" data-vista="ventas"><span>Vendiste hoy</span><b class="cond num">${plata(total)}</b><span>${l.length} ${l.length === 1 ? 'pedido' : 'pedidos'}${l.length ? ' · ' + plata(total / l.length) + ' en promedio' : ''}</span></button><button class="efe" data-vista="caja"><span>Efectivo en caja</span><b class="cond num">${plata(D.caja.esperado)}</b><span>${D.caja.desde ? 'Último cierre ' + fecha(D.caja.desde) + ' ' + hora(D.caja.desde) : 'Sin cierres todavía'}</span></button></div>` : ''}
    <div class="estados"><button data-col="nuevo" class="${cu(['nuevo']) ? 'alerta' : ''}"><b class="cond">${cu(['nuevo'])}</b><span>Nuevos</span></button><button data-col="preparando"><b class="cond">${cu(['preparando'])}</b><span>En cocina</span></button><button data-col="listo"><b class="cond">${cu(['listo'])}</b><span>Listos</span></button><button data-vista="delivery"><b class="cond">${cu(['camino'])}</b><span>Delivery</span></button></div>
    <div class="accesos">${botonI('nuevaVenta', 'vender', 'Vender', 'pri')}${botonI('comprar', 'bolsa', 'Cargar compra')}${dueno() ? botonI('catalogo', 'menu', 'Elegir comidas') + botonI('gasto', 'gasto', 'Anotar gasto') : botonI('cliente', 'sumar', 'Nuevo cliente') + botonI('cerrarCaja', 'caja', 'Cerrar caja')}</div>
    <div class="mitades"><section class="tarjeta"><h2>Lo que más salió hoy</h2>${top.map(([n, x]) => `<div class="tope"><div><span>${esc(n)}</span><div class="barra" style="width:${Math.max(4, x.q / max * 100)}%"></div></div><b class="cond">${num(x.q)}</b></div>`).join('') || '<p class="nota">Cuando vendas algo, lo vas a ver acá.</p>'}</section>
    <section class="tarjeta"><div class="fila entre"><h2>Se está por terminar</h2><button class="link" data-vista="insumos">Ver stock</button></div>${pl.map(p => `<div class="tope">${imagen(p, 'mini')}<div><span>${esc(p.nombre)}</span></div><b class="cond ${alcanza(p) < 1 ? 'rojo' : ''}">${alcanza(p) < 1 ? 'No hay' : 'Quedan ' + num(alcanza(p))}</b></div>`).join('')}${!pl.length ? faltan.map(i => `<div class="tope"><div><span>${esc(i.nombre)}</span></div><b class="cond rojo">${num(i.stock)} ${esc(i.unidad)}</b></div>`).join('') || '<p class="nota">Tenés stock de todo.</p>' : ''}</section></div>`;
  },
  pedidos() {
    const l = [...D.pedidos].sort((a, b) => a.fecha < b.fecha ? -1 : 1), act = e => l.filter(p => e.includes(p.estado)), fin = act(['entregado', 'cancelado']).reverse();
    const cols = [['nuevo', 'Nuevos', act(['nuevo']), 'Los pedidos de la web entran acá y suena un aviso.'], ['preparando', 'En cocina', act(['preparando']), 'No hay nada en preparación.'], ['listo', 'Listos', act(['listo']), 'Nada para entregar.']], deben = fin.filter(p => p.estado === 'entregado' && !p.pagado);
    if (deben.length) cols.push(['debe', 'Sin cobrar', deben, '']);
    const ver = cols.some(c => c[0] === columna) ? columna : (cols.find(c => c[2].length) || cols[0])[0];
    return titulo('Pedidos', botonI('nuevaVenta', 'sumar', 'Nuevo pedido', 'pri')) + `<div class="solapas">${cols.map(c => `<button data-col="${c[0]}" class="${ver === c[0] ? 'si' : ''}" aria-pressed="${ver === c[0]}">${c[1]} <b>${c[2].length}</b></button>`).join('')}</div>
      <div class="tablero" style="--n:${cols.length}">${cols.map(c => `<section class="col ${c[0]} ${ver === c[0] ? 'ver' : ''}"><h2>${c[1]} <b>${c[2].length}</b></h2>${c[2].map(tarjetaPedido).join('') || `<p class="nota hueco">${c[3]}</p>`}</section>`).join('')}</div>
      <h2 class="sub">Terminados</h2><div class="lista">${fin.filter(p => p.pagado || p.estado === 'cancelado').slice(0, 40).map(filaPedido).join('') || '<p class="vacio">Todavía no hay pedidos terminados.</p>'}</div>`;
  },
  delivery() {
    const l = D.pedidos.filter(p => p.estado === 'camino').sort((a, b) => a.fecha < b.fecha ? -1 : 1), debe = l.filter(p => !p.pagado), ok = l.filter(p => p.pagado), g = (t, x) => x.length ? `<h2 class="sub">${t} (${x.length})</h2><div class="reparto">${x.map(tarjetaPedido).join('')}</div>` : '';
    return titulo('Delivery') + (l.length ? `<div class="portada"><div class="hoy"><span>Falta cobrar en la calle</span><b class="cond num">${plata(debe.reduce((t, p) => t + p.total, 0))}</b><span>${debe.length} ${debe.length === 1 ? 'pedido' : 'pedidos'} sin pagar</span></div><div class="efe"><span>En la calle</span><b class="cond num">${l.length}</b><span>${ok.length} ya ${ok.length === 1 ? 'pagado' : 'pagados'}</span></div></div>` + g('Falta pagar', debe) + g('Ya pagaron', ok) : '<div class="tarjeta vacio">No hay pedidos en la calle. Cuando tocás «Salió» en un envío, pasa acá.</div>');
  },
  vender() {
    const f = filtro.toLowerCase(), l = D.platos.filter(p => !p.oculto && (!catVenta || p.categoria === catVenta) && (!f || p.nombre.toLowerCase().includes(f)));
    setTimeout(() => $('main').classList.toggle('con-barra', V.items.length > 0));
    return titulo(V.editando ? 'Cambiar pedido #' + V.editando.numero : 'Vender', botonI('libre', 'sumar', 'Otro producto') + (V.items.length || V.editando ? boton('vaciar', V.editando ? 'No cambiar' : 'Vaciar') : '')) +
      `<div class="venta"><div><input class="campo" id="buscar" type="search" placeholder="Buscar plato" aria-label="Buscar plato" value="${esc(filtro)}" style="margin-bottom:.6rem"><div class="chips"><button data-cat="" class="${catVenta ? '' : 'si'}">Todo</button>${D.categorias.map(c => `<button data-cat="${c.id}" class="${catVenta === c.id ? 'si' : ''}">${esc(c.nombre)}</button>`).join('')}</div>
      <div class="grilla">${l.map(p => { const a = p.agotado || sinStock(p); return `<button data-sumar="${p.id}" class="${a ? 'apagado' : ''}">${imagen(p)}<span>${esc(p.nombre)}</span><span>${a ? '<span class="sello no">Agotado</span> ' : ''}<b class="num cond">${plata(p.promo || p.precio)}</b>${p.modo === 'unidad' ? '' : ' <small class="nota">' + MODO[p.modo] + '</small>'}</span></button>`; }).join('') || `<p class="vacio">${D.platos.length ? 'No hay platos con ese nombre.' : 'Cargá tus platos en «Menú».'}</p>`}</div></div>
      <aside class="tarjeta" id="cuenta">${cuenta()}</aside></div>${V.items.length ? `<button class="pri barra-venta" data-h="irCuenta"><span>Ver cuenta</span><span class="num">${plata(totalVenta())}</span></button>` : ''}`;
  },
  menu() {
    const f = llano(filtro), sinF = D.platos.filter(p => !p.foto).length, hay = p => (!catVenta || (catVenta === 'sinfoto' ? !p.foto : p.categoria === catVenta)) && (!f || llano(p.nombre).includes(f));
    return titulo('Menú', dueno() ? botonI('catalogo', 'menu', 'Elegir comidas', 'pri') : '') +
      (dueno() ? `<div class="herramientas">${botonI('plato', 'sumar', 'Plato propio')}${botonI('rapida', 'lista', 'Pegar una lista')}${botonI('planilla', 'lapiz', 'Editar todos')}${botonI('aumentar', 'subir', 'Aumentar precios')}${botonI('categorias', 'menu', 'Categorías')}</div>` : '') +
      `<input class="campo" id="buscar" type="search" placeholder="Buscar plato" aria-label="Buscar plato" value="${esc(filtro)}" style="margin-bottom:.6rem"><div class="chips"><button data-cat="" class="${catVenta ? '' : 'si'}">Todo</button>${sinF && dueno() ? `<button data-cat="sinfoto" class="${catVenta === 'sinfoto' ? 'si' : ''}">Sin foto (${sinF})</button>` : ''}${D.categorias.map(c => `<button data-cat="${c.id}" class="${catVenta === c.id ? 'si' : ''}">${esc(c.nombre)}</button>`).join('')}</div>` +
      (D.categorias.map(c => { const l = D.platos.filter(p => p.categoria === c.id && hay(p)); return l.length ? `<h2 class="sub">${esc(c.nombre)}</h2><div class="platos">${l.map(p => { const no = p.agotado || sinStock(p); return `<article class="pla ${p.oculto ? 'apagado' : ''} ${no ? 'sin' : ''}">${p.foto || !dueno() ? `<button class="tapa-p ${p.foto ? '' : 'vacia'}" ${dueno() ? `data-plato="${p.id}"` : 'disabled'} aria-label="Editar ${esc(p.nombre)}">${imagen(p)}${p.destacado ? '<span class="sello am">Destacado</span>' : ''}</button>` : `<label class="tapa-p subir">${ico('camara')}<span>Subir foto</span>${p.destacado ? '<b class="sello am">Destacado</b>' : ''}<input type="file" accept="image/*" data-subir="${p.id}" aria-label="Subir foto de ${esc(p.nombre)}"></label>`}<div class="cu"><h3>${esc(p.nombre)}</h3><p class="cond num pre">${p.promo ? `<s>${plata(p.precio)}</s>${plata(p.promo)}` : plata(p.precio)} <small>${p.modo === 'unidad' ? '' : MODO[p.modo]}</small></p><p class="nota">${p.media ? `½ ${plata(p.media)}` : ''}${p.media && alcanza(p) !== null ? ' · ' : ''}${txtAlcanza(p)}${p.oculto ? ' <span class="sello">Oculto</span>' : ''}</p>${dueno() ? `<button class="link ed" data-plato="${p.id}">Editar</button>` : ''}${llave(!p.agotado, `data-agotar="${p.id}"`, p.agotado ? 'Agotado' : sinStock(p) ? 'Sin insumos' : 'Disponible')}</div></article>`; }).join('')}</div>` : ''; }).join('') || (f || catVenta ? '<div class="tarjeta vacio">No hay platos para mostrar.</div>' : `<div class="tarjeta vacio"><h2>Armá tu menú tocando</h2><p>Elegí las comidas que vendés y ponéles el precio. Ya vienen con su categoría; las fotos las subís vos.</p><br>${dueno() ? botonI('catalogo', 'menu', 'Elegir comidas', 'pri') : ''}</div>`));
  },
  caja() {
    if (!dueno()) return titulo('Caja') + `<div class="tarjeta" style="max-width:460px"><p>Al terminar el turno, contá el efectivo y cerrá la caja. El dueño ve el resultado.</p><br>${boton('cerrarCaja', 'Cerrar caja', 'pri')}</div>`;
    const c = D.caja, f = (t, n, s = '') => `<tr><td>${t}</td><td class="d num">${s}${plata(n)}</td></tr>`;
    return titulo('Caja', botonI('gasto', 'gasto', 'Gasto o retiro') + botonI('cerrarCaja', 'contar', 'Cerrar caja', 'pri')) + `<div class="portada"><div class="hoy"><span>Efectivo que tiene que haber</span><b class="cond num">${plata(c.esperado)}</b><span>${c.desde ? `Desde el cierre del ${fecha(c.desde)} a las ${hora(c.desde)}` : 'Desde que empezaste a usar la app'}</span></div><div class="efe"><span>Transferencia, tarjeta y Mercado Pago</span><b class="cond num">${plata(c.otros)}</b><span>No está en la caja</span></div></div><div class="venta"><div><div class="tarjeta"><h2>De dónde sale</h2><table class="tabla">${f('Quedó en la caja', c.fondo)}${f('Ventas en efectivo', c.ventas, '+ ')}${f('Cobros de fiado', c.cobros, '+ ')}${c.aportes ? f('Plata que agregaste', c.aportes, '+ ') : ''}${f('Gastos, retiros y devoluciones', c.salidas, '− ')}</table></div><br>
      <h2 style="margin-bottom:.5rem">Cierres</h2><div class="lista">${D.cierres.map(x => `<div class="renglon"><div class="crece"><b>${fecha(x.fecha)} ${hora(x.fecha)}</b> · ${esc(x.usuario)}<br><span class="nota">Contó ${plata(x.contado)}, dejó ${plata(x.deja)}</span></div><span class="sello ${Math.abs(x.diferencia) < 1 ? 'ok' : 'no'}">${Math.abs(x.diferencia) < 1 ? 'Justo' : (x.diferencia > 0 ? 'Sobró ' : 'Faltó ') + plata(Math.abs(x.diferencia))}</span></div>`).join('') || '<p class="vacio">Todavía no cerraste la caja.</p>'}</div></div>
      <div><h2 style="margin-bottom:.5rem">Gastos y retiros</h2><div class="lista">${D.gastos.map(g => `<div class="renglon"><div class="crece">${esc(g.concepto)}<br><span class="nota">${fecha(g.fecha)} · ${{ gasto: 'Gasto', retiro: 'Retiro', aporte: 'Aporte', devolucion: 'Devolución' }[g.tipo]} · ${MEDIO[g.medio] || ''}</span></div><b class="num">${plata(g.monto)}</b></div>`).join('') || '<p class="vacio">Sin gastos cargados.</p>'}</div></div></div>`;
  },
  insumos() {
    const pl = D.platos.filter(p => !p.oculto && alcanza(p) !== null).sort((a, b) => alcanza(a) - alcanza(b)), pr = D.presentaciones || [];
    return titulo('Stock', botonI('comprar', 'bolsa', 'Cargar compra', 'pri') + (D.insumos.length ? botonI('contar', 'contar', 'Contar') : '') + (dueno() ? botonI('insumo', 'sumar', 'Nuevo insumo') : '')) + `<div class="venta"><div>
      <div class="insumos">${[...D.insumos].sort((a, b) => (a.stock > a.minimo) - (b.stock > b.minimo) || a.nombre.localeCompare(b.nombre)).map(i => { const poco = i.stock <= i.minimo, lleno = Math.max(3, Math.min(100, i.stock / Math.max(i.minimo * 4, i.stock, 1) * 100)); return `<article class="ins ${poco ? 'poco' : ''}"><div class="fila entre"><h3>${esc(i.nombre)}</h3>${poco ? '<span class="sello no">Queda poco</span>' : ''}</div><p><b class="cond num">${num(i.stock)}</b> <span class="nota">${esc(i.unidad)}</span></p><div class="nivel"><i style="width:${lleno}%"></i></div><div class="fila"><button data-mover="${i.id}">Se tiró</button>${dueno() ? `<button data-insumo="${i.id}">Editar</button>` : ''}</div></article>`; }).join('') || `<div class="vacio"><p>Tocá «Cargar compra» y escribí lo que compraste, por ejemplo «5 pata y muslo». Lo que no exista se crea solo.</p>${dueno() ? '<br>' + boton('ejemploPollo', 'Cargar pollo entero y sus piezas') : ''}</div>`}</div>
      ${dueno() ? `<div class="fila entre" style="margin-bottom:.5rem"><h2>Lo que compro armado</h2>${boton('presentacion', 'Agregar')}</div><p class="nota" style="margin-bottom:.6rem">Un pollo entero, un cajón o una bolsa: al comprarlo se suma lo que trae adentro.</p><div class="lista">${pr.map(x => `<button class="renglon" data-pres="${x.id}"><span class="crece"><b>${esc(x.nombre)}</b><br><span class="nota">Trae ${esc(aTexto(x.contenido, ', '))}</span></span></button>`).join('') || '<p class="vacio">Ejemplo: «Pollo entero» trae 2 pata y muslo y 2 pechugas.</p>'}</div>` : ''}</div>
      <div><h2 style="margin-bottom:.5rem">Para cuánto alcanza</h2><div class="lista">${pl.map(p => `<div class="renglon">${imagen(p, 'mini')}<span class="crece">${esc(p.nombre)}</span><span class="cond ${alcanza(p) < 4 ? 'alcanza poco' : ''}" style="font-size:1.4rem">${num(alcanza(p))}</span></div>`).join('') || '<p class="vacio">Editá un plato y poné qué lleva. Acá vas a ver cuántos podés vender.</p>'}</div>
      ${D.stock ? `<h2 style="margin-bottom:.5rem">Movimientos</h2><div class="lista">${D.stock.map(m => `<div class="renglon"><span class="crece"><b>${{ compra: 'Compra', conteo: 'Conteo', merma: 'Se tiró', ingreso: 'Entró' }[m.tipo] || ''}</b> ${esc(m.detalle)}<br><span class="nota">${fecha(m.fecha)} ${hora(m.fecha)} · ${esc(m.usuario)}</span></span></div>`).join('') || '<p class="vacio">Todavía no hay compras.</p>'}</div>` : ''}</div></div>`;
  },
  clientes() {
    const l = [...D.clientes].sort((a, b) => b.saldo - a.saldo || a.nombre.localeCompare(b.nombre)), t = l.reduce((s, c) => s + Math.max(0, c.saldo), 0);
    return titulo('Clientes', botonI('cliente', 'sumar', 'Nuevo cliente', 'pri')) + (t ? `<div class="portada una"><div class="hoy"><span>Te deben en total</span><b class="cond num">${plata(t)}</b></div></div>` : '') + `<div class="lista">${l.map(c => `<button class="renglon" data-cuenta="${c.id}"><span class="inicial">${esc(c.nombre.charAt(0).toUpperCase())}</span><span class="crece"><b>${esc(c.nombre)}</b><br><span class="nota">${esc([c.telefono, c.direccion].filter(Boolean).join(' · '))}</span></span>${c.saldo ? `<span class="sello ${c.saldo > 0 ? 'no' : 'ok'}">${c.saldo > 0 ? 'Debe ' : 'A favor '}${plata(Math.abs(c.saldo))}</span>` : ''}</button>`).join('') || '<p class="vacio">Cargá clientes para poder fiarles y completar sus datos de envío.</p>'}</div>`;
  },
  zonas: () => titulo('Zonas de envío', botonI('zona', 'sumar', 'Nueva zona', 'pri')) + (cfg('conEnvio') !== 'si' ? '<p class="recado" style="margin-bottom:.8rem;border-radius:8px">El menú web no ofrece envío. Activalo en Ajustes.</p>' : '') + `<div class="lista">${D.zonas.map(z => `<button class="renglon" data-zona="${z.id}"><span class="crece"><b>${esc(z.nombre)}</b>${z.minimo ? `<br><span class="nota">Pedido mínimo ${plata(z.minimo)}</span>` : ''}</span><b class="num">${z.costo ? plata(z.costo) : 'Sin cargo'}</b></button>`).join('') || '<p class="vacio">Cargá las zonas a las que llegás y cuánto cobrás en cada una.</p>'}</div>`,
  ventas() {
    if (!rango) { rango = { desde: hoy(), hasta: hoy() }; setTimeout(pedirResumen); }
    const r = resumen, m = r ? Math.max(1, ...Object.values(r.dias)) : 1;
    return titulo('Ventas') + `<div class="chips"><button data-rango="0">Hoy</button><button data-rango="1">Ayer</button><button data-rango="7">Últimos 7 días</button><button data-rango="mes">Este mes</button></div><div class="dos" style="max-width:420px"><label>Desde<input type="date" id="desde" value="${rango.desde}"></label><label>Hasta<input type="date" id="hasta" value="${rango.hasta}"></label></div>` +
      (!r ? '<p class="vacio">Calculando…</p>' : `<div class="cifras">${[['Vendido', plata(r.total)], ['Pedidos', num(r.cantidad)], ['Promedio por pedido', plata(r.cantidad ? r.total / r.cantidad : 0)], ['Gastos', plata(r.gastos)], ['Vendido menos gastos', plata(r.total - r.gastos)], ['Sin cobrar', plata(r.sinCobrar)]].map(x => `<div class="tarjeta">${x[0]}<b class="cond num">${x[1]}</b></div>`).join('')}</div>
      <div class="venta"><div>${Object.keys(r.dias).length > 1 ? `<div class="tarjeta"><h2>Por día</h2><table class="tabla">${Object.keys(r.dias).sort().map(d => `<tr><td>${fecha(d)}</td><td style="width:60%"><div class="barra" style="width:${r.dias[d] / m * 100}%"></div></td><td class="d num">${plata(r.dias[d])}</td></tr>`).join('')}</table></div><br>` : ''}<div class="tarjeta"><h2>Lo más vendido</h2><table class="tabla">${Object.entries(r.platos).sort((a, b) => b[1].total - a[1].total).slice(0, 25).map(([n, x]) => `<tr><td>${esc(n)}</td><td class="d num">${num(x.cantidad)}${x.u === 'kg' ? ' kg' : ''}</td><td class="d num">${plata(x.total)}</td></tr>`).join('') || '<tr><td>Sin ventas en estas fechas.</td></tr>'}</table></div></div>
      <div><div class="tarjeta"><h2>Cómo pagaron</h2><table class="tabla">${Object.entries(r.medios).map(([k, v]) => `<tr><td>${MEDIO[k]}</td><td class="d num">${plata(v)}</td></tr>`).join('') || '<tr><td>Sin cobros.</td></tr>'}</table><br><h2>Cómo se entregó</h2><table class="tabla">${Object.entries(r.tipos).map(([k, v]) => `<tr><td>${TIPO[k]}</td><td class="d num">${plata(v)}</td></tr>`).join('')}</table></div></div></div><br><h2 style="margin-bottom:.5rem">Pedidos</h2><div class="lista">${r.pedidos.map(filaPedido).join('') || '<p class="vacio">Sin pedidos.</p>'}</div>`);
  },
  qr() {
    const caja = (t, p, carta) => `<div class="tarjeta"><h2>${t}</h2><p class="nota" style="margin:.3rem 0 .9rem">${p}</p><div class="qr">${qrSvg(urlMenu(carta))}</div><div class="fila"><button class="pri" data-qr="${carta}">Imprimir</button><button data-copiar="${esc(urlMenu(carta))}">Copiar link</button><a href="${esc(urlMenu(carta))}" target="_blank">Abrir</a></div></div>`;
    return titulo('Tele, carta y QR') + `<div class="columnas"><div class="tarjeta"><h2>Pantalla para la tele</h2><p class="nota" style="margin:.3rem 0 .9rem">Abrí este link en el navegador de la tele, o en una compu o tablet conectada, y tocá «Pantalla completa». Muestra el menú completo en una sola pantalla, con tus fotos y los precios, y no muestra lo agotado. Se adapta sola a una tele acostada o parada.</p><div class="fila"><a href="${esc(urlTele())}" target="_blank"><button class="pri" type="button">Abrir pantalla</button></a><button data-copiar="${esc(urlTele())}">Copiar link</button></div><p class="nota" style="margin-top:.9rem">Lo que marques como «Destacado» en Menú sale en grande al costado (hasta dos). El texto se cambia en Ajustes.</p></div>${caja('Carta para el local', 'Para el mostrador o la vidriera. El cliente escanea y ve platos y precios.', 1)}${caja('Pedidos por la web', 'Para WhatsApp, Instagram o los volantes. El cliente ve los precios y hace el pedido.', '')}</div><p class="nota">Cuando cambiás un precio, la tele, la carta y el menú se actualizan solos. No hace falta reimprimir el QR.</p>`;
  },
  ajustes() {
    if (!dueno()) return titulo('Ajustes') + `<div class="tarjeta"><p>Entraste como <b>${esc(D.usuario)}</b>. Los ajustes los cambia el dueño.</p><br>${boton('salir', 'Salir')}</div>`;
    const h = JSON.parse(cfg('horarios') || '{}'), t = (k, l, a = '', x = '') => `<label>${l}${a ? ` <small>${a}</small>` : ''}<input name="${k}" value="${esc(cfg(k))}" ${x}></label>`, s = (k, l) => `<label class="check"><input type="checkbox" name="${k}" ${cfg(k) === 'si' ? 'checked' : ''}>${l}</label>`, md = cfg('medios').split(',');
    return titulo('Ajustes') + `<form id="ajustes"><div class="secciones"><section class="tarjeta"><h2>Tu local</h2>${t('nombre', 'Nombre', '', 'required maxlength="60"')}<div class="dos"><label>Color<input type="color" name="color" value="${esc(cfg('color'))}"></label><label>Logo<input type="file" id="logo" accept="image/*"></label></div>${cfg('logo') ? `<div class="fila" style="margin-bottom:.8rem"><img class="mini" data-foto="${cfg('logo')}" alt="Logo actual"><button type="button" class="link" data-h="sinLogo">Quitar logo</button></div>` : ''}${t('direccion', 'Dirección')}${t('whatsapp', 'WhatsApp', 'con código de país: 5491155550101', 'inputmode="tel"')}${t('instagram', 'Instagram')}${t('aviso', 'Cartel en el menú', 'ej.: Hoy locro')}
      </section><section class="tarjeta"><h2>Estilo</h2><div class="estilos">${[['cadena', 'Casera', '#ae2446', '#ffeedc', 'Arvo', 700], ['parrilla', 'Parrilla', '#16181a', '#ff9f1c', 'Oswald', 700], ['fresca', 'Fresca', '#ddefe3', '#0b7a4b', 'Figtree', 800], ...(D.servidor >= 4 ? [['clasica', 'Rojo', '#c81d25', '#ffc914', "'Lilita One'", 400]] : [])].map(e => `<label><input type="radio" name="estilo" value="${e[0]}" ${(cfg('estilo') || 'cadena') === e[0] ? 'checked' : ''}><span style="background:${e[2]};color:${e[3]};font-family:${e[4]};font-weight:${e[5]}">${e[1]}</span></label>`).join('')}</div>${s('usarColor', 'Usar mi color en vez del color del estilo')}
      </section><section class="tarjeta"><h2>Tele del local</h2>${t('teleTexto', 'Texto al pie', 'opcional', 'maxlength="100" placeholder="Escaneá y pedí desde tu celular"')}
      </section><section class="tarjeta"><h2>Pedidos por la web</h2>${s('pedidosWeb', 'Recibir pedidos por la web')}${s('retiro', 'El cliente puede pasar a buscar')}${s('conEnvio', 'Hacemos envíos')}${s('agotarSinStock', 'Mostrar agotado cuando faltan insumos')}${t('demora', 'Demora', 'ej.: 30 a 45 minutos')}<p style="font-weight:600">Formas de pago</p>${['efectivo', 'transferencia', 'mercadopago', 'tarjeta'].map(m => `<label class="check"><input type="checkbox" data-medio="${m}" ${md.includes(m) ? 'checked' : ''}>${MEDIO[m]}</label>`).join('')}${t('alias', 'Alias para transferencias')}
      </section><section class="tarjeta"><h2>Horarios</h2><p class="nota" style="margin-bottom:.6rem">Ejemplo: 11:00-15:00, 19:30-00:30. Dejá vacío el día que no abrís. Si no cargás ninguno, figura siempre abierto.</p>${['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((d, i) => `<label>${d}<input data-dia="${i + 1}" value="${esc(h[i + 1] || '')}"></label>`).join('')}
      </section><section class="tarjeta"><h2>Impresión</h2><label>Ancho del papel<select name="anchoTicket"><option value="80" ${cfg('anchoTicket') === '80' ? 'selected' : ''}>80 mm</option><option value="58" ${cfg('anchoTicket') === '58' ? 'selected' : ''}>58 mm</option></select></label>${s('comandaAuto', 'Abrir la comanda al tomar un pedido')}${t('pieTicket', 'Texto al pie del ticket')}</section></div><div class="guardar"><button class="pri">Guardar ajustes</button></div></form>
      <div class="secciones"><div class="tarjeta"><div class="fila entre"><h2>Empleados</h2>${boton('empleado', 'Agregar')}</div><p class="nota" style="margin:.4rem 0">Toman pedidos, cobran y marcan agotados. No ven ventas, gastos ni la caja.</p>${D.empleados.map(e => `<button class="renglon" data-empleado="${e.id}"><span class="crece">${esc(e.nombre)}</span></button>`).join('')}</div><div class="tarjeta fila">${boton('clave', 'Cambiar mi clave')}${boton('salir', 'Salir')}${ES_DEMO ? boton('reiniciar', 'Reiniciar demo') : ''}</div></div>`;
  }
};
const filaPedido = p => `<button class="renglon" data-pedido="${p.id}"><span class="crece"><b>#${p.numero} ${esc(p.cliente || TIPO[p.tipo])}</b><br><span class="nota">${fecha(p.fecha)} ${hora(p.fecha)} · ${ESTADO[p.estado]}${p.pagado ? ' · ' + MEDIO[p.medio] : p.estado === 'cancelado' ? '' : ' · Sin cobrar'}</span></span><b class="num">${p.estado === 'cancelado' ? '<s>' + plata(p.total) + '</s>' : plata(p.total)}</b></button>`;
async function pedirResumen() { const r0 = JSON.stringify(rango); resumen = null; if (vista === 'ventas') pintar(); try { const r = await api('resumen', rango); if (r0 === JSON.stringify(rango)) resumen = r; } catch (e) { avisar(e.message, true); if (e.sesion) return alVencer(); } if (vista === 'ventas') pintar(); }

/* ---------- Venta ---------- */
const precioItem = i => { if (i.libre || i.precio) return i.precio; const p = de('platos', i.p); return p ? (i.m ? p.media : (p.promo || p.precio)) : 0; };
const subVenta = () => V.items.reduce((t, i) => t + Math.round(precioItem(i) * i.q), 0);
const envioVenta = () => V.tipo !== 'envio' ? 0 : V.zona ? de('zonas', V.zona)?.costo || 0 : V.editando?.zona ? V.editando.envio : 0;
const totalVenta = () => subVenta() + envioVenta() - Math.min(subVenta(), Number(V.descuento) || 0);
function cuenta() {
  if (!V.items.length) return '<div class="vacio">Tocá un plato para empezar la cuenta.</div>';
  return `<h2>Cuenta</h2>${V.items.map((i, k) => `<div class="linea"><b>${i.m ? '½ ' : ''}${esc(i.n || de('platos', i.p)?.nombre)}</b><span class="num">${plata(precioItem(i) * i.q)}</span><div class="fila"><span class="pasos"><button data-q="-1" data-k="${k}" aria-label="Menos">−</button><span class="num">${num(i.q)}</span><button data-q="1" data-k="${k}" aria-label="Más">+</button></span><button class="link" data-nota="${k}">${i.nota ? esc(i.nota) : 'Aclaración'}</button></div></div>`).join('')}<br>
  <div class="seg">${Object.entries(TIPO).map(([k, t]) => `<button data-tipo="${k}" class="${V.tipo === k ? 'si' : ''}" aria-pressed="${V.tipo === k}">${t}</button>`).join('')}</div>
  <label>Cliente<input data-v="cliente" list="clientes" value="${esc(V.cliente)}" autocomplete="off" placeholder="${V.tipo === 'mostrador' ? 'Opcional' : 'Nombre'}"></label><datalist id="clientes">${D.clientes.map(c => `<option value="${esc(c.nombre)}">`).join('')}</datalist>
  ${V.tipo !== 'mostrador' ? `<label>Teléfono<input data-v="telefono" type="tel" value="${esc(V.telefono)}"></label>` : ''}${V.tipo === 'envio' ? `${camposDir(V.direccion, 'data-dir')}<label>Zona<select data-v="zona"><option value="">${V.editando?.zona ? esc(V.editando.zona) + ' · ' + plata(V.editando.envio) : 'Sin costo de envío'}</option>${D.zonas.map(z => `<option value="${z.id}" ${V.zona === z.id ? 'selected' : ''}>${esc(z.nombre)} · ${plata(z.costo)}</option>`).join('')}</select></label>` : ''}
  <div class="dos"><label>Descuento $<input data-v="descuento" type="number" min="0" inputmode="numeric" value="${V.descuento || ''}"></label><label>Nota<input data-v="nota" value="${esc(V.nota)}"></label></div>
  <div class="total cond"><span>Total</span><span class="num" id="totalV">${plata(totalVenta())}</span></div>
  ${V.editando ? boton('guardarCambio', 'Guardar cambios', 'pri ancho') : `${boton('cobrarVenta', 'Cobrar', 'pri ancho')}<br><br>${boton('tomarPedido', 'Tomar pedido y cobrar después', 'ancho')}`}`;
}
function sumar(id, m) {
  const p = de('platos', id); let i = V.items.find(x => x.p === id && !!x.m === !!m && !x.nota), viejo = V.editando?.items.find(x => x.p === id && !!x.m === !!m);
  const paso = p.modo === 'kg' && !m ? .25 : 1; if (i) i.q = Math.round((i.q + paso) * 1000) / 1000; else V.items.push({ p: id, n: p.nombre, m: m ? 1 : 0, q: p.modo === 'kg' && !m ? .5 : 1, nota: '', ...(viejo ? { precio: viejo.precio } : {}) }); pintar();
}
const faltaDir = () => { if (V.tipo !== 'envio' || partirDir(V.direccion).calle) return false; avisar('Falta la calle y el número del envío.', true); $('[data-dir=calle]')?.focus(); return true; };
const datosVenta = () => ({ id: V.id, items: V.items.map(i => i.libre ? i : { p: i.p, m: i.m, q: i.q, nota: i.nota }), tipo: V.tipo, cliente: V.cliente, telefono: V.telefono, direccion: V.direccion, zona: V.zona, nota: V.nota, descuento: V.descuento, clienteId: V.clienteId });
function pedirMedio(total, clienteId, f, extra = '') {
  const d = abrirDialogo(`<button class="x" data-cerrar aria-label="Cerrar">×</button><h2>Cobrar ${plata(total)}</h2><label>Con cuánto paga <small>(para el vuelto)</small><input type="number" id="paga" inputmode="numeric"></label><p id="vuelto" class="cond" style="font-size:1.4rem;min-height:1.8rem"></p>${extra}<div class="grilla">${Object.entries(MEDIO).map(([k, t]) => `<button data-m="${k}" style="min-height:60px">${t}</button>`).join('')}</div><div id="fiar" hidden><br><label>Cliente<select><option value="">Elegí a quién le fiás</option>${D.clientes.map(c => `<option value="${c.id}" ${c.id === clienteId ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></label><button class="pri ancho" data-m="fiado2">Anotar en su cuenta</button></div>`);
  $('#paga', d).oninput = e => { const v = e.target.value - total; $('#vuelto', d).textContent = e.target.value ? (v >= 0 ? 'Vuelto: ' + plata(v) : 'Faltan ' + plata(-v)) : ''; };
  d.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; let m = b.dataset.m; if (m === 'fiado') { $('#fiar', d).hidden = false; $('#fiar', d).scrollIntoView(); return; } let c = clienteId; if (m === 'fiado2') { m = 'fiado'; c = $('#fiar select', d).value; if (!c) return avisar('Elegí un cliente. Si no está, cargalo en Clientes.', true); } f(b, m, c, d); });
}
function terminarVenta(p, imprime) { V = ventaVacia(); filtro = ''; pintar(); if (imprime && cfg('comandaAuto') === 'si') imprimirTicket(p, true); }

/* ---------- Impresión ---------- */
function imprimir(html, pagina) {
  let s = $('#pagina'); if (!s) { s = document.createElement('style'); s.id = 'pagina'; document.head.append(s); } s.textContent = `@page{size:${pagina};margin:0}`;
  $('#impresion').innerHTML = html; setTimeout(() => print(), 60);
}
function imprimirTicket(p, cocina) {
  const a = cfg('anchoTicket') === '58' ? 58 : 80;
  imprimir(`<div class="ticket ${cocina ? 'cocina' : ''}" style="width:${a}mm">${cocina ? `<h1>#${p.numero} · ${TIPO[p.tipo].toUpperCase()}</h1>` : `<h1>${esc(cfg('nombre'))}</h1><p class="c">${esc(cfg('direccion'))}</p><p class="c">Pedido #${p.numero}</p>`}<p>${fecha(p.fecha)} ${hora(p.fecha)}${p.cliente ? ' · ' + esc(p.cliente) : ''}</p>${p.telefono ? `<p>Tel. ${esc(p.telefono)}</p>` : ''}${p.direccion ? `<p><b>${esc(p.direccion)}</b>${p.zona ? ' (' + esc(p.zona) + ')' : ''}</p>` : ''}<hr>${p.items.map(i => `<div class="it"><span>${esc(itemTxt(i))}</span>${cocina ? '' : `<span>${plata(i.precio * i.q)}</span>`}</div>${i.nota ? `<p class="n">» ${esc(i.nota)}</p>` : ''}`).join('')}<hr>${p.nota ? `<p><b>Nota: ${esc(p.nota)}</b></p>` : ''}${cocina ? '' : `${p.envio ? `<div class="it"><span>Envío</span><span>${plata(p.envio)}</span></div>` : ''}${p.descuento ? `<div class="it"><span>Descuento</span><span>−${plata(p.descuento)}</span></div>` : ''}<div class="it" style="font-size:20px;font-weight:700"><span>TOTAL</span><span>${plata(p.total)}</span></div><p>${p.pagado ? 'Pagado: ' + MEDIO[p.medio] : 'A PAGAR'}</p><hr><p class="c">${esc(cfg('pieTicket'))}</p><p class="c">No válido como factura</p>`}</div>`, `${a}mm ${Math.max(100, 70 + p.items.reduce((t, i) => t + 9 + (i.nota ? 7 : 0) + Math.floor(i.n.length / 18) * 7, 0) + (p.nota ? 14 : 0))}mm`);
}
function qrSvg(t) { const q = qrcode(0, 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 6, margin: 24, scalable: true }); }

/* ---------- Formularios ---------- */
function formulario(t, campos, alGuardar, borrar) {
  const d = abrirDialogo(`<button class="x" data-cerrar aria-label="Cerrar">×</button><h2>${t}</h2><form>${campos}<div class="fila"><button class="pri" style="flex:1">Guardar</button>${borrar ? '<button type="button" class="mal-b" data-borrar>Borrar</button>' : ''}</div></form>`), f = $('form', d);
  f.onsubmit = e => { e.preventDefault(); ocupado($('.pri', f), async () => { await alGuardar(Object.fromEntries(new FormData(f)), f, d); d.close(); await leer(true); avisar('Guardado'); }); };
  if (borrar) $('[data-borrar]', d).onclick = e => { const b = e.target; if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = 'Tocá otra vez para borrar'; return; } ocupado(b, async () => { await borrar(); d.close(); await leer(true); avisar('Borrado'); }); };
  return d;
}
const campo = (n, l, v = '', x = '', a = '') => `<label>${l}${a ? ` <small>${a}</small>` : ''}<input name="${n}" value="${esc(v)}" ${x}></label>`;
const NUM = 'type="number" min="0" step="any" inputmode="decimal"', PESOS = 'type="number" min="0" step="1" inputmode="numeric"';
const guardarX = (que, o) => async x => api('guardar', { que, datos: { ...x, id: o?.id } }), borrarX = (que, o) => o && (() => api('borrar', { que, id: o.id }));
async function achicar(archivo, max = 640) {
  let img; try { img = await createImageBitmap(archivo); } catch (e) { throw new Error('No se pudo leer esa imagen. Probá con una foto JPG o PNG.'); }
  for (let lado = max, q = .8; lado > 120; q > .5 ? q -= .1 : (lado *= .8, q = .75)) {
    const k = Math.min(1, lado / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); const u = c.toDataURL('image/jpeg', q); if (u.length < 48000) return u;
  }
  throw new Error('La imagen es muy grande. Probá con otra.');
}
/* ---------- Escribir insumos en texto: «5 pata y muslo», «2,5 kg papas» ---------- */
const raiz = t => llano(t).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(w => w && !['de', 'del', 'la', 'el', 'los', 'las'].includes(w)).map(w => w.length > 3 ? w.replace(/(es|s|e)$/, '') : w).join(' ');
const UNIDAD = { kg: 'kg', kgs: 'kg', kilo: 'kg', kilos: 'kg', g: 'g', gr: 'g', grs: 'g', gramos: 'g', l: 'litros', lt: 'litros', lts: 'litros', litro: 'litros', litros: 'litros', docena: 'docena', docenas: 'docena', u: 'unidad', unidad: 'unidad', unidades: 'unidad' };
function leerLinea(l, conPres) {
  l = l.replace(/^[\s•*·-]+/, '').trim(); if (!l) return null;
  const n = v => Number(v.replace(',', '.')); let c = 1, r = l, m;
  if ((m = l.match(/^(?:(\d+)\s*\/\s*(\d+)|(\d+(?:[.,]\d+)?)|(medio|media|½|un|una))\s*x?\s*(.+)$/i))) { c = m[1] ? m[1] / m[2] : m[3] ? n(m[3]) : /^un/i.test(m[4]) ? 1 : .5; r = m[5]; }
  else if ((m = l.match(/^(.+?)\s*[:x-]?\s+(\d+(?:[.,]\d+)?)\s*([a-z]*)\.?$/i)) && (!m[3] || UNIDAD[m[3].toLowerCase()])) { c = n(m[2]); r = (m[3] ? m[3] + ' ' : '') + m[1]; }
  const buscar = t => { const k = raiz(t), i = D.insumos.find(x => raiz(x.nombre) === k); if (i) return { i }; const p = conPres && (D.presentaciones || []).find(x => raiz(x.nombre) === k); return p ? { p } : null; };
  let e = buscar(r), u = ''; if (!e && (m = r.match(/^([a-z]+)\.?\s+(?:de\s+)?(.+)$/i)) && UNIDAD[m[1].toLowerCase()]) { u = UNIDAD[m[1].toLowerCase()]; r = m[2]; e = buscar(r); }
  if (u === 'docena') { c *= 12; u = 'unidad'; } if (u === 'g') { c /= 1000; u = 'kg'; }
  const chocan = e?.i && u && u !== 'unidad' && llano(e.i.unidad) !== u;
  return { c: Math.round(c * 1000) / 1000, nombre: r.charAt(0).toUpperCase() + r.slice(1), unidad: u || 'unidad', ...(e || {}), mal: !(c > 0) ? 'Falta la cantidad' : chocan ? `Se cuenta en ${e.i.unidad}, no en ${u}` : '' };
}
const leerTexto = (t, conPres) => t.split(/\n|,(?!\d)|;/).map(l => leerLinea(l, conPres)).filter(Boolean);
const aTexto = (json, sep = '\n') => { try { return JSON.parse(json || '[]').map(r => [r, de('insumos', r.i)]).filter(x => x[1]).map(([r, i]) => `${String(r.c).replace('.', ',')} ${i.unidad === 'unidad' ? '' : i.unidad + ' '}${i.nombre}`).join(sep); } catch (e) { return ''; } };
const cajaInsumos = (id, l, v, ej, conPres) => `<label>${l}<textarea id="${id}" rows="3" placeholder="${ej}">${esc(v)}</textarea></label><div class="chips">${[...(conPres ? D.presentaciones || [] : []), ...D.insumos].slice(0, 40).map(x => `<button type="button" data-poner="${esc(x.nombre)}">+ ${esc(x.nombre)}</button>`).join('')}</div><div class="previa" id="${id}P" hidden></div>`;
function activarCaja(d, id, conPres, fila) {
  const t = $('#' + id, d), ver = () => { const l = leerTexto(t.value, conPres); $('#' + id + 'P', d).hidden = !l.length; $('#' + id + 'P', d).innerHTML = l.map(x => `<p><span>${esc(x.p?.nombre || x.i?.nombre || x.nombre)} ${x.mal ? `<span class="sello no">${esc(x.mal)}</span>` : x.i || x.p ? '' : '<span class="sello am">Nuevo</span>'}</span><b class="num">${fila(x)}</b></p>`).join(''); };
  t.addEventListener('input', ver); ver();
  d.addEventListener('click', e => { const b = e.target.closest('[data-poner]'); if (!b) return; t.value = (t.value.trim() ? t.value.replace(/\s*$/, '\n') : '') + '1 ' + b.dataset.poner; ver(); t.focus(); const i = t.value.lastIndexOf('\n') + 1; t.setSelectionRange(i, i + 1); });
}
const unidadDe = x => { const u = x.i ? x.i.unidad : x.p ? '' : x.unidad; return u === 'unidad' ? '' : u; };
async function resolver(l) { // crea lo que falta y devuelve [{ i | p, c }]
  const mal = l.find(x => x.mal); if (mal) throw new Error(`${mal.nombre}: ${mal.mal}.`);
  const hechos = {}, r = [];
  for (const x of l) {
    if (x.p) { r.push({ p: x.p.id, c: x.c }); continue; }
    let id = x.i?.id || hechos[raiz(x.nombre)];
    if (!id) { if (!dueno()) throw new Error(`«${x.nombre}» no está cargado. Pedile al dueño que lo agregue.`); id = hechos[raiz(x.nombre)] = (await api('guardar', { que: 'insumos', datos: { nombre: x.nombre, unidad: x.unidad, stock: 0, minimo: 0 } })).id; D.insumos.push({ id, nombre: x.nombre, unidad: x.unidad, stock: 0, minimo: 0 }); }
    const y = r.find(z => z.i === id); y ? y.c += x.c : r.push({ i: id, c: x.c });
  }
  return r;
}
function formCompra() {
  const id = idNuevo(), d = formulario('Cargar compra', cajaInsumos('comp', 'Qué compraste <small>(uno por línea, o tocá los de abajo)</small>', '', '5 pata y muslo&#10;2 pollo entero&#10;20 kg papas', true) + (dueno() ? `<div class="dos">${campo('pago', 'Cuánto pagaste', '', PESOS, 'opcional, se anota como gasto')}<label>Con qué <small>&nbsp;</small><select name="medio">${Object.entries(MEDIO).filter(m => m[0] !== 'fiado').map(m => `<option value="${m[0]}">${m[1]}</option>`).join('')}</select></label></div>` : ''), async x => {
    const l = leerTexto($('#comp', d).value, true); if (!l.length) throw new Error('Escribí qué compraste.'); await api('comprar', { id, items: await resolver(l), pago: x.pago || 0, medio: x.medio });
  });
  activarCaja(d, 'comp', true, x => x.p ? esc(JSON.parse(x.p.contenido).map(r => { const i = de('insumos', r.i); return i ? `+${num(r.c * x.c)} ${i.nombre}` : ''; }).join(', ')) : `+${num(x.c)} ${esc(unidadDe(x))} → ${num((x.i?.stock || 0) + x.c)}`);
}
function formContar() {
  formulario('Contar stock', `<p class="nota" style="margin-bottom:.8rem">Escribí lo que hay de verdad. Lo que no cambies queda igual.</p>${D.insumos.map(i => `<label>${esc(i.nombre)} <small>(${esc(i.unidad)}, figuran ${num(i.stock)})</small><input data-i="${i.id}" ${NUM} value="${i.stock}"></label>`).join('')}`, (x, f) => api('contarStock', { items: $$('[data-i]', f).filter(e => e.value !== '' && Number(e.value) !== de('insumos', e.dataset.i).stock).map(e => ({ i: e.dataset.i, c: e.value })) }));
}
function formPresentacion(o) {
  const d = formulario(o ? 'Editar' : 'Algo que compro armado', campo('nombre', 'Cómo se llama', o?.nombre, 'required maxlength="60" placeholder="Pollo entero"') + cajaInsumos('pres', 'Qué trae cada uno', aTexto(o?.contenido), '2 pata y muslo&#10;2 pechuga'), async x => { const l = leerTexto($('#pres', d).value); if (!l.length) throw new Error('Poné qué trae.'); await api('guardar', { que: 'presentaciones', datos: { id: o?.id, nombre: x.nombre, contenido: JSON.stringify(await resolver(l)) } }); }, borrarX('presentaciones', o));
  activarCaja(d, 'pres', false, x => `${num(x.c)} ${esc(unidadDe(x))}`);
}

/* ---------- Carga rápida del menú ---------- */
function leerPrecio(t) { t = t.replace(/[$\s]/g, ''); return Number(/^\d{1,3}([.,]\d{3})+$/.test(t) ? t.replace(/[.,]/g, '') : t.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); }
function leerMenu(t) {
  let cat = ''; const r = [];
  t.split('\n').forEach(l => {
    l = l.replace(/[*_~]|\p{Extended_Pictographic}|\uFE0F/gu, '').replace(/^[\s•·>\-–—]+/, '').trim(); if (!l) return;
    const N = '\\$?\\s*\\d[\\d.,]*', m = l.match(new RegExp(`^(.*?[^\\d\\s$.,/|:=\\-–—][^$/|]*?)[\\s.:=\\-–—|\\t]*(${N})(?:\\s*(?:/|\\||½|1/2|media:?|medio:?|y media:?)+\\s*(${N}))?\\s*(?:c/u|\\.-|,-|pesos|ars)?$`, 'i')), precio = m && leerPrecio(m[2]);
    if (!m || !(precio >= 20)) { cat = l.replace(/[:\s]+$/, ''); cat = cat === cat.toUpperCase() ? cat.charAt(0) + cat.slice(1).toLowerCase() : cat; r.push({ esCat: 1, nombre: cat }); return; }
    let n = m[1].replace(/[\s.:=\-–—|(]+$/, '').trim(), modo = 'unidad', desc = '', x;
    if ((x = n.match(/^(.*?)\s*\(([^)]*)\)?$/)) && x[1]) { n = x[1]; desc = x[2]; }
    if ((x = n.match(/\s+(?:x|por|el|la)\s*(kg|kilo|docena|doc|porci[oó]n|unidad)\.?$/i))) { modo = /^k/i.test(x[1]) ? 'kg' : /^d/i.test(x[1]) ? 'docena' : /^p/i.test(x[1]) ? 'porcion' : 'unidad'; n = n.slice(0, x.index).trim(); }
    r.push({ categoria: cat, nombre: n.charAt(0).toUpperCase() + n.slice(1), descripcion: desc, precio, media: m[3] ? leerPrecio(m[3]) : 0, modo });
  });
  return r;
}
function formRapida() {
  const d = formulario('Pegar una lista', `<p class="nota" style="margin-bottom:.6rem">Un plato por línea, con el precio al final. Un renglón sin precio es una categoría. Con una barra agregás el precio de la mitad.</p><label>Tu menú<textarea id="lista" rows="9" placeholder="POLLOS&#10;Pollo al spiedo 16500 / 9000&#10;Pata y muslo con papas 8900&#10;&#10;EMPANADAS&#10;Empanadas de carne x docena 18000"></textarea></label><label id="sinCat" hidden>Categoría para los que no tienen<select>${D.categorias.map(c => `<option>${esc(c.nombre)}</option>`).join('')}<option>Otros</option></select></label><div class="previa" id="listaP" hidden></div>`, async () => {
    const l = platos(); if (!l.length) throw new Error('No encontré platos con precio. Revisá la lista.'); const r = await api('cargaRapida', { platos: l }); setTimeout(() => avisar(`${r.nuevos} platos nuevos, ${r.cambiados} con precio actualizado`), 500);
  });
  const platos = () => leerMenu($('#lista', d).value).filter(x => !x.esCat).map(x => ({ ...x, categoria: x.categoria || $('#sinCat select', d).value }));
  const ver = () => { const l = leerMenu($('#lista', d).value), p = l.filter(x => !x.esCat), k = n => llano(n).replace(/[^a-z0-9]+/g, ' ').trim(); $('#sinCat', d).hidden = !p.some(x => !x.categoria); $('#listaP', d).hidden = !l.length; $('#listaP', d).innerHTML = l.map(x => { if (x.esCat) return `<p class="cat"><span>${esc(x.nombre)}</span><span class="nota">categoría</span></p>`; const y = D.platos.find(z => k(z.nombre) === k(x.nombre)); return `<p><span class="fila">${esc(x.nombre)} ${y ? '<span class="sello">Cambia precio</span>' : ''}</span><b class="num">${y && y.precio !== x.precio ? `<s>${plata(y.precio)}</s>` : ''}${plata(x.precio)}${x.modo === 'unidad' ? '' : ' ' + MODO[x.modo]}${x.media ? ' · ½ ' + plata(x.media) : ''}</b></p>`; }).join(''); $('.pri', d).textContent = p.length ? `Cargar ${p.length} ${p.length === 1 ? 'plato' : 'platos'}` : 'Cargar'; };
  $('#lista', d).addEventListener('input', ver); $('#sinCat select', d).addEventListener('change', ver); $('.pri', d).textContent = 'Cargar';
}
/* ---------- Catálogo: elegir comidas tocando ---------- */
let eleccion = [];
function formCatalogo() {
  let cat = 0, busca = '', paso = 1; const ya = n => D.platos.some(p => raiz(p.nombre) === raiz(n)), esta = n => eleccion.findIndex(x => x.base === n);
  const d = abrirDialogo(`<div class="kio"><header><h2></h2><input class="campo" type="search" placeholder="Buscar comida" aria-label="Buscar comida"><button class="x" data-cerrar aria-label="Cerrar">×</button></header><nav aria-label="Categorías"></nav><div class="cuerpo-k"></div><footer></footer></div>`, 'kiosco'), $k = q => $(q, d);
  const fichas = () => { const b = llano(busca), l = b ? CATALOGO.flatMap(c => c[2].map(x => [x, c[0]])).filter(([x]) => llano(x[0]).includes(b)) : CATALOGO[cat][2].map(x => [x, CATALOGO[cat][0]]);
    return `<div class="fichas">${l.map(([x, c]) => { const hay = ya(x[0]), si = esta(x[0]) >= 0; return `<button data-x="${esc(x[0])}" data-c="${esc(c)}" class="${si ? 'si' : ''}" aria-pressed="${si}" ${hay ? 'disabled' : ''}><span>${esc(x[0])}</span>${hay ? '<em>Ya está</em>' : si ? `<i>${ico('contar')}</i>` : ''}</button>`; }).join('') || '<p class="vacio">No está en la lista.</p>'}<button data-otra><span>${b && !l.length ? 'Agregar «' + esc(busca.trim()) + '»' : '+ Otra comida'}</span></button></div>`; };
  const precios = () => `<div class="precios">${eleccion.map((x, k) => `<div class="pf" data-k="${k}"><label class="foto-k ${x.vista ? 'con' : ''}" ${x.vista ? `style="background-image:url(${x.vista})"` : ''}>${x.vista ? '' : ico('camara') + '<span>Foto</span>'}<input type="file" accept="image/*" data-fk="${k}" aria-label="Foto de ${esc(x.nombre)}"></label><input class="campo" data-f="nombre" value="${esc(x.nombre)}" maxlength="80" aria-label="Nombre" placeholder="Nombre"><label>Precio${x.modo === 'kg' ? ' por kg' : x.modo === 'docena' ? ' docena' : ''}<input data-f="precio" ${PESOS} value="${x.precio || ''}" placeholder="$"></label>${x.mitad ? `<label>${x.modo === 'docena' ? 'Media doc.' : 'La mitad'}<input data-f="media" ${PESOS} value="${x.media || ''}" placeholder="opcional"></label>` : '<span></span>'}<button data-quitar="${k}" aria-label="Quitar ${esc(x.nombre)}">×</button></div>`).join('')}</div>${D.servidor >= 3 ? '<label class="check"><input type="checkbox" id="conStock">Cargar también qué lleva cada uno, para controlar el stock</label><p class="nota">Si lo marcás, esos platos figuran agotados hasta que cargues tu stock.</p>' : ''}`;
  const pie = () => { const n = eleccion.length, p = eleccion.filter(x => x.precio > 0 && x.nombre.trim()).length; $k('footer').innerHTML = paso === 1 ? `<span><b class="cond">${n}</b> ${n === 1 ? 'elegida' : 'elegidas'}</span><button class="pri" data-paso="2" ${n ? '' : 'disabled'}>Poner precios</button>` : `<button data-paso="1">Volver</button><button class="pri" id="agregar" ${p ? '' : 'disabled'}>${p ? `Agregar ${p} al menú` : 'Poné al menos un precio'}</button>`; };
  const ver = () => {
    $k('h2').textContent = paso === 1 ? '¿Qué vendés?' : '¿A cuánto?'; $k('header input').hidden = $k('nav').hidden = paso === 2; $k('.kio').classList.toggle('dos-p', paso === 2);
    $k('nav').innerHTML = CATALOGO.map((c, i) => { const n = eleccion.filter(x => x.categoria === c[0]).length; return `<button data-cat="${i}" class="${i === cat && !busca ? 'si' : ''}"><span>${esc(c[0])}</span>${n ? `<b class="globo">${n}</b>` : ''}</button>`; }).join('');
    $k('.cuerpo-k').innerHTML = paso === 1 ? fichas() : precios(); pie();
  };
  d.addEventListener('change', async e => { const k = e.target.dataset.fk; if (k === undefined || !e.target.files[0]) return; const x = eleccion[k]; try { x.vista = await achicar(e.target.files[0]); const y = $k('.cuerpo-k').scrollTop; ver(); $k('.cuerpo-k').scrollTop = y; } catch (er) { avisar(er.message, true); } });
  $k('header input').addEventListener('input', e => { busca = e.target.value; $k('.cuerpo-k').innerHTML = fichas(); $$('nav .si', d).forEach(b => b.classList.toggle('si', !busca)); });
  d.addEventListener('input', e => { const f = e.target.dataset.f; if (!f) return; const x = eleccion[e.target.closest('.pf').dataset.k]; x[f] = f === 'nombre' ? e.target.value : Number(e.target.value) || 0; pie(); });
  d.addEventListener('keydown', e => { if (e.key !== 'Enter' || !e.target.dataset.f) return; e.preventDefault(); const l = $$('input[data-f]:not([data-f=nombre])', d), s = l[l.indexOf(e.target) + 1]; s ? s.focus() : e.target.blur(); });
  d.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
    if (x.cat) { cat = Number(x.cat); busca = $k('header input').value = ''; const y = $k('nav').scrollTop, z = $k('nav').scrollLeft; ver(); $k('nav').scrollTop = y; $k('nav').scrollLeft = z; $k('.cuerpo-k').scrollTop = 0; }
    else if (x.x) { const k = esta(x.x); if (k >= 0) eleccion.splice(k, 1); else { const f = CATALOGO.find(c => c[0] === x.c)[2].find(y => y[0] === x.x), o = f[2] || {}; eleccion.push({ base: f[0], nombre: f[0], categoria: x.c, modo: o.u || 'unidad', mitad: o.m, l: o.l || '', precio: 0, media: 0 }); } const y = $k('.cuerpo-k').scrollTop, z = $k('nav').scrollTop, w = $k('nav').scrollLeft; ver(); $k('.cuerpo-k').scrollTop = y; $k('nav').scrollTop = z; $k('nav').scrollLeft = w; }
    else if ('otra' in x) { const n = busca.trim(); eleccion.push({ base: idNuevo(), nombre: n.charAt(0).toUpperCase() + n.slice(1), categoria: CATALOGO[cat][0], modo: 'unidad', mitad: 1, l: '', precio: 0, media: 0 }); paso = 2; ver(); const l = $$('[data-f=nombre]', d); l[l.length - 1].focus(); }
    else if (x.paso) { paso = Number(x.paso); ver(); $k('.cuerpo-k').scrollTop = 0; if (paso === 2) $$('[data-f=precio]', d).find(i => !i.value)?.focus(); }
    else if (x.quitar) { eleccion.splice(x.quitar, 1); if (!eleccion.length) paso = 1; ver(); }
    else if (b.id === 'agregar') ocupado(b, async () => {
      const con = $('#conStock', d)?.checked, listos = eleccion.filter(y => y.precio > 0 && y.nombre.trim());
      const r = await api('cargaRapida', { platos: listos.map(y => ({ nombre: y.nombre, categoria: (D.categorias.find(c => raiz(c.nombre) === raiz(y.categoria)) || { nombre: y.categoria }).nombre, precio: y.precio, media: y.media, modo: y.modo, lleva: con ? leerTexto(y.l).map(z => ({ n: z.i ? z.i.nombre : z.nombre, u: z.unidad, c: z.c })) : [] })) });
      await leer(true); const conFoto = listos.filter(y => y.vista); let fallo = 0;
      for (const [n, y] of conFoto.entries()) { b.textContent = `Subiendo foto ${n + 1} de ${conFoto.length}…`; const p = D.platos.find(z => raiz(z.nombre) === raiz(y.nombre)); try { if (p) await api('guardar', { que: 'platos', datos: { id: p.id, foto: (await api('subirFoto', { datos: y.vista })).id } }); } catch (e) { fallo++; } }
      eleccion = eleccion.filter(y => !listos.includes(y)); if (conFoto.length) await leer(true); if (fallo) avisar(`${fallo} fotos no se pudieron subir. Probá de nuevo desde Menú.`, true); else avisar(`${r.nuevos + r.cambiados} platos en tu menú`); if (eleccion.length) setTimeout(ver); else d.close();
    });
  });
  ver();
}
function formPlanilla() {
  if (!D.platos.length) return avisar('Todavía no hay platos.', true);
  const d = formulario('Editar todos', `<div style="overflow-x:auto;margin-bottom:1rem"><table class="hoja"><thead><tr><th>Plato</th><th>Precio</th><th>Mitad</th><th>Promo</th></tr></thead><tbody>${D.categorias.map(c => { const l = D.platos.filter(p => p.categoria === c.id); return l.length ? `<tr><th colspan="4">${esc(c.nombre)}</th></tr>` + l.map(p => `<tr data-p="${p.id}"><td><input name="nombre" maxlength="80" value="${esc(p.nombre)}" aria-label="Nombre"></td>${['precio', 'media', 'promo'].map(k => `<td><input name="${k}" ${PESOS} value="${p[k] || ''}" aria-label="${{ precio: 'Precio', media: 'Mitad', promo: 'Promo' }[k]} de ${esc(p.nombre)}"></td>`).join('')}</tr>`).join('') : ''; }).join('')}</tbody></table></div>`, async (x, f) => {
    const l = $$('[data-p]', f).filter(r => $('.cambio', r)).map(r => ({ id: r.dataset.p, ...Object.fromEntries($$('input', r).map(i => [i.name, i.value])) })); if (l.length) await api('platosVarios', { platos: l });
  });
  d.classList.add('grande'); d.addEventListener('input', e => e.target.classList.toggle('cambio', e.target.value !== e.target.defaultValue));
  d.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return; e.preventDefault(); const l = $$(`input[name=${e.target.name}]`, d), s = l[l.indexOf(e.target) + 1]; if (s) { s.focus(); s.select(); } });
}
function formPlato(o, copia) {
  const b = copia || o, d = formulario(o ? 'Editar plato' : 'Nuevo plato', `${campo('nombre', 'Nombre', copia ? copia.nombre + ' (copia)' : b?.nombre, 'required maxlength="80"')}<div class="dos">${campo('precio', 'Precio', b?.precio, PESOS + ' required')}${campo('media', 'Precio de la mitad', b?.media || '', PESOS, 'opcional')}<label>Categoría<select name="categoria">${D.categorias.map(c => `<option value="${c.id}" ${b?.categoria === c.id ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}<option value="nueva" ${D.categorias.length ? '' : 'selected'}>+ Nueva categoría</option></select></label><label>Se vende por<select name="modo">${[['unidad', 'Unidad'], ['porcion', 'Porción'], ['kg', 'Kilo'], ['docena', 'Docena']].map(m => `<option value="${m[0]}" ${b?.modo === m[0] ? 'selected' : ''}>${m[1]}</option>`).join('')}</select></label></div><div id="catN" hidden>${campo('catNueva', 'Nombre de la categoría', '', 'maxlength="60"')}</div>
  ${cajaInsumos('lleva', 'Qué lleva <small>(para descontar del stock; la mitad gasta la mitad)</small>', aTexto(b?.receta), '1 pata y muslo&#10;300 g papas')}<label>Foto del plato <small>(sale en el menú, la carta y la tele)</small><input type="file" accept="image/*" id="foto"></label>${o?.foto ? '<label class="check"><input type="checkbox" id="sinFoto">Quitar la foto actual</label>' : ''}
  <details><summary>Más opciones</summary><label>Descripción<textarea name="descripcion" rows="2" maxlength="300">${esc(b?.descripcion)}</textarea></label><div class="dos">${campo('promo', 'Precio de promo', b?.promo || '', PESOS, 'opcional')}${campo('orden', 'Orden en el menú', o?.orden ?? D.platos.length + 1, NUM)}</div><label class="check"><input type="checkbox" id="destacado" ${b?.destacado ? 'checked' : ''}>Destacarlo en la tele</label><label class="check"><input type="checkbox" id="oculto" ${b?.oculto ? 'checked' : ''}>No mostrarlo en el menú</label></details>${o ? '<button type="button" class="link" id="copiar">Duplicar este plato</button><br><br>' : ''}`, async (x, f) => {
    if (x.categoria === 'nueva') { if (!x.catNueva.trim()) throw new Error('Poné el nombre de la categoría.'); const ya = D.categorias.find(c => llano(c.nombre) === llano(x.catNueva.trim())); x.categoria = ya ? ya.id : (await api('guardar', { que: 'categorias', datos: { nombre: x.catNueva, orden: D.categorias.length + 1 } })).id; if (!ya) { D.categorias.push({ id: x.categoria, nombre: x.catNueva.trim(), orden: 99 }); } }
    const receta = JSON.stringify(await resolver(leerTexto($('#lleva', f).value))), a = $('#foto', f).files[0]; let foto = $('#sinFoto', f)?.checked ? '' : o?.foto || ''; if (a) foto = (await api('subirFoto', { datos: await achicar(a) })).id;
    delete x.catNueva; await api('guardar', { que: 'platos', datos: { ...x, id: o?.id, foto, receta, destacado: $('#destacado', f).checked, oculto: $('#oculto', f).checked } });
  }, borrarX('platos', o)), f = $('form', d), cat = () => { $('#catN', d).hidden = f.categoria.value !== 'nueva'; };
  f.categoria.addEventListener('change', cat); cat(); activarCaja(d, 'lleva', false, x => `${num(x.c)} ${esc(unidadDe(x))}${x.i && x.c > 0 ? ` · alcanza para ${num(Math.max(0, Math.floor(x.i.stock / x.c + 1e-6)))}` : ''}`);
  $('#copiar', d)?.addEventListener('click', () => { d.close(); formPlato(null, o); });
}
const formCliente = o => formulario(o ? 'Editar cliente' : 'Nuevo cliente', campo('nombre', 'Nombre', o?.nombre, 'required maxlength="80"') + campo('telefono', 'Teléfono', o?.telefono, 'type="tel"') + camposDir(o?.direccion) + campo('nota', 'Nota', o?.nota), x => { const y = { nombre: x.nombre, telefono: x.telefono, nota: x.nota, direccion: armarDir(x) }; if (y.direccion.length > 120 && !(D.servidor >= 5)) throw new Error('El domicilio es muy largo. Acortá la referencia.'); return guardarX('clientes', o)(y); }, dueno() && borrarX('clientes', o));
const formZona = o => formulario(o ? 'Editar zona' : 'Nueva zona', campo('nombre', 'Zona', o?.nombre, 'required maxlength="60" placeholder="Hasta 10 cuadras"') + `<div class="dos">${campo('costo', 'Costo de envío', o?.costo ?? '', PESOS)}${campo('minimo', 'Pedido mínimo', o?.minimo || '', PESOS, 'opcional')}</div>`, guardarX('zonas', o), borrarX('zonas', o));
const formInsumo = o => formulario(o ? 'Editar insumo' : 'Nuevo insumo', campo('nombre', 'Nombre', o?.nombre, 'required maxlength="60"') + campo('unidad', 'Se cuenta en', o?.unidad || 'unidad', 'required list="unid"') + '<datalist id="unid"><option value="unidad"><option value="kg"><option value="litros"></datalist>' + `<div class="dos">${campo('stock', 'Hay ahora', o?.stock ?? 0, 'type="number" step="any"')}${campo('minimo', 'Avisar cuando queden', o?.minimo ?? 0, NUM)}</div>`, guardarX('insumos', o), borrarX('insumos', o));
function formCategorias() {
  const d = abrirDialogo(`<button class="x" data-cerrar aria-label="Cerrar">×</button><h2>Categorías</h2><form class="fila" style="margin-bottom:1rem"><input class="campo" name="nombre" maxlength="60" required placeholder="Nueva categoría" aria-label="Nueva categoría" style="flex:1;margin:0;min-width:150px"><button class="pri">Agregar</button></form><div class="lista" id="cats"></div>`);
  const ver = () => { $('#cats', d).innerHTML = D.categorias.map((c, k) => `<div class="renglon"><span class="crece"><b>${esc(c.nombre)}</b><br><span class="nota">${D.platos.filter(p => p.categoria === c.id).length} platos</span></span><button data-s="-1" data-k="${k}" ${k ? '' : 'disabled'} aria-label="Subir ${esc(c.nombre)}">↑</button><button data-s="1" data-k="${k}" ${k < D.categorias.length - 1 ? '' : 'disabled'} aria-label="Bajar ${esc(c.nombre)}">↓</button><button data-c="${c.id}">Editar</button></div>`).join('') || '<p class="vacio">Todavía no hay categorías.</p>'; }; ver();
  $('form', d).onsubmit = e => { e.preventDefault(); const f = e.target; ocupado($('.pri', f), async () => { await api('guardar', { que: 'categorias', datos: { nombre: f.nombre.value, orden: D.categorias.length + 1 } }); f.reset(); await leer(true); ver(); f.nombre.focus(); }); };
  $('#cats', d).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.s) { const k = Number(b.dataset.k), l = D.categorias.map(c => c.id), v = k + Number(b.dataset.s); [l[k], l[v]] = [l[v], l[k]]; ocupado(b, async () => { await api('ordenarCategorias', { ids: l }); await leer(true); }).then(ver); return; }
    const o = de('categorias', b.dataset.c); d.close(); formulario('Editar categoría', campo('nombre', 'Nombre', o.nombre, 'required maxlength="60"'), guardarX('categorias', o), borrarX('categorias', o));
  });
}
function formAumento() {
  const d = formulario('Aumentar precios', `<div class="dos">${campo('porcentaje', 'Porcentaje', '10', 'type="number" min="-90" max="500" step="any" required', 'negativo para bajar')}<label>Redondear a<select name="redondeo"><option>1</option><option>10</option><option>50</option><option selected>100</option><option>500</option></select></label></div><label>Qué platos<select name="categoria"><option value="">Todo el menú</option>${D.categorias.map(c => `<option value="${c.id}">${esc(c.nombre)}</option>`).join('')}</select></label><div class="lista" id="previa" style="max-height:38vh;overflow:auto"></div>`, x => api('aumentar', x)), f = $('form', d);
  const ver = () => { const p = Number(f.porcentaje.value) || 0, r = Number(f.redondeo.value), n = v => Math.round(v * (1 + p / 100) / r) * r || v * (1 + p / 100); $('#previa', d).innerHTML = D.platos.filter(x => !f.categoria.value || x.categoria === f.categoria.value).map(x => `<div class="renglon"><span class="crece">${esc(x.nombre)}</span><span class="num"><s>${plata(x.precio)}</s><b>${plata(n(x.precio))}</b></span></div>`).join('') || '<p class="vacio">No hay platos.</p>'; };
  f.oninput = ver; ver(); $('.pri', d).textContent = 'Cambiar precios';
}
function verPedido(id) {
  const p = de('pedidos', id) || resumen?.pedidos.find(x => x.id === id); if (!p) return;
  const vivo = p.estado !== 'cancelado', d = abrirDialogo(`<button class="x" data-cerrar aria-label="Cerrar">×</button><h2>Pedido #${p.numero}</h2><p class="nota">${fecha(p.fecha)} ${hora(p.fecha)} · ${ESTADO[p.estado]} · ${TIPO[p.tipo]} · cargado por ${esc(p.usuario)}</p><p>${esc([p.cliente, p.telefono, p.direccion].filter(Boolean).join(' · '))}</p><table class="tabla">${p.items.map(i => `<tr><td>${esc(itemTxt(i))}${i.nota ? `<br><span class="nota">${esc(i.nota)}</span>` : ''}</td><td class="d num">${plata(i.precio * i.q)}</td></tr>`).join('')}${p.envio ? `<tr><td>Envío</td><td class="d num">${plata(p.envio)}</td></tr>` : ''}${p.descuento ? `<tr><td>Descuento</td><td class="d num">−${plata(p.descuento)}</td></tr>` : ''}</table><div class="total cond"><span>Total</span><span class="num">${plata(p.total)}</span></div>
  <div class="fila"><button data-a="ticket">Ticket</button><button data-a="comanda">Comanda</button>${p.telefono ? '<button data-a="wa">WhatsApp</button>' : ''}${vivo && !p.pagado ? '<button data-a="editar">Cambiar</button>' : ''}${vivo && p.pagado && dueno() ? '<button data-a="anular">Anular cobro</button>' : ''}${vivo && (!p.pagado || dueno()) ? '<button class="mal-b" data-a="cancelar">Cancelar pedido</button>' : ''}</div>`);
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'), a = b?.dataset.a; if (!a) return;
    const seguro = t => { if (b.dataset.seguro) return true; b.dataset.seguro = 1; b.textContent = t; return false; };
    if (a === 'ticket' || a === 'comanda') { d.close(); imprimirTicket(p, a === 'comanda'); }
    if (a === 'wa') { let t = p.telefono.replace(/\D/g, '').replace(/^0/, ''); if (!t.startsWith('54')) t = '549' + t; open(`https://wa.me/${t}?text=${encodeURIComponent(`¡Hola${p.cliente ? ' ' + p.cliente : ''}! Te escribimos de ${cfg('nombre')} por tu pedido #${p.numero}.`)}`, '_blank', 'noopener'); }
    if (a === 'editar') { d.close(); V = { ...ventaVacia(), id: p.id, editando: p, items: p.items.map(i => ({ ...i })), tipo: p.tipo, cliente: p.cliente, telefono: p.telefono, direccion: p.direccion, nota: p.nota, descuento: p.descuento, clienteId: p.clienteId }; vista = 'vender'; pintar(); scrollTo(0, 0); }
    if (a === 'anular') hacer(b, 'pedidoAnularCobro', { id }, 'El pedido volvió a «Falta cobrar»').then(r => { if (r) { d.close(); if (vista === 'ventas') pedirResumen(); } });
    if (a === 'cancelar' && seguro(p.pagado ? 'Confirmar: devolver la plata' : 'Tocá otra vez para cancelar')) hacer(b, 'pedidoEstado', { id, estado: 'cancelado' }, 'Pedido cancelado').then(r => { if (r) { d.close(); if (vista === 'ventas') pedirResumen(); } });
  });
}
async function verCuenta(id) {
  const c = de('clientes', id), d = abrirDialogo(`<button class="x" data-cerrar aria-label="Cerrar">×</button><h2>${esc(c.nombre)}</h2><p>${c.saldo > 0 ? 'Debe' : c.saldo < 0 ? 'Tiene a favor' : 'Está al día'} ${c.saldo ? `<b class="num">${plata(Math.abs(c.saldo))}</b>` : ''}</p><br><div class="fila"><button class="pri" data-a="pago">Anotar pago</button><button data-a="editar">Editar datos</button></div><br><div class="lista" id="movs"><p class="vacio">Cargando…</p></div>`);
  d.addEventListener('click', e => { const a = e.target.dataset.a; if (!a) return; d.close(); if (a === 'editar') formCliente(c); else formulario('Pago de ' + esc(c.nombre), campo('monto', 'Cuánto paga', Math.max(0, c.saldo) || '', PESOS + ' required') + `<label>Cómo paga<select name="medio">${Object.entries(MEDIO).filter(m => m[0] !== 'fiado').map(m => `<option value="${m[0]}">${m[1]}</option>`).join('')}</select></label>` + campo('nota', 'Nota'), x => api('clientePago', { ...x, id })); });
  try { const m = (await api('clienteCuenta', { id })).movimientos; $('#movs', d).innerHTML = m.map(x => `<div class="renglon"><span class="crece">${{ fiado: 'Fiado', pago: 'Pago', anulado: 'Anulado' }[x.tipo]}${x.medio ? ' · ' + MEDIO[x.medio] : ''}<br><span class="nota">${fecha(x.fecha)} · ${esc(x.nota)}</span></span><b class="num">${x.tipo === 'fiado' ? '+' : '−'}${plata(x.monto)}</b></div>`).join('') || '<p class="vacio">Sin movimientos.</p>'; } catch (e) { avisar(e.message, true); }
}

/* ---------- Acciones ---------- */
const irA = v => { vista = v; filtro = ''; catVenta = ''; $('.panel') && pintar(); scrollTo({ top: 0, behavior: 'instant' }); };
const ACCIONES = {
  salir: () => alVencer(), nuevaVenta: () => { V = V.editando ? ventaVacia() : V; irA('vender'); },
  mas() { const d = abrirDialogo(`<button class="x" data-cerrar aria-label="Cerrar">×</button><h2>${esc(cfg('nombre'))}</h2><div class="mas-g">${visibles().filter(v => !ABAJO.includes(v[0])).map(v => `<button data-ir="${v[0]}">${ico(v[0])}<span>${v[1]}</span></button>`).join('')}<button data-ir="">${ico('salir')}<span>Salir</span></button></div>`); d.addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (!b) return; d.close(); b.dataset.ir ? irA(b.dataset.ir) : alVencer(); }); },
  vaciar() { const e = V.editando; V = ventaVacia(); e ? irA('pedidos') : pintar(); }, irCuenta: () => $('#cuenta').scrollIntoView(),
  catalogo: formCatalogo, comprar: formCompra, contar: formContar, presentacion: () => formPresentacion(), rapida: formRapida, planilla: formPlanilla,
  ejemploPollo(b) { ocupado(b, async () => { const r = await resolver(leerTexto('2 pata y muslo\n2 pechuga\n2 ala')); await api('guardar', { que: 'presentaciones', datos: { nombre: 'Pollo entero', contenido: JSON.stringify(r) } }); await leer(true); avisar('Listo. Si tu pollo trae otra cosa, editalo'); }); },
  libre: () => formularioLibre(), plato: () => formPlato(), categorias: formCategorias, aumentar: formAumento, insumo: () => formInsumo(), cliente: () => formCliente(), zona: () => formZona(),
  cobrarVenta() {
    if (faltaDir()) return;
    pedirMedio(totalVenta(), V.clienteId, (b, medio, clienteId, d) => ocupado(b, async () => { const r = await api('pedidoCrear', { ...datosVenta(), clienteId, medio, entregado: $('#ya', d).checked }); d.close(); await leer(true); avisar(`Pedido #${r.pedido.numero} cobrado`); terminarVenta(r.pedido, r.pedido.estado === 'preparando'); }), `<label class="check"><input type="checkbox" id="ya" ${V.tipo === 'mostrador' ? 'checked' : ''}>Ya se lo lleva</label><br>`);
  },
  tomarPedido(b) { if (faltaDir()) return; ocupado(b, async () => { const r = await api('pedidoCrear', datosVenta()); await leer(true); avisar(`Pedido #${r.pedido.numero} tomado`); terminarVenta(r.pedido, true); }); },
  guardarCambio(b) { if (faltaDir()) return; ocupado(b, async () => { const r = await api('pedidoEditar', { ...datosVenta(), mantenerZona: true }); vista = 'pedidos'; await leer(true); avisar('Pedido cambiado'); terminarVenta(r.pedido, r.pedido.estado === 'preparando'); }); },
  gasto: () => formulario('Gasto o retiro', `<label>Qué es<select name="tipo"><option value="gasto">Gasto del negocio</option><option value="retiro">Retiro de efectivo</option><option value="aporte">Agrego efectivo a la caja</option></select></label>${campo('concepto', 'Concepto', '', 'required maxlength="100" placeholder="Verdulería, gas, sueldo…"')}<div class="dos">${campo('monto', 'Monto', '', PESOS + ' required')}<label>Pagado con <small>(gastos)</small><select name="medio">${Object.entries(MEDIO).filter(m => m[0] !== 'fiado').map(m => `<option value="${m[0]}">${m[1]}</option>`).join('')}</select></label></div>`, x => api('gasto', x)),
  cerrarCaja: () => { const d = formulario('Cerrar caja', (dueno() ? `<p>Tiene que haber <b class="num">${plata(D.caja.esperado)}</b> en efectivo.</p><br>` : '') + campo('contado', 'Efectivo contado', '', PESOS + ' required') + campo('deja', 'Cuánto dejás para el próximo turno', '', PESOS), async x => { const r = await api('cerrarCaja', x); if (r.diferencia !== undefined) setTimeout(() => avisar(Math.abs(r.diferencia) < 1 ? 'Caja cerrada, dio justo' : `Caja cerrada. ${r.diferencia > 0 ? 'Sobraron' : 'Faltaron'} ${plata(Math.abs(r.diferencia))}`), 900); }); $('.pri', d).textContent = 'Cerrar caja'; },
  empleado: () => formEmpleado(), clave: () => formulario('Cambiar mi clave', campo('actual', 'Clave actual', '', 'type="password" required autocomplete="current-password"') + campo('nueva', 'Clave nueva', '', 'type="password" required minlength="6" autocomplete="new-password"', '6 caracteres o más'), async x => { sesion.pase = (await api('cambiarClave', x)).pase; guardarLocal(K_SES(), sesion); }),
  sinLogo: b => hacer(b, 'guardarConfig', { datos: { logo: '' } }, 'Logo quitado'),
  reiniciar() { guardarLocal('rot_demo', null); location.reload(); }
};
const formEmpleado = o => formulario(o ? 'Editar empleado' : 'Nuevo empleado', campo('nombre', 'Nombre', o?.nombre, 'required maxlength="40"', 'lo usa para entrar') + campo('clave', 'Clave', '', `type="password" minlength="6" autocomplete="new-password" ${o ? '' : 'required'}`, o ? 'vacía para no cambiarla' : '6 caracteres o más'), x => api('empleadoGuardar', { ...x, id: o?.id }), o && (() => api('empleadoBorrar', { id: o.id })));
function formularioLibre() { const d = abrirDialogo(`<button class="x" data-cerrar aria-label="Cerrar">×</button><h2>Otro producto</h2><form>${campo('n', 'Qué es', '', 'required maxlength="60"')}${campo('precio', 'Precio', '', PESOS + ' required')}<button class="pri ancho">Agregar</button></form>`); $('form', d).onsubmit = e => { e.preventDefault(); const x = Object.fromEntries(new FormData(e.target)); if (!(x.precio > 0)) return avisar('Poné un precio.', true); V.items.push({ libre: 1, n: x.n, precio: Number(x.precio), q: 1, nota: '' }); d.close(); pintar(); }; }

$('#app').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.type === 'submit' && b.closest('form')) return; const x = b.dataset;
  if (x.vista) irA(x.vista); else if (x.col) { columna = x.col; vista === 'pedidos' ? pintar() : irA('pedidos'); }
  else if ('web' in x) hacer(b, 'guardarConfig', { datos: { pedidosWeb: cfg('pedidosWeb') === 'si' ? 'no' : 'si' } }, cfg('pedidosWeb') === 'si' ? 'Pausaste los pedidos web' : 'Ya recibís pedidos web');
  else if (x.h) ACCIONES[x.h](b);
  else if (x.estado === 'entregado' && de('pedidos', x.id).estado === 'camino' && !de('pedidos', x.id).pagado ) { // salió a la calle sin pagar: se pregunta antes de cerrar
    const p = de('pedidos', x.id), d = abrirDialogo(`<button class="x" data-cerrar aria-label="Cerrar">×</button><h2>¿Ya pagó ${esc(p.cliente || 'el pedido #' + p.numero)}?</h2><p>El pedido figura sin pagar: <b class="num">${plata(p.total)}</b></p><br><div class="fila"><button class="pri" data-r="si">Sí, anotar el pago</button><button data-r="no">No, entregado sin pagar</button></div>`), entregar = b => hacer(b, 'pedidoEstado', { id: p.id, estado: 'entregado' }, 'Pedido entregado');
    d.addEventListener('click', e => { const q = e.target.closest('[data-r]'); if (!q) return; if (q.dataset.r === 'no') return entregar(q).then(k => k && d.close()); d.close(); pedirMedio(p.total, p.clienteId, async (bt, medio, clienteId, w) => { if (await hacer(bt, 'pedidoCobrar', { id: p.id, medio, clienteId }) && await entregar()) w.close(); }); });
  }
  else if (x.estado) { const p = de('pedidos', x.id), nuevo = p.estado === 'nuevo'; hacer(b, 'pedidoEstado', { id: x.id, estado: x.estado }, x.estado === 'camino' ? 'Pasó a Delivery' : '').then(r => { if (r && nuevo && cfg('comandaAuto') === 'si') imprimirTicket(r.pedido, true); }); }
  else if (x.pago) { // en Delivery: marcar si ya pagó
    const p = de('pedidos', x.pago);
    if (!p.pagado) pedirMedio(p.total, p.clienteId, async (bt, medio, clienteId, d) => { if (await hacer(bt, 'pedidoCobrar', { id: p.id, medio, clienteId }, 'Quedó pagado')) d.close(); });
    else if (dueno()) hacer(null, 'pedidoAnularCobro', { id: p.id }, 'Volvió a «Falta pagar»'); else avisar('Solo el dueño puede deshacer un pago.', true);
  }
  else if (x.cobrar) { const p = de('pedidos', x.cobrar); pedirMedio(p.total, p.clienteId, async (bt, medio, clienteId, d) => { if (await hacer(bt, 'pedidoCobrar', { id: p.id, medio, clienteId }, 'Cobrado')) d.close(); }); }
  else if (x.comanda) imprimirTicket(de('pedidos', x.comanda), true); else if (x.pedido) verPedido(x.pedido);
  else if (x.cat !== undefined) { catVenta = x.cat; pintar(); }
  else if (x.sumar) { const p = de('platos', x.sumar); if (!p.media) return sumar(p.id, 0); const d = abrirDialogo(`<button class="x" data-cerrar aria-label="Cerrar">×</button><h2>${esc(p.nombre)}</h2><div class="grilla"><button data-m="0"><span>${p.modo === 'docena' ? 'Docena' : 'Entero'}</span><b class="num">${plata(p.promo || p.precio)}</b></button><button data-m="1"><span>${p.modo === 'docena' ? 'Media docena' : 'Medio'}</span><b class="num">${plata(p.media)}</b></button></div>`); d.addEventListener('click', ev => { const m = ev.target.closest('[data-m]'); if (m) { d.close(); sumar(p.id, Number(m.dataset.m)); } }); }
  else if (x.q) { const i = V.items[x.k], kg = !i.libre && !i.m && de('platos', i.p)?.modo === 'kg'; i.q = Math.round((i.q + x.q * (kg ? .05 : 1)) * 1000) / 1000; if (i.q <= 0) V.items.splice(x.k, 1); pintar(); }
  else if (x.nota) { const i = V.items[x.nota], d = abrirDialogo(`<button class="x" data-cerrar aria-label="Cerrar">×</button><h2>${esc(i.n)}</h2><form>${campo('nota', 'Aclaración para la cocina', i.nota, 'maxlength="100"')}<div class="dos">${campo('q', 'Cantidad', i.q, 'type="number" min="0.05" step="any" required')}</div><button class="pri ancho">Listo</button></form>`); $('form', d).onsubmit = ev => { ev.preventDefault(); i.nota = ev.target.nota.value; i.q = Number(ev.target.q.value) || i.q; d.close(); pintar(); }; }
  else if (x.tipo) { V.tipo = x.tipo; pintar(); }
  else if (x.agotar) hacer(b, 'platoAgotado', { id: x.agotar, agotado: !de('platos', x.agotar).agotado });
  else if (x.plato) formPlato(de('platos', x.plato)); else if (x.insumo) formInsumo(de('insumos', x.insumo)); else if (x.zona) formZona(de('zonas', x.zona)); else if (x.empleado) formEmpleado(de('empleados', x.empleado)); else if (x.cuenta) verCuenta(x.cuenta);
  else if (x.mover) { const i = de('insumos', x.mover); formulario('Se tiró o se usó aparte', `<p><b>${esc(i.nombre)}</b>: hay ${num(i.stock)} ${esc(i.unidad)}.</p><br>${campo('cantidad', 'Cuánto sacar', '', NUM + ' required')}`, y => api('insumoMover', { id: i.id, cantidad: -y.cantidad })); }
  else if (x.pres) formPresentacion(de('presentaciones', x.pres));
  else if (x.rango !== undefined) { const h = hoy(), menos = n => new Date(Date.parse(h + 'T12:00:00Z') - n * 864e5).toISOString().slice(0, 10); rango = x.rango === 'mes' ? { desde: h.slice(0, 8) + '01', hasta: h } : x.rango === '1' ? { desde: menos(1), hasta: menos(1) } : { desde: x.rango === '7' ? menos(6) : h, hasta: h }; pedirResumen(); }
  else if (x.qr !== undefined) imprimir(`<div class="hoja-qr"><h1>${esc(cfg('nombre'))}</h1>${qrSvg(urlMenu(x.qr))}<p>${x.qr ? 'Escaneá y mirá la carta' : 'Escaneá y hacé tu pedido'}</p></div>`, 'A4');
  else if (x.copiar) navigator.clipboard.writeText(x.copiar).then(() => avisar('Link copiado'), () => avisar('No se pudo copiar. Abrilo y copialo desde el navegador.', true));
});
$('#app').addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'buscar') { filtro = t.value; const c = t.selectionStart; pintar(); const b = $('#buscar'); b.focus(); try { b.setSelectionRange(c, c); } catch (x) { /* nada */ } }
  if (t.dataset.dir) V.direccion = armarDir(Object.fromEntries($$('[data-dir]').map(i => [i.dataset.dir, i.value])));
  if (t.dataset.v) {
    V[t.dataset.v] = t.value;
    if (t.dataset.v === 'cliente') { const c = D.clientes.find(k => k.nombre === t.value); V.clienteId = c?.id || ''; if (c) { V.telefono = V.telefono || c.telefono; V.direccion = V.direccion || c.direccion; $$('[data-v=telefono]').forEach(i => i.value = V.telefono); const q = partirDir(V.direccion); $$('[data-dir]').forEach(i => i.value = q[i.dataset.dir]); } }
    $('#totalV').textContent = plata(totalVenta());
  }
});
$('#app').addEventListener('change', async e => {
  const id = e.target.dataset.subir;
  if (id && e.target.files[0]) { const l = e.target.closest('label'), t = $('span', l); t.textContent = 'Subiendo…'; try { await api('guardar', { que: 'platos', datos: { id, foto: (await api('subirFoto', { datos: await achicar(e.target.files[0]) })).id } }); await leer(true); avisar('Foto subida'); } catch (er) { t.textContent = 'Subir foto'; avisar(er.message, true); if (er.sesion) alVencer(); } return; }
  if (['desde', 'hasta'].includes(e.target.id) && e.target.value) { rango[e.target.id] = e.target.value; pedirResumen(); } });
$('#app').addEventListener('submit', e => {
  if (e.target.id !== 'ajustes') return; e.preventDefault(); const f = e.target;
  ocupado($('.pri', f), async () => {
    const x = Object.fromEntries(new FormData(f)); ['pedidosWeb', 'retiro', 'conEnvio', 'agotarSinStock', 'comandaAuto', 'usarColor'].forEach(k => x[k] = f[k].checked ? 'si' : 'no');
    x.medios = $$('[data-medio]', f).filter(i => i.checked).map(i => i.dataset.medio).join(',') || 'efectivo'; x.horarios = JSON.stringify(Object.fromEntries($$('[data-dia]', f).map(i => [i.dataset.dia, i.value.trim()])));
    const a = $('#logo', f).files[0]; if (a) x.logo = (await api('subirFoto', { datos: await achicar(a, 400) })).id;
    await api('guardarConfig', { datos: x }); await leer(true); avisar('Ajustes guardados');
  });
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && D) leer().catch(() => {}); });
arrancar();
