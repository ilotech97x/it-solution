/* Réparation : appareil → modèle → panne (refonte du 05/12/2026).
   Chaque panne renvoie vers un service de data.js et, si elle existe, une de ses options : le prix affiché
   (prix du service + option) est donc exactement celui du devis. « piece » = fourchette indicative de la pièce,
   confirmée avant la réparation (mêmes fourchettes que les notes des services dans data.js).
   Modèles : les plus courants ; « Autre modèle » laisse le client l'écrire. À compléter quand un modèle sort. */
const REPARATION = {
  appareils: [
    { id: 'iphone', nom: 'iPhone', marque: 'Apple', pannes: 'tel', modeles: [
      'iPhone 17 Pro Max', 'iPhone 17 Pro', 'iPhone Air', 'iPhone 17', 'iPhone 16e',
      'iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 16 Plus', 'iPhone 16',
      'iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15 Plus', 'iPhone 15',
      'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14 Plus', 'iPhone 14',
      'iPhone 13 Pro Max', 'iPhone 13 Pro', 'iPhone 13', 'iPhone 13 mini',
      'iPhone 12 Pro Max', 'iPhone 12 Pro', 'iPhone 12', 'iPhone 12 mini',
      'iPhone 11 Pro Max', 'iPhone 11 Pro', 'iPhone 11', 'iPhone SE (2020 ou 2022)', 'iPhone XR', 'iPhone XS / XS Max', 'iPhone X', 'iPhone 8 / 8 Plus'] },
    { id: 'samsung', nom: 'Samsung', marque: 'Samsung', pannes: 'tel', modeles: [
      'Galaxy S25 Ultra', 'Galaxy S25+', 'Galaxy S25', 'Galaxy S25 FE', 'Galaxy S24 Ultra', 'Galaxy S24+', 'Galaxy S24', 'Galaxy S24 FE',
      'Galaxy S23 Ultra', 'Galaxy S23+', 'Galaxy S23', 'Galaxy S23 FE', 'Galaxy S22 Ultra', 'Galaxy S22', 'Galaxy S21', 'Galaxy S20',
      'Galaxy A56', 'Galaxy A55', 'Galaxy A54', 'Galaxy A53', 'Galaxy A36', 'Galaxy A35', 'Galaxy A34', 'Galaxy A33',
      'Galaxy A26', 'Galaxy A25', 'Galaxy A16', 'Galaxy A15', 'Galaxy A14', 'Galaxy A13', 'Galaxy A12',
      'Galaxy Z Flip', 'Galaxy Z Fold', 'Galaxy Note'] },
    { id: 'android', nom: 'Autre téléphone', pannes: 'tel', marques: ['Xiaomi / Redmi', 'Oppo', 'Honor', 'Huawei', 'Google Pixel', 'Motorola', 'OnePlus', 'Realme', 'Wiko', 'Nokia', 'Crosscall'] },
    { id: 'tablette', nom: 'Tablette ou iPad', pannes: 'tel', modeles: ['iPad (10e ou 11e génération)', 'iPad (9e génération ou avant)', 'iPad Air', 'iPad mini', 'iPad Pro', 'Galaxy Tab S', 'Galaxy Tab A', 'Lenovo Tab', 'Autre tablette'] },
    { id: 'portable', nom: 'PC portable', pannes: 'portable', marques: ['HP', 'Lenovo', 'Asus', 'Acer', 'Dell', 'MSI', 'Huawei', 'Microsoft Surface', 'Samsung', 'Toshiba / Dynabook', 'Gigabyte'] },
    { id: 'mac', nom: 'MacBook ou iMac', marque: 'Apple', pannes: 'portable', modeles: ['MacBook Air (puce M)', 'MacBook Air (Intel)', 'MacBook Pro (puce M)', 'MacBook Pro (Intel)', 'iMac', 'Mac mini'] },
    { id: 'fixe', nom: 'PC fixe', pannes: 'fixe', marques: ['Monté sur mesure / gamer', 'HP', 'Lenovo', 'Dell', 'Acer', 'Asus', 'Tout-en-un'] },
  ],
  // [id, panne vue par le client, service, option (ou ''), pièce indicative [min, max] (ou null)]
  pannes: {
    tel: [
      ['ecran', 'Écran cassé ou tactile qui ne répond plus', 'mobile', 'screen', [60, 250]],
      ['batterie', 'La batterie ne tient plus', 'mobile', 'battery', [40, 90]],
      ['charge', 'Ne charge plus (prise de charge)', 'mobile', '', [25, 60]],
      ['eau', 'Tombé dans l’eau', 'mobile', 'eau', null],
      ['camera', 'Caméra, micro, son ou bouton', 'mobile', '', [20, 80]],
      ['allume', 'Ne s’allume plus', 'mobile', '', null],
      ['transfert', 'Passer sur un nouveau téléphone', 'mobile', 'transfer', null],
      ['photos', 'Sauver mes photos et contacts', 'mobile', 'backup', null],
    ],
    portable: [
      ['ecran', 'Écran cassé ou qui reste noir', 'hwportable', 'screen', [80, 180]],
      ['clavier', 'Clavier ou pavé tactile', 'hwportable', 'keyboard', [40, 90]],
      ['batterie', 'Batterie qui ne tient plus', 'hwportable', 'battery', [60, 120]],
      ['charge', 'Ne charge plus (prise de charge)', 'hwportable', 'charge', [20, 60]],
      ['charniere', 'Charnière cassée', 'hwportable', 'hinge', [20, 60]],
      ['chauffe', 'Chauffe, ventilateur bruyant', 'hwportable', 'fan', null],
      ['demarre', 'Ne démarre plus, Windows bloqué', 'repair', 'boot', null],
      ['lent', 'Très lent', 'boost', '', null],
      ['virus', 'Virus, publicités partout', 'antivirus', '', null],
      ['fichiers', 'Fichiers perdus, disque en panne', 'recup', '', null],
    ],
    fixe: [
      ['demarre', 'Ne démarre plus, Windows bloqué', 'repair', 'boot', null],
      ['ecran', 'Écran noir au démarrage', 'repair', 'screen', null],
      ['alim', 'Ne s’allume plus du tout (alimentation)', 'hwfixe', 'psu', [50, 90]],
      ['chauffe', 'Chauffe, ventilateurs bruyants', 'hwfixe', 'fan', null],
      ['memoire', 'Ajouter de la mémoire', 'hwfixe', 'ram', [30, 50]],
      ['graphique', 'Carte graphique à changer ou poser', 'hwfixe', 'gpu', null],
      ['lent', 'Très lent', 'boost', '', null],
      ['virus', 'Virus, publicités partout', 'antivirus', '', null],
      ['fichiers', 'Fichiers perdus, disque en panne', 'recup', '', null],
    ],
  },
};
if (typeof module !== 'undefined') module.exports = { REPARATION };
