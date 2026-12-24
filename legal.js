/* Affiche l'identité légale de config.js dans les pages juridiques, les modèles et les tarifs.
   Le texte juridique est dans le HTML : seules les valeurs d'identité viennent d'ici.
   Une valeur vide s'affiche en « À compléter », bien visible. */
(function () {
  var cfg = window.BONNE_ID || {};
  var legal = cfg.legal || {};

  var LIBELLES = {
    nomCommercial: "nom commercial",
    exploitant: "nom de l'exploitant",
    statut: "forme de l'entreprise",
    siret: "numéro SIRET",
    immatriculation: "immatriculation (RNE ou RCS)",
    adresse: "adresse professionnelle",
    email: "adresse e-mail",
    telephone: "téléphone",
    tva: "numéro de TVA ou mention de franchise",
    directeurPublication: "directeur de la publication",
    hebergeurNom: "nom de l'hébergeur",
    hebergeurAdresse: "adresse de l'hébergeur",
    hebergeurTelephone: "téléphone de l'hébergeur",
    hebergeurEspaceNom: "hébergeur de l'espace client",
    hebergeurEspaceAdresse: "adresse de l'hébergeur de l'espace client",
    hebergeurEspacePays: "pays d'hébergement de l'espace client",
    domaine: "nom de domaine",
    assurance: "assurance responsabilité civile professionnelle",
    paiement: "prestataire de paiement",
    messagerie: "fournisseur de messagerie",
    formulaire: "service de formulaire",
    dateMaj: "date de mise à jour"
  };

  function valeur(cle) {
    var v = cle === "email" ? cfg.email : legal[cle];
    return typeof v === "string" ? v.trim() : "";
  }

  document.querySelectorAll("[data-legal]").forEach(function (el) {
    var cle = el.getAttribute("data-legal");
    var v = valeur(cle);
    if (v) {
      el.textContent = v;
      if (el.tagName === "A" && cle === "email") el.href = "mailto:" + v;
      if (el.tagName === "A" && cle === "telephone") el.href = "tel:" + v.replace(/[^+\d]/g, "");
      return;
    }
    // Élément facultatif : on masque le bloc entier s'il n'y a rien à afficher
    var bloc = el.closest("[data-legal-facultatif]");
    if (bloc) { bloc.hidden = true; return; }
    var m = document.createElement("mark");
    m.className = "a-completer";
    m.textContent = "À compléter : " + (LIBELLES[cle] || cle);
    el.textContent = "";
    el.appendChild(m);
    if (el.tagName === "A") el.removeAttribute("href");
  });

  /* Tarifs : régime de TVA et durée de l'offre de lancement */
  document.querySelectorAll("[data-tva-tarifs]").forEach(function (el) {
    var v = valeur("tvaTarifs");
    if (v) el.textContent = v;
  });
  document.querySelectorAll("[data-offre-fin]").forEach(function (el) {
    var v = valeur("offreLancementFin");
    if (v) el.textContent = "Offre de lancement : ces prix s'appliquent à toute commande passée jusqu'au " + v + ".";
  });

  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
