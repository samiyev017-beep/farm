(function () {
  window.FarmGame = window.FarmGame || {};
  const C = window.FarmGame.Config;
  const State = window.FarmGame.State;
  const World = window.FarmGame.World;
  const Workers = window.FarmGame.Workers;
  const Player = window.FarmGame.Player;
  const Robot = window.FarmGame.Robot;
  const UI = window.FarmGame.UI;

  let startedOnce = false;
  let lastFrameTime = performance.now();
  let totalTime = 0;
  let autoSaveTimer = 0;
  let autoSprinklerTimer = 0;
  let weatherTimer = 45;
  let isRaining = false;
  let fpsFrames = 0;
  let fpsAccum = 0;

  function boot() {
    if (State.hasSavedGame()) {
      State.loadGame();
    }

    const container = document.getElementById('game-container');
    World.init(container);
    Workers.init();
    Player.init(
      () => Robot.onPlayerActivity(),
      () => handleInteract()
    );
    Robot.init();

    UI.init({
      onStartNew: () => {
        State.resetGame();
        World.syncWorldWithState();
        Workers.syncWithState();
        resetPlayerToStart();
        startedOnce = true;
        UI.closeMainMenu();
        Robot.onPlayerActivity();
        Robot.speakGreeting();
      },
      onContinue: () => {
        if (State.hasSavedGame()) {
          State.loadGame();
          World.syncWorldWithState();
          Workers.syncWithState();
        }
        startedOnce = true;
        UI.closeMainMenu();
        Robot.onPlayerActivity();
        Robot.notifyContextual();
      },
      onResetGame: () => {
        State.resetGame();
        World.syncWorldWithState();
        Workers.syncWithState();
        resetPlayerToStart();
        UI.closeModal();
        UI.closeMainMenu();
        UI.toast('O‘yin yangidan boshlandi!', 'warn');
        Robot.speakGreeting();
      },
      onCreateNamedFarm: (name) => {
        State.resetGame(name);
        World.syncWorldWithState();
        Workers.syncWithState();
        resetPlayerToStart();
        startedOnce = true;
        UI.closeModal();
        UI.closeMainMenu();
        UI.toast(`🏡 "${name}" yaratildi va saqlandi!`, 'success');
        Robot.speakGreeting();
      },
      onLoadFarmById: (saveId) => {
        if (State.loadSavedFarmById(saveId)) {
          World.syncWorldWithState();
          Workers.syncWithState();
          const sp = State.get().playerPos;
          Player.getPosition().set(sp.x || 0, sp.y || 0, sp.z || 6.2);
          startedOnce = true;
          UI.closeModal();
          UI.closeMainMenu();
          UI.toast(`🏡 "${State.get().farmName}" yuklandi!`, 'success');
          Robot.notifyContextual();
        }
      },
      onActivity: () => Robot.onPlayerActivity(),
      onAfterAction: (kind) => {
        checkQuests();
        if (kind === 'buy_seed') {
          Robot.showBubble('Zo‘r! Endi ekin maydoniga boring va E tugmasi bilan urug‘ eking.', 'after_buy_seed', 6500);
        } else if (kind === 'sell') {
          Robot.notifyContextual();
        } else if (kind === 'buy_upgrade') {
          Robot.showBubble('Ajoyib yangilanish! Fermangiz kengaydi va yangi 3D obyekt qurildi.', 'after_upg', 6500);
        }
      }
    });

    World.updateDayNight(State.get().timeHours);
    World.updatePlotsVisuals(0);
    World.render();

    requestAnimationFrame(loop);
  }

  function resetPlayerToStart() {
    const p = Player.getPosition();
    p.set(0, 0, 6.2);
  }

  function harvestPlot(plot) {
    const s = State.get();
    if (!plot || !plot.ready || !plot.cropId) return false;
    const crop = C.CROPS[plot.cropId];
    let amount = crop.yieldCount;
    if (s.upgrades.kombayn) amount = Math.ceil(amount * 1.35);

    const space = State.getBarnCapacity() - State.getInventoryTotal();
    if (space <= 0) {
      UI.toast('Ombor to‘la! Avval mahsulotlarni Bozorga soting.', 'error');
      return false;
    }

    const gained = Math.min(space, amount);
    s.inventory[crop.id] = (s.inventory[crop.id] || 0) + gained;
    s.stats.harvestedTotal = (s.stats.harvestedTotal || 0) + gained;
    s.stats.harvestedByCrop[crop.id] = (s.stats.harvestedByCrop[crop.id] || 0) + gained;

    plot.cropId = null;
    plot.progress = 0;
    plot.ready = false;

    const lvlUp = State.addXp(18);
    UI.toast(`+${gained} ta ${crop.name} yig‘ib olindi!`, 'success');
    if (lvlUp) UI.toast(`🎉 ${s.level}-darajaga ko‘tarildingiz!`, 'success');
    return true;
  }

  function advanceOvernightGrowth() {
    const s = State.get();
    s.plots.forEach((p) => {
      if (!State.isPlotUnlocked(p) || !p.cropId || p.ready) return;
      const mult = p.watered > 5 ? 0.55 : 0.18;
      p.progress = Math.min(1, p.progress + mult);
      p.watered = Math.max(0, p.watered - 30);
      if (p.progress >= 1) p.ready = true;
    });
    Object.values(C.ANIMALS).forEach((cfg) => {
      const count = s.animals[cfg.id] || 0;
      if (count <= 0) return;
      const ad = s.animalData[cfg.id];
      ad.readyCount = Math.min(count * 3, ad.readyCount + count);
    });
  }

  function handleInteract() {
    if (UI.isOverlayOpen() || Player.isBusy()) return;
    const s = State.get();

    if (Player.isDrivingTractor()) {
      Player.toggleTractor();
      UI.updateHud();
      UI.toast('Traktordan tushdingiz.', '');
      return;
    }

    const target = Player.getNearestTarget();
    if (!target) return;

    if (target.kind === 'plot-plant') {
      const crop = C.CROPS[s.selectedSeed] || C.CROPS.pomidor;
      if ((s.seeds[crop.id] || 0) <= 0) {
        UI.toast('Urug‘ qolmagan! Do‘kondan sotib oling.', 'warn');
        return;
      }
      s.seeds[crop.id] -= 1;
      target.plot.cropId = crop.id;
      target.plot.progress = 0;
      target.plot.ready = false;
      s.stats.plantedTotal = (s.stats.plantedTotal || 0) + 1;
      s.stats.plantedByCrop[crop.id] = (s.stats.plantedByCrop[crop.id] || 0) + 1;
      State.addXp(8);
      Player.playAction('plant', target.plot.x, target.plot.z);
      World.spawnParticles('soil', target.plot.x, 0.25, target.plot.z, 14);
      UI.toast(`${crop.name} ekildi! Endi sug‘oring.`, 'success');
      Robot.showBubble('Barakalla! Endi ekinlaringizni sug‘orishni unutmang.', 'water_reminder', 6000);
    } else if (target.kind === 'plot-no-seed') {
      UI.toast('Urug‘ yo‘q! Do‘konni ochib urug‘ sotib oling.', 'warn');
      UI.openModal('shop');
      return;
    } else if (target.kind === 'plot-water' || target.kind === 'plot-info') {
      const cost = s.upgrades.suv_nasosi ? 12 : 20;
      if (s.water < cost) {
        UI.toast('Suv idishida suv kam! Quduqdan suv oling.', 'warn');
        Robot.showBubble('Suv tugadi! Quduq yoniga borib E tugmasi bilan to‘ldiring.', 'well_tip', 5500);
        return;
      }
      s.water = Math.max(0, s.water - cost);
      target.plot.watered = 100;
      s.stats.watersDone = (s.stats.watersDone || 0) + 1;
      State.addXp(6);
      Player.playAction('water', target.plot.x, target.plot.z);
      World.spawnParticles('water', target.plot.x, 0.65, target.plot.z, 16);
      UI.toast('Ekin sug‘orildi! 💧', 'success');
    } else if (target.kind === 'plot-harvest') {
      if (harvestPlot(target.plot)) {
        Player.playAction('harvest', target.plot.x, target.plot.z);
        World.spawnParticles('harvest', target.plot.x, 0.7, target.plot.z, 18);
        Robot.showBubble('Ajoyib hosil! Ombor to‘layapti — Bozorga borib sotishingiz mumkin.', 'sell_tip', 6000);
      }
    } else if (target.kind === 'world') {
      const it = target.item;
      if (it.type === 'well') {
        s.water = State.getMaxWater();
        Player.playAction('well', it.x, it.z);
        World.triggerWellAnimation();
        UI.toast(`Suv idishi to‘ldirildi (${s.water}/${s.water})! 💧`, 'success');
      } else if (it.type === 'shop') {
        UI.openModal('shop');
      } else if (it.type === 'market') {
        UI.openModal('market');
      } else if (it.type === 'barn') {
        UI.openModal('farm');
      } else if (it.type === 'house') {
        Player.startSleepAnimation(
          () => {
            s.day += 1;
            s.timeHours = 6.5;
            advanceOvernightGrowth();
            World.updateDayNight(s.timeHours);
          },
          () => {
            State.saveGame();
            UI.updateHud();
            UI.toast(`☀️ Xayrli tong! ${s.day}-kun boshlandi. Ekinlaringiz o‘sdi!`, 'success');
          }
        );
        return;
      } else if (it.type === 'tractor') {
        Player.toggleTractor();
        UI.toast('🚜 Traktorga mindingiz! Tayyor hosillarni bosib o‘tib yig‘ing.', 'success');
      } else if (it.type === 'combine') {
        let count = 0;
        s.plots.forEach((p) => {
          if (State.isPlotUnlocked(p) && p.ready && harvestPlot(p)) {
            World.spawnParticles('harvest', p.x, 0.7, p.z, 12);
            count++;
          }
        });
        if (count > 0) {
          UI.toast(`🌾 Kombayn ${count} ta maydondan hosilni yig‘di!`, 'success');
        } else {
          UI.toast('Hozircha pishgan ekin yo‘q.', 'warn');
        }
      } else if (it.type === 'animal-zone') {
        handleAnimalZone(it.animalId, it.x, it.z);
      }
    }

    checkQuests();
    State.saveGame();
    UI.updateHud();
  }

  function handleAnimalZone(animalId, zx, zz) {
    const s = State.get();
    const count = s.animals[animalId] || 0;
    const cfg = C.ANIMALS[animalId];
    if (count <= 0) {
      UI.toast(`Hali ${cfg.name} sotib olinmagan. Do‘kondan oling!`, 'warn');
      return;
    }

    const ad = s.animalData[animalId];
    if (ad.readyCount > 0) {
      const space = State.getBarnCapacity() - State.getInventoryTotal();
      if (space <= 0) {
        UI.toast('Ombor to‘la! Mahsulotlarni Bozorda soting.', 'error');
        return;
      }
      const take = Math.min(space, ad.readyCount);
      ad.readyCount -= take;
      s.inventory[cfg.productId] = (s.inventory[cfg.productId] || 0) + take;
      State.addXp(take * 10);
      Player.playAction('harvest', zx, zz);
      World.spawnParticles('harvest', zx, 0.7, zz, 14);
      UI.toast(`+${take} ta ${cfg.productName} yig‘ildi!`, 'success');
    } else {
      ad.fedUntil = 30;
      Player.playAction('feed', zx, zz);
      World.spawnParticles('feed', zx, 0.6, zz, 16);
      UI.toast(`${cfg.name}lar boqildi! Mahsulot tezroq tayyor bo‘ladi.`, 'success');
    }
  }

  function checkQuests() {
    const s = State.get();
    let anyCompleted = false;

    C.QUESTS.forEach((q) => {
      if (s.completedQuests[q.id]) return;
      if (q.getProgress(s) >= q.target) {
        s.completedQuests[q.id] = true;
        State.addCoins(q.rewardCoins);
        const lvlUp = State.addXp(q.rewardXp);
        anyCompleted = true;
        UI.toast(`🏆 Vazifa bajarildi: "${q.title}" (+${q.rewardCoins} tanga, +${q.rewardXp} XP)`, 'success');
        if (lvlUp) {
          UI.toast(`⭐ Daraja ko‘tarildi! Endi ${s.level}-darajadasiz!`, 'success');
        }
      }
    });

    if (anyCompleted) {
      State.saveGame();
      UI.updateHud();
    }
  }

  function updateSimulation(dt) {
    const s = State.get();

    const speed = s.settings.timeSpeed || 1.0;
    s.timeHours += (dt / 18) * speed;
    if (s.timeHours >= 24) {
      s.timeHours -= 24;
      s.day += 1;
      UI.toast(`🌅 Yangi kun boshlandi: ${s.day}-kun!`, '');
    }
    World.updateDayNight(s.timeHours);

    if (s.upgrades.avto_sugorish || s.upgrades.zamonaviy_sugorish) {
      autoSprinklerTimer += dt;
      if (autoSprinklerTimer >= 4.0) {
        autoSprinklerTimer = 0;
        s.plots.forEach((p) => {
          if (State.isPlotUnlocked(p) && p.cropId && !p.ready) {
            p.watered = Math.max(p.watered, 92);
            World.spawnParticles('water', p.x + 0.5, 0.5, p.z - 0.5, 5);
          }
        });
      }
    }

    s.plots.forEach((p) => {
      if (!State.isPlotUnlocked(p) || !p.cropId || p.ready) return;
      const crop = C.CROPS[p.cropId];
      let mult = p.watered > 5 ? 1.0 : 0.25;
      if (p.group === 'greenhouse') mult *= 1.4;
      if (p.group === 'greenhouse2') mult *= 1.6;
      if (s.upgrades.zamonaviy_sugorish) mult *= 1.25;
      if (s.upgrades.quyosh_panellari) mult *= 1.3;

      p.progress = Math.min(1, p.progress + (dt / crop.growTime) * mult);
      if (p.watered > 0 && !s.upgrades.zamonaviy_sugorish) {
        p.watered = Math.max(0, p.watered - dt * 1.4);
      }
      if (p.progress >= 1) {
        p.ready = true;
        UI.toast(`${crop.icon} ${crop.name} pishdi! Yig‘ib oling.`, 'success');
      }
    });

    if (Player.isDrivingTractor()) {
      const pPos = Player.getPosition();
      const trRad = s.upgrades.oltin_traktor ? 4.2 : 2.6;
      s.plots.forEach((p) => {
        if (State.isPlotUnlocked(p) && p.ready) {
          if (Math.hypot(pPos.x - p.x, pPos.z - p.z) < trRad) {
            if (harvestPlot(p)) {
              World.spawnParticles('harvest', p.x, 0.7, p.z, 12);
              checkQuests();
              UI.updateHud();
            }
          }
        }
      });
    }

    Object.values(C.ANIMALS).forEach((cfg) => {
      const count = s.animals[cfg.id] || 0;
      if (count <= 0) return;
      const ad = s.animalData[cfg.id];
      const maxHold = count * 3;
      if (ad.readyCount >= maxHold) return;
      let rate = 1.0;
      if (ad.fedUntil > 0) {
        ad.fedUntil = Math.max(0, ad.fedUntil - dt);
        rate = 1.8;
      }
      ad.timer += dt * rate * (1 + (count - 1) * 0.25);
      if (ad.timer >= cfg.cycleSec) {
        ad.timer = 0;
        ad.readyCount = Math.min(maxHold, ad.readyCount + 1);
      }
    });

    // 6. Fruit Orchard & Beehives auto-production
    if (s.upgrades.meva_bogi) {
      s.orchardTimer = (s.orchardTimer || 0) + dt;
      if (s.orchardTimer >= 18.0) {
        s.orchardTimer = 0;
        const space = State.getBarnCapacity() - State.getInventoryTotal();
        if (space > 0) {
          const gained = Math.min(space, 3);
          s.inventory.olma = (s.inventory.olma || 0) + gained;
          UI.toast(`🍎 Mevali bog‘dan +${gained} ta olma omborga qo‘shildi!`, 'success');
        }
      }
    }

    if (s.upgrades.asalari_uyasi) {
      s.beeTimer = (s.beeTimer || 0) + dt;
      if (s.beeTimer >= 22.0) {
        s.beeTimer = 0;
        const space = State.getBarnCapacity() - State.getInventoryTotal();
        if (space > 0) {
          const gained = Math.min(space, 2);
          s.inventory.asal = (s.inventory.asal || 0) + gained;
          UI.toast(`🍯 Asalarichilikdan +${gained} ta asal omborga qo‘shildi!`, 'success');
        }
      }
    }

    if (s.upgrades.baliq_hovuzi) {
      s.fishTimer = (s.fishTimer || 0) + dt;
      if (s.fishTimer >= 20.0) {
        s.fishTimer = 0;
        const space = State.getBarnCapacity() - State.getInventoryTotal();
        if (space > 0) {
          const gained = Math.min(space, 2);
          s.inventory.baliq = (s.inventory.baliq || 0) + gained;
          UI.toast(`🐟 Baliqchilik hovuzidan +${gained} ta baliq olindi!`, 'success');
        }
      }
    }

    // Gentle Weather / Rain cycle (naturally waters outdoor crops!)
    weatherTimer -= dt;
    if (weatherTimer <= 0) {
      isRaining = !isRaining;
      weatherTimer = isRaining ? 16 : 55;
      if (isRaining) {
        UI.toast('🌧️ Yengil yomg‘ir yog‘moqda — barcha tashqi ekinlar sug‘orilmoqda!', '');
      }
    }
    if (isRaining) {
      const pPos = Player.getPosition();
      if (Math.random() < 0.45) {
        World.spawnParticles('water', pPos.x + (Math.random() - 0.5) * 14, 7.5, pPos.z + (Math.random() - 0.5) * 14, 2);
      }
      s.plots.forEach((p) => {
        if (State.isPlotUnlocked(p) && p.cropId && !p.ready && !p.inGreenhouse) {
          p.watered = Math.min(100, p.watered + dt * 12);
        }
      });
    }

    // 7. 3D AI Hired Workers update
    Workers.update(dt, totalTime, () => {
      checkQuests();
      UI.updateHud();
    });
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;
    totalTime += dt;

    const paused = UI.isOverlayOpen();

    if (startedOnce && !paused && !Player.isBusy()) {
      updateSimulation(dt);
      autoSaveTimer += dt;
      if (autoSaveTimer >= 8.0) {
        autoSaveTimer = 0;
        State.saveGame();
      }
    }

    Player.update(dt, paused);
    Robot.update(dt, totalTime, startedOnce && !paused && !Player.isBusy());
    World.updatePlotsVisuals(totalTime);
    World.updateParticlesAndProps(dt, totalTime);
    World.updateAnimalsAnimation(totalTime);
    World.render();

    if (!paused) {
      UI.updatePrompt(Player.getNearestTarget());
    } else {
      UI.updatePrompt(null);
    }

    fpsFrames += 1;
    fpsAccum += dt;
    if (fpsAccum >= 0.4) {
      const fps = Math.round(fpsFrames / fpsAccum);
      const fpsEl = document.getElementById('hud-fps');
      if (fpsEl) fpsEl.textContent = fps;
      fpsFrames = 0;
      fpsAccum = 0;
      if (startedOnce) UI.updateHud();
    }

    requestAnimationFrame(loop);
  }

  window.addEventListener('DOMContentLoaded', boot);
})();
