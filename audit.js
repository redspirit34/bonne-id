/* Demande d'audit gratuit d'une fiche Amazon (page audit-gratuit-fiche-amazon.html).
   Fichier externe : la politique de contenu du serveur (script-src 'self') interdit les scripts écrits dans la page.
   Envoi : à l'espace client (POST api/demandes, mode « audit ») quand le serveur Bonne id est là ; sinon, comme avant,
   à l'adresse formEndpoint de config.js si elle est renseignée, sinon par la messagerie du visiteur.
   Les adresses sont relatives : le site fonctionne aussi dans un sous-dossier (/bonne-id/). */
(function () {
  var cfg = window.BONNE_ID || {};
  var form = document.getElementById("audit");
  if (!form) return;
  var alerte = document.getElementById("audit-alerte");
  var bouton = document.getElementById("audit-envoyer");
  var v = function (id) { return document.getElementById(id).value.trim(); };

  function valider() {
    var ok = true, premier = null;
    form.querySelectorAll(".field[data-required]").forEach(function (champ) {
      var saisie = champ.querySelector("input, textarea");
      var valeur = saisie.value.trim();
      var bon = valeur.length > 3;
      if (bon && champ.dataset.type === "email") bon = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valeur);
      champ.classList.toggle("invalid", !bon);
      if (!bon) { ok = false; premier = premier || saisie; }
    });
    if (premier) premier.focus();
    return ok;
  }

  function terminer(titre, texte) {
    if (titre) document.getElementById("audit-ok-titre").innerHTML = titre;
    if (texte) document.getElementById("audit-ok-texte").textContent = texte;
    form.querySelector(".pg-form-champs").hidden = true;
    document.getElementById("audit-titre").hidden = true;
    document.getElementById("audit-ok").hidden = false;
    document.getElementById("audit-ok-titre").focus({ preventScroll: true });
  }
  function avertir(texte) { bouton.disabled = false; alerte.textContent = texte; alerte.hidden = false; }

  /* ---------- API du serveur Bonne id, quand elle est là ---------- */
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
  /* true : la demande a été traitée par l'API (succès ou erreur affichée) ; false : envoi d'origine. */
  function envoyerParApi() {
    if (!jetonApi) jetonApi = lireSession();
    return jetonApi.then(function (csrf) {
      if (!csrf) return false;
      bouton.disabled = true;
      var corps = { mode: "audit", fiche: v("a-fiche"), prenom: v("a-prenom"), email: v("a-email"), souhait: v("a-souhait"), societe2: "" };
      return poster(csrf, corps).then(function (r) {
        if (r.statut === 403 && r.corps && r.corps.erreur && r.corps.erreur.code === "csrf") {
          jetonApi = lireSession();
          return jetonApi.then(function (neuf) { return neuf ? poster(neuf, corps) : r; });
        }
        return r;
      }).then(function (r) {
        var erreur = r.corps && r.corps.erreur;
        if (r.statut === 201 && r.corps && r.corps.ok) {
          terminer(null, "Votre demande est enregistrée" + (r.corps.reference ? " sous la référence " + r.corps.reference : "") +
            ". Adrien regarde votre fiche et vous envoie son audit par e-mail sous 3 jours ouvrés. Un e-mail de confirmation vient de vous être envoyé : il contient le lien pour suivre votre demande dans votre espace client. Si vous n'avez pas encore d'espace, ce lien vous permet de le créer en choisissant un mot de passe (il est valable 7 jours).");
          return true;
        }
        if (r.statut === 422 && erreur) {
          var details = erreur.champs ? Object.keys(erreur.champs).map(function (k) { return erreur.champs[k]; }) : [];
          avertir((erreur.message || "Certaines informations sont incorrectes.") + (details.length ? " " + details.join(" ") : ""));
          return true;
        }
        if (r.statut === 429) {
          avertir("Trop de demandes ont été envoyées depuis votre connexion. Réessayez dans une heure" + (cfg.email ? ", ou écrivez directement à " + cfg.email + "." : "."));
          return true;
        }
        bouton.disabled = false;
        return false;
      }).catch(function () { bouton.disabled = false; return false; });
    });
  }

  /* ---------- Envoi d'origine : service de formulaire de config.js, sinon messagerie du visiteur ---------- */
  function envoiOrigine() {
    var sujet = "Audit gratuit de fiche Amazon : " + (v("a-prenom") || v("a-email"));
    var texte = [
      "Demande d'audit vidéo gratuit d'une fiche Amazon",
      "",
      "Fiche Amazon : " + v("a-fiche"),
      "Prénom : " + (v("a-prenom") || "non précisé"),
      "E-mail : " + v("a-email"),
      "Ce que la vidéo devrait montrer : " + (v("a-souhait") || "non précisé"),
      "",
      "Demande envoyée depuis la page audit-gratuit-fiche-amazon.html"
    ].join("\n");

    if (cfg.formEndpoint) {
      bouton.disabled = true;
      var donnees = new FormData();
      donnees.append("subject", sujet);
      donnees.append("email", v("a-email"));
      donnees.append("message", texte);
      fetch(cfg.formEndpoint, { method: "POST", body: donnees, headers: { Accept: "application/json" } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); terminer(); })
        .catch(function () { avertir("L'envoi n'a pas abouti. Vérifiez votre connexion et réessayez" + (cfg.email ? ", ou écrivez directement à " + cfg.email + "." : ".")); });
      return;
    }
    if (cfg.email) {
      window.location.href = "mailto:" + cfg.email + "?subject=" + encodeURIComponent(sujet) + "&body=" + encodeURIComponent(texte);
      terminer("Plus qu'un clic&nbsp;!", "Votre messagerie vient de s'ouvrir avec votre demande déjà rédigée : il ne reste qu'à l'envoyer. Si rien ne s'est ouvert, écrivez à " + cfg.email + ".");
      return;
    }
    avertir("L'envoi n'est pas encore branché : renseignez l'adresse e-mail dans le fichier config.js.");
  }

  form.addEventListener("input", function (ev) {
    var champ = ev.target.closest(".field.invalid");
    if (champ) champ.classList.remove("invalid");
  });

  /* Écoute « en capture » et arrêt de la propagation : si l'ancien script écrit dans la page est encore là,
     c'est ce fichier qui traite l'envoi, une seule fois. */
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    ev.stopImmediatePropagation();
    alerte.hidden = true;
    if (document.getElementById("a-societe2").value) return; // robot
    if (!valider()) return;
    envoyerParApi().then(function (traite) { if (!traite) envoiOrigine(); });
  }, true);
})();
