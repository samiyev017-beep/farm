(function () {
  window.FarmGame = window.FarmGame || {};
  const C = window.FarmGame.Config;
  const State = window.FarmGame.State;
  const World = window.FarmGame.World;

  let playerGroup, bodyPivot;
  let leftLeg, rightLeg, leftArm, rightArm, headGroup, toolHolder;
  let wateringCanMesh, sickleMesh;
  let pos = new THREE.Vector3(0, 0, 6.2);
  let velY = 0;
  let onGround = true;
  let yaw = 0;
  let pitch = 0.36;
  let camDist = 6.6;
  let charRotY = Math.PI;
  let walkPhase = 0;
  let idleTime = 0;
  let drivingTractor = false;

  let activeAction = null;
  let sleepState = null;

  const keys = Object.create(null);
  let isDraggingLook = false;
  let lastMouseX = 0;
  let lastMouseY = 0;
  let activityCb = null;
  let interactCb = null;

  function init(onActivity, onInteract) {
    activityCb = onActivity;
    interactCb = onInteract;

    const scene = World.getScene();
    playerGroup = new THREE.Group();
    bodyPivot = new THREE.Group();
    playerGroup.add(bodyPivot);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf6cfa9, roughness: 0.68 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1c, roughness: 0.85 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x3b8c47, roughness: 0.65 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x56ab61, roughness: 0.68 });
    const overallMat = new THREE.MeshStandardMaterial({ color: 0x2b588c, roughness: 0.72 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c542, roughness: 0.35, metalness: 0.5 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xe6be68, roughness: 0.78 });
    const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.55 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x4b3222, roughness: 0.82 });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e272e });
    const smileMat = new THREE.MeshBasicMaterial({ color: 0x9b4d3a });
    const packMat = new THREE.MeshStandardMaterial({ color: 0x8d5b32, roughness: 0.78 });

    // Torso + Shirt Collar + Overalls + Gold Buttons + Pocket
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.68, 14), shirtMat);
    torso.position.y = 1.04;
    torso.scale.set(1.06, 1, 0.74);
    torso.castShadow = true;
    bodyPivot.add(torso);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 6, 12), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.37;
    bodyPivot.add(collar);

    const overalls = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.295, 0.39, 14), overallMat);
    overalls.position.y = 0.88;
    overalls.scale.set(1.08, 1, 0.76);
    overalls.castShadow = true;
    bodyPivot.add(overalls);

    // Chest bib & pocket
    const bib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.08), overallMat);
    bib.position.set(0, 1.15, 0.19);
    bodyPivot.add(bib);

    [-0.12, 0.12].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.34, 0.44), overallMat);
      strap.position.set(sx, 1.19, 0);
      bodyPivot.add(strap);
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), goldMat);
      btn.position.set(sx, 1.24, 0.23);
      bodyPivot.add(btn);
    });

    // Backpack
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.16), packMat);
    pack.position.set(0, 1.08, -0.25);
    pack.castShadow = true;
    bodyPivot.add(pack);

    // Neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.14, 10), skinMat);
    neck.position.y = 1.41;
    bodyPivot.add(neck);

    // Head + Hair + Expressive Eyes (sclera + pupil) + Eyebrows + Smile + Hat
    headGroup = new THREE.Group();
    headGroup.position.y = 1.62;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat);
    head.castShadow = true;
    headGroup.add(head);

    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.246, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    hair.rotation.x = -0.22;
    headGroup.add(hair);

    [-0.085, 0.085].forEach((ex) => {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), whiteMat);
      sclera.position.set(ex, 0.03, 0.215);
      sclera.scale.set(1, 1.15, 0.55);
      headGroup.add(sclera);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.024, 7, 6), eyeMat);
      pupil.position.set(ex, 0.03, 0.232);
      headGroup.add(pupil);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.025), hairMat);
      brow.position.set(ex, 0.088, 0.225);
      headGroup.add(brow);
    });
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 7, 6), skinMat);
    nose.position.set(0, -0.015, 0.245);
    headGroup.add(nose);
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 10, Math.PI), smileMat);
    smile.rotation.z = Math.PI;
    smile.position.set(0, -0.06, 0.226);
    headGroup.add(smile);

    // Hat
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.045, 18), hatMat);
    hatBrim.position.y = 0.17;
    hatBrim.castShadow = true;
    headGroup.add(hatBrim);

    const hatRibbon = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.26, 0.06, 16), ribbonMat);
    hatRibbon.position.y = 0.21;
    headGroup.add(hatRibbon);

    const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.25, 0.19, 16), hatMat);
    hatCrown.position.y = 0.31;
    hatCrown.castShadow = true;
    headGroup.add(hatCrown);

    bodyPivot.add(headGroup);

    // Arms with rounded shoulder spheres & hands
    leftArm = new THREE.Group();
    leftArm.position.set(-0.34, 1.32, 0);
    const lShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), shirtMat);
    leftArm.add(lShoulder);
    const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.08, 0.26, 10), shirtMat);
    lSleeve.position.y = -0.12;
    leftArm.add(lSleeve);
    const lArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.065, 0.28, 10), skinMat);
    lArmMesh.position.y = -0.35;
    lArmMesh.castShadow = true;
    leftArm.add(lArmMesh);
    const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), skinMat);
    lHand.position.y = -0.5;
    leftArm.add(lHand);
    bodyPivot.add(leftArm);

    rightArm = new THREE.Group();
    rightArm.position.set(0.34, 1.32, 0);
    const rShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), shirtMat);
    rightArm.add(rShoulder);
    const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.08, 0.26, 10), shirtMat);
    rSleeve.position.y = -0.12;
    rightArm.add(rSleeve);
    const rArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.065, 0.28, 10), skinMat);
    rArmMesh.position.y = -0.35;
    rArmMesh.castShadow = true;
    rightArm.add(rArmMesh);
    const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), skinMat);
    rHand.position.y = -0.5;
    rightArm.add(rHand);

    toolHolder = new THREE.Group();
    toolHolder.position.set(0, -0.5, 0.1);

    wateringCanMesh = new THREE.Group();
    const canMat = new THREE.MeshStandardMaterial({ color: 0x2d89d6, roughness: 0.35, metalness: 0.25 });
    const metalM = new THREE.MeshStandardMaterial({ color: 0x8a9599, roughness: 0.35, metalness: 0.65 });
    const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.24, 10), canMat);
    canBody.position.z = 0.12;
    wateringCanMesh.add(canBody);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 0.26, 8), canMat);
    spout.rotation.x = Math.PI / 3;
    spout.position.set(0, 0.05, 0.28);
    wateringCanMesh.add(spout);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.03, 0.06, 8), metalM);
    nozzle.rotation.x = Math.PI / 3;
    nozzle.position.set(0, 0.12, 0.38);
    wateringCanMesh.add(nozzle);
    wateringCanMesh.visible = false;
    toolHolder.add(wateringCanMesh);

    sickleMesh = new THREE.Group();
    const woodM = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.8 });
    const steelM = new THREE.MeshStandardMaterial({ color: 0xd0d6d9, roughness: 0.28, metalness: 0.7 });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 6), woodM);
    handle.rotation.x = Math.PI / 2;
    handle.position.z = 0.08;
    sickleMesh.add(handle);
    const blade = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 10, Math.PI * 1.15), steelM);
    blade.rotation.x = Math.PI / 2;
    blade.position.set(0.02, 0, 0.24);
    sickleMesh.add(blade);
    sickleMesh.visible = false;
    toolHolder.add(sickleMesh);

    rightArm.add(toolHolder);
    bodyPivot.add(rightArm);

    // Legs & Rounded Boots
    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.14, 0.72, 0);
    const lLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.088, 0.48, 10), overallMat);
    lLegMesh.position.y = -0.24;
    lLegMesh.castShadow = true;
    leftLeg.add(lLegMesh);
    const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.27), bootMat);
    lBoot.position.set(0, -0.56, 0.04);
    lBoot.castShadow = true;
    leftLeg.add(lBoot);
    bodyPivot.add(leftLeg);

    rightLeg = new THREE.Group();
    rightLeg.position.set(0.14, 0.72, 0);
    const rLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.088, 0.48, 10), overallMat);
    rLegMesh.position.y = -0.24;
    rLegMesh.castShadow = true;
    rightLeg.add(rLegMesh);
    const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.27), bootMat);
    rBoot.position.set(0, -0.56, 0.04);
    rBoot.castShadow = true;
    rightLeg.add(rBoot);
    bodyPivot.add(rightLeg);

    const savedPos = State.get().playerPos;
    if (savedPos) {
      pos.set(savedPos.x || 0, savedPos.y || 0, savedPos.z || 6.2);
    }
    playerGroup.position.copy(pos);
    scene.add(playerGroup);

    bindInputs();
  }

  function clearKeys() {
    for (const k in keys) {
      keys[k] = false;
    }
    isDraggingLook = false;
  }

  function mapKeyToCode(e) {
    if (e.code) return e.code;
    const k = (e.key || '').toLowerCase();
    if (k === 'w' || k === 'ц') return 'KeyW';
    if (k === 's' || k === 'ы') return 'KeyS';
    if (k === 'a' || k === 'ф') return 'KeyA';
    if (k === 'd' || k === 'в') return 'KeyD';
    if (k === 'e' || k === 'у') return 'KeyE';
    if (k === ' ') return 'Space';
    return '';
  }

  function bindInputs() {
    window.addEventListener(
      'keydown',
      (e) => {
        if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
        if (e.altKey || e.ctrlKey || e.metaKey) {
          clearKeys();
          return;
        }
        const code = mapKeyToCode(e);
        if (!code) return;

        if (
          document.activeElement &&
          document.activeElement.tagName === 'BUTTON' &&
          ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyE'].includes(code)
        ) {
          document.activeElement.blur();
        }
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
          e.preventDefault();
        }

        keys[code] = true;

        if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyE'].includes(code)) {
          if (activityCb) activityCb();
        }
        if (code === 'KeyE' && !e.repeat) {
          if (interactCb) interactCb();
        }
      },
      { capture: true }
    );

    window.addEventListener(
      'keyup',
      (e) => {
        const code = mapKeyToCode(e);
        if (code) keys[code] = false;
        if (e.code) keys[e.code] = false;
        if (e.key === 'Shift') {
          keys['ShiftLeft'] = false;
          keys['ShiftRight'] = false;
        }
      },
      { capture: true }
    );

    window.addEventListener('blur', clearKeys);
    window.addEventListener('contextmenu', clearKeys);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearKeys();
    });
    document.addEventListener('pointerlockchange', clearKeys);
    document.addEventListener('pointerlockerror', clearKeys);

    const container = document.getElementById('game-container');
    container.addEventListener('mousedown', (e) => {
      if (document.activeElement && document.activeElement.tagName === 'BUTTON') {
        document.activeElement.blur();
      }
      isDraggingLook = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      if (activityCb) activityCb();
      if (e.button === 0 && container.requestPointerLock && !window.FarmGame.UI.isOverlayOpen()) {
        try {
          const res = container.requestPointerLock();
          if (res && typeof res.catch === 'function') {
            res.catch(() => {});
          }
        } catch (err) {}
      }
    });

    window.addEventListener('mouseup', () => {
      isDraggingLook = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (window.FarmGame.UI.isOverlayOpen()) return;
      const sens = 0.0028 * (State.get().settings.mouseSensitivity || 1.0);
      if (document.pointerLockElement === container) {
        yaw -= e.movementX * sens;
        pitch = Math.max(0.08, Math.min(1.15, pitch + e.movementY * sens));
        if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2 && activityCb) {
          activityCb();
        }
      } else if (isDraggingLook) {
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        yaw -= dx * sens * 1.4;
        pitch = Math.max(0.08, Math.min(1.15, pitch + dy * sens * 1.4));
        if (activityCb) activityCb();
      }
    });
  }

  function resolveCollisions(nx, nz, radius) {
    const b = World.getPlayBounds();
    let x = Math.max(b.minX, Math.min(b.maxX, nx));
    let z = Math.max(b.minZ, Math.min(b.maxZ, nz));

    const colliders = World.getColliders();
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (
        x + radius > c.minX &&
        x - radius < c.maxX &&
        z + radius > c.minZ &&
        z - radius < c.maxZ
      ) {
        const penLeft = x + radius - c.minX;
        const penRight = c.maxX - (x - radius);
        const penTop = z + radius - c.minZ;
        const penBottom = c.maxZ - (z - radius);
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);
        if (minPen === penLeft) x = c.minX - radius;
        else if (minPen === penRight) x = c.maxX + radius;
        else if (minPen === penTop) z = c.minZ - radius;
        else z = c.maxZ + radius;
      }
    }
    return { x, z };
  }

  function playAction(type, targetX, targetZ) {
    if (sleepState || drivingTractor) return;
    if (typeof targetX === 'number' && typeof targetZ === 'number') {
      const dx = targetX - pos.x;
      const dz = targetZ - pos.z;
      if (Math.hypot(dx, dz) > 0.1) {
        charRotY = Math.atan2(dx, dz);
      }
    }
    const durations = { water: 0.9, plant: 0.65, harvest: 0.65, well: 0.95, feed: 0.7 };
    activeAction = {
      type,
      timer: 0,
      duration: durations[type] || 0.65,
      targetX: targetX != null ? targetX : pos.x,
      targetZ: targetZ != null ? targetZ : pos.z,
      particleTick: 0
    };
  }

  function startSleepAnimation(onMidNight, onWakeUp) {
    if (sleepState) return;
    clearKeys();
    const bed = World.getHouseBedTransform();
    sleepState = {
      timer: 0,
      duration: 2.8,
      savedPos: pos.clone(),
      bed,
      onMidNight,
      onWakeUp,
      midDone: false
    };
    const sleepOv = document.getElementById('sleep-overlay');
    if (sleepOv) {
      sleepOv.classList.remove('hidden');
      sleepOv.style.opacity = '0';
    }
  }

  function resetBodyPose() {
    bodyPivot.position.set(0, 0, 0);
    bodyPivot.rotation.set(0, 0, 0);
    headGroup.rotation.set(0, 0, 0);
    leftLeg.rotation.set(0, 0, 0);
    rightLeg.rotation.set(0, 0, 0);
    leftArm.rotation.set(0, 0, 0);
    rightArm.rotation.set(0, 0, 0);
  }

  function updateActionAnimation(dt) {
    if (!activeAction) return false;
    activeAction.timer += dt;
    const t = Math.min(1, activeAction.timer / activeAction.duration);
    const wave = Math.sin(t * Math.PI);

    resetBodyPose();

    if (activeAction.type === 'water') {
      wateringCanMesh.visible = true;
      sickleMesh.visible = false;
      bodyPivot.rotation.x = wave * 0.25;
      rightArm.rotation.x = -0.95 - wave * 0.35;
      rightArm.rotation.z = Math.sin(t * Math.PI * 3) * 0.18;
      leftArm.rotation.x = 0.2;

      activeAction.particleTick += dt;
      if (activeAction.particleTick >= 0.1) {
        activeAction.particleTick = 0;
        const px = pos.x + Math.sin(charRotY) * 0.85;
        const pz = pos.z + Math.cos(charRotY) * 0.85;
        World.spawnParticles('water', px, 0.95, pz, 5);
      }
    } else if (activeAction.type === 'plant') {
      wateringCanMesh.visible = false;
      sickleMesh.visible = false;
      bodyPivot.position.y = -wave * 0.35;
      bodyPivot.rotation.x = wave * 0.55;
      leftLeg.rotation.x = -wave * 0.45;
      rightLeg.rotation.x = -wave * 0.45;
      leftArm.rotation.x = -0.8 * wave + Math.sin(t * Math.PI * 4) * 0.2;
      rightArm.rotation.x = -0.8 * wave - Math.sin(t * Math.PI * 4) * 0.2;
    } else if (activeAction.type === 'harvest') {
      wateringCanMesh.visible = false;
      sickleMesh.visible = true;
      bodyPivot.rotation.x = wave * 0.35;
      rightArm.rotation.x = -0.7 - Math.sin(t * Math.PI * 2) * 0.5;
      rightArm.rotation.y = Math.cos(t * Math.PI * 2) * 0.55;
      leftArm.rotation.x = -0.45 * wave;
    } else if (activeAction.type === 'well') {
      wateringCanMesh.visible = true;
      sickleMesh.visible = false;
      bodyPivot.rotation.x = wave * 0.18;
      rightArm.rotation.x = -0.85 + Math.sin(t * Math.PI * 4) * 0.45;
      leftArm.rotation.x = -0.85 - Math.sin(t * Math.PI * 4) * 0.45;
    } else if (activeAction.type === 'feed') {
      wateringCanMesh.visible = false;
      sickleMesh.visible = false;
      rightArm.rotation.x = -1.2 * Math.sin(t * Math.PI * 2);
      leftArm.rotation.x = -0.3 * wave;
    }

    if (activeAction.timer >= activeAction.duration) {
      activeAction = null;
      resetBodyPose();
    }
    return true;
  }

  function updateSleepAnimation(dt) {
    if (!sleepState) return false;
    sleepState.timer += dt;
    const t = Math.min(1, sleepState.timer / sleepState.duration);
    const bed = sleepState.bed;
    const sleepOv = document.getElementById('sleep-overlay');

    resetBodyPose();
    wateringCanMesh.visible = false;
    sickleMesh.visible = false;

    const bedPos = new THREE.Vector3(bed.footX, bed.topY, bed.footZ);

    if (t < 0.25) {
      // Ease neatly onto foot of bed and lie back so head lands squarely on the pillow!
      const p = t / 0.25;
      pos.lerpVectors(sleepState.savedPos, bedPos, p);
      bodyPivot.rotation.x = -p * (Math.PI / 2);
      charRotY = bed.rotY;
    } else if (t < 0.78) {
      pos.copy(bedPos);
      charRotY = bed.rotY;
      bodyPivot.rotation.x = -Math.PI / 2;
      bodyPivot.position.y = Math.sin(sleepState.timer * 2.8) * 0.015;
      // Arms neatly resting alongside torso
      leftArm.rotation.z = 0.08;
      rightArm.rotation.z = -0.08;
      if (sleepOv) {
        const fade = Math.sin(((t - 0.25) / 0.53) * Math.PI);
        sleepOv.style.opacity = String(Math.min(0.88, fade * 1.1));
      }
      if (t > 0.5 && !sleepState.midDone) {
        sleepState.midDone = true;
        if (sleepState.onMidNight) sleepState.onMidNight();
      }
    } else {
      // Stand up beside bed inside the room
      const p = (t - 0.78) / 0.22;
      pos.set(bed.footX + 1.25 * p, bed.topY * (1 - p), bed.footZ + 0.35 * p);
      bodyPivot.rotation.x = -(1 - p) * (Math.PI / 2);
      if (sleepOv) {
        sleepOv.style.opacity = String(Math.max(0, 0.35 * (1 - p)));
      }
    }

    playerGroup.position.copy(pos);
    playerGroup.rotation.y = charRotY;

    const cam = World.getCamera();
    if (cam) {
      cam.position.set(bed.footX + 1.9, 2.05, bed.footZ + 1.7);
      cam.lookAt(bed.footX, 0.9, (bed.footZ + bed.headZ) * 0.5);
    }

    if (sleepState.timer >= sleepState.duration) {
      if (sleepOv) sleepOv.classList.add('hidden');
      const doneCb = sleepState.onWakeUp;
      sleepState = null;
      resetBodyPose();
      pos.y = 0;
      if (doneCb) doneCb();
    }
    return true;
  }

  function update(dt, paused) {
    if (updateSleepAnimation(dt)) {
      return;
    }

    if (paused) {
      clearKeys();
      updateCamera();
      return;
    }

    idleTime += dt;

    if (updateActionAnimation(dt)) {
      playerGroup.position.copy(pos);
      playerGroup.rotation.y = charRotY;
      updateCamera();
      return;
    }

    const tool = State.get().selectedTool;
    if (wateringCanMesh && sickleMesh) {
      wateringCanMesh.visible = tool === 'water' && !drivingTractor;
      sickleMesh.visible = tool === 'harvest' && !drivingTractor;
    }

    let moveF = 0;
    let moveR = 0;
    if (keys['KeyW'] || keys['ArrowUp']) moveF += 1;
    if (keys['KeyS'] || keys['ArrowDown']) moveF -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) moveR += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) moveR -= 1;

    const isMoving = moveF !== 0 || moveR !== 0;
    const isSprinting = !!(keys['ShiftLeft'] || keys['ShiftRight']);
    const speed = drivingTractor
      ? State.get().upgrades.oltin_traktor
        ? 16.0
        : 11.5
      : isSprinting
      ? 8.2
      : 5.0;

    if (isMoving) {
      if (activityCb) activityCb();
      const fwdX = -Math.sin(yaw);
      const fwdZ = -Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);

      let vx = fwdX * moveF + rightX * moveR;
      let vz = fwdZ * moveF + rightZ * moveR;
      const len = Math.hypot(vx, vz) || 1;
      vx /= len;
      vz /= len;

      const resolved = resolveCollisions(
        pos.x + vx * speed * dt,
        pos.z + vz * speed * dt,
        drivingTractor ? 0.95 : 0.42
      );
      pos.x = resolved.x;
      pos.z = resolved.z;

      const targetRot = Math.atan2(vx, vz);
      let diff = targetRot - charRotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      charRotY += diff * Math.min(1, dt * 12);

      walkPhase += dt * (isSprinting ? 14 : 9);
    } else {
      walkPhase = 0;
    }

    if (!drivingTractor && keys['Space'] && onGround) {
      velY = 6.8;
      onGround = false;
      if (activityCb) activityCb();
    }

    if (!onGround) {
      velY -= 18.5 * dt;
      pos.y += velY * dt;
      if (pos.y <= 0) {
        pos.y = 0;
        velY = 0;
        onGround = true;
      }
    }

    resetBodyPose();
    if (drivingTractor) {
      const tr = World.getTractorGroup();
      const trInt = World.getInteractableTractor();
      if (tr) {
        tr.position.set(pos.x, 0, pos.z);
        tr.rotation.y = charRotY;
      }
      if (trInt) {
        trInt.x = pos.x;
        trInt.z = pos.z;
      }
      // Seated cleanly INSIDE tractor cab on driver seat (z=-0.45 local, hips y=1.00 world)
      const seatOffset = -0.45;
      playerGroup.position.set(
        pos.x + Math.sin(charRotY) * seatOffset,
        0.28,
        pos.z + Math.cos(charRotY) * seatOffset
      );
      playerGroup.rotation.y = charRotY;
      // Seated bent-knee & steering-wheel grip pose!
      leftLeg.rotation.x = -Math.PI / 2;
      rightLeg.rotation.x = -Math.PI / 2;
      leftArm.rotation.x = -1.05;
      rightArm.rotation.x = -1.05;
      leftArm.rotation.z = -0.15;
      rightArm.rotation.z = 0.15;
    } else {
      const bob = isMoving && onGround ? Math.abs(Math.sin(walkPhase)) * 0.05 : Math.sin(idleTime * 2) * 0.015;
      playerGroup.position.set(pos.x, pos.y + bob, pos.z);
      playerGroup.rotation.y = charRotY;
      const swing = isMoving ? Math.sin(walkPhase) * 0.65 : 0;
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftArm.rotation.x = -swing * 0.8;
      rightArm.rotation.x = tool === 'water' ? -0.45 + swing * 0.35 : swing * 0.8;
    }

    const sp = State.get().playerPos;
    sp.x = pos.x;
    sp.y = pos.y;
    sp.z = pos.z;

    updateCamera();
  }

  function updateCamera() {
    const cam = World.getCamera();
    if (!cam) return;
    const insideHouse = !drivingTractor && pos.z < -7.95 && Math.abs(pos.x) < 4.6;
    const targetDist = drivingTractor ? 9.5 : insideHouse ? 2.2 : 6.6;
    camDist += (targetDist - camDist) * 0.16;

    const effPitch = insideHouse ? Math.min(pitch, 0.35) : pitch;
    const targetY = pos.y + (drivingTractor ? 2.1 : 1.5);
    const camX = pos.x + Math.sin(yaw) * Math.cos(effPitch) * camDist;
    const rawCamY = targetY + Math.sin(effPitch) * camDist;
    const camY = insideHouse ? Math.min(2.35, Math.max(1.0, rawCamY)) : Math.max(0.9, rawCamY);
    const camZ = pos.z + Math.cos(yaw) * Math.cos(effPitch) * camDist;

    cam.position.set(camX, camY, camZ);
    cam.lookAt(pos.x, targetY, pos.z);
  }

  function getNearestTarget() {
    const s = State.get();
    if (sleepState) return null;
    if (drivingTractor) {
      return { kind: 'tractor-exit', label: 'Traktordan tushish' };
    }

    let bestPlot = null;
    let bestPlotDist = 2.15;
    for (let i = 0; i < s.plots.length; i++) {
      const p = s.plots[i];
      if (!State.isPlotUnlocked(p)) continue;
      const d = Math.hypot(pos.x - p.x, pos.z - p.z);
      if (d < bestPlotDist) {
        bestPlotDist = d;
        bestPlot = p;
      }
    }

    if (bestPlot) {
      if (bestPlot.ready) {
        const crop = C.CROPS[bestPlot.cropId];
        return { kind: 'plot-harvest', plot: bestPlot, label: `${crop.name} hosilini yig‘ish` };
      }
      if (bestPlot.cropId) {
        const pct = Math.floor(bestPlot.progress * 100);
        const wetPct = Math.floor(bestPlot.watered);
        if (s.selectedTool === 'water' || bestPlot.watered < 85) {
          return { kind: 'plot-water', plot: bestPlot, label: `Ekinni sug‘orish (Namlik ${wetPct}% • O‘sish ${pct}%)` };
        }
        return { kind: 'plot-info', plot: bestPlot, label: `O‘smoqda (${pct}% • Namlik ${wetPct}%) — Sug‘orish` };
      }
      const selCrop = C.CROPS[s.selectedSeed] || C.CROPS.pomidor;
      const seedCount = s.seeds[selCrop.id] || 0;
      if (seedCount > 0) {
        return { kind: 'plot-plant', plot: bestPlot, label: `${selCrop.name} urug‘ini ekish (${seedCount} ta)` };
      }
      return { kind: 'plot-no-seed', plot: bestPlot, label: `Urug‘ yo‘q! Do‘kondan ${selCrop.name} urug‘i oling` };
    }

    const items = World.getInteractables();
    let bestItem = null;
    let bestDist = Infinity;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.requires && !s.upgrades[it.requires]) continue;
      const d = Math.hypot(pos.x - it.x, pos.z - it.z);
      if (d <= it.radius && d < bestDist) {
        bestDist = d;
        bestItem = it;
      }
    }

    if (bestItem) {
      return { kind: 'world', item: bestItem, label: bestItem.label };
    }
    return null;
  }

  function toggleTractor() {
    if (!State.get().upgrades.traktor) return false;
    drivingTractor = !drivingTractor;
    if (!drivingTractor) {
      pos.y = 0;
      pos.x += 1.6;
    }
    return drivingTractor;
  }

  window.FarmGame.Player = {
    init,
    update,
    clearKeys,
    playAction,
    startSleepAnimation,
    isBusy: () => !!(activeAction || sleepState),
    getPosition: () => pos,
    getNearestTarget,
    isDrivingTractor: () => drivingTractor,
    toggleTractor
  };
})();
