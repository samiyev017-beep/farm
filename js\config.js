(function () {
  window.FarmGame = window.FarmGame || {};

  const CROPS = {
    bugdoy: {
      id: 'bugdoy',
      name: 'Bug‘doy',
      icon: '🌾',
      seedPrice: 15,
      sellPrice: 20,
      yieldCount: 2,
      growTime: 16,
      unlockLevel: 1,
      color: 0xe6c35c,
      stemColor: 0x9eb84c,
      style: 'wheat'
    },
    pomidor: {
      id: 'pomidor',
      name: 'Pomidor',
      icon: '🍅',
      seedPrice: 20,
      sellPrice: 24,
      yieldCount: 3,
      growTime: 20,
      unlockLevel: 1,
      color: 0xe23d32,
      stemColor: 0x3b8c3b,
      style: 'tomato'
    },
    kartoshka: {
      id: 'kartoshka',
      name: 'Kartoshka',
      icon: '🥔',
      seedPrice: 25,
      sellPrice: 32,
      yieldCount: 2,
      growTime: 24,
      unlockLevel: 1,
      color: 0xb98c53,
      stemColor: 0x4b8f40,
      style: 'potato'
    },
    sabzi: {
      id: 'sabzi',
      name: 'Sabzi',
      icon: '🥕',
      seedPrice: 22,
      sellPrice: 27,
      yieldCount: 3,
      growTime: 22,
      unlockLevel: 1,
      color: 0xf27d24,
      stemColor: 0x3f9c4b,
      style: 'carrot'
    },
    qalampir: {
      id: 'qalampir',
      name: 'Qalampir',
      icon: '🌶️',
      seedPrice: 30,
      sellPrice: 38,
      yieldCount: 3,
      growTime: 25,
      unlockLevel: 2,
      color: 0xd92626,
      stemColor: 0x3c8f40,
      style: 'tomato'
    },
    makkajoxori: {
      id: 'makkajoxori',
      name: 'Makkajo‘xori',
      icon: '🌽',
      seedPrice: 36,
      sellPrice: 46,
      yieldCount: 2,
      growTime: 28,
      unlockLevel: 3,
      color: 0xf5cf36,
      stemColor: 0x4ca346,
      style: 'corn'
    },
    paxta: {
      id: 'paxta',
      name: 'Paxta',
      icon: '☁️',
      seedPrice: 46,
      sellPrice: 60,
      yieldCount: 2,
      growTime: 32,
      unlockLevel: 4,
      color: 0xf8f9fa,
      stemColor: 0x568247,
      style: 'cotton'
    },
    qulupnay: {
      id: 'qulupnay',
      name: 'Qulupnay',
      icon: '🍓',
      seedPrice: 58,
      sellPrice: 66,
      yieldCount: 3,
      growTime: 34,
      unlockLevel: 5,
      color: 0xd9264b,
      stemColor: 0x3a8c3f,
      style: 'strawberry'
    },
    qovoq: {
      id: 'qovoq',
      name: 'Qovoq',
      icon: '🎃',
      seedPrice: 70,
      sellPrice: 98,
      yieldCount: 2,
      growTime: 38,
      unlockLevel: 6,
      color: 0xe67e22,
      stemColor: 0x4b8f40,
      style: 'melon'
    },
    tarvuz: {
      id: 'tarvuz',
      name: 'Tarvuz',
      icon: '🍉',
      seedPrice: 85,
      sellPrice: 118,
      yieldCount: 2,
      growTime: 40,
      unlockLevel: 7,
      color: 0x2e8b3c,
      stemColor: 0x4a9942,
      style: 'melon'
    },
    uzum: {
      id: 'uzum',
      name: 'Uzum',
      icon: '🍇',
      seedPrice: 105,
      sellPrice: 125,
      yieldCount: 3,
      growTime: 42,
      unlockLevel: 8,
      color: 0x7b3fa0,
      stemColor: 0x4b8a3f,
      style: 'grape'
    },
    kungaboqar: {
      id: 'kungaboqar',
      name: 'Kungaboqar',
      icon: '🌻',
      seedPrice: 130,
      sellPrice: 165,
      yieldCount: 2,
      growTime: 44,
      unlockLevel: 9,
      color: 0xf4c430,
      stemColor: 0x4e9442,
      style: 'corn'
    }
  };

  const ANIMAL_PRODUCTS = {
    tuxum: { id: 'tuxum', name: 'Tuxum', icon: '🥚', sellPrice: 35 },
    jun: { id: 'jun', name: 'Jun', icon: '🧶', sellPrice: 70 },
    sut: { id: 'sut', name: 'Sut', icon: '🥛', sellPrice: 95 },
    echki_suti: { id: 'echki_suti', name: 'Echki suti', icon: '🧀', sellPrice: 120 },
    olma: { id: 'olma', name: 'Olma', icon: '🍎', sellPrice: 55 },
    asal: { id: 'asal', name: 'Asal', icon: '🍯', sellPrice: 140 },
    baliq: { id: 'baliq', name: 'Baliq', icon: '🐟', sellPrice: 165 }
  };

  const MARKET_ITEMS = {};
  Object.values(CROPS).forEach((c) => {
    MARKET_ITEMS[c.id] = { id: c.id, name: c.name, icon: c.icon, sellPrice: c.sellPrice };
  });
  Object.values(ANIMAL_PRODUCTS).forEach((p) => {
    MARKET_ITEMS[p.id] = p;
  });

  const UPGRADES = [
    // Irrigation
    {
      id: 'suv_nasosi',
      category: 'irrigation',
      name: 'Suv nasosi',
      icon: '⛽',
      price: 380,
      unlockLevel: 1,
      desc: 'Quduq yoniga o‘rnatiladi. Suv sarfini kamaytiradi va tez to‘ldiradi.'
    },
    {
      id: 'katta_rezervuar',
      category: 'irrigation',
      name: 'Katta suv rezervuari',
      icon: '🛢️',
      price: 680,
      unlockLevel: 2,
      desc: 'Suv idishi sig‘imini 250 litrgacha kengaytiradi.'
    },
    {
      id: 'avto_sugorish',
      category: 'irrigation',
      name: 'Avtomatik sug‘orish tizimi',
      icon: '💦',
      price: 1100,
      unlockLevel: 3,
      desc: 'Aylanuvchi purkagichlar ekinlarni muntazam avtomatik sug‘orib turadi.'
    },
    {
      id: 'zamonaviy_sugorish',
      category: 'irrigation',
      name: 'Zamonaviy tomchilatib sug‘orish',
      icon: '🌦️',
      price: 1900,
      unlockLevel: 4,
      desc: 'Doimiy optimal namlik va barcha ekinlar +25% tezroq o‘sadi.'
    },
    {
      id: 'quyosh_panellari',
      category: 'irrigation',
      name: 'Quyosh elektr stansiyasi',
      icon: '☀️',
      price: 6500,
      unlockLevel: 7,
      desc: 'Fermani yashil energiya bilan ta’minlab, ekin o‘sishini +30% tezlashtiradi.'
    },

    // Buildings & Land Expansion
    {
      id: 'yangi_yer_1',
      category: 'buildings',
      name: 'Yangi yer #1',
      icon: '🟫',
      price: 500,
      unlockLevel: 1,
      desc: 'Fermaga +6 ta yangi unumdor ekin maydoni qo‘shadi.'
    },
    {
      id: 'yangi_yer_2',
      category: 'buildings',
      name: 'Yangi yer #2',
      icon: '🟩',
      price: 950,
      unlockLevel: 2,
      desc: 'Yana +6 ta qo‘shimcha ekin maydoni ochadi.'
    },
    {
      id: 'yangi_yer_3',
      category: 'buildings',
      name: 'Katta dala (Yangi yer #3)',
      icon: '🌾',
      price: 1700,
      unlockLevel: 3,
      desc: 'Janubiy hududni kengaytirib, +8 ta katta dala maydoni qo‘shadi!'
    },
    {
      id: 'yangi_yer_4',
      category: 'buildings',
      name: 'Sharqiy Mega Dala (#4)',
      icon: '🚜',
      price: 3000,
      unlockLevel: 5,
      desc: 'Sharqiy kenglikda +8 ta qo‘shimcha unumdor ekin maydoni ochadi!'
    },
    {
      id: 'yangi_yer_5',
      category: 'buildings',
      name: 'G‘arbiy Keng Dala (#5)',
      icon: '🌻',
      price: 4600,
      unlockLevel: 6,
      desc: 'G‘arbiy tomondan ulkan +8 ta ekin maydoni qo‘shib fermani ulkan qiladi!'
    },
    {
      id: 'yangi_yer_6',
      category: 'buildings',
      name: 'Janubiy Ulkan Dala (#6)',
      icon: '🌽',
      price: 6800,
      unlockLevel: 8,
      desc: 'Janubiy tekislikda yana +8 ta hosildor maydon ochadi (jami 50+ maydon)!'
    },
    {
      id: 'ombor_katta',
      category: 'buildings',
      name: 'Katta ombor',
      icon: '🏚️',
      price: 750,
      unlockLevel: 2,
      desc: 'Omborni kattalashtiradi va sig‘imni 60 dan 220 tagacha oshiradi.'
    },
    {
      id: 'tovuqxona',
      category: 'buildings',
      name: 'Tovuqxona',
      icon: '🏠',
      price: 550,
      unlockLevel: 1,
      desc: 'Chiroyli tovuqxona va tuxum yig‘ish maydonchasi quriladi.'
    },
    {
      id: 'qoy_yaylov',
      category: 'buildings',
      name: 'Qo‘ylar uchun yaylov',
      icon: '🌿',
      price: 950,
      unlockLevel: 3,
      desc: 'To‘siqli yashil yaylov quriladi va qo‘y boqish ochiladi.'
    },
    {
      id: 'issiqxona',
      category: 'buildings',
      name: 'Issiqxona',
      icon: '🏡',
      price: 1250,
      unlockLevel: 3,
      desc: '4 ta issiqxona maydoni quriladi. Unda ekinlar 40% tezroq pishadi!'
    },
    {
      id: 'sigirxona',
      category: 'buildings',
      name: 'Molxona (Sigirxona)',
      icon: '🐄',
      price: 1400,
      unlockLevel: 4,
      desc: 'Zamonaviy molxona quriladi va sigir boqib sut olish ochiladi.'
    },
    {
      id: 'katta_uy',
      category: 'buildings',
      name: 'Katta 2 qavatli uy',
      icon: '🏘️',
      price: 1800,
      unlockLevel: 4,
      desc: 'Kichkina uyingizni chiroyli 2 qavatli fermer uyiga aylantiradi.'
    },
    {
      id: 'asalari_uyasi',
      category: 'buildings',
      name: 'Asalarichilik bog‘i',
      icon: '🐝',
      price: 2200,
      unlockLevel: 4,
      desc: '4 ta asalari uyasi o‘rnatiladi va avtomatik qimmatbaho Asal beradi!'
    },
    {
      id: 'meva_bogi',
      category: 'buildings',
      name: 'Olma va mevali bog‘',
      icon: '🍎',
      price: 2800,
      unlockLevel: 5,
      desc: '6 ta mevali olma daraxti ekiladi va avtomatik olma hosili beradi!'
    },
    {
      id: 'tegirmon',
      category: 'buildings',
      name: 'Un tegirmoni',
      icon: '🌬️',
      price: 3900,
      unlockLevel: 5,
      desc: 'Bug‘doy va Makkajo‘xori sotish narxini +40% oshiradi!'
    },
    {
      id: 'sut_zavodi',
      category: 'buildings',
      name: 'Sut va pishloq sexi',
      icon: '🧀',
      price: 5500,
      unlockLevel: 6,
      desc: 'Sut, echki suti, tuxum va jun bozor narxini +50% qimmatlashtiradi!'
    },
    {
      id: 'agro_markaz',
      category: 'buildings',
      name: 'Agro-Logistika markazi',
      icon: '🏢',
      price: 8500,
      unlockLevel: 8,
      desc: 'Ombor sig‘imini +300 ga oshiradi va BARCHA mahsulot narxini +25% ko‘taradi.'
    },
    {
      id: 'fermer_qasri',
      category: 'buildings',
      name: 'Hashamatli Agro-Villa',
      icon: '🏰',
      price: 10000,
      unlockLevel: 9,
      desc: 'Fermangiz markazida ulkan zamonaviy Agro-Villa qad ko‘taradi!'
    },
    {
      id: 'baliq_hovuzi',
      category: 'buildings',
      name: 'Baliqchilik hovuzi',
      icon: '🐟',
      price: 7500,
      unlockLevel: 7,
      desc: 'Ko‘l yonida baliqchilik uychasi quriladi va avtomatik Baliq (165 tanga) beradi!'
    },
    {
      id: 'issiqxona_katta',
      category: 'buildings',
      name: 'Mega Issiqxona #2',
      icon: '🌿',
      price: 9000,
      unlockLevel: 8,
      desc: 'Yana +6 ta issiqxona maydoni qo‘shiladi (ekinlar +60% tezroq pishadi!).'
    },
    {
      id: 'qahva_dokoni',
      category: 'buildings',
      name: 'Ferma Kafe va Sex',
      icon: '☕',
      price: 14000,
      unlockLevel: 11,
      desc: 'Fermada zamonaviy Kafe ochiladi va BARCHA mahsulotlar narxi +35% oshadi!'
    },

    // Vehicles
    {
      id: 'traktor',
      category: 'vehicles',
      name: 'Traktor',
      icon: '🚜',
      price: 1650,
      unlockLevel: 3,
      desc: 'Fermada minish mumkin (E)! Tez harakatlanadi va yaqin pishgan hosillarni yig‘adi.'
    },
    {
      id: 'kombayn',
      category: 'vehicles',
      name: 'Kombayn',
      icon: '🌾',
      price: 3200,
      unlockLevel: 5,
      desc: 'Yonida E bossangiz barcha tayyor ekinlarni bir zumda yig‘adi (+35% hosil bonusi).'
    },
    {
      id: 'oltin_traktor',
      category: 'vehicles',
      name: 'Oltin Super-Traktor',
      icon: '✨',
      price: 12000,
      unlockLevel: 10,
      desc: 'Traktoringizni Oltin Super-Traktorga aylantiradi: +40% tezlik va keng yig‘im!'
    }
  ];

  // Multi-hireable 3D AI Workers (each role supports 3-4 workers!)
  const WORKERS = [
    {
      id: 'sugorish',
      name: 'Sug‘oruvchi ishchi',
      icon: '💧',
      maxCount: 4,
      prices: [2500, 4200, 6500, 9000],
      unlockLevel: 3,
      desc: 'Har bir ishchi mustaqil ravishda turli maydonlarga borib ekinlarni sug‘orib turadi!'
    },
    {
      id: 'ekish',
      name: 'Dehqon ishchi (Ekish va Yig‘ish)',
      icon: '🌱',
      maxCount: 4,
      prices: [3800, 6000, 8500, 11000],
      unlockLevel: 4,
      desc: 'Bo‘sh yerlarga sumkangizdagi urug‘larni ekadi va pishgan hosillarni omborga yig‘adi.'
    },
    {
      id: 'traktorchi',
      name: 'Traktorchi haydovchi',
      icon: '🚜',
      maxCount: 3,
      prices: [5500, 8500, 12000],
      unlockLevel: 6,
      desc: 'Har bir haydovchi o‘z ko‘k traktori bilan katta dalalardan tezda hosil yig‘adi!'
    },
    {
      id: 'sotuvchi',
      name: 'Savdo menejeri (Avto-sotuv)',
      icon: '💼',
      maxCount: 3,
      prices: [6500, 9500, 13000],
      unlockLevel: 7,
      desc: 'Har bir menejer ombordagi mahsulotlarni avtomatik sotib +10% qo‘shimcha foyda keltiradi!'
    }
  ];

  const ANIMALS = {
    tovuq: {
      id: 'tovuq',
      name: 'Tovuq',
      icon: '🐔',
      price: 120,
      requires: 'tovuqxona',
      requiresName: 'Tovuqxona',
      maxCount: 6,
      productId: 'tuxum',
      productName: 'Tuxum',
      cycleSec: 26,
      desc: 'Har 26 soniyada yangi tuxum beradi. Boqib tursangiz tezroq tayyor bo‘ladi.'
    },
    qoy: {
      id: 'qoy',
      name: 'Qo‘y',
      icon: '🐑',
      price: 290,
      requires: 'qoy_yaylov',
      requiresName: 'Qo‘ylar uchun yaylov',
      maxCount: 5,
      productId: 'jun',
      productName: 'Jun',
      cycleSec: 34,
      desc: 'Qimmatbaho jun beradi. Bozorda yaxshi narxga sotiladi.'
    },
    echki: {
      id: 'echki',
      name: 'Echki',
      icon: '🐐',
      price: 360,
      requires: 'qoy_yaylov',
      requiresName: 'Qo‘ylar uchun yaylov',
      maxCount: 4,
      productId: 'echki_suti',
      productName: 'Echki suti',
      cycleSec: 36,
      desc: 'Yaylovda boqiladi va qimmatbaho echki suti/pishlog‘i beradi!'
    },
    sigir: {
      id: 'sigir',
      name: 'Sigir',
      icon: '🐄',
      price: 450,
      requires: 'sigirxona',
      requiresName: 'Molxona (Sigirxona)',
      maxCount: 4,
      productId: 'sut',
      productName: 'Sut',
      cycleSec: 38,
      desc: 'Yangi sut beradi. Eng daromadli hayvon mahsuloti!'
    }
  };

  // Balanced progressive XP curve up to Level 15 (steady, not too fast!)
  const LEVEL_XP = [
    0, 140, 340, 620, 1000, 1500, 2150, 2950, 3950, 5200, 6700, 8500, 10600, 13000, 16000
  ];

  const QUESTS = [
    {
      id: 'q1',
      title: '5 ta pomidor eking',
      desc: 'Do‘kondan pomidor urug‘i oling va yerga 5 ta pomidor eking.',
      rewardCoins: 90,
      rewardXp: 55,
      target: 5,
      getProgress: (s) => s.stats.plantedByCrop.pomidor || 0
    },
    {
      id: 'q2',
      title: 'Ekinlarni sug‘oring',
      desc: 'Quduqdan suv olib, ekinlaringizni kamida 4 marta sug‘oring.',
      rewardCoins: 85,
      rewardXp: 50,
      target: 4,
      getProgress: (s) => s.stats.watersDone || 0
    },
    {
      id: 'q3',
      title: '10 ta pomidor yig‘ing',
      desc: 'Pishgan pomidorlarni E tugmasi bilan yig‘ib oling.',
      rewardCoins: 120,
      rewardXp: 70,
      target: 10,
      getProgress: (s) => s.stats.harvestedByCrop.pomidor || 0
    },
    {
      id: 'q4',
      title: 'Pomidorlarni bozorga soting',
      desc: 'Bozor oynasini ochib, yig‘ilgan pomidorlarni soting.',
      rewardCoins: 130,
      rewardXp: 75,
      target: 1,
      getProgress: (s) => (s.stats.soldByItem.pomidor || 0) >= 1 ? 1 : 0
    },
    {
      id: 'q5',
      title: '1000 tanga yig‘ing',
      desc: 'Hisobingizda (yoki jami to‘plagan mablag‘ingizda) 1000 tangaga yeting.',
      rewardCoins: 180,
      rewardXp: 100,
      target: 1000,
      getProgress: (s) => Math.min(1000, Math.max(s.coins, s.stats.maxCoins || 0))
    },
    {
      id: 'q6',
      title: 'Yangi yer sotib oling',
      desc: 'Do‘kondan "Yangi yer #1" xarid qilib fermangizni kengaytiring.',
      rewardCoins: 200,
      rewardXp: 115,
      target: 1,
      getProgress: (s) => (s.upgrades.yangi_yer_1 ? 1 : 0)
    },
    {
      id: 'q7',
      title: 'Tovuqxona va tovuqlar',
      desc: 'Tovuqxona quring va kamida 2 ta tovuq sotib oling.',
      rewardCoins: 240,
      rewardXp: 130,
      target: 2,
      getProgress: (s) => (s.upgrades.tovuqxona ? Math.min(2, s.animals.tovuq || 0) : 0)
    },
    {
      id: 'q8',
      title: 'Birinchi issiqxonangizni quring',
      desc: 'Do‘kondan "Issiqxona" sotib oling.',
      rewardCoins: 350,
      rewardXp: 180,
      target: 1,
      getProgress: (s) => (s.upgrades.issiqxona ? 1 : 0)
    },
    {
      id: 'q9',
      title: 'Traktor sotib oling',
      desc: 'Do‘kondan Traktor xarid qiling va fermani zamonaviylashtiring.',
      rewardCoins: 450,
      rewardXp: 220,
      target: 1,
      getProgress: (s) => (s.upgrades.traktor ? 1 : 0)
    },
    {
      id: 'q10',
      title: 'Ishchilar jamoasini tuzing',
      desc: 'Do‘kon -> Ishchilar bo‘limidan kamida 2 ta ishchi yollang.',
      rewardCoins: 750,
      rewardXp: 350,
      target: 2,
      getProgress: (s) => {
        const wc = s.workerCounts || {};
        return Math.min(2, (wc.sugorish || 0) + (wc.ekish || 0) + (wc.traktorchi || 0) + (wc.sotuvchi || 0));
      }
    },
    {
      id: 'q11',
      title: 'Katta fermer imperiyasi',
      desc: '10 000 tangaga yeting yoki Hashamatli Agro-Villa quring.',
      rewardCoins: 1800,
      rewardXp: 650,
      target: 1,
      getProgress: (s) =>
        Math.max(s.coins, s.stats.maxCoins || 0) >= 10000 || s.upgrades.fermer_qasri ? 1 : 0
    }
  ];

  const DAY_PHASES = [
    { id: 'ertalab', name: 'Ertalab', icon: '🌅', startHour: 5, endHour: 10 },
    { id: 'kunduz', name: 'Kunduz', icon: '☀️', startHour: 10, endHour: 17 },
    { id: 'kechqurun', name: 'Kechqurun', icon: '🌇', startHour: 17, endHour: 20.5 },
    { id: 'tun', name: 'Tun', icon: '🌙', startHour: 20.5, endHour: 24 }
  ];

  window.FarmGame.Config = {
    STORAGE_KEY: 'my_farm_life_3d_save_v1',
    CROPS,
    ANIMAL_PRODUCTS,
    MARKET_ITEMS,
    UPGRADES,
    WORKERS,
    ANIMALS,
    LEVEL_XP,
    QUESTS,
    DAY_PHASES
  };
})();
