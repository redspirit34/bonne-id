/* Réglages du site Bonne id — à compléter avant la mise en ligne.
   Un champ laissé vide masque l'élément correspondant sur le site.
   Exception : les champs de « legal » laissés vides s'affichent en « À compléter »
   sur les pages juridiques, pour qu'aucun oubli ne passe inaperçu. */
window.BONNE_ID = {
  // Lien du profil Malt d'Adrien (affiche le bouton « Voir les avis sur Malt »)
  maltUrl: "https://www.malt.fr/profile/adrienmonier",

  // Note et nombre d'avis affichés (relevés sur le profil Malt le 23/12/2026, à mettre à jour)
  maltNote: "5,0",
  maltAvis: "4",

  // Adresse qui reçoit les demandes de contact
  email: "monieradrien@gmail.com",

  // Facultatif : adresse d'un service de formulaire (Formspree, Web3Forms…).
  // Si elle est renseignée, la demande part directement, sans ouvrir la messagerie du visiteur.
  // Attention : ce service devient alors un sous-traitant, à déclarer dans « legal.formulaire ».
  formEndpoint: "",

  // Ville affichée en pied de page
  ville: "Saint-Dionisy (Gard)",

  /* ---------- Identité légale ----------
     Affichée dans les mentions légales, les CGV, la politique de confidentialité,
     les conditions de l'espace client et les modèles du dossier juridique/modeles/.
     Voir juridique/RAPPORT-CONFORMITE.md pour savoir où trouver chaque information. */
  legal: {
    nomCommercial: "Bonne id",
    exploitant: "Adrien Monier",

    // Forme de l'entreprise, écrite en toutes lettres. Exemples :
    // "Entrepreneur individuel (EI), micro-entrepreneur" ou "SASU au capital de 1 000 €"
    // Source : fiche INPI de l'entreprise (SIREN 848 134 318), consultée le 24/12/2026.
    // « micro-entrepreneur » à ajouter si c'est le régime d'Adrien (la fiche ne le dit pas).
    statut: "Entrepreneur individuel (EI)",

    // Numéro SIRET (14 chiffres)
    siret: "848 134 318 00023",

    // Immatriculation. Exemples : "RNE, sous le numéro SIREN indiqué ci-dessus"
    // ou "RCS Nîmes 123 456 789"
    immatriculation: "Registre national des entreprises (RNE), SIREN 848 134 318, immatriculé le 1er mars 2019",

    // Adresse professionnelle (adresse de domiciliation de l'entreprise)
    adresse: "2 avenue d'Encombe, 30111 Congénies",

    // Téléphone professionnel
    telephone: "",

    // TVA : soit le numéro de TVA intracommunautaire (ex. "FR 12 123456789"),
    // soit, en franchise en base, la mention légale à porter sur les factures
    // (à la date de rédaction : "TVA non applicable, art. 293 B du CGI" ;
    // la référence d'article doit changer avec le nouveau code fiscal, à vérifier avec le comptable)
    tva: "",

    // Phrase affichée sous les tarifs du site. Exemples :
    // "TVA non applicable, art. 293 B du CGI : le prix HT est le prix à payer."
    // ou "TVA de 20 % en plus."
    // Laissée vide, le site affiche une phrase neutre.
    tvaTarifs: "",

    // Directeur de la publication (par défaut : l'exploitant)
    directeurPublication: "Adrien Monier",

    // Hébergeur du site public
    hebergeurNom: "",
    hebergeurAdresse: "",
    hebergeurTelephone: "",

    // Hébergeur de l'espace client (serveur, fichiers déposés), s'il est différent
    hebergeurEspaceNom: "",
    hebergeurEspaceAdresse: "",
    hebergeurEspacePays: "",

    // Nom de domaine définitif, sans https:// (ex. "bonne-id.fr")
    domaine: "",

    // Assurance responsabilité civile professionnelle : assureur, numéro de contrat, zone couverte
    assurance: "",

    // Prestataires qui traitent des données pour Bonne id, en une phrase chacun
    // (ex. "Stripe Payments Europe Ltd, Irlande"). Laisser vide tant que le choix n'est pas fait.
    paiement: "",      // service de paiement en ligne
    messagerie: "",    // fournisseur de la boîte e-mail professionnelle
    formulaire: "",    // service de formulaire, si formEndpoint est renseigné

    // Fin de l'offre de lancement, en toutes lettres (ex. "30 juin 2027").
    // Laissée vide, le site indique que les prix valent pour toute commande passée tant qu'ils sont affichés.
    offreLancementFin: "",

    // Date de la dernière mise à jour des textes juridiques
    dateMaj: "24 décembre 2026"
  }
};
