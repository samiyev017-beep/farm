(function () {
  window.FarmGame = window.FarmGame || {};
  const C = window.FarmGame.Config;
  const State = window.FarmGame.State;

  let scene, camera, renderer;
  let sunLight, hemiLight, moonLight;
  let sunSphere, moonSphere, skyMesh, skyUniforms, starPoints, starMat;
  let wellCrankGroup, wellRopeMesh, wellBucketMesh, pondWaterMesh, windmillBlades, millBlades;
  let wellAnimTimer = 0;

  let nightLights = [];
  let nightEmissives = [];
  let colliders = [];
  let interactables = [];
  let clouds = [];
  let chimneySmoke = [];
  const particles = [];

  const plotMeshes = [];
  const dynamicGroups = {};
  const animalEntities = { tovuq: [], qoy: [], echki: [], sigir: [] };
  let tractorGroup = null;
  let tractorDefaultPos = { x: -4.2, z: -4.0, rotY: 0.4 };

  const MAT = {};
  const TEX = {};

  function makeCanvasTexture(size, drawFn, repeatX, repeatY, isDataBump) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    if (!isDataBump) tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (repeatX || repeatY) {
      tex.repeat.set(repeatX || 1, repeatY || 1);
    }
    return tex;
  }

  function initProceduralTexturesAndMaterials() {
    TEX.grass = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#5ca340';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 900; i++) {
        const x = (i * 73) % s;
        const y = (i * 137) % s;
        ctx.fillStyle = i % 4 === 0 ? '#6db84d' : i % 4 === 1 ? '#4e9134' : i % 4 === 2 ? '#78c258' : '#48822e';
        ctx.fillRect(x, y, 2, 5 + (i % 4));
      }
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,244,160,0.5)' : 'rgba(255,255,255,0.4)';
        ctx.fillRect((i * 97) % s, (i * 59) % s, 3, 3);
      }
    }, 18, 18);

    TEX.grassOuter = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#4a8535';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 500; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#3f762c' : '#579440';
        ctx.fillRect((i * 53) % s, (i * 89) % s, 4, 6);
      }
    }, 36, 36);

    TEX.path = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#c4a678';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 550; i++) {
        const x = (i * 61) % s;
        const y = (i * 113) % s;
        ctx.fillStyle = i % 3 === 0 ? '#b29162' : i % 3 === 1 ? '#d7ba8d' : '#9c7e54';
        ctx.beginPath();
        ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }, 2, 8);

    TEX.soilDry = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#7e5635';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 32) {
        ctx.fillStyle = '#5e3c20';
        ctx.fillRect(0, y, s, 10);
        ctx.fillStyle = '#926743';
        ctx.fillRect(0, y + 12, s, 12);
      }
      for (let i = 0; i < 320; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#694426' : '#9c704c';
        ctx.fillRect((i * 47) % s, (i * 83) % s, 3, 3);
      }
    }, 1, 1);

    TEX.soilWet = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#432815';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 32) {
        ctx.fillStyle = '#2d180a';
        ctx.fillRect(0, y, s, 10);
        ctx.fillStyle = '#55341d';
        ctx.fillRect(0, y + 12, s, 12);
      }
    }, 1, 1);

    TEX.soilBump = makeCanvasTexture(128, (ctx, s) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 16) {
        ctx.fillStyle = '#303030';
        ctx.fillRect(0, y, s, 5);
        ctx.fillStyle = '#dcdcdc';
        ctx.fillRect(0, y + 6, s, 6);
      }
    }, 1, 1, true);

    TEX.wood = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#986232';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 32) {
        ctx.fillStyle = '#6c421e';
        ctx.fillRect(0, y, s, 3);
        ctx.fillStyle = '#a9703d';
        ctx.fillRect(0, y + 5, s, 12);
      }
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = 'rgba(70,40,15,0.22)';
        ctx.fillRect((i * 59) % s, (i * 31) % s, 18, 2);
      }
    }, 1, 1);

    TEX.roofRed = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#c24b37';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 24) {
        ctx.fillStyle = '#943121';
        ctx.fillRect(0, y, s, 4);
        ctx.fillStyle = '#d45a45';
        ctx.fillRect(0, y + 5, s, 6);
        for (let x = (y % 48 === 0 ? 0 : 16); x < s; x += 32) {
          ctx.fillStyle = '#8a2b1c';
          ctx.fillRect(x, y, 3, 24);
        }
      }
    }, 2, 2);

    TEX.barn = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#b83c2f';
      ctx.fillRect(0, 0, s, s);
      for (let x = 0; x < s; x += 24) {
        ctx.fillStyle = '#8d281d';
        ctx.fillRect(x, 0, 3, s);
        ctx.fillStyle = '#c94a3d';
        ctx.fillRect(x + 4, 0, 8, s);
      }
    }, 2, 2);

    TEX.stone = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#969ba1';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 32) {
        ctx.fillStyle = '#6f747a';
        ctx.fillRect(0, y, s, 3);
        for (let x = (y % 64 === 0 ? 0 : 22); x < s; x += 44) {
          ctx.fillStyle = '#6f747a';
          ctx.fillRect(x, y, 3, 32);
          ctx.fillStyle = (x + y) % 3 === 0 ? '#a7acb2' : '#888d93';
          ctx.fillRect(x + 4, y + 4, 36, 24);
        }
      }
    }, 2, 1);

    MAT.grass = new THREE.MeshStandardMaterial({ map: TEX.grass, roughness: 0.92, metalness: 0.0 });
    MAT.grassDark = new THREE.MeshStandardMaterial({ map: TEX.grassOuter, roughness: 0.96 });
    MAT.dirtPath = new THREE.MeshStandardMaterial({ map: TEX.path, roughness: 0.88 });
    MAT.soilDry = new THREE.MeshStandardMaterial({ map: TEX.soilDry, bumpMap: TEX.soilBump, bumpScale: 0.06, roughness: 0.94 });
    MAT.soilWet = new THREE.MeshStandardMaterial({ map: TEX.soilWet, bumpMap: TEX.soilBump, bumpScale: 0.06, roughness: 0.32, metalness: 0.08 });
    MAT.wood = new THREE.MeshStandardMaterial({ map: TEX.wood, bumpMap: TEX.wood, bumpScale: 0.025, roughness: 0.82 });
    MAT.woodDark = new THREE.MeshStandardMaterial({ color: 0x573518, roughness: 0.86 });
    MAT.wallCream = new THREE.MeshStandardMaterial({ color: 0xf7eed9, roughness: 0.85 });
    MAT.wallBarn = new THREE.MeshStandardMaterial({ map: TEX.barn, bumpMap: TEX.barn, bumpScale: 0.03, roughness: 0.8 });
    MAT.roofRed = new THREE.MeshStandardMaterial({ map: TEX.roofRed, bumpMap: TEX.roofRed, bumpScale: 0.05, roughness: 0.68 });
    MAT.roofBlue = new THREE.MeshStandardMaterial({ color: 0x356c99, roughness: 0.68 });
    MAT.stone = new THREE.MeshStandardMaterial({ map: TEX.stone, bumpMap: TEX.stone, bumpScale: 0.05, roughness: 0.88 });
    MAT.water = new THREE.MeshStandardMaterial({ color: 0x2c8fd6, roughness: 0.14, metalness: 0.25, transparent: true, opacity: 0.86 });
    MAT.metal = new THREE.MeshStandardMaterial({ color: 0x7f8c91, roughness: 0.32, metalness: 0.62 });
    MAT.solar = new THREE.MeshStandardMaterial({ color: 0x16386b, roughness: 0.18, metalness: 0.55 });
    MAT.yellow = new THREE.MeshStandardMaterial({ color: 0xf3c623, roughness: 0.5 });
    MAT.red = new THREE.MeshStandardMaterial({ color: 0xd93832, roughness: 0.48 });
    MAT.blue = new THREE.MeshStandardMaterial({ color: 0x2d82c4, roughness: 0.42 });
    MAT.sofa = new THREE.MeshStandardMaterial({ color: 0xb85a3a, roughness: 0.82 });
    MAT.white = new THREE.MeshStandardMaterial({ color: 0xfafbf7, roughness: 0.72 });
    MAT.black = new THREE.MeshStandardMaterial({ color: 0x2a3033, roughness: 0.7 });
    MAT.hay = new THREE.MeshStandardMaterial({ color: 0xe2be56, roughness: 0.92 });
    MAT.glass = new THREE.MeshStandardMaterial({
      color: 0xbfe9ff,
      roughness: 0.12,
      metalness: 0.15,
      transparent: true,
      opacity: 0.42
    });
    MAT.leaf1 = new THREE.MeshStandardMaterial({ color: 0x429844, roughness: 0.84 });
    MAT.leaf2 = new THREE.MeshStandardMaterial({ color: 0x2f7835, roughness: 0.86 });
    MAT.leafLight = new THREE.MeshStandardMaterial({ color: 0x63b753, roughness: 0.8 });
    MAT.windowGlow = new THREE.MeshBasicMaterial({ color: 0x8db6d1 });
    MAT.lampGlow = new THREE.MeshBasicMaterial({ color: 0xe6e7ea });
    MAT.readyGlow = new THREE.MeshStandardMaterial({
      color: 0xffd34e,
      emissive: 0xd99b18,
      emissiveIntensity: 0.7,
      roughness: 0.22
    });
  }

  function makeBox(w, h, d, mat, x, y, z, castShadow) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x || 0, y || 0, z || 0);
    if (castShadow) mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function init(container) {
    initProceduralTexturesAndMaterials();
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x88d1f7);
    scene.fog = new THREE.FogExp2(0xa6dcf5, 0.0032);

    camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 280);
    camera.position.set(0, 6, 14);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    applyQualitySettings();
    container.appendChild(renderer.domElement);

    buildSkyDomeAndStars();

    hemiLight = new THREE.HemisphereLight(0xe4f6ff, 0x4f7839, 0.82);
    scene.add(hemiLight);

    sunLight = new THREE.DirectionalLight(0xfff4d9, 1.18);
    sunLight.position.set(22, 34, 18);
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.bias = -0.0007;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 130;
    const sc = 45;
    sunLight.shadow.camera.left = -sc;
    sunLight.shadow.camera.right = sc;
    sunLight.shadow.camera.top = sc;
    sunLight.shadow.camera.bottom = -sc;
    scene.add(sunLight);

    moonLight = new THREE.DirectionalLight(0x88b3ff, 0.32);
    moonLight.position.set(-16, 24, -14);
    scene.add(moonLight);

    sunSphere = new THREE.Mesh(
      new THREE.SphereGeometry(2.8, 16, 14),
      new THREE.MeshBasicMaterial({ color: 0xffe57f })
    );
    scene.add(sunSphere);

    moonSphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.7, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xe2eeff })
    );
    scene.add(moonSphere);

    buildClouds();
    buildTerrainAndPond();
    buildScenicWindmill();
    buildHouse();
    buildWell();
    buildBarn();
    buildShopAndMarketStalls();
    buildTreesAndNature();
    buildLamps();
    buildAllPlots();
    buildUpgradableStructures();

    syncWorldWithState();

    window.addEventListener('resize', onResize);
    return { scene, camera, renderer };
  }

  function buildSkyDomeAndStars() {
    skyUniforms = {
      topColor: { value: new THREE.Color(0x4a9de0) },
      bottomColor: { value: new THREE.Color(0xcceeff) }
    };
    const skyMat = new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition).y;
          float t = pow(max(h, 0.0), 0.55);
          gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false
    });
    skyMesh = new THREE.Mesh(new THREE.SphereGeometry(185, 20, 14), skyMat);
    scene.add(skyMesh);

    const starPositions = [];
    for (let i = 0; i < 240; i++) {
      const theta = (i * 2.39996) % (Math.PI * 2);
      const phi = Math.acos(0.15 + ((i * 0.618) % 0.85));
      const r = 165;
      starPositions.push(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
      );
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
    starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.5, transparent: true, opacity: 0 });
    starPoints = new THREE.Points(starGeo, starMat);
    scene.add(starPoints);
  }

  function applyQualitySettings() {
    if (!renderer) return;
    const s = State.get().settings;
    const cap = s.quality === 'low' ? 0.9 : s.quality === 'high' ? 1.5 : 1.25;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
    renderer.shadowMap.enabled = !!s.shadows;
    if (sunLight) sunLight.castShadow = !!s.shadows;
  }

  function onResize() {
    if (!camera || !renderer) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  function buildClouds() {
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96 });
    const puffGeo = new THREE.SphereGeometry(1.6, 9, 7);
    for (let i = 0; i < 10; i++) {
      const g = new THREE.Group();
      for (let p = 0; p < 5; p++) {
        const puff = new THREE.Mesh(puffGeo, cloudMat);
        puff.position.set((p - 2) * 1.4, (p % 2) * 0.45, ((p * 3) % 2) * 0.55);
        puff.scale.set(1 + (p % 2) * 0.4, 0.72, 0.92);
        g.add(puff);
      }
      g.position.set(-65 + i * 16, 24 + (i % 3) * 3.5, -40 + (i % 4) * 22);
      g.userData = { speed: 0.35 + (i % 3) * 0.18 };
      scene.add(g);
      clouds.push(g);
    }
  }

  function buildTerrainAndPond() {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), MAT.grassDark);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    scene.add(ground);

    // Huge 130x120 cultivated estate grass meadow
    const farmGround = new THREE.Mesh(new THREE.PlaneGeometry(130, 120), MAT.grass);
    farmGround.rotation.x = -Math.PI / 2;
    farmGround.position.set(0, 0, 4);
    farmGround.receiveShadow = true;
    scene.add(farmGround);

    // North-south central avenue reaching South Mega Field (#6) and beyond
    const path1 = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 54.0), MAT.dirtPath);
    path1.rotation.x = -Math.PI / 2;
    path1.position.set(0, 0.015, 16.0);
    path1.receiveShadow = true;
    scene.add(path1);

    // East-west broad avenue connecting West Agro-Markaz / Coops to East Mega Field / Dairy
    const path2 = new THREE.Mesh(new THREE.PlaneGeometry(88.0, 3.2), MAT.dirtPath);
    path2.rotation.x = -Math.PI / 2;
    path2.position.set(0, 0.016, 0.5);
    path2.receiveShadow = true;
    scene.add(path2);

    for (let z = -6.5; z <= 32.0; z += 1.7) {
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.05, 7), MAT.stone);
      stone.position.set((Math.round(z) % 2 === 0 ? 0.28 : -0.28), 0.025, z);
      stone.receiveShadow = true;
      scene.add(stone);
    }

    // Scenic Pond with Wooden Pier at (15.0, 0, 15.8)
    const pondGroup = new THREE.Group();
    const bank = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.8, 0.14, 16), MAT.dirtPath);
    bank.position.set(15.0, 0.04, 15.8);
    bank.receiveShadow = true;
    pondGroup.add(bank);

    pondWaterMesh = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 0.16, 16), MAT.water);
    pondWaterMesh.position.set(15.0, 0.08, 15.8);
    pondGroup.add(pondWaterMesh);

    for (let a = 0; a < 10; a++) {
      const ang = (a / 10) * Math.PI * 2;
      const sx = 15.0 + Math.cos(ang) * 4.0;
      const sz = 15.8 + Math.sin(ang) * 4.0;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), MAT.stone);
      rock.position.set(sx, 0.18, sz);
      rock.scale.set(1.2, 0.65, 1.0);
      pondGroup.add(rock);
    }
    pondGroup.add(makeBox(1.5, 0.14, 2.5, MAT.wood, 12.1, 0.25, 15.8, true));
    pondGroup.add(makeBox(0.16, 0.55, 0.16, MAT.woodDark, 11.5, 0.25, 14.8));
    pondGroup.add(makeBox(0.16, 0.55, 0.16, MAT.woodDark, 11.5, 0.25, 16.8));
    scene.add(pondGroup);

    // Huge Estate Fence (-58..58, -40..48)
    const fenceGroup = new THREE.Group();
    const minX = -58, maxX = 58, minZ = -40, maxZ = 48;
    for (let x = minX; x <= maxX; x += 4.5) {
      fenceGroup.add(makeBox(0.24, 1.15, 0.24, MAT.woodDark, x, 0.57, minZ, true));
      fenceGroup.add(makeBox(0.24, 1.15, 0.24, MAT.woodDark, x, 0.57, maxZ, true));
    }
    for (let z = minZ; z <= maxZ; z += 3.3) {
      fenceGroup.add(makeBox(0.24, 1.15, 0.24, MAT.woodDark, minX, 0.57, z, true));
      fenceGroup.add(makeBox(0.24, 1.15, 0.24, MAT.woodDark, maxX, 0.57, z, true));
    }
    [0.45, 0.88].forEach((ry) => {
      fenceGroup.add(makeBox(maxX - minX, 0.11, 0.08, MAT.wood, 0, ry, minZ));
      fenceGroup.add(makeBox(maxX - minX, 0.11, 0.08, MAT.wood, 0, ry, maxZ));
      fenceGroup.add(makeBox(0.08, 0.11, maxZ - minZ, MAT.wood, minX, ry, 0));
      fenceGroup.add(makeBox(0.08, 0.11, maxZ - minZ, MAT.wood, maxX, ry, 0));
    });
    scene.add(fenceGroup);

    // Distant Hills & Mountains
    const hillGeo = new THREE.ConeGeometry(20, 14, 8);
    const hillMat1 = new THREE.MeshStandardMaterial({ color: 0x4b8a3a, roughness: 0.95 });
    const hillMat2 = new THREE.MeshStandardMaterial({ color: 0x3b7433, roughness: 0.95 });
    const mtnMat = new THREE.MeshStandardMaterial({ color: 0x5c6d7e, roughness: 0.9 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.85 });

    [
      [-65, 5.5, -58], [-22, 6, -68], [28, 5.5, -62], [68, 6, -50],
      [-72, 5, 18], [72, 5, 22], [0, 5, 75], [-54, 4.5, 62], [56, 4.8, 60]
    ].forEach(([hx, hy, hz], i) => {
      const hill = new THREE.Mesh(hillGeo, i % 2 === 0 ? hillMat1 : hillMat2);
      hill.position.set(hx, hy - 0.5, hz);
      hill.scale.set(1.35, 1, 1.2);
      scene.add(hill);
    });

    [[-46, -92, 26], [8, -100, 34], [54, -88, 24]].forEach(([mx, mz, mh]) => {
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(22, mh, 7), mtnMat);
      mtn.position.set(mx, mh / 2 - 1, mz);
      scene.add(mtn);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(7.6, mh * 0.36, 7), snowMat);
      cap.position.set(mx, mh * 0.83 - 1, mz);
      scene.add(cap);
    });
  }

  function buildScenicWindmill() {
    const wm = new THREE.Group();
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.8, 7.6, 8), MAT.wallCream);
    tower.position.set(-28, 3.8, -32);
    tower.castShadow = true;
    wm.add(tower);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.9, 8), MAT.roofRed);
    roof.position.set(-28, 8.5, -32);
    wm.add(roof);

    windmillBlades = new THREE.Group();
    windmillBlades.position.set(-28, 6.7, -30.6);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      arm.add(makeBox(0.16, 3.6, 0.1, MAT.woodDark, 0, 1.8, 0));
      arm.add(makeBox(0.75, 2.6, 0.04, MAT.white, 0.42, 2.1, 0.04));
      windmillBlades.add(arm);
    }
    wm.add(windmillBlades);
    scene.add(wm);
  }

  function addGableRoof(parent, width, depth, ridgeHeight, mat, centerX, centerY, centerZ, gableMat) {
    const halfW = width / 2 + 0.35;
    const slopeLen = Math.hypot(halfW, ridgeHeight);
    const angle = Math.atan2(ridgeHeight, halfW);

    const leftSlope = makeBox(slopeLen, 0.18, depth + 0.7, mat, centerX - halfW / 2, centerY + ridgeHeight / 2, centerZ, true);
    leftSlope.rotation.z = angle;
    parent.add(leftSlope);

    const rightSlope = makeBox(slopeLen, 0.18, depth + 0.7, mat, centerX + halfW / 2, centerY + ridgeHeight / 2, centerZ, true);
    rightSlope.rotation.z = -angle;
    parent.add(rightSlope);

    const wallM = (gableMat || MAT.wallCream).clone();
    wallM.side = THREE.DoubleSide;
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-width / 2, 0);
    gableShape.lineTo(width / 2, 0);
    gableShape.lineTo(0, ridgeHeight);
    gableShape.closePath();
    const gableGeo = new THREE.ShapeGeometry(gableShape);
    const frontGable = new THREE.Mesh(gableGeo, wallM);
    frontGable.position.set(centerX, centerY - 0.05, centerZ + depth / 2 - 0.12);
    parent.add(frontGable);
    const backGable = new THREE.Mesh(gableGeo, wallM);
    backGable.rotation.y = Math.PI;
    backGable.position.set(centerX, centerY - 0.05, centerZ - depth / 2 + 0.12);
    parent.add(backGable);

    parent.add(makeBox(0.26, 0.24, depth + 0.76, MAT.woodDark, centerX, centerY + ridgeHeight + 0.05, centerZ));
  }

  function addInteriorFurniture(group, bedX, bedZ, sofaX, sofaZ) {
    // Rug
    group.add(makeBox(2.4, 0.04, 2.5, MAT.red, 0, 0.29, -10.5));
    // Wooden Bed (2.25m long along Z, pillow at bedZ - 0.78, foot at bedZ + 0.85)
    group.add(makeBox(1.45, 0.34, 2.2, MAT.wood, bedX, 0.43, bedZ));
    group.add(makeBox(1.5, 0.8, 0.14, MAT.woodDark, bedX, 0.72, bedZ - 1.08));
    group.add(makeBox(1.34, 0.18, 1.65, MAT.blue, bedX, 0.67, bedZ + 0.14));
    group.add(makeBox(1.0, 0.16, 0.48, MAT.white, bedX, 0.74, bedZ - 0.75));

    // Cozy Indoor Sofa / Divan on opposite side!
    group.add(makeBox(1.75, 0.32, 0.85, MAT.sofa, sofaX, 0.44, sofaZ));
    group.add(makeBox(1.75, 0.48, 0.2, MAT.sofa, sofaX, 0.78, sofaZ - 0.34));
    group.add(makeBox(0.2, 0.44, 0.85, MAT.sofa, sofaX - 0.8, 0.62, sofaZ));
    group.add(makeBox(0.2, 0.44, 0.85, MAT.sofa, sofaX + 0.8, 0.62, sofaZ));
    group.add(makeBox(0.36, 0.26, 0.18, MAT.yellow, sofaX - 0.4, 0.72, sofaZ - 0.12));
    group.add(makeBox(0.36, 0.26, 0.18, MAT.yellow, sofaX + 0.4, 0.72, sofaZ - 0.12));
  }

  function buildHouse() {
    const winMat = MAT.windowGlow.clone();
    nightEmissives.push({ mat: winMat, day: 0x8db6d1, night: 0xffd56b });

    // Starter Cottage
    const smallHouse = new THREE.Group();
    smallHouse.add(makeBox(6.2, 0.22, 5.8, MAT.stone, 0, 0.11, -10.5));
    smallHouse.add(makeBox(5.8, 0.08, 5.4, MAT.woodDark, 0, 0.24, -10.5));
    smallHouse.add(makeBox(2.2, 0.16, 1.0, MAT.stone, 0, 0.08, -7.5));
    smallHouse.add(makeBox(5.8, 2.8, 0.26, MAT.wallCream, 0, 1.6, -13.1, true));
    smallHouse.add(makeBox(0.26, 2.8, 5.4, MAT.wallCream, -2.8, 1.6, -10.5, true));
    smallHouse.add(makeBox(0.26, 2.8, 5.4, MAT.wallCream, 2.8, 1.6, -10.5, true));
    smallHouse.add(makeBox(1.9, 2.8, 0.26, MAT.wallCream, -1.9, 1.6, -7.9, true));
    smallHouse.add(makeBox(1.9, 2.8, 0.26, MAT.wallCream, 1.9, 1.6, -7.9, true));
    smallHouse.add(makeBox(2.0, 0.72, 0.26, MAT.wallCream, 0, 2.64, -7.9, true));

    [-2.85, 2.85].forEach((bx) => {
      smallHouse.add(makeBox(0.2, 2.85, 0.34, MAT.woodDark, bx, 1.6, -7.9));
      smallHouse.add(makeBox(0.2, 2.85, 0.34, MAT.woodDark, bx, 1.6, -13.1));
    });
    smallHouse.add(makeBox(0.14, 2.15, 0.34, MAT.woodDark, -0.95, 1.3, -7.9));
    smallHouse.add(makeBox(0.14, 2.15, 0.34, MAT.woodDark, 0.95, 1.3, -7.9));
    smallHouse.add(makeBox(2.05, 0.14, 0.36, MAT.woodDark, 0, 2.34, -7.9));

    addGableRoof(smallHouse, 6.0, 5.6, 1.55, MAT.roofRed, 0, 3.0, -10.5, MAT.wallCream);
    smallHouse.add(makeBox(0.7, 1.8, 0.7, MAT.stone, 1.6, 3.8, -11.8, true));

    const smokeMat = new THREE.MeshStandardMaterial({ color: 0xf0f4f8, transparent: true, opacity: 0.65, roughness: 1 });
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.26, 7, 6), smokeMat);
      puff.position.set(1.6, 4.9 + i * 0.55, -11.8);
      puff.userData = { baseY: 4.85, offset: i * 1.1 };
      smallHouse.add(puff);
      chimneySmoke.push(puff);
    }

    [-1.9, 1.9].forEach((wx) => {
      smallHouse.add(makeBox(0.95, 0.95, 0.32, MAT.woodDark, wx, 1.6, -7.88));
      smallHouse.add(makeBox(0.76, 0.76, 0.36, winMat, wx, 1.6, -7.88));
      // Window cross mullions & side shutters
      smallHouse.add(makeBox(0.78, 0.06, 0.38, MAT.white, wx, 1.6, -7.88));
      smallHouse.add(makeBox(0.06, 0.78, 0.38, MAT.white, wx, 1.6, -7.88));
      smallHouse.add(makeBox(0.22, 0.92, 0.1, MAT.roofBlue, wx - 0.58, 1.6, -7.75));
      smallHouse.add(makeBox(0.22, 0.92, 0.1, MAT.roofBlue, wx + 0.58, 1.6, -7.75));
      // Flower boxes
      smallHouse.add(makeBox(1.0, 0.22, 0.28, MAT.wood, wx, 1.0, -7.65));
      smallHouse.add(makeBox(0.85, 0.16, 0.18, MAT.leaf1, wx, 1.14, -7.65));
      smallHouse.add(makeBox(0.16, 0.16, 0.16, MAT.red, wx - 0.2, 1.24, -7.65));
      smallHouse.add(makeBox(0.16, 0.16, 0.16, MAT.yellow, wx + 0.2, 1.24, -7.65));
    });

    // Cozy Front Porch Canopy + Support Pillars + Potted Shrubs beside doorway
    smallHouse.add(makeBox(2.8, 0.14, 1.25, MAT.roofRed, 0, 2.52, -7.32, true));
    smallHouse.add(makeBox(0.14, 2.42, 0.14, MAT.woodDark, -1.25, 1.25, -6.82, true));
    smallHouse.add(makeBox(0.14, 2.42, 0.14, MAT.woodDark, 1.25, 1.25, -6.82, true));
    [-1.25, 1.25].forEach((px) => {
      smallHouse.add(makeBox(0.45, 0.32, 0.45, MAT.wood, px, 0.16, -7.35));
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), MAT.leaf1);
      bush.position.set(px, 0.48, -7.35);
      smallHouse.add(bush);
    });

    addInteriorFurniture(smallHouse, -1.7, -11.6, 1.5, -11.8);

    const houseLamp = new THREE.PointLight(0xffd27d, 0, 14);
    houseLamp.position.set(0, 2.5, -10.5);
    scene.add(houseLamp);
    nightLights.push({ light: houseLamp, maxIntensity: 1.25 });

    scene.add(smallHouse);
    dynamicGroups.smallHouse = smallHouse;

    // Katta uy (2-story modern farmhouse with grounded porch & support pillars!)
    const bigHouse = new THREE.Group();
    bigHouse.add(makeBox(8.4, 0.24, 6.8, MAT.stone, 0, 0.12, -11.0));
    bigHouse.add(makeBox(8.4, 0.2, 2.0, MAT.stone, 0, 0.1, -6.9)); // porch stone floor
    bigHouse.add(makeBox(8.0, 0.1, 6.4, MAT.woodDark, 0, 0.26, -11.0));
    bigHouse.add(makeBox(8.0, 4.6, 0.28, MAT.wallCream, 0, 2.5, -14.1, true));
    bigHouse.add(makeBox(0.28, 4.6, 6.4, MAT.wallCream, -3.9, 2.5, -11.0, true));
    bigHouse.add(makeBox(0.28, 4.6, 6.4, MAT.wallCream, 3.9, 2.5, -11.0, true));
    bigHouse.add(makeBox(2.95, 4.6, 0.28, MAT.wallCream, -2.45, 2.5, -7.9, true));
    bigHouse.add(makeBox(2.95, 4.6, 0.28, MAT.wallCream, 2.45, 2.5, -7.9, true));
    bigHouse.add(makeBox(2.2, 2.3, 0.28, MAT.wallCream, 0, 3.65, -7.9, true));
    // Balcony & grounded wooden pillars
    bigHouse.add(makeBox(8.6, 0.22, 1.9, MAT.wood, 0, 2.75, -7.0, true));
    [-3.9, -1.35, 1.35, 3.9].forEach((px) => {
      bigHouse.add(makeBox(0.2, 2.6, 0.2, MAT.woodDark, px, 1.4, -6.2, true));
    });
    addGableRoof(bigHouse, 8.4, 6.7, 2.1, MAT.roofBlue, 0, 4.8, -11.0, MAT.wallCream);
    bigHouse.add(makeBox(0.85, 2.1, 0.85, MAT.stone, -2.4, 5.8, -12.2, true));

    [[-2.35, 1.7], [2.35, 1.7], [-2.0, 3.7], [2.0, 3.7]].forEach(([wx, wy]) => {
      bigHouse.add(makeBox(1.18, 0.96, 0.34, MAT.woodDark, wx, wy, -7.88));
      bigHouse.add(makeBox(1.0, 0.78, 0.38, winMat, wx, wy, -7.88));
    });
    addInteriorFurniture(bigHouse, -2.5, -12.2, 2.2, -12.1);
    bigHouse.visible = false;
    scene.add(bigHouse);
    dynamicGroups.bigHouse = bigHouse;

    // Agro-Villa (10,000 tanga grand mansion upgrade with solid porch deck & columns)
    const villa = new THREE.Group();
    villa.add(makeBox(10.6, 0.3, 7.6, MAT.stone, 0, 0.15, -11.4));
    villa.add(makeBox(10.2, 0.26, 2.4, MAT.stone, 0, 0.13, -6.7)); // front porch deck
    villa.add(makeBox(10.0, 0.1, 7.0, MAT.woodDark, 0, 0.32, -11.4));
    villa.add(makeBox(10.0, 5.2, 0.3, MAT.white, 0, 2.85, -14.8, true));
    villa.add(makeBox(0.3, 5.2, 7.0, MAT.white, -4.85, 2.85, -11.4, true));
    villa.add(makeBox(0.3, 5.2, 7.0, MAT.white, 4.85, 2.85, -11.4, true));
    villa.add(makeBox(3.9, 5.2, 0.3, MAT.white, -2.95, 2.85, -7.9, true));
    villa.add(makeBox(3.9, 5.2, 0.3, MAT.white, 2.95, 2.85, -7.9, true));
    villa.add(makeBox(2.2, 2.7, 0.3, MAT.white, 0, 4.1, -7.9, true));
    // Grand porch columns resting squarely on stone deck
    [-3.8, -1.35, 1.35, 3.8].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.85, 10), MAT.white);
      col.position.set(cx, 1.65, -5.95);
      col.castShadow = true;
      villa.add(col);
    });
    villa.add(makeBox(9.8, 0.24, 2.2, MAT.wood, 0, 3.05, -6.8, true));
    villa.add(makeBox(9.8, 0.55, 0.12, MAT.woodDark, 0, 3.4, -5.75));
    addGableRoof(villa, 10.4, 7.4, 2.35, MAT.roofRed, 0, 5.45, -11.4, MAT.white);
    [[-3.0, 1.7], [3.0, 1.7], [-2.8, 4.1], [2.8, 4.1], [0, 4.1]].forEach(([wx, wy]) => {
      villa.add(makeBox(1.25, 1.0, 0.34, MAT.woodDark, wx, wy, -7.88));
      villa.add(makeBox(1.06, 0.82, 0.38, winMat, wx, wy, -7.88));
    });
    addInteriorFurniture(villa, -2.8, -12.4, 2.6, -12.3);
    villa.visible = false;
    scene.add(villa);
    dynamicGroups.fermer_qasri = villa;

    interactables.push({
      id: 'house-bed',
      type: 'house',
      label: 'Karavotda uxlash (tonggacha dam olish)',
      x: -1.8,
      z: -11.5,
      radius: 3.4
    });
  }

  function buildWell() {
    const well = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.28, 0.95, 12), MAT.stone);
    base.position.set(5.2, 0.48, -2.5);
    base.castShadow = true;
    base.receiveShadow = true;
    well.add(base);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.14, 7, 12), MAT.stone);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(5.2, 0.95, -2.5);
    well.add(rim);

    const waterDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.1, 12), MAT.water);
    waterDisc.position.set(5.2, 0.76, -2.5);
    well.add(waterDisc);

    well.add(makeBox(0.18, 2.0, 0.18, MAT.woodDark, 4.3, 1.5, -2.5, true));
    well.add(makeBox(0.18, 2.0, 0.18, MAT.woodDark, 6.1, 1.5, -2.5, true));

    wellCrankGroup = new THREE.Group();
    wellCrankGroup.position.set(5.2, 1.85, -2.5);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 8), MAT.wood);
    axle.rotation.z = Math.PI / 2;
    wellCrankGroup.add(axle);
    wellCrankGroup.add(makeBox(0.1, 0.35, 0.08, MAT.metal, 1.05, -0.15, 0));
    well.add(wellCrankGroup);

    wellRopeMesh = makeBox(0.04, 0.75, 0.04, MAT.hay, 5.2, 1.48, -2.5);
    well.add(wellRopeMesh);
    wellBucketMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.32, 8), MAT.wood);
    wellBucketMesh.position.set(5.2, 1.12, -2.5);
    well.add(wellBucketMesh);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.65, 1.05, 4), MAT.roofRed);
    roof.position.set(5.2, 2.95, -2.5);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    well.add(roof);

    scene.add(well);
    interactables.push({
      id: 'well',
      type: 'well',
      label: 'Quduqdan suv olish',
      x: 5.2,
      z: -2.5,
      radius: 2.7
    });
  }

  function buildBarn() {
    // Pretty Small Barn with terracotta roof, cupola vent, hayloft window, barrels
    const smallBarn = new THREE.Group();
    smallBarn.add(makeBox(5.4, 0.22, 5.0, MAT.stone, -11.5, 0.11, -6.5));
    smallBarn.add(makeBox(5.0, 3.1, 4.6, MAT.wallBarn, -11.5, 1.65, -6.5, true));
    addGableRoof(smallBarn, 5.3, 4.9, 1.6, MAT.roofRed, -11.5, 3.2, -6.5, MAT.wallBarn);
    // Cute barn cupola vent on ridge
    smallBarn.add(makeBox(0.85, 0.65, 0.85, MAT.white, -11.5, 4.95, -6.5, true));
    const cupolaRoof = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.55, 4), MAT.woodDark);
    cupolaRoof.position.set(-11.5, 5.55, -6.5);
    cupolaRoof.rotation.y = Math.PI / 4;
    smallBarn.add(cupolaRoof);
    // Double doors + white cross trim + loft window
    smallBarn.add(makeBox(1.9, 2.1, 0.16, MAT.wood, -11.5, 1.25, -4.16));
    smallBarn.add(makeBox(2.05, 0.12, 0.2, MAT.white, -11.5, 2.3, -4.14));
    smallBarn.add(makeBox(0.12, 2.1, 0.2, MAT.white, -11.5, 1.25, -4.14));
    smallBarn.add(makeBox(0.85, 0.75, 0.18, MAT.woodDark, -11.5, 3.55, -4.14));
    smallBarn.add(makeBox(0.18, 0.18, 0.9, MAT.woodDark, -11.5, 4.35, -3.7));
    // Barrels & hay outside
    const barrelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.75, 10);
    const b1 = new THREE.Mesh(barrelGeo, MAT.wood);
    b1.position.set(-8.4, 0.38, -4.5);
    b1.castShadow = true;
    smallBarn.add(b1);
    smallBarn.add(makeBox(0.95, 0.65, 0.75, MAT.hay, -8.3, 0.35, -5.5, true));
    smallBarn.add(makeBox(0.85, 0.6, 0.65, MAT.hay, -8.2, 0.32, -6.4, true));
    scene.add(smallBarn);
    dynamicGroups.smallBarn = smallBarn;

    // Katta ombor (Grand timber barn with side overhang, sacks, and crates)
    const bigBarn = new THREE.Group();
    bigBarn.add(makeBox(7.4, 0.26, 6.6, MAT.stone, -12.0, 0.13, -6.8));
    bigBarn.add(makeBox(7.0, 4.1, 6.2, MAT.wallBarn, -12.0, 2.15, -6.8, true));
    addGableRoof(bigBarn, 7.4, 6.6, 2.1, MAT.woodDark, -12.0, 4.2, -6.8, MAT.wallBarn);
    bigBarn.add(makeBox(2.5, 2.75, 0.22, MAT.wood, -12.0, 1.48, -3.66));
    bigBarn.add(makeBox(2.65, 0.16, 0.25, MAT.white, -12.0, 2.85, -3.64));
    bigBarn.add(makeBox(0.16, 2.75, 0.25, MAT.white, -12.0, 1.48, -3.64));
    bigBarn.add(makeBox(1.1, 0.9, 0.2, MAT.woodDark, -12.0, 4.6, -3.64));
    bigBarn.add(makeBox(1.0, 0.8, 0.9, MAT.hay, -7.9, 0.4, -5.0, true));
    bigBarn.add(makeBox(0.9, 0.8, 0.9, MAT.wood, -7.9, 1.2, -5.0, true));
    const b2 = new THREE.Mesh(barrelGeo, MAT.wood);
    b2.position.set(-7.9, 0.38, -6.2);
    bigBarn.add(b2);
    bigBarn.visible = false;
    scene.add(bigBarn);
    dynamicGroups.bigBarn = bigBarn;

    interactables.push({
      id: 'barn',
      type: 'barn',
      label: 'Ombor (mahsulotlarni ko‘rish)',
      x: -10.5,
      z: -3.2,
      radius: 3.0
    });
  }

  function buildStallAwning(group, cx, cz, colorA, colorB) {
    for (let i = 0; i < 6; i++) {
      const strip = makeBox(0.56, 0.18, 2.4, i % 2 === 0 ? colorA : colorB, cx - 1.4 + i * 0.56, 2.42, cz, true);
      strip.rotation.x = 0.18;
      group.add(strip);
    }
  }

  function buildShopAndMarketStalls() {
    const shop = new THREE.Group();
    shop.add(makeBox(3.4, 0.14, 2.2, MAT.stone, 8.5, 0.07, 2.0));
    shop.add(makeBox(3.2, 0.95, 1.8, MAT.wood, 8.5, 0.54, 2.0, true));
    [7.0, 10.0].forEach((px) => {
      [1.2, 2.8].forEach((pz) => {
        shop.add(makeBox(0.16, 2.4, 0.16, MAT.woodDark, px, 1.25, pz, true));
      });
    });
    buildStallAwning(shop, 8.5, 2.0, MAT.blue, MAT.white);
    shop.add(makeBox(0.45, 0.42, 0.45, MAT.yellow, 7.7, 1.22, 2.0));
    shop.add(makeBox(0.45, 0.42, 0.45, MAT.red, 8.5, 1.22, 2.0));
    shop.add(makeBox(0.45, 0.42, 0.45, MAT.leaf1, 9.3, 1.22, 2.0));
    scene.add(shop);
    interactables.push({
      id: 'shop-stall',
      type: 'shop',
      label: 'Do‘konni ochish (urug‘ va jihozlar)',
      x: 8.5,
      z: 2.0,
      radius: 3.2
    });

    const market = new THREE.Group();
    market.add(makeBox(3.4, 0.14, 2.2, MAT.stone, 8.5, 0.07, 6.2));
    market.add(makeBox(3.2, 0.95, 1.8, MAT.wood, 8.5, 0.54, 6.2, true));
    [7.0, 10.0].forEach((px) => {
      [5.4, 7.0].forEach((pz) => {
        market.add(makeBox(0.16, 2.4, 0.16, MAT.woodDark, px, 1.25, pz, true));
      });
    });
    buildStallAwning(market, 8.5, 6.2, MAT.red, MAT.wallCream);
    market.add(makeBox(0.7, 0.35, 0.65, MAT.woodDark, 7.8, 1.18, 6.2));
    const fruitRed = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), MAT.red);
    fruitRed.position.set(7.8, 1.38, 6.2);
    market.add(fruitRed);
    market.add(makeBox(0.7, 0.35, 0.65, MAT.woodDark, 9.1, 1.18, 6.2));
    const fruitYellow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), MAT.yellow);
    fruitYellow.position.set(9.1, 1.38, 6.2);
    market.add(fruitYellow);
    scene.add(market);
    interactables.push({
      id: 'market-stall',
      type: 'market',
      label: 'Bozorni ochish (hosil sotish)',
      x: 8.5,
      z: 6.2,
      radius: 3.2
    });
  }

  function buildTreesAndNature() {
    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.38, 2.1, 8);
    const pineCone1 = new THREE.ConeGeometry(1.65, 2.1, 7);
    const pineCone2 = new THREE.ConeGeometry(1.3, 1.8, 7);
    const pineCone3 = new THREE.ConeGeometry(0.9, 1.4, 7);
    const oakBlobGeo = new THREE.DodecahedronGeometry(1.1, 1);

    const coords = [
      [-18.2, -19.2], [-12.2, -20.2], [-6.2, -19.5], [8.8, -19.4], [15.6, -19.0], [22.4, -18.5],
      [-29.2, -3.2], [-29.2, 10.2], [-28.0, 21.2], [29.0, 12.0], [-2.0, 22.5], [8.0, 22.5],
      [29.5, -8.5], [5.5, -21.5]
    ];

    coords.forEach(([tx, tz], i) => {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(trunkGeo, MAT.woodDark);
      trunk.position.y = 1.05;
      trunk.castShadow = true;
      g.add(trunk);

      if (i % 2 === 0) {
        const c1 = new THREE.Mesh(pineCone1, MAT.leaf2);
        c1.position.y = 2.4;
        c1.castShadow = true;
        g.add(c1);
        const c2 = new THREE.Mesh(pineCone2, MAT.leaf1);
        c2.position.y = 3.5;
        c2.castShadow = true;
        g.add(c2);
        const c3 = new THREE.Mesh(pineCone3, MAT.leafLight);
        c3.position.y = 4.45;
        c3.castShadow = true;
        g.add(c3);
      } else {
        [
          [0, 2.9, 0, 1.15, MAT.leaf1],
          [-0.65, 2.55, 0.35, 0.85, MAT.leaf2],
          [0.65, 2.6, -0.35, 0.88, MAT.leafLight],
          [0.1, 3.55, 0.15, 0.78, MAT.leafLight]
        ].forEach(([bx, by, bz, bs, bm]) => {
          const b = new THREE.Mesh(oakBlobGeo, bm);
          b.position.set(bx, by, bz);
          b.scale.setScalar(bs);
          b.castShadow = true;
          g.add(b);
        });
      }

      g.position.set(tx, 0, tz);
      g.rotation.y = i * 0.8;
      scene.add(g);
    });

    const rockGeo = new THREE.DodecahedronGeometry(0.55, 0);
    [[-16.5, -9.5], [17.0, -14.2], [-9.5, 22.0]].forEach(([rx, rz], idx) => {
      const rock = new THREE.Mesh(rockGeo, MAT.stone);
      rock.position.set(rx, 0.25, rz);
      rock.scale.set(1.2, 0.75, 1.0);
      rock.rotation.y = idx;
      rock.castShadow = true;
      scene.add(rock);
    });

    const flowerColors = [MAT.red, MAT.yellow, MAT.white];
    for (let i = 0; i < 42; i++) {
      const fx = -28 + ((i * 9.3) % 56);
      const fz = -20 + ((i * 13.7) % 42);
      if (Math.abs(fx) < 2.6 || (fx > -9 && fx < 10 && fz > 1.5 && fz < 20) || (fx > 10 && fz > 10)) continue;
      const fg = new THREE.Group();
      fg.add(makeBox(0.08, 0.22, 0.08, MAT.leaf1, 0, 0.11, 0));
      fg.add(makeBox(0.18, 0.12, 0.18, flowerColors[i % 3], 0, 0.25, 0));
      fg.position.set(fx, 0, fz);
      scene.add(fg);
    }
  }

  function buildLamps() {
    const bulbMat = MAT.lampGlow.clone();
    nightEmissives.push({ mat: bulbMat, day: 0xe6e7ea, night: 0xffeaa7 });

    [[-2.2, -6.5], [2.2, -6.5], [4.2, 0.5], [-4.2, 1.5]].forEach(([lx, lz], idx) => {
      const g = new THREE.Group();
      g.add(makeBox(0.24, 0.3, 0.24, MAT.stone, lx, 0.15, lz));
      g.add(makeBox(0.14, 2.7, 0.14, MAT.black, lx, 1.5, lz, true));
      g.add(makeBox(0.46, 0.1, 0.46, MAT.black, lx, 3.12, lz));
      g.add(makeBox(0.32, 0.36, 0.32, bulbMat, lx, 2.9, lz));

      if (idx < 2) {
        const pt = new THREE.PointLight(0xffd87a, 0, 15);
        pt.position.set(lx, 2.85, lz);
        g.add(pt);
        nightLights.push({ light: pt, maxIntensity: 1.15 });
      }
      scene.add(g);
    });
  }

  function buildAllPlots() {
    const plots = State.get().plots;
    const soilGeo = new THREE.BoxGeometry(2.08, 0.16, 2.08);
    const ridgeGeo = new THREE.BoxGeometry(1.86, 0.09, 0.28);
    const gemGeo = new THREE.OctahedronGeometry(0.22, 0);

    plots.forEach((p) => {
      const group = new THREE.Group();
      group.position.set(p.x, 0, p.z);

      const soilMesh = new THREE.Mesh(soilGeo, MAT.soilDry);
      soilMesh.position.y = 0.08;
      soilMesh.receiveShadow = true;
      group.add(soilMesh);

      const ridges = [];
      [-0.56, 0, 0.56].forEach((rz) => {
        const r = new THREE.Mesh(ridgeGeo, MAT.soilDry);
        r.position.set(0, 0.17, rz);
        r.receiveShadow = true;
        group.add(r);
        ridges.push(r);
      });

      group.add(makeBox(2.22, 0.14, 0.1, MAT.wood, 0, 0.1, -1.07, true));
      group.add(makeBox(2.22, 0.14, 0.1, MAT.wood, 0, 0.1, 1.07, true));
      group.add(makeBox(0.1, 0.14, 2.22, MAT.wood, -1.07, 0.1, 0, true));
      group.add(makeBox(0.1, 0.14, 2.22, MAT.wood, 1.07, 0.1, 0, true));
      [[-1.08, -1.08], [1.08, -1.08], [-1.08, 1.08], [1.08, 1.08]].forEach(([cx, cz]) => {
        group.add(makeBox(0.15, 0.24, 0.15, MAT.woodDark, cx, 0.12, cz));
      });

      const sprinkler = new THREE.Group();
      sprinkler.position.set(0.9, 0.22, -0.9);
      sprinkler.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.36, 6), MAT.blue));
      const spArm = makeBox(0.32, 0.05, 0.06, MAT.metal, 0, 0.2, 0);
      sprinkler.add(spArm);
      sprinkler.visible = false;
      group.add(sprinkler);

      const readyMarker = new THREE.Mesh(gemGeo, MAT.readyGlow);
      readyMarker.position.set(0, 1.38, 0);
      readyMarker.visible = false;
      group.add(readyMarker);

      const plantHolder = new THREE.Group();
      group.add(plantHolder);

      scene.add(group);
      plotMeshes[p.id] = {
        group,
        soilMesh,
        ridges,
        sprinkler,
        spArm,
        readyMarker,
        plantHolder,
        renderedCrop: null,
        renderedStage: -1,
        isWet: false,
        popScale: 1
      };
    });
  }

  function createCropVisual(cropId, stage) {
    const crop = C.CROPS[cropId];
    const g = new THREE.Group();
    const stemMat = new THREE.MeshStandardMaterial({ color: crop.stemColor, roughness: 0.78 });
    const fruitMat = new THREE.MeshStandardMaterial({ color: crop.color, roughness: 0.42 });

    const spots = [[-0.48, -0.56], [0.48, -0.56], [-0.48, 0.56], [0.48, 0.56]];

    if (stage === 0) {
      spots.forEach(([sx, sz]) => {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.22, 5), stemMat);
        stem.position.set(sx, 0.26, sz);
        g.add(stem);
        const l1 = makeBox(0.18, 0.04, 0.09, stemMat, sx + 0.07, 0.36, sz);
        l1.rotation.z = 0.35;
        g.add(l1);
        const l2 = makeBox(0.18, 0.04, 0.09, stemMat, sx - 0.07, 0.36, sz);
        l2.rotation.z = -0.35;
        g.add(l2);
      });
      return g;
    }

    const leafGeo = new THREE.DodecahedronGeometry(stage === 1 ? 0.22 : 0.3, 0);
    const fruitGeo = new THREE.SphereGeometry(0.11, 8, 6);

    spots.forEach(([sx, sz]) => {
      if (crop.style === 'wheat' || crop.style === 'corn') {
        const h = stage === 1 ? 0.55 : crop.style === 'corn' ? 1.05 : 0.78;
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, h, 6), stage === 2 && crop.style === 'wheat' ? fruitMat : stemMat);
        stalk.position.set(sx, 0.18 + h / 2, sz);
        stalk.castShadow = true;
        g.add(stalk);
        if (stage === 2) {
          const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.26, 6), fruitMat);
          ear.position.set(sx + (crop.style === 'corn' ? 0.08 : 0), crop.style === 'corn' ? 0.78 : 0.96, sz);
          ear.castShadow = true;
          g.add(ear);
        }
      } else if (crop.style === 'carrot' || crop.style === 'potato') {
        const bush = new THREE.Mesh(leafGeo, stemMat);
        bush.position.set(sx, 0.36, sz);
        bush.castShadow = true;
        g.add(bush);
        if (stage === 2) {
          const veg = new THREE.Mesh(
            crop.style === 'carrot' ? new THREE.ConeGeometry(0.11, 0.26, 7) : new THREE.SphereGeometry(0.13, 7, 6),
            fruitMat
          );
          if (crop.style === 'carrot') veg.rotation.x = Math.PI;
          veg.position.set(sx + 0.06, 0.24, sz + 0.06);
          g.add(veg);
        }
      } else if (crop.style === 'melon') {
        const vine = new THREE.Mesh(leafGeo, stemMat);
        vine.position.set(sx, 0.3, sz);
        vine.scale.set(1.2, 0.6, 1.2);
        g.add(vine);
        if (stage === 2) {
          const melon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), fruitMat);
          melon.position.set(sx, 0.38, sz);
          melon.castShadow = true;
          g.add(melon);
        }
      } else if (crop.style === 'grape') {
        g.add(makeBox(0.06, 1.0, 0.06, MAT.wood, sx, 0.6, sz));
        g.add(makeBox(0.55, 0.06, 0.06, MAT.wood, sx, 1.05, sz));
        const bush = new THREE.Mesh(leafGeo, stemMat);
        bush.position.set(sx, 0.9, sz);
        bush.scale.set(1.25, 0.65, 0.85);
        g.add(bush);
        if (stage === 2) {
          const bunch = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 7), fruitMat);
          bunch.rotation.x = Math.PI;
          bunch.position.set(sx + 0.14, 0.72, sz + 0.1);
          g.add(bunch);
        }
      } else {
        if (crop.style === 'tomato') {
          g.add(makeBox(0.05, 0.88, 0.05, MAT.wood, sx, 0.56, sz));
        }
        const bush = new THREE.Mesh(leafGeo, stemMat);
        bush.position.set(sx, stage === 1 ? 0.38 : 0.52, sz);
        bush.castShadow = true;
        g.add(bush);
        if (stage === 2) {
          [[0.18, 0.6, 0.14], [-0.16, 0.46, -0.14], [0.06, 0.72, -0.15]].forEach(([fx, fy, fz]) => {
            const fr = new THREE.Mesh(fruitGeo, fruitMat);
            fr.position.set(sx + fx, fy, sz + fz);
            fr.castShadow = true;
            g.add(fr);
          });
        }
      }
    });

    return g;
  }

  function buildUpgradableStructures() {
    const buildLandFrame = (cx, cz, w, d) => {
      const g = new THREE.Group();
      g.add(makeBox(w, 0.05, d, MAT.dirtPath, cx, 0.02, cz));
      g.add(makeBox(w + 0.3, 0.32, 0.12, MAT.woodDark, cx, 0.16, cz - d / 2));
      g.add(makeBox(w + 0.3, 0.32, 0.12, MAT.woodDark, cx, 0.16, cz + d / 2));
      g.add(makeBox(0.12, 0.32, d + 0.3, MAT.woodDark, cx - w / 2, 0.16, cz));
      g.add(makeBox(0.12, 0.32, d + 0.3, MAT.woodDark, cx + w / 2, 0.16, cz));
      g.visible = false;
      scene.add(g);
      return g;
    };
    dynamicGroups.yangi_yer_1 = buildLandFrame(-4.7, 10.45, 7.8, 5.2);
    dynamicGroups.yangi_yer_2 = buildLandFrame(4.0, 10.45, 7.8, 5.2);
    dynamicGroups.yangi_yer_3 = buildLandFrame(-3.3, 16.85, 10.6, 5.2);
    dynamicGroups.yangi_yer_4 = buildLandFrame(22.7, -2.75, 10.6, 5.2);
    dynamicGroups.yangi_yer_5 = buildLandFrame(-23.3, 15.75, 10.6, 5.2);
    dynamicGroups.yangi_yer_6 = buildLandFrame(-3.3, 24.05, 10.6, 5.2);

    // Pump & Tank
    const pump = new THREE.Group();
    pump.add(makeBox(0.75, 0.65, 0.6, MAT.blue, 6.8, 0.33, -2.5, true));
    pump.add(makeBox(0.95, 0.16, 0.16, MAT.metal, 6.1, 0.5, -2.5));
    pump.visible = false;
    scene.add(pump);
    dynamicGroups.suv_nasosi = pump;

    const tank = new THREE.Group();
    [[7.7, -6.3], [9.3, -6.3], [7.7, -4.7], [9.3, -4.7]].forEach(([lx, lz]) => {
      tank.add(makeBox(0.2, 1.9, 0.2, MAT.metal, lx, 0.95, lz, true));
    });
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.0, 12), MAT.blue);
    cyl.position.set(8.5, 2.85, -5.5);
    cyl.castShadow = true;
    tank.add(cyl);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.28, 0.55, 12), MAT.metal);
    cap.position.set(8.5, 4.1, -5.5);
    tank.add(cap);
    tank.visible = false;
    scene.add(tank);
    dynamicGroups.katta_rezervuar = tank;

    // Issiqxona
    const gh = new THREE.Group();
    gh.add(makeBox(5.3, 0.12, 5.3, MAT.stone, 12.6, 0.06, -2.4));
    gh.add(makeBox(5.2, 2.5, 0.12, MAT.glass, 12.6, 1.28, -4.95));
    gh.add(makeBox(5.2, 2.5, 0.12, MAT.glass, 12.6, 1.28, 0.15));
    gh.add(makeBox(0.12, 2.5, 5.2, MAT.glass, 15.15, 1.28, -2.4));
    gh.add(makeBox(5.2, 0.14, 5.2, MAT.glass, 12.6, 2.58, -2.4));
    [10.1, 12.6, 15.1].forEach((px) => {
      [-4.9, 0.1].forEach((pz) => {
        gh.add(makeBox(0.14, 2.65, 0.14, MAT.white, px, 1.32, pz));
      });
    });
    gh.visible = false;
    scene.add(gh);
    dynamicGroups.issiqxona = gh;

    // Prettier Grounded Chicken Coop (Tovuqxona) at (-13.5, 0, 2.5)
    const coop = new THREE.Group();
    [[-15.4, 1.2], [-13.4, 1.2], [-15.4, 3.2], [-13.4, 3.2]].forEach(([sx, sz]) => {
      coop.add(makeBox(0.18, 0.38, 0.18, MAT.woodDark, sx, 0.19, sz));
    });
    coop.add(makeBox(2.6, 1.5, 2.3, MAT.wallCream, -14.4, 1.12, 2.2, true));
    addGableRoof(coop, 2.75, 2.45, 0.9, MAT.roofRed, -14.4, 1.87, 2.2, MAT.wallCream);
    const ramp = makeBox(1.1, 0.08, 0.55, MAT.wood, -12.7, 0.25, 2.2, true);
    ramp.rotation.z = -0.35;
    coop.add(ramp);
    coop.add(makeBox(0.7, 0.55, 1.4, MAT.wood, -15.9, 0.92, 2.2));
    const coopFeeder = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.35, 8), MAT.red);
    coopFeeder.position.set(-12.2, 0.18, 1.2);
    coop.add(coopFeeder);
    // White picket yard fence
    coop.add(makeBox(4.8, 0.58, 0.08, MAT.white, -13.2, 0.29, 0.1));
    coop.add(makeBox(4.8, 0.58, 0.08, MAT.white, -13.2, 0.29, 4.7));
    coop.add(makeBox(0.08, 0.58, 4.6, MAT.white, -10.8, 0.29, 2.4));
    coop.visible = false;
    scene.add(coop);
    dynamicGroups.tovuqxona = coop;
    interactables.push({
      id: 'coop-zone',
      type: 'animal-zone',
      animalId: 'tovuq',
      label: 'Tovuqlarga qarash / Tuxum yig‘ish',
      x: -12.5,
      z: 2.4,
      radius: 3.4,
      requires: 'tovuqxona'
    });

    // Prettier Sheep Pasture + Shelter + Hay Bales (Qo‘ylar yaylovi)
    const pasture = new THREE.Group();
    pasture.add(makeBox(6.8, 0.04, 6.4, MAT.leafLight, -13.5, 0.02, 10.5));
    // Open shelter shed
    pasture.add(makeBox(2.4, 1.6, 2.0, MAT.wood, -15.4, 0.8, 8.6, true));
    addGableRoof(pasture, 2.5, 2.1, 0.7, MAT.roofRed, -15.4, 1.6, 8.6, MAT.wood);
    pasture.add(makeBox(1.4, 0.38, 0.5, MAT.woodDark, -12.2, 0.2, 8.4));
    pasture.add(makeBox(1.2, 0.06, 0.38, MAT.water, -12.2, 0.4, 8.4));
    pasture.add(makeBox(0.9, 0.6, 0.7, MAT.hay, -15.4, 0.3, 12.2, true));
    // Rail fences
    pasture.add(makeBox(6.8, 0.68, 0.1, MAT.wood, -13.5, 0.34, 7.3));
    pasture.add(makeBox(6.8, 0.68, 0.1, MAT.wood, -13.5, 0.34, 13.7));
    pasture.add(makeBox(0.1, 0.68, 6.4, MAT.wood, -16.9, 0.34, 10.5));
    pasture.add(makeBox(0.1, 0.68, 6.4, MAT.wood, -10.1, 0.34, 10.5));
    pasture.visible = false;
    scene.add(pasture);
    dynamicGroups.qoy_yaylov = pasture;
    interactables.push({
      id: 'sheep-zone',
      type: 'animal-zone',
      animalId: 'qoy',
      label: 'Qo‘ylarga qarash / Jun yig‘ish',
      x: -13.0,
      z: 10.5,
      radius: 4.0,
      requires: 'qoy_yaylov'
    });

    // Prettier Cowshed / Molxona (Sigirxona) with pitched roof, hay rack, water trough & milk cans
    const cowBarn = new THREE.Group();
    cowBarn.add(makeBox(4.0, 0.14, 3.6, MAT.stone, 15.6, 0.07, 6.5));
    cowBarn.add(makeBox(3.6, 2.5, 3.2, MAT.wallBarn, 15.6, 1.32, 6.5, true));
    addGableRoof(cowBarn, 3.9, 3.5, 1.15, MAT.roofRed, 15.6, 2.55, 6.5, MAT.wallBarn);
    // Feeding & Water troughs
    cowBarn.add(makeBox(1.8, 0.45, 0.6, MAT.woodDark, 12.4, 0.23, 4.8));
    cowBarn.add(makeBox(1.6, 0.18, 0.48, MAT.hay, 12.4, 0.45, 4.8));
    cowBarn.add(makeBox(1.6, 0.42, 0.55, MAT.stone, 12.4, 0.21, 8.2));
    cowBarn.add(makeBox(1.4, 0.06, 0.4, MAT.water, 12.4, 0.42, 8.2));
    // Milk cans
    [5.6, 6.1].forEach((cz) => {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.52, 8), MAT.metal);
      can.position.set(13.6, 0.28, cz);
      cowBarn.add(can);
    });
    // Paddock fence
    cowBarn.add(makeBox(5.6, 0.75, 0.1, MAT.wood, 13.8, 0.38, 3.8));
    cowBarn.add(makeBox(5.6, 0.75, 0.1, MAT.wood, 13.8, 0.38, 9.2));
    cowBarn.add(makeBox(0.1, 0.75, 5.4, MAT.wood, 11.0, 0.38, 6.5));
    cowBarn.visible = false;
    scene.add(cowBarn);
    dynamicGroups.sigirxona = cowBarn;
    interactables.push({
      id: 'cow-zone',
      type: 'animal-zone',
      animalId: 'sigir',
      label: 'Sigirlarga qarash / Sut olish',
      x: 13.5,
      z: 6.5,
      radius: 4.0,
      requires: 'sigirxona'
    });

    // Beehives (Asalarichilik bog'i) at (18.5, 0, -11.5)
    const bees = new THREE.Group();
    [[17.5, -12.5], [19.5, -12.5], [17.5, -10.5], [19.5, -10.5]].forEach(([bx, bz]) => {
      bees.add(makeBox(0.9, 0.35, 0.9, MAT.woodDark, bx, 0.18, bz));
      bees.add(makeBox(0.8, 0.7, 0.8, MAT.yellow, bx, 0.7, bz, true));
      bees.add(makeBox(0.95, 0.16, 0.95, MAT.roofRed, bx, 1.12, bz, true));
    });
    bees.visible = false;
    scene.add(bees);
    dynamicGroups.asalari_uyasi = bees;

    // Fruit Orchard (Meva bog'i) at (-25..-18, -17..-8)
    const orchard = new THREE.Group();
    const oTrunkGeo = new THREE.CylinderGeometry(0.22, 0.3, 1.8, 8);
    const oCrownGeo = new THREE.DodecahedronGeometry(1.25, 1);
    const appleGeo = new THREE.SphereGeometry(0.14, 7, 6);
    [[-26, -15], [-22, -15], [-18, -15], [-26, -10], [-22, -10], [-18, -10]].forEach(([ox, oz]) => {
      const tg = new THREE.Group();
      const tr = new THREE.Mesh(oTrunkGeo, MAT.woodDark);
      tr.position.y = 0.9;
      tr.castShadow = true;
      tg.add(tr);
      const cr = new THREE.Mesh(oCrownGeo, MAT.leaf1);
      cr.position.y = 2.4;
      cr.castShadow = true;
      tg.add(cr);
      [[-0.5, 2.2, 0.7], [0.6, 2.5, 0.55], [0.1, 2.0, -0.75]].forEach(([ax, ay, az]) => {
        const ap = new THREE.Mesh(appleGeo, MAT.red);
        ap.position.set(ax, ay, az);
        tg.add(ap);
      });
      tg.position.set(ox, 0, oz);
      orchard.add(tg);
    });
    orchard.visible = false;
    scene.add(orchard);
    dynamicGroups.meva_bogi = orchard;

    // Flour Mill (Un tegirmoni) at (24.5, 0, -14.0)
    const mill = new THREE.Group();
    const mBase = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.0, 6.2, 8), MAT.stone);
    mBase.position.set(24.5, 3.1, -14.0);
    mBase.castShadow = true;
    mill.add(mBase);
    const mRoof = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.8, 8), MAT.roofRed);
    mRoof.position.set(24.5, 7.0, -14.0);
    mill.add(mRoof);
    millBlades = new THREE.Group();
    millBlades.position.set(24.5, 5.2, -12.4);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      arm.add(makeBox(0.14, 2.8, 0.08, MAT.woodDark, 0, 1.4, 0));
      arm.add(makeBox(0.65, 2.0, 0.04, MAT.white, 0.35, 1.65, 0.04));
      millBlades.add(arm);
    }
    mill.add(millBlades);
    mill.visible = false;
    scene.add(mill);
    dynamicGroups.tegirmon = mill;

    // Dairy & Cheese Factory (Sut zavodi) at (24.5, 0, 6.5)
    const dairy = new THREE.Group();
    dairy.add(makeBox(5.2, 0.2, 4.4, MAT.stone, 24.5, 0.1, 6.5));
    dairy.add(makeBox(4.8, 2.8, 4.0, MAT.white, 24.5, 1.5, 6.5, true));
    addGableRoof(dairy, 5.0, 4.2, 1.2, MAT.roofBlue, 24.5, 2.9, 6.5, MAT.white);
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 3.6, 12), MAT.metal);
    silo.position.set(27.6, 1.8, 6.5);
    silo.castShadow = true;
    dairy.add(silo);
    dairy.visible = false;
    scene.add(dairy);
    dynamicGroups.sut_zavodi = dairy;

    // Solar Power Station (Quyosh panellari) at (-24, 0, -20)
    const solar = new THREE.Group();
    [-27, -24, -21].forEach((sx) => {
      solar.add(makeBox(0.18, 0.9, 0.18, MAT.metal, sx, 0.45, -20.0));
      const panel = makeBox(2.4, 0.1, 1.5, MAT.solar, sx, 0.98, -20.0, true);
      panel.rotation.x = 0.42;
      solar.add(panel);
    });
    solar.visible = false;
    scene.add(solar);
    dynamicGroups.quyosh_panellari = solar;

    // Agro-Logistics Center (Agro-Markaz) at (-25.5, 0, 5.0)
    const agro = new THREE.Group();
    agro.add(makeBox(6.6, 0.25, 5.6, MAT.stone, -25.5, 0.12, 5.0));
    agro.add(makeBox(6.2, 3.6, 5.2, MAT.metal, -25.5, 1.9, 5.0, true));
    agro.add(makeBox(6.4, 0.35, 5.4, MAT.roofBlue, -25.5, 3.85, 5.0, true));
    agro.add(makeBox(2.8, 2.4, 0.2, MAT.glass, -25.5, 1.3, 2.36));
    agro.visible = false;
    scene.add(agro);
    dynamicGroups.agro_markaz = agro;

    // Mega Issiqxona #2 (at x: 10.2..16.8, z: -13.8..-8.8)
    const gh2 = new THREE.Group();
    gh2.add(makeBox(7.2, 0.12, 5.2, MAT.stone, 13.2, 0.06, -11.3));
    gh2.add(makeBox(7.1, 2.6, 0.12, MAT.glass, 13.2, 1.32, -13.85));
    gh2.add(makeBox(7.1, 2.6, 0.12, MAT.glass, 13.2, 1.32, -8.75));
    gh2.add(makeBox(0.12, 2.6, 5.2, MAT.glass, 16.75, 1.32, -11.3));
    gh2.add(makeBox(7.1, 0.14, 5.2, MAT.glass, 13.2, 2.68, -11.3));
    [9.7, 13.2, 16.7].forEach((px) => {
      [-13.8, -8.8].forEach((pz) => {
        gh2.add(makeBox(0.14, 2.72, 0.14, MAT.white, px, 1.36, pz));
      });
    });
    gh2.visible = false;
    scene.add(gh2);
    dynamicGroups.issiqxona_katta = gh2;

    // Fishing Hut & Boat (Baliqchilik hovuzi) at pond (11.2, 0, 15.8)
    const fishHut = new THREE.Group();
    fishHut.add(makeBox(2.2, 1.8, 2.2, MAT.wood, 9.8, 0.9, 15.8, true));
    addGableRoof(fishHut, 2.4, 2.4, 0.85, MAT.roofRed, 9.8, 1.8, 15.8, MAT.wood);
    fishHut.add(makeBox(1.8, 0.25, 0.95, MAT.woodDark, 14.5, 0.2, 15.8, true)); // little boat on pond
    fishHut.visible = false;
    scene.add(fishHut);
    dynamicGroups.baliq_hovuzi = fishHut;

    // Farm Cafe & Pavilion (Qahva dokoni) at (-11.5, 0, 21.5)
    const cafe = new THREE.Group();
    cafe.add(makeBox(6.2, 0.16, 4.6, MAT.stone, -11.5, 0.08, 21.5));
    cafe.add(makeBox(5.6, 2.7, 4.0, MAT.wallCream, -11.5, 1.45, 21.5, true));
    addGableRoof(cafe, 5.9, 4.3, 1.3, MAT.roofRed, -11.5, 2.8, 21.5, MAT.wallCream);
    [-13.0, -10.0].forEach((tx) => {
      cafe.add(makeBox(0.9, 0.65, 0.9, MAT.wood, tx, 0.4, 18.8));
      cafe.add(makeBox(0.08, 1.7, 0.08, MAT.woodDark, tx, 1.25, 18.8));
      const umb = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.45, 6), MAT.yellow);
      umb.position.set(tx, 2.1, 18.8);
      cafe.add(umb);
    });
    cafe.visible = false;
    scene.add(cafe);
    dynamicGroups.qahva_dokoni = cafe;

    // Upgraded Tractor with Roomy Tall Cab, Driver Seat & Steering Wheel!
    tractorGroup = new THREE.Group();
    // Lower chassis & engine hood
    tractorGroup.add(makeBox(1.55, 0.72, 1.55, MAT.red, 0, 0.78, 0.65, true)); // hood
    tractorGroup.add(makeBox(1.55, 0.22, 1.35, MAT.black, 0, 0.68, -0.55, true)); // cab floor
    // Driver Seat at z = -0.45, y = 0.92
    tractorGroup.add(makeBox(0.68, 0.16, 0.6, MAT.black, 0, 0.92, -0.45));
    tractorGroup.add(makeBox(0.68, 0.58, 0.14, MAT.black, 0, 1.24, -0.72));
    // Steering column & wheel at z = 0.12
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.65, 8), MAT.metal);
    col.position.set(0, 1.22, 0.08);
    col.rotation.x = -0.45;
    tractorGroup.add(col);
    const sw = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 6, 12), MAT.black);
    sw.position.set(0, 1.5, 0.02);
    sw.rotation.x = Math.PI / 3;
    tractorGroup.add(sw);

    // Tall Cab Frame Pillars & Roof (roof at y = 2.72 so seated farmer's hat fits cleanly inside!)
    [[-0.66, -0.98], [0.66, -0.98], [-0.66, 0.28], [0.66, 0.28]].forEach(([px, pz]) => {
      tractorGroup.add(makeBox(0.1, 1.9, 0.1, MAT.red, px, 1.72, pz, true));
    });
    tractorGroup.add(makeBox(1.48, 0.14, 1.48, MAT.red, 0, 2.7, -0.35, true));
    tractorGroup.add(makeBox(1.22, 0.85, 0.05, MAT.glass, 0, 2.15, 0.28)); // windshield

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.95, 8), MAT.metal);
    exhaust.position.set(0.5, 1.55, 1.05);
    tractorGroup.add(exhaust);

    const bigWheelGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.38, 14);
    bigWheelGeo.rotateZ(Math.PI / 2);
    const smallWheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 12);
    smallWheelGeo.rotateZ(Math.PI / 2);
    [[-0.9, 0.62, -0.68], [0.9, 0.62, -0.68]].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(bigWheelGeo, MAT.black);
      w.position.set(wx, wy, wz);
      w.castShadow = true;
      tractorGroup.add(w);
    });
    [[-0.84, 0.38, 0.92], [0.84, 0.38, 0.92]].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(smallWheelGeo, MAT.black);
      w.position.set(wx, wy, wz);
      w.castShadow = true;
      tractorGroup.add(w);
    });
    tractorGroup.position.set(tractorDefaultPos.x, 0, tractorDefaultPos.z);
    tractorGroup.rotation.y = tractorDefaultPos.rotY;
    tractorGroup.visible = false;
    scene.add(tractorGroup);
    dynamicGroups.traktor = tractorGroup;
    interactables.push({
      id: 'tractor-int',
      type: 'tractor',
      label: 'Traktor minish / tushish',
      x: tractorDefaultPos.x,
      z: tractorDefaultPos.z,
      radius: 2.9,
      requires: 'traktor'
    });

    // Kombayn
    const combine = new THREE.Group();
    combine.add(makeBox(2.2, 1.5, 3.2, MAT.yellow, 14.0, 1.2, -9.5, true));
    combine.add(makeBox(1.5, 1.1, 1.2, MAT.glass, 14.0, 2.4, -8.5));
    combine.add(makeBox(3.4, 0.7, 0.9, MAT.red, 14.0, 0.55, -7.4, true));
    combine.visible = false;
    scene.add(combine);
    dynamicGroups.kombayn = combine;
    interactables.push({
      id: 'combine-int',
      type: 'combine',
      label: 'Kombayn bilan barcha pishgan hosilni yig‘ish',
      x: 14.0,
      z: -9.5,
      radius: 3.6,
      requires: 'kombayn'
    });
  }

  function rebuildColliders() {
    const s = State.get();
    colliders = [
      { minX: 4.0, maxX: 6.4, minZ: -3.7, maxZ: -1.3, tag: 'well' },
      { minX: 6.9, maxX: 10.1, minZ: 1.0, maxZ: 3.0, tag: 'shop' },
      { minX: 6.9, maxX: 10.1, minZ: 5.2, maxZ: 7.2, tag: 'market' },
      { minX: 11.2, maxX: 19.0, minZ: 11.8, maxZ: 19.8, tag: 'pond' }
    ];

    if (s.upgrades.fermer_qasri) {
      colliders.push({ minX: -5.1, maxX: -0.95, minZ: -8.35, maxZ: -7.55 });
      colliders.push({ minX: 0.95, maxX: 5.1, minZ: -8.35, maxZ: -7.55 });
      colliders.push({ minX: -5.1, maxX: 5.1, minZ: -15.2, maxZ: -14.4 });
      colliders.push({ minX: -5.1, maxX: -4.5, minZ: -15.0, maxZ: -7.7 });
      colliders.push({ minX: 4.5, maxX: 5.1, minZ: -15.0, maxZ: -7.7 });
    } else if (s.upgrades.katta_uy) {
      colliders.push({ minX: -4.1, maxX: -0.95, minZ: -8.35, maxZ: -7.55 });
      colliders.push({ minX: 0.95, maxX: 4.1, minZ: -8.35, maxZ: -7.55 });
      colliders.push({ minX: -4.1, maxX: 4.1, minZ: -14.5, maxZ: -13.7 });
      colliders.push({ minX: -4.1, maxX: -3.5, minZ: -14.2, maxZ: -7.7 });
      colliders.push({ minX: 3.5, maxX: 4.1, minZ: -14.2, maxZ: -7.7 });
    } else {
      colliders.push({ minX: -3.0, maxX: -0.95, minZ: -8.35, maxZ: -7.55 });
      colliders.push({ minX: 0.95, maxX: 3.0, minZ: -8.35, maxZ: -7.55 });
      colliders.push({ minX: -3.0, maxX: 3.0, minZ: -13.6, maxZ: -12.7 });
      colliders.push({ minX: -3.1, maxX: -2.4, minZ: -13.3, maxZ: -7.7 });
      colliders.push({ minX: 2.4, maxX: 3.1, minZ: -13.3, maxZ: -7.7 });
    }

    if (s.upgrades.ombor_katta) {
      colliders.push({ minX: -15.8, maxX: -8.2, minZ: -10.3, maxZ: -3.4 });
    } else {
      colliders.push({ minX: -14.4, maxX: -8.8, minZ: -9.3, maxZ: -3.9 });
    }

    if (s.upgrades.issiqxona) {
      colliders.push({ minX: 10.0, maxX: 15.3, minZ: -5.1, maxZ: -4.75 });
      colliders.push({ minX: 10.0, maxX: 15.3, minZ: -0.05, maxZ: 0.3 });
      colliders.push({ minX: 14.95, maxX: 15.35, minZ: -5.0, maxZ: 0.2 });
    }
  }

  function spawnAnimalMesh(type, index) {
    const g = new THREE.Group();
    if (type === 'tovuq') {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), MAT.white);
      body.scale.set(0.95, 0.85, 1.2);
      body.position.set(0, 0.26, 0);
      body.castShadow = true;
      g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), MAT.white);
      head.position.set(0, 0.48, 0.2);
      g.add(head);
      g.add(makeBox(0.08, 0.06, 0.12, MAT.yellow, 0, 0.45, 0.34));
      g.add(makeBox(0.06, 0.09, 0.12, MAT.red, 0, 0.6, 0.2));
      g.position.set(-13.4 + (index % 3) * 0.9, 0, 1.2 + Math.floor(index / 3) * 1.6);
      g.userData = { homeX: -12.6, homeZ: 2.4, range: 1.4, phase: index * 1.4 };
    } else if (type === 'qoy') {
      const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), MAT.white);
      body.scale.set(0.95, 0.85, 1.25);
      body.position.set(0, 0.52, 0);
      body.castShadow = true;
      g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), MAT.black);
      head.position.set(0, 0.66, 0.55);
      g.add(head);
      [[-0.2, -0.28], [0.2, -0.28], [-0.2, 0.28], [0.2, 0.28]].forEach(([lx, lz]) => {
        g.add(makeBox(0.12, 0.32, 0.12, MAT.black, lx, 0.16, lz));
      });
      g.position.set(-14.5 + (index % 3) * 1.3, 0, 9.5 + Math.floor(index / 3) * 1.8);
      g.userData = { homeX: -13.5, homeZ: 10.5, range: 2.1, phase: index * 1.7 };
    } else if (type === 'echki') {
      const goatMat = new THREE.MeshStandardMaterial({ color: 0xb08a64, roughness: 0.85 });
      g.add(makeBox(0.62, 0.52, 0.95, goatMat, 0, 0.52, 0, true));
      g.add(makeBox(0.3, 0.32, 0.36, goatMat, 0, 0.72, 0.52));
      g.add(makeBox(0.06, 0.18, 0.06, MAT.white, -0.1, 0.94, 0.48));
      g.add(makeBox(0.06, 0.18, 0.06, MAT.white, 0.1, 0.94, 0.48));
      [[-0.18, -0.32], [0.18, -0.32], [-0.18, 0.32], [0.18, 0.32]].forEach(([lx, lz]) => {
        g.add(makeBox(0.11, 0.34, 0.11, MAT.woodDark, lx, 0.17, lz));
      });
      g.position.set(-14.2 + (index % 2) * 1.4, 0, 9.2 + Math.floor(index / 2) * 1.8);
      g.userData = { homeX: -13.5, homeZ: 10.5, range: 2.2, phase: index * 1.9 + 0.5 };
    } else if (type === 'sigir') {
      g.add(makeBox(0.88, 0.76, 1.42, MAT.white, 0, 0.72, 0, true));
      g.add(makeBox(0.42, 0.38, 0.54, MAT.black, 0.26, 0.8, 0.1));
      g.add(makeBox(0.42, 0.35, 0.45, MAT.black, -0.24, 0.75, -0.3));
      g.add(makeBox(0.46, 0.42, 0.48, MAT.white, 0, 0.92, 0.8, true));
      g.add(makeBox(0.08, 0.16, 0.08, MAT.hay, -0.18, 1.18, 0.76));
      g.add(makeBox(0.08, 0.16, 0.08, MAT.hay, 0.18, 1.18, 0.76));
      [[-0.28, -0.48], [0.28, -0.48], [-0.28, 0.48], [0.28, 0.48]].forEach(([lx, lz]) => {
        g.add(makeBox(0.15, 0.4, 0.15, MAT.black, lx, 0.2, lz));
      });
      g.position.set(12.5 + (index % 2) * 1.8, 0, 5.4 + Math.floor(index / 2) * 2.0);
      g.userData = { homeX: 13.4, homeZ: 6.5, range: 1.8, phase: index * 2.1 };
    }
    scene.add(g);
    animalEntities[type].push(g);
  }

  function syncWorldWithState() {
    const s = State.get();
    if (dynamicGroups.smallHouse && dynamicGroups.bigHouse && dynamicGroups.fermer_qasri) {
      dynamicGroups.smallHouse.visible = !s.upgrades.katta_uy && !s.upgrades.fermer_qasri;
      dynamicGroups.bigHouse.visible = !!s.upgrades.katta_uy && !s.upgrades.fermer_qasri;
      dynamicGroups.fermer_qasri.visible = !!s.upgrades.fermer_qasri;
    }
    if (dynamicGroups.smallBarn && dynamicGroups.bigBarn) {
      dynamicGroups.smallBarn.visible = !s.upgrades.ombor_katta;
      dynamicGroups.bigBarn.visible = !!s.upgrades.ombor_katta;
    }
    [
      'yangi_yer_1', 'yangi_yer_2', 'yangi_yer_3', 'yangi_yer_4', 'yangi_yer_5', 'yangi_yer_6',
      'suv_nasosi', 'katta_rezervuar', 'issiqxona', 'issiqxona_katta',
      'tovuqxona', 'qoy_yaylov', 'sigirxona', 'traktor', 'kombayn',
      'asalari_uyasi', 'meva_bogi', 'tegirmon', 'sut_zavodi', 'quyosh_panellari', 'agro_markaz',
      'baliq_hovuzi', 'qahva_dokoni'
    ].forEach((id) => {
      if (dynamicGroups[id]) {
        dynamicGroups[id].visible = !!s.upgrades[id];
      }
    });

    ['tovuq', 'qoy', 'echki', 'sigir'].forEach((type) => {
      const target = s.animals[type] || 0;
      const list = animalEntities[type];
      while (list.length < target) {
        spawnAnimalMesh(type, list.length);
      }
      while (list.length > target) {
        const m = list.pop();
        scene.remove(m);
      }
    });

    s.plots.forEach((p) => {
      const pm = plotMeshes[p.id];
      if (!pm) return;
      pm.group.visible = State.isPlotUnlocked(p);
      pm.sprinkler.visible = !!(s.upgrades.avto_sugorish || s.upgrades.zamonaviy_sugorish);
    });

    rebuildColliders();
  }

  const particleGeo = new THREE.SphereGeometry(0.055, 5, 4);
  function spawnParticles(type, x, y, z, count) {
    let color = 0x4cc3ff;
    let speed = 2.4;
    let grav = 9.0;
    if (type === 'soil') {
      color = 0x7b5332;
      speed = 1.8;
      grav = 8.0;
    } else if (type === 'harvest') {
      color = 0xffdd55;
      speed = 2.6;
      grav = 4.0;
    } else if (type === 'feed') {
      color = 0xf2c94c;
      speed = 2.0;
      grav = 7.5;
    } else if (type === 'well') {
      color = 0x56ccf2;
      speed = 3.0;
      grav = 9.5;
    }
    const mat = new THREE.MeshBasicMaterial({ color });
    const n = count || 12;
    for (let i = 0; i < n; i++) {
      const mesh = new THREE.Mesh(particleGeo, mat);
      mesh.position.set(x + (Math.random() - 0.5) * 0.25, y, z + (Math.random() - 0.5) * 0.25);
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.75) * speed;
      scene.add(mesh);
      particles.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: 1.2 + Math.random() * 2.2,
        vz: Math.sin(ang) * spd,
        grav,
        life: 0.55 + Math.random() * 0.35
      });
    }
  }

  function triggerWellAnimation() {
    wellAnimTimer = 1.0;
    spawnParticles('well', 5.2, 1.15, -2.5, 16);
  }

  function updateParticlesAndProps(dt, timeSec) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        scene.remove(pt.mesh);
        particles.splice(i, 1);
        continue;
      }
      pt.vy -= pt.grav * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y = Math.max(0.05, pt.mesh.position.y + pt.vy * dt);
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.scale.setScalar(Math.max(0.2, pt.life * 1.4));
    }

    if (wellAnimTimer > 0 && wellCrankGroup && wellBucketMesh && wellRopeMesh) {
      wellAnimTimer = Math.max(0, wellAnimTimer - dt);
      wellCrankGroup.rotation.x += dt * 11;
      const lift = Math.sin(wellAnimTimer * Math.PI) * 0.45;
      wellBucketMesh.position.y = 1.12 + lift;
      wellRopeMesh.scale.y = Math.max(0.3, 1 - lift);
    }

    if (windmillBlades) windmillBlades.rotation.z -= dt * 0.75;
    if (millBlades) millBlades.rotation.z -= dt * 1.1;
    if (pondWaterMesh) pondWaterMesh.position.y = 0.08 + Math.sin(timeSec * 2.2) * 0.015;
  }

  function updatePlotsVisuals(timeSec) {
    const plots = State.get().plots;
    const s = State.get();
    for (let i = 0; i < plots.length; i++) {
      const p = plots[i];
      const pm = plotMeshes[p.id];
      if (!pm || !pm.group.visible) continue;

      const wantWet = p.watered > 5;
      if (pm.isWet !== wantWet) {
        pm.isWet = wantWet;
        const m = wantWet ? MAT.soilWet : MAT.soilDry;
        pm.soilMesh.material = m;
        pm.ridges.forEach((r) => { r.material = m; });
      }

      if (pm.sprinkler.visible && (s.upgrades.avto_sugorish || s.upgrades.zamonaviy_sugorish)) {
        pm.spArm.rotation.y = timeSec * 3.5 + p.id;
      }

      if (!p.cropId) {
        if (pm.renderedCrop !== null) {
          pm.plantHolder.clear();
          pm.renderedCrop = null;
          pm.renderedStage = -1;
        }
        pm.readyMarker.visible = false;
        continue;
      }

      const stage = p.ready ? 2 : p.progress >= 0.45 ? 1 : 0;
      if (pm.renderedCrop !== p.cropId || pm.renderedStage !== stage) {
        pm.plantHolder.clear();
        pm.plantHolder.add(createCropVisual(p.cropId, stage));
        pm.renderedCrop = p.cropId;
        pm.renderedStage = stage;
        pm.popScale = 0.4;
      }
      if (pm.popScale < 1) {
        pm.popScale = Math.min(1, pm.popScale + 0.08);
        pm.plantHolder.scale.setScalar(pm.popScale);
      }

      pm.readyMarker.visible = !!p.ready;
      if (p.ready) {
        pm.readyMarker.position.y = 1.32 + Math.sin(timeSec * 3.8 + p.id) * 0.1;
        pm.readyMarker.rotation.y = timeSec * 2.2;
      }
    }
  }

  function updateDayNight(hours) {
    const h = ((hours % 24) + 24) % 24;
    const angle = ((h - 6) / 24) * Math.PI * 2;
    const sunY = Math.sin(angle) * 42;
    const sunX = Math.cos(angle) * 48;

    sunSphere.position.set(sunX, sunY, -34);
    sunSphere.visible = sunY > -4;

    moonSphere.position.set(-sunX, -sunY, -34);
    moonSphere.visible = -sunY > -4;

    sunLight.position.set(sunX * 0.7, Math.max(6, sunY), 20);

    const dayFactor = Math.max(0, Math.min(1, (Math.sin(angle) + 0.18) / 1.18));
    const topDay = new THREE.Color(0x4599df);
    const botDay = new THREE.Color(0xc7ecff);
    const topDusk = new THREE.Color(0x705182);
    const botDusk = new THREE.Color(0xf69d6b);
    const topNight = new THREE.Color(0x0b1326);
    const botNight = new THREE.Color(0x1b2b4a);

    if (dayFactor > 0.45) {
      const t = (dayFactor - 0.45) / 0.55;
      skyUniforms.topColor.value.copy(topDusk).lerp(topDay, t);
      skyUniforms.bottomColor.value.copy(botDusk).lerp(botDay, t);
    } else {
      const t = dayFactor / 0.45;
      skyUniforms.topColor.value.copy(topNight).lerp(topDusk, t);
      skyUniforms.bottomColor.value.copy(botNight).lerp(botDusk, t);
    }

    scene.fog.color.copy(skyUniforms.bottomColor.value);
    if (starMat) {
      starMat.opacity = Math.max(0, Math.min(1, (0.35 - dayFactor) * 3.0));
    }

    sunLight.intensity = 0.1 + dayFactor * 1.1;
    hemiLight.intensity = 0.28 + dayFactor * 0.54;
    moonLight.intensity = (1 - dayFactor) * 0.38;

    const isNight = dayFactor < 0.32;
    nightLights.forEach((nl) => {
      nl.light.intensity = isNight ? nl.maxIntensity : 0;
    });
    nightEmissives.forEach((ne) => {
      ne.mat.color.setHex(isNight ? ne.night : ne.day);
    });
  }

  function updateAnimalsAnimation(timeSec) {
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.position.x += c.userData.speed * 0.016;
      if (c.position.x > 80) c.position.x = -80;
    }

    for (let i = 0; i < chimneySmoke.length; i++) {
      const s = chimneySmoke[i];
      const t = (timeSec * 0.65 + s.userData.offset) % 2.4;
      s.position.y = s.userData.baseY + t * 0.85;
      s.scale.setScalar(0.75 + t * 0.38);
    }

    ['tovuq', 'qoy', 'echki', 'sigir'].forEach((type) => {
      animalEntities[type].forEach((m, idx) => {
        const d = m.userData;
        const t = timeSec * (type === 'tovuq' ? 0.9 : 0.45) + d.phase;
        const nx = d.homeX + Math.sin(t) * d.range;
        const nz = d.homeZ + Math.cos(t * 0.7 + idx) * d.range;
        const dx = nx - m.position.x;
        const dz = nz - m.position.z;
        if (Math.abs(dx) + Math.abs(dz) > 0.001) {
          m.rotation.y = Math.atan2(dx, dz);
        }
        m.position.x = nx;
        m.position.z = nz;
        if (type === 'tovuq') {
          m.position.y = Math.abs(Math.sin(timeSec * 6 + idx)) * 0.06;
        }
      });
    });
  }

  function getPlayBounds() {
    return {
      minX: -55.5,
      maxX: 55.5,
      minZ: -38.0,
      maxZ: 46.0
    };
  }

  // Exact foot-to-pillow coordinates so farmer lies squarely ON the mattress inside the house!
  function getHouseBedTransform() {
    const s = State.get();
    if (s.upgrades.fermer_qasri) {
      return { footX: -2.8, footZ: -11.5, topY: 0.92, headZ: -13.15, rotY: 0 };
    }
    if (s.upgrades.katta_uy) {
      return { footX: -2.5, footZ: -11.3, topY: 0.84, headZ: -12.95, rotY: 0 };
    }
    return { footX: -1.7, footZ: -10.72, topY: 0.82, headZ: -12.35, rotY: 0 };
  }

  function render() {
    if (renderer && scene && camera) {
      renderer.render(scene, camera);
    }
  }

  function getInteractableTractor() {
    return interactables.find((it) => it.id === 'tractor-int');
  }

  window.FarmGame.World = {
    init,
    applyQualitySettings,
    syncWorldWithState,
    updatePlotsVisuals,
    updateParticlesAndProps,
    updateDayNight,
    updateAnimalsAnimation,
    spawnParticles,
    triggerWellAnimation,
    getPlayBounds,
    getHouseBedTransform,
    render,
    getScene: () => scene,
    getCamera: () => camera,
    getRenderer: () => renderer,
    getColliders: () => colliders,
    getInteractables: () => interactables,
    getTractorGroup: () => tractorGroup,
    getInteractableTractor
  };
})();
