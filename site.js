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

  /* --- Simulateur : ventes en plus, gain, et courbe du gain cumulé sur 12 mois.
         Tout part des chiffres saisis par le visiteur, rien n'est promis par le site. --- */
  var sim = document.getElementById("rentabilite");
  if (sim) {
    var el = function (id) { return document.getElementById(id); };
    var packs = sim.querySelectorAll(".sim-pack");
    var val = function (id) { var v = parseFloat(String(el(id).value).replace(",", ".")); return v > 0 ? v : 0; };
    var euro = function (v) { return Math.round(v).toLocaleString("fr-FR") + "\u00a0€"; };
    var signed = function (v) { return (v >= 0 ? "+" : "−") + euro(Math.abs(v)); };
    var dec = function (v) { return v.toLocaleString("fr-FR", { maximumFractionDigits: 1 }); };
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var seen = false;

    // Pas « rond » pour les graduations (100, 250, 500, 1 000…)
    var niceStep = function (max) {
      var raw = max / 4, pow = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), n = raw / pow;
      return (n <= 1 ? 1 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow;
    };

    var simulate = function (animate) {
      var cout = Number(sim.querySelector('.sim-pack[aria-pressed="true"]').dataset.prix);
      var marge = val("marge"), ventes = val("ventes"), hausse = Number(el("hausse").value);
      var plus = ventes * hausse / 100;              // ventes en plus par mois
      var gain = plus * marge;                       // gain en plus par mois
      var net = gain * 12 - cout;                    // gain net au bout d'un an
      var seuil = gain > 0 ? cout / gain : Infinity; // mois nécessaires pour rembourser la vidéo
      var delai = seuil === Infinity ? "" : seuil < 1 ? Math.max(1, Math.round(seuil * 30)) + " jours" : dec(seuil) + " mois";

      el("hausse").style.setProperty("--fill", ((hausse - 1) / 49 * 100) + "%");
      el("hausse-val").textContent = "+" + dec(hausse) + "\u00a0%";
      el("k-ventes").textContent = marge > 0 ? Math.ceil(cout / marge) : "?";
      el("k-delai").textContent = delai ? "soit au bout d'environ " + delai : "indiquez vos chiffres";
      el("k-mois").textContent = "+" + euro(gain);
      el("k-plus").textContent = "avec " + dec(plus) + " vente" + (plus >= 2 ? "s" : "") + " en plus par mois";
      el("k-an").textContent = signed(net);

      // ----- Courbe : on part de −prix de la vidéo, puis le gain s'accumule chaque mois -----
      var W = 900, H = 380, L = 70, R = 28, T = 46, B = 46;
      var step = niceStep(Math.max(net, cout));
      var yMax = Math.max(step, Math.ceil(Math.max(net, cout * 0.5) * 1.12 / step) * step);
      var yMin = -Math.max(cout, yMax * 0.3);
      var x = function (m) { return L + (m / 12) * (W - L - R); };
      var y = function (v) { return T + ((yMax - v) / (yMax - yMin)) * (H - T - B); };
      var f = function (n) { return n.toFixed(1); };
      var at = function (m) { return gain * m - cout; };
      var z = y(0), ok = seuil <= 12, cls = animate ? " draw" : "";
      var o = '<defs><linearGradient id="simg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd21e" stop-opacity=".55"/><stop offset="1" stop-color="#ffd21e" stop-opacity=".04"/></linearGradient></defs>';

      // graduations
      for (var g = step; g <= yMax + 1; g += step) {
        o += '<line x1="' + L + '" y1="' + f(y(g)) + '" x2="' + (W - R) + '" y2="' + f(y(g)) + '" stroke="#2c2c32" stroke-width="1"/>';
        o += '<text x="' + (L - 12) + '" y="' + f(y(g) + 5) + '" fill="#8d897f" font-size="14" text-anchor="end">+' + euro(g) + "</text>";
      }
      o += '<text x="' + (L - 12) + '" y="' + f(z + 5) + '" fill="#8d897f" font-size="14" text-anchor="end">0\u00a0€</text>';
      [[0, "Aujourd'hui", "start"], [3, "3 mois", "middle"], [6, "6 mois", "middle"], [9, "9 mois", "middle"], [12, "1 an", "end"]].forEach(function (t) {
        o += '<text x="' + f(x(t[0])) + '" y="' + (H - 14) + '" fill="#8d897f" font-size="14" text-anchor="' + t[2] + '">' + t[1] + "</text>";
      });

      // zones : rouge tant que la vidéo n'est pas remboursée, jaune ensuite
      if (ok) {
        o += '<polygon class="sim-fade' + cls + '" points="' + f(x(0)) + "," + f(z) + " " + f(x(0)) + "," + f(y(-cout)) + " " + f(x(seuil)) + "," + f(z) + '" fill="#ff5a4d" opacity=".35"/>';
        o += '<polygon class="sim-fade' + cls + '" points="' + f(x(seuil)) + "," + f(z) + " " + f(x(12)) + "," + f(y(net)) + " " + f(x(12)) + "," + f(z) + '" fill="url(#simg)"/>';
      } else {
        o += '<polygon class="sim-fade' + cls + '" points="' + f(x(0)) + "," + f(z) + " " + f(x(0)) + "," + f(y(-cout)) + " " + f(x(12)) + "," + f(y(net)) + " " + f(x(12)) + "," + f(z) + '" fill="#ff5a4d" opacity=".3"/>';
      }

      // ligne « sans vidéo » et courbe « avec la vidéo »
      o += '<line x1="' + L + '" y1="' + f(z) + '" x2="' + (W - R) + '" y2="' + f(z) + '" stroke="#8d897f" stroke-width="2" stroke-dasharray="6 6"/>';
      o += '<path class="sim-line' + cls + '" pathLength="1" d="M' + f(x(0)) + " " + f(y(-cout)) + " L" + f(x(12)) + " " + f(y(net)) + '" fill="none" stroke="#ffd21e" stroke-width="6" stroke-linecap="round"/>';

      // légende
      o += '<line x1="' + L + '" y1="22" x2="' + (L + 30) + '" y2="22" stroke="#ffd21e" stroke-width="6" stroke-linecap="round"/><text x="' + (L + 40) + '" y="27" fill="#fff" font-size="14.5" font-weight="700">Votre gain avec la vidéo</text>';
      o += '<line x1="' + (L + 232) + '" y1="22" x2="' + (L + 262) + '" y2="22" stroke="#8d897f" stroke-width="2" stroke-dasharray="6 6"/><text x="' + (L + 272) + '" y="27" fill="#a9a59b" font-size="14.5">Sans vidéo</text>';

      // départ : le prix de la vidéo
      o += '<circle cx="' + f(x(0)) + '" cy="' + f(y(-cout)) + '" r="7" fill="#ff5a4d" stroke="#1b1b1f" stroke-width="3"/>';
      o += '<circle cx="' + (L + 396) + '" cy="22" r="6" fill="#ff5a4d"/><text x="' + (L + 410) + '" y="27" fill="#ff9a8a" font-size="14.5">Départ : −' + euro(cout) + ", le prix de la vidéo</text>";

      // étapes à 3 et 6 mois
      [3, 6].forEach(function (m) {
        var v = at(m);
        o += '<g class="sim-fade' + cls + '"><circle cx="' + f(x(m)) + '" cy="' + f(y(v)) + '" r="6" fill="#1b1b1f" stroke="#ffd21e" stroke-width="3"/>';
        o += '<text x="' + f(x(m) - 12) + '" y="' + f(y(v) - 14) + '" fill="#fff" font-size="17" font-weight="800" text-anchor="end">' + signed(v) + "</text></g>";
      });

      // point de remboursement
      if (ok) {
        var bx = x(seuil), left = seuil > 8, txt = "Vidéo remboursée en " + delai, w = txt.length * 7.6 + 28;
        var px = left ? bx - 14 - w : bx + 14, py = Math.min(z + 12, H - B - 34);
        o += '<g class="sim-fade' + cls + '"><rect x="' + f(px) + '" y="' + f(py) + '" width="' + f(w) + '" height="30" rx="15" fill="#fff"/>';
        o += '<text x="' + f(px + w / 2) + '" y="' + f(py + 20) + '" fill="#0f0f11" font-size="14.5" font-weight="800" text-anchor="middle">' + txt + "</text></g>";
        o += '<circle cx="' + f(bx) + '" cy="' + f(z) + '" r="9" fill="#fff" stroke="#ffd21e" stroke-width="4"/>';
      }

      // arrivée à un an
      o += '<g class="sim-fade' + cls + '"><circle cx="' + f(x(12)) + '" cy="' + f(y(net)) + '" r="9" fill="#ffd21e" stroke="#1b1b1f" stroke-width="3"/>';
      o += '<text x="' + f(x(12) - 16) + '" y="' + f(y(net) - 16) + '" fill="' + (net >= 0 ? "#ffd21e" : "#ff9a8a") + '" font-size="30" font-weight="800" text-anchor="end">' + signed(net) + "</text></g>";

      el("roi-chart").innerHTML = o;
    };

    packs.forEach(function (b) {
      b.addEventListener("click", function () {
        packs.forEach(function (p2) { p2.setAttribute("aria-pressed", p2 === b ? "true" : "false"); });
        simulate(false);
      });
    });
    ["marge", "ventes"].forEach(function (id) { el(id).addEventListener("input", function () { simulate(false); }); });
    // Le curseur part de 21,8 % (moyenne Amazon) ; dès qu'on le déplace, il avance par pourcentages entiers
    el("hausse").addEventListener("input", function () {
      this.value = Math.round(Number(this.value));
      simulate(false);
    });
    simulate(false);

    // La courbe se dessine la première fois qu'elle arrive à l'écran
    if (!still && "IntersectionObserver" in window) {
      var simIo = new IntersectionObserver(function (entries) {
        if (!seen && entries[0].isIntersecting) { seen = true; simulate(true); simIo.disconnect(); }
      }, { threshold: 0.35 });
      simIo.observe(el("roi-chart"));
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
