/* Applique les réglages de config.js et fait tourner les vidéos. */
(function () {
  var cfg = window.BONNE_ID || {};

  /* --- Malt, ville, année --- */
  if (cfg.maltUrl) {
    document.querySelectorAll("[data-malt]").forEach(function (el) { el.hidden = false; });
    document.querySelectorAll("[data-malt-link]").forEach(function (a) { a.href = cfg.maltUrl; });
    document.querySelectorAll("[data-malt-note]").forEach(function (el) { el.textContent = cfg.maltNote || ""; });
    document.querySelectorAll("[data-malt-avis]").forEach(function (el) { el.textContent = cfg.maltAvis || ""; });
  }
  if (cfg.ville) {
    document.querySelectorAll("[data-ville]").forEach(function (el) {
      el.textContent = " · " + cfg.ville;
      el.hidden = false;
    });
  }
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* --- Calcul de rentabilité : en combien de ventes la vidéo est remboursée --- */
  var marge = document.getElementById("marge");
  if (marge) {
    var packs = document.querySelectorAll(".roi-pack");
    var calc = function () {
      var pack = document.querySelector('.roi-pack[aria-pressed="true"]');
      var prix = Number(pack.dataset.prix);
      var m = parseFloat(String(marge.value).replace(",", "."));
      var n = document.getElementById("roi-n"), unit = document.getElementById("roi-unit"), text = document.getElementById("roi-text");
      if (!(m > 0)) { n.textContent = "?"; unit.textContent = "ventes"; text.textContent = "Indiquez votre marge sur une vente."; return; }
      var ventes = Math.ceil(prix / m);
      n.textContent = ventes;
      unit.textContent = ventes > 1 ? "ventes" : "vente";
      text.textContent = "Votre vidéo " + pack.dataset.nom + " à " + prix + "\u00a0€ HT est remboursée dès la " + ventes + (ventes > 1 ? "e" : "re") + " vente. Chaque vente qu'elle vous apporte ensuite, c'est de la marge.";
    };
    packs.forEach(function (b) {
      b.addEventListener("click", function () {
        packs.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        calc();
      });
    });
    marge.addEventListener("input", calc);
    calc();
  }

  /* --- Vidéos : elles tournent sans le son quand elles sont à l'écran,
         et se lancent avec le son au clic. --- */
  var videos = document.querySelectorAll(".video[data-yt], .video[data-vimeo]");
  if (!videos.length) return;
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function src(box, sound) {
    var id = box.dataset.vimeo;
    if (id) {
      var v = "https://player.vimeo.com/video/" + id + "?autoplay=1&playsinline=1&dnt=1";
      return sound ? v : v + "&background=1&muted=1&loop=1";
    }
    id = box.dataset.yt;
    var base = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&playsinline=1&rel=0&modestbranding=1";
    return sound ? base + "&controls=1" : base + "&mute=1&controls=0&loop=1&playlist=" + id + "&disablekb=1&iv_load_policy=3&fs=0";
  }

  function mount(box, sound) {
    unmount(box);
    var f = document.createElement("iframe");
    f.src = src(box, sound);
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.title = (box.querySelector("img") || {}).alt || "Vidéo";
    if (sound) {
      f.className = "on";
      f.setAttribute("allowfullscreen", "");
    } else {
      f.tabIndex = -1;
      f.setAttribute("aria-hidden", "true");
      // Garde la vignette le temps que le lecteur démarre (et que le titre YouTube s'efface)
      var delay = box.dataset.vimeo ? 2000 : 4500;
      f.addEventListener("load", function () { setTimeout(function () { f.classList.add("on"); }, delay); });
    }
    box.appendChild(f);
  }
  function unmount(box) {
    var f = box.querySelector("iframe");
    if (f) f.remove();
  }

  videos.forEach(function (box) {
    var btn = box.querySelector(".video-play");
    if (btn) btn.addEventListener("click", function () {
      box.dataset.sound = "1";
      mount(box, true);
      btn.remove();
    });
  });

  if (calm || !("IntersectionObserver" in window)) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var box = e.target;
      if (box.dataset.sound) return;
      if (e.isIntersecting) { if (!box.querySelector("iframe")) mount(box, false); }
      else unmount(box);
    });
  }, { threshold: 0.4 });
  videos.forEach(function (box) { io.observe(box); });
})();
