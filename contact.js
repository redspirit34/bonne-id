/* Page de contact : une question par écran, puis envoi de la demande. */
(function () {
  var cfg = window.BONNE_ID || {};

  var PACKS = {
    packshot: { nom: "Packshot", prix: 149 },
    situation: { nom: "Situation", prix: 249 },
    figurant: { nom: "Situation + figurant", prix: 399 },
    conseil: { nom: "À définir ensemble", prix: null }
  };
  var QUANTITES = {
    "1": { nom: "1 vidéo", n: 1, remise: 0, exact: true },
    "2": { nom: "2 vidéos", n: 2, remise: 0, exact: true },
    "3-4": { nom: "3 ou 4 vidéos", n: 3, remise: 0.10, exact: false },
    "5-9": { nom: "5 à 9 vidéos", n: 5, remise: 0.15, exact: false },
    "10+": { nom: "10 vidéos et plus", n: 10, remise: 0.20, exact: false }
  };
  var FORMATS = {
    vertical: { nom: "Vertical", supplement: 0 },
    large: { nom: "Large", supplement: 0 },
    carre: { nom: "Carré", supplement: 0 },
    trois: { nom: "Vertical, carré et large", supplement: 39 }
  };

  // Mode « Artisans & entreprises » : tournage sur place, ouvert par contact.html?mode=local
  var params = new URLSearchParams(window.location.search);
  var LOCAL = params.get("mode") === "local";
  var FORMULES = {
    demi: { nom: "Demi-journée", prix: "390\u00a0€ HT" },
    journee: { nom: "Journée", prix: "690\u00a0€ HT" },
    mensuel: { nom: "Suivi mensuel", prix: "350\u00a0€ HT par mois" },
    conseil: { nom: "À définir ensemble", prix: null }
  };
  var FIGURANT_SUPP = 80; // € HT par figurant supplémentaire et par vidéo (un figurant est compris)
  // Délai de livraison : 14 jours ouvrés compris, ou « urgent » (7 jours ouvrés) pour 99 € HT de plus par commande, hors remise.
  var URGENT_SUPP = 99;
  var LIVRAISONS = {
    standard: { nom: "Délai normal, 14 jours ouvrés", court: "Délai normal (14 jours ouvrés)" },
    express: { nom: "Urgent, 7 jours ouvrés", court: "Urgent (7 jours ouvrés)" }
  };
  // L'étape « livraison » est ajoutée à contact.html : tant qu'elle n'y est pas, le parcours reste celui d'avant.
  var AVEC_LIVRAISON = !!document.querySelector('.step[data-step="livraison"]');
  // E-commerce : la question du délai de livraison remplace « Pour quand en avez-vous besoin ? ».
  // Artisans : on garde la date de tournage souhaitée (« delai ») et on demande ensuite le délai de livraison.
  var LOCAL_ORDER = AVEC_LIVRAISON ? ["formule", "activite", "objectif", "lieu", "delai", "livraison", "coordonnees"] : ["formule", "activite", "objectif", "lieu", "delai", "coordonnees"];
  var BASE = ["pack", "quantite", "format", "produit", AVEC_LIVRAISON ? "livraison" : "delai", "coordonnees"];
  // La question sur les figurants n'apparaît que pour le pack Situation + figurant
  function order() {
    if (LOCAL) return LOCAL_ORDER;
    return answers.pack === "figurant" ? ["pack", "figurants"].concat(BASE.slice(1)) : BASE;
  }
  function urgent() { return AVEC_LIVRAISON && answers.livraison === "express"; }
  function livraisonTexte(apres) {
    var l = LIVRAISONS[answers.livraison] || LIVRAISONS.standard;
    return l.nom + " après " + apres + (urgent() ? " (+" + URGENT_SUPP + "\u00a0€ HT par commande)" : " (compris)");
  }
  function figurants() {
    return answers.pack === "figurant" ? Number(answers.figurants || 1) : 0;
  }
  var answers = {};
  var form = document.getElementById("form");
  var bar = document.getElementById("bar");
  var progress = document.querySelector(".progress");
  var steps = {};
  document.querySelectorAll(".step").forEach(function (s) { steps[s.dataset.step] = s; });
  var current = "pack";

  function euros(v) {
    return v.toLocaleString("fr-FR", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }) + "\u00a0€";
  }

  function show(name, focusFirst) {
    Object.keys(steps).forEach(function (k) { steps[k].hidden = k !== name; });
    current = name;
    var i = order().indexOf(name);
    var pct = name === "merci" ? 100 : Math.round((i / order().length) * 100);
    bar.style.width = pct + "%";
    progress.setAttribute("aria-valuenow", pct);
    var count = steps[name].querySelector(".step-count");
    if (count) count.textContent = "Question " + (i + 1) + " sur " + order().length;
    if (name === "coordonnees") renderRecap();
    window.scrollTo(0, 0);
    if (focusFirst !== false) {
      var target = steps[name].querySelector("input, textarea") || steps[name].querySelector("h2");
      if (target && target.tagName === "H2") target.setAttribute("tabindex", "-1");
      if (target) target.focus({ preventScroll: true });
    }
  }

  function next() {
    var i = order().indexOf(current);
    if (i < order().length - 1) show(order()[i + 1]);
  }
  function back() {
    var i = order().indexOf(current);
    if (i > 0) show(order()[i - 1]);
  }

  function estimate() {
    var pack = PACKS[answers.pack], q = QUANTITES[answers.quantite], f = FORMATS[answers.format];
    if (!pack || !q || !f || pack.prix === null) return null;
    var extra = Math.max(0, figurants() - 1) * FIGURANT_SUPP;
    // Le supplément « urgent » s'ajoute une fois par commande, après la remise dégressive.
    var total = q.n * (pack.prix + f.supplement + extra) * (1 - q.remise) + (urgent() ? URGENT_SUPP : 0);
    return { total: Math.round(total * 100) / 100, exact: q.exact, remise: q.remise };
  }

  function renderRecap() {
    if (LOCAL) {
      var fo = FORMULES[answers.formule];
      var lr = [["Formule", fo ? fo.nom : "—"], ["Activité", answers.activite || "—"], ["Objectif", answers.objectif || "—"],
        ["Lieu", document.getElementById("ville").value.trim() || "—"], ["Date souhaitée", answers.delai || "—"]];
      if (AVEC_LIVRAISON) lr.push(["Livraison", (LIVRAISONS[answers.livraison] || LIVRAISONS.standard).court + (urgent() ? ", +" + URGENT_SUPP + "\u00a0€ HT" : "")]);
      var lh = "<h2>Votre projet</h2><dl>" + lr.map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>"; }).join("") + "</dl>";
      if (fo && fo.prix) lh += '<div class="total"><span>À partir de</span><b>' + fo.prix + (urgent() ? " + " + URGENT_SUPP + "\u00a0€ HT" : "") + "</b></div>";
      lh += '<p class="fine">Adrien vous rappelle pour ajuster la formule à votre projet. Rien à payer maintenant.</p>';
      document.getElementById("recap").innerHTML = lh;
      return;
    }
    var pack = PACKS[answers.pack], q = QUANTITES[answers.quantite], f = FORMATS[answers.format];
    var e = estimate();
    var rows = [
      ["Pack", pack ? pack.nom : "—"],
      ["Quantité", q ? q.nom + (q.remise ? " (−" + Math.round(q.remise * 100) + "\u00a0%)" : "") : "—"],
      ["Format", f ? f.nom + ", en 4K" : "—"],
      AVEC_LIVRAISON
        ? ["Livraison", (LIVRAISONS[answers.livraison] || LIVRAISONS.standard).court + (urgent() ? ", +" + URGENT_SUPP + "\u00a0€ HT" : ", compris")]
        : ["Délai souhaité", answers.delai || "—"]
    ];
    if (answers.pack === "figurant") {
      var nf = figurants();
      rows.splice(1, 0, ["Figurants", nf + (nf > 1 ? " (dont " + (nf - 1) + " en supplément)" : " (compris)")]);
    }
    var html = "<h2>Votre commande</h2><dl>" + rows.map(function (r) {
      return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>";
    }).join("") + "</dl>";
    if (e) {
      html += '<div class="total"><span>Prix</span><b>' + (e.exact ? "" : "dès ") + euros(e.total) + " HT</b></div>" +
        '<p class="fine">Expédition aller-retour du produit comprise. Vous payez en ligne après confirmation.</p>';
    } else {
      html += '<p class="fine">On vous conseille le pack adapté avant tout paiement.</p>';
    }
    document.getElementById("recap").innerHTML = html;
  }

  function validate(step) {
    var ok = true, first = null;
    step.querySelectorAll(".field[data-required]").forEach(function (field) {
      var input = field.querySelector("input, textarea");
      var value = input.value.trim();
      var valid = value.length > 1;
      if (valid && field.dataset.type === "email") valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
      field.classList.toggle("invalid", !valid);
      if (!valid) { ok = false; first = first || input; }
    });
    // Acceptation des CGV : obligatoire pour une commande (pas pour une demande de rappel)
    var accord = step.querySelector(".accord");
    if (accord && !accord.hidden) {
      var coche = accord.querySelector("input").checked;
      accord.classList.toggle("invalid", !coche);
      if (!coche) { ok = false; first = first || accord.querySelector("input"); }
    }
    if (first) first.focus();
    return ok;
  }

  function summaryText() {
    if (LOCAL) {
      var g = function (id) { return document.getElementById(id).value.trim(); };
      var fo = FORMULES[answers.formule];
      return [
        "Nouvelle demande Artisans & entreprises depuis le site Bonne id",
        "",
        "Formule : " + fo.nom + (fo.prix ? " (" + fo.prix + ")" : ""),
        "Activité : " + answers.activite,
        "Objectif : " + answers.objectif,
        "Lieu du tournage : " + g("ville"),
        "Date souhaitée : " + answers.delai,
        AVEC_LIVRAISON ? "Livraison : " + livraisonTexte("le tournage") : null,
        "Projet : " + (g("projet") || "—"),
        "",
        "Prénom : " + g("prenom"),
        "Entreprise : " + (g("marque") || "—"),
        "E-mail : " + g("email"),
        "Téléphone : " + (g("tel") || "—")
      ].filter(function (l) { return l !== null; }).join("\n");
    }
    var pack = PACKS[answers.pack], q = QUANTITES[answers.quantite], f = FORMATS[answers.format], e = estimate();
    var v = function (id) { return document.getElementById(id).value.trim(); };
    var lines = [
      "Nouvelle commande depuis le site Bonne id",
      "",
      "Pack : " + pack.nom,
      "Figurants : " + (answers.pack === "figurant" ? figurants() : "—"),
      "Quantité : " + q.nom,
      "Format : " + f.nom,
      AVEC_LIVRAISON ? "Livraison : " + livraisonTexte("réception du produit") : "Délai souhaité : " + answers.delai,
      "Prix : " + (e ? (e.exact ? "" : "dès ") + euros(e.total) + " HT" : "à définir"),
      "",
      "Produit / boutique : " + v("site"),
      "Précisions : " + (v("details") || "—"),
      "",
      "Prénom : " + v("prenom"),
      "Marque : " + (v("marque") || "—"),
      "E-mail : " + v("email"),
      "Téléphone : " + (v("tel") || "—"),
      "",
      "Commande passée à titre professionnel, conditions générales de vente acceptées" + ((cfg.legal || {}).dateMaj ? " (version du " + cfg.legal.dateMaj + ")" : "") + "."
    ];
    return lines.join("\n");
  }

  function finish(title, text) {
    if (title) document.getElementById("merci-titre").innerHTML = title;
    if (text) document.getElementById("merci-texte").textContent = text;
    show("merci", false);
    document.getElementById("merci-titre").focus({ preventScroll: true });
  }

  /* ---------- Envoi à l'espace client (API du serveur Bonne id), quand il est là ----------
     Les adresses sont relatives : le site fonctionne aussi dans un sous-dossier (/bonne-id/).
     Site servi sans API (hébergement statique) : « api/session » ne répond pas du JSON, et le formulaire
     garde son comportement d'origine (adresse formEndpoint de config.js, sinon messagerie du visiteur). */
  var API_DELAI = 5000;
  function lireSession() {
    if (!window.fetch) return Promise.resolve(null);
    var limite = new Promise(function (ok) { setTimeout(function () { ok(null); }, API_DELAI); });
    var appel = fetch("api/session", { credentials: "same-origin", headers: { Accept: "application/json" } })
      .then(function (r) {
        if (!r.ok || !/json/i.test(r.headers.get("content-type") || "")) return null;
        return r.json().then(function (j) { return j && typeof j.csrf === "string" && j.csrf ? j.csrf : null; });
      })
      .catch(function () { return null; });
    return Promise.race([appel, limite]);
  }
  // Demandé seulement au moment d'envoyer : aucun cookie n'est déposé chez un visiteur qui ne fait que lire la page.
  var jetonApi = null;

  function champ(id) { return document.getElementById(id).value.trim(); }
  /* Ce que POST api/demandes attend (voir serveur/API.md). Le prix n'est pas envoyé : le serveur le recalcule. */
  function demandeApi() {
    var d = { prenom: champ("prenom"), marque: champ("marque"), email: champ("email"), tel: champ("tel"), societe2: "" };
    if (LOCAL) {
      d.mode = "local"; d.formule = answers.formule; d.activite = answers.activite; d.objectif = answers.objectif;
      d.ville = champ("ville"); d.projet = champ("projet"); d.delai = answers.delai;
    } else {
      d.mode = "ecommerce"; d.pack = answers.pack; d.quantite = answers.quantite; d.format = answers.format;
      if (answers.pack === "figurant") d.figurants = figurants();
      d.site = champ("site"); d.details = champ("details");
      if (answers.delai) d.delai = answers.delai;
      d.cgv_acceptees = true; d.cgv_version = (cfg.legal || {}).dateMaj || "";
    }
    if (AVEC_LIVRAISON) d.express = urgent();
    return d;
  }
  function poster(csrf, corps) {
    return fetch("api/demandes", {
      method: "POST", credentials: "same-origin",
      headers: { "Content-Type": "application/json", Accept: "application/json", "X-CSRF-Token": csrf },
      body: JSON.stringify(corps)
    }).then(function (r) {
      var json = /json/i.test(r.headers.get("content-type") || "") ? r.json().catch(function () { return null; }) : Promise.resolve(null);
      return json.then(function (j) { return { statut: r.status, corps: j }; });
    });
  }
  /* Renvoie une promesse : true si la demande a été traitée par l'API (succès ou erreur affichée),
     false s'il faut se replier sur l'envoi d'origine. */
  function envoyerParApi(warn, btn) {
    if (!jetonApi) jetonApi = lireSession();
    return jetonApi.then(function (csrf) {
      if (!csrf) return false;
      btn.disabled = true;
      var corps = demandeApi();
      return poster(csrf, corps).then(function (r) {
        // Jeton périmé (page restée ouverte plus de 24 heures) : on en redemande un, une seule fois.
        if (r.statut === 403 && r.corps && r.corps.erreur && r.corps.erreur.code === "csrf") {
          jetonApi = lireSession();
          return jetonApi.then(function (neuf) { return neuf ? poster(neuf, corps) : r; });
        }
        return r;
      }).then(function (r) {
        var erreur = r.corps && r.corps.erreur;
        if (r.statut === 201 && r.corps && r.corps.ok) {
          var ref = r.corps.reference ? " sous la référence " + r.corps.reference : "";
          var suivi = " Un e-mail de confirmation vient de vous être envoyé : il reprend votre " + (LOCAL ? "demande" : "commande") +
            " et contient le lien pour la suivre dans votre espace client. Si vous n'avez pas encore d'espace, ce lien vous permet de le créer en choisissant un mot de passe (il est valable 7 jours).";
          finish(null, LOCAL
            ? "Votre demande est enregistrée" + ref + "." + suivi + " Adrien vous rappelle pour préparer votre tournage."
            : "Votre commande est enregistrée" + ref + "." + suivi + " Adrien vous envoie ensuite votre devis à valider en ligne, puis l'adresse où poster votre produit.");
          return true;
        }
        if (r.statut === 422 && erreur) {
          var details = erreur.champs ? Object.keys(erreur.champs).map(function (k) { return erreur.champs[k]; }) : [];
          btn.disabled = false;
          warn.textContent = (erreur.message || "Certaines informations sont incorrectes.") + (details.length ? " " + details.join(" ") : "");
          warn.hidden = false;
          return true;
        }
        if (r.statut === 429) {
          btn.disabled = false;
          warn.textContent = "Trop de demandes ont été envoyées depuis votre connexion. Réessayez dans une heure" + (cfg.email ? ", ou écrivez directement à " + cfg.email + "." : ".");
          warn.hidden = false;
          return true;
        }
        // Toute autre réponse (serveur en panne, API absente) : envoi d'origine, pour ne pas perdre la demande.
        btn.disabled = false;
        return false;
      }).catch(function () { btn.disabled = false; return false; });
    });
  }

  function send() {
    var warn = document.getElementById("warn");
    var btn = document.getElementById("send");
    warn.hidden = true;
    if (document.getElementById("societe2").value) return; // robot
    envoyerParApi(warn, btn).then(function (traite) { if (!traite) envoiOrigine(warn, btn); });
  }

  /* Envoi d'origine : service de formulaire de config.js s'il est renseigné, sinon messagerie du visiteur. */
  function envoiOrigine(warn, btn) {
    var text = summaryText();
    var sujet = (LOCAL ? "Projet vidéo sur place — " : "Commande de vidéos — ") + (document.getElementById("marque").value.trim() || document.getElementById("prenom").value.trim());

    if (cfg.formEndpoint) {
      btn.disabled = true;
      var data = new FormData();
      data.append("subject", sujet);
      data.append("email", document.getElementById("email").value.trim());
      data.append("message", text);
      fetch(cfg.formEndpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); finish(); })
        .catch(function () {
          btn.disabled = false;
          warn.textContent = "L'envoi n'a pas abouti. Vérifiez votre connexion et réessayez" + (cfg.email ? ", ou écrivez directement à " + cfg.email + "." : ".");
          warn.hidden = false;
        });
      return;
    }

    if (cfg.email) {
      window.location.href = "mailto:" + cfg.email + "?subject=" + encodeURIComponent(sujet) + "&body=" + encodeURIComponent(text);
      finish("Plus qu'un clic&nbsp;!", "Votre messagerie vient de s'ouvrir avec votre " + (LOCAL ? "demande" : "commande") + " déjà rédigée : il ne reste qu'à l'envoyer. Si rien ne s'est ouvert, écrivez à " + cfg.email + ".");
      return;
    }

    warn.textContent = "L'envoi n'est pas encore branché : renseignez l'adresse e-mail dans le fichier config.js.";
    warn.hidden = false;
  }

  /* --- Événements --- */
  document.querySelectorAll(".choices").forEach(function (group) {
    var step = group.closest(".step").dataset.step;
    group.addEventListener("click", function (ev) {
      var btn = ev.target.closest(".choice");
      if (!btn) return;
      group.querySelectorAll(".choice").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      answers[step] = btn.dataset.value;
      setTimeout(next, 160);
    });
  });

  document.querySelectorAll("[data-back]").forEach(function (b) { b.addEventListener("click", back); });
  document.querySelectorAll("[data-next]").forEach(function (b) {
    b.addEventListener("click", function () { if (validate(steps[current])) next(); });
  });

  form.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && ev.target.tagName === "INPUT" && current !== "coordonnees") {
      ev.preventDefault();
      if (validate(steps[current])) next();
    }
  });
  form.addEventListener("input", function (ev) {
    var field = ev.target.closest(".field.invalid");
    if (field) field.classList.remove("invalid");
  });
  form.addEventListener("change", function (ev) {
    var accord = ev.target.closest(".accord.invalid");
    if (accord && ev.target.checked) accord.classList.remove("invalid");
  });
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (current !== "coordonnees") return;
    if (validate(steps.coordonnees)) send();
  });

  /* --- Départ --- */
  if (LOCAL) {
    // Textes du dernier écran adaptés au tournage sur place : on rappelle le client
    document.title = "Parler de mon projet | Bonne id";
    document.body.classList.add("local");
    document.querySelectorAll('a[href="index.html"]').forEach(function (a) { a.href = "entreprises.html"; });
    var co = steps.coordonnees;
    co.querySelector("h2").innerHTML = "Comment vous joindre&nbsp;?";
    co.querySelector(".hint").textContent = "Adrien vous rappelle pour préparer un tournage sur mesure.";
    document.querySelector('label[for="marque"]').innerHTML = "Votre entreprise <span>(facultatif)</span>";
    var telField = document.getElementById("tel").closest(".field");
    telField.setAttribute("data-required", "");
    telField.querySelector("label").textContent = "Votre téléphone";
    telField.insertAdjacentHTML("beforeend", '<p class="error">Indiquez un numéro pour qu\'Adrien vous rappelle.</p>');
    document.getElementById("send").firstChild.textContent = "Envoyer ma demande ";
    // Une demande de rappel n'est pas une commande : les CGV s'acceptent avec le devis
    document.getElementById("accord").hidden = true;
    steps.delai.querySelector("h2").innerHTML = "Pour quand aimeriez-vous tourner&nbsp;?";
    document.getElementById("merci-texte").textContent = "Adrien a bien reçu votre demande. Il vous rappelle pour préparer votre tournage.";
    if (AVEC_LIVRAISON) {
      // Sur place, le délai de livraison se compte après le tournage.
      steps.livraison.querySelector("h2").innerHTML = "Sous quel délai voulez-vous vos vidéos&nbsp;?";
      var indice = steps.livraison.querySelector(".hint");
      if (indice) indice.textContent = "Le délai se compte après le tournage. Le délai normal est compris ; si c'est urgent, le supplément s'ajoute une seule fois.";
    }
    var preF = params.get("formule");
    if (preF && FORMULES[preF]) {
      answers.formule = preF;
      var chosenF = steps.formule.querySelector('.choice[data-value="' + preF + '"]');
      if (chosenF) chosenF.setAttribute("aria-pressed", "true");
      show("activite", false);
    } else {
      show("formule", false);
    }
  } else {
    // Pack éventuellement déjà choisi depuis la page d'accueil
    var pre = params.get("pack");
    if (pre && PACKS[pre]) {
      answers.pack = pre;
      var chosen = steps.pack.querySelector('.choice[data-value="' + pre + '"]');
      if (chosen) chosen.setAttribute("aria-pressed", "true");
      show(order()[1], false);
    } else {
      show("pack", false);
    }
  }
})();
