(function () {
  window.FarmGame = window.FarmGame || {};
  const C = window.FarmGame.Config;

  function createPlot(index, group, x, z, inGreenhouse) {
    return {
      id: index,
      group,
      x,
      z,
      inGreenhouse: !!inGreenhouse,
      cropId: null,
      progress: 0,
      watered: 0,
      ready: false
    };
  }

  function buildAllPlotSlots() {
    const plots = [];
    let idx = 0;
    // Starter field (6 plots: 3x2)
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        plots.push(createPlot(idx++, 'starter', -7.2 + c * 2.5, 3.0 + r * 2.5, false));
      }
    }
    // Yangi yer #1 (6 plots: 3x2)
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        plots.push(createPlot(idx++, 'land1', -7.2 + c * 2.5, 9.2 + r * 2.5, false));
      }
    }
    // Yangi yer #2 (6 plots: 3x2)
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        plots.push(createPlot(idx++, 'land2', 1.5 + c * 2.5, 9.2 + r * 2.5, false));
      }
    }
    // Yangi yer #3 (Katta dala: 8 plots 4x2)
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        plots.push(createPlot(idx++, 'land3', -7.2 + c * 2.6, 15.6 + r * 2.5, false));
      }
    }
    // Yangi yer #4 (Sharqiy Mega Dala: 8 plots 4x2)
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        plots.push(createPlot(idx++, 'land4', 18.8 + c * 2.6, -4.0 + r * 2.5, false));
      }
    }
    // Yangi yer #5 (G'arbiy Keng Dala: 8 plots 4x2)
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        plots.push(createPlot(idx++, 'land5', -27.2 + c * 2.6, 14.5 + r * 2.5, false));
      }
    }
    // Yangi yer #6 (Janubiy Ulkan Dala: 8 plots 4x2)
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        plots.push(createPlot(idx++, 'land6', -7.2 + c * 2.6, 22.8 + r * 2.5, false));
      }
    }
    // Issiqxona #1 (4 plots: 2x2)
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        plots.push(createPlot(idx++, 'greenhouse', 11.4 + c * 2.4, -3.6 + r * 2.4, true));
      }
    }
    // Mega Issiqxona #2 (6 plots: 3x2) at x: 10.6..15.8, z: -12.5..-10.0
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        plots.push(createPlot(idx++, 'greenhouse2', 10.8 + c * 2.4, -12.5 + r * 2.4, true));
      }
    }
    return plots;
  }

  function generateSaveId() {
    return 'farm_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
  }

  function createDefaultState(customName) {
    return {
      version: 3,
      saveId: generateSaveId(),
      farmName: customName || 'Quyoshli Ferma',
      coins: 500,
      xp: 0,
      level: 1,
      day: 1,
      timeHours: 7.5,
      water: 60,
      selectedTool: 'hand',
      selectedSeed: 'pomidor',
      seeds: {
        bugdoy: 0,
        pomidor: 0,
        kartoshka: 0,
        sabzi: 0,
        qalampir: 0,
        makkajoxori: 0,
        paxta: 0,
        qulupnay: 0,
        qovoq: 0,
        tarvuz: 0,
        uzum: 0,
        kungaboqar: 0
      },
      inventory: {
        bugdoy: 0,
        pomidor: 0,
        kartoshka: 0,
        sabzi: 0,
        qalampir: 0,
        makkajoxori: 0,
        paxta: 0,
        qulupnay: 0,
        qovoq: 0,
        tarvuz: 0,
        uzum: 0,
        kungaboqar: 0,
        tuxum: 0,
        jun: 0,
        sut: 0,
        echki_suti: 0,
        olma: 0,
        asal: 0,
        baliq: 0
      },
      upgrades: {
        suv_nasosi: false,
        katta_rezervuar: false,
        avto_sugorish: false,
        zamonaviy_sugorish: false,
        quyosh_panellari: false,
        yangi_yer_1: false,
        yangi_yer_2: false,
        yangi_yer_3: false,
        yangi_yer_4: false,
        yangi_yer_5: false,
        yangi_yer_6: false,
        ombor_katta: false,
        issiqxona: false,
        katta_uy: false,
        fermer_qasri: false,
        tovuqxona: false,
        qoy_yaylov: false,
        sigirxona: false,
        asalari_uyasi: false,
        meva_bogi: false,
        tegirmon: false,
        sut_zavodi: false,
        agro_markaz: false,
        baliq_hovuzi: false,
        issiqxona_katta: false,
        qahva_dokoni: false,
        traktor: false,
        kombayn: false,
        oltin_traktor: false
      },
      workerCounts: {
        sugorish: 0,
        ekish: 0,
        traktorchi: 0,
        sotuvchi: 0
      },
      animals: {
        tovuq: 0,
        qoy: 0,
        echki: 0,
        sigir: 0
      },
      animalData: {
        tovuq: { readyCount: 0, timer: 0, fedUntil: 0 },
        qoy: { readyCount: 0, timer: 0, fedUntil: 0 },
        echki: { readyCount: 0, timer: 0, fedUntil: 0 },
        sigir: { readyCount: 0, timer: 0, fedUntil: 0 }
      },
      orchardTimer: 0,
      beeTimer: 0,
      fishTimer: 0,
      plots: buildAllPlotSlots(),
      completedQuests: {},
      stats: {
        plantedTotal: 0,
        plantedByCrop: {},
        watersDone: 0,
        harvestedTotal: 0,
        harvestedByCrop: {},
        soldTotal: 0,
        soldByItem: {},
        coinsEarned: 0,
        maxCoins: 500
      },
      playerPos: { x: 0, y: 0, z: 6.5 },
      settings: {
        quality: 'medium',
        shadows: true,
        mouseSensitivity: 1.0,
        idleHelpEnabled: true,
        timeSpeed: 1.0
      }
    };
  }

  let state = createDefaultState();

  function getMaxWater() {
    return state.upgrades.katta_rezervuar ? 250 : 100;
  }

  function getBarnCapacity() {
    let cap = state.upgrades.ombor_katta ? 220 : 60;
    if (state.upgrades.agro_markaz) cap += 300;
    return cap;
  }

  function getInventoryTotal() {
    return Object.values(state.inventory).reduce((sum, n) => sum + (n || 0), 0);
  }

  function getEffectiveSellPrice(itemId) {
    const base = (C.MARKET_ITEMS[itemId] && C.MARKET_ITEMS[itemId].sellPrice) || 10;
    let mult = 1.0;
    if (state.upgrades.tegirmon && (itemId === 'bugdoy' || itemId === 'makkajoxori')) {
      mult += 0.4;
    }
    if (
      state.upgrades.sut_zavodi &&
      (itemId === 'sut' || itemId === 'echki_suti' || itemId === 'tuxum' || itemId === 'jun')
    ) {
      mult += 0.5;
    }
    if (state.upgrades.agro_markaz) {
      mult += 0.25;
    }
    if (state.upgrades.qahva_dokoni) {
      mult += 0.35;
    }
    return Math.round(base * mult);
  }

  function isPlotUnlocked(plot) {
    if (plot.group === 'starter') return true;
    if (plot.group === 'land1') return !!state.upgrades.yangi_yer_1;
    if (plot.group === 'land2') return !!state.upgrades.yangi_yer_2;
    if (plot.group === 'land3') return !!state.upgrades.yangi_yer_3;
    if (plot.group === 'land4') return !!state.upgrades.yangi_yer_4;
    if (plot.group === 'land5') return !!state.upgrades.yangi_yer_5;
    if (plot.group === 'land6') return !!state.upgrades.yangi_yer_6;
    if (plot.group === 'greenhouse') return !!state.upgrades.issiqxona;
    if (plot.group === 'greenhouse2') return !!state.upgrades.issiqxona_katta;
    return false;
  }

  function getDayPhase(hours) {
    const h = ((hours % 24) + 24) % 24;
    if (h >= 5 && h < 10) return C.DAY_PHASES[0];
    if (h >= 10 && h < 17) return C.DAY_PHASES[1];
    if (h >= 17 && h < 20.5) return C.DAY_PHASES[2];
    return C.DAY_PHASES[3];
  }

  function formatClock(hours) {
    const h = Math.floor(((hours % 24) + 24) % 24);
    const m = Math.floor((hours - Math.floor(hours)) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function addCoins(amount) {
    state.coins += amount;
    if (amount > 0) {
      state.stats.coinsEarned = (state.stats.coinsEarned || 0) + amount;
    }
    if (state.coins > (state.stats.maxCoins || 0)) {
      state.stats.maxCoins = state.coins;
    }
  }

  function addXp(amount) {
    if (amount <= 0) return false;
    state.xp += amount;
    let leveledUp = false;
    while (state.level < C.LEVEL_XP.length && state.xp >= C.LEVEL_XP[state.level]) {
      state.level += 1;
      leveledUp = true;
    }
    return leveledUp;
  }

  function getNextLevelXp() {
    if (state.level >= C.LEVEL_XP.length) {
      return C.LEVEL_XP[C.LEVEL_XP.length - 1];
    }
    return C.LEVEL_XP[state.level];
  }

  function getPrevLevelXp() {
    return C.LEVEL_XP[state.level - 1] || 0;
  }

  const SAVES_LIST_KEY = 'my_farm_life_3d_saves_list_v1';

  function getSavedFarmsList() {
    try {
      const raw = localStorage.getItem(SAVES_LIST_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function writeSavedFarmsList(list) {
    try {
      localStorage.setItem(SAVES_LIST_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  function hydrateParsedState(parsed) {
    const fresh = createDefaultState();
    const s = Object.assign({}, fresh, parsed);
    if (!s.saveId) s.saveId = generateSaveId();
    s.seeds = Object.assign({}, fresh.seeds, parsed.seeds || {});
    s.inventory = Object.assign({}, fresh.inventory, parsed.inventory || {});
    s.upgrades = Object.assign({}, fresh.upgrades, parsed.upgrades || {});
    s.workerCounts = Object.assign({}, fresh.workerCounts, parsed.workerCounts || {});
    s.animals = Object.assign({}, fresh.animals, parsed.animals || {});
    s.animalData = Object.assign({}, fresh.animalData, parsed.animalData || {});
    s.stats = Object.assign({}, fresh.stats, parsed.stats || {});
    s.settings = Object.assign({}, fresh.settings, parsed.settings || {});
    s.playerPos = Object.assign({}, fresh.playerPos, parsed.playerPos || {});
    if (Array.isArray(parsed.plots)) {
      s.plots = fresh.plots.map((tpl) => {
        const old = parsed.plots.find(
          (op) => op && op.group === tpl.group && Math.abs(op.x - tpl.x) < 0.1 && Math.abs(op.z - tpl.z) < 0.1
        );
        return old ? Object.assign({}, tpl, old, { id: tpl.id }) : tpl;
      });
    }
    return s;
  }

  function hasSavedGame() {
    try {
      return !!localStorage.getItem(C.STORAGE_KEY) || getSavedFarmsList().length > 0;
    } catch (e) {
      return false;
    }
  }

  function saveGame() {
    try {
      if (!state.saveId) state.saveId = generateSaveId();
      const serialized = JSON.stringify(state);
      localStorage.setItem(C.STORAGE_KEY, serialized);

      const list = getSavedFarmsList();
      const entry = {
        saveId: state.saveId,
        farmName: state.farmName || 'Quyoshli Ferma',
        day: state.day || 1,
        level: state.level || 1,
        coins: state.coins || 0,
        updatedAt: new Date().toLocaleString('uz-UZ'),
        data: serialized
      };
      const idx = list.findIndex((x) => x.saveId === state.saveId);
      if (idx >= 0) list[idx] = entry;
      else list.unshift(entry);
      writeSavedFarmsList(list.slice(0, 12));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadGame() {
    try {
      const raw = localStorage.getItem(C.STORAGE_KEY);
      if (!raw) return false;
      state = hydrateParsedState(JSON.parse(raw));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadSavedFarmById(saveId) {
    try {
      const list = getSavedFarmsList();
      const entry = list.find((x) => x.saveId === saveId);
      if (!entry || !entry.data) return false;
      state = hydrateParsedState(JSON.parse(entry.data));
      localStorage.setItem(C.STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      return false;
    }
  }

  function deleteSavedFarmById(saveId) {
    const list = getSavedFarmsList().filter((x) => x.saveId !== saveId);
    writeSavedFarmsList(list);
  }

  function resetGame(customName) {
    state = createDefaultState(customName);
    saveGame();
    return state;
  }

  window.FarmGame.State = {
    get: () => state,
    createDefaultState,
    getMaxWater,
    getBarnCapacity,
    getInventoryTotal,
    getEffectiveSellPrice,
    isPlotUnlocked,
    getDayPhase,
    formatClock,
    addCoins,
    addXp,
    getNextLevelXp,
    getPrevLevelXp,
    hasSavedGame,
    getSavedFarmsList,
    loadSavedFarmById,
    deleteSavedFarmById,
    saveGame,
    loadGame,
    resetGame
  };
})();
