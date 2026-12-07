(function () {
  window.FarmGame = window.FarmGame || {};
  const C = window.FarmGame.Config;
  const State = window.FarmGame.State;
  const World = window.FarmGame.World;

  let activeModalTab = 'shop';
  let activeShopCat = 'seeds';
  let menuOpen = true;
  let modalOpen = false;
  let callbacks = {};

  function init(cbs) {
    callbacks = cbs || {};

    // Main Menu buttons
    document.getElementById('menu-btn-start').addEventListener('click', () => {
      if (callbacks.onStartNew) callbacks.onStartNew();
    });
    document.getElementById('menu-btn-continue').addEventListener('click', () => {
      if (callbacks.onContinue) callbacks.onContinue();
    });
    document.getElementById('menu-btn-saves').addEventListener('click', () => openModal('saves'));
    document.getElementById('menu-btn-farm').addEventListener('click', () => openModal('farm'));
    document.getElementById('menu-btn-shop').addEventListener('click', () => openModal('shop'));
    document.getElementById('menu-btn-market').addEventListener('click', () => openModal('market'));
    document.getElementById('menu-btn-quests').addEventListener('click', () => openModal('quests'));
    document.getElementById('menu-btn-settings').addEventListener('click', () => openModal('settings'));

    // Top HUD buttons
    document.getElementById('hud-farm-btn').addEventListener('click', () => openModal('farm'));
    document.getElementById('btn-open-menu').addEventListener('click', () => openMainMenu());
    document.getElementById('btn-open-inventory').addEventListener('click', () => openModal('farm'));

    document.querySelectorAll('[data-open-modal]').forEach((btn) => {
      btn.addEventListener('click', () => openModal(btn.getAttribute('data-open-modal')));
    });

    // Modal header tabs & close
    document.querySelectorAll('.modal-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        activeModalTab = tab.getAttribute('data-tab');
        renderModal();
      });
    });
    document.getElementById('modal-close-btn').addEventListener('click', closeModal);
    document.getElementById('modal-overlay').addEventListener('click', (e) => {
      if (e.target.id === 'modal-overlay') closeModal();
    });

    // Tools bar
    document.querySelectorAll('#tools-bar .slot-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        State.get().selectedTool = btn.getAttribute('data-tool');
        if (callbacks.onActivity) callbacks.onActivity();
        updateHud();
      });
    });

    // Keyboard shortcuts for tools (1,2,3), Esc, H
    window.addEventListener('keydown', (e) => {
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      if (e.code === 'Digit1') {
        State.get().selectedTool = 'hand';
        updateHud();
      } else if (e.code === 'Digit2') {
        State.get().selectedTool = 'water';
        updateHud();
      } else if (e.code === 'Digit3') {
        State.get().selectedTool = 'harvest';
        updateHud();
      } else if (e.code === 'Escape') {
        if (modalOpen) closeModal();
        else if (!menuOpen) openMainMenu();
      } else if (e.code === 'KeyH' && !menuOpen && !modalOpen) {
        window.FarmGame.Robot.openHelpModal(true);
      }
    });

    refreshContinueButton();
    updateHud();
  }

  function refreshContinueButton() {
    const btn = document.getElementById('menu-btn-continue');
    if (State.hasSavedGame() || !menuOpen) {
      btn.classList.remove('hidden');
    } else if (activeShopCat === 'workers') {
      const wc = s.workerCounts || {};
      C.WORKERS.forEach((w) => {
        const count = wc[w.id] || 0;
        const maxed = count >= w.maxCount;
        const price = maxed ? 0 : w.prices[count];
        const locked = s.level < w.unlockLevel;
        html += `
          <div class="item-card ${maxed ? 'owned' : locked ? 'locked' : ''}">
            <div class="card-top">
              <div class="card-icon">${w.icon}</div>
              <div>
                <div class="card-title">${w.name} (${count}/${w.maxCount})</div>
                <div class="card-sub">${maxed ? '✅ Maksimal jamoa' : `${w.unlockLevel}-daraja`}</div>
              </div>
            </div>
            <div class="card-desc">${w.desc}</div>
            <div class="card-footer">
              <span class="card-price">${maxed ? 'To‘liq' : `🪙 ${price}`}</span>
              <button class="btn-buy" data-hire-worker="${w.id}" ${maxed || locked || s.coins < price ? 'disabled' : ''}>
                ${maxed ? 'To‘liq' : locked ? `${w.unlockLevel}-daraja` : `Yollash (+1)`}
              </button>
            </div>
          </div>
        `;
      });
    } else {
      btn.classList.add('hidden');
    }
  }

  function showGameHud(visible) {
    const ids = ['top-hud', 'bottom-hud', 'quest-tracker', 'controls-mini', 'crosshair'];
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('hidden', !visible);
    });
  }

  function openMainMenu() {
    menuOpen = true;
    modalOpen = false;
    document.getElementById('modal-overlay').classList.add('hidden');
    document.getElementById('main-menu').classList.remove('hidden');
    showGameHud(false);
    refreshContinueButton();
    if (document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
    window.FarmGame.Player.clearKeys();
  }

  function closeMainMenu() {
    menuOpen = false;
    document.getElementById('main-menu').classList.add('hidden');
    showGameHud(true);
    updateHud();
  }

  function openModal(tabName) {
    activeModalTab = tabName || 'shop';
    modalOpen = true;
    if (callbacks.onActivity) callbacks.onActivity();
    if (document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
    window.FarmGame.Player.clearKeys();
    document.getElementById('modal-overlay').classList.remove('hidden');
    renderModal();
  }

  function closeModal() {
    modalOpen = false;
    document.getElementById('modal-overlay').classList.add('hidden');
    updateHud();
  }

  function isOverlayOpen() {
    return menuOpen || modalOpen || window.FarmGame.Robot.isIdleModalOpen();
  }

  function toast(msg, type) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const div = document.createElement('div');
    div.className = `toast ${type || ''}`;
    div.textContent = msg;
    container.appendChild(div);
    setTimeout(() => {
      div.remove();
    }, 3000);
  }

  function updatePrompt(target) {
    const el = document.getElementById('interact-prompt');
    const lbl = document.getElementById('interact-label');
    if (!el || !lbl) return;
    if (!target || isOverlayOpen()) {
      el.classList.add('hidden');
      return;
    }
    lbl.textContent = target.label;
    el.classList.remove('hidden');
  }

  function updateHud() {
    const s = State.get();
    document.getElementById('hud-farm-name').textContent = s.farmName;
    document.getElementById('hud-coins').textContent = s.coins;
    document.getElementById('modal-coins-val').textContent = s.coins;
    document.getElementById('hud-level').textContent = `Daraja ${s.level}`;

    const prevXp = State.getPrevLevelXp();
    const nextXp = State.getNextLevelXp();
    const span = Math.max(1, nextXp - prevXp);
    const pct = s.level >= C.LEVEL_XP.length ? 100 : Math.min(100, Math.floor(((s.xp - prevXp) / span) * 100));
    document.getElementById('hud-xp-text').textContent = `${s.xp} / ${nextXp} XP`;
    document.getElementById('hud-xp-fill').style.width = `${pct}%`;

    const phase = State.getDayPhase(s.timeHours);
    document.getElementById('hud-phase-icon').textContent = phase.icon;
    document.getElementById('hud-day').textContent = `${s.day}-kun`;
    document.getElementById('hud-clock').textContent = `${State.formatClock(s.timeHours)} • ${phase.name}`;

    // Water bar
    const maxW = State.getMaxWater();
    document.getElementById('hud-water-text').textContent = `${Math.floor(s.water)} / ${maxW}`;
    document.getElementById('hud-water-fill').style.width = `${Math.min(100, (s.water / maxW) * 100)}%`;

    // Inventory count
    document.getElementById('hud-inv-count').textContent = `${State.getInventoryTotal()} / ${State.getBarnCapacity()}`;

    // Tractor badge
    const tb = document.getElementById('tractor-badge');
    if (tb) tb.classList.toggle('hidden', !window.FarmGame.Player.isDrivingTractor());

    // Tools active highlight
    document.querySelectorAll('#tools-bar .slot-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-tool') === s.selectedTool);
    });

    // Seeds bar
    const seedsBar = document.getElementById('seeds-bar');
    if (seedsBar) {
      seedsBar.innerHTML = '';
      Object.values(C.CROPS).forEach((crop) => {
        const count = s.seeds[crop.id] || 0;
        const btn = document.createElement('button');
        btn.className = 'slot-btn' + (s.selectedSeed === crop.id ? ' active' : '') + (count === 0 ? ' empty-seed' : '');
        btn.title = `${crop.name} urug‘i (${count} ta)`;
        btn.innerHTML = `
          <span class="slot-qty">${count}</span>
          <span class="slot-icon">${crop.icon}</span>
          <span class="slot-name">${crop.name}</span>
        `;
        btn.addEventListener('click', () => {
          s.selectedSeed = crop.id;
          s.selectedTool = 'hand';
          if (callbacks.onActivity) callbacks.onActivity();
          updateHud();
        });
        seedsBar.appendChild(btn);
      });
    }

    // Active Quest Mini Tracker
    const nextQuest = C.QUESTS.find((q) => !s.completedQuests[q.id]);
    const qtTitle = document.getElementById('qt-title');
    const qtProg = document.getElementById('qt-progress-text');
    const qtFill = document.getElementById('qt-bar-fill');
    if (nextQuest) {
      const val = Math.min(nextQuest.target, nextQuest.getProgress(s));
      qtTitle.textContent = nextQuest.title;
      qtProg.textContent = `${val}/${nextQuest.target}`;
      qtFill.style.width = `${Math.floor((val / nextQuest.target) * 100)}%`;
    } else if (activeShopCat === 'workers') {
      const wc = s.workerCounts || {};
      C.WORKERS.forEach((w) => {
        const count = wc[w.id] || 0;
        const maxed = count >= w.maxCount;
        const price = maxed ? 0 : w.prices[count];
        const locked = s.level < w.unlockLevel;
        html += `
          <div class="item-card ${maxed ? 'owned' : locked ? 'locked' : ''}">
            <div class="card-top">
              <div class="card-icon">${w.icon}</div>
              <div>
                <div class="card-title">${w.name} (${count}/${w.maxCount})</div>
                <div class="card-sub">${maxed ? '✅ Maksimal jamoa' : `${w.unlockLevel}-daraja`}</div>
              </div>
            </div>
            <div class="card-desc">${w.desc}</div>
            <div class="card-footer">
              <span class="card-price">${maxed ? 'To‘liq' : `🪙 ${price}`}</span>
              <button class="btn-buy" data-hire-worker="${w.id}" ${maxed || locked || s.coins < price ? 'disabled' : ''}>
                ${maxed ? 'To‘liq' : locked ? `${w.unlockLevel}-daraja` : `Yollash (+1)`}
              </button>
            </div>
          </div>
        `;
      });
    } else {
      qtTitle.textContent = 'Barcha asosiy topshiriqlar bajarildi!';
      qtProg.textContent = '🏆';
      qtFill.style.width = '100%';
    }
  }

  function renderModal() {
    document.getElementById('modal-coins-val').textContent = State.get().coins;
    document.querySelectorAll('.modal-tab').forEach((t) => {
      t.classList.toggle('active', t.getAttribute('data-tab') === activeModalTab);
    });

    const body = document.getElementById('modal-body');
    if (activeModalTab === 'farm') renderFarmTab(body);
    else if (activeModalTab === 'saves') renderSavesTab(body);
    else if (activeModalTab === 'shop') renderShopTab(body);
    else if (activeModalTab === 'market') renderMarketTab(body);
    else if (activeModalTab === 'quests') renderQuestsTab(body);
    else if (activeModalTab === 'settings') renderSettingsTab(body);
  }

  function renderFarmTab(body) {
    const s = State.get();
    const unlockedCount = s.plots.filter((p) => State.isPlotUnlocked(p)).length;
    const invRows = Object.entries(s.inventory).filter(([, qty]) => qty > 0);
    const ownedUpgrades = C.UPGRADES.filter((u) => s.upgrades[u.id]);

    body.innerHTML = `
      <div class="modal-section-title">🏡 Mening Fermam — ${s.farmName}</div>
      <div class="settings-group">
        <div class="setting-row">
          <span><b>Ferma nomi:</b></span>
          <div style="display:flex;gap:8px;">
            <input id="farm-name-input" class="input-text" type="text" maxlength="26" value="${s.farmName}" />
            <button id="save-farm-name-btn" class="btn-buy">Saqlash</button>
          </div>
        </div>
        <div class="setting-row"><span>Daraja va Tajriba</span><b>${s.level}-daraja (${s.xp} XP)</b></div>
        <div class="setting-row"><span>Ekin maydonlari</span><b>${unlockedCount} ta faol maydon</b></div>
        <div class="setting-row"><span>Hayvonlar</span><b>🐔 ${s.animals.tovuq || 0} tovuq • 🐑 ${s.animals.qoy || 0} qo‘y • 🐐 ${s.animals.echki || 0} echki • 🐄 ${s.animals.sigir || 0} sigir</b></div>
        <div class="setting-row"><span>Ishchilar jamoasi</span><b>💧 ${s.workerCounts.sugorish || 0}/4 • 🌱 ${s.workerCounts.ekish || 0}/4 • 🚜 ${s.workerCounts.traktorchi || 0}/3 • 💼 ${s.workerCounts.sotuvchi || 0}/3</b></div>
        <div class="setting-row"><span>Ombor sig‘imi</span><b>${State.getInventoryTotal()} / ${State.getBarnCapacity()}</b></div>
      </div>

      <div class="modal-section-title" style="margin-top:14px;">📦 Ombordagi mahsulotlar</div>
      ${
        invRows.length === 0
          ? `<p style="color:#5f6f61;margin-bottom:14px;">Hozircha ombor bo‘sh. Ekin ekib hosil yig‘ing!</p>`
          : `<div class="cards-grid" style="margin-bottom:14px;">
              ${invRows
                .map(([id, qty]) => {
                  const item = C.MARKET_ITEMS[id];
                  return `<div class="item-card">
                    <div class="card-top">
                      <div class="card-icon">${item.icon}</div>
                      <div>
                        <div class="card-title">${item.name}</div>
                        <div class="card-sub">Miqdori: ${qty} dona • Narxi: ${item.sellPrice} tanga</div>
                      </div>
                    </div>
                  </div>`;
                })
                .join('')}
            </div>
            <button id="farm-go-market" class="btn-sell">⚖️ Bozorga o‘tib sotish</button>`
      }

      <div class="modal-section-title" style="margin-top:16px;">🏗️ Qurilgan va sotib olingan obyektlar</div>
      ${
        ownedUpgrades.length === 0
          ? `<p style="color:#5f6f61;">Hali qo‘shimcha bino yoki texnika olinmagan. Do‘kondan xarid qilishingiz mumkin.</p>`
          : `<div class="cards-grid">
              ${ownedUpgrades
                .map(
                  (u) => `<div class="item-card owned">
                    <div class="card-top">
                      <div class="card-icon">${u.icon}</div>
                      <div><div class="card-title">${u.name}</div><div class="card-sub">Fermada o‘rnatilgan</div></div>
                    </div>
                  </div>`
                )
                .join('')}
            </div>`
      }
    `;

    document.getElementById('save-farm-name-btn').addEventListener('click', () => {
      const val = document.getElementById('farm-name-input').value.trim();
      if (val) {
        s.farmName = val;
        State.saveGame();
        updateHud();
        toast('Ferma nomi saqlandi!', 'success');
      }
    });
    const goMarket = document.getElementById('farm-go-market');
    if (goMarket) {
      goMarket.addEventListener('click', () => {
        activeModalTab = 'market';
        renderModal();
      });
    }
  }

  function renderSavesTab(body) {
    const s = State.get();
    const list = State.getSavedFarmsList();

    body.innerHTML = `
      <div class="modal-section-title">💾 Saqlangan Fermalar (Saqlanganlar)</div>
      <div class="settings-group" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
        <div style="display:flex;gap:8px;flex:1;min-width:220px;">
          <input id="new-farm-name-input" class="input-text" type="text" maxlength="26" placeholder="Yangi ferma nomi (masalan: Oltin Dala)" style="flex:1;" />
          <button id="btn-create-new-farm" class="btn-buy">➕ Yangi ferma yaratish</button>
        </div>
        <button id="btn-save-current-farm" class="btn-sell">💾 Hozirgisini saqlash</button>
      </div>

      ${
        list.length === 0
          ? `<p style="color:#5f6f61;margin-top:10px;">Hali saqlangan ferma yo‘q. O‘yinni boshlang yoki "Hozirgisini saqlash" tugmasini bosing!</p>`
          : list
              .map((item) => {
                const isActive = item.saveId === s.saveId;
                return `
                  <div class="quest-row ${isActive ? 'active-quest' : ''}">
                    <div style="flex:1;">
                      <div style="font-weight:800;font-size:15px;">🏡 ${item.farmName} ${isActive ? '<span style="color:#3b8c47;font-size:12px;">(Joriy)</span>' : ''}</div>
                      <div style="font-size:12.5px;color:#5f6f61;margin-top:3px;">
                        🪙 <b>${item.coins}</b> tanga • ⭐ <b>${item.level}-daraja</b> • 📅 <b>${item.day}-kun</b>
                      </div>
                      <div style="font-size:11.5px;color:#7c8b80;margin-top:2px;">Saqlangan vaqti: ${item.updatedAt || '-'}</div>
                    </div>
                    <div style="display:flex;gap:8px;align-items:center;">
                      <button class="btn-buy" data-load-save="${item.saveId}">▶️ Yuklash</button>
                      <button class="btn-danger" data-del-save="${item.saveId}">🗑️</button>
                    </div>
                  </div>
                `;
              })
              .join('')
      }
    `;

    document.getElementById('btn-save-current-farm').addEventListener('click', () => {
      State.saveGame();
      toast(`"${s.farmName}" Saqlanganlar ro‘yxatiga saqlandi!`, 'success');
      renderModal();
      refreshContinueButton();
    });

    document.getElementById('btn-create-new-farm').addEventListener('click', () => {
      const nameInput = document.getElementById('new-farm-name-input').value.trim();
      const name = nameInput || `Ferma #${list.length + 1}`;
      if (callbacks.onCreateNamedFarm) {
        callbacks.onCreateNamedFarm(name);
      }
    });

    body.querySelectorAll('[data-load-save]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-load-save');
        if (callbacks.onLoadFarmById) callbacks.onLoadFarmById(id);
      });
    });

    body.querySelectorAll('[data-del-save]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-save');
        State.deleteSavedFarmById(id);
        toast('Saqlangan ferma o‘chirildi.', 'warn');
        renderModal();
        refreshContinueButton();
      });
    });
  }

  function renderShopTab(body) {
    const s = State.get();
    const cats = [
      { id: 'seeds', label: '🌱 Urug‘lar' },
      { id: 'irrigation', label: '💧 Sug‘orish' },
      { id: 'buildings', label: '🏗️ Yer va Binolar' },
      { id: 'vehicles', label: '🚜 Texnika' },
      { id: 'workers', label: '👷 Ishchilar' },
      { id: 'animals', label: '🐄 Hayvonlar' }
    ];

    let html = `
      <div class="modal-section-title">🛒 Ferma Do‘koni</div>
      <div class="subtabs">
        ${cats
          .map(
            (c) =>
              `<button class="subtab-btn ${activeShopCat === c.id ? 'active' : ''}" data-shop-cat="${c.id}">${c.label}</button>`
          )
          .join('')}
      </div>
      <div class="cards-grid" id="shop-cards-grid">
    `;

    if (activeShopCat === 'seeds') {
      Object.values(C.CROPS).forEach((crop) => {
        const locked = s.level < crop.unlockLevel;
        const ownedSeeds = s.seeds[crop.id] || 0;
        html += `
          <div class="item-card ${locked ? 'locked' : ''}">
            <div class="card-top">
              <div class="card-icon">${crop.icon}</div>
              <div>
                <div class="card-title">${crop.name} urug‘i</div>
                <div class="card-sub">Sumkada: ${ownedSeeds} ta • O‘sishi: ${crop.growTime}s • Hosil: ${crop.yieldCount} ta</div>
              </div>
            </div>
            <div class="card-desc">
              Bozorda donasi <b>${crop.sellPrice} tanga</b> (jami ~${crop.sellPrice * crop.yieldCount} tanga daromad).
              ${locked ? `<br><span style="color:#c93b3b">🔒 ${crop.unlockLevel}-darajada ochiladi</span>` : ''}
            </div>
            <div class="card-footer">
              <span class="card-price">🪙 ${crop.seedPrice}</span>
              <div style="display:flex;gap:5px;">
                <button class="btn-buy" data-buy-seed="${crop.id}" data-qty="1" ${locked || s.coins < crop.seedPrice ? 'disabled' : ''}>+1</button>
                <button class="btn-buy" data-buy-seed="${crop.id}" data-qty="5" ${locked || s.coins < crop.seedPrice * 5 ? 'disabled' : ''}>+5</button>
              </div>
            </div>
          </div>
        `;
      });
    } else if (activeShopCat === 'animals') {
      Object.values(C.ANIMALS).forEach((an) => {
        const hasBuilding = !!s.upgrades[an.requires];
        const count = s.animals[an.id] || 0;
        const maxed = count >= an.maxCount;
        html += `
          <div class="item-card ${!hasBuilding ? 'locked' : ''}">
            <div class="card-top">
              <div class="card-icon">${an.icon}</div>
              <div>
                <div class="card-title">${an.name} (${count}/${an.maxCount})</div>
                <div class="card-sub">Mahsulot: ${an.productName} (${C.ANIMAL_PRODUCTS[an.productId].sellPrice} tanga)</div>
              </div>
            </div>
            <div class="card-desc">
              ${an.desc}
              ${!hasBuilding ? `<br><span style="color:#c93b3b">🔒 Avval "${an.requiresName}" quring</span>` : ''}
            </div>
            <div class="card-footer">
              <span class="card-price">🪙 ${an.price}</span>
              <button class="btn-buy" data-buy-animal="${an.id}" ${!hasBuilding || maxed || s.coins < an.price ? 'disabled' : ''}>
                ${maxed ? 'To‘liq' : 'Sotib olish'}
              </button>
            </div>
          </div>
        `;
      });
    } else if (activeShopCat === 'workers') {
      const wc = s.workerCounts || {};
      C.WORKERS.forEach((w) => {
        const count = wc[w.id] || 0;
        const maxed = count >= w.maxCount;
        const price = maxed ? 0 : w.prices[count];
        const locked = s.level < w.unlockLevel;
        html += `
          <div class="item-card ${maxed ? 'owned' : locked ? 'locked' : ''}">
            <div class="card-top">
              <div class="card-icon">${w.icon}</div>
              <div>
                <div class="card-title">${w.name} (${count}/${w.maxCount})</div>
                <div class="card-sub">${maxed ? '✅ Maksimal jamoa' : `${w.unlockLevel}-daraja`}</div>
              </div>
            </div>
            <div class="card-desc">${w.desc}</div>
            <div class="card-footer">
              <span class="card-price">${maxed ? 'To‘liq' : `🪙 ${price}`}</span>
              <button class="btn-buy" data-hire-worker="${w.id}" ${maxed || locked || s.coins < price ? 'disabled' : ''}>
                ${maxed ? 'To‘liq' : locked ? `${w.unlockLevel}-daraja` : `Yollash (+1)`}
              </button>
            </div>
          </div>
        `;
      });
    } else {
      const list = C.UPGRADES.filter((u) => u.category === activeShopCat);
      list.forEach((u) => {
        const owned = !!s.upgrades[u.id];
        const locked = s.level < u.unlockLevel;
        html += `
          <div class="item-card ${owned ? 'owned' : locked ? 'locked' : ''}">
            <div class="card-top">
              <div class="card-icon">${u.icon}</div>
              <div>
                <div class="card-title">${u.name}</div>
                <div class="card-sub">${owned ? '✅ Sotib olingan' : `${u.unlockLevel}-daraja`}</div>
              </div>
            </div>
            <div class="card-desc">${u.desc}</div>
            <div class="card-footer">
              <span class="card-price">${owned ? 'Mavjud' : `🪙 ${u.price}`}</span>
              <button class="btn-buy" data-buy-upgrade="${u.id}" ${owned || locked || s.coins < u.price ? 'disabled' : ''}>
                ${owned ? 'O‘rnatilgan' : locked ? `${u.unlockLevel}-daraja` : 'Sotib olish'}
              </button>
            </div>
          </div>
        `;
      });
    }

    html += `</div>`;
    body.innerHTML = html;

    // Bind shop category switchers
    body.querySelectorAll('[data-shop-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeShopCat = btn.getAttribute('data-shop-cat');
        renderModal();
      });
    });

    // Bind seed buying
    body.querySelectorAll('[data-buy-seed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-buy-seed');
        const qty = parseInt(btn.getAttribute('data-qty'), 10);
        const crop = C.CROPS[id];
        const cost = crop.seedPrice * qty;
        if (s.coins < cost) return;
        s.coins -= cost;
        s.seeds[id] = (s.seeds[id] || 0) + qty;
        s.selectedSeed = id;
        s.selectedTool = 'hand';
        State.saveGame();
        toast(`${qty} ta ${crop.name} urug‘i sotib olindi!`, 'success');
        if (callbacks.onAfterAction) callbacks.onAfterAction('buy_seed', id);
        renderModal();
        updateHud();
      });
    });

    // Bind upgrade buying
    body.querySelectorAll('[data-buy-upgrade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-buy-upgrade');
        const upg = C.UPGRADES.find((u) => u.id === id);
        if (!upg || s.upgrades[id] || s.coins < upg.price) return;
        s.coins -= upg.price;
        s.upgrades[id] = true;
        if (id === 'katta_rezervuar') s.water = State.getMaxWater();
        World.syncWorldWithState();
        if (window.FarmGame.Workers) window.FarmGame.Workers.syncWithState();
        State.saveGame();
        toast(`"${upg.name}" qurildi / sotib olindi!`, 'success');
        if (callbacks.onAfterAction) callbacks.onAfterAction('buy_upgrade', id);
        renderModal();
        updateHud();
      });
    });

    // Bind animal buying
    body.querySelectorAll('[data-buy-animal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-buy-animal');
        const an = C.ANIMALS[id];
        if (!an || !s.upgrades[an.requires]) return;
        if ((s.animals[id] || 0) >= an.maxCount || s.coins < an.price) return;
        s.coins -= an.price;
        s.animals[id] = (s.animals[id] || 0) + 1;
        World.syncWorldWithState();
        if (window.FarmGame.Workers) window.FarmGame.Workers.syncWithState();
        State.saveGame();
        toast(`Yangi ${an.name} fermaga qo‘shildi!`, 'success');
        if (callbacks.onAfterAction) callbacks.onAfterAction('buy_animal', id);
        renderModal();
        updateHud();
      });
    });

    // Bind multi-worker hiring
    body.querySelectorAll('[data-hire-worker]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-hire-worker');
        const w = C.WORKERS.find((x) => x.id === id);
        if (!w) return;
        const count = s.workerCounts[id] || 0;
        if (count >= w.maxCount) return;
        const price = w.prices[count];
        if (s.level < w.unlockLevel || s.coins < price) return;
        s.coins -= price;
        s.workerCounts[id] = count + 1;
        if (window.FarmGame.Workers) window.FarmGame.Workers.syncWithState();
        State.saveGame();
        toast(`${w.name} (${count + 1}/${w.maxCount}) ishga olindi!`, 'success');
        if (callbacks.onAfterAction) callbacks.onAfterAction('buy_upgrade', id);
        renderModal();
        updateHud();
      });
    });
  }

  function renderMarketTab(body) {
    const s = State.get();
    const entries = Object.values(C.MARKET_ITEMS);
    let grandTotal = 0;

    const rowsHtml = entries
      .map((item) => {
        const qty = s.inventory[item.id] || 0;
        const unitPrice = State.getEffectiveSellPrice(item.id);
        const total = qty * unitPrice;
        grandTotal += total;
        return `
          <tr>
            <td>${item.icon} <b>${item.name}</b></td>
            <td>${qty} dona</td>
            <td>🪙 ${unitPrice}</td>
            <td><b>🪙 ${total}</b></td>
            <td>
              <button class="btn-sell" data-sell-item="${item.id}" ${qty <= 0 ? 'disabled' : ''}>Sotish</button>
            </td>
          </tr>
        `;
      })
      .join('');

    body.innerHTML = `
      <div class="modal-section-title">⚖️ Dehqon Bozori — Mahsulotlarni sotish</div>
      <table class="market-table">
        <thead>
          <tr>
            <th>Mahsulot nomi</th>
            <th>Mahsulot miqdori</th>
            <th>Bir dona narxi</th>
            <th>Jami narx</th>
            <th>Sotish tugmasi</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="market-summary">
        <div>Barcha mahsulotlar jami qiymati: <b>🪙 ${grandTotal} tanga</b></div>
        <button id="btn-sell-all" class="btn-sell" ${grandTotal <= 0 ? 'disabled' : ''}>💰 Hammasini sotish</button>
      </div>
    `;

    body.querySelectorAll('[data-sell-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-sell-item');
        sellMarketItem(id);
      });
    });

    const sellAllBtn = document.getElementById('btn-sell-all');
    if (sellAllBtn) {
      sellAllBtn.addEventListener('click', () => {
        let earned = 0;
        entries.forEach((item) => {
          const qty = s.inventory[item.id] || 0;
          if (qty > 0) {
            earned += qty * State.getEffectiveSellPrice(item.id);
            s.stats.soldByItem[item.id] = (s.stats.soldByItem[item.id] || 0) + qty;
            s.stats.soldTotal = (s.stats.soldTotal || 0) + qty;
            s.inventory[item.id] = 0;
          }
        });
        if (earned > 0) {
          State.addCoins(earned);
          const lvlUp = State.addXp(Math.max(10, Math.floor(earned / 12)));
          State.saveGame();
          toast(`Barcha mahsulotlar ${earned} tangaga sotildi!`, 'success');
          if (lvlUp) toast(`🎉 Tabriklaymiz! ${s.level}-darajaga ko‘tarildingiz!`, 'success');
          if (callbacks.onAfterAction) callbacks.onAfterAction('sell');
          renderModal();
          updateHud();
        }
      });
    }
  }

  function sellMarketItem(id) {
    const s = State.get();
    const item = C.MARKET_ITEMS[id];
    const qty = s.inventory[id] || 0;
    if (!item || qty <= 0) return;

    const earned = qty * State.getEffectiveSellPrice(id);
    s.inventory[id] = 0;
    s.stats.soldByItem[id] = (s.stats.soldByItem[id] || 0) + qty;
    s.stats.soldTotal = (s.stats.soldTotal || 0) + qty;
    State.addCoins(earned);
    const lvlUp = State.addXp(Math.max(5, Math.floor(earned / 12)));
    State.saveGame();
    toast(`${qty} ta ${item.name} ${earned} tangaga sotildi!`, 'success');
    if (lvlUp) toast(`🎉 Tabriklaymiz! ${s.level}-darajaga ko‘tarildingiz!`, 'success');
    if (callbacks.onAfterAction) callbacks.onAfterAction('sell', id);
    renderModal();
    updateHud();
  }

  function renderQuestsTab(body) {
    const s = State.get();
    const activeId = (C.QUESTS.find((q) => !s.completedQuests[q.id]) || {}).id;

    const questsHtml = C.QUESTS.map((q, idx) => {
      const done = !!s.completedQuests[q.id];
      const prog = done ? q.target : Math.min(q.target, q.getProgress(s));
      const pct = Math.floor((prog / q.target) * 100);
      return `
        <div class="quest-row ${done ? 'done' : q.id === activeId ? 'active-quest' : ''}">
          <div style="flex:1;">
            <div style="font-weight:800;font-size:14.5px;">${idx + 1}-vazifa: ${q.title} ${done ? '✅' : ''}</div>
            <div style="font-size:12.5px;color:#5f6f61;margin:3px 0 6px;">${q.desc}</div>
            <div class="qt-bar" style="max-width:340px;"><div class="qt-bar-fill" style="width:${pct}%"></div></div>
          </div>
          <div style="text-align:right;min-width:125px;">
            <div style="font-weight:800;font-size:13px;color:#b56c08;">🪙 +${q.rewardCoins} • ⭐ +${q.rewardXp} XP</div>
            <div style="font-size:12px;color:#3d4d40;margin-top:4px;">${prog} / ${q.target}</div>
          </div>
        </div>
      `;
    }).join('');

    body.innerHTML = `
      <div class="modal-section-title">📋 Topshiriqlar va Daraja (${s.level}-daraja)</div>
      <div style="margin-bottom:12px;font-size:13px;color:#4a5a4d;">
        Har bir bajarilgan topshiriq uchun tanga va tajriba beriladi. Daraja oshganda yangi ekinlar va binolar ochiladi!
      </div>
      ${questsHtml}
    `;
  }

  function renderSettingsTab(body) {
    const s = State.get();
    body.innerHTML = `
      <div class="modal-section-title">⚙️ O‘yin Sozlamalari</div>
      <div class="settings-group">
        <div class="setting-row">
          <div><b>Grafika sifati</b><div style="font-size:12px;color:#5f6f61;">Kuchsiz HP noutbuklar uchun "Past" yoki "O‘rta" tavsiya etiladi</div></div>
          <select id="set-quality" class="select-box">
            <option value="low" ${s.settings.quality === 'low' ? 'selected' : ''}>Past (Yuqori FPS)</option>
            <option value="medium" ${s.settings.quality === 'medium' ? 'selected' : ''}>O‘rta (Tavsiya etiladi)</option>
            <option value="high" ${s.settings.quality === 'high' ? 'selected' : ''}>Yuqori</option>
          </select>
        </div>
        <div class="setting-row">
          <div><b>3D Soyalar</b><div style="font-size:12px;color:#5f6f61;">O‘chirilgan bo‘lsa FPS barqaror bo‘ladi</div></div>
          <input id="set-shadows" type="checkbox" ${s.settings.shadows ? 'checked' : ''} style="width:20px;height:20px;" />
        </div>
        <div class="setting-row">
          <div><b>10 soniyalik robot yordami</b><div style="font-size:12px;color:#5f6f61;">Harakatsiz qolganda Robo-Do‘st avtomatik yordam beradi</div></div>
          <input id="set-idle-help" type="checkbox" ${s.settings.idleHelpEnabled ? 'checked' : ''} style="width:20px;height:20px;" />
        </div>
        <div class="setting-row">
          <div><b>Sichqoncha sezgirligi</b></div>
          <input id="set-sens" type="range" min="0.4" max="2.0" step="0.2" value="${s.settings.mouseSensitivity}" />
        </div>
        <div class="setting-row">
          <div><b>Kun/Tun vaqt tezligi</b></div>
          <select id="set-timespeed" class="select-box">
            <option value="0.5" ${s.settings.timeSpeed === 0.5 ? 'selected' : ''}>Sekin (0.5x)</option>
            <option value="1" ${s.settings.timeSpeed === 1 ? 'selected' : ''}>Normal (1x)</option>
            <option value="2" ${s.settings.timeSpeed === 2 ? 'selected' : ''}>Tez (2x)</option>
          </select>
        </div>
      </div>

      <div class="settings-group" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <button id="set-save-now" class="btn-buy">💾 O‘yinni hozir saqlash</button>
        <button id="set-reset-game" class="btn-danger">🔄 O‘yinni boshidan boshlash</button>
      </div>
    `;

    document.getElementById('set-quality').addEventListener('change', (e) => {
      s.settings.quality = e.target.value;
      World.applyQualitySettings();
      State.saveGame();
    });
    document.getElementById('set-shadows').addEventListener('change', (e) => {
      s.settings.shadows = e.target.checked;
      World.applyQualitySettings();
      State.saveGame();
    });
    document.getElementById('set-idle-help').addEventListener('change', (e) => {
      s.settings.idleHelpEnabled = e.target.checked;
      State.saveGame();
    });
    document.getElementById('set-sens').addEventListener('input', (e) => {
      s.settings.mouseSensitivity = parseFloat(e.target.value);
      State.saveGame();
    });
    document.getElementById('set-timespeed').addEventListener('change', (e) => {
      s.settings.timeSpeed = parseFloat(e.target.value);
      State.saveGame();
    });
    document.getElementById('set-save-now').addEventListener('click', () => {
      State.saveGame();
      toast('O‘yin jarayoni saqlandi!', 'success');
    });
    document.getElementById('set-reset-game').addEventListener('click', () => {
      if (callbacks.onResetGame) callbacks.onResetGame();
    });
  }

  window.FarmGame.UI = {
    init,
    openMainMenu,
    closeMainMenu,
    openModal,
    closeModal,
    isOverlayOpen,
    toast,
    updatePrompt,
    updateHud,
    renderModal,
    refreshContinueButton
  };
})();
