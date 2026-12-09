export class GameUI {
  constructor(root, callbacks) {
    this.root = root;
    this.cb = callbacks;
    this.wasCompact = window.innerWidth < 960 || window.innerHeight <= 540;
    this.recipeOpen = !this.wasCompact;
    this.portraitDismissed = false;
    this.tabletTab = 'restock';
    this.toastTimer = null;
    this.overlayNodes = new Map();

    this._renderSkeleton();
    this._bindInteractions();
    this.updateOrientationOverlay();
  }

  _renderSkeleton() {
    this.root.innerHTML = `
      <div id="world-overlays" class="world-overlays"></div>

      <!-- Top HUD -->
      <header class="hud-top">
        <div class="hud-stats">
          <div class="stat-pill stat-money"><span class="stat-ico">💰</span><span id="hud-money">฿160</span></div>
          <div class="stat-pill"><span class="stat-ico">☀️</span><span id="hud-day">Day 1 • 08:00</span></div>
          <div class="stat-pill"><span class="stat-ico">★</span><span id="hud-rating">4.8</span></div>
          <div class="stat-pill hide-xs"><span class="stat-ico">☕</span><span id="hud-served">0 เสิร์ฟ</span></div>
        </div>
        <div class="hud-actions">
          <button id="btn-tablet" class="hud-btn" title="เปิดแท็บเล็ต [B หรือ Tab]">
            <span>📱</span><span class="hide-sm"> แท็บเล็ต [B]</span>
            <span id="tablet-badge" class="badge-dot hidden">0</span>
          </button>
          <button id="btn-recipe" class="hud-btn" title="สูตรเมนู [R]">
            <span>📖</span><span class="hide-sm"> สูตร</span>
          </button>
          <button id="btn-fullscreen" class="hud-btn" title="เต็มจอแนวนอน">⛶</button>
          <button id="btn-mute" class="hud-btn" title="เปิด/ปิดเสียง [M]">🔊</button>
        </div>
      </header>

      <!-- Toast -->
      <div id="toast-box" class="toast hidden"></div>

      <!-- Center Crosshair & Prompt -->
      <div id="crosshair-wrap" class="crosshair-wrap hidden">
        <div id="crosshair" class="crosshair"></div>
        <div id="prompt-pill" class="prompt-pill hidden">
          <div id="prompt-title" class="prompt-title"></div>
          <div id="prompt-action" class="prompt-action"></div>
          <div id="prompt-meta" class="prompt-meta hidden"></div>
        </div>
      </div>

      <!-- Bottom Info (Held Item + Recipe Card) -->
      <div id="bottom-hud" class="bottom-hud hidden">
        <div id="held-card" class="held-card">
          <div id="held-icon" class="held-icon">✋</div>
          <div class="held-text">
            <div id="held-name" class="held-name">มือว่าง</div>
            <div id="held-hint" class="held-hint">เดินไปหยิบแก้วเปล่าหรือขนมในตู้</div>
          </div>
        </div>
        <aside id="recipe-card" class="recipe-card ${this.recipeOpen ? '' : 'hidden'}">
          <div class="recipe-hdr">
            <span>📖 สูตรชง & ราคา</span>
            <button id="btn-recipe-close" class="mini-close">✕</button>
          </div>
          <ul class="recipe-list">
            <li><span>☕ Espresso (฿55)</span><small>แก้ว → เครื่อง Espresso</small></li>
            <li><span>🥛 Hot Latte (฿75)</span><small>Espresso → เครื่องสตีมนม</small></li>
            <li><span>🧊 Iced Espresso (฿65)</span><small>Espresso → ถังน้ำแข็ง</small></li>
            <li><span>🥤 Iced Latte (฿85)</span><small>Latte → ถังน้ำแข็ง</small></li>
            <li><span>🥐 Warm Croissant (฿65)</span><small>ตู้ขนม → เตาอบฝั่งซ้าย</small></li>
            <li><span>🍩 Matcha Donut (฿55)</span><small>ตู้ขนม → เสิร์ฟได้เลย</small></li>
          </ul>
        </aside>
      </div>

      <!-- Mobile Touch Controls (Landscape-first Ergonomics) -->
      <div id="touch-controls" class="touch-controls hidden">
        <div id="touch-stick-base" class="touch-stick-base">
          <div id="touch-stick-knob" class="touch-stick-knob"></div>
        </div>
        <div class="touch-right-cluster">
          <button id="touch-turn-btn" class="touch-turn-btn" title="หันกลับ 180°">
            <span>↻</span>
            <small>180°</small>
          </button>
          <button id="touch-interact-btn" class="touch-interact-btn">
            <span id="touch-act-icon">🖐️</span>
            <small id="touch-act-label">โต้ตอบ</small>
          </button>
        </div>
      </div>

      <!-- Start Screen Overlay -->
      <div id="start-overlay" class="modal-backdrop start-backdrop">
        <div class="start-card">
          <div class="start-layout">
            <div class="start-left">
              <div class="brand-kicker">3D MOBILE LANDSCAPE • BABYLON.JS</div>
              <h1 class="start-title">Sunrise Cafe Simulator</h1>
              <p class="start-desc">
                เปิดร้านกาแฟ 3D มุมมองบุคคลที่ 1 ชงกาแฟ อุ่นครัวซองต์ เสิร์ฟลูกค้า และสั่งวัตถุดิบมาเติมสต็อก
              </p>
              <button id="btn-play" class="btn-primary">เปิดร้านเลย (Play)</button>
            </div>
            <div class="start-right">
              <div class="controls-grid">
                <div class="ctrl-item"><b>จอยซ้าย / WASD</b><span>เดินในร้าน</span></div>
                <div class="ctrl-item"><b>ปัดขวา / ลากเมาส์</b><span>หันกล้อง 360°</span></div>
                <div class="ctrl-item"><b>ปุ่มขวา + ↻ 180°</b><span>หยิบ/เสิร์ฟ/หันกลับ</span></div>
                <div class="ctrl-item"><b>แท็บเล็ต 📱 [B]</b><span>สั่งของ & อัปเกรด</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Portrait Orientation Prompt -->
      <div id="rotate-overlay" class="modal-backdrop rotate-backdrop hidden">
        <div class="rotate-card">
          <div class="rotate-phone-anim">📱</div>
          <h2 class="rotate-title">หมุนหน้าจอเป็นแนวนอน</h2>
          <p class="rotate-desc">กรุณาหมุนมือถือเป็นแนวนอนเพื่อเล่นได้ถนัดที่สุด (จอยซ้ายเดิน • ปัดขวาหันกล้อง)</p>
          <button id="btn-rotate-fullscreen" class="btn-primary">เปิดเต็มจอแนวนอน</button>
          <button id="btn-rotate-dismiss" class="btn-ghost">เล่นแนวตั้งต่อ</button>
        </div>
      </div>

      <!-- Cafe Tablet Modal -->
      <div id="tablet-modal" class="modal-backdrop hidden">
        <div class="tablet-shell">
          <div class="tablet-header">
            <div class="tablet-title-group">
              <span class="tablet-logo">☕ CAFE OS • BABYLON</span>
              <span id="tablet-money" class="tablet-money">฿160</span>
            </div>
            <div class="tablet-tabs">
              <button id="tab-restock" class="tab-btn active">📦 สั่งวัตถุดิบ</button>
              <button id="tab-upgrade" class="tab-btn">⚡ อัปเกรดร้าน</button>
            </div>
            <button id="btn-tablet-close" class="btn-close-modal">✕ ปิด</button>
          </div>
          <div id="tablet-banner" class="tablet-banner hidden"></div>
          <div id="tablet-body" class="tablet-body"></div>
        </div>
      </div>

      <!-- End of Day Summary Modal -->
      <div id="day-end-modal" class="modal-backdrop hidden">
        <div class="summary-card">
          <div class="brand-kicker">END OF DAY REPORT</div>
          <h2 id="summary-title" class="summary-title">สรุปยอดขายวันที่ 1</h2>
          <div id="summary-stats" class="summary-grid"></div>
          <button id="btn-next-day" class="btn-primary">เริ่มวันถัดไป (Next Day)</button>
        </div>
      </div>
    `;

    this.el = {
      worldOverlays: this.root.querySelector('#world-overlays'),
      hudMoney: this.root.querySelector('#hud-money'),
      hudDay: this.root.querySelector('#hud-day'),
      hudRating: this.root.querySelector('#hud-rating'),
      hudServed: this.root.querySelector('#hud-served'),
      btnTablet: this.root.querySelector('#btn-tablet'),
      tabletBadge: this.root.querySelector('#tablet-badge'),
      btnRecipe: this.root.querySelector('#btn-recipe'),
      btnFullscreen: this.root.querySelector('#btn-fullscreen'),
      btnMute: this.root.querySelector('#btn-mute'),
      toast: this.root.querySelector('#toast-box'),
      crosshairWrap: this.root.querySelector('#crosshair-wrap'),
      crosshair: this.root.querySelector('#crosshair'),
      promptPill: this.root.querySelector('#prompt-pill'),
      promptTitle: this.root.querySelector('#prompt-title'),
      promptAction: this.root.querySelector('#prompt-action'),
      promptMeta: this.root.querySelector('#prompt-meta'),
      bottomHud: this.root.querySelector('#bottom-hud'),
      heldIcon: this.root.querySelector('#held-icon'),
      heldName: this.root.querySelector('#held-name'),
      heldHint: this.root.querySelector('#held-hint'),
      recipeCard: this.root.querySelector('#recipe-card'),
      btnRecipeClose: this.root.querySelector('#btn-recipe-close'),
      touchControls: this.root.querySelector('#touch-controls'),
      stickBase: this.root.querySelector('#touch-stick-base'),
      stickKnob: this.root.querySelector('#touch-stick-knob'),
      touchTurnBtn: this.root.querySelector('#touch-turn-btn'),
      touchInteractBtn: this.root.querySelector('#touch-interact-btn'),
      touchActIcon: this.root.querySelector('#touch-act-icon'),
      touchActLabel: this.root.querySelector('#touch-act-label'),
      startOverlay: this.root.querySelector('#start-overlay'),
      btnPlay: this.root.querySelector('#btn-play'),
      rotateOverlay: this.root.querySelector('#rotate-overlay'),
      btnRotateFullscreen: this.root.querySelector('#btn-rotate-fullscreen'),
      btnRotateDismiss: this.root.querySelector('#btn-rotate-dismiss'),
      tabletModal: this.root.querySelector('#tablet-modal'),
      tabletMoney: this.root.querySelector('#tablet-money'),
      tabRestock: this.root.querySelector('#tab-restock'),
      tabUpgrade: this.root.querySelector('#tab-upgrade'),
      btnTabletClose: this.root.querySelector('#btn-tablet-close'),
      tabletBanner: this.root.querySelector('#tablet-banner'),
      tabletBody: this.root.querySelector('#tablet-body'),
      dayEndModal: this.root.querySelector('#day-end-modal'),
      summaryTitle: this.root.querySelector('#summary-title'),
      summaryStats: this.root.querySelector('#summary-stats'),
      btnNextDay: this.root.querySelector('#btn-next-day'),
    };
  }

  _bindInteractions() {
    this.el.btnPlay.addEventListener('click', () => {
      this.cb.onPlay();
    });

    this.el.btnTablet.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onToggleTablet();
    });

    this.el.btnTabletClose.addEventListener('click', () => {
      this.cb.onCloseTablet();
    });

    this.el.tabRestock.addEventListener('click', () => {
      this.tabletTab = 'restock';
      this._refreshTabButtons();
      if (this._lastTabletData) this.updateTablet(this._lastTabletData);
    });

    this.el.tabUpgrade.addEventListener('click', () => {
      this.tabletTab = 'upgrade';
      this._refreshTabButtons();
      if (this._lastTabletData) this.updateTablet(this._lastTabletData);
    });

    this.el.btnRecipe.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleRecipeCard();
    });

    this.el.btnRecipeClose.addEventListener('click', (e) => {
      e.stopPropagation();
      this.recipeOpen = false;
      this.el.recipeCard.classList.add('hidden');
    });

    this.el.btnFullscreen.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.cb.onToggleFullscreen) this.cb.onToggleFullscreen();
    });

    this.el.btnRotateFullscreen.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.cb.onToggleFullscreen) this.cb.onToggleFullscreen(true);
      this.portraitDismissed = true;
      this.updateOrientationOverlay();
    });

    this.el.btnRotateDismiss.addEventListener('click', (e) => {
      e.stopPropagation();
      this.portraitDismissed = true;
      this.updateOrientationOverlay();
    });

    this.el.btnMute.addEventListener('click', (e) => {
      e.stopPropagation();
      const muted = this.cb.onToggleMute();
      this.el.btnMute.textContent = muted ? '🔇' : '🔊';
    });

    this.el.btnNextDay.addEventListener('click', () => {
      this.cb.onNextDay();
    });

    this.el.touchInteractBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.cb.onInteract();
    });

    this.el.touchTurnBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (this.cb.onQuickTurn) this.cb.onQuickTurn();
    });

    // Virtual Joystick for mobile/touch
    let stickActive = false;
    let stickId = null;
    const maxR = 34;

    const updateStick = (clientX, clientY) => {
      const rect = this.el.stickBase.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      this.el.stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.cb.onTouchMove(dx / maxR, -dy / maxR);
    };

    this.el.stickBase.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      stickActive = true;
      stickId = e.pointerId;
      this.el.stickBase.setPointerCapture(e.pointerId);
      updateStick(e.clientX, e.clientY);
    });
    this.el.stickBase.addEventListener('pointermove', (e) => {
      if (!stickActive || e.pointerId !== stickId) return;
      e.stopPropagation();
      updateStick(e.clientX, e.clientY);
    });
    const resetStick = (e) => {
      if (!stickActive || e.pointerId !== stickId) return;
      stickActive = false;
      stickId = null;
      this.el.stickKnob.style.transform = 'translate(0px, 0px)';
      this.cb.onTouchMove(0, 0);
    };
    this.el.stickBase.addEventListener('pointerup', resetStick);
    this.el.stickBase.addEventListener('pointercancel', resetStick);
  }

  _refreshTabButtons() {
    this.el.tabRestock.classList.toggle('active', this.tabletTab === 'restock');
    this.el.tabUpgrade.classList.toggle('active', this.tabletTab === 'upgrade');
  }

  _shouldShowTouchControls() {
    const hasTouch = window.matchMedia('(pointer: coarse)').matches
      || 'ontouchstart' in window
      || (navigator.maxTouchPoints || 0) > 0;
    return hasTouch || window.innerHeight <= 540 || window.innerWidth < 960;
  }

  updateOrientationOverlay() {
    const isPortraitMobile = window.innerHeight > window.innerWidth && window.innerWidth < 768;
    if (!isPortraitMobile) {
      this.portraitDismissed = false;
    }
    const showRotate = isPortraitMobile && !this.portraitDismissed;
    this.el.rotateOverlay.classList.toggle('hidden', !showRotate);
  }

  hideStartOverlay() {
    this.el.startOverlay.classList.add('hidden');
    this.el.crosshairWrap.classList.remove('hidden');
    this.el.bottomHud.classList.remove('hidden');
    this.updateTouchVisibility();
  }

  updateTouchVisibility() {
    const isCompact = window.innerWidth < 960 || window.innerHeight <= 540;
    if (isCompact && !this.wasCompact && this.recipeOpen) {
      this.recipeOpen = false;
      this.el.recipeCard.classList.add('hidden');
    }
    this.wasCompact = isCompact;

    const playing = this.el.startOverlay.classList.contains('hidden')
      && this.el.tabletModal.classList.contains('hidden')
      && this.el.dayEndModal.classList.contains('hidden');
    this.el.touchControls.classList.toggle('hidden', !(playing && this._shouldShowTouchControls()));
    this.updateOrientationOverlay();
  }

  toggleRecipeCard() {
    this.recipeOpen = !this.recipeOpen;
    this.el.recipeCard.classList.toggle('hidden', !this.recipeOpen);
  }

  setMuteIcon(muted) {
    this.el.btnMute.textContent = muted ? '🔇' : '🔊';
  }

  showToast(msg, type = 'info') {
    this.el.toast.textContent = msg;
    this.el.toast.className = `toast toast-${type}`;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.el.toast.classList.add('hidden');
    }, 2800);
  }

  setPrompt(info) {
    if (!info) {
      this.el.promptPill.classList.add('hidden');
      this.el.crosshair.classList.remove('active');
      this.el.touchInteractBtn.classList.remove('has-target');
      this.el.touchActIcon.textContent = '🖐️';
      this.el.touchActLabel.textContent = 'โต้ตอบ';
      return;
    }
    this.el.crosshair.classList.add('active');
    this.el.promptTitle.textContent = info.title;
    this.el.promptAction.textContent = info.action;
    if (info.meta) {
      this.el.promptMeta.textContent = info.meta;
      this.el.promptMeta.classList.remove('hidden');
    } else {
      this.el.promptMeta.classList.add('hidden');
    }
    this.el.promptPill.classList.remove('hidden');

    this.el.touchActIcon.textContent = info.touchIcon || '🖐️';
    this.el.touchActLabel.textContent = info.touchLabel || 'โต้ตอบ';
    this.el.touchInteractBtn.classList.toggle('has-target', Boolean(info.canAct));
  }

  updateHud(snap) {
    this.el.hudMoney.textContent = `฿${snap.money}`;
    this.el.hudDay.textContent = snap.isClosingSoon
      ? `Day ${snap.day} • ปิดร้าน (${snap.clock})`
      : `Day ${snap.day} • ${snap.clock}`;
    this.el.hudRating.textContent = snap.rating;
    this.el.hudServed.textContent = `${snap.served} เสิร์ฟ`;

    if (snap.heldItem) {
      this.el.heldIcon.textContent = snap.heldItem.icon;
      this.el.heldName.textContent = snap.heldItem.name;
      this.el.heldHint.textContent = snap.heldItem.nextHint;
    } else {
      this.el.heldIcon.textContent = '✋';
      this.el.heldName.textContent = 'มือว่าง';
      this.el.heldHint.textContent = 'หยิบแก้วเปล่าจากเคาน์เตอร์ หรือขนมในตู้';
    }

    const lowCount = Object.values(snap.stock).filter((v) => v <= 2).length;
    const alertCount = snap.pendingBoxes > 0 ? snap.pendingBoxes : lowCount;
    if (alertCount > 0) {
      this.el.tabletBadge.textContent = snap.pendingBoxes > 0 ? `📦${snap.pendingBoxes}` : '!';
      this.el.tabletBadge.classList.remove('hidden');
    } else {
      this.el.tabletBadge.classList.add('hidden');
    }
  }

  updateWorldOverlays(items) {
    const activeIds = new Set(items.map((x) => x.id));
    for (const [id, node] of this.overlayNodes.entries()) {
      if (!activeIds.has(id)) {
        node.remove();
        this.overlayNodes.delete(id);
      }
    }

    items.forEach((item) => {
      let node = this.overlayNodes.get(item.id);
      if (!node) {
        node = document.createElement('div');
        node.className = item.kind === 'customer' ? 'world-bubble' : 'world-station';
        this.el.worldOverlays.appendChild(node);
        this.overlayNodes.set(item.id, node);
      }
      node.style.left = `${Math.round(item.x)}px`;
      node.style.top = `${Math.round(item.y)}px`;

      if (item.kind === 'customer') {
        const pct = Math.round(item.ratio * 100);
        const barColor = pct > 55 ? '#16a34a' : pct > 28 ? '#f59e0b' : '#ef4444';
        node.innerHTML = `
          <div class="wb-row"><span>${item.icon}</span><b>${item.label}</b></div>
          <div class="wb-track"><div class="wb-fill" style="width:${pct}%;background:${barColor}"></div></div>
        `;
      } else {
        const pct = Math.round(item.ratio * 100);
        node.innerHTML = `
          <div class="ws-lbl ${item.ready ? 'ready' : ''}">${item.label}</div>
          <div class="wb-track"><div class="wb-fill" style="width:${pct}%;background:${item.ready ? '#22c55e' : '#f59e0b'}"></div></div>
        `;
      }
    });
  }

  showTablet(data) {
    this.el.tabletModal.classList.remove('hidden');
    this.updateTouchVisibility();
    this.updateTablet(data);
  }

  hideTablet() {
    this.el.tabletModal.classList.add('hidden');
    this.updateTouchVisibility();
  }

  updateTablet(data) {
    this._lastTabletData = data;
    this.el.tabletMoney.textContent = `฿${data.money}`;

    if (data.pendingBoxes > 0) {
      this.el.tabletBanner.textContent = `📦 มีกล่องวัตถุดิบ ${data.pendingBoxes} กล่องส่งมาวางที่จุดรับของหน้าประตูแล้ว! ยกไปเติมที่เครื่องชง/ตู้ขนมได้เลย`;
      this.el.tabletBanner.classList.remove('hidden');
    } else {
      this.el.tabletBanner.classList.add('hidden');
    }

    if (this.tabletTab === 'restock') {
      const cards = Object.values(data.packs)
        .map((p) => {
          const cur = data.stock[p.id];
          const canAfford = data.money >= p.cost;
          return `
            <div class="t-card">
              <div class="t-card-top">
                <span class="t-ico">${p.icon}</span>
                <div>
                  <div class="t-name">${p.label}</div>
                  <div class="t-sub">สต็อกปัจจุบัน: <b>${cur}/${data.maxStock}</b></div>
                </div>
              </div>
              <div class="t-card-foot">
                <span class="t-pack">+${p.amount} ชิ้น • <b>฿${p.cost}</b></span>
                <button class="t-btn" data-order="${p.id}" ${canAfford ? '' : 'disabled'}>สั่งซื้อ</button>
              </div>
            </div>
          `;
        })
        .join('');
      this.el.tabletBody.innerHTML = `<div class="t-grid">${cards}</div>`;
      this.el.tabletBody.querySelectorAll('[data-order]').forEach((btn) => {
        btn.addEventListener('click', () => this.cb.onOrderSupply(btn.dataset.order));
      });
    } else {
      const cards = Object.values(data.upgrades)
        .map((u) => {
          const owned = data.ownedUpgrades[u.id];
          const canAfford = data.money >= u.cost;
          return `
            <div class="t-card ${owned ? 'owned' : ''}">
              <div class="t-card-top">
                <span class="t-ico">${u.icon}</span>
                <div>
                  <div class="t-name">${u.name}</div>
                  <div class="t-sub">${u.desc}</div>
                </div>
              </div>
              <div class="t-card-foot">
                <span class="t-pack">${owned ? 'ติดตั้งแล้ว' : `ราคา <b>฿${u.cost}</b>`}</span>
                <button class="t-btn" data-upgrade="${u.id}" ${owned || !canAfford ? 'disabled' : ''}>
                  ${owned ? 'ใช้งานอยู่ ✓' : 'อัปเกรด'}
                </button>
              </div>
            </div>
          `;
        })
        .join('');
      this.el.tabletBody.innerHTML = `<div class="t-grid">${cards}</div>`;
      this.el.tabletBody.querySelectorAll('[data-upgrade]').forEach((btn) => {
        btn.addEventListener('click', () => this.cb.onBuyUpgrade(btn.dataset.upgrade));
      });
    }
  }

  showDayEnd(summary) {
    this.el.summaryTitle.textContent = `สรุปยอดขายวันที่ ${summary.day}`;
    this.el.summaryStats.innerHTML = `
      <div class="sum-box"><span>เสิร์ฟสำเร็จ</span><b>${summary.served} ออเดอร์</b></div>
      <div class="sum-box"><span>ลูกค้าหลุด</span><b>${summary.missed} คน</b></div>
      <div class="sum-box"><span>รายได้ขายสินค้า</span><b>฿${summary.revenue}</b></div>
      <div class="sum-box"><span>ทิปพิเศษ</span><b>+฿${summary.tips}</b></div>
      <div class="sum-box"><span>คะแนนร้าน</span><b>★ ${summary.rating.toFixed(1)}</b></div>
      <div class="sum-box highlight"><span>เงินคงเหลือรวม</span><b>฿${summary.money}</b></div>
    `;
    this.el.dayEndModal.classList.remove('hidden');
    this.updateTouchVisibility();
  }

  hideDayEnd() {
    this.el.dayEndModal.classList.add('hidden');
    this.updateTouchVisibility();
  }
}
