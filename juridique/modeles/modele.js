/* Modèles imprimables : bouton « Imprimer ». Les champs en pointillé se remplissent à l'écran ou à la main. */
(function () {
  document.querySelectorAll("[data-imprimer]").forEach(function (b) {
    b.addEventListener("click", function () { window.print(); });
  });
})();
