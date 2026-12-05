/* Catalogue du site : 7 domaines → sous-catégories → services de data.js (refonte du sélecteur, 05/12/2026).
   Sert au sélecteur de l'accueil et des pages de domaine (embarqué par generer-site.js) et aux tests.
   Un service peut figurer dans deux domaines (ex. iapro : Formation et Digital). Tout service publié doit être rangé au moins une fois
   (generer-site.js vérifie). « ico » = nom d'un pictogramme défini dans generer-site.js (PICTO). */
(function (racine) {
  // court = nom affiché dans les onglets ; nom = nom complet (titre de la page) ; lien = page de la catégorie
  var CATALOGUE = [
    { id: 'depannage', nom: 'Dépannage', court: 'Dépannage', ico: 'cle', lien: '/depannage.html', sous: [
      { id: 'ordinateur', nom: 'Ordinateur', ico: 'portable', svc: ['repair', 'boost', 'hwportable', 'hwfixe'] },
      { id: 'telephone', nom: 'Téléphone et tablette', ico: 'telephone', svc: ['mobile'] },
      { id: 'recyclage', nom: 'Recyclage', ico: 'recycler', svc: ['recyclage'] } ] },
    { id: 'donnees', nom: 'Données et sécurité', court: 'Données', ico: 'bouclier', lien: '/donnees-securite.html', sous: [
      { id: 'virus', nom: 'Virus et piratage', ico: 'bouclier', svc: ['antivirus', 'comptes'] },
      { id: 'fichiers', nom: 'Fichiers et sauvegarde', ico: 'disque', svc: ['recup', 'stockage', 'sauvegarde'] },
      { id: 'controle', nom: 'Contrôle de sécurité', ico: 'document', svc: ['cyberexpress'] } ] },
    { id: 'installation', nom: 'Installation', court: 'Installation', ico: 'antenne', lien: '/installation.html', sous: [
      { id: 'internet', nom: 'Internet et Wi-Fi', ico: 'wifi', svc: ['starlink', 'network'] },
      { id: 'energie', nom: 'Énergie et coupures', ico: 'batterie', svc: ['ups', 'energie'] },
      { id: 'poste', nom: 'Ordinateur et imprimante', ico: 'imprimante', svc: ['install', 'reconditionne', 'printer'] },
      { id: 'ecrans', nom: 'Écrans, TV et son', ico: 'ecran', svc: ['multimedia'] } ] },
    { id: 'cameras', nom: 'Caméras et alarmes', court: 'Caméras', ico: 'camera', lien: '/cameras-alarmes.html', sous: [
      { id: 'camera', nom: 'Vidéosurveillance', ico: 'camera', svc: ['camera'] },
      { id: 'alarme', nom: 'Alarme et accès', ico: 'cloche', svc: ['alarme'] },
      { id: 'maison', nom: 'Maison connectée', ico: 'maison', svc: ['domotique'] },
      { id: 'gites', nom: 'Gîtes et locations', ico: 'cle', svc: ['locsaison'] } ] },
    { id: 'gaming', nom: 'Gaming', court: 'Gaming', ico: 'manette', lien: '/gaming.html', sous: [
      { id: 'consoles', nom: 'Consoles', ico: 'manette', svc: ['console'] },
      { id: 'retro', nom: 'Rétro', ico: 'joystick', svc: ['emulation'] },
      { id: 'pcgamer', nom: 'PC gamer', ico: 'tour', svc: ['gamer'] } ] },
    { id: 'formation', nom: 'Formation', court: 'Formation', ico: 'chapeau', lien: '/formation.html', sous: [
      { id: 'cours', nom: 'Cours particuliers', ico: 'tableau', svc: ['cours'] },
      { id: 'seniors', nom: 'Seniors', ico: 'coeur', svc: ['seniors'] },
      { id: 'ia', nom: 'Intelligence artificielle', ico: 'etincelle', svc: ['iapro'] },
      { id: 'equipes', nom: 'Équipes et arnaques', ico: 'equipe', svc: ['formation'] },
      { id: 'suivi', nom: 'Suivi mensuel', ico: 'calendrier', svc: ['abonnement'] } ] },
    { id: 'entreprises', nom: 'Entreprises', court: 'Entreprises', ico: 'mallette', lien: '/entreprises.html', sous: [
      { id: 'parc', nom: 'Parc et maintenance', ico: 'portable', svc: ['maintenance', 'locationpc', 'dsi'] },
      { id: 'reseau', nom: 'Réseau et téléphonie', ico: 'reseau', svc: ['reseaupro', 'telephonie', 'cloudpro'] },
      { id: 'caisse', nom: 'Commerce et caisse', ico: 'caisse', svc: ['pos'] },
      { id: 'cyber', nom: 'Cybersécurité', ico: 'bouclier', svc: ['cyberexpress', 'cyber', 'rgpd'] },
      { id: 'gestion', nom: 'Gestion et obligations', ico: 'document', svc: ['efacture', 'erp', 'data', 'conseil'] },
      { id: 'continuite', nom: 'Continuité et cyclones', ico: 'orage', svc: ['cyclone'] } ] },
    { id: 'digital', nom: 'Digital', court: 'Digital', ico: 'globe', lien: '/digital/', sous: [
      { id: 'sites', nom: 'Sites internet', ico: 'globe', svc: ['siteweb', 'maintweb', 'sitepirate'] },
      { id: 'applis', nom: 'Applications et logiciels', ico: 'application', svc: ['appmobile', 'devsurmesure', 'erp'] },
      { id: 'ia', nom: 'IA et automatisation', ico: 'etincelle', svc: ['iapro'] },
      { id: 'reseaux', nom: 'Réseaux sociaux', ico: 'partage', svc: ['reseaux', 'contenuia', 'marketing'] } ] },
    { id: 'drone', nom: 'Drone et photo', court: 'Drone, photo', ico: 'photo', lien: '/drone-photo.html', sous: [
      { id: 'drone', nom: 'Drone', ico: 'photo', svc: ['drone'] },
      { id: 'immo', nom: 'Immobilier', ico: 'maison', svc: ['immobilier'] } ] },
    { id: 'boutique', nom: 'Boutique', court: 'Boutique', ico: 'sac', lien: '/boutique.html', sous: [] }
  ];
  var api = { CATALOGUE: CATALOGUE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else racine.CATALOGUE = CATALOGUE;
})(typeof window !== 'undefined' ? window : this);
