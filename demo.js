/* Demo: imita las planillas de Google en el navegador y corre el mismo Codigo.gs. También la usan las pruebas. */
(function (raiz) {
  'use strict';
  var K = []; (function () { var n = 2; while (K.length < 64) { var p = true; for (var i = 2; i * i <= n; i++) if (n % i === 0) { p = false; break; } if (p) { var r = Math.pow(n, 1 / 3); K.push(((r - Math.floor(r)) * 4294967296) | 0); } n++; } })();
  var H0 = [2, 3, 5, 7, 11, 13, 17, 19].map(function (n) { var r = Math.sqrt(n); return ((r - Math.floor(r)) * 4294967296) | 0; });
  function sha(b) {
    var l = b.length, m = b.slice(); m.push(128); while (m.length % 64 !== 56) m.push(0);
    for (var i = 7; i >= 0; i--) m.push(Math.floor(l * 8 / Math.pow(2, i * 8)) & 255);
    var h = H0.slice(), w = new Array(64);
    function rr(x, n) { return (x >>> n) | (x << (32 - n)); }
    for (var o = 0; o < m.length; o += 64) {
      for (i = 0; i < 16; i++) w[i] = (m[o + i * 4] << 24) | (m[o + i * 4 + 1] << 16) | (m[o + i * 4 + 2] << 8) | m[o + i * 4 + 3];
      for (; i < 64; i++) { var a = w[i - 15], c = w[i - 2]; w[i] = (w[i - 16] + (rr(a, 7) ^ rr(a, 18) ^ (a >>> 3)) + w[i - 7] + (rr(c, 17) ^ rr(c, 19) ^ (c >>> 10))) | 0; }
      var v = h.slice();
      for (i = 0; i < 64; i++) {
        var t1 = (v[7] + (rr(v[4], 6) ^ rr(v[4], 11) ^ rr(v[4], 25)) + ((v[4] & v[5]) ^ (~v[4] & v[6])) + K[i] + w[i]) | 0;
        var t2 = ((rr(v[0], 2) ^ rr(v[0], 13) ^ rr(v[0], 22)) + ((v[0] & v[1]) ^ (v[0] & v[2]) ^ (v[1] & v[2]))) | 0;
        v = [(t1 + t2) | 0, v[0], v[1], v[2], (v[3] + t1) | 0, v[4], v[5], v[6]];
      }
      for (i = 0; i < 8; i++) h[i] = (h[i] + v[i]) | 0;
    }
    var s = []; h.forEach(function (x) { s.push((x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255); }); return s;
  }
  function bytes(t) { return Array.from(new TextEncoder().encode(String(t))); }
  function hmac(t, k) {
    k = bytes(k); if (k.length > 64) k = sha(k); while (k.length < 64) k.push(0);
    return sha(k.map(function (x) { return x ^ 92; }).concat(sha(k.map(function (x) { return x ^ 54; }).concat(bytes(t)))));
  }
  function crear(guardado) {
    var E = guardado || { libros: {}, props: {}, n: 0 }, cache = {}, reloj = { corre: 0 };
    function Hoja(d) { this.d = d; }
    Hoja.prototype = {
      getLastRow: function () { return this.d.f.length; }, getLastColumn: function () { return (this.d.f[0] || []).length; },
      getMaxRows: function () { return this.d.max; }, getMaxColumns: function () { return this.d.maxC || 26; }, insertColumnsAfter: function (x, n) { this.d.maxC = (this.d.maxC || 26) + n; }, insertRowsAfter: function (x, n) { this.d.max += n; },
      deleteRow: function (n) { this.d.f.splice(n - 1, 1); }, setFrozenRows: function () {}, hideSheet: function () {}, getName: function () { return this.d.n; },
      getRange: function (r, c, nr, nc) {
        var f = this.d.f, max = this.d.max; if (r + nr - 1 > max) throw new Error('Fuera de la hoja');
        return {
          getValues: function () { var o = []; for (var i = 0; i < nr; i++) { var x = []; for (var j = 0; j < nc; j++) { var v = (f[r - 1 + i] || [])[c - 1 + j]; x.push(v === undefined ? '' : v); } o.push(x); } return o; },
          setValues: function (vs) {
            if (vs.length !== nr || vs[0].length !== nc) throw new Error('Tamaño incorrecto');
            for (var i = 0; i < nr; i++) { while (f.length < r + i) f.push([]); for (var j = 0; j < nc; j++) { var v = vs[i][j]; if (typeof v === 'string') { if (v.charAt(0) === '=') throw new Error('¡Fórmula!'); if (v.length > 50000) throw new Error('Celda muy larga'); if (v.charAt(0) === "'") v = v.slice(1); } f[r - 1 + i][c - 1 + j] = v; } }
            return this;
          },
          setNumberFormats: function () { return this; }, setFontWeight: function () { return this; }
        };
      }
    };
    function Libro(id) { this.id = id; this.d = E.libros[id]; if (!this.d) throw new Error('No existe la planilla'); }
    Libro.prototype = {
      getId: function () { return this.id; }, getSheets: function () { return this.d.map(function (x) { return new Hoja(x); }); },
      getSheetByName: function (n) { var x = this.d.filter(function (y) { return y.n === n; })[0]; return x ? new Hoja(x) : null; },
      insertSheet: function (n) { var x = { n: n, f: [], max: 1000 }; this.d.push(x); return new Hoja(x); },
      deleteSheet: function (h) { this.d.splice(this.d.indexOf(h.d), 1); }
    };
    var g = {
      SpreadsheetApp: { create: function () { var id = 'libro' + (++E.n); E.libros[id] = [{ n: 'Hoja 1', f: [], max: 1000 }]; return new Libro(id); }, openById: function (id) { return new Libro(id); }, flush: function () {} },
      PropertiesService: { getScriptProperties: function () { return { getProperty: function (k) { return E.props[k] || null; }, setProperty: function (k, v) { E.props[k] = v; } }; } },
      CacheService: { getScriptCache: function () { return {
        get: function (k) { return cache[k] && cache[k].t > Date.now() + reloj.corre ? cache[k].v : null; }, put: function (k, v, s) { if (v.length > 100000) throw new Error('Muy grande'); cache[k] = { v: v, t: Date.now() + reloj.corre + s * 1000 }; },
        remove: function (k) { delete cache[k]; }, removeAll: function (l) { l.forEach(function (k) { delete cache[k]; }); } }; } },
      LockService: { getUserLock: function () { return { waitLock: function () {}, releaseLock: function () {} }; }, getScriptLock: function () { return { waitLock: function () {}, releaseLock: function () {} }; } },
      ContentService: { MimeType: { JSON: 'json' }, createTextOutput: function (t) { return { t: t, setMimeType: function () { return this; } }; } },
      Utilities: {
        Charset: { UTF_8: 'utf8' }, getUuid: function () { return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return Math.floor(Math.random() * 16).toString(16); }); },
        computeHmacSha256Signature: function (t, k) { return hmac(t, k); },
        base64EncodeWebSafe: function (b) { return btoa(String.fromCharCode.apply(null, b)).replace(/\+/g, '-').replace(/\//g, '_'); },
        formatDate: function (d, z, f) {
          var p = {}; new Intl.DateTimeFormat('en-CA', { timeZone: z, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
          if (f === 'u') return String(new Date(p.year + '-' + p.month + '-' + p.day + 'T12:00:00Z').getUTCDay() || 7);
          return f.replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day).replace('HH', p.hour).replace('mm', p.minute).replace('ss', p.second).replace('SSS', String(d.getMilliseconds()).padStart(3, '0'));
        }
      }
    };
    return { g: g, E: E, cache: cache, reloj: reloj };
  }
  function arrancar(codigo, guardado, Fecha) {
    var m = crear(guardado), n = Object.keys(m.g), consola = { log: function () {}, error: function (x) { console.error(x); } };
    var api = new Function(n.join(','), 'console', 'Date', codigo + '\n;return {doPost:doPost,configurar:configurar,franjas_:franjas_,abierto_:abierto_};').apply(null, n.map(function (k) { return m.g[k]; }).concat([consola, Fecha || Date]));
    return { m: m, api: api, pedir: function (d) { return JSON.parse(api.doPost({ postData: { contents: JSON.stringify(d) } }).t); } };
  }
  function sembrar(s) {
    s.m.E.props.ADMIN_CLAVE = 'demo-demo-demo'; s.api.configurar();
    function p(d) { var r = s.pedir(d); if (!r.ok) throw new Error(d.accion + ': ' + r.error); return r; }
    p({ accion: 'negocioCrear', clave: 'demo-demo-demo', id: 'demo', nombre: 'Rotisería La Esquina', claveNegocio: 'demo1234' });
    var pase = p({ accion: 'entrar', negocio: 'demo', clave: 'demo1234' }).pase;
    function a(accion, d) { return p(Object.assign({ accion: accion, pase: pase }, d)); }
    a('guardarConfig', { datos: { direccion: 'Av. Siempreviva 742', aviso: 'Domingos: encargá tu pollo antes de las 12', conEnvio: 'si', medios: 'efectivo,transferencia,mercadopago', alias: 'demo.laesquina', demora: '30 a 45 minutos' } });
    var ins = {}; [['Pollos', 'unidad', 14, 4], ['Papas', 'kg', 25, 8], ['Milanesas', 'unidad', 30, 10], ['Tapas de empanada', 'unidad', 20, 36], ['Pata y muslo', 'unidad', 5, 4], ['Pechuga', 'unidad', 6, 4]].forEach(function (i) { ins[i[0]] = a('guardar', { que: 'insumos', datos: { nombre: i[0], unidad: i[1], stock: i[2], minimo: i[3] } }).id; });
    function trae(n, l) { a('guardar', { que: 'presentaciones', datos: { nombre: n, contenido: JSON.stringify(l.map(function (r) { return { i: ins[r[0]], c: r[1] }; })) } }); }
    trae('Pollo entero para trozar', [['Pata y muslo', 2], ['Pechuga', 2]]); trae('Cajón de pollos', [['Pollos', 10]]); trae('Bolsa de papas', [['Papas', 20]]);
    var cat = {}; a('leer', {}).categorias.forEach(function (c) { cat[c.nombre] = c.id; });
    [['Pollos', 'Pollo al spiedo', 'Con limón y provenzal', 'unidad', 16500, 9000, 0, [['Pollos', 1]]], ['Pollos', 'Pollo con papas', 'Pollo entero y papas fritas para 4', 'unidad', 23500, 12800, 21900, [['Pollos', 1], ['Papas', 1]]],
      ['Pollos', 'Pata y muslo con papas', 'Porción individual', 'porcion', 8900, 0, 0, [['Pata y muslo', 1], ['Papas', 0.3]]], ['Pollos', 'Suprema grillada', 'Con ensalada', 'porcion', 9400, 0, 0, [['Pechuga', 1]]],
      ['Minutas', 'Milanesa napolitana', 'Con papas fritas', 'porcion', 11800, 0, 0, [['Milanesas', 1], ['Papas', 0.3]]], ['Minutas', 'Tortilla de papas', 'Sale jugosa. Avisanos si la querés cocida', 'unidad', 9800, 5400, 0, [['Papas', 0.8]]],
      ['Guarniciones', 'Papas fritas', '', 'porcion', 5200, 0, 0, [['Papas', 0.4]]], ['Guarniciones', 'Ensalada rusa', '', 'kg', 9600, 0, 0, []],
      ['Empanadas', 'Empanadas de carne', 'Cortada a cuchillo', 'docena', 18000, 9500, 0, [['Tapas de empanada', 12]]], ['Empanadas', 'Empanada suelta', 'Carne, pollo, jamón y queso o humita', 'unidad', 1700, 0, 0, [['Tapas de empanada', 1]]],
      ['Bebidas', 'Gaseosa 1,5 L', '', 'unidad', 4200, 0, 0, []], ['Bebidas', 'Agua 500 ml', '', 'unidad', 1800, 0, 0, []]
    ].forEach(function (x, i) { a('guardar', { que: 'platos', datos: { categoria: cat[x[0]], nombre: x[1], descripcion: x[2], modo: x[3], precio: x[4], media: x[5], promo: x[6], orden: i + 1, agotado: x[1] === 'Ensalada rusa', destacado: x[1] === 'Pollo con papas' || x[1] === 'Empanadas de carne', receta: JSON.stringify(x[7].map(function (r) { return { i: ins[r[0]], c: r[1] }; })) } }); });
    var z = a('guardar', { que: 'zonas', datos: { nombre: 'Hasta 10 cuadras', costo: 1500, minimo: 0 } }).id; a('guardar', { que: 'zonas', datos: { nombre: 'Barrio norte', costo: 2800, minimo: 15000 } });
    var cli = a('guardar', { que: 'clientes', datos: { nombre: 'Marta (vecina)', telefono: '11 5555 0101', direccion: 'Mitre 120' } }).id;
    a('empleadoGuardar', { nombre: 'Lucía', clave: 'lucia1234' });
    var pl = {}; a('leer', {}).platos.forEach(function (x) { pl[x.nombre] = x.id; });
    function id(n) { return ('demopedidodemopedido' + n); }
    a('pedidoCrear', { id: id(1), tipo: 'mostrador', items: [{ p: pl['Pollo al spiedo'], q: 1 }, { p: pl['Papas fritas'], q: 2 }], medio: 'efectivo', entregado: true });
    a('pedidoCrear', { id: id(2), tipo: 'mostrador', items: [{ p: pl['Milanesa napolitana'], q: 2 }], medio: 'transferencia', entregado: true });
    a('pedidoCrear', { id: id(3), tipo: 'mostrador', cliente: 'Marta (vecina)', clienteId: cli, items: [{ p: pl['Tortilla de papas'], q: 1 }], medio: 'fiado', entregado: true });
    a('pedidoCrear', { id: id(4), tipo: 'envio', cliente: 'Diego', telefono: '11 5555 0102', direccion: 'Belgrano 455 · Piso 2 B · Entre Alsina y Moreno', zona: z, items: [{ p: pl['Pollo con papas'], q: 1 }, { p: pl['Gaseosa 1,5 L'], q: 1 }], nota: 'Tocar el timbre dos veces' });
    p({ accion: 'pedir', negocio: 'demo', id: id(5), nombre: 'Carla', telefono: '11 5555 0103', tipo: 'retiro', medio: 'efectivo', items: [{ p: pl['Empanadas de carne'], q: 1, m: 1, nota: 'bien cocidas' }, { p: pl['Pollo al spiedo'], q: 1, m: 1 }] });
    a('gasto', { tipo: 'gasto', concepto: 'Verdulería', monto: 8400, medio: 'efectivo' });
  }
  raiz.Demo = { arrancar: arrancar, sembrar: sembrar };
})(typeof window === 'undefined' ? globalThis : window);
