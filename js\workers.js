(function () {
  window.FarmGame = window.FarmGame || {};
  const C = window.FarmGame.Config;
  const State = window.FarmGame.State;
  const World = window.FarmGame.World;

  const pools = {
    sugorish: [],
    ekish: [],
    traktorchi: [],
    sotuvchi: []
  };
  let sellTimer = 0;

  function buildWorkerMesh(shirtHex, hatHex, withTractor) {
    const root = new THREE.Group();

    if (withTractor) {
      const blueMat = new THREE.MeshStandardMaterial({ color: 0x2471a3, roughness: 0.45 });
      const blackMat = new THREE.MeshStandardMaterial({ color: 0x2a3033, roughness: 0.7 });
      const metalMat = new THREE.MeshStandardMaterial({ color: 0x7f8c91, roughness: 0.35, metalness: 0.6 });
      const glassMat = new THREE.MeshStandardMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.45 });

      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.65, 1.35), blueMat);
      hood.position.set(0, 0.72, 0.55);
      hood.castShadow = true;
      root.add(hood);

      const floor = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.2, 1.15), blackMat);
      floor.position.set(0, 0.62, -0.48);
      root.add(floor);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 1.3), blueMat);
      roof.position.set(0, 2.35, -0.35);
      root.add(roof);

      [[-0.58, -0.9], [0.58, -0.9], [-0.58, 0.22], [0.58, 0.22]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.65, 0.08), blueMat);
        p.position.set(px, 1.52, pz);
        root.add(p);
      });
      const ws = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.75, 0.04), glassMat);
      ws.position.set(0, 1.88, 0.22);
      root.add(ws);

      const bigW = new THREE.CylinderGeometry(0.54, 0.54, 0.32, 12);
      bigW.rotateZ(Math.PI / 2);
      const smallW = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10);
      smallW.rotateZ(Math.PI / 2);
      [[-0.78, 0.54, -0.6], [0.78, 0.54, -0.6]].forEach(([wx, wy, wz]) => {
        const w = new THREE.Mesh(bigW, blackMat);
        w.position.set(wx, wy, wz);
        root.add(w);
      });
      [[-0.74, 0.34, 0.8], [0.74, 0.34, 0.8]].forEach(([wx, wy, wz]) => {
        const w = new THREE.Mesh(smallW, blackMat);
        w.position.set(wx, wy, wz);
        root.add(w);
      });
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.8, 6), metalMat);
      ex.position.set(0.45, 1.38, 0.9);
      root.add(ex);
    }

    const char = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4caa2, roughness: 0.72 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.65 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x34495e, roughness: 0.75 });
    const hatMat = new THREE.MeshStandardMaterial({ color: hatHex, roughness: 0.75 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e272e });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.26, 0.62, 10), shirtMat);
    torso.position.y = 0.98;
    torso.castShadow = true;
    char.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), skinMat);
    head.position.y = 1.48;
    head.castShadow = true;
    char.add(head);

    [-0.07, 0.07].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), eyeMat);
      eye.position.set(ex, 1.5, 0.19);
      char.add(eye);
    });

    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.16, 10), hatMat);
    hat.position.y = 1.66;
    char.add(hat);

    const lLeg = new THREE.Group();
    lLeg.position.set(-0.12, 0.66, 0);
    const lLegM = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.56, 8), pantsMat);
    lLegM.position.y = -0.28;
    lLeg.add(lLegM);
    char.add(lLeg);

    const rLeg = new THREE.Group();
    rLeg.position.set(0.12, 0.66, 0);
    const rLegM = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.56, 8), pantsMat);
    rLegM.position.y = -0.28;
    rLeg.add(rLegM);
    char.add(rLeg);

    const lArm = new THREE.Group();
    lArm.position.set(-0.3, 1.24, 0);
    const lArmM = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.48, 8), skinMat);
    lArmM.position.y = -0.22;
    lArm.add(lArmM);
    char.add(lArm);

    const rArm = new THREE.Group();
    rArm.position.set(0.3, 1.24, 0);
    const rArmM = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.48, 8), skinMat);
    rArmM.position.y = -0.22;
    rArm.add(rArmM);
    char.add(rArm);

    if (withTractor) {
      char.position.set(0, 0.24, -0.4);
      lLeg.rotation.x = -Math.PI / 2;
      rLeg.rotation.x = -Math.PI / 2;
      lArm.rotation.x = -0.95;
      rArm.rotation.x = -0.95;
    }

    root.add(char);
    root.userData = {
      char,
      lLeg,
      rLeg,
      lArm,
      rArm,
      walkPhase: 0,
      cooldown: 0,
      isTractor: !!withTractor
    };
    return root;
  }

  function init() {
    const scene = World.getScene();
    for (let i = 0; i < 4; i++) {
      const w = buildWorkerMesh(0x2e86de, 0xf6d365, false);
      w.position.set(3.0 + i * 1.1, 0, 1.5);
      w.visible = false;
      scene.add(w);
      pools.sugorish.push(w);
    }
    for (let i = 0; i < 4; i++) {
      const f = buildWorkerMesh(0xe67e22, 0xe6be68, false);
      f.position.set(-3.0 - i * 1.1, 0, 1.5);
      f.visible = false;
      scene.add(f);
      pools.ekish.push(f);
    }
    for (let i = 0; i < 3; i++) {
      const tr = buildWorkerMesh(0x27ae60, 0x34495e, true);
      tr.position.set(-9.0 - i * 3.0, 0, 7.0);
      tr.visible = false;
      scene.add(tr);
      pools.traktorchi.push(tr);
    }
    for (let i = 0; i < 3; i++) {
      const sl = buildWorkerMesh(0x5b4b8a, 0x2c3e50, false);
      sl.position.set(7.2, 0, 7.4 + i * 1.1);
      sl.rotation.y = Math.PI * 0.75;
      sl.visible = false;
      scene.add(sl);
      pools.sotuvchi.push(sl);
    }
  }

  function syncWithState() {
    const wc = State.get().workerCounts || {};
    Object.keys(pools).forEach((role) => {
      const count = wc[role] || 0;
      pools[role].forEach((mesh, idx) => {
        mesh.visible = idx < count;
      });
    });
  }

  function moveTowards(obj, tx, tz, speed, dt) {
    const dx = tx - obj.position.x;
    const dz = tz - obj.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.95) return true;
    obj.position.x += (dx / dist) * speed * dt;
    obj.position.z += (dz / dist) * speed * dt;
    obj.rotation.y = Math.atan2(dx, dz);

    const d = obj.userData;
    d.walkPhase += dt * 9;
    if (!d.isTractor) {
      const s = Math.sin(d.walkPhase) * 0.55;
      d.lLeg.rotation.x = s;
      d.rLeg.rotation.x = -s;
      d.lArm.rotation.x = -s * 0.7;
      d.rArm.rotation.x = s * 0.7;
    }
    return false;
  }

  function idlePose(obj, timeSec) {
    const d = obj.userData;
    d.lLeg.rotation.x = 0;
    d.rLeg.rotation.x = 0;
    d.lArm.rotation.x = Math.sin(timeSec * 2) * 0.05;
    d.rArm.rotation.x = -Math.sin(timeSec * 2) * 0.05;
  }

  function update(dt, timeSec, onChanged) {
    const s = State.get();
    syncWithState();
    let changed = false;
    const claimed = new Set();

    // 1. Sug'oruvchi ishchilar (up to 4 working in parallel!)
    pools.sugorish.forEach((w, idx) => {
      if (!w.visible) return;
      w.userData.cooldown = Math.max(0, w.userData.cooldown - dt);
      const dryPlot = s.plots.find(
        (p) => !claimed.has(p.id) && State.isPlotUnlocked(p) && p.cropId && !p.ready && p.watered < 48
      );
      if (dryPlot) {
        claimed.add(dryPlot.id);
        if (moveTowards(w, dryPlot.x, dryPlot.z, 4.3, dt)) {
          idlePose(w, timeSec);
          if (w.userData.cooldown <= 0) {
            dryPlot.watered = 100;
            s.stats.watersDone = (s.stats.watersDone || 0) + 1;
            w.userData.cooldown = 1.25;
            World.spawnParticles('water', dryPlot.x, 0.75, dryPlot.z, 10);
            changed = true;
          }
        }
      } else {
        if (moveTowards(w, 3.2 + idx * 1.1, 0.6, 3.2, dt)) idlePose(w, timeSec);
      }
    });

    // 2. Dehqon ishchilar (up to 4 planting & harvesting in parallel!)
    pools.ekish.forEach((f, idx) => {
      if (!f.visible) return;
      f.userData.cooldown = Math.max(0, f.userData.cooldown - dt);
      const ripePlot = s.plots.find((p) => !claimed.has(p.id) && State.isPlotUnlocked(p) && p.ready);
      const space = State.getBarnCapacity() - State.getInventoryTotal();

      if (ripePlot && space > 0) {
        claimed.add(ripePlot.id);
        if (moveTowards(f, ripePlot.x, ripePlot.z, 4.5, dt)) {
          idlePose(f, timeSec);
          if (f.userData.cooldown <= 0) {
            const crop = C.CROPS[ripePlot.cropId];
            const amt = s.upgrades.kombayn ? Math.ceil(crop.yieldCount * 1.35) : crop.yieldCount;
            const gained = Math.min(space, amt);
            s.inventory[crop.id] = (s.inventory[crop.id] || 0) + gained;
            s.stats.harvestedTotal = (s.stats.harvestedTotal || 0) + gained;
            s.stats.harvestedByCrop[crop.id] = (s.stats.harvestedByCrop[crop.id] || 0) + gained;
            ripePlot.cropId = null;
            ripePlot.progress = 0;
            ripePlot.ready = false;
            f.userData.cooldown = 1.1;
            World.spawnParticles('harvest', ripePlot.x, 0.7, ripePlot.z, 12);
            changed = true;
          }
        }
      } else {
        const emptyPlot = s.plots.find((p) => !claimed.has(p.id) && State.isPlotUnlocked(p) && !p.cropId);
        const seedId =
          (s.seeds[s.selectedSeed] || 0) > 0
            ? s.selectedSeed
            : Object.keys(s.seeds).find((k) => (s.seeds[k] || 0) > 0);
        if (emptyPlot && seedId) {
          claimed.add(emptyPlot.id);
          if (moveTowards(f, emptyPlot.x, emptyPlot.z, 4.3, dt)) {
            idlePose(f, timeSec);
            if (f.userData.cooldown <= 0) {
              s.seeds[seedId] -= 1;
              emptyPlot.cropId = seedId;
              emptyPlot.progress = 0;
              emptyPlot.ready = false;
              s.stats.plantedTotal = (s.stats.plantedTotal || 0) + 1;
              s.stats.plantedByCrop[seedId] = (s.stats.plantedByCrop[seedId] || 0) + 1;
              f.userData.cooldown = 1.1;
              World.spawnParticles('soil', emptyPlot.x, 0.3, emptyPlot.z, 10);
              changed = true;
            }
          }
        } else if (moveTowards(f, -3.2 - idx * 1.1, 1.0, 3.2, dt)) {
          idlePose(f, timeSec);
        }
      }
    });

    // 3. Traktorchi haydovchilar (up to 3 blue tractors driving simultaneously!)
    pools.traktorchi.forEach((tr, idx) => {
      if (!tr.visible) return;
      tr.userData.cooldown = Math.max(0, tr.userData.cooldown - dt);
      const targetPlot =
        s.plots.find((p) => !claimed.has(p.id) && State.isPlotUnlocked(p) && p.ready) ||
        s.plots.find((p) => !claimed.has(p.id) && State.isPlotUnlocked(p) && p.cropId && p.watered < 55);

      if (targetPlot) {
        claimed.add(targetPlot.id);
        if (moveTowards(tr, targetPlot.x, targetPlot.z, 7.0, dt)) {
          if (tr.userData.cooldown <= 0) {
            if (targetPlot.ready) {
              const space = State.getBarnCapacity() - State.getInventoryTotal();
              if (space > 0) {
                const crop = C.CROPS[targetPlot.cropId];
                const gained = Math.min(space, s.upgrades.kombayn ? Math.ceil(crop.yieldCount * 1.35) : crop.yieldCount);
                s.inventory[crop.id] = (s.inventory[crop.id] || 0) + gained;
                s.stats.harvestedTotal = (s.stats.harvestedTotal || 0) + gained;
                s.stats.harvestedByCrop[crop.id] = (s.stats.harvestedByCrop[crop.id] || 0) + gained;
                targetPlot.cropId = null;
                targetPlot.progress = 0;
                targetPlot.ready = false;
                World.spawnParticles('harvest', targetPlot.x, 0.7, targetPlot.z, 12);
                changed = true;
              }
            } else if (targetPlot.cropId) {
              targetPlot.watered = 100;
              World.spawnParticles('water', targetPlot.x, 0.7, targetPlot.z, 8);
              changed = true;
            }
            tr.userData.cooldown = 0.9;
          }
        }
      } else {
        const ang = timeSec * 0.25 + idx * 2.1;
        moveTowards(tr, Math.cos(ang) * 10.5, 9.5 + Math.sin(ang) * 5.0, 4.2, dt);
      }
    });

    // 4. Savdo menejerlari (up to 3 managers: faster auto-sell + +10% bonus per manager!)
    const sellerCount = (s.workerCounts && s.workerCounts.sotuvchi) || 0;
    if (sellerCount > 0) {
      pools.sotuvchi.forEach((sl, idx) => {
        if (sl.visible) sl.userData.lArm.rotation.x = Math.sin(timeSec * 2.5 + idx) * 0.15;
      });
      sellTimer += dt;
      const interval = Math.max(3.5, 10.0 / sellerCount);
      if (sellTimer >= interval) {
        sellTimer = 0;
        const totalInv = State.getInventoryTotal();
        if (totalInv > 0) {
          let earned = 0;
          const bonusMult = 1.0 + sellerCount * 0.1;
          Object.keys(C.MARKET_ITEMS).forEach((id) => {
            const qty = s.inventory[id] || 0;
            if (qty > 0) {
              const price = Math.round(State.getEffectiveSellPrice(id) * bonusMult);
              earned += qty * price;
              s.stats.soldByItem[id] = (s.stats.soldByItem[id] || 0) + qty;
              s.stats.soldTotal = (s.stats.soldTotal || 0) + qty;
              s.inventory[id] = 0;
            }
          });
          if (earned > 0) {
            State.addCoins(earned);
            State.addXp(Math.max(8, Math.floor(earned / 22)));
            window.FarmGame.UI.toast(
              `💼 Savdo jamoasi (${sellerCount} ta) mahsulotlarni +${earned} tangaga sotdi!`,
              'success'
            );
            changed = true;
          }
        }
      }
    }

    if (changed && onChanged) onChanged();
  }

  window.FarmGame.Workers = {
    init,
    syncWithState,
    update
  };
})();
