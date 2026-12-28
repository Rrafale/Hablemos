// Programme des leçons : thèmes, mots illustrés (es|fr|emoji) et phrases (es|fr).
// Tout fonctionne hors ligne.

const W = s => s.trim().split('\n').map(l => { const [es, fr, emoji = ''] = l.split('|').map(x => x.trim()); return { es, fr, emoji }; });
const P = s => s.trim().split('\n').map(l => { const [es, fr] = l.split('|').map(x => x.trim()); return { es, fr }; });

export const UNITS = [
  {
    id: 'saludos', emoji: '👋', title: 'Bonjour !', kids: true,
    words: W(`
      hola|bonjour, salut|👋
      adiós|au revoir|🚶
      buenos días|bonjour (le matin)|🌅
      buenas noches|bonne nuit, bonsoir|🌙
      gracias|merci|🙏
      por favor|s'il te plaît|🥺
      sí|oui|👍
      no|non|👎
      perdón|pardon|😅
      ¿qué tal?|ça va ?|🙂
      muy bien|très bien|😄
      me llamo…|je m'appelle…|📛`),
    phrases: P(`
      ¡Hola! ¿Qué tal?|Salut ! Ça va ?
      Me llamo Ana.|Je m'appelle Ana.
      Muy bien, gracias.|Très bien, merci.
      Buenos días, señora.|Bonjour, madame.
      ¿Cómo te llamas?|Comment tu t'appelles ?
      Hasta mañana.|À demain.
      Encantada de conocerte.|Enchantée de te connaître.`),
  },
  {
    id: 'colores', emoji: '🎨', title: 'Les couleurs', kids: true,
    words: W(`
      rojo|rouge|🔴
      azul|bleu|🔵
      verde|vert|🟢
      amarillo|jaune|🟡
      naranja|orange|🟠
      morado|violet|🟣
      negro|noir|⚫
      blanco|blanc|⚪
      rosa|rose|🌸
      marrón|marron|🟤`),
    phrases: P(`
      El cielo es azul.|Le ciel est bleu.
      Mi color favorito es el verde.|Ma couleur préférée est le vert.
      La manzana es roja.|La pomme est rouge.
      Tengo un coche negro.|J'ai une voiture noire.
      El sol es amarillo.|Le soleil est jaune.
      Me gusta el rosa.|J'aime le rose.`),
  },
  {
    id: 'numeros', emoji: '🔢', title: 'Les nombres', kids: true,
    words: W(`
      uno|un|1️⃣
      dos|deux|2️⃣
      tres|trois|3️⃣
      cuatro|quatre|4️⃣
      cinco|cinq|5️⃣
      seis|six|6️⃣
      siete|sept|7️⃣
      ocho|huit|8️⃣
      nueve|neuf|9️⃣
      diez|dix|🔟`),
    phrases: P(`
      Tengo siete años.|J'ai sept ans.
      Tengo dos hermanos.|J'ai deux frères.
      Hay tres gatos.|Il y a trois chats.
      ¿Cuántos años tienes?|Quel âge as-tu ?
      Cuento hasta diez.|Je compte jusqu'à dix.
      Quiero cinco caramelos.|Je veux cinq bonbons.`),
  },
  {
    id: 'animales', emoji: '🐶', title: 'Les animaux', kids: true,
    words: W(`
      el perro|le chien|🐶
      el gato|le chat|🐱
      el pájaro|l'oiseau|🐦
      el pez|le poisson|🐟
      el caballo|le cheval|🐴
      la vaca|la vache|🐮
      el cerdo|le cochon|🐷
      el ratón|la souris|🐭
      el conejo|le lapin|🐰
      el león|le lion|🦁
      el elefante|l'éléphant|🐘
      la mariposa|le papillon|🦋`),
    phrases: P(`
      Tengo un perro.|J'ai un chien.
      El gato duerme.|Le chat dort.
      La vaca come hierba.|La vache mange de l'herbe.
      El león es muy fuerte.|Le lion est très fort.
      Me gustan los caballos.|J'aime les chevaux.
      El pájaro canta.|L'oiseau chante.`),
  },
  {
    id: 'familia', emoji: '👨‍👩‍👧', title: 'La famille', kids: true,
    words: W(`
      la madre|la mère|👩
      el padre|le père|👨
      el hermano|le frère|👦
      la hermana|la sœur|👧
      el abuelo|le grand-père|👴
      la abuela|la grand-mère|👵
      el bebé|le bébé|👶
      la familia|la famille|👨‍👩‍👧‍👦
      el tío|l'oncle|🧔
      la tía|la tante|👱‍♀️`),
    phrases: P(`
      Mi madre se llama Laura.|Ma mère s'appelle Laura.
      Tengo una hermana.|J'ai une sœur.
      Mi abuelo es muy simpático.|Mon grand-père est très gentil.
      Somos cinco en casa.|Nous sommes cinq à la maison.
      Quiero mucho a mi familia.|J'aime beaucoup ma famille.
      El bebé llora.|Le bébé pleure.`),
  },
  {
    id: 'comida', emoji: '🍎', title: 'La nourriture', kids: true,
    words: W(`
      la manzana|la pomme|🍎
      el plátano|la banane|🍌
      el pan|le pain|🍞
      el queso|le fromage|🧀
      la leche|le lait|🥛
      el agua|l'eau|💧
      el huevo|l'œuf|🥚
      la fresa|la fraise|🍓
      el helado|la glace|🍦
      el pollo|le poulet|🍗
      el arroz|le riz|🍚
      el tomate|la tomate|🍅`),
    phrases: P(`
      Tengo hambre.|J'ai faim.
      Quiero una manzana, por favor.|Je veux une pomme, s'il te plaît.
      Me gusta mucho el helado.|J'aime beaucoup la glace.
      No me gusta el queso.|Je n'aime pas le fromage.
      Bebo agua.|Je bois de l'eau.
      ¡Está muy rico!|C'est très bon !`),
  },
  {
    id: 'cuerpo', emoji: '🖐️', title: 'Le corps', kids: true,
    words: W(`
      la cabeza|la tête|🙆
      el ojo|l'œil|👁️
      la nariz|le nez|👃
      la boca|la bouche|👄
      la mano|la main|✋
      el pie|le pied|🦶
      la oreja|l'oreille|👂
      el pelo|les cheveux|💇
      el brazo|le bras|💪
      la pierna|la jambe|🦵
      el diente|la dent|🦷
      el corazón|le cœur|❤️`),
    phrases: P(`
      Me duele la cabeza.|J'ai mal à la tête.
      Tengo los ojos azules.|J'ai les yeux bleus.
      Lávate las manos.|Lave-toi les mains.
      Tengo el pelo largo.|J'ai les cheveux longs.
      Me duelen los pies.|J'ai mal aux pieds.
      Abre la boca.|Ouvre la bouche.`),
  },
  {
    id: 'ropa', emoji: '👕', title: 'Les vêtements', kids: true,
    words: W(`
      la camiseta|le t-shirt|👕
      el pantalón|le pantalon|👖
      los zapatos|les chaussures|👟
      el vestido|la robe|👗
      el abrigo|le manteau|🧥
      la gorra|la casquette|🧢
      los calcetines|les chaussettes|🧦
      la bufanda|l'écharpe|🧣
      las gafas|les lunettes|👓
      los guantes|les gants|🧤`),
    phrases: P(`
      Me pongo el abrigo.|Je mets mon manteau.
      Tus zapatos son bonitos.|Tes chaussures sont jolies.
      Hace frío, ponte la bufanda.|Il fait froid, mets ton écharpe.
      Llevo un vestido rojo.|Je porte une robe rouge.
      ¿Dónde están mis gafas?|Où sont mes lunettes ?
      Busco mis calcetines.|Je cherche mes chaussettes.`),
  },
  {
    id: 'casa', emoji: '🏠', title: 'La maison', kids: true,
    words: W(`
      la casa|la maison|🏠
      la cocina|la cuisine|🍳
      el baño|la salle de bain|🛁
      la cama|le lit|🛏️
      la mesa|la table|🍽️
      la silla|la chaise|🪑
      la puerta|la porte|🚪
      la ventana|la fenêtre|🪟
      el jardín|le jardin|🌳
      el sofá|le canapé|🛋️
      la lámpara|la lampe|💡
      la llave|la clé|🔑`),
    phrases: P(`
      Mi casa es grande.|Ma maison est grande.
      Estoy en la cocina.|Je suis dans la cuisine.
      Cierra la puerta, por favor.|Ferme la porte, s'il te plaît.
      El gato está en el sofá.|Le chat est sur le canapé.
      Me voy a la cama.|Je vais au lit.
      Abre la ventana.|Ouvre la fenêtre.`),
  },
  {
    id: 'escuela', emoji: '🎒', title: "L'école", kids: true,
    words: W(`
      el colegio|l'école|🏫
      la maestra|la maîtresse|👩‍🏫
      el libro|le livre|📕
      el lápiz|le crayon|✏️
      la mochila|le cartable|🎒
      el cuaderno|le cahier|📓
      las tijeras|les ciseaux|✂️
      el amigo|l'ami|🤝
      el dibujo|le dessin|🖼️
      el recreo|la récré|⚽
      la regla|la règle|📏`),
    phrases: P(`
      Voy al colegio.|Je vais à l'école.
      Mi maestra es muy simpática.|Ma maîtresse est très gentille.
      ¿Tienes un lápiz?|Tu as un crayon ?
      Juego con mis amigos en el recreo.|Je joue avec mes amis à la récré.
      Abro mi libro.|J'ouvre mon livre.
      Mi mochila es azul.|Mon cartable est bleu.`),
  },
  {
    id: 'tiempo', emoji: '☀️', title: 'La météo et les saisons', kids: true,
    words: W(`
      hace sol|il y a du soleil|☀️
      llueve|il pleut|🌧️
      nieva|il neige|❄️
      hace frío|il fait froid|🥶
      hace calor|il fait chaud|🥵
      hace viento|il y a du vent|🌬️
      la nube|le nuage|☁️
      el arcoíris|l'arc-en-ciel|🌈
      la primavera|le printemps|🌷
      el verano|l'été|🏖️
      el otoño|l'automne|🍂
      el invierno|l'hiver|⛄`),
    phrases: P(`
      Hoy hace sol.|Aujourd'hui il y a du soleil.
      En invierno hace frío.|En hiver il fait froid.
      Mira, ¡un arcoíris!|Regarde, un arc-en-ciel !
      Llueve mucho.|Il pleut beaucoup.
      Me gusta el verano.|J'aime l'été.
      ¿Qué tiempo hace?|Quel temps fait-il ?`),
  },
  {
    id: 'emociones', emoji: '😊', title: 'Les émotions', kids: true,
    words: W(`
      feliz|heureux, heureuse|😄
      triste|triste|😢
      cansado|fatigué|😴
      enfadado|fâché|😠
      tengo miedo|j'ai peur|😱
      tengo hambre|j'ai faim|🤤
      tengo sed|j'ai soif|🥤
      sorprendido|surpris|😮
      nervioso|nerveux|😬
      enfermo|malade|🤒`),
    phrases: P(`
      Estoy muy feliz.|Je suis très heureux.
      Estoy cansado.|Je suis fatigué.
      ¿Por qué estás triste?|Pourquoi es-tu triste ?
      Tengo miedo de los perros.|J'ai peur des chiens.
      Tengo sed.|J'ai soif.
      ¡Qué sorpresa!|Quelle surprise !`),
  },
  {
    id: 'acciones', emoji: '🏃', title: 'Les actions', kids: true,
    verbs: ['comer', 'beber', 'dormir', 'jugar', 'correr', 'nadar', 'leer', 'cantar', 'bailar', 'escribir'],
    words: W(`
      comer|manger|🍽️
      beber|boire|🥤
      dormir|dormir|😴
      jugar|jouer|🎲
      correr|courir|🏃
      saltar|sauter|🤸
      nadar|nager|🏊
      leer|lire|📖
      cantar|chanter|🎤
      bailar|danser|💃
      dibujar|dessiner|🎨
      escribir|écrire|✍️`),
    phrases: P(`
      Me gusta nadar.|J'aime nager.
      Los niños juegan en el parque.|Les enfants jouent au parc.
      Mi hermana baila muy bien.|Ma sœur danse très bien.
      Leo un libro.|Je lis un livre.
      ¿Quieres jugar conmigo?|Tu veux jouer avec moi ?
      Corremos muy rápido.|Nous courons très vite.`),
  },
  {
    id: 'dias', emoji: '📅', title: 'Les jours', kids: true,
    words: W(`
      lunes|lundi
      martes|mardi
      miércoles|mercredi
      jueves|jeudi
      viernes|vendredi
      sábado|samedi
      domingo|dimanche
      hoy|aujourd'hui
      mañana|demain
      ayer|hier`),
    phrases: P(`
      Hoy es lunes.|Aujourd'hui c'est lundi.
      Mañana es sábado.|Demain c'est samedi.
      El domingo voy al parque.|Dimanche je vais au parc.
      Ayer fue mi cumpleaños.|Hier c'était mon anniversaire.
      ¿Qué día es hoy?|Quel jour sommes-nous ?
      Los viernes como pizza.|Le vendredi je mange une pizza.`),
  },
  {
    id: 'ciudad', emoji: '🏙️', title: 'En ville', kids: true,
    words: W(`
      la calle|la rue|🛣️
      el parque|le parc|🏞️
      la tienda|le magasin|🏪
      el hospital|l'hôpital|🏥
      la estación|la gare|🚉
      el museo|le musée|🏛️
      la playa|la plage|🏖️
      la farmacia|la pharmacie|💊
      el supermercado|le supermarché|🛒
      a la derecha|à droite|➡️
      a la izquierda|à gauche|⬅️
      todo recto|tout droit|⬆️`),
    phrases: P(`
      ¿Dónde está la estación?|Où est la gare ?
      Gira a la derecha.|Tourne à droite.
      Sigue todo recto.|Continue tout droit.
      La farmacia está cerca.|La pharmacie est tout près.
      Vamos a la playa.|Allons à la plage.
      Busco un supermercado.|Je cherche un supermarché.`),
  },
  {
    id: 'viaje', emoji: '✈️', title: 'Les voyages', kids: true,
    words: W(`
      el avión|l'avion|✈️
      el tren|le train|🚆
      el billete|le billet|🎫
      la maleta|la valise|🧳
      el hotel|l'hôtel|🏨
      el pasaporte|le passeport|🛂
      el mapa|la carte (plan)|🗺️
      el coche|la voiture|🚗
      el autobús|le bus|🚌
      las vacaciones|les vacances|🌴`),
    phrases: P(`
      Me voy de vacaciones.|Je pars en vacances.
      ¿A qué hora sale el tren?|À quelle heure part le train ?
      He perdido mi maleta.|J'ai perdu ma valise.
      Quiero un billete para Madrid.|Je voudrais un billet pour Madrid.
      Tengo una reserva a nombre de Martin.|J'ai une réservation au nom de Martin.
      ¿Cuánto cuesta?|Combien ça coûte ?`),
  },
  {
    id: 'restaurante', emoji: '🍽️', title: 'Au restaurant', kids: false,
    words: W(`
      la carta|la carte, le menu|📜
      la cuenta|l'addition|🧾
      el camarero|le serveur|🤵
      la bebida|la boisson|🍹
      el postre|le dessert|🍰
      la propina|le pourboire|💶
      el vino|le vin|🍷
      la cerveza|la bière|🍺
      el plato del día|le plat du jour|🍲
      la reserva|la réservation|📞`),
    phrases: P(`
      Una mesa para dos, por favor.|Une table pour deux, s'il vous plaît.
      ¿Me trae la carta?|Vous m'apportez la carte ?
      Para mí, el plato del día.|Pour moi, le plat du jour.
      La cuenta, por favor.|L'addition, s'il vous plaît.
      ¿Qué me recomienda?|Qu'est-ce que vous me recommandez ?
      Está buenísimo.|C'est délicieux.
      Soy alérgica a los frutos secos.|Je suis allergique aux fruits à coque.`),
  },
  {
    id: 'trabajo', emoji: '💼', title: 'Le travail', kids: false,
    verbs: ['trabajar', 'tener', 'ir', 'hacer', 'poder', 'empezar', 'volver', 'decir'],
    words: W(`
      el trabajo|le travail|💼
      la oficina|le bureau|🏢
      la reunión|la réunion|👥
      el jefe|le chef|👔
      el compañero|le collègue|🤝
      el sueldo|le salaire|💰
      el correo|l'e-mail|📧
      la empresa|l'entreprise|🏭
      el horario|les horaires|🕘
      el ordenador|l'ordinateur|💻`),
    phrases: P(`
      Trabajo en una empresa francesa.|Je travaille dans une entreprise française.
      Tengo una reunión a las diez.|J'ai une réunion à dix heures.
      Mi jefe es muy exigente.|Mon chef est très exigeant.
      Te mando un correo.|Je t'envoie un e-mail.
      Hoy trabajo desde casa.|Aujourd'hui je travaille de chez moi.
      ¿A qué te dedicas?|Qu'est-ce que tu fais dans la vie ?`),
  },
  {
    id: 'expresiones', emoji: '😎', title: 'Parler comme un natif', kids: false,
    verbs: ['ser', 'estar', 'tener', 'querer', 'saber', 'venir', 'poner', 'salir'],
    words: W(`
      ¡vale!|d'accord !|👌
      ¡qué guay!|trop cool !|😎
      ¡venga!|allez !|💪
      no pasa nada|ce n'est pas grave|🤷
      ¡qué rollo!|quelle barbe !|🙄
      estar en las nubes|être dans la lune|☁️
      me da igual|ça m'est égal|😐
      ¡ojalá!|pourvu que !|🤞
      ¡menos mal!|heureusement !|😮‍💨
      ¿en serio?|sérieusement ?|🤨
      ponerse las pilas|s'y mettre sérieusement|🔋`),
    phrases: P(`
      Vale, nos vemos a las ocho.|D'accord, on se voit à huit heures.
      No pasa nada, tranquila.|Ce n'est pas grave, ne t'inquiète pas.
      ¡Ojalá haga buen tiempo mañana!|Pourvu qu'il fasse beau demain !
      Me da igual, elige tú.|Ça m'est égal, choisis, toi.
      Tienes que ponerte las pilas.|Il faut que tu t'y mettes sérieusement.
      ¿En serio? ¡Qué guay!|Sérieusement ? Trop cool !`),
  },
];

export const KID_ORDER = ['saludos', 'colores', 'numeros', 'animales', 'familia', 'comida', 'cuerpo', 'ropa', 'casa', 'escuela', 'tiempo', 'emociones', 'acciones', 'dias', 'ciudad', 'viaje'];
export const ADULT_ORDER = ['saludos', 'numeros', 'familia', 'comida', 'casa', 'dias', 'tiempo', 'emociones', 'acciones', 'ropa', 'cuerpo', 'ciudad', 'restaurante', 'viaje', 'trabajo', 'expresiones', 'colores', 'animales', 'escuela'];

export const STEPS = [
  { id: 0, title: 'Les mots (1)', emoji: '🌱' },
  { id: 1, title: 'Les mots (2)', emoji: '🌿' },
  { id: 2, title: 'Les phrases', emoji: '💬' },
  { id: 3, title: 'Le défi', emoji: '🏆' },
];

export const STICKERS = '🦄 🐙 🦖 🚀 🌈 🍉 🎈 🐢 🦋 🍭 ⚽ 🎸 🏰 🐳 🌟 🦕 🍦 🎨 🐞 🦉 🐬 🍩 🛸 🦁 🐼 🎪 🧁 🦜 🐝 🌻 🍓 🏆 🎠 🦒 🐧 🪁 🚂 🧸 🦀 🌵'.split(' ');

export const unitById = id => UNITS.find(u => u.id === id);
export function unitsFor(prof) {
  const order = prof.kind === 'enfant' ? KID_ORDER : ADULT_ORDER;
  return order.map(unitById).filter(u => u && (prof.kind !== 'enfant' || u.kids));
}
