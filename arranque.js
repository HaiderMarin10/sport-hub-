/* Sport Hub — arranque.js
   Encoge la cabecera al bajar y pone la versión nueva sola. Va en un archivo aparte porque la
   barrera de seguridad de index.html no deja correr código escrito dentro de la página. */
// Encoger el hero al hacer scroll (mantiene títulos)
(function () {
  var sc = false;
  window.addEventListener("scroll", function () {
    var s = window.scrollY > 40;
    if (s !== sc) { sc = s; document.body.classList.toggle("sh-scrolled", s); }
  }, { passive: true });
})();
if ("serviceWorker" in navigator) {
  // Auto-actualización: cuando hay versión nueva, el SW nuevo toma el control y la página se recarga sola.
  var shRefreshing = false;
  var shHadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", function () {
    if (shRefreshing) return;
    shRefreshing = true;
    if (shHadController) window.location.reload(); // recarga solo en ACTUALIZACIONES, no en la 1ª instalación
  });
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" })
      .then(function (reg) {
        reg.update();
        setInterval(function () { reg.update(); }, 60 * 60 * 1000); // re-chequea cada hora si sigue abierta
      })
      .catch(function () {});
  });
}
