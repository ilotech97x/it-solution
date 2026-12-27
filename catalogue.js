/* Catalogue du site : 8 besoins + la boutique → sous-catégories → services de data.js (rangement par besoin, 27/12/2026 ;
   avant : 8 univers par métier, docs/site/PLAN-SITE-V3.md). Les clients pensent « réparer », « installer », pas « informatique ».
   Sert à l'accueil (cartes + recherche), aux pages de besoin (un sélecteur par page), au panier et aux tests.
   Règle : un service publié est rangé dans UN SEUL besoin (generer-site.js vérifie et bloque sinon).
   « voir » = renvoi vers un service rangé ailleurs (lien, pas de doublon) ; « bientot » = service annoncé, pas encore en vente.
   « pour » = groupe de l'accueil (maison / pro) ; « raccourcis » = liens directs de la carte [texte, sous-catégorie, besoin si ailleurs].
   « ico » = nom d'un pictogramme défini dans generer-site.js (PICTO).
   « couleur » = couleur du thème (carte, page) ; « photo » = image de la carte (dans img/photos/). */
(function (racine) {
  // court = nom affiché sur les cartes ; nom = nom complet (menu, panier, services) ; accroche = phrase de la carte
  var CATALOGUE = [
    { id: 'informatique', pour: 'maison', nom: 'Réparer et dépanner', court: 'Réparer', ico: 'portable', lien: '/informatique.html', couleur: '#2b8cff', photo: 'reparation-s.webp',
      accroche: 'Un appareil en panne, lent ou piraté',
      raccourcis: [['Ordinateur en panne', 'ordinateur'], ['Téléphone, tablette', 'telephone'], ['Virus, piratage', 'virus'], ['Fichiers perdus', 'fichiers'], ['Console de jeux', 'console'], ['Imprimante', 'imprimante']], sous: [
      { id: 'ordinateur', nom: 'Ordinateur', ico: 'portable', svc: ['repair', 'hwportable', 'hwfixe', 'abonnement'], voir: ['boost'] },
      { id: 'telephone', nom: 'Téléphone et tablette', ico: 'telephone', svc: ['mobile'] },
      { id: 'virus', nom: 'Virus et comptes piratés', ico: 'bouclier', svc: ['antivirus', 'comptes'] },
      { id: 'fichiers', nom: 'Fichiers perdus', ico: 'disque', svc: ['recup'] },
      { id: 'console', nom: 'Console de jeux', ico: 'manette', svc: ['console'] },
      { id: 'imprimante', nom: 'Imprimante', ico: 'imprimante', svc: ['printer'] },
      { id: 'internet', nom: 'Internet en panne', ico: 'wifi', svc: [], voir: ['network'] },
      { id: 'recyclage', nom: 'Recyclage', ico: 'recycler', svc: ['recyclage'] } ] },
    { id: 'gaming', pour: 'maison', nom: 'Améliorer et gaming', court: 'Améliorer et gaming', ico: 'manette', lien: '/gaming.html', couleur: '#c026d3', photo: 'gaming-s.webp',
      accroche: 'Plus rapide, plus de place, prêt à jouer',
      raccourcis: [['Montage PC gamer', 'montage'], ['PC plus performant', 'pieces'], ['Optimiser Windows', 'vitesse'], ['Transfert de données', 'transfert'], ['Sauvegarde', 'sauvegarde'], ['Consoles et rétro', 'retro']], sous: [
      { id: 'montage', nom: 'Montage PC gamer', ico: 'manette', svc: ['gamer'] },
      { id: 'pieces', nom: 'Carte graphique, mémoire, SSD', ico: 'portable', svc: ['upgrade'] },
      { id: 'vitesse', nom: 'Optimiser Windows et les jeux', ico: 'eclair', svc: ['boost'] },
      { id: 'transfert', nom: 'Transfert de données et stockage', ico: 'disque', svc: ['stockage'], voir: ['mobile', 'install'] },
      { id: 'sauvegarde', nom: 'Sauvegarde', ico: 'disque', svc: ['sauvegarde'] },
      { id: 'retro', nom: 'Consoles et rétro', ico: 'manette', svc: ['emulation'], voir: ['console'] } ] },
    { id: 'reseau', pour: 'maison', nom: 'Installer', court: 'Installer', ico: 'wifi', lien: '/reseau-wifi.html', couleur: '#0891b2', photo: 'wifi-s.webp',
      accroche: 'On pose, on règle, on vous explique',
      raccourcis: [['Starlink', 'starlink'], ['Wi-Fi partout', 'wifi'], ['Box, TV et son', 'tv'], ['Ordinateur neuf', 'poste'], ['Imprimante', 'imprimante'], ['Caméras', 'cameras', 'securite']], sous: [
      { id: 'starlink', nom: 'Starlink', ico: 'antenne', svc: ['starlink'] },
      { id: 'wifi', nom: 'Internet et Wi-Fi', ico: 'wifi', svc: ['network'] },
      { id: 'tv', nom: 'Box, TV et son', ico: 'ecran', svc: ['multimedia'] },
      { id: 'poste', nom: 'Ordinateur et logiciels', ico: 'portable', svc: ['install', 'reconditionne'] },
      { id: 'imprimante', nom: 'Imprimante', ico: 'imprimante', svc: [], voir: ['printer'] },
      { id: 'cameras', nom: 'Caméras', ico: 'camera', svc: [], voir: ['camera'] } ] },
    { id: 'securite', pour: 'maison', nom: 'Protéger la maison', court: 'Protéger', ico: 'camera', lien: '/securite-maison.html', couleur: '#16a34a', photo: 'camera-s.webp',
      accroche: 'Surveiller et piloter depuis le téléphone',
      raccourcis: [['Caméras', 'cameras'], ['Alarme', 'alarme'], ['Visiophone, serrure', 'alarme'], ['Portail, garage', 'alarme'], ['Maison connectée', 'domotique'], ['Gîte à distance', 'gites']], sous: [
      { id: 'cameras', nom: 'Caméras', ico: 'camera', svc: ['camera'] },
      { id: 'alarme', nom: 'Alarme et accès', ico: 'cloche', svc: ['alarme'] },
      { id: 'domotique', nom: 'Maison connectée', ico: 'maison', svc: ['domotique'] },
      { id: 'gites', nom: 'Gîtes et locations', ico: 'cle', svc: ['locsaison'] } ] },
    { id: 'energie', pour: 'maison', nom: 'Énergie', court: 'Énergie', ico: 'eclair', lien: '/energie.html', couleur: '#d97706', photo: 'domo-s.webp',
      accroche: 'Coupures de courant et facture trop élevée',
      raccourcis: [['Onduleur', 'onduleurs'], ['Batterie de secours', 'onduleurs'], ['Facture d’électricité', 'suivi'], ['Clim pilotée', 'suivi'], ['Solaire (bientôt)', 'solaire'], ['Borne auto (bientôt)', 'bornes']], sous: [
      { id: 'onduleurs', nom: 'Onduleurs et batteries de secours', ico: 'batterie', svc: ['ups'] },
      { id: 'suivi', nom: 'Consommation et clim', ico: 'eclair', svc: ['energie'] },
      { id: 'solaire', nom: 'Panneaux solaires', ico: 'soleil', svc: [], bientot: { n: 'Panneaux solaires', d: 'Étude et pose avec un installateur certifié RGE : bientôt disponible.' } },
      { id: 'bornes', nom: 'Bornes de recharge voiture', ico: 'prise', svc: [], bientot: { n: 'Borne de recharge pour voiture électrique', d: 'Pose par un électricien certifié IRVE : bientôt disponible.' } } ] },
    { id: 'formation', pour: 'maison', nom: 'Apprendre et se faire aider', court: 'Apprendre', ico: 'chapeau', lien: '/formation.html', couleur: '#8b5cf6', photo: 'seniors-s.webp',
      accroche: 'À votre rythme, chez vous',
      raccourcis: [['Cours à domicile', 'cours'], ['Aide aux seniors', 'seniors'], ['CAF, impôts, Ameli', 'demarches'], ['Emails, WhatsApp', 'cours'], ['Éviter les arnaques', 'cours'], ['Découvrir l’IA', 'cours']], sous: [
      { id: 'cours', nom: 'Cours à domicile', ico: 'tableau', svc: ['cours'] },
      { id: 'seniors', nom: 'Seniors', ico: 'coeur', svc: ['seniors'] },
      { id: 'demarches', nom: 'Démarches en ligne (CAF, impôts, Ameli)', ico: 'document', svc: ['demarches'] },
      { id: 'ia', nom: 'Intelligence artificielle', ico: 'etincelle', svc: [], voir: ['iapro'] } ] },
    { id: 'entreprises', pour: 'pro', nom: 'Informatique d’entreprise', court: 'Informatique d’entreprise', ico: 'mallette', lien: '/entreprises.html', couleur: '#0b4fae', photo: 'pro-s.webp',
      accroche: 'Vos postes, votre réseau et vos données, suivis par une seule équipe',
      raccourcis: [['Maintenance', 'parc'], ['Réseau et téléphonie', 'reseau'], ['Caisse', 'caisse'], ['Caméras et alarme', 'local'], ['Facture électronique', 'gestion'], ['Cybersécurité', 'cyber']], sous: [
      { id: 'parc', nom: 'Maintenance du parc', ico: 'portable', svc: ['maintenance', 'locationpc'] },
      { id: 'reseau', nom: 'Réseau et téléphonie', ico: 'reseau', svc: ['reseaupro', 'telephonie', 'cloudpro'] },
      { id: 'caisse', nom: 'Caisse', ico: 'caisse', svc: ['pos'] },
      { id: 'gestion', nom: 'Facture électronique et gestion', ico: 'document', svc: ['efacture', 'erp'] },
      { id: 'cyber', nom: 'Cybersécurité et RGPD', ico: 'bouclier', svc: ['cyberexpress', 'cyber', 'rgpd'] },
      { id: 'local', nom: 'Équiper votre local (caméras, alarme, écrans)', ico: 'camera', svc: [], voir: ['camera', 'alarme', 'multimedia', 'printer', 'ups', 'starlink'] },
      { id: 'equipes', nom: 'Former les salariés', ico: 'equipe', svc: ['formation'] },
      { id: 'donnees', nom: 'Données et tableaux de bord', ico: 'document', svc: ['data'] },
      { id: 'cyclone', nom: 'Plan cyclone et continuité', ico: 'orage', svc: ['cyclone'] },
      { id: 'conseil', nom: 'Conseil et DSI', ico: 'equipe', svc: ['conseil', 'dsi'] } ] },
    { id: 'digital', pour: 'pro', nom: 'Marketing, site et IA', court: 'Marketing, site et IA', ico: 'etincelle', lien: '/digital-marketing.html', couleur: '#6366f1', photo: 'web-s.webp',
      accroche: 'Trouver des clients et passer moins de temps sur la paperasse',
      raccourcis: [['Site internet', 'sites'], ['Réseaux sociaux', 'reseaux'], ['Être trouvé sur Google', 'pub'], ['IA et automatisation', 'ia'], ['Photo et drone', 'photo']], sous: [
      { id: 'ia', nom: 'IA et automatisation', ico: 'etincelle', svc: ['iapro'] },
      { id: 'reseaux', nom: 'Réseaux sociaux et contenus', ico: 'partage', svc: ['reseaux', 'contenuia'] },
      { id: 'pub', nom: 'Publicité et visibilité Google', ico: 'loupe', svc: ['marketing'] },
      { id: 'sites', nom: 'Site internet', ico: 'globe', svc: ['siteweb', 'maintweb', 'sitepirate'] },
      { id: 'applis', nom: 'Application', ico: 'application', svc: ['appmobile', 'devsurmesure'] },
      { id: 'photo', nom: 'Photo, vidéo et drone', ico: 'photo', svc: ['drone', 'immobilier'] } ] },
    { id: 'boutique', nom: 'Boutique', court: 'Acheter du matériel', ico: 'sac', lien: '/boutique.html', couleur: '#f97316', photo: 'caisse-s.webp', accroche: 'Starlink, caméras, onduleurs, vélos', sous: [] }
  ];
  var api = { CATALOGUE: CATALOGUE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else racine.CATALOGUE = CATALOGUE;
})(typeof window !== 'undefined' ? window : this);
