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
    var packs = sim.querySelectorAll(".roi-pack");
    var val = function (id) { var v = parseFloat(String(el(id).value).replace(",", ".")); return v > 0 ? v : 0; };
    var euro = function (v) { return Math.round(v).toLocaleString("fr-FR") + "\u00a0€"; };
    var dec = function (v) { return v.toLocaleString("fr-FR", { maximumFractionDigits: 1 }); };

    var simulate = function () {
      var cout = Number(sim.querySelector('.roi-pack[aria-pressed="true"]').dataset.prix);
      var marge = val("marge"), ventes = val("ventes"), hausse = Number(el("hausse").value);
      var plus = ventes * hausse / 100;            // ventes en plus par mois
      var gain = plus * marge;                     // gain en plus par mois
      var net = gain * 12 - cout;                  // gain net au bout d'un an
      var seuil = gain > 0 ? cout / gain : Infinity; // mois nécessaires pour rembourser la vidéo

      el("hausse-val").textContent = hausse + "\u00a0%";
      el("k-ventes").textContent = marge > 0 ? Math.ceil(cout / marge) : "?";
      el("k-delai").textContent = seuil === Infinity ? "" :
        seuil < 1 ? "soit environ " + Math.max(1, Math.round(seuil * 30)) + " jours" : "soit environ " + dec(seuil) + " mois";
      el("k-mois").textContent = "+" + euro(gain);
      el("k-plus").textContent = "avec " + dec(plus) + " vente" + (plus >= 2 ? "s" : "") + " en plus par mois";
      el("k-an").textContent = (net >= 0 ? "+" : "−") + euro(Math.abs(net));

      // Courbe : on part de −prix de la vidéo, puis le gain s'accumule chaque mois
      var W = 520, H = 250, L = 12, R = 12, T = 30, B = 34;
      var yMax = Math.max(net, cout * 0.6), yMin = -cout;
      var x = function (m) { return L + (m / 12) * (W - L - R); };
      var y = function (v) { return T + ((yMax - v) / (yMax - yMin)) * (H - T - B); };
      var p = function (m, v) { return x(m).toFixed(1) + "," + y(v).toFixed(1); };
      var z = y(0).toFixed(1), rembourse = seuil <= 12;
      var svg = "";
      if (rembourse) {
        svg += '<polygon points="' + x(0) + "," + z + " " + p(0, -cout) + " " + x(seuil).toFixed(1) + "," + z + '" fill="#ff5a4d" opacity=".28"/>';
        svg += '<polygon points="' + x(seuil).toFixed(1) + "," + z + " " + p(12, net) + " " + x(12) + "," + z + '" fill="#ffd21e" opacity=".3"/>';
      } else {
        svg += '<polygon points="' + x(0) + "," + z + " " + p(0, -cout) + " " + p(12, net) + " " + x(12) + "," + z + '" fill="#ff5a4d" opacity=".28"/>';
      }
      svg += '<line x1="' + L + '" y1="' + z + '" x2="' + (W - R) + '" y2="' + z + '" stroke="#6b675e" stroke-width="1.5" stroke-dasharray="5 5"/>';
      svg += '<polyline points="' + p(0, -cout) + " " + p(12, net) + '" fill="none" stroke="#ffd21e" stroke-width="4" stroke-linecap="round"/>';
      svg += '<circle cx="' + x(0) + '" cy="' + y(-cout).toFixed(1) + '" r="5" fill="#ff5a4d"/>';
      if (rembourse) {
        var bx = x(seuil), fin = seuil > 8;
        svg += '<circle cx="' + bx.toFixed(1) + '" cy="' + z + '" r="7" fill="#0f0f11" stroke="#ffd21e" stroke-width="3"/>';
        svg += '<text x="' + (bx + (fin ? -12 : 12)).toFixed(1) + '" y="' + (Number(z) + 20) + '" fill="#fff" font-size="14" font-weight="700" text-anchor="' + (fin ? "end" : "start") + '">Vidéo remboursée</text>';
      }
      svg += '<circle cx="' + x(12) + '" cy="' + y(net).toFixed(1) + '" r="5" fill="#ffd21e"/>';
      svg += '<text x="' + (x(12) - 10) + '" y="' + (y(net) - 10).toFixed(1) + '" fill="#ffd21e" font-size="19" font-weight="800" text-anchor="end">' + (net >= 0 ? "+" : "−") + euro(Math.abs(net)) + "</text>";
      [[0, "Aujourd'hui", "start"], [3, "3 mois", "middle"], [6, "6 mois", "middle"], [9, "9 mois", "middle"], [12, "1 an", "end"]].forEach(function (t) {
        svg += '<text x="' + x(t[0]) + '" y="' + (H - 8) + '" fill="#a9a59b" font-size="13" text-anchor="' + t[2] + '">' + t[1] + "</text>";
      });
      el("roi-chart").innerHTML = svg;
    };

    packs.forEach(function (b) {
      b.addEventListener("click", function () {
        packs.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        simulate();
      });
    });
    ["marge", "ventes", "hausse"].forEach(function (id) { el(id).addEventListener("input", simulate); });
    simulate();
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
