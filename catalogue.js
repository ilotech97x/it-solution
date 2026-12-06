/* Catalogue du site : 8 univers → sous-catégories → services de data.js (plan du site v3, docs/PLAN-SITE-V3.md, 05/12/2026).
   Sert à l'accueil (tuiles + recherche), aux pages d'univers (un sélecteur par univers), au panier et aux tests.
   Règle : un service publié est rangé dans UN SEUL univers (generer-site.js vérifie et bloque sinon).
   « voir » = renvoi vers un service rangé ailleurs (lien, pas de doublon) ; « bientot » = service annoncé, pas encore en vente.
   « ico » = nom d'un pictogramme défini dans generer-site.js (PICTO).
   « couleur » = couleur du thème (tuile, page d'univers) ; « photo » = image de la tuile (dans img/photos/). */
(function (racine) {
  // court = nom affiché sur les tuiles et le menu ; nom = titre de la page ; accroche = phrase de la tuile
  var CATALOGUE = [
    { id: 'informatique', nom: 'Informatique', court: 'Informatique', ico: 'portable', lien: '/informatique.html', couleur: '#2b8cff', photo: 'reparation-s.webp',
      accroche: 'Dépannage, téléphone, gaming', sous: [
      { id: 'ordinateur', nom: 'Dépannage ordinateur', ico: 'portable', svc: ['repair', 'boost', 'hwportable', 'hwfixe', 'abonnement'] },
      { id: 'telephone', nom: 'Téléphone et tablette', ico: 'telephone', svc: ['mobile'] },
      { id: 'poste', nom: 'Installer un PC ou une imprimante', ico: 'imprimante', svc: ['install', 'reconditionne', 'printer'] },
      { id: 'gaming', nom: 'Gaming', ico: 'manette', svc: ['console', 'emulation', 'gamer'] },
      { id: 'recyclage', nom: 'Recyclage', ico: 'recycler', svc: ['recyclage'] } ] },
    { id: 'reseau', nom: 'Réseau et Wi-Fi', court: 'Réseau, Wi-Fi', ico: 'wifi', lien: '/reseau-wifi.html', couleur: '#22d3ee', photo: 'wifi-s.webp',
      accroche: 'Starlink, Wi-Fi partout, box, TV et son', sous: [
      { id: 'starlink', nom: 'Starlink', ico: 'antenne', svc: ['starlink'] },
      { id: 'wifi', nom: 'Wi-Fi dans toute la maison', ico: 'wifi', svc: ['network'] },
      { id: 'tv', nom: 'Box, TV et son', ico: 'ecran', svc: ['multimedia'] } ] },
    { id: 'energie', nom: 'Énergie', court: 'Énergie', ico: 'eclair', lien: '/energie.html', couleur: '#f59e0b', photo: 'install-s.webp',
      accroche: 'Coupures, onduleurs, facture d’électricité', sous: [
      { id: 'onduleurs', nom: 'Onduleurs et batteries de secours', ico: 'batterie', svc: ['ups'] },
      { id: 'suivi', nom: 'Suivi de consommation et clim', ico: 'eclair', svc: ['energie'] },
      { id: 'solaire', nom: 'Panneaux solaires', ico: 'soleil', svc: [], bientot: { n: 'Panneaux solaires', d: 'Étude et pose avec un installateur certifié RGE : bientôt disponible.' } },
      { id: 'bornes', nom: 'Bornes de recharge voiture', ico: 'prise', svc: [], bientot: { n: 'Borne de recharge pour voiture électrique', d: 'Pose par un électricien certifié IRVE : bientôt disponible.' } } ] },
    { id: 'securite', nom: 'Sécurité et maison connectée', court: 'Sécurité, maison', ico: 'camera', lien: '/securite-maison.html', couleur: '#16a34a', photo: 'camera-s.webp',
      accroche: 'Caméras, alarme, domotique, gîtes connectés', sous: [
      { id: 'cameras', nom: 'Caméras', ico: 'camera', svc: ['camera'] },
      { id: 'alarme', nom: 'Alarme et accès', ico: 'cloche', svc: ['alarme'] },
      { id: 'domotique', nom: 'Domotique', ico: 'maison', svc: ['domotique'] },
      { id: 'gites', nom: 'Gîtes et locations connectés', ico: 'cle', svc: ['locsaison'] } ] },
    { id: 'formation', nom: 'Accompagnement et formation', court: 'Accompagnement', ico: 'chapeau', lien: '/formation.html', couleur: '#8b5cf6', photo: 'seniors-s.webp',
      accroche: 'Cours à domicile, seniors, démarches, formation des équipes', sous: [
      { id: 'cours', nom: 'Cours à domicile', ico: 'tableau', svc: ['cours'] },
      { id: 'seniors', nom: 'Seniors', ico: 'coeur', svc: ['seniors'] },
      { id: 'demarches', nom: 'Démarches en ligne (CAF, impôts, Ameli)', ico: 'document', svc: ['demarches'] },
      { id: 'ia', nom: 'Intelligence artificielle', ico: 'etincelle', svc: [], voir: ['iapro'] },
      { id: 'equipes', nom: 'Salariés : arnaques et bons réflexes', ico: 'equipe', svc: ['formation'] } ] },
    { id: 'entreprises', nom: 'Entreprises', court: 'Entreprises', ico: 'mallette', lien: '/entreprises.html', couleur: '#0ea5e9', photo: 'pro-s.webp',
      accroche: 'Parc, réseau, caisse, facturation, cyclone', sous: [
      { id: 'parc', nom: 'Maintenance du parc', ico: 'portable', svc: ['maintenance', 'locationpc'] },
      { id: 'reseau', nom: 'Réseau et téléphonie', ico: 'reseau', svc: ['reseaupro', 'telephonie', 'cloudpro'] },
      { id: 'caisse', nom: 'Caisse', ico: 'caisse', svc: ['pos'] },
      { id: 'gestion', nom: 'Facture électronique et gestion', ico: 'document', svc: ['efacture', 'erp'] },
      { id: 'cyclone', nom: 'Plan cyclone et continuité', ico: 'orage', svc: ['cyclone'] },
      { id: 'conseil', nom: 'Conseil et DSI', ico: 'equipe', svc: ['conseil', 'dsi'] } ] },
    { id: 'cyberdonnees', nom: 'Cybersécurité et données', court: 'Cybersécurité', ico: 'bouclier', lien: '/cybersecurite-donnees.html', couleur: '#dc2626', photo: 'cyber-s.webp',
      accroche: 'Virus, arnaques, sauvegarde, récupération, RGPD, données', sous: [
      { id: 'virus', nom: 'Virus et arnaques', ico: 'bouclier', svc: ['antivirus', 'comptes'] },
      { id: 'cyber', nom: 'Cybersécurité et RGPD', ico: 'bouclier', svc: ['cyberexpress', 'cyber', 'rgpd'] },
      { id: 'fichiers', nom: 'Sauvegarde et récupération', ico: 'disque', svc: ['recup', 'stockage', 'sauvegarde'] },
      { id: 'donnees', nom: 'Données et tableaux de bord', ico: 'document', svc: ['data'] } ] },
    { id: 'digital', nom: 'Digital et marketing', court: 'Digital', ico: 'globe', lien: '/digital-marketing.html', couleur: '#6366f1', photo: 'web-s.webp',
      accroche: 'Site, application, réseaux sociaux, IA, drone', sous: [
      { id: 'sites', nom: 'Site internet', ico: 'globe', svc: ['siteweb', 'maintweb', 'sitepirate'] },
      { id: 'applis', nom: 'Application', ico: 'application', svc: ['appmobile', 'devsurmesure'] },
      { id: 'reseaux', nom: 'Réseaux sociaux et contenus', ico: 'partage', svc: ['reseaux', 'contenuia'] },
      { id: 'pub', nom: 'Publicité et visibilité Google', ico: 'loupe', svc: ['marketing'] },
      { id: 'ia', nom: 'IA et automatisation', ico: 'etincelle', svc: ['iapro'] },
      { id: 'photo', nom: 'Photo, vidéo et drone', ico: 'photo', svc: ['drone', 'immobilier'] } ] },
    { id: 'boutique', nom: 'Boutique', court: 'Boutique', ico: 'sac', lien: '/boutique.html', couleur: '#f97316', photo: 'caisse-s.webp', accroche: 'Matériel : Starlink, caméras, onduleurs, vélos', sous: [] }
  ];
  var api = { CATALOGUE: CATALOGUE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else racine.CATALOGUE = CATALOGUE;
})(typeof window !== 'undefined' ? window : this);
