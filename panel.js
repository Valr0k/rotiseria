'use strict';
let NEG = (PARAM.get('n') || (ES_DEMO ? 'demo' : leerLocal('rot_ultimo') || '')).toLowerCase();
const K_SES = () => 'rot_sesion_' + (ES_DEMO ? 'demo_' : '') + NEG;
let sesion = NEG ? leerLocal(K_SES()) : null, D = null, vista = 'pedidos', filtro = '', catVenta = '', sonados = null, reloj = 0, resumen = null, rango = null, leyendo = null;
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
const ESTADO = { nuevo: 'Nuevo', preparando: 'En preparación', listo: 'Listo', camino: 'En camino', entregado: 'Entregado', cancelado: 'Cancelado' };
const TIPO = { mostrador: 'Mostrador', retiro: 'Retira', envio: 'Envío' };
const VISTAS = [['pedidos', 'Pedidos'], ['vender', 'Vender'], ['menu', 'Menú y precios', 'Menú'], ['caja', 'Caja'], ['insumos', 'Stock'], ['clientes', 'Clientes'], ['ventas', 'Ventas', '', 1], ['zonas', 'Envíos', '', 1], ['qr', 'Tele, carta y QR'], ['ajustes', 'Ajustes']];
const baseUrl = () => location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
const urlMenu = carta => baseUrl() + 'menu.html?n=' + NEG + (carta ? '&carta=1' : '') + (PARAM.get('demo') ? '&demo=1' : '');
const api = (accion, d) => llamar(accion, { pase: sesion?.pase, ...d });

window.alVencer = () => { sesion = null; D = null; guardarLocal(K_SES(), null); clearInterval(reloj); $$('dialog').forEach(d => d.close()); entrada(); };
function entrada() {
  $('#app').innerHTML = `${ES_DEMO ? '<div class="cinta-demo">Demostración: los datos quedan solo en este navegador</div>' : ''}<div class="entrada"><form class="tarjeta"><h1>Entrar al local</h1><br>
  <label ${PARAM.get('n') || ES_DEMO ? 'hidden' : ''}>Código del negocio <small>(está en tu link)</small><input name="negocio" required value="${esc(NEG)}" autocapitalize="none"></label>
  <label>Usuario <small>(vacío si sos el dueño)</small><input name="usuario" autocomplete="username" autocapitalize="none"></label><label>Clave<input name="clave" type="password" required autocomplete="current-password" ${ES_DEMO ? 'value="demo1234"' : ''}></label><button class="pri ancho">Entrar</button>${ES_DEMO ? '<p class="nota" style="margin-top:.8rem">Dueño: demo1234. Empleada: Lucía / lucia1234.</p>' : ''}</form></div>`;
  $('form').onsubmit = e => { e.preventDefault(); const x = Object.fromEntries(new FormData(e.target)); ocupado($('.pri', e.target), async () => { NEG = x.negocio.trim().toLowerCase(); const r = await llamar('entrar', x); sesion = { pase: r.pase, rol: r.rol }; guardarLocal(K_SES(), sesion); if (!ES_DEMO) guardarLocal('rot_ultimo', NEG); vista = 'pedidos'; await arrancar(); }); };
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
  const n = D.pedidos.filter(p => p.estado === 'nuevo').length, p = pocos().length, g = v => v === 'pedidos' && n ? `<span class="globo">${n}</span>` : v === 'insumos' && p ? `<span class="globo" title="Queda poco">${p}</span>` : '';
  $('.lado').innerHTML = `<h2>${esc(cfg('nombre'))}</h2>` + visibles().map(v => `<button data-vista="${v[0]}" class="${vista === v[0] ? 'si' : ''}" ${vista === v[0] ? 'aria-current="page"' : ''}>${v[1]}${g(v[0])}</button>`).join('') + '<button data-h="salir" style="margin-top:auto">Salir</button>';
  const abajo = visibles().slice(0, 4), otra = !abajo.some(v => v[0] === vista);
  $('.abajo').innerHTML = abajo.map(v => `<button data-vista="${v[0]}" class="${vista === v[0] ? 'si' : ''}">${v[2] || v[1]}${g(v[0])}</button>`).join('') + `<button data-h="mas" class="${otra ? 'si' : ''}">Más</button>`;
  document.title = (n ? `(${n}) ` : '') + cfg('nombre');
}
function pintar() {
  if (!$('.panel')) $('#app').innerHTML = `${ES_DEMO ? '<div class="cinta-demo">Demostración: los datos quedan solo en este navegador</div>' : ''}<div class="panel"><nav class="lado" aria-label="Secciones"></nav><main></main></div><nav class="abajo" aria-label="Secciones"></nav>`;
  menuLado(); const y = scrollY; $('main').className = ''; $('main').innerHTML = (D.servidor ? '' : '<p class="recado" style="margin-bottom:1rem;border-radius:8px">Falta actualizar el script de Google. Hasta entonces, la carga rápida, las compras y los estilos no se guardan.</p>') + PANTALLAS[vista](); ponerFotos(NEG); scrollTo({ top: y, behavior: 'instant' });
}
const titulo = (t, b = '') => `<div class="titulo"><h1>${t}</h1><div class="fila">${b}</div></div>`;
const boton = (h, t, clase = '', extra = '') => `<button data-h="${h}" class="${clase}" ${extra}>${t}</button>`;

function siguiente(p) { return p.estado === 'nuevo' ? ['preparando', 'Aceptar'] : p.estado === 'preparando' ? (p.tipo === 'mostrador' ? ['entregado', 'Entregar'] : ['listo', 'Está listo']) : p.estado === 'listo' && p.tipo === 'envio' ? ['camino', 'Salió'] : ['entregado', 'Entregado']; }
const itemTxt = i => `${num(i.q)}${i.u === 'kg' && !i.m ? ' kg' : ' ×'} ${i.m ? '½ ' : ''}${i.u === 'docena' ? 'doc. ' : ''}${i.n}`;
function tarjetaPedido(p) {
  const s = siguiente(p);
  return `<article class="tarjeta pedido ${p.estado}"><div class="fila entre"><h2>#${p.numero} ${esc(p.cliente || TIPO[p.tipo])}</h2><span class="num">${hora(p.fecha)}</span></div>
  <div class="fila"><span class="sello">${TIPO[p.tipo]}</span>${p.origen === 'web' ? '<span class="sello am">Web</span>' : ''}<span class="sello ${p.pagado ? 'ok' : 'no'}">${p.pagado ? 'Cobrado · ' + MEDIO[p.medio] : 'Falta cobrar' + (p.origen === 'web' ? ' · ' + MEDIO[p.medio] : '')}</span></div>
  ${p.direccion ? `<p style="margin-top:.5rem"><b>${esc(p.direccion)}</b>${p.zona ? ' · ' + esc(p.zona) : ''}</p>` : ''}${p.telefono ? `<p><a href="tel:${esc(p.telefono.replace(/[^\d+]/g, ''))}">${esc(p.telefono)}</a></p>` : ''}
  <ul>${p.items.map(i => `<li><b>${esc(itemTxt(i))}</b>${i.nota ? `<i>${esc(i.nota)}</i>` : ''}</li>`).join('')}</ul>${p.nota ? `<p class="nota">Nota: ${esc(p.nota)}</p>` : ''}
  <div class="total cond" style="font-size:1.4rem"><span>Total</span><span class="num">${plata(p.total)}</span></div>
  <div class="fila">${['entregado', 'cancelado'].includes(p.estado) ? '' : `<button class="pri" data-estado="${s[0]}" data-id="${p.id}">${s[1]}</button>`}${!p.pagado && !['nuevo', 'cancelado'].includes(p.estado) ? `<button data-cobrar="${p.id}">Cobrar</button>` : ''}${p.estado !== 'nuevo' ? `<button data-comanda="${p.id}">Comanda</button>` : ''}<button data-pedido="${p.id}">Más</button></div></article>`;
}
const PANTALLAS = {
  pedidos() {
    const l = [...D.pedidos].sort((a, b) => a.fecha < b.fecha ? -1 : 1), act = e => l.filter(p => e.includes(p.estado)), fin = act(['entregado', 'cancelado']).reverse();
    const deben = fin.filter(p => p.estado === 'entregado' && !p.pagado), b = (t, x) => x.length ? `<h2 style="margin-bottom:.6rem">${t} (${x.length})</h2><div class="columnas">${x.map(tarjetaPedido).join('')}</div>` : '';
    const activos = b('Nuevos', act(['nuevo'])) + b('En preparación', act(['preparando'])) + b('Listos y en camino', act(['listo', 'camino'])) + b('Entregados sin cobrar', deben);
    return titulo('Pedidos', boton('nuevaVenta', 'Nuevo pedido', 'pri')) + (activos || '<div class="tarjeta vacio">No hay pedidos en curso. Los que entren por la web aparecen acá con un sonido.</div><br>') +
      `<h2 style="margin-bottom:.6rem">Últimos</h2><div class="lista">${fin.filter(p => p.pagado || p.estado === 'cancelado').slice(0, 40).map(filaPedido).join('') || '<p class="vacio">Todavía no hay pedidos terminados.</p>'}</div>`;
  },
  vender() {
    const f = filtro.toLowerCase(), l = D.platos.filter(p => !p.oculto && (!catVenta || p.categoria === catVenta) && (!f || p.nombre.toLowerCase().includes(f)));
    setTimeout(() => $('main').classList.toggle('con-barra', V.items.length > 0));
    return titulo(V.editando ? 'Cambiar pedido #' + V.editando.numero : 'Vender', boton('libre', 'Otro producto') + (V.items.length || V.editando ? boton('vaciar', V.editando ? 'No cambiar' : 'Vaciar') : '')) +
      `<div class="venta"><div><input class="campo" id="buscar" type="search" placeholder="Buscar plato" aria-label="Buscar plato" value="${esc(filtro)}" style="margin-bottom:.6rem"><div class="chips"><button data-cat="" class="${catVenta ? '' : 'si'}">Todo</button>${D.categorias.map(c => `<button data-cat="${c.id}" class="${catVenta === c.id ? 'si' : ''}">${esc(c.nombre)}</button>`).join('')}</div>
      <div class="grilla">${l.map(p => { const a = p.agotado || sinStock(p); return `<button data-sumar="${p.id}" class="${a ? 'apagado' : ''}">${imagen(p)}<span>${esc(p.nombre)}</span><span>${a ? '<span class="sello no">Agotado</span> ' : ''}<b class="num cond">${plata(p.promo || p.precio)}</b>${p.modo === 'unidad' ? '' : ' <small class="nota">' + MODO[p.modo] + '</small>'}</span></button>`; }).join('') || `<p class="vacio">${D.platos.length ? 'No hay platos con ese nombre.' : 'Cargá tus platos en «Menú».'}</p>`}</div></div>
      <aside class="tarjeta" id="cuenta">${cuenta()}</aside></div>${V.items.length ? `<button class="pri barra-venta" data-h="irCuenta"><span>Ver cuenta</span><span class="num">${plata(totalVenta())}</span></button>` : ''}`;
  },
  menu() {
    const f = filtro.toLowerCase();
    return titulo('Menú y precios', dueno() ? boton('plato', 'Nuevo plato', 'pri') + boton('rapida', 'Pegar una lista') + boton('planilla', 'Editar todos') + boton('aumentar', 'Aumentar') + boton('categorias', 'Categorías') : '') +
      `<input class="campo" id="buscar" type="search" placeholder="Buscar plato" aria-label="Buscar plato" value="${esc(filtro)}" style="margin-bottom:1rem">` +
      (D.categorias.map(c => { const l = D.platos.filter(p => p.categoria === c.id && (!f || p.nombre.toLowerCase().includes(f))); return l.length ? `<h2 style="margin-bottom:.5rem">${esc(c.nombre)}</h2><div class="lista">${l.map(p => `<div class="renglon ${p.oculto ? 'apagado' : ''}">${imagen(p, 'mini')}<div class="crece"><b>${esc(p.nombre)}</b> ${p.destacado ? '<span class="sello am">Destacado</span>' : ''} ${p.oculto ? '<span class="sello">Oculto</span>' : ''}${!p.agotado && sinStock(p) ? '<span class="sello no">Sin insumos</span>' : ''}<br><span class="num">${p.promo ? `<s>${plata(p.precio)}</s>${plata(p.promo)}` : plata(p.precio)} ${MODO[p.modo]}${p.media ? ` · ½ ${plata(p.media)}` : ''}</span>${txtAlcanza(p) ? '<br>' + txtAlcanza(p) : ''}</div><button data-agotar="${p.id}" class="${p.agotado ? 'mal-b' : ''}" aria-pressed="${!!p.agotado}">${p.agotado ? 'Agotado' : 'Hay'}</button>${dueno() ? `<button data-plato="${p.id}">Editar</button>` : ''}</div>`).join('')}</div>` : ''; }).join('') || (f ? '<div class="tarjeta vacio">No hay platos con ese nombre.</div>' : '<div class="tarjeta vacio">Todavía no hay platos. Lo más rápido es «Pegar una lista»: copiás tu menú de WhatsApp o de un documento y se carga solo.</div>'));
  },
  caja() {
    if (!dueno()) return titulo('Caja') + `<div class="tarjeta" style="max-width:460px"><p>Al terminar el turno, contá el efectivo y cerrá la caja. El dueño ve el resultado.</p><br>${boton('cerrarCaja', 'Cerrar caja', 'pri')}</div>`;
    const c = D.caja, f = (t, n, s = '') => `<tr><td>${t}</td><td class="d num">${s}${plata(n)}</td></tr>`;
    return titulo('Caja', boton('gasto', 'Gasto o retiro') + boton('cerrarCaja', 'Cerrar caja', 'pri')) + `<div class="venta"><div><div class="tarjeta"><h2>Efectivo que tiene que haber</h2><p class="nota">${c.desde ? `Desde el cierre del ${fecha(c.desde)} a las ${hora(c.desde)}` : 'Desde que empezaste a usar la app'}</p><table class="tabla">${f('Quedó en la caja', c.fondo)}${f('Ventas en efectivo', c.ventas, '+ ')}${f('Cobros de fiado', c.cobros, '+ ')}${c.aportes ? f('Plata que agregaste', c.aportes, '+ ') : ''}${f('Gastos, retiros y devoluciones', c.salidas, '− ')}</table><div class="total cond"><span>Total</span><span class="num">${plata(c.esperado)}</span></div><p class="nota">Además entraron ${plata(c.otros)} por transferencia, tarjeta o Mercado Pago.</p></div><br>
      <h2 style="margin-bottom:.5rem">Cierres</h2><div class="lista">${D.cierres.map(x => `<div class="renglon"><div class="crece"><b>${fecha(x.fecha)} ${hora(x.fecha)}</b> · ${esc(x.usuario)}<br><span class="nota">Contó ${plata(x.contado)}, dejó ${plata(x.deja)}</span></div><span class="sello ${Math.abs(x.diferencia) < 1 ? 'ok' : 'no'}">${Math.abs(x.diferencia) < 1 ? 'Justo' : (x.diferencia > 0 ? 'Sobró ' : 'Faltó ') + plata(Math.abs(x.diferencia))}</span></div>`).join('') || '<p class="vacio">Todavía no cerraste la caja.</p>'}</div></div>
      <div><h2 style="margin-bottom:.5rem">Gastos y retiros</h2><div class="lista">${D.gastos.map(g => `<div class="renglon"><div class="crece">${esc(g.concepto)}<br><span class="nota">${fecha(g.fecha)} · ${{ gasto: 'Gasto', retiro: 'Retiro', aporte: 'Aporte', devolucion: 'Devolución' }[g.tipo]} · ${MEDIO[g.medio] || ''}</span></div><b class="num">${plata(g.monto)}</b></div>`).join('') || '<p class="vacio">Sin gastos cargados.</p>'}</div></div></div>`;
  },
  insumos() {
    const pl = D.platos.filter(p => !p.oculto && alcanza(p) !== null).sort((a, b) => alcanza(a) - alcanza(b)), pr = D.presentaciones || [];
    return titulo('Stock', boton('comprar', 'Cargar compra', 'pri') + (D.insumos.length ? boton('contar', 'Contar stock') : '') + (dueno() ? boton('insumo', 'Nuevo insumo') : '')) + `<div class="venta"><div>
      <h2 style="margin-bottom:.5rem">Lo que hay</h2><div class="lista">${[...D.insumos].sort((a, b) => (a.stock > a.minimo) - (b.stock > b.minimo) || a.nombre.localeCompare(b.nombre)).map(i => `<div class="renglon"><div class="crece"><b>${esc(i.nombre)}</b> ${i.stock <= i.minimo ? '<span class="sello no">Queda poco</span>' : ''}<br><b class="num cond" style="font-size:1.3rem">${num(i.stock)}</b> <span class="nota">${esc(i.unidad)}</span></div><button data-mover="${i.id}">Se tiró</button>${dueno() ? `<button data-insumo="${i.id}">Editar</button>` : ''}</div>`).join('') || `<div class="vacio"><p>Tocá «Cargar compra» y escribí lo que compraste, por ejemplo «5 pata y muslo». Lo que no exista se crea solo.</p>${dueno() ? '<br>' + boton('ejemploPollo', 'Cargar pollo entero y sus piezas') : ''}</div>`}</div>
      ${dueno() ? `<div class="fila entre" style="margin-bottom:.5rem"><h2>Lo que compro armado</h2>${boton('presentacion', 'Agregar')}</div><p class="nota" style="margin-bottom:.6rem">Un pollo entero, un cajón o una bolsa: al comprarlo se suma lo que trae adentro.</p><div class="lista">${pr.map(x => `<button class="renglon" data-pres="${x.id}"><span class="crece"><b>${esc(x.nombre)}</b><br><span class="nota">Trae ${esc(aTexto(x.contenido, ', '))}</span></span></button>`).join('') || '<p class="vacio">Ejemplo: «Pollo entero» trae 2 pata y muslo y 2 pechugas.</p>'}</div>` : ''}</div>
      <div><h2 style="margin-bottom:.5rem">Para cuánto alcanza</h2><div class="lista">${pl.map(p => `<div class="renglon">${imagen(p, 'mini')}<span class="crece">${esc(p.nombre)}</span><span class="cond ${alcanza(p) < 4 ? 'alcanza poco' : ''}" style="font-size:1.4rem">${num(alcanza(p))}</span></div>`).join('') || '<p class="vacio">Editá un plato y poné qué lleva. Acá vas a ver cuántos podés vender.</p>'}</div>
      ${D.stock ? `<h2 style="margin-bottom:.5rem">Movimientos</h2><div class="lista">${D.stock.map(m => `<div class="renglon"><span class="crece"><b>${{ compra: 'Compra', conteo: 'Conteo', merma: 'Se tiró', ingreso: 'Entró' }[m.tipo] || ''}</b> ${esc(m.detalle)}<br><span class="nota">${fecha(m.fecha)} ${hora(m.fecha)} · ${esc(m.usuario)}</span></span></div>`).join('') || '<p class="vacio">Todavía no hay compras.</p>'}</div>` : ''}</div></div>`;
  },
  clientes() {
    const l = [...D.clientes].sort((a, b) => b.saldo - a.saldo || a.nombre.localeCompare(b.nombre)), t = l.reduce((s, c) => s + Math.max(0, c.saldo), 0);
    return titulo('Clientes', boton('cliente', 'Nuevo cliente', 'pri')) + (t ? `<p style="margin-bottom:.8rem">Te deben <b class="num">${plata(t)}</b> en total.</p>` : '') + `<div class="lista">${l.map(c => `<button class="renglon" data-cuenta="${c.id}"><span class="crece"><b>${esc(c.nombre)}</b><br><span class="nota">${esc([c.telefono, c.direccion].filter(Boolean).join(' · '))}</span></span>${c.saldo ? `<span class="sello ${c.saldo > 0 ? 'no' : 'ok'}">${c.saldo > 0 ? 'Debe ' : 'A favor '}${plata(Math.abs(c.saldo))}</span>` : ''}</button>`).join('') || '<p class="vacio">Cargá clientes para poder fiarles y completar sus datos de envío.</p>'}</div>`;
  },
  zonas: () => titulo('Zonas de envío', boton('zona', 'Nueva zona', 'pri')) + (cfg('conEnvio') !== 'si' ? '<p class="recado" style="margin-bottom:.8rem;border-radius:8px">El menú web no ofrece envío. Activalo en Ajustes.</p>' : '') + `<div class="lista">${D.zonas.map(z => `<button class="renglon" data-zona="${z.id}"><span class="crece"><b>${esc(z.nombre)}</b>${z.minimo ? `<br><span class="nota">Pedido mínimo ${plata(z.minimo)}</span>` : ''}</span><b class="num">${z.costo ? plata(z.costo) : 'Sin cargo'}</b></button>`).join('') || '<p class="vacio">Cargá las zonas a las que llegás y cuánto cobrás en cada una.</p>'}</div>`,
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
    return titulo('Tele, carta y QR') + `<div class="columnas"><div class="tarjeta"><h2>Pantalla para la tele</h2><p class="nota" style="margin:.3rem 0 .9rem">Abrí este link en el navegador de la tele, o en una compu o tablet conectada, y tocá «Pantalla completa». Va pasando tus categorías con fotos y precios, y no muestra lo agotado. Se adapta sola a una tele acostada o parada.</p><div class="fila"><a href="${esc(urlTele())}" target="_blank"><button class="pri" type="button">Abrir pantalla</button></a><button data-copiar="${esc(urlTele())}">Copiar link</button></div><p class="nota" style="margin-top:.9rem">Lo que marques como «Destacado» en Menú sale en grande. Los segundos y el texto se cambian en Ajustes.</p></div>${caja('Carta para el local', 'Para el mostrador o la vidriera. El cliente escanea y ve platos y precios.', 1)}${caja('Pedidos por la web', 'Para WhatsApp, Instagram o los volantes. El cliente ve los precios y hace el pedido.', '')}</div><p class="nota">Cuando cambiás un precio, la tele, la carta y el menú se actualizan solos. No hace falta reimprimir el QR.</p>`;
  },
  ajustes() {
    if (!dueno()) return titulo('Ajustes') + `<div class="tarjeta"><p>Entraste como <b>${esc(D.usuario)}</b>. Los ajustes los cambia el dueño.</p><br>${boton('salir', 'Salir')}</div>`;
    const h = JSON.parse(cfg('horarios') || '{}'), t = (k, l, a = '', x = '') => `<label>${l}${a ? ` <small>${a}</small>` : ''}<input name="${k}" value="${esc(cfg(k))}" ${x}></label>`, s = (k, l) => `<label class="check"><input type="checkbox" name="${k}" ${cfg(k) === 'si' ? 'checked' : ''}>${l}</label>`, md = cfg('medios').split(',');
    return titulo('Ajustes') + `<div class="venta"><form id="ajustes" class="tarjeta"><h2>Tu local</h2><br>${t('nombre', 'Nombre', '', 'required maxlength="60"')}<div class="dos"><label>Color<input type="color" name="color" value="${esc(cfg('color'))}"></label><label>Logo<input type="file" id="logo" accept="image/*"></label></div>${cfg('logo') ? `<div class="fila" style="margin-bottom:.8rem"><img class="mini" data-foto="${cfg('logo')}" alt="Logo actual"><button type="button" class="link" data-h="sinLogo">Quitar logo</button></div>` : ''}${t('direccion', 'Dirección')}${t('whatsapp', 'WhatsApp', 'con código de país: 5491155550101', 'inputmode="tel"')}${t('instagram', 'Instagram')}${t('aviso', 'Cartel en el menú', 'ej.: Hoy locro')}
      <h2 style="margin:1rem 0 .6rem">Estilo</h2><div class="estilos">${[['cadena', 'Cadena', '#c81d25', '#ffc914', "'Lilita One'", 400], ['parrilla', 'Parrilla', '#16181a', '#ff9f1c', 'Oswald', 700], ['fresca', 'Fresca', '#ddefe3', '#0b7a4b', 'Figtree', 800]].map(e => `<label><input type="radio" name="estilo" value="${e[0]}" ${(cfg('estilo') || 'cadena') === e[0] ? 'checked' : ''}><span style="background:${e[2]};color:${e[3]};font-family:${e[4]};font-weight:${e[5]}">${e[1]}</span></label>`).join('')}</div>${s('usarColor', 'Usar mi color en vez del color del estilo')}
      <h2 style="margin:1rem 0 .6rem">Tele del local</h2>${t('teleSegundos', 'Segundos por pantalla', 'de 5 a 60', 'type="number" min="5" max="60"')}${t('teleTexto', 'Texto al pie', 'opcional', 'maxlength="100" placeholder="Escaneá y pedí desde tu celular"')}
      <h2 style="margin:1rem 0 .6rem">Pedidos por la web</h2>${s('pedidosWeb', 'Recibir pedidos por la web')}${s('retiro', 'El cliente puede pasar a buscar')}${s('conEnvio', 'Hacemos envíos')}${s('agotarSinStock', 'Mostrar agotado cuando faltan insumos')}${t('demora', 'Demora', 'ej.: 30 a 45 minutos')}<p style="font-weight:600">Formas de pago</p>${['efectivo', 'transferencia', 'mercadopago', 'tarjeta'].map(m => `<label class="check"><input type="checkbox" data-medio="${m}" ${md.includes(m) ? 'checked' : ''}>${MEDIO[m]}</label>`).join('')}${t('alias', 'Alias para transferencias')}
      <h2 style="margin:1rem 0 .3rem">Horarios</h2><p class="nota" style="margin-bottom:.6rem">Ejemplo: 11:00-15:00, 19:30-00:30. Dejá vacío el día que no abrís. Si no cargás ninguno, figura siempre abierto.</p>${['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((d, i) => `<label>${d}<input data-dia="${i + 1}" value="${esc(h[i + 1] || '')}"></label>`).join('')}
      <h2 style="margin:1rem 0 .6rem">Impresión</h2><label>Ancho del papel<select name="anchoTicket"><option value="80" ${cfg('anchoTicket') === '80' ? 'selected' : ''}>80 mm</option><option value="58" ${cfg('anchoTicket') === '58' ? 'selected' : ''}>58 mm</option></select></label>${s('comandaAuto', 'Abrir la comanda al tomar un pedido')}${t('pieTicket', 'Texto al pie del ticket')}<button class="pri ancho">Guardar ajustes</button></form>
      <div><div class="tarjeta"><div class="fila entre"><h2>Empleados</h2>${boton('empleado', 'Agregar')}</div><p class="nota" style="margin:.4rem 0">Toman pedidos, cobran y marcan agotados. No ven ventas, gastos ni la caja.</p>${D.empleados.map(e => `<button class="renglon" data-empleado="${e.id}"><span class="crece">${esc(e.nombre)}</span></button>`).join('')}</div><br><div class="tarjeta fila">${boton('clave', 'Cambiar mi clave')}${boton('salir', 'Salir')}${ES_DEMO ? boton('reiniciar', 'Reiniciar demo') : ''}</div></div></div>`;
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
  ${V.tipo !== 'mostrador' ? `<label>Teléfono<input data-v="telefono" type="tel" value="${esc(V.telefono)}"></label>` : ''}${V.tipo === 'envio' ? `<label>Dirección<input data-v="direccion" value="${esc(V.direccion)}"></label><label>Zona<select data-v="zona"><option value="">${V.editando?.zona ? esc(V.editando.zona) + ' · ' + plata(V.editando.envio) : 'Sin costo de envío'}</option>${D.zonas.map(z => `<option value="${z.id}" ${V.zona === z.id ? 'selected' : ''}>${esc(z.nombre)} · ${plata(z.costo)}</option>`).join('')}</select></label>` : ''}
  <div class="dos"><label>Descuento $<input data-v="descuento" type="number" min="0" inputmode="numeric" value="${V.descuento || ''}"></label><label>Nota<input data-v="nota" value="${esc(V.nota)}"></label></div>
  <div class="total cond"><span>Total</span><span class="num" id="totalV">${plata(totalVenta())}</span></div>
  ${V.editando ? boton('guardarCambio', 'Guardar cambios', 'pri ancho') : `${boton('cobrarVenta', 'Cobrar', 'pri ancho')}<br><br>${boton('tomarPedido', 'Tomar pedido y cobrar después', 'ancho')}`}`;
}
function sumar(id, m) {
  const p = de('platos', id); let i = V.items.find(x => x.p === id && !!x.m === !!m && !x.nota), viejo = V.editando?.items.find(x => x.p === id && !!x.m === !!m);
  const paso = p.modo === 'kg' && !m ? .25 : 1; if (i) i.q = Math.round((i.q + paso) * 1000) / 1000; else V.items.push({ p: id, n: p.nombre, m: m ? 1 : 0, q: p.modo === 'kg' && !m ? .5 : 1, nota: '', ...(viejo ? { precio: viejo.precio } : {}) }); pintar();
}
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
  const ver = () => { const l = leerMenu($('#lista', d).value), p = l.filter(x => !x.esCat), k = n => llano(n).replace(/[^a-z0-9]+/g, ' ').trim(); $('#sinCat', d).hidden = !p.some(x => !x.categoria); $('#listaP', d).hidden = !l.length; $('#listaP', d).innerHTML = l.map(x => { if (x.esCat) return `<p class="cat"><span>${esc(x.nombre)}</span><span class="nota">categoría</span></p>`; const y = D.platos.find(z => k(z.nombre) === k(x.nombre)); return `<p><span>${esc(dibujo(x))} ${esc(x.nombre)} ${y ? '<span class="sello">Cambia precio</span>' : ''}</span><b class="num">${y && y.precio !== x.precio ? `<s>${plata(y.precio)}</s>` : ''}${plata(x.precio)}${x.modo === 'unidad' ? '' : ' ' + MODO[x.modo]}${x.media ? ' · ½ ' + plata(x.media) : ''}</b></p>`; }).join(''); $('.pri', d).textContent = p.length ? `Cargar ${p.length} ${p.length === 1 ? 'plato' : 'platos'}` : 'Cargar'; };
  $('#lista', d).addEventListener('input', ver); $('#sinCat select', d).addEventListener('change', ver); $('.pri', d).textContent = 'Cargar';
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
  ${cajaInsumos('lleva', 'Qué lleva <small>(para descontar del stock; la mitad gasta la mitad)</small>', aTexto(b?.receta), '1 pata y muslo&#10;300 g papas')}<label>Foto <small>(si no ponés, sale un dibujo)</small><input type="file" accept="image/*" id="foto"></label>${o?.foto ? '<label class="check"><input type="checkbox" id="sinFoto">Quitar la foto actual</label>' : ''}
  <details><summary>Más opciones</summary><label>Descripción<textarea name="descripcion" rows="2" maxlength="300">${esc(b?.descripcion)}</textarea></label><div class="dos">${campo('promo', 'Precio de promo', b?.promo || '', PESOS, 'opcional')}${campo('orden', 'Orden en el menú', o?.orden ?? D.platos.length + 1, NUM)}</div><label>Dibujo<select name="dibujo"><option value="">Automático</option>${[...new Set(DIBUJOS.map(x => x[1]))].map(x => `<option ${b?.dibujo === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label class="check"><input type="checkbox" id="destacado" ${b?.destacado ? 'checked' : ''}>Destacarlo en la tele</label><label class="check"><input type="checkbox" id="oculto" ${b?.oculto ? 'checked' : ''}>No mostrarlo en el menú</label></details>${o ? '<button type="button" class="link" id="copiar">Duplicar este plato</button><br><br>' : ''}`, async (x, f) => {
    if (x.categoria === 'nueva') { if (!x.catNueva.trim()) throw new Error('Poné el nombre de la categoría.'); const ya = D.categorias.find(c => llano(c.nombre) === llano(x.catNueva.trim())); x.categoria = ya ? ya.id : (await api('guardar', { que: 'categorias', datos: { nombre: x.catNueva, orden: D.categorias.length + 1 } })).id; if (!ya) { D.categorias.push({ id: x.categoria, nombre: x.catNueva.trim(), orden: 99 }); } }
    const receta = JSON.stringify(await resolver(leerTexto($('#lleva', f).value))), a = $('#foto', f).files[0]; let foto = $('#sinFoto', f)?.checked ? '' : o?.foto || ''; if (a) foto = (await api('subirFoto', { datos: await achicar(a) })).id;
    delete x.catNueva; await api('guardar', { que: 'platos', datos: { ...x, id: o?.id, foto, receta, destacado: $('#destacado', f).checked, oculto: $('#oculto', f).checked } });
  }, borrarX('platos', o)), f = $('form', d), cat = () => { $('#catN', d).hidden = f.categoria.value !== 'nueva'; };
  f.categoria.addEventListener('change', cat); cat(); activarCaja(d, 'lleva', false, x => `${num(x.c)} ${esc(unidadDe(x))}${x.i && x.c > 0 ? ` · alcanza para ${num(Math.max(0, Math.floor(x.i.stock / x.c + 1e-6)))}` : ''}`);
  $('#copiar', d)?.addEventListener('click', () => { d.close(); formPlato(null, o); });
}
const formCliente = o => formulario(o ? 'Editar cliente' : 'Nuevo cliente', campo('nombre', 'Nombre', o?.nombre, 'required maxlength="80"') + campo('telefono', 'Teléfono', o?.telefono, 'type="tel"') + campo('direccion', 'Dirección', o?.direccion) + campo('nota', 'Nota', o?.nota), guardarX('clientes', o), dueno() && borrarX('clientes', o));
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
const irA = v => { vista = v; filtro = ''; $('.panel') && pintar(); scrollTo({ top: 0, behavior: 'instant' }); };
const ACCIONES = {
  salir: () => alVencer(), nuevaVenta: () => { V = V.editando ? ventaVacia() : V; irA('vender'); },
  mas() { const d = abrirDialogo(`<button class="x" data-cerrar aria-label="Cerrar">×</button><h2>${esc(cfg('nombre'))}</h2>${visibles().slice(4).map(v => `<button class="renglon" data-ir="${v[0]}">${v[1]}</button>`).join('')}<button class="renglon" data-ir="">Salir</button>`); d.addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (!b) return; d.close(); b.dataset.ir ? irA(b.dataset.ir) : alVencer(); }); },
  vaciar() { const e = V.editando; V = ventaVacia(); e ? irA('pedidos') : pintar(); }, irCuenta: () => $('#cuenta').scrollIntoView(),
  comprar: formCompra, contar: formContar, presentacion: () => formPresentacion(), rapida: formRapida, planilla: formPlanilla,
  ejemploPollo(b) { ocupado(b, async () => { const r = await resolver(leerTexto('2 pata y muslo\n2 pechuga\n2 ala')); await api('guardar', { que: 'presentaciones', datos: { nombre: 'Pollo entero', contenido: JSON.stringify(r) } }); await leer(true); avisar('Listo. Si tu pollo trae otra cosa, editalo'); }); },
  libre: () => formularioLibre(), plato: () => formPlato(), categorias: formCategorias, aumentar: formAumento, insumo: () => formInsumo(), cliente: () => formCliente(), zona: () => formZona(),
  cobrarVenta() {
    pedirMedio(totalVenta(), V.clienteId, (b, medio, clienteId, d) => ocupado(b, async () => { const r = await api('pedidoCrear', { ...datosVenta(), clienteId, medio, entregado: $('#ya', d).checked }); d.close(); await leer(true); avisar(`Pedido #${r.pedido.numero} cobrado`); terminarVenta(r.pedido, r.pedido.estado === 'preparando'); }), `<label class="check"><input type="checkbox" id="ya" ${V.tipo === 'mostrador' ? 'checked' : ''}>Ya se lo lleva</label><br>`);
  },
  tomarPedido(b) { ocupado(b, async () => { const r = await api('pedidoCrear', datosVenta()); await leer(true); avisar(`Pedido #${r.pedido.numero} tomado`); terminarVenta(r.pedido, true); }); },
  guardarCambio(b) { ocupado(b, async () => { const r = await api('pedidoEditar', { ...datosVenta(), mantenerZona: true }); vista = 'pedidos'; await leer(true); avisar('Pedido cambiado'); terminarVenta(r.pedido, r.pedido.estado === 'preparando'); }); },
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
  if (x.vista) irA(x.vista); else if (x.h) ACCIONES[x.h](b);
  else if (x.estado) { const p = de('pedidos', x.id), nuevo = p.estado === 'nuevo'; hacer(b, 'pedidoEstado', { id: x.id, estado: x.estado }).then(r => { if (r && nuevo && cfg('comandaAuto') === 'si') imprimirTicket(r.pedido, true); }); }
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
  if (t.dataset.v) {
    V[t.dataset.v] = t.value;
    if (t.dataset.v === 'cliente') { const c = D.clientes.find(k => k.nombre === t.value); V.clienteId = c?.id || ''; if (c) { V.telefono = V.telefono || c.telefono; V.direccion = V.direccion || c.direccion; $$('[data-v=telefono],[data-v=direccion]').forEach(i => i.value = V[i.dataset.v]); } }
    $('#totalV').textContent = plata(totalVenta());
  }
});
$('#app').addEventListener('change', e => { if (['desde', 'hasta'].includes(e.target.id) && e.target.value) { rango[e.target.id] = e.target.value; pedirResumen(); } });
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
