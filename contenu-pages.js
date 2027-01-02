/* Textes des pages de service et des guides d'ilo-tech.com (source unique).
   Lus par generer-pages.js (anciennes pages) et generer-site.js (refonte). Prix : écrire {id} (ex. {starlink}), remplacé par le prix de data.js. */
const PAGES = [
  { slug: 'installation-starlink-martinique', cat: 'starlink', scene: 'starlink', services: ['starlink', 'network', 'ups'], nouveau: true,
    titre: 'Installation Starlink en Martinique dès 59 € | IloTech',
    desc: 'Installation Starlink en Martinique : pose de l’antenne sur le toit, câble, Wi-Fi dans toute la maison et secours pendant les coupures. Kit fourni ou le vôtre, pose complète 119 €, sur toiture 199 €. Ducos, Le Robert, toute l’île.',
    h1: 'Installation Starlink en Martinique',
    accroche: 'Internet rapide partout, même dans les mornes, au bout d’une trace ou sur un bateau : on installe votre Starlink proprement et on règle le Wi-Fi de toute la maison.',
    intro: [
      'Starlink est l’internet par satellite de SpaceX. Il fonctionne en Martinique, y compris là où la fibre et l’ADSL n’arrivent pas bien : quartiers des hauteurs, Nord Atlantique, Nord Caraïbe, maisons isolées, gîtes, chantiers ou bateaux.',
      'Le kit se pose « soi-même » en théorie. En pratique, tout se joue sur l’emplacement : la moindre branche, un morne ou un pignon devant l’antenne provoque des coupures. Nous repérons le meilleur endroit avec l’application, fixons l’antenne solidement (le vent et la saison cyclonique ne pardonnent pas), passons le câble proprement et réglons le Wi-Fi pour qu’il couvre toute la maison.'
    ],
    exemple: { titre: 'Exemple : une maison au Morne-Rouge', avant: ['ADSL à 2 Mb/s, coupures le soir', 'Antenne Starlink posée au sol, derrière un manguier', 'Wi-Fi qui ne passe pas à l’étage'], apres: ['Antenne fixée sur le pignon, 0 % d’obstacles', 'Bornes Wi-Fi : tout l’étage couvert', 'Box gardée en secours automatique'] },
    pourquoi: ['Repérage du ciel avec l’application avant de percer', 'Fixation adaptée au vent et aux cyclones', 'Câble passé proprement, sans trou inutile', 'Wi-Fi réglé dans toutes les pièces', 'Aide à la commande et à l’activation, offerte'],
    faq: [
      ['Starlink fonctionne-t-il en Martinique ?', 'Oui. Starlink est disponible en Martinique. Le débit dépend surtout de l’emplacement de l’antenne : il lui faut un grand morceau de ciel dégagé, c’est ce que nous vérifions avant la pose.'],
      ['Combien coûte l’installation ?', 'Pose complète au sol ou au mur : 119 €. Sur la toiture : 199 €. Mise en service seule : 59 €. Le temps sur place est compris (de 45 min à 3 h selon la pose). La formule « Starlink installé, Wi-Fi partout » (fixation sur le toit et bornes Wi-Fi) est à prix fixe. Pour le kit, trois choix : vous l’avez déjà, vous le commandez vous-même sur starlink.com (nous vous guidons), ou nous le fournissons, livré et prêt à poser (273,50 € pour le kit Standard). L’abonnement se prend toujours chez Starlink, à votre nom.'],
      ['Que se passe-t-il pendant une coupure de courant ?', 'Sans électricité, l’antenne s’arrête comme une box. Avec un onduleur adapté, internet reste allumé pendant les coupures courtes : nous le dimensionnons pour votre installation.'],
      ['Peut-on garder sa box internet ?', 'Oui. Nous pouvons relier la box et Starlink : si l’un tombe, l’autre prend le relais automatiquement.'],
      ['Et sur un bateau ou un chantier ?', 'Le Starlink Mini se règle pour un bateau, un véhicule ou un chantier. Nous vous montrons comment l’orienter et l’alimenter.']
    ] },
  { slug: 'depannage-informatique-martinique', cat: 'ordi', scene: 'ordi', services: ['repair', 'boost', 'hwfixe'],
    titre: 'Dépannage informatique en Martinique : 79 € | IloTech',
    desc: 'Dépannage informatique en Martinique : PC lent, qui ne démarre plus, écran bleu, virus. Chez vous, en agence à Ducos et au Robert, ou à distance. 79 € par ordinateur, prix annoncé avant.',
    h1: 'Dépannage informatique en Martinique',
    accroche: 'Votre ordinateur rame, plante ou ne démarre plus ? On le remet en forme, chez vous, en agence ou à distance, avec le prix annoncé avant.',
    intro: [
      'Un ordinateur qui met deux minutes à démarrer, un écran bleu, Windows qui refuse de s’ouvrir, un ventilateur qui hurle : ce sont les pannes que nous réglons tous les jours, pour les particuliers comme pour les professionnels.',
      'Nous commençons toujours par un diagnostic, puis nous vous annonçons le prix avant de réparer. Vos fichiers sont préservés. Selon la panne, nous intervenons chez vous, dans nos agences de Ducos et du Robert, ou à distance en quelques minutes.'
    ],
    exemple: { titre: 'Exemple : le PC portable de Mme L., au Lamentin', avant: ['Démarrage en 1 min 40', 'Fenêtres de publicité partout', 'Ventilateur bruyant'], apres: ['Démarrage en 14 s', 'Logiciels inutiles et pubs retirés', 'Nettoyage interne : PC silencieux'] },
    pourquoi: ['Diagnostic et prix annoncé avant toute réparation', '79 € en agence, quel que soit le souci, diagnostic compris', 'Chez vous, en agence ou à distance', 'Vos fichiers préservés'],
    faq: [
      ['Combien coûte un dépannage d’ordinateur ?', 'En agence : {repair}, diagnostic compris, quel que soit le souci. Chez vous : 69 € la première heure, puis 15 € par quart d’heure, plus le déplacement. À distance : 30 € la première demi-heure. Le prix est toujours annoncé avant.'],
      ['Intervenez-vous à domicile ?', 'Oui, dans toute la Martinique. Le déplacement dépend de votre commune, de 15 à 130 € aller-retour ; il s’affiche avant de réserver. Si vous déposez l’appareil en agence, il n’y a rien à payer pour la route.'],
      ['Mes fichiers vont-ils être effacés ?', 'Non. Nous préservons vos documents et vos photos. Si une réinstallation est nécessaire, nous les sauvegardons avant.'],
      ['Pouvez-vous intervenir à distance ?', 'Oui, pour la plupart des problèmes logiciels (lenteur, logiciels, imprimante, emails) : vous nous donnez l’accès temporairement et nous réglons tout en direct.']
    ] },
  { slug: 'reparation-ordinateur-portable-martinique', cat: 'ordi', scene: 'install', services: ['hwportable', 'hwfixe', 'stockage'],
    titre: 'Réparation d’ordinateur portable en Martinique | IloTech',
    desc: 'Réparation de PC portable et fixe en Martinique : écran cassé, batterie, clavier, charnière, prise de charge, surchauffe, disque SSD. Devis gratuit, agences à Ducos et au Robert.',
    h1: 'Réparation d’ordinateur portable et fixe',
    accroche: 'Écran cassé, batterie à plat, charnière qui lâche, prise de charge qui ne charge plus : on répare plutôt que de racheter.',
    intro: [
      'Un portable tombé, une batterie qui ne tient plus que vingt minutes, un clavier noyé de café, une charnière fendue : la plupart de ces pannes se réparent pour bien moins cher qu’un ordinateur neuf.',
      'Nous recevons votre ordinateur dans nos agences de Ducos et du Robert, commandons la pièce adaptée à votre modèle et vous annonçons le prix total avant. Un passage au SSD redonne souvent une seconde jeunesse à un ordinateur de plus de cinq ans.'
    ],
    exemple: { titre: 'Exemple : un portable étudiant à Schœlcher', avant: ['Écran fissuré après une chute', 'Disque dur lent', 'Batterie : 25 minutes'], apres: ['Écran neuf posé', 'SSD : démarrage en 12 s', 'Batterie neuve : une journée de cours'] },
    pourquoi: ['Pièce adaptée à votre modèle, prix annoncé avant', 'Réparer coûte souvent 3 à 5 fois moins qu’acheter', 'Passage au SSD et ajout de mémoire', 'Recyclage de l’ancien matériel'],
    faq: [
      ['Combien coûte le changement d’un écran de portable ?', 'La main d’œuvre est indiquée dans le tableau ci-dessous ; la pièce dépend du modèle. Nous vous donnons le prix total avant de commander.'],
      ['Mon ordinateur vaut-il la peine d’être réparé ?', 'Nous vous le disons franchement après le diagnostic : si la réparation coûte presque le prix d’un neuf, nous vous conseillons plutôt un remplacement et transférons vos fichiers.'],
      ['Combien de temps dure une réparation ?', 'Quelques heures pour un SSD ou de la mémoire. Pour un écran ou une batterie, cela dépend du délai de livraison de la pièce, annoncé à l’avance.']
    ] },
  { slug: 'virus-arnaque-compte-pirate-martinique', cat: 'securite', scene: 'securite', services: ['antivirus', 'comptes'],
    titre: 'Virus, arnaque, compte piraté : aide en Martinique | IloTech',
    desc: 'Suppression de virus, publicités, faux messages et récupération de compte piraté (Facebook, Gmail, WhatsApp) en Martinique. 59 € pour un compte, 79 € pour un ordinateur.',
    h1: 'Virus, arnaques et comptes piratés',
    accroche: 'Fenêtres qui s’ouvrent toutes seules, faux message de la banque, compte Facebook volé ? On nettoie, on récupère et on sécurise, sans jargon.',
    intro: [
      'Les arnaques par SMS, email ou faux appels se multiplient en Martinique comme ailleurs : faux colis, faux conseiller bancaire, faux support Microsoft. Un clic de trop suffit pour installer un logiciel espion ou se faire voler un compte.',
      'Nous supprimons les virus et les publicités, récupérons vos comptes (Facebook, Instagram, Gmail, WhatsApp), changeons les mots de passe et activons la double sécurité. Et nous vous apprenons à repérer les pièges la prochaine fois.'
    ],
    exemple: { titre: 'Exemple : un compte Facebook volé au François', avant: ['Le pirate publie des arnaques au nom du client', 'Mot de passe et email changés', 'Le client ne peut plus se connecter'], apres: ['Compte récupéré', 'Double sécurité activée', 'Amis prévenus, publications supprimées'] },
    pourquoi: ['Explications simples, sans jargon', 'Récupération de comptes réseaux sociaux et emails', 'Antivirus fiable installé', 'Conseils pour ne plus se faire avoir'],
    faq: [
      ['On m’a piraté mon compte Facebook, que faire ?', 'Ne payez jamais quelqu’un qui promet de le récupérer contre de l’argent sur internet. Contactez-nous : nous suivons la procédure officielle de récupération et sécurisons ensuite le compte.'],
      ['J’ai donné mes codes bancaires, que faire ?', 'Appelez tout de suite votre banque pour faire opposition, puis déposez plainte. Nous vérifions ensuite votre ordinateur et votre téléphone, et sécurisons vos comptes.'],
      ['Combien coûte la suppression d’un virus ?', 'La formule « Supprimer un virus » est à prix fixe, antivirus compris. Les tarifs détaillés sont ci-dessous.']
    ] },
  { slug: 'recuperation-donnees-sauvegarde-martinique', cat: 'donnees', scene: 'donnees', services: ['recup', 'sauvegarde', 'stockage'],
    titre: 'Récupération de données et sauvegarde en Martinique | IloTech',
    desc: 'Récupération de photos et fichiers perdus (disque dur, clé USB, carte SD, téléphone) et mise en place de sauvegardes automatiques en Martinique. Diagnostic et devis gratuits.',
    h1: 'Récupération de données et sauvegarde',
    accroche: 'Photos effacées, disque dur qui ne s’ouvre plus, clé USB illisible : on tente de tout récupérer, puis on met en place une sauvegarde pour ne plus jamais perdre.',
    intro: [
      'Une coupure de courant pendant une copie, un disque tombé, une carte SD corrompue, un dossier effacé par erreur : la perte de fichiers arrive vite, surtout avec les coupures fréquentes sur l’île.',
      'Nous diagnostiquons le support, récupérons ce qui peut l’être et vous remettons vos fichiers sur une clé ou un disque neuf. Ensuite, nous mettons en place une sauvegarde automatique (disque et cloud) pour que cela n’arrive plus.'
    ],
    exemple: { titre: 'Exemple : les photos de famille d’un couple de Sainte-Luce', avant: ['Disque externe qui ne s’ouvre plus', '15 ans de photos dessus', 'Aucune autre copie'], apres: ['1 284 photos récupérées', 'Copie sur un disque neuf', 'Sauvegarde automatique chaque nuit'] },
    pourquoi: ['Diagnostic avant toute intervention', 'Fichiers remis sur clé ou disque', 'Sauvegarde automatique et cloud', 'Confidentialité de vos fichiers'],
    faq: [
      ['Peut-on récupérer des photos effacées ?', 'Souvent oui, surtout si le support n’a pas été réutilisé depuis. Arrêtez d’utiliser la carte ou le disque et apportez-le nous.'],
      ['Mon disque fait un bruit de clic, que faire ?', 'Débranchez-le tout de suite : chaque essai peut aggraver la panne. Nous évaluons ce qui est récupérable.'],
      ['Comment ne plus perdre mes fichiers ?', 'Avec une sauvegarde automatique : une copie sur un disque à la maison et une copie en ligne. Nous l’installons et vous montrons comment restaurer un fichier.']
    ] },
  { slug: 'reparation-telephone-tablette-martinique', cat: 'mobile', scene: 'mobile', services: ['mobile'],
    titre: 'Réparation téléphone et tablette en Martinique | IloTech',
    desc: 'Téléphone et tablette en Martinique : écran cassé, batterie, stockage plein, transfert vers un nouveau téléphone, photos et WhatsApp sauvegardés. Agences à Ducos et au Robert.',
    h1: 'Téléphone et tablette : réparation et réglages',
    accroche: 'Écran cassé, batterie qui ne tient plus, stockage plein, nouveau téléphone à installer : on s’occupe de tout, photos et WhatsApp compris.',
    intro: [
      'Votre téléphone est votre agenda, votre banque et vos souvenirs. Quand il lâche, tout s’arrête. Nous changeons les écrans et les batteries, libérons de la place, et transférons tout vers un nouveau téléphone : contacts, photos, WhatsApp, applications.',
      'Idéal aussi pour les parents et grands-parents : nous réglons le téléphone pour qu’il soit simple à utiliser, avec les applications utiles et le texte plus grand.'
    ],
    exemple: { titre: 'Exemple : un nouveau téléphone pour une grand-mère du Robert', avant: ['Ancien téléphone plein à 92 %', 'Peur de perdre les photos', 'Nouveau téléphone encore dans sa boîte'], apres: ['Tout transféré : photos, contacts, WhatsApp', 'Texte agrandi, applications utiles', 'Ancien téléphone vidé en sécurité'] },
    pourquoi: ['Transfert complet, WhatsApp compris', 'Réglages simples pour les seniors', 'Écran et batterie remplacés', 'Données protégées'],
    faq: [
      ['Pouvez-vous transférer WhatsApp vers un nouveau téléphone ?', 'Oui, y compris d’un Android vers un iPhone (et inversement) dans la plupart des cas, avec vos discussions et photos.'],
      ['Mon téléphone est plein, que faire ?', 'Nous trions et sauvegardons vos photos et vidéos, supprimons ce qui est inutile et réglons une sauvegarde automatique.'],
      ['Combien coûte un changement d’écran ?', 'La main d’œuvre est indiquée ci-dessous ; la pièce dépend du modèle. Le prix total est annoncé avant.']
    ] },
  { slug: 'installation-wifi-internet-martinique', cat: 'wifi', scene: 'wifi', services: ['network', 'starlink'],
    titre: 'Installation Wi-Fi et internet en Martinique | IloTech',
    desc: 'Wi-Fi qui ne capte pas à l’étage ou sur la terrasse ? Diagnostic, bornes Wi-Fi mesh, box et câblage en Martinique. Formule Wi-Fi partout à prix fixe. Ducos, Le Robert et toute l’île.',
    h1: 'Wi-Fi et internet partout dans la maison',
    accroche: 'Le Wi-Fi ne passe pas dans les chambres, sur la terrasse ou à l’étage ? On mesure, on installe les bonnes bornes et tout le monde capte.',
    intro: [
      'Les maisons martiniquaises en béton, sur plusieurs niveaux, arrêtent les ondes Wi-Fi. Résultat : la box est au salon et le signal disparaît dès la chambre ou la terrasse.',
      'Nous mesurons le signal pièce par pièce, choisissons l’emplacement de la box et ajoutons si besoin des bornes Wi-Fi « mesh » qui se relaient pour couvrir toute la maison avec un seul réseau. Et là où internet est trop faible, nous installons Starlink.'
    ],
    exemple: { titre: 'Exemple : une maison sur deux niveaux à Rivière-Salée', avant: ['Wi-Fi seulement au salon', 'Télétravail impossible dans le bureau', 'Terrasse sans réseau'], apres: ['3 bornes mesh, un seul réseau', 'Bureau à pleine vitesse', 'Wi-Fi jusqu’à la terrasse'] },
    pourquoi: ['Mesure du signal dans chaque pièce', 'Matériel conseillé selon votre maison', 'Un seul réseau Wi-Fi partout', 'Formule « Wi-Fi partout » à prix fixe'],
    faq: [
      ['Pourquoi mon Wi-Fi ne passe pas à l’étage ?', 'Le béton et les dalles bloquent le Wi-Fi. Une borne relais (mesh) placée au bon endroit règle le problème bien mieux qu’un simple répéteur.'],
      ['Internet est lent chez moi, est-ce le Wi-Fi ou la ligne ?', 'Nous mesurons les deux. Si la ligne elle-même est faible (zone mal desservie), Starlink peut être la solution.'],
      ['Faut-il changer de box ?', 'Rarement. Nous réglons d’abord la vôtre ; nous ne conseillons du matériel que s’il est vraiment utile.']
    ] },
  { slug: 'installation-camera-surveillance-martinique', cat: 'camera', scene: 'camera', services: ['camera', 'alarme'],
    titre: 'Installation de caméras de surveillance en Martinique | IloTech',
    desc: 'Installation de caméras de surveillance en Martinique : vision de nuit, alerte sur téléphone, enregistrement, caméras solaires 4G sans Wi-Fi. Maison, commerce, terrain. Devis gratuit.',
    h1: 'Installation de caméras de surveillance',
    accroche: 'Surveillez votre maison, votre commerce ou votre terrain depuis votre téléphone, de jour comme de nuit, avec une alerte dès qu’il y a du mouvement.',
    intro: [
      'Nous installons des caméras fiables pour les maisons, commerces, bureaux et terrains : vision de nuit, détection de mouvement avec alerte sur le téléphone, enregistrement sur plusieurs jours.',
      'Pas de Wi-Fi ni de prise sur place (terrain, chantier, jardin éloigné) ? Les caméras solaires 4G fonctionnent en autonomie. Nous vous conseillons du matériel adapté au climat (chaleur, humidité, sel) et réglons l’application sur votre téléphone.'
    ],
    exemple: { titre: 'Exemple : une maison avec portail à Saint-Joseph', avant: ['Passages la nuit près du portail', 'Aucune image en cas de souci', 'Propriétaires souvent absents'], apres: ['4 caméras avec vision de nuit', 'Alerte « Mouvement au portail » sur le téléphone', '30 jours d’enregistrement'] },
    pourquoi: ['Matériel adapté au climat tropical', 'Application réglée sur votre téléphone', 'Caméras solaires 4G pour les lieux sans courant', 'Formule « Surveiller ma maison » à prix fixe'],
    faq: [
      ['Puis-je voir mes caméras depuis mon téléphone ?', 'Oui, partout dans le monde, avec une alerte en cas de mouvement. Nous installons et réglons l’application avec vous.'],
      ['Ai-je le droit de filmer ?', 'Chez vous, oui, mais pas la voie publique ni chez les voisins. Pour un commerce, un panneau d’information est obligatoire. Nous orientons les caméras dans les règles.'],
      ['Et sans Wi-Fi sur place ?', 'Les caméras solaires 4G fonctionnent avec une carte SIM et un panneau solaire : idéal pour un terrain, un chantier ou un jardin.']
    ] },
  { slug: 'domotique-maison-connectee-martinique', cat: 'domo', scene: 'domo', services: ['domotique', 'alarme'],
    titre: 'Domotique et maison connectée en Martinique | IloTech',
    desc: 'Domotique en Martinique : lumières, climatisation, volets, prises et arrosage pilotés depuis le téléphone, à distance ou automatiquement. Installation et réglage, devis gratuit.',
    h1: 'Domotique : votre maison pilotée du téléphone',
    accroche: 'Allumer la clim avant de rentrer, fermer les volets à distance, couper une prise oubliée : votre maison se pilote du téléphone.',
    intro: [
      'La domotique, c’est rendre la maison plus pratique et plus économe : clim programmée, lumières qui s’allument au coucher du soleil, arrosage automatique, prises qui coupent les appareils en veille.',
      'Nous choisissons des équipements compatibles entre eux, les installons et réglons une seule application simple pour tout piloter, même quand vous êtes loin.'
    ],
    exemple: { titre: 'Exemple : une villa en location au Diamant', avant: ['Clim oubliée allumée entre deux locations', 'Arrosage à la main', 'Aucune vue sur la maison à distance'], apres: ['Clim pilotée et programmée', 'Arrosage automatique le soir', 'Tout dans une seule application'] },
    pourquoi: ['Équipements compatibles entre eux', 'Une seule application simple', 'Économies d’électricité', 'Idéal pour les locations saisonnières'],
    faq: [
      ['Faut-il refaire l’électricité ?', 'Non, dans la plupart des cas : prises, interrupteurs et modules connectés se posent sur l’installation existante.'],
      ['La domotique fonctionne-t-elle sans internet ?', 'Les automatismes locaux oui ; le pilotage à distance demande internet (box ou Starlink).']
    ] },
  { slug: 'onduleur-coupure-courant-martinique', cat: 'install', pasDeLienCat: true, scene: 'onduleur', services: ['ups', 'starlink', 'sauvegarde'],
    titre: 'Onduleur contre les coupures de courant en Martinique | IloTech',
    desc: 'Coupures de courant et micro-coupures en Martinique : un onduleur protège ordinateur, box, caisse et serveur, garde internet allumé et évite les pannes. Conseil et installation.',
    h1: 'Coupures de courant : protégez votre matériel',
    accroche: 'Une coupure, l’ordinateur s’éteint, le fichier est perdu, la box redémarre… Un onduleur garde tout allumé et protège vos appareils.',
    intro: [
      'Les coupures et micro-coupures de courant sont fréquentes en Martinique, surtout pendant la saison des pluies. Chaque coupure brutale peut abîmer un disque, corrompre un fichier ou griller une alimentation.',
      'Un onduleur prend le relais pendant quelques minutes : l’ordinateur s’éteint proprement, la box et Starlink restent allumés, la caisse du commerce continue d’encaisser. Nous choisissons le modèle adapté à vos appareils et réglons l’arrêt automatique.'
    ],
    exemple: { titre: 'Exemple : un cabinet à Fort-de-France', avant: ['Coupures plusieurs fois par mois', 'Un disque abîmé l’an dernier', 'Internet coupé à chaque fois'], apres: ['Onduleur : 18 min d’autonomie', 'Arrêt automatique et propre du PC', 'Box internet toujours allumée'] },
    pourquoi: ['Modèle adapté à vos appareils', 'Arrêt automatique réglé', 'Protection de la box, de Starlink et de la caisse', 'Changement de batterie d’onduleur'],
    faq: [
      ['Combien de temps tient un onduleur ?', 'De quelques minutes à une demi-heure selon le modèle et les appareils branchés : assez pour finir son travail ou passer une micro-coupure sans rien sentir.'],
      ['Un onduleur protège-t-il de la foudre ?', 'Il protège des surtensions courantes. Pour les orages violents, débrancher reste la meilleure protection ; nous vous conseillons aussi des protections adaptées.']
    ] },
  { slug: 'plan-cyclone-continuite-informatique-martinique', cat: 'continuite', scene: 'onduleur', services: ['cyclone', 'ups', 'sauvegarde', 'starlink'],
    titre: 'Plan cyclone et continuité informatique en Martinique | IloTech',
    desc: 'Cyclones, coupures de courant, orages : plan de continuité informatique pour les entreprises de Martinique. Sauvegarde hors de l’île, internet de secours 4G ou Starlink, onduleurs, procédure de redémarrage.',
    h1: 'Plan cyclone : votre entreprise continue de tourner',
    accroche: 'Après un cyclone ou une longue coupure, certaines entreprises repartent en deux heures, d’autres en trois semaines. La différence se prépare avant la saison.',
    intro: [
      'En Martinique, la saison cyclonique, les coupures de courant et les orages font partie du quotidien. Un serveur noyé, un disque grillé par la foudre ou une box coupée pendant des jours peuvent bloquer la facturation, la caisse et les rendez-vous.',
      'Nous préparons votre entreprise : sauvegarde vérifiée hors de vos locaux et hors de l’île, internet de secours qui prend le relais tout seul (4G ou Starlink), onduleurs et protections contre les surtensions, et une procédure écrite simple pour savoir quoi faire avant, pendant et après.'
    ],
    exemple: { titre: 'Exemple : un cabinet comptable au Lamentin', avant: ['Sauvegarde sur un disque posé à côté du serveur', 'Internet coupé à chaque panne de box', 'Aucune consigne écrite'], apres: ['Copie chiffrée hors de l’île, testée chaque année', 'Bascule 4G automatique en moins d’une minute', 'Procédure d’une page affichée au bureau'] },
    pourquoi: ['Plan adapté à votre taille', 'Sauvegarde testée, pas seulement installée', 'Internet de secours automatique', 'Intervention prioritaire après un cyclone (option)'],
    faq: [
      ['Quand faut-il s’y prendre ?', 'Avant le début de la saison cyclonique, idéalement au printemps. Mais il n’est jamais trop tard : un plan simple se met en place en quelques jours.'],
      ['Une sauvegarde sur disque externe ne suffit-elle pas ?', 'Elle protège d’une panne, pas d’un cyclone, d’un vol ou d’un incendie, puisque le disque est au même endroit. Il faut aussi une copie ailleurs, chiffrée, et vérifier qu’on sait la restaurer.'],
      ['Faut-il acheter Starlink ?', 'Pas forcément : une box 4G ou 5G suffit souvent comme secours. Starlink est utile quand le réseau mobile tombe aussi, ou dans les zones mal couvertes.']
    ] },
  { slug: 'facturation-electronique-martinique', cat: 'gestion', scene: 'caisse', services: ['efacture', 'erp', 'pos'],
    titre: 'Facturation électronique en Martinique : être en règle | IloTech',
    desc: 'Facture électronique obligatoire : réception depuis le 1er septembre 2026, émission pour les PME et micro-entreprises au 1er septembre 2027. Choix de la plateforme agréée, réglages et formation en Martinique.',
    h1: 'Facture électronique : soyez en règle, simplement',
    accroche: 'Depuis le 1er septembre 2026, votre entreprise doit pouvoir recevoir des factures électroniques. En septembre 2027, il faudra aussi les envoyer. On s’occupe de la partie technique.',
    intro: [
      'La réforme de la facturation électronique concerne toutes les entreprises assujetties à la TVA, en Martinique comme dans l’Hexagone. Depuis le 1er septembre 2026, chacune doit pouvoir recevoir des factures électroniques par une plateforme agréée ; les PME et micro-entreprises devront aussi les émettre au 1er septembre 2027.',
      'Nous faisons le point avec vous, choisissons une plateforme adaptée à votre taille et à votre budget, réglons les comptes, reprenons vos clients et articles, et vous formons. Si vous faites encore vos devis sur Word ou Excel, c’est aussi le bon moment pour passer à un logiciel de gestion qui fait tout au même endroit.'
    ],
    exemple: { titre: 'Exemple : un artisan à Ducos', avant: ['Devis sur Word, factures sur Excel', 'Factures envoyées en PDF par email', 'Échéances de la réforme mal connues'], apres: ['Plateforme agréée choisie et réglée', 'Devis et factures dans un seul logiciel', 'Prêt pour 2027, une année en avance'] },
    pourquoi: ['Calendrier expliqué simplement', 'Plateforme adaptée à votre taille', 'Liaison avec votre caisse ou votre comptabilité', 'Travail main dans la main avec votre expert-comptable'],
    faq: [
      ['Suis-je concerné en Martinique ?', 'Oui : la Martinique applique la TVA, les entreprises qui y sont assujetties suivent le même calendrier que dans l’Hexagone. Votre expert-comptable peut confirmer votre cas précis.'],
      ['Un PDF envoyé par email, est-ce une facture électronique ?', 'Non. Une facture électronique au sens de la réforme est un fichier structuré, transmis par une plateforme agréée. Le simple PDF ne suffira plus.'],
      ['Combien ça coûte ?', 'La mise en place commence à 149 €, et de nombreuses plateformes proposent une offre gratuite ou à quelques euros par mois pour les petites entreprises.']
    ] },
  { slug: 'accompagnement-numerique-seniors-domicile-martinique', cat: 'aide', scene: 'aide', services: ['seniors', 'cours'], nouveau: true,
    titre: 'Accompagnement numérique des seniors à domicile en Martinique | IloTech',
    desc: 'Une visite par mois à domicile pour vos parents en Martinique : démarches en ligne, téléphone et tablette, messages douteux vérifiés, compte rendu à la famille. Dès 39 € par mois.',
    h1: 'Vos parents accompagnés, chaque mois, à la maison',
    accroche: 'Quand on vit loin, on s’inquiète : une démarche bloquée, un SMS douteux, une tablette qui ne marche plus. Chaque mois, on passe, on règle, et on vous tient au courant.',
    intro: [
      'La Martinique compte de plus en plus de seniors, et beaucoup d’enfants vivent dans l’Hexagone ou ailleurs. Les démarches passent presque toutes par internet, et les arnaques visent d’abord les personnes âgées.',
      'Avec l’accompagnement mensuel, la même personne passe chaque mois à domicile : démarches en ligne (impôts, Ameli, CAF, banque), téléphone et tablette à jour, messages douteux vérifiés ensemble, et réponses aux questions du mois. Après chaque visite, la famille reçoit un petit compte rendu.'
    ],
    exemple: { titre: 'Exemple : Madame L., 81 ans, au François', avant: ['Démarches faites à distance par sa fille à Paris', 'Peur de répondre au téléphone', 'Tablette oubliée dans un tiroir'], apres: ['Visite chaque mois, toujours la même personne', 'Messages douteux vérifiés ensemble', 'Appels vidéo avec la famille chaque semaine'] },
    pourquoi: ['Toujours le même interlocuteur', 'Compte rendu envoyé à la famille', 'Sans engagement de longue durée', 'Tarif réduit sur les dépannages'],
    faq: [
      ['Qui peut souscrire ?', 'La personne elle-même ou un membre de sa famille, même s’il vit hors de Martinique. Le compte rendu peut être envoyé par WhatsApp ou par email.'],
      ['Que se passe-t-il entre deux visites ?', 'Avec l’option aide par téléphone, on répond aux questions à tout moment aux heures d’ouverture. Sinon, on note tout pour la visite suivante.'],
      ['Est-ce la même chose que la téléassistance ?', 'Non. La téléassistance alerte en cas de chute. Notre accompagnement aide à utiliser le téléphone, la tablette et internet, et à éviter les arnaques. Les deux se complètent.']
    ] },
  { slug: 'location-saisonniere-connectee-martinique', cat: 'immo', scene: 'immo', services: ['locsaison', 'immobilier', 'starlink'], nouveau: true,
    titre: 'Location saisonnière connectée en Martinique : gérer son gîte à distance | IloTech',
    desc: 'Serrure à code par séjour, climatisation coupée à distance, alertes fuite, fumée et bruit, Wi-Fi voyageurs avec secours 4G : équipement des gîtes et meublés de tourisme en Martinique.',
    h1: 'Votre location saisonnière, gérée depuis votre téléphone',
    accroche: 'Une clé perdue, une clim qui tourne pendant trois jours dans un logement vide, une fuite découverte au séjour suivant : avec un logement connecté, vous le savez tout de suite.',
    intro: [
      'La Martinique compte près de 9 000 meublés de tourisme, et beaucoup de propriétaires vivent loin de leur logement. Chaque arrivée, chaque oubli et chaque panne demande alors un déplacement ou un appel à la conciergerie.',
      'Nous équipons votre logement pour le gérer à distance : serrure à code avec un code différent par séjour, climatisation pilotée et coupée entre deux voyageurs, détecteurs de fumée, de fuite d’eau et de bruit qui vous alertent, Wi-Fi fiable avec secours 4G, et caméra à l’entrée, à l’extérieur seulement.'
    ],
    exemple: { titre: 'Exemple : deux studios aux Trois-Îlets', avant: ['Remise des clés à chaque arrivée', 'Climatisation oubliée allumée entre deux séjours', 'Wi-Fi coupé, avis négatifs'], apres: ['Code envoyé automatiquement avant l’arrivée', 'Clim coupée à distance au départ', 'Wi-Fi stable avec secours 4G'] },
    pourquoi: ['Pensé pour les propriétaires qui vivent loin', 'Compatible avec votre conciergerie', 'Matériel chiffré avant la pose', 'Intervention entre deux séjours (option)'],
    faq: [
      ['Faut-il changer toute la porte ?', 'Non, dans la plupart des cas on remplace seulement le cylindre ou on ajoute une serrure à code sur la porte existante.'],
      ['A-t-on le droit de filmer les voyageurs ?', 'Une caméra peut surveiller l’entrée depuis l’extérieur, à condition de le signaler dans l’annonce. Jamais à l’intérieur du logement.'],
      ['Et en cas de coupure internet ?', 'La serrure à code continue de fonctionner, et le secours 4G prend le relais pour le Wi-Fi et les alertes.']
    ] },
  { slug: 'formation-cybersecurite-salaries-martinique', cat: 'cyber', scene: 'cyber', services: ['formation', 'cyberexpress', 'cyber'], nouveau: true,
    titre: 'Formation cybersécurité des salariés en Martinique | IloTech',
    desc: 'Former votre équipe aux arnaques en Martinique : faux emails, SMS et appels, mots de passe, double authentification, IA au travail. Demi-journée sur place, faux email test et bilan.',
    h1: 'Une équipe qui ne se fait plus piéger',
    accroche: 'La plupart des piratages commencent par un clic sur un faux message. Une demi-journée suffit pour que toute l’équipe sache les reconnaître.',
    intro: [
      'Collectivités, communes et entreprises de Martinique ont déjà été touchées par des rançongiciels, et les signalements d’arnaques en ligne augmentent. Le point d’entrée est presque toujours le même : un email, un SMS ou un appel qui semble venir d’un fournisseur, d’une banque ou d’un collègue.',
      'Notre formation se fait dans vos locaux, avec vos outils et des exemples locaux : reconnaître les faux messages, choisir et protéger ses mots de passe, activer la double authentification, utiliser l’IA sans divulguer de données, et savoir quoi faire en cas de doute. En option, un faux email piégé est envoyé à l’équipe pour mesurer les progrès.'
    ],
    exemple: { titre: 'Exemple : une agence de 6 personnes à Fort-de-France', avant: ['3 personnes sur 6 cliquent sur le faux email', 'Mots de passe partagés sur un post-it', 'Personne ne sait qui prévenir'], apres: ['Faux email signalé par toute l’équipe', 'Gestionnaire de mots de passe en place', 'Procédure affichée : qui appeler, quoi faire'] },
    pourquoi: ['Exemples locaux et concrets', 'Sur place, avec vos outils', 'Faux email test et bilan chiffré', 'Fiche mémo pour chaque participant'],
    faq: [
      ['Combien de temps dure la formation ?', 'Une demi-journée, jusqu’à 8 personnes. Pour une équipe plus grande, on organise plusieurs groupes.'],
      ['Le faux email est-il dangereux ?', 'Non. C’est un message inoffensif qui mesure seulement qui clique. Les résultats sont présentés de façon anonyme.'],
      ['Faut-il un audit avant ?', 'Ce n’est pas obligatoire. Le contrôle sécurité express est un bon complément pour vérifier les postes en même temps.']
    ] },
  { slug: 'conseil-informatique-dsi-externalise-martinique', cat: 'conseil', scene: 'pro', services: ['conseil', 'dsi', 'data'], distance: true, nouveau: true,
    titre: 'Conseil informatique et DSI à temps partagé en Martinique | IloTech',
    desc: 'Conseil numérique pour les TPE et PME de Martinique : bilan, plan sur 12 mois, responsable informatique à temps partagé, tableaux de bord, aide au montage des dossiers (Pass Numérique, programmes européens).',
    h1: 'Un responsable informatique, sans l’embaucher',
    accroche: 'Site, logiciels, sécurité, téléphones, fournisseurs : quand personne ne pilote l’informatique, on paie trop et on avance peu. On vous donne un plan clair, et on le suit avec vous.',
    intro: [
      'La plupart des TPE et PME de Martinique n’ont pas de responsable informatique. Les décisions se prennent au cas par cas, souvent sur les conseils du vendeur, et les abonnements s’accumulent.',
      'Nous commençons par un bilan d’une demi-journée, puis vous remettons un plan sur 12 mois, chiffré et classé par priorité. Ensuite, si vous le souhaitez, nous jouons le rôle de responsable informatique à temps partagé : une demi-journée par mois pour suivre le plan, les fournisseurs et les achats. Des aides publiques, comme le Pass Numérique de la CTM, financent parfois une partie : nous vérifions celles qui s’appliquent et montons le dossier avec vous.'
    ],
    exemple: { titre: 'Exemple : une PME de 12 personnes au Lamentin', avant: ['5 abonnements logiciels qui se recoupent', 'Aucun plan, achats faits dans l’urgence', 'Chiffres de vente regroupés à la main chaque mois'], apres: ['2 abonnements supprimés, budget connu', 'Plan sur 12 mois suivi chaque mois', 'Tableau de bord des ventes à jour tout seul'] },
    pourquoi: ['Indépendant des vendeurs de matériel', 'Plan chiffré et par priorité', 'Aide au montage des dossiers d’aide', 'Sur place en Martinique ou à distance'],
    faq: [
      ['À partir de quelle taille est-ce utile ?', 'Dès 3 ou 4 postes, ou dès que l’informatique coûte plus de quelques centaines d’euros par mois. Le bilan seul suffit souvent aux petites structures.'],
      ['Est-ce que vous vendez du matériel ?', 'Nous pouvons le fournir, mais le conseil reste indépendant : nous comparons aussi les devis de vos fournisseurs habituels.'],
      ['Quelles aides existent ?', 'Le Pass Numérique de la Collectivité Territoriale de Martinique peut prendre en charge une partie d’un projet numérique pour les entreprises de moins de 30 salariés, sous conditions. D’autres appels à projets ouvrent régulièrement : nous vous prévenons.']
    ] },
  { slug: 'suivi-consommation-electrique-climatisation-martinique', cat: 'continuite', scene: 'domo', services: ['energie', 'domotique', 'ups'], nouveau: true,
    titre: 'Réduire sa facture d’électricité : suivi et climatisation connectée en Martinique | IloTech',
    desc: 'Voir ce qui consomme, appareil par appareil, et piloter la climatisation à distance : suivi de consommation électrique pour maisons, commerces et bureaux en Martinique.',
    h1: 'Voyez ce qui consomme, et coupez ce qui tourne pour rien',
    accroche: 'Une climatisation oubliée dans un bureau vide, un vieux congélateur, un chauffe-eau mal réglé : sans mesure, impossible de savoir où part l’argent.',
    intro: [
      'En Martinique, la climatisation pèse lourd sur la facture d’électricité des maisons, des commerces et des bureaux. Pourtant, rares sont ceux qui savent combien consomme chaque appareil.',
      'Nous posons une mesure de consommation en temps réel, visible sur votre téléphone, puis nous repérons les appareils les plus gourmands. La climatisation peut être programmée et coupée à distance, et une alerte vous prévient en cas de surconsommation. Si le tableau électrique doit être ouvert, la pose est faite par un électricien partenaire.'
    ],
    exemple: { titre: 'Exemple : un commerce à Fort-de-France', avant: ['Clims allumées la nuit et le dimanche', 'Facture qui grimpe sans explication', 'Aucune idée de ce qui consomme'], apres: ['Clims coupées automatiquement à la fermeture', 'Consommation visible sur le téléphone', 'Alerte en cas de pic anormal'] },
    pourquoi: ['Mesure réelle, pas des estimations', 'Climatisation pilotée à distance', 'Matériel chiffré avant la pose', 'Compatible avec une installation solaire'],
    faq: [
      ['Combien peut-on économiser ?', 'Cela dépend de vos habitudes. La mesure sert justement à le savoir : vous voyez les appareils qui consomment le plus et l’effet de chaque réglage.'],
      ['Faut-il changer mes climatiseurs ?', 'Non. La plupart se pilotent avec un petit module ou une télécommande connectée.'],
      ['Et si j’ai des panneaux solaires ?', 'Nous pouvons suivre la production et la consommation au même endroit, pour utiliser l’énergie au bon moment.']
    ] },
  { slug: 'cours-informatique-seniors-martinique', cat: 'aide', scene: 'aide', services: ['cours', 'abonnement'],
    titre: 'Cours d’informatique seniors en Martinique | IloTech',
    desc: 'Cours d’informatique à domicile en Martinique pour seniors et débutants : WhatsApp, appels vidéo, photos, banque en ligne, démarches, arnaques et intelligence artificielle. Dès 39 € l’heure.',
    h1: 'Cours d’informatique pour seniors et débutants',
    accroche: 'Envoyer une photo, faire un appel vidéo avec les petits-enfants, ses démarches en ligne sans stress : on vous apprend pas à pas, à votre rythme.',
    intro: [
      'Nos cours sont faits pour ceux qui n’ont pas grandi avec un ordinateur ou un smartphone. Pas de jargon, pas de précipitation : on part de ce que vous voulez faire, et on répète autant qu’il faut.',
      'Chez vous, en agence ou à distance : WhatsApp et appels vidéo, photos, emails, banque et démarches en ligne (impôts, CAF, Ameli), repérer les arnaques, et même découvrir l’intelligence artificielle sans risque.'
    ],
    exemple: { titre: 'Exemple : Monsieur R., 78 ans, au Gros-Morne', avant: ['Ne savait pas envoyer une photo', 'Peur des arnaques par SMS', 'Démarches faites par ses enfants'], apres: ['Appels vidéo avec ses petits-enfants', 'Repère les faux messages', 'Fait ses démarches seul, avec une fiche mémo'] },
    pourquoi: ['Patience et explications simples', 'À domicile, en agence ou à distance', 'Fiche mémo laissée après chaque séance', 'Carnet de séances à prix réduit'],
    faq: [
      ['Je n’y connais rien, est-ce pour moi ?', 'Oui, c’est exactement pour vous. On commence par le plus simple et on avance à votre rythme.'],
      ['Les cours se font-ils à domicile ?', 'Oui, partout en Martinique, ou en agence à Ducos et au Robert, ou à distance une fois les bases acquises.'],
      ['Peut-on offrir des cours ?', 'Oui, un carnet de séances est un beau cadeau pour un parent ou un grand-parent.']
    ] },
  { slug: 'intelligence-artificielle-ia-martinique', cat: 'ia', scene: 'ia', services: ['iapro', 'cours'], distance: true, nouveau: true,
    titre: 'Intelligence artificielle : formation et IA en Martinique | IloTech',
    desc: 'Découvrir et utiliser l’intelligence artificielle (ChatGPT…) en Martinique : formation pour particuliers et équipes, assistant IA pour répondre à vos clients, automatisations. Sans risque pour vos données.',
    h1: 'Intelligence artificielle : apprendre et l’utiliser',
    accroche: 'Rédiger un email, résumer un document, répondre plus vite à vos clients : l’IA fait gagner des heures. On vous apprend à vous en servir, sans risque.',
    intro: [
      'ChatGPT et les autres assistants d’intelligence artificielle sont devenus des outils du quotidien. Encore faut-il savoir quoi leur demander, vérifier ce qu’ils répondent et ne pas leur confier de données sensibles.',
      'Pour les particuliers, nous proposons une découverte simple pendant nos cours. Pour les entreprises, nous formons les équipes, créons des assistants qui répondent à vos clients et automatisons les tâches répétitives (devis, factures, tableaux).'
    ],
    exemple: { titre: 'Exemple : un artisan du Lamentin', avant: ['2 h par semaine à rédiger devis et emails', 'Messages clients en retard', 'Peur de « faire une bêtise » avec l’IA'], apres: ['Emails préparés en quelques secondes', 'Réponses aux clients plus rapides', 'Règles simples pour protéger ses données'] },
    pourquoi: ['Formation concrète, avec vos vrais exemples', 'Règles de confidentialité expliquées', 'Assistants et automatisations sur mesure', 'Pour particuliers et entreprises'],
    faq: [
      ['L’IA est-elle dangereuse pour mes données ?', 'Elle peut l’être si l’on y colle des informations confidentielles. Nous vous montrons les bons réglages et ce qu’il ne faut jamais partager.'],
      ['Faut-il payer un abonnement ?', 'Les versions gratuites suffisent pour commencer. Nous vous disons si une version payante vaut le coup pour votre usage.'],
      ['Pouvez-vous créer un assistant pour mon entreprise ?', 'Oui : un assistant qui répond aux questions fréquentes de vos clients, sur votre site ou WhatsApp, avec vos informations.']
    ] },
  { slug: 'creation-site-internet-martinique', distance: true, cat: 'web', scene: 'web', services: ['siteweb', 'maintweb', 'sitepirate'],
    titre: 'Création de site internet en Martinique dès 390 € | IloTech',
    desc: 'Création de site internet en Martinique : site vitrine, prise de rendez-vous, boutique en ligne, référencement Google local. Dès 390 €, paiement en 3 fois, le site vous appartient.',
    h1: 'Création de site internet en Martinique',
    accroche: 'Un site clair, rapide sur téléphone, bien placé sur Google, qui vous apporte des demandes : vitrine, prise de rendez-vous ou boutique en ligne.',
    intro: [
      'Vos clients vous cherchent d’abord sur Google et sur leur téléphone. Un site simple, rapide et rassurant, avec vos services, vos prix, vos photos et un bouton WhatsApp, transforme ces recherches en appels.',
      'Nous créons des pages uniques, des sites vitrines, des sites avec prise de rendez-vous et des boutiques en ligne avec paiement par carte. Le site vous appartient, vous avez les accès, et nous pouvons l’entretenir ensuite. Votre site actuel est piraté ou en panne ? Nous le remettons en ligne.'
    ],
    exemple: { titre: 'Exemple : un snack à bokits du François', avant: ['Seulement une page Facebook', 'Commandes par téléphone aux heures de pointe', 'Introuvable sur Google'], apres: ['Site avec la carte et les prix', 'Commande en ligne, retrait à l’heure choisie', 'Fiche Google et site reliés'] },
    pourquoi: ['Site rapide et adapté au téléphone', 'Référencement local : visible en Martinique', 'Le site et les accès vous appartiennent', 'Paiement en 3 fois sans frais', '3 mois de maintenance offerts'],
    faq: [
      ['Combien coûte un site internet en Martinique ?', 'Un site d’une page commence à {siteweb}, un site vitrine de 5 pages et une boutique en ligne sont détaillés ci-dessous. Le devis est gratuit et le prix fixé avant de commencer.'],
      ['Combien de temps pour créer un site ?', 'Une à deux semaines pour un site vitrine, selon la rapidité à réunir textes et photos. Plus pour une boutique.'],
      ['Le site sera-t-il bien placé sur Google ?', 'Nous appliquons les bonnes pratiques (vitesse, textes, fiche Google reliée). Le référencement local, en option, renforce la visibilité sur votre commune.'],
      ['Mon site a été piraté, pouvez-vous m’aider ?', 'Oui : remise en ligne, nettoyage du piratage et rapport de ce qui s’est passé, à prix fixe annoncé avant.']
    ] },
  { slug: 'application-mobile-martinique', distance: true, cat: 'appli', scene: 'appli', services: ['appmobile', 'devsurmesure'],
    titre: 'Création d’application mobile en Martinique | IloTech',
    desc: 'Application mobile et web sur mesure en Martinique : réservation, espace client, outil de terrain, notifications. Maquette à tester avant de décider, code remis, paiement en 3 fois.',
    h1: 'Création d’application mobile et web',
    accroche: 'Réserver, suivre une commande, gérer une équipe sur le terrain : une application pensée pour vos clients et votre métier.',
    intro: [
      'Une application utile fait une chose simple très bien : prendre un rendez-vous, suivre une intervention, consulter un espace client, remplir un rapport sur le terrain.',
      'Pour décider sans risque, nous commençons par une maquette cliquable à tester sur votre téléphone, déduite si vous commandez l’application. Le code et les accès vous sont remis. Nous pouvons aussi automatiser vos tâches répétitives et relier vos outils entre eux.'
    ],
    exemple: { titre: 'Exemple : un club de plongée aux Trois-Îlets', avant: ['Réservations par téléphone et cahier', 'Oublis et doubles réservations', 'Aucun rappel aux clients'], apres: ['Réservation en ligne des sorties', 'Rappel automatique la veille', 'Planning partagé pour les moniteurs'] },
    pourquoi: ['Maquette à tester avant de décider', 'Code et accès remis', 'Application installable, sans passer par les Stores si besoin', 'Paiement en 3 fois sans frais'],
    faq: [
      ['Combien coûte une application ?', 'Une première application utile commence à {appmobile}. Le prix dépend du nombre d’écrans et des fonctions ; il est fixé après la maquette.'],
      ['Faut-il publier sur l’App Store et Google Play ?', 'Pas forcément : une application web s’installe sur le téléphone sans passer par les Stores. Si vous voulez y être, nous préparons la publication.'],
      ['Puis-je faire évoluer l’application ensuite ?', 'Oui : le code vous appartient, et nous chiffrons chaque nouvelle fonction avant.']
    ] },
  { slug: 'marketing-digital-reseaux-sociaux-martinique', distance: true, cat: 'marketing', scene: 'marketing', services: ['marketing', 'reseaux', 'contenuia'],
    titre: 'Marketing digital et réseaux sociaux en Martinique | IloTech',
    desc: 'Être visible et trouver des clients en Martinique : fiche Google Maps optimisée, avis, publicité Facebook et Instagram, vidéos courtes, gestion des réseaux sociaux. Bilan et plan d’action.',
    h1: 'Marketing digital et réseaux sociaux',
    accroche: 'Apparaître quand on vous cherche, récolter des avis, publier régulièrement : on vous rend visible et on vous amène des clients.',
    intro: [
      'En Martinique, la plupart des clients trouvent un commerce ou un artisan sur Google Maps, Facebook ou Instagram. Une fiche Google complète avec de bons avis rapporte souvent plus qu’une publicité.',
      'Nous commençons par un bilan de votre visibilité, puis un plan simple : fiche Google optimisée, demandes d’avis, publications et vidéos courtes, publicités ciblées sur votre zone. Ou nous gérons vos réseaux chaque mois, avec un bilan clair.'
    ],
    exemple: { titre: 'Exemple : un restaurant de Sainte-Anne', avant: ['Fiche Google incomplète, 9 avis', 'Publications irrégulières', 'Clients surtout de passage'], apres: ['126 avis, note 4,8', 'Une vidéo courte par semaine', '+38 % de visites sur la fiche'] },
    pourquoi: ['Bilan de visibilité pour commencer', 'Actions qui rapportent en priorité', 'Vidéos et visuels adaptés à la Martinique', 'Bilan mensuel clair'],
    faq: [
      ['Par quoi commencer pour avoir plus de clients ?', 'Par votre fiche Google Maps : informations complètes, photos et avis. C’est souvent le meilleur rapport effort / résultat.'],
      ['Gérez-vous les réseaux sociaux au mois ?', 'Oui : nous préparons et publions vos contenus et vous envoyons un bilan chaque mois.']
    ] },
  { slug: 'maintenance-informatique-entreprise-martinique', cat: 'pro', scene: 'pro', services: ['maintenance', 'reseaupro', 'cloudpro'],
    titre: 'Maintenance informatique pour entreprises en Martinique | IloTech',
    desc: 'Maintenance informatique pour TPE, commerces, cabinets et associations en Martinique : assistance, mises à jour, antivirus, sauvegardes, réseau et Wi-Fi pro, emails à votre nom, Microsoft 365.',
    h1: 'Maintenance informatique pour les entreprises',
    accroche: 'Une informatique qui marche, des sauvegardes vérifiées et un interlocuteur qui connaît votre parc : vous vous concentrez sur votre métier.',
    intro: [
      'Dans une petite entreprise, une panne d’ordinateur ou de réseau bloque tout : plus de caisse, plus de factures, plus d’emails. La maintenance évite ces arrêts et vous donne quelqu’un à appeler.',
      'Nous suivons vos postes (mises à jour, antivirus, sauvegardes), installons le réseau et le Wi-Fi professionnel, mettons en place des emails à votre nom avec Microsoft 365 ou Google Workspace, et intervenons vite en cas de souci.'
    ],
    exemple: { titre: 'Exemple : un cabinet de 8 postes à Ducos', avant: ['Mises à jour jamais faites', 'Aucune sauvegarde testée', 'Emails en @gmail.com'], apres: ['8 postes à jour, antivirus suivi', 'Sauvegarde chaque nuit, vérifiée', 'Emails contact@cabinet.mq'] },
    pourquoi: ['Un interlocuteur qui connaît votre parc', 'Sauvegardes vérifiées', 'Réseau et Wi-Fi professionnels', 'Rapport mensuel'],
    faq: [
      ['Quelle est la différence avec un dépannage ?', 'Le dépannage répare une panne. La maintenance évite les pannes et vous garantit un suivi régulier.'],
      ['Intervenez-vous pour les associations ?', 'Oui, ainsi que pour les cabinets, commerces, artisans et collectivités.'],
      ['Pouvez-vous avoir des emails à notre nom ?', 'Oui : contact@votre-entreprise, sur ordinateur et téléphone, avec agendas et fichiers partagés.']
    ] },
  { slug: 'cybersecurite-entreprise-martinique', distance: true, cat: 'cyber', scene: 'cyber', services: ['cyberexpress', 'cyber'],
    titre: 'Cybersécurité entreprise en Martinique dès 79 € | IloTech',
    desc: 'Cybersécurité en Martinique : contrôle sécurité express dès 79 €, audit de site et de messagerie, mots de passe, sauvegardes, sensibilisation de l’équipe. Rapport clair et priorités.',
    h1: 'Cybersécurité pour les entreprises',
    accroche: 'Savoir ce qui va bien et ce qui est à corriger, en langage clair : site, emails, accès, sauvegardes.',
    intro: [
      'Les petites entreprises sont aujourd’hui les premières cibles : faux virements, emails usurpés, sites piratés, rançongiciels. Le plus souvent, quelques réglages simples suffisent à bloquer la majorité des attaques.',
      'Commencez par le contrôle express : nous vérifions votre site et vos emails à distance, sans rien toucher, et vous remettons un rapport court avec les priorités. L’audit va plus loin, avec votre accord écrit : comptes, formulaires, sauvegardes, accès, et une contre-vérification après correction.'
    ],
    exemple: { titre: 'Exemple : une agence de voyage de Fort-de-France', avant: ['Emails de l’agence imités par des escrocs', 'Mots de passe partagés', 'Site jamais mis à jour'], apres: ['Emails protégés (SPF, DMARC)', 'Double sécurité sur les comptes', 'Rapport : 4 points sur 5 vérifiés'] },
    pourquoi: ['Contrôle express pour commencer petit', 'Toujours avec votre accord écrit', 'Rapport compréhensible, priorités claires', 'Contre-vérification après correction'],
    faq: [
      ['Par où commencer ?', 'Par le contrôle sécurité express ({cyberexpress}) : il montre en quelques jours les points faibles les plus urgents, et il est déduit si vous commandez l’audit.'],
      ['Un audit garantit-il qu’on ne sera jamais piraté ?', 'Non, aucun audit ne le garantit. Il décrit ce qui a été vérifié à une date donnée et réduit fortement les risques.'],
      ['Que faire si nous sommes déjà piratés ?', 'Contactez-nous tout de suite : nous isolons le problème, remettons en ligne et expliquons ce qui s’est passé.']
    ] },
  { slug: 'caisse-enregistreuse-martinique', cat: 'caisse', scene: 'caisse', services: ['pos', 'ups'],
    titre: 'Caisse enregistreuse en Martinique | IloTech',
    desc: 'Installation de caisse enregistreuse en Martinique pour commerces, snacks et restaurants : écran tactile, tiroir-caisse, imprimante ticket, terminal CB, gestion des stocks. Formule à prix fixe.',
    h1: 'Caisse enregistreuse pour commerces et restaurants',
    accroche: 'Encaisser vite, imprimer les tickets, suivre le stock et les ventes : une caisse simple, installée et réglée pour votre commerce.',
    intro: [
      'Une caisse bien réglée fait gagner du temps à chaque client et évite les erreurs de fin de journée. Nous installons l’écran tactile, le tiroir, l’imprimante de tickets, le lecteur de codes-barres et la liaison avec le terminal de carte bancaire.',
      'Nous paramétrons vos produits et vos prix, formons votre équipe et conseillons un onduleur pour continuer d’encaisser pendant les coupures de courant.'
    ],
    exemple: { titre: 'Exemple : un restaurant créole au Marin', avant: ['Tickets écrits à la main', 'Erreurs de caisse le soir', 'Aucun suivi des plats vendus'], apres: ['Caisse tactile, tickets imprimés', 'Paiement par carte relié', 'Ventes et stock suivis chaque jour'] },
    pourquoi: ['Matériel installé et réglé', 'Produits et prix paramétrés', 'Équipe formée', 'Formule « Équiper mon commerce » à prix fixe'],
    faq: [
      ['La caisse fonctionne-t-elle pendant une coupure ?', 'Avec un onduleur, oui, le temps des coupures courtes. Nous le conseillons à tous les commerces.'],
      ['Pouvez-vous relier le terminal de carte bancaire ?', 'Oui, selon le modèle de votre terminal et de votre logiciel de caisse.']
    ] },
  { slug: 'drone-photo-video-martinique', cat: 'drone', scene: 'drone', services: ['drone'],
    titre: 'Photo et vidéo par drone en Martinique dès 149 € | IloTech',
    desc: 'Photos et vidéos aériennes par drone en Martinique : immobilier, location saisonnière, commerce, inspection de toiture, suivi de chantier. Forfait 30 min sur place, photos sous 48 h.',
    h1: 'Photo et vidéo par drone',
    accroche: 'Montrer une villa, un terrain, un commerce ou une toiture vus du ciel : des images qui font la différence, livrées sous 48 h.',
    intro: [
      'Une photo aérienne montre en un coup d’œil ce qu’aucune photo au sol ne montre : la vue mer, le terrain, l’accès, la piscine, l’environnement. Idéal pour une vente, une location saisonnière ou un commerce.',
      'Le drone sert aussi à inspecter une toiture sans y monter (tôles, gouttières, après un coup de vent) et à suivre un chantier avec les mêmes vues à chaque passage. Forfait : 30 minutes sur place et une dizaine de photos retouchées, sous réserve de météo et de zone de vol autorisée.'
    ],
    exemple: { titre: 'Exemple : un gîte aux Anses-d’Arlet', avant: ['Annonce avec photos au téléphone', 'La vue mer ne se voyait pas', 'Peu de réservations hors saison'], apres: ['10 photos aériennes retouchées', 'Clip vidéo de 40 s pour les réseaux', 'Annonce plus attractive'] },
    pourquoi: ['Forfait clair : 30 min et 10 photos', 'Photos livrées sous 48 h', 'Inspection de toiture sans échafaudage', 'Zones de vol vérifiées avant'],
    faq: [
      ['Peut-on voler partout en Martinique ?', 'Non : les abords de l’aéroport, certains sites protégés et les zones habitées ont des règles. Nous vérifions la zone avant de confirmer.'],
      ['Combien coûte une séance drone ?', 'Le forfait photo commence à {drone}. Vidéo, inspection de toiture et suivi de chantier sont en option.']
    ] },
  { slug: 'pc-gamer-console-martinique', cat: 'gaming', scene: 'gaming', services: ['gamer', 'console', 'emulation'],
    titre: 'PC gamer et entretien console en Martinique | IloTech',
    desc: 'PC gamer monté sur mesure en Martinique, nettoyage et entretien de console (PS5, Xbox, Switch) contre la chaleur et la poussière, émulation rétro. Conseil selon votre budget.',
    h1: 'PC gamer et consoles',
    accroche: 'Un PC gamer monté pour vos jeux et votre budget, une console qui ne chauffe plus, vos vieux jeux qui revivent.',
    intro: [
      'Avec la chaleur et l’humidité, les consoles et les PC de jeu s’encrassent vite : ventilateur bruyant, surchauffe, ralentissements. Un nettoyage et une pâte thermique neuve changent tout.',
      'Nous montons aussi des PC gamer sur mesure, en choisissant les bons composants pour vos jeux et votre budget, Windows installé et optimisé. Et pour les nostalgiques, nous préparons des machines d’émulation rétro.'
    ],
    exemple: { titre: 'Exemple : un joueur de Saint-Esprit', avant: ['PS5 bruyante qui chauffe', 'PC qui rame sur les jeux récents', 'Budget serré'], apres: ['Console nettoyée et silencieuse', 'PC monté : 144 images par seconde', 'Composants choisis au meilleur prix'] },
    pourquoi: ['Composants choisis selon votre budget', 'Montage soigné et testé', 'Nettoyage adapté au climat', 'Conseils sans vendre l’inutile'],
    faq: [
      ['Pourquoi ma console chauffe-t-elle ?', 'La poussière et l’humidité bouchent les ventilations. Un nettoyage complet règle le problème dans la plupart des cas.'],
      ['Pouvez-vous monter un PC avec mes pièces ?', 'Oui, avec vos composants ou ceux que nous vous conseillons.']
    ] },
  { slug: 'installation-tv-box-martinique', cat: 'multimedia', scene: 'multimedia', services: ['multimedia'],
    titre: 'Installation TV, box et barre de son en Martinique | IloTech',
    desc: 'Installation et réglage de TV connectée, box, chaînes, Netflix, barre de son, fixation murale et affichage du téléphone sur la TV en Martinique. Formule à prix fixe.',
    h1: 'Installation TV, box et son',
    accroche: 'TV fixée au mur, chaînes et applications réglées, son qui claque, téléphone affiché sur la TV : on installe tout et on vous montre.',
    intro: [
      'Une nouvelle TV, une box, une barre de son : chacun a sa télécommande, ses câbles et ses réglages. Nous installons et relions le tout pour que ce soit simple à utiliser au quotidien.',
      'Fixation murale, chaînes, applications (Netflix, YouTube, replay), connexion internet, son et affichage du téléphone sur la TV : vous repartez avec une installation propre et les explications.'
    ],
    exemple: { titre: 'Exemple : un salon à La Trinité', avant: ['3 télécommandes', 'Son trop faible', 'Applications jamais réglées'], apres: ['Une télécommande pour tout', 'Barre de son reliée', 'Netflix et replay prêts'] },
    pourquoi: ['Installation propre, câbles rangés', 'Tout relié et expliqué', 'Formule à prix fixe', 'Idéal pour offrir à un parent'],
    faq: [
      ['Pouvez-vous fixer la TV au mur ?', 'Oui, avec un support adapté à la taille et au mur (béton, cloison).'],
      ['Peut-on afficher son téléphone sur la TV ?', 'Oui, sans fil dans la plupart des cas : nous le réglons et vous montrons comment faire.']
    ] },
  { slug: 'assistant-ia-chatbot-entreprise-martinique', cat: 'ia', scene: 'ia', services: ['iapro', 'devsurmesure'], distance: true,
    titre: 'Assistant IA et chatbot pour entreprises — Martinique | IloTech',
    desc: 'Un assistant d’intelligence artificielle qui répond à vos clients sur votre site ou WhatsApp, prépare vos devis et trie vos emails. Pour les entreprises de Martinique et des Antilles.',
    h1: 'Assistant IA et chatbot pour votre entreprise',
    accroche: 'Répondre aux clients le soir et le week-end, préparer les devis, trier les emails : un assistant IA travaille pour vous, avec vos informations et vos règles.',
    intro: [
      'Les mêmes questions reviennent tous les jours : horaires, prix, disponibilités, délais. Un assistant IA bien préparé y répond tout de suite, sur votre site ou sur WhatsApp, et vous transmet les vraies demandes.',
      'Nous le construisons à partir de vos informations (services, tarifs, conditions), avec des règles claires : ce qu’il peut dire, ce qu’il doit vous laisser, et ce qu’il ne doit jamais faire. Nous automatisons aussi les tâches répétitives : brouillons de devis, réponses types, tri des emails, résumés de documents.'
    ],
    exemple: { titre: 'Exemple : une location de voitures au Lamentin', avant: ['Messages WhatsApp sans réponse le soir', 'Mêmes questions 30 fois par jour', 'Devis préparés à la main'], apres: ['Réponses immédiates, 7 jours sur 7', 'Demandes complètes transmises à l’équipe', 'Brouillons de devis en un clic'] },
    pourquoi: ['Construit avec vos informations, pas un robot générique', 'Règles claires et données protégées', 'Vous gardez la main sur chaque réponse importante', 'Formation de l’équipe incluse'],
    faq: [
      ['Un chatbot peut-il dire des bêtises à mes clients ?', 'Il peut se tromper s’il est mal préparé. Nous le limitons à vos informations, lui fixons des règles et il vous passe la main dès qu’une question sort de son domaine.'],
      ['Mes données sont-elles protégées ?', 'Nous choisissons des outils et des réglages qui n’utilisent pas vos données pour entraîner l’IA, et nous rédigeons avec vous une charte d’utilisation.'],
      ['Combien coûte un assistant IA ?', 'L’accompagnement commence à {iapro} ; l’assistant pour vos clients est une option détaillée ci-dessous. Les abonnements aux outils d’IA éventuels sont à part.']
    ] },
  { slug: 'starlink-gite-entreprise-bateau-martinique', cat: 'starlink', scene: 'starlink', services: ['starlink', 'network'], nouveau: true,
    titre: 'Starlink pour gîte, entreprise et bateau en Martinique | IloTech',
    desc: 'Starlink pour gîtes et locations saisonnières, entreprises, chantiers et bateaux en Martinique : installation, Wi-Fi pour les clients, secours internet et Starlink Mini.',
    h1: 'Starlink pour gîtes, entreprises et bateaux',
    accroche: 'Des voyageurs qui veulent du Wi-Fi, une entreprise qui ne peut pas être coupée, un chantier ou un bateau : Starlink apporte internet là où il manque.',
    intro: [
      'Pour un gîte ou une villa en location, un Wi-Fi lent coûte des avis et des réservations. Starlink, bien installé et relié à des bornes Wi-Fi, donne une connexion fiable dans tous les logements, avec un réseau séparé pour les voyageurs.',
      'Pour une entreprise, Starlink sert de connexion principale dans les zones mal desservies, ou de secours automatique quand la fibre tombe : la caisse, le téléphone et les emails continuent de fonctionner. Sur un chantier ou un bateau, le Starlink Mini se déplace avec vous.'
    ],
    exemple: { titre: 'Exemple : trois bungalows au Prêcheur', avant: ['ADSL lent, voyageurs mécontents', 'Avis « Wi-Fi inutilisable »', 'Propriétaire sans connexion pour gérer'], apres: ['Starlink sur le toit, bornes dans chaque bungalow', 'Réseau Wi-Fi séparé pour les voyageurs', '« Wi-Fi excellent » dans les avis'] },
    pourquoi: ['Wi-Fi voyageurs séparé de votre réseau', 'Secours automatique avec la box', 'Starlink Mini pour bateau et chantier', 'Fixation adaptée au vent et aux cyclones'],
    faq: [
      ['Peut-on partager Starlink entre plusieurs logements ?', 'Oui, avec des bornes Wi-Fi reliées entre elles. Nous créons un réseau séparé pour les voyageurs.'],
      ['Starlink fonctionne-t-il en mer autour de la Martinique ?', 'Il existe des offres prévues pour la mer et pour les déplacements. Vérifiez les conditions sur starlink.com selon votre usage ; nous réglons l’installation à bord.'],
      ['Peut-on utiliser Starlink en secours de la fibre ?', 'Oui : un routeur bascule automatiquement sur Starlink quand la fibre tombe, puis revient sur la fibre.']
    ] },
  { slug: 'agence-reseaux-sociaux-contenu-ia-martinique', cat: 'marketing', scene: 'marketing', services: ['reseaux', 'contenuia', 'marketing'], distance: true, nouveau: true,
    titre: 'Agence réseaux sociaux et contenus IA en Martinique | IloTech',
    desc: 'Agence réseaux sociaux en Martinique : vidéos courtes créées avec l’IA, publication automatique sur Instagram, Facebook, TikTok, LinkedIn et YouTube, plusieurs comptes, bilan mensuel.',
    h1: 'Agence réseaux sociaux et contenus créés avec l’IA',
    accroche: 'Être présent tous les jours sur Instagram, TikTok, Facebook, LinkedIn et YouTube, sans y passer vos soirées : on crée, on programme, on publie, sur tous vos comptes.',
    intro: [
      'Les réseaux sociaux demandent de la régularité : une publication de temps en temps ne suffit pas. Entre le travail, les clients et la famille, c’est souvent ce qui passe à la trappe.',
      'Nous produisons vos contenus (vidéos courtes avec voix et sous-titres, carrousels, visuels) avec l’aide de l’intelligence artificielle, toujours relus par un humain, puis nous les programmons à l’avance sur tous vos réseaux et tous vos comptes. Vous recevez chaque mois un bilan clair : vues, abonnés, messages reçus.'
    ],
    exemple: { titre: 'Exemple : le système que nous utilisons pour IloTech', avant: ['Publier prenait des heures chaque semaine', 'Des semaines sans rien poster', 'Pas de vidéos'], apres: ['Plusieurs publications par jour, programmées à l’avance', 'Vidéos courtes avec voix et sous-titres', 'Instagram, TikTok, YouTube et Facebook alimentés en même temps'] },
    pourquoi: ['Tous vos réseaux et comptes au même endroit', 'Contenus créés avec l’IA et vérifiés par un humain', 'Publication automatique, même quand vous êtes occupé', 'Bilan mensuel compréhensible', 'Sans engagement'],
    faq: [
      ['Sur quels réseaux publiez-vous ?', 'Instagram, Facebook, TikTok, LinkedIn, YouTube Shorts et votre fiche Google, selon ce qui convient à votre activité.'],
      ['Gérez-vous plusieurs comptes ou plusieurs marques ?', 'Oui : chaque compte ou marque supplémentaire est une option, avec son propre calendrier de publication.'],
      ['Les contenus faits avec l’IA sont-ils de bonne qualité ?', 'L’IA nous aide à produire plus et plus vite, mais chaque contenu est relu, corrigé et adapté à votre ton avant d’être publié. Les faits sont vérifiés.'],
      ['Combien ça coûte ?', 'L’agence réseaux sociaux commence à {reseaux} et les contenus vidéo créés avec l’IA à {contenuia}, sans engagement. Le budget de publicité éventuel est à part.']
    ] },
  { slug: 'automatisation-entreprise-ia-martinique', cat: 'ia', scene: 'prog', services: ['iapro', 'devsurmesure'], distance: true,
    titre: 'Automatisation et IA pour entreprises en Martinique | IloTech',
    desc: 'Automatiser les tâches répétitives de votre entreprise avec l’IA : devis, factures, emails, formulaires, agenda, WhatsApp et tableaux reliés entre eux. Martinique et Antilles.',
    h1: 'Automatiser votre entreprise avec l’IA',
    accroche: 'Devis recopiés, factures relancées à la main, emails triés un par un : on relie vos outils entre eux et l’IA fait le travail répétitif.',
    intro: [
      'Dans une petite entreprise, une grande partie de la semaine part dans des tâches qui se répètent : recopier une demande dans un tableau, préparer un devis, relancer une facture, envoyer un rappel de rendez-vous, classer des documents.',
      'Nous relions vos outils (formulaires, tableaux, agenda, emails, WhatsApp, logiciel de facturation) et ajoutons l’IA là où elle est utile : lire une demande, rédiger un brouillon, résumer un document. Vous validez, le reste se fait tout seul.'
    ],
    exemple: { titre: 'Exemple : un artisan du bâtiment au François', avant: ['Demandes notées sur papier', 'Devis tapés le soir', 'Factures relancées à la main'], apres: ['Demandes rangées toutes seules dans un tableau', 'Brouillon de devis prêt en un clic', 'Relances de factures automatiques'] },
    pourquoi: ['On part de vos tâches réelles', 'Vos outils actuels gardés et reliés', 'Vous gardez la validation finale', 'Formation de l’équipe incluse'],
    faq: [
      ['Faut-il changer de logiciel ?', 'Rarement : nous relions d’abord ce que vous utilisez déjà (tableur, agenda, emails, logiciel de facturation).'],
      ['Que se passe-t-il si une automatisation tombe en panne ?', 'Vous êtes prévenu, et nous intervenons. Chaque automatisation est documentée et peut être arrêtée à tout moment.'],
      ['Combien coûte une automatisation ?', 'L’accompagnement IA commence à {iapro} ; chaque automatisation est chiffrée avant, selon sa complexité.']
    ] },
  { slug: 'photo-video-immobilier-martinique', cat: 'immo', scene: 'immo', services: ['immobilier', 'drone', 'domotique'], nouveau: true,
    titre: 'Photo, vidéo et drone pour l’immobilier en Martinique | IloTech',
    desc: 'Photos immobilières, vidéo de visite, vue drone et page web du bien en Martinique, pour agences, propriétaires et locations saisonnières. Serrure connectée, Wi-Fi et livret d’accueil pour les gîtes.',
    h1: 'Photo, vidéo et drone pour l’immobilier',
    accroche: 'Vendre ou louer plus vite : des photos qui donnent envie, une vue du ciel, une vidéo de visite et une annonce prête à publier.',
    intro: [
      'Sur une annonce, ce sont les premières photos qui décident d’une visite. Des pièces lumineuses et bien cadrées, la vue mer depuis le ciel, l’accès et le terrain : l’acheteur ou le voyageur comprend le bien en quelques secondes.',
      'Nous réalisons les photos intérieures, les vues aériennes par drone et une courte vidéo de visite, puis une page web dédiée au bien à partager sur les réseaux et par WhatsApp. Pour les locations saisonnières, nous équipons aussi le logement : serrure connectée, Wi-Fi ou Starlink pour les voyageurs, livret d’accueil numérique.'
    ],
    exemple: { titre: 'Exemple : une villa en location au Diamant', avant: ['Photos prises au téléphone, sombres', 'La vue mer ne se voyait pas', 'Remise des clés compliquée'], apres: ['15 photos lumineuses + vue drone', 'Vidéo de visite de 60 s', 'Serrure connectée et livret d’accueil'] },
    pourquoi: ['Photos, drone et vidéo par la même équipe', 'Livré sous 48 h, prêt pour les annonces', 'Page web du bien à partager', 'Équipement des locations saisonnières'],
    faq: [
      ['Pour qui est le pack immobilier ?', 'Agences immobilières, propriétaires qui vendent seuls, et loueurs de gîtes, villas et appartements saisonniers.'],
      ['Peut-on faire voler le drone partout ?', 'Non : certaines zones sont interdites ou réglementées (aéroport, sites protégés). Nous vérifions avant de confirmer la séance.'],
      ['Combien coûte le pack immobilier ?', 'Le pack commence à {immobilier} pour les photos intérieures et la vue aérienne ; vidéo, page web du bien et équipement des locations sont en option.']
    ] },
  { slug: 'creation-site-internet-guadeloupe-guyane', cat: 'web', scene: 'web', services: ['siteweb', 'maintweb', 'reseaux'], distance: true, pasDeLienCat: true,
    titre: 'Création de site internet en Guadeloupe et en Guyane, à distance | IloTech',
    desc: 'Site internet pour les entreprises de Guadeloupe, de Guyane et de Saint-Martin, réalisé à distance par une équipe antillaise : site vitrine, boutique, fiche Google, maintenance. Visio, prix fixé avant de commencer.',
    h1: 'Votre site internet, fait aux Antilles, pour la Guadeloupe et la Guyane',
    accroche: 'Une équipe qui connaît les réalités des Antilles, à une visio de vous : même fuseau horaire, même façon de travailler, prix fixé avant de commencer.',
    intro: [
      'IloTech est une entreprise informatique martiniquaise. Pour les sites internet, tout se fait à distance : un premier échange en visio, une maquette à valider, puis la mise en ligne. Nos clients de Guadeloupe, de Guyane et de Saint-Martin sont accompagnés exactement comme ceux de Martinique.',
      'Site d’une page, site vitrine ou boutique en ligne : adapté au téléphone, avec bouton WhatsApp, fiche Google et suivi des visites. Le site vous appartient, les accès vous sont remis, et la maintenance peut continuer chaque mois si vous le souhaitez.'
    ],
    exemple: { titre: 'Exemple : un restaurant à Sainte-Anne (Guadeloupe)', avant: ['Pas de site, seulement une page Facebook', 'Menu envoyé en photo par WhatsApp', 'Invisible sur Google'], apres: ['Site d’une page avec menu et réservation', 'Fiche Google complète', 'Bouton WhatsApp sur chaque page'] },
    pourquoi: ['Même fuseau horaire, échanges en visio', 'Prix fixé avant de commencer', 'Le site vous appartient', 'Paiement en 3 fois sans frais dès 500 €'],
    faq: [
      ['Comment se passe le travail à distance ?', 'Un appel vidéo pour comprendre votre activité, une maquette à valider, des retouches, puis la mise en ligne. Vous envoyez photos et textes par WhatsApp ou email.'],
      ['Intervenez-vous sur place en Guadeloupe ?', 'Les sites, l’IA et le marketing se font entièrement à distance. Pour le matériel (ordinateurs, caméras, réseau), nous intervenons en Martinique.'],
      ['Combien coûte un site ?', 'Un site d’une page commence à {siteweb}. Le devis est gratuit et le prix fixé avant de commencer.']
    ] },
  { slug: 'facturation-electronique-guadeloupe-guyane', cat: 'gestion', scene: 'caisse', services: ['efacture', 'erp', 'data'], distance: true, pasDeLienCat: true,
    titre: 'Facturation électronique en Guadeloupe et en Guyane : mise en place à distance | IloTech',
    desc: 'Facture électronique obligatoire : choix de la plateforme agréée, réglages, reprise des clients et formation, à distance, pour les entreprises de Guadeloupe et de Guyane assujetties à la TVA.',
    h1: 'Facture électronique : la mise en place, à distance',
    accroche: 'Réception obligatoire depuis le 1er septembre 2026, émission pour les PME et micro-entreprises au 1er septembre 2027. Tout se règle en visio, sans déplacement.',
    intro: [
      'La réforme de la facturation électronique concerne les entreprises assujetties à la TVA. La Guadeloupe applique la TVA comme la Martinique : les entreprises qui y sont assujetties suivent le même calendrier que dans l’Hexagone. En Guyane, la TVA n’est pas appliquée pour le moment : votre expert-comptable vous dira si et comment la réforme vous concerne.',
      'Nous faisons le point avec vous en visio, choisissons une plateforme agréée adaptée à votre taille, réglons les comptes, reprenons vos clients et articles, et vous formons. Si vos devis sont encore sur Word ou Excel, nous pouvons aussi mettre en place un logiciel de gestion complet.'
    ],
    exemple: { titre: 'Exemple : un artisan à Baie-Mahault', avant: ['Factures faites sur Excel', 'Échéances de la réforme mal connues', 'Pas le temps de comparer les plateformes'], apres: ['Plateforme agréée choisie et réglée', 'Clients et articles repris', 'Prêt pour 2027, en avance'] },
    pourquoi: ['Tout se fait en visio', 'Calendrier expliqué simplement', 'Plateforme adaptée à votre taille', 'Travail avec votre expert-comptable'],
    faq: [
      ['Suis-je concerné en Guadeloupe ?', 'Oui, si votre entreprise est assujettie à la TVA. Votre expert-comptable peut confirmer votre cas précis.'],
      ['Et en Guyane ?', 'La TVA n’y est pas appliquée pour le moment. Demandez à votre expert-comptable ce que la réforme implique pour votre entreprise ; un logiciel de facturation reste utile dans tous les cas.'],
      ['Combien ça coûte ?', 'La mise en place commence à {efacture}. De nombreuses plateformes ont une offre gratuite ou à quelques euros par mois pour les petites entreprises.']
    ] }
];

/* ---------- Guides (articles de conseil : attirent les recherches « comment… », « que faire si… ») ---------- */
const GUIDES = [
  { slug: 'guide-ia-entreprise-martinique', scene: 'ia', couleur: '#a855f7', service: 'intelligence-artificielle-ia-martinique', cat: 'ia',
    titre: 'L’IA pour les petites entreprises : par où commencer | IloTech',
    desc: 'Intelligence artificielle pour les TPE, commerces et artisans de Martinique : à quoi elle sert vraiment, par où commencer, quels outils, et comment protéger vos données.',
    h1: 'L’IA pour les petites entreprises : par où commencer',
    chapo: 'ChatGPT, Copilot, Gemini… L’intelligence artificielle peut faire gagner des heures à une petite entreprise, à condition de bien choisir les tâches et de protéger ses données.',
    sections: [
      ['À quoi l’IA sert vraiment dans une petite entreprise', ['Rédiger un email ou une réponse à un avis, résumer un long document, préparer un devis à partir de notes, traduire un message pour un client étranger, créer un visuel ou une publication pour les réseaux sociaux, transformer un tableau en résumé clair.', 'L’IA ne remplace pas votre savoir-faire : elle prépare des brouillons que vous relisez et validez.']],
      ['Par où commencer', ['Listez les tâches répétitives de la semaine : celles qui prennent du temps et se ressemblent toujours. Commencez par une seule, mesurez le temps gagné, puis passez à la suivante. Une formation courte avec vos propres exemples évite des semaines de tâtonnements.']],
      ['Quels outils choisir', ['Les assistants généralistes (ChatGPT, Copilot, Gemini) couvrent la plupart des besoins. Si vous utilisez déjà Microsoft 365 ou Google Workspace, l’IA intégrée peut être la plus simple à adopter. Les versions gratuites suffisent pour tester ; les versions professionnelles apportent plus de confidentialité.']],
      ['Protéger vos données et celles de vos clients', ['Ne copiez jamais dans une IA des informations sensibles (coordonnées bancaires, données de santé, mots de passe) sans un outil et des réglages adaptés. Rédigez une petite charte pour l’équipe : ce qu’on peut faire, ce qu’on ne fait pas, et qui valide.']],
      ['Vérifier ce que l’IA répond', ['L’IA peut se tromper avec beaucoup d’assurance : chiffres, dates, références juridiques. Relisez toujours avant d’envoyer, surtout ce qui engage l’entreprise.']]
    ],
    faq: [
      ['L’IA est-elle utile pour un artisan ou un petit commerce ?', 'Oui : réponses aux clients, devis, publications et emails sont les gains les plus rapides, souvent plusieurs heures par semaine.'],
      ['Faut-il des compétences techniques ?', 'Non. Il faut surtout savoir bien formuler sa demande, ce qui s’apprend en une séance.'],
      ['Combien coûte l’IA ?', 'Beaucoup d’outils ont une version gratuite. Les versions professionnelles coûtent quelques dizaines d’euros par mois et par personne selon l’outil.']
    ] },
  { slug: 'guide-starlink-martinique', scene: 'starlink', couleur: '#94a3b8', service: 'installation-starlink-martinique', cat: 'starlink',
    titre: 'Starlink en Martinique : le guide avant d’installer | IloTech',
    desc: 'Starlink en Martinique : comment ça marche, pour qui, comment choisir l’emplacement, résister aux cyclones, garder internet pendant les coupures et avoir du Wi-Fi partout.',
    h1: 'Starlink en Martinique : le guide complet avant d’installer',
    chapo: 'Internet lent dans les hauteurs, coupures de box, maison isolée, gîte ou bateau : Starlink est devenu une vraie solution en Martinique. Voici ce qu’il faut savoir pour qu’il marche vraiment bien.',
    sections: [
      ['Comment fonctionne Starlink ?', ['Starlink est un internet par satellite. Une antenne posée chez vous communique avec des milliers de petits satellites qui tournent assez près de la Terre, ce qui donne un internet bien plus rapide et réactif que les anciens satellites.', 'L’antenne est reliée à un routeur Wi-Fi fourni dans le kit. Il suffit d’une prise électrique : pas de ligne téléphonique, pas de fibre, pas de travaux de raccordement.']],
      ['Pour qui c’est intéressant en Martinique ?', ['Starlink a surtout du sens là où la fibre et l’ADSL sont faibles ou absents : quartiers des mornes, Nord Atlantique et Nord Caraïbe, maisons au bout d’une trace, exploitations agricoles, gîtes et locations saisonnières, chantiers, et bateaux avec le Starlink Mini.', 'Si la fibre est disponible et fonctionne bien chez vous, elle reste souvent le meilleur choix au quotidien. Starlink peut alors servir de secours quand la box tombe en panne.']],
      ['Le kit et l’abonnement', ['Le kit s’achète sur starlink.com, dans l’application ou chez un revendeur ; un installateur peut aussi le fournir. L’abonnement, lui, se prend toujours chez Starlink, à votre nom. Les prix et les offres changent régulièrement : vérifiez-les au moment de commander.', 'Choisissez l’offre selon votre usage : maison, déplacements ou bateau. Nous pouvons vous aider à commander et à activer le service, gratuitement, lors de l’installation.']],
      ['Le point le plus important : l’emplacement de l’antenne', ['L’antenne a besoin d’une grande portion de ciel dégagé. Un arbre, un morne, un pignon ou un poteau devant elle provoquent des micro-coupures, surtout pendant les appels vidéo.', 'Avant de percer quoi que ce soit, l’application Starlink permet de « scanner » le ciel avec le téléphone. Sur un toit, un pignon ou un mât, on gagne souvent beaucoup par rapport à une antenne posée au sol dans le jardin.']],
      ['Vent et saison cyclonique', ['Une antenne mal fixée bouge, se dérègle ou s’envole. Il faut une fixation solide, adaptée au support (béton, bois, tôle), et un câble attaché pour ne pas battre au vent.', 'En cas d’alerte cyclonique, le plus prudent est de démonter l’antenne et de la ranger à l’intérieur avec le routeur, puis de la remettre en place après le passage. Nous vous montrons comment faire en quelques minutes.']],
      ['Coupures de courant : garder internet', ['Sans électricité, Starlink s’arrête comme n’importe quelle box. Un onduleur bien choisi permet de passer les coupures courtes sans perdre la connexion, et protège le matériel contre les surtensions.', 'Le bon modèle dépend de ce qu’on y branche (antenne, routeur, ordinateur) et du temps d’autonomie voulu : c’est ce que nous dimensionnons avec vous.']],
      ['Du Wi-Fi dans toute la maison', ['Le routeur Starlink couvre bien une pièce ou deux, mais les maisons en béton sur plusieurs niveaux arrêtent les ondes. Des bornes Wi-Fi « mesh » se relaient pour couvrir toute la maison avec un seul réseau, jusqu’à la terrasse.']]
    ],
    faq: [
      ['Starlink est-il disponible en Martinique ?', 'Oui, Starlink est disponible en Martinique. Les offres et les prix se consultent sur starlink.com.'],
      ['Peut-on installer Starlink soi-même ?', 'Oui, le kit est prévu pour. Mais un mauvais emplacement ou une fixation fragile causent la plupart des problèmes : coupures, débit faible, antenne abîmée par le vent. Une installation soignée évite ces soucis.'],
      ['Starlink fonctionne-t-il quand il pleut ?', 'Oui. Une très forte averse peut ralentir le débit quelques instants, mais la connexion reste en général utilisable.'],
      ['Peut-on garder sa box internet avec Starlink ?', 'Oui : on peut relier les deux, pour que l’un prenne le relais si l’autre tombe.']
    ] },
  { slug: 'guide-coupures-courant-martinique', scene: 'onduleur', couleur: '#f59e0b', service: 'onduleur-coupure-courant-martinique', cat: 'install',
    titre: 'Coupures de courant : protéger son matériel en Martinique | IloTech',
    desc: 'Coupures et micro-coupures de courant en Martinique : comment protéger ordinateur, box, Starlink, TV et caisse. Onduleur, parafoudre, sauvegardes et bons réflexes.',
    h1: 'Coupures de courant : comment protéger son matériel',
    chapo: 'Une coupure brutale peut abîmer un disque, corrompre un fichier ou griller une alimentation. Quelques équipements et de bons réflexes évitent presque tous ces dégâts.',
    sections: [
      ['Pourquoi les coupures abîment le matériel', ['Quand le courant revient, il arrive souvent avec un pic de tension. Les alimentations d’ordinateur, de box et de TV le supportent mal, surtout quand cela se répète. Un ordinateur éteint brutalement en pleine écriture peut aussi perdre ou abîmer des fichiers.']],
      ['L’onduleur : la protection la plus efficace', ['Un onduleur est une batterie placée entre la prise et vos appareils. Pendant une coupure, il prend le relais quelques minutes : l’ordinateur s’éteint proprement, la box ou Starlink restent allumés, la caisse du commerce continue d’encaisser.', 'Il en existe plusieurs sortes. Pour un poste à la maison, un modèle simple suffit souvent ; pour un serveur, une caisse ou un équipement sensible, on choisit un modèle qui filtre mieux le courant. Le bon choix dépend de la puissance des appareils et de l’autonomie voulue.']],
      ['Parafoudre et multiprise protégée', ['Un parafoudre protège contre les surtensions, par exemple pendant les orages. Une multiprise « parafoudre » est un minimum pour la TV, la box et l’ordinateur. Pendant un orage violent, débrancher reste la meilleure protection.']],
      ['Les bons réflexes', ['Enregistrez souvent votre travail et activez l’enregistrement automatique. Mettez en place une sauvegarde automatique de vos photos et documents, sur un disque et en ligne. Après une coupure, attendez quelques minutes que le courant se stabilise avant de tout rallumer.']],
      ['Pour les commerces et les bureaux', ['Caisse, serveur, box et terminal de paiement doivent passer les coupures sans s’arrêter. Un onduleur adapté et une sauvegarde vérifiée chaque nuit évitent une journée perdue.']]
    ],
    faq: [
      ['Combien de temps tient un onduleur ?', 'De quelques minutes à une demi-heure selon le modèle et ce qui est branché : de quoi éteindre proprement ou passer une micro-coupure sans rien sentir.'],
      ['La batterie d’un onduleur s’use-t-elle ?', 'Oui, elle se change en général au bout de quelques années. Un onduleur qui ne tient plus que quelques secondes a besoin d’une batterie neuve.'],
      ['Un onduleur protège-t-il de la foudre ?', 'Il protège des surtensions courantes, pas d’un coup de foudre direct. En cas d’orage violent, débranchez.']
    ] },
  { slug: 'guide-arnaques-sms-martinique', scene: 'securite', couleur: '#ef4444', service: 'virus-arnaque-compte-pirate-martinique', cat: 'securite',
    titre: 'Arnaques par SMS et faux appels : les reconnaître | IloTech',
    desc: 'Faux colis, faux conseiller bancaire, faux Ameli, faux support Microsoft : comment reconnaître les arnaques par SMS, email et téléphone, et que faire si vous vous êtes fait avoir.',
    h1: 'Arnaques par SMS, email et téléphone : les reconnaître et réagir',
    chapo: 'Les arnaques se multiplient en Martinique comme partout : faux colis, faux conseiller bancaire, faux remboursement. Voici comment les repérer, et quoi faire tout de suite si vous avez cliqué.',
    sections: [
      ['Les arnaques les plus fréquentes', ['Le faux colis : un SMS annonce un colis bloqué et demande de payer quelques euros de frais. Le faux conseiller bancaire : il appelle, connaît parfois votre nom, et vous demande de valider une opération « pour la bloquer ». Le faux remboursement (Ameli, impôts, CAF) : un lien pour « recevoir » de l’argent. Le faux support informatique : une fenêtre bloque l’écran et affiche un numéro à appeler.']],
      ['Les signes qui doivent alerter', ['L’urgence (« votre compte sera bloqué aujourd’hui »), un lien raccourci ou une adresse bizarre, des fautes, une demande de code reçu par SMS, ou de valider une opération dans l’application bancaire. Votre banque ne vous demandera jamais un code de validation au téléphone.']],
      ['Les bons réflexes', ['Ne cliquez pas sur le lien : allez vous-même sur le site ou l’application officielle. Raccrochez et rappelez votre banque avec le numéro au dos de votre carte. Transférez les SMS frauduleux au 33700, le service officiel de signalement.']],
      ['Si vous avez donné vos informations', ['Carte bancaire : faites opposition tout de suite et prévenez votre banque. Signalez les paiements frauduleux sur la plateforme officielle Perceval (service-public.fr) et déposez plainte. Mots de passe : changez-les, en commençant par l’email, et activez la double sécurité. Pour être guidé, le site officiel cybermalveillance.gouv.fr propose une assistance gratuite.']],
      ['Protéger son téléphone et son ordinateur', ['Mettez à jour vos appareils, installez un antivirus fiable sur l’ordinateur, activez la double sécurité sur l’email et les réseaux sociaux. Si un proche âgé est concerné, quelques minutes d’explication valent toutes les protections.']]
    ],
    faq: [
      ['J’ai cliqué sur un lien mais je n’ai rien rempli, est-ce grave ?', 'Souvent non. Fermez la page, ne saisissez rien, et faites une analyse antivirus. Si vous avez téléchargé un fichier ou installé une application, faites vérifier l’appareil.'],
      ['Un « technicien Microsoft » a pris la main sur mon ordinateur, que faire ?', 'Débranchez internet, n’allumez pas votre banque en ligne, et faites vérifier l’ordinateur : il a pu installer un logiciel espion. Changez ensuite vos mots de passe depuis un autre appareil.'],
      ['Comment récupérer un compte Facebook piraté ?', 'Utilisez la procédure officielle de récupération de Facebook, jamais un « service » trouvé sur internet qui demande de l’argent. Nous pouvons vous accompagner.']
    ] }
];

module.exports = { PAGES, GUIDES };
