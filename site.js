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

  /* --- Simulateur : ventes par mois sans vidéo et avec une vidéo, ventes en plus et gain sur un an.
         La hausse est fixe : +21,8 %, moyenne mesurée par Amazon (voir la note sous le graphique).
         Tout part des chiffres saisis par le visiteur ; le prix de la vidéo n'est pas déduit. --- */
  var sim = document.getElementById("rentabilite");
  if (sim) {
    var HAUSSE = 21.8;
    var el = function (id) { return document.getElementById(id); };
    var chart = el("roi-chart");
    var val = function (id) { var v = parseFloat(String(el(id).value).replace(",", ".")); return v > 0 && isFinite(v) ? v : 0; };
    var nb = function (v) { return v.toLocaleString("fr-FR", { maximumFractionDigits: 1 }); };
    var euro = function (v) { return Math.round(v).toLocaleString("fr-FR") + "\u00a0€"; };
    var court = function (v) { return v >= 1e6 ? nb(v / 1e6) + "\u00a0M€" : v >= 1e5 ? nb(v / 1e3) + "\u00a0k€" : euro(v); };
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var seen = false, largeur = 0;

    // Pas « rond » pour les graduations (100, 250, 500, 1 000…)
    var niceStep = function (max) {
      var raw = max / 4, pow = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), n = raw / pow;
      return (n <= 1 ? 1 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow;
    };

    var simulate = function (animate) {
      var ventes = val("ventes"), marge = val("marge");
      var avec = ventes * (1 + HAUSSE / 100);        // ventes par mois avec une vidéo
      var plus = ventes * HAUSSE / 100;              // ventes en plus par mois
      var sansAn = ventes * marge * 12;              // marge sur un an, sans vidéo
      var gainAn = plus * marge * 12;                // marge en plus sur un an
      var avecAn = sansAn + gainAn;

      el("k-sans").textContent = ventes ? nb(ventes) : "?";
      el("k-avec").textContent = ventes ? nb(avec) : "?";
      el("k-plus").textContent = ventes ? "+" + nb(plus * 12) : "?";
      el("k-mois").textContent = ventes ? "soit " + nb(plus) + " vente" + (plus >= 2 ? "s" : "") + " en plus par mois" : "indiquez vos ventes par mois";
      el("k-an").textContent = gainAn ? "+" + euro(gainAn) : "?";

      // ----- Graphique : la marge qui s'accumule sur douze mois, sans vidéo et avec une vidéo.
      //       L'axe vertical part de zéro ; l'écart entre les deux courbes est le gain. -----
      largeur = Math.round(chart.getBoundingClientRect().width);
      var W = Math.max(260, Math.min(900, largeur || 900)), petit = W < 560;
      var H = petit ? 290 : 380, L = petit ? 60 : 78, R = petit ? 14 : 26, T = 40, B = petit ? 34 : 42;
      var fs = petit ? 12 : 14, cls = animate ? " draw" : "";
      var f = function (n) { return n.toFixed(1); };
      var x = function (m) { return L + (m / 12) * (W - L - R); };
      var mois = petit ? [[0, "Aujourd'hui", "start"], [6, "6 mois", "middle"], [12, "1 an", "end"]]
                       : [[0, "Aujourd'hui", "start"], [3, "3 mois", "middle"], [6, "6 mois", "middle"], [9, "9 mois", "middle"], [12, "1 an", "end"]];
      var o = '<defs><linearGradient id="simg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd21e" stop-opacity=".12"/><stop offset="1" stop-color="#ffd21e" stop-opacity=".7"/></linearGradient></defs>';
      chart.setAttribute("viewBox", "0 0 " + W + " " + H);
      mois.forEach(function (t) {
        o += '<text x="' + f(x(t[0])) + '" y="' + (H - 12) + '" fill="#8d897f" font-size="' + fs + '" text-anchor="' + t[2] + '">' + t[1] + "</text>";
      });

      if (!(sansAn > 0)) {
        // Un champ est vide : on garde l'axe et on demande les chiffres, sans rien inventer
        o += '<line x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - R) + '" y2="' + (H - B) + '" stroke="#2c2c32" stroke-width="1"/>';
        o += '<text x="' + f((L + W - R) / 2) + '" y="' + f((T + H - B) / 2) + '" fill="#fff" font-size="' + (petit ? 15 : 18) + '" font-weight="700" text-anchor="middle">Indiquez vos ventes et votre marge</text>';
        chart.innerHTML = o;
        chart.setAttribute("aria-label", "Graphique en attente : indiquez vos ventes par mois et votre marge sur une vente.");
        return;
      }

      var step = niceStep(avecAn * 1.22);
      var yMax = Math.ceil(avecAn * 1.22 / step) * step;
      var y = function (v) { return T + (1 - v / yMax) * (H - T - B); };
      var x0 = x(0), x12 = x(12), y0 = y(0), yS = y(sansAn), yA = y(avecAn);

      // graduations, à partir de zéro
      for (var g = 0; g <= yMax + step / 2; g += step) {
        o += '<line x1="' + L + '" y1="' + f(y(g)) + '" x2="' + (W - R) + '" y2="' + f(y(g)) + '" stroke="#2c2c32" stroke-width="1"/>';
        o += '<text x="' + (L - 10) + '" y="' + f(y(g) + 4.5) + '" fill="#8d897f" font-size="' + fs + '" text-anchor="end">' + court(g) + "</text>";
      }

      // l'écart entre les deux courbes : le gain
      o += '<polygon class="sim-fade' + cls + '" points="' + f(x0) + "," + f(y0) + " " + f(x12) + "," + f(yA) + " " + f(x12) + "," + f(yS) + '" fill="url(#simg)"/>';

      // « sans vidéo » en pointillés, « avec une vidéo » en trait plein
      o += '<line x1="' + f(x0) + '" y1="' + f(y0) + '" x2="' + f(x12) + '" y2="' + f(yS) + '" stroke="#a9a59b" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 8"/>';
      o += '<path class="sim-line' + cls + '" pathLength="1" d="M' + f(x0) + " " + f(y0) + " L" + f(x12) + " " + f(yA) + '" fill="none" stroke="#ffd21e" stroke-width="' + (petit ? 5 : 6) + '" stroke-linecap="round"/>';

      // arrivée à un an : l'écart mesuré, et le gain écrit au bout
      var txt = "+" + euro(gainAn), gros = Math.min(petit ? 26 : 34, (W - L - R) * 0.7 / (txt.length * 0.56));
      o += '<g class="sim-fade' + cls + '">';
      o += '<line x1="' + f(x12) + '" y1="' + f(yS) + '" x2="' + f(x12) + '" y2="' + f(yA) + '" stroke="#fff" stroke-width="2.5"/>';
      o += '<circle cx="' + f(x12) + '" cy="' + f(yS) + '" r="5.5" fill="#a9a59b" stroke="#1b1b1f" stroke-width="2.5"/>';
      o += '<circle cx="' + f(x12) + '" cy="' + f(yA) + '" r="8" fill="#ffd21e" stroke="#1b1b1f" stroke-width="3"/>';
      o += '<text x="' + f(x12 - 2) + '" y="' + f(yA - 18) + '" fill="#ffd21e" font-size="' + f(gros) + '" font-weight="800" text-anchor="end">' + txt + "</text>";
      o += '<text x="' + f(x12 - 2) + '" y="' + f(yA - 24 - gros) + '" fill="#fff" font-size="' + fs + '" font-weight="700" text-anchor="end">Gain en un an</text>';
      o += "</g>";

      chart.innerHTML = o;
      chart.setAttribute("aria-label", "Marge cumulée sur douze mois : " + euro(sansAn) + " sans vidéo, " + euro(avecAn) + " avec une vidéo, soit " + euro(gainAn) + " de plus.");
    };

    ["marge", "ventes"].forEach(function (id) { el(id).addEventListener("input", function () { simulate(false); }); });
    simulate(false);

    // Le graphique est redessiné à la largeur de l'écran : pas de défilement horizontal sur téléphone
    var attente = null;
    window.addEventListener("resize", function () {
      clearTimeout(attente);
      attente = setTimeout(function () {
        if (Math.round(chart.getBoundingClientRect().width) !== largeur) simulate(false);
      }, 150);
    });

    // La courbe se dessine la première fois qu'elle arrive à l'écran
    if (!still && "IntersectionObserver" in window) {
      var simIo = new IntersectionObserver(function (entries) {
        if (!seen && entries[0].isIntersecting) { seen = true; simulate(true); simIo.disconnect(); }
      }, { threshold: 0.35 });
      simIo.observe(chart);
    }
  }

  /* --- Vidéos : après accord du visiteur (consentement.js), elles tournent sans le son
         quand elles sont à l'écran et se lancent avec le son au clic.
         Sans accord, aucun lecteur YouTube ou Vimeo ne se charge tout seul : la vignette locale
         reste affichée, et un clic affiche une courte information avant de charger la vidéo. --- */
  var videos = document.querySelectorAll(".video[data-yt], .video[data-vimeo]");
  if (!videos.length) return;
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Sans consentement.js, on se comporte comme si le visiteur n'avait rien accepté
  var accord = window.BonneIdConsent || {
    etat: function () { return false; },
    demander: function (service, suite) { suite(); },
    surChangement: function () {}
  };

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
    f.referrerPolicy = "strict-origin-when-cross-origin";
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

  // Libellé du bouton : « Avec le son » quand la vidéo tourne déjà, « Lire la vidéo » sinon
  function labels() {
    var tourne = accord.etat() === true && !calm;
    videos.forEach(function (box) {
      var btn = box.querySelector(".video-play");
      if (btn && btn.lastChild) btn.lastChild.textContent = tourne ? " Avec le son" : " Lire la vidéo";
    });
  }

  videos.forEach(function (box) {
    var btn = box.querySelector(".video-play");
    if (btn) btn.addEventListener("click", function () {
      accord.demander(box.dataset.vimeo ? "vimeo" : "youtube", function () {
        box.dataset.sound = "1";
        mount(box, true);
        btn.remove();
      });
    });
  });
  labels();

  var io = null;
  function autoplay() {
    labels();
    if (accord.etat() !== true) {
      // Refus ou retrait de l'accord : on arrête les lecteurs lancés automatiquement
      if (io) { io.disconnect(); io = null; }
      videos.forEach(function (box) { if (!box.dataset.sound) unmount(box); });
      return;
    }
    if (io || calm || !("IntersectionObserver" in window)) return;
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var box = e.target;
        if (box.dataset.sound) return;
        if (e.isIntersecting) { if (!box.querySelector("iframe")) mount(box, false); }
        else unmount(box);
      });
    }, { threshold: 0.4 });
    videos.forEach(function (box) { io.observe(box); });
  }
  accord.surChangement(autoplay);
  autoplay();
})();
