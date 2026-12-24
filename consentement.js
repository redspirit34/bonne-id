/* Consentement aux lecteurs vidéo YouTube et Vimeo (seuls traceurs tiers du site).
   - Tant que le visiteur n'a pas accepté : aucun lecteur ne se charge tout seul.
     Un clic sur une vidéo affiche une courte information, puis la charge (le clic vaut accord pour cette vidéo).
   - Le choix (accepter ou refuser) est gardé 6 mois sur l'appareil du visiteur, puis redemandé.
   - Le lien « Gérer mes cookies » ([data-cookies]) rouvre le panneau à tout moment.
   À charger avant site.js et identite/films.js. */
(function () {
  var CLE = "bonneid-consentement";
  var DUREE = 183 * 24 * 60 * 60 * 1000; // 6 mois
  var SERVICES = {
    youtube: { nom: "YouTube (Google)", url: "https://policies.google.com/privacy?hl=fr" },
    vimeo: { nom: "Vimeo", url: "https://vimeo.com/privacy" }
  };
  var ecouteurs = [];
  var memoire = null; // repli si le stockage local est indisponible (navigation privée stricte)

  function lire() {
    var brut = null;
    try { brut = window.localStorage.getItem(CLE); } catch (e) { return memoire; }
    if (!brut) return memoire;
    try {
      var c = JSON.parse(brut);
      if (typeof c.videos !== "boolean" || !c.date || Date.now() - new Date(c.date).getTime() > DUREE) {
        window.localStorage.removeItem(CLE);
        return null;
      }
      return c;
    } catch (e) { return null; }
  }
  function etat() { var c = lire(); return c ? c.videos : null; }
  function choisir(ok) {
    var c = { videos: !!ok, date: new Date().toISOString() };
    memoire = c;
    try { window.localStorage.setItem(CLE, JSON.stringify(c)); } catch (e) { /* choix gardé pour la page en cours */ }
    ecouteurs.forEach(function (f) { f(c.videos); });
  }

  function creer(tag, cls, texte) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (texte) el.textContent = texte;
    return el;
  }
  function bouton(texte, action) {
    var b = creer("button", "ck-btn", texte);
    b.type = "button";
    b.addEventListener("click", action);
    return b;
  }
  function lienConfidentialite(texte) {
    var a = creer("a", "", texte);
    a.href = (document.documentElement.getAttribute("data-racine") || "") + "confidentialite.html#cookies";
    return a;
  }

  /* ---------- Bandeau et panneau « Gérer mes cookies » (le même bloc) ---------- */
  var bandeau = null;
  function fermerBandeau() {
    if (bandeau) { bandeau.remove(); bandeau = null; }
  }
  function ouvrirBandeau(focus) {
    fermerBandeau();
    var c = lire();
    bandeau = creer("section", "ck-bandeau");
    bandeau.setAttribute("role", "region");
    bandeau.setAttribute("aria-label", "Cookies et vidéos");
    var corps = creer("div", "ck-corps");
    var titre = creer("h2", "", "Vidéos YouTube et Vimeo");
    titre.tabIndex = -1;
    var p = creer("p", "", "Les vidéos de ce site sont hébergées par YouTube (Google) et Vimeo. Si vous acceptez, elles se lancent sans le son à l'écran, et ces services peuvent déposer des cookies et recevoir votre adresse IP. Si vous refusez, vous voyez des images fixes et vous pouvez lancer une vidéo d'un clic. ");
    p.appendChild(lienConfidentialite("En savoir plus"));
    corps.appendChild(titre);
    corps.appendChild(p);
    if (c) {
      var quand = new Date(c.date).toLocaleDateString("fr-FR");
      corps.appendChild(creer("p", "ck-etat", "Votre choix actuel : vidéos " + (c.videos ? "acceptées" : "refusées") + " le " + quand + ". Vous pouvez le changer ici à tout moment."));
    }
    var actions = creer("div", "ck-actions");
    // Deux boutons identiques, au même niveau : refuser est aussi simple qu'accepter
    actions.appendChild(bouton("Refuser", function () { choisir(false); fermerBandeau(); }));
    actions.appendChild(bouton("Accepter", function () { choisir(true); fermerBandeau(); }));
    bandeau.appendChild(corps);
    bandeau.appendChild(actions);
    document.body.appendChild(bandeau);
    if (focus) titre.focus();
  }

  /* ---------- Information affichée au clic sur une vidéo, avant de la charger ---------- */
  function demander(service, suite) {
    if (etat() === true) { suite(); return; }
    var s = SERVICES[service] || SERVICES.youtube;
    var d = creer("dialog", "ck-demande");
    if (typeof d.showModal !== "function") { suite(); return; } // navigateur ancien : le clic vaut accord
    d.setAttribute("aria-labelledby", "ck-demande-titre");
    var h = creer("h2", "", "Lire cette vidéo");
    h.id = "ck-demande-titre";
    var p = creer("p", "", "Cette vidéo est hébergée par " + s.nom + ". En la lançant, vous acceptez que ce service dépose des cookies sur votre appareil et reçoive votre adresse IP. ");
    var a = creer("a", "", "Politique de confidentialité de " + s.nom);
    a.href = s.url; a.target = "_blank"; a.rel = "noopener";
    p.appendChild(a);
    var actions = creer("div", "ck-actions");
    var finir = function (f) { d.close(); d.remove(); if (f) f(); };
    actions.appendChild(bouton("Annuler", function () { finir(); }));
    actions.appendChild(bouton("Lire cette vidéo", function () { finir(suite); }));
    var toutes = creer("button", "ck-lien", "Accepter pour toutes les vidéos du site");
    toutes.type = "button";
    toutes.addEventListener("click", function () { finir(function () { choisir(true); fermerBandeau(); suite(); }); });
    d.appendChild(h); d.appendChild(p); d.appendChild(actions); d.appendChild(toutes);
    d.addEventListener("cancel", function () { setTimeout(function () { d.remove(); }, 0); });
    d.addEventListener("click", function (e) { if (e.target === d) finir(); });
    document.body.appendChild(d);
    d.showModal();
  }

  /* ---------- Triptyque du haut de page (identite/films.js, non modifié) :
     on intercepte le clic avant lui, et on le rejoue une fois l'accord donné. ---------- */
  document.addEventListener("click", function (e) {
    var lien = e.target.closest && e.target.closest("a[data-bi-film]");
    if (!lien) return;
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return; // ouverture voulue dans un nouvel onglet
    if (lien.dataset.ckOk) { delete lien.dataset.ckOk; return; }
    if (etat() === true) return;
    if (typeof HTMLDialogElement !== "function") return; // sans dialog, films.js laisse le lien s'ouvrir normalement
    e.preventDefault();
    e.stopPropagation();
    var service = (lien.dataset.biFilm || "").split("/")[0];
    demander(service, function () { lien.dataset.ckOk = "1"; lien.click(); });
  }, true);

  window.BonneIdConsent = {
    etat: etat,                 // true (accepté), false (refusé), null (pas encore choisi)
    choisir: choisir,
    demander: demander,
    ouvrir: function () { ouvrirBandeau(true); },
    surChangement: function (f) { ecouteurs.push(f); }
  };

  function demarrer() {
    document.querySelectorAll("[data-cookies]").forEach(function (el) {
      el.addEventListener("click", function (e) { e.preventDefault(); ouvrirBandeau(true); });
    });
    // Le bandeau ne s'affiche que sur les pages qui contiennent des vidéos, et seulement sans choix en cours
    var aDesVideos = document.querySelector(".video[data-yt], .video[data-vimeo], a[data-bi-film]");
    if (aDesVideos && etat() === null) ouvrirBandeau(false);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer);
  else demarrer();
})();
