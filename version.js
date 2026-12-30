// Si el equipo guardó una versión vieja, la cambia sola. Al publicar cambios: subir este número, version.txt y los ?v= de las páginas.
window.VERSION_APP = '6';
(function () {
  function mirar() {
    fetch('version.txt?' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (v) {
      v = v.replace(/\s/g, ''); if (!/^\d+$/.test(v) || v === window.VERSION_APP) return;
      if (new RegExp('[?&]v=' + v + '(&|$)').test(location.search)) return; // ya se intentó con esta versión
      if (document.querySelector('dialog')) return;
      var q = location.search.replace(/([?&])v=\d+&?/, '$1').replace(/[?&]$/, ''); location.replace(location.pathname + q + (q ? '&' : '?') + 'v=' + v);
    }).catch(function () {});
  }
  mirar(); if (/tele\.html$/.test(location.pathname)) setInterval(mirar, 600000);
})();
