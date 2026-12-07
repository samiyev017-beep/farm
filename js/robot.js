(function () {
  window.FarmGame = window.FarmGame || {};
  const C = window.FarmGame.Config;
  const State = window.FarmGame.State;
  const World = window.FarmGame.World;
  const Player = window.FarmGame.Player;

  let robotGroup, headGroup, antennaTip, leftEye, rightEye;
  const robotPos = new THREE.Vector3(1.8, 0.85, 5.2);

  let idleSeconds = 0;
  let idleModalOpen = false;
  let idleAcknowledged = false;
  let lastIdleTipKey = '';
  let lastBubbleKey = '';
  let bubbleTimeout = null;
  let autoHintCooldown = 4.0;

  function init() {
    const scene = World.getScene();
    robotGroup = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf2f8fd, roughness: 0.35, metalness: 0.15 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x2e86de, roughness: 0.4, metalness: 0.25 });
    const visorMat = new THREE.MeshStandardMaterial({ color: 0x19232d, roughness: 0.2, metalness: 0.3 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x48dbfb });
    const tipMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });

    // Rounded Capsule Body
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), bodyMat);
    body.scale.set(1, 1.15, 0.92);
    body.castShadow = true;
    robotGroup.add(body);

    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.045, 8, 16), trimMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.02;
    robotGroup.add(belt);

    // Floating side arms
    [-0.36, 0.36].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), trimMat);
      arm.scale.set(0.8, 1.5, 0.8);
      arm.position.set(ax, 0.02, 0.04);
      robotGroup.add(arm);
    });

    // Hover thruster glow ring
    const hover = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 12), eyeMat);
    hover.rotation.x = Math.PI / 2;
    hover.position.y = -0.36;
    robotGroup.add(hover);

    // Rounded Head
    headGroup = new THREE.Group();
    headGroup.position.y = 0.52;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), bodyMat);
    head.scale.set(1.12, 0.85, 0.95);
    head.castShadow = true;
    headGroup.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.08), visorMat);
    visor.position.set(0, 0.01, 0.22);
    headGroup.add(visor);

    leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), eyeMat);
    leftEye.position.set(-0.095, 0.015, 0.26);
    headGroup.add(leftEye);

    rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), eyeMat);
    rightEye.position.set(0.095, 0.015, 0.26);
    headGroup.add(rightEye);

    // Antenna
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.2, 6), trimMat);
    stem.position.set(0, 0.28, 0);
    headGroup.add(stem);

    antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), tipMat);
    antennaTip.position.set(0, 0.4, 0);
    headGroup.add(antennaTip);

    robotGroup.add(headGroup);
    robotGroup.position.copy(robotPos);
    scene.add(robotGroup);

    // Bind Robot Help Modal buttons
    const btnOk = document.getElementById('rh-understand-btn');
    if (btnOk) {
      btnOk.addEventListener('click', () => {
        closeIdleHelp(true);
      });
    }
    const btnBubbleClose = document.getElementById('robot-bubble-close');
    if (btnBubbleClose) {
      btnBubbleClose.addEventListener('click', () => {
        document.getElementById('robot-bubble').classList.add('hidden');
      });
    }
    const btnManualHelp = document.getElementById('btn-robot-help');
    if (btnManualHelp) {
      btnManualHelp.addEventListener('click', () => {
        openHelpModal(true);
      });
    }
  }

  function buildAdviceCandidates() {
    const s = State.get();
    const unlockedPlots = s.plots.filter((p) => State.isPlotUnlocked(p));
    const plantedPlots = unlockedPlots.filter((p) => !!p.cropId);
    const readyPlots = unlockedPlots.filter((p) => p.ready);
    const dryPlots = plantedPlots.filter((p) => !p.ready && p.watered < 25);
    const emptyPlots = unlockedPlots.filter((p) => !p.cropId);
    const totalSeeds = Object.values(s.seeds).reduce((a, b) => a + (b || 0), 0);
    const totalInv = State.getInventoryTotal();

    const candidates = [];

    if (readyPlots.length > 0) {
      const sample = C.CROPS[readyPlots[0].cropId];
      candidates.push({
        key: 'harvest_ready',
        bubble: `${sample.name}laringiz tayyor! Ularni E tugmasi bilan yig‘ib olib, bozorga soting.`,
        idle: 'Hosilni yig‘ib, bozorga olib boring.',
        actionLabel: 'Bozorni ko‘rish',
        actionTab: 'market'
      });
    }

    if (dryPlots.length > 0) {
      if (s.water < 20) {
        candidates.push({
          key: 'need_water_well',
          bubble: 'Suv idishingiz bo‘shab qolibdi! Quduq yoniga borib E tugmasini bosing.',
          idle: 'Quduqdan suv olib, ekinlaringizni sug‘oring.'
        });
      } else {
        candidates.push({
          key: 'need_water_crops',
          bubble: 'Barakalla! Endi ekinlaringizni sug‘orishni unutmang — yoniga borib E bosing.',
          idle: 'Quduqdan suv olib, ekinlaringizni sug‘oring.'
        });
      }
    }

    if (totalSeeds === 0 && plantedPlots.length === 0) {
      candidates.push({
        key: 'buy_seeds',
        bubble: 'Avval do‘konga boring va pomidor urug‘ini sotib oling. Keyin yerga eking.',
        idle: 'Do‘konga borib urug‘ sotib oling va yeringizga eking.',
        actionLabel: 'Do‘konni ochish',
        actionTab: 'shop'
      });
    } else if (totalSeeds > 0 && emptyPlots.length > 0) {
      candidates.push({
        key: 'plant_seeds',
        bubble: 'Sizda urug‘lar bor! Bo‘sh ekin maydoniga boring va E tugmasi bilan eking.',
        idle: 'Bo‘sh yerga boring va E tugmasini bosib urug‘ eking.'
      });
    }

    if (totalInv > 0) {
      candidates.push({
        key: 'sell_market',
        bubble: 'Omborda hosil yig‘ilgan! Bozorga borib mahsulotlarni soting va tanga ishlang.',
        idle: 'Hosilni bozorga olib borib soting va daromad oling.',
        actionLabel: 'Bozorni ochish',
        actionTab: 'market'
      });
    }

    const totalAnimals = (s.animals.tovuq || 0) + (s.animals.qoy || 0) + (s.animals.sigir || 0);
    if (totalAnimals > 0) {
      const hasAnimalProducts =
        (s.animalData.tovuq.readyCount || 0) +
        (s.animalData.qoy.readyCount || 0) +
        (s.animalData.sigir.readyCount || 0) > 0;
      candidates.push({
        key: hasAnimalProducts ? 'collect_animals' : 'care_animals',
        bubble: hasAnimalProducts
          ? 'Hayvonlaringizdan tuxum, jun yoki sut tayyor! Yonlariga borib E tugmasini bosing.'
          : 'Hayvonlaringizga g‘amxo‘rlik qiling — ularni boqsangiz tezroq mahsulot beradi.',
        idle: 'Hayvonlaringizga g‘amxo‘rlik qiling.'
      });
    }

    if (s.coins >= 450 && (!s.upgrades.yangi_yer_1 || !s.upgrades.tovuqxona || !s.upgrades.issiqxona)) {
      candidates.push({
        key: 'expand_farm',
        bubble: 'Sizda yetarli pul bor. Endi yangi yer sotib olib, fermangizni kengaytirishingiz mumkin!',
        idle: 'Yangi yer sotib olib, fermangizni kengaytiring.',
        actionLabel: 'Do‘konni ochish',
        actionTab: 'shop'
      });
    }

    // Extra non-repeating tips when player is waiting for crops or everything is done
    candidates.push({
      key: 'new_goal',
      bubble: 'Ajoyib ketayapsiz! Topshiriqlarni tekshiring va fermangiz darajasini oshiring.',
      idle: 'Keling, yangi maqsad ochamiz!',
      actionLabel: 'Topshiriqlar',
      actionTab: 'quests'
    });
    candidates.push({
      key: 'explore_controls',
      bubble: 'Maslahat: Shift bilan yuguring, Space bilan sakrang, sichqoncha bilan atrofni ko‘ring.',
      idle: 'Ekin maydonlari va uyingizni aylanib chiqing, yangi urug‘lar sinab ko‘ring!'
    });

    return candidates;
  }

  function pickNonRepeatingAdvice(lastKey) {
    const list = buildAdviceCandidates();
    const diff = list.find((c) => c.key !== lastKey);
    return diff || list[0];
  }

  function showBubble(text, key, durationMs) {
    if (key && key === lastBubbleKey) return;
    if (key) lastBubbleKey = key;

    const el = document.getElementById('robot-bubble');
    const txt = document.getElementById('robot-bubble-text');
    if (!el || !txt) return;
    txt.textContent = text;
    el.classList.remove('hidden');

    if (bubbleTimeout) clearTimeout(bubbleTimeout);
    bubbleTimeout = setTimeout(() => {
      el.classList.add('hidden');
    }, durationMs || 7000);
  }

  function speakGreeting() {
    showBubble(
      'Salom! Ferma hayotiga xush kelibsiz! Keling, avval yeringizga pomidor ekamiz.',
      'welcome',
      8500
    );
  }

  function notifyContextual(forceKey, customText) {
    if (customText) {
      showBubble(customText, forceKey || null, 6500);
      return;
    }
    const adv = pickNonRepeatingAdvice(lastBubbleKey);
    if (adv) {
      showBubble(adv.bubble, adv.key, 6500);
    }
  }

  function openHelpModal(isManual) {
    const modal = document.getElementById('robot-help-modal');
    const greetingEl = document.getElementById('rh-greeting');
    const adviceEl = document.getElementById('rh-advice');
    const quickBtn = document.getElementById('rh-quick-action');
    if (!modal || !adviceEl) return;

    const adv = pickNonRepeatingAdvice(lastIdleTipKey);
    lastIdleTipKey = adv.key;

    greetingEl.textContent = isManual
      ? 'Salom! Qanday yordam kerak? Hozirgi eng foydali qadam:'
      : 'Salom! Nima qilishni bilmay qoldingizmi? Men sizga yordam beraman!';
    adviceEl.textContent = isManual ? adv.bubble : adv.idle;

    if (adv.actionTab) {
      quickBtn.textContent = adv.actionLabel || 'Ochish';
      quickBtn.classList.remove('hidden');
      quickBtn.onclick = () => {
        closeIdleHelp(true);
        window.FarmGame.UI.openModal(adv.actionTab);
      };
    } else {
      quickBtn.classList.add('hidden');
    }

    if (document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
    Player.clearKeys();
    modal.classList.remove('hidden');
    idleModalOpen = true;
  }

  function closeIdleHelp(acknowledgedByUser) {
    const modal = document.getElementById('robot-help-modal');
    if (modal) modal.classList.add('hidden');
    idleModalOpen = false;
    idleSeconds = 0;
    if (acknowledgedByUser) {
      idleAcknowledged = true;
    }
  }

  function onPlayerActivity() {
    idleSeconds = 0;
    idleAcknowledged = false;
    if (idleModalOpen) {
      closeIdleHelp(false);
    }
  }

  function update(dt, timeSec, isPlaying) {
    // 3D Companion follow + hover animation
    if (robotGroup) {
      const pPos = Player.getPosition();
      const targetX = pPos.x + 1.45;
      const targetZ = pPos.z - 0.9;
      robotPos.x += (targetX - robotPos.x) * Math.min(1, dt * 3.2);
      robotPos.z += (targetZ - robotPos.z) * Math.min(1, dt * 3.2);
      robotPos.y = 0.85 + Math.sin(timeSec * 3.0) * 0.14;

      robotGroup.position.copy(robotPos);
      robotGroup.lookAt(pPos.x, robotPos.y, pPos.z);

      if (headGroup) {
        headGroup.rotation.z = Math.sin(timeSec * 1.8) * 0.06;
      }
      if (antennaTip) {
        antennaTip.scale.setScalar(0.9 + Math.sin(timeSec * 5) * 0.15);
      }
    }

    if (!isPlaying) return;

    // Periodic contextual nudge if idle for a few seconds or state shifted
    autoHintCooldown -= dt;
    if (autoHintCooldown <= 0) {
      autoHintCooldown = 26;
      const adv = pickNonRepeatingAdvice(lastBubbleKey);
      if (adv) showBubble(adv.bubble, adv.key, 6000);
    }

    // 10-second inactivity check
    if (State.get().settings.idleHelpEnabled && !idleModalOpen && !idleAcknowledged) {
      idleSeconds += dt;
      if (idleSeconds >= 10.0) {
        openHelpModal(false);
      }
    }
  }

  window.FarmGame.Robot = {
    init,
    update,
    onPlayerActivity,
    speakGreeting,
    notifyContextual,
    showBubble,
    openHelpModal,
    closeIdleHelp,
    isIdleModalOpen: () => idleModalOpen,
    getIdleSeconds: () => idleSeconds
  };
})();
