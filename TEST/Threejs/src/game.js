import * as THREE from 'three';
import { buildCafeScene, createCustomerMesh, createItemMesh } from './models.js';
import * as audio from './audio.js';

export const ITEMS = {
  empty_cup: { name: 'แก้วเปล่า', en: 'Empty Cup', icon: '🥤', nextHint: 'นำไปชงที่เครื่อง Espresso' },
  espresso: { name: 'เอสเปรสโซร้อน', en: 'Espresso', price: 55, icon: '☕', nextHint: 'เสิร์ฟเลย หรือไปสตีมนม / ใส่น้ำแข็ง' },
  latte: { name: 'ลาเต้ร้อน', en: 'Hot Latte', price: 75, icon: '🥛', nextHint: 'เสิร์ฟเลย หรือใส่น้ำแข็งทำลาเต้เย็น' },
  iced_espresso: { name: 'อเมริกาโน่เย็น', en: 'Iced Espresso', price: 65, icon: '🧊', nextHint: 'พร้อมเสิร์ฟลูกค้า!' },
  iced_latte: { name: 'ลาเต้เย็น', en: 'Iced Latte', price: 85, icon: '🥤', nextHint: 'พร้อมเสิร์ฟลูกค้า!' },
  raw_croissant: { name: 'ครัวซองต์ (ยังไม่อุ่น)', en: 'Raw Croissant', icon: '🥐', nextHint: 'นำไปอุ่นในเตาอบฝั่งซ้าย!' },
  warm_croissant: { name: 'ครัวซองต์อุ่นร้อน', en: 'Warm Croissant', price: 65, icon: '🥐', nextHint: 'หอมกรุ่น พร้อมเสิร์ฟลูกค้า!' },
  donut: { name: 'โดนัทมัทฉะ', en: 'Matcha Donut', price: 55, icon: '🍩', nextHint: 'พร้อมเสิร์ฟลูกค้า!' },
  box_beans: { name: 'กล่องเมล็ดกาแฟ (+6)', en: 'Coffee Beans Box', icon: '📦', nextHint: 'นำไปเติมที่เครื่อง Espresso' },
  box_milk: { name: 'กล่องนมสด (+6)', en: 'Fresh Milk Box', icon: '📦', nextHint: 'นำไปเติมที่เครื่องสตีมนม' },
  box_croissant: { name: 'กล่องครัวซองต์ (+5)', en: 'Croissant Box', icon: '📦', nextHint: 'นำไปเติมที่ตู้ขนมฝั่งซ้าย' },
  box_donut: { name: 'กล่องโดนัท (+5)', en: 'Matcha Donut Box', icon: '📦', nextHint: 'นำไปเติมที่ตู้ขนมฝั่งขวา' },
};

export const SUPPLY_PACKS = {
  beans: { id: 'beans', boxType: 'box_beans', label: 'เมล็ดกาแฟ', en: 'Espresso Beans', amount: 6, cost: 60, icon: '🫘' },
  milk: { id: 'milk', boxType: 'box_milk', label: 'นมสดแช่เย็น', en: 'Fresh Milk', amount: 6, cost: 55, icon: '🥛' },
  croissant: { id: 'croissant', boxType: 'box_croissant', label: 'ครัวซองต์เนยสด', en: 'Butter Croissants', amount: 5, cost: 70, icon: '🥐' },
  donut: { id: 'donut', boxType: 'box_donut', label: 'โดนัทมัทฉะ', en: 'Matcha Donuts', amount: 5, cost: 60, icon: '🍩' },
};

export const UPGRADES = {
  turboBoiler: {
    id: 'turboBoiler',
    name: 'หม้อต้มเทอร์โบ (Turbo Boiler)',
    desc: 'ชงกาแฟและอบครัวซองต์เร็วขึ้น 2 เท่า',
    cost: 180,
    icon: '⚡',
  },
  tipJar: {
    id: 'tipJar',
    name: 'โหลทิปพรีเมียม (Tip Jar Pro)',
    desc: 'ลูกค้าให้ทิปเพิ่มขึ้น +45% เมื่อบริการไว',
    cost: 150,
    icon: '🪙',
  },
  cozyDecor: {
    id: 'cozyDecor',
    name: 'ตกแต่งร้าน Cozy Vibe',
    desc: 'เพิ่มต้นไม้ ไฟประดับ มุมแผ่นเสียง + ลูกค้ารอนานขึ้น 35%',
    cost: 210,
    icon: '🪴',
  },
  extraStorage: {
    id: 'extraStorage',
    name: 'ขยายคลังเครื่องชง (Extra Storage)',
    desc: 'เพิ่มความจุวัตถุดิบสูงสุดเป็น 2 เท่าทุกจุด',
    cost: 130,
    icon: '🗄️',
  },
};

const ORDER_POOL = ['espresso', 'latte', 'iced_espresso', 'iced_latte', 'warm_croissant', 'donut'];

const COUNTER_SPOTS = [
  { x: -1.05, z: 1.42 },
  { x: 0.15, z: 1.42 },
  { x: 1.25, z: 1.42 },
];

export class CafeGame {
  constructor(scene, camera, ui) {
    this.scene = scene;
    this.camera = camera;
    this.ui = ui;

    const built = buildCafeScene(scene);
    this.colliders = built.colliders;
    this.staticInteractables = built.interactables;
    this.dynamicRefs = built.dynamicRefs;
    this.lights = built.lights;
    this.decorGroup = built.decorGroup;
    this.spawnPoint = built.spawnPoint;

    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 3.5;

    // Subtle 3D selection bounding box for hovered target
    const boxGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    this.hoverOutline = new THREE.LineSegments(
      boxGeo,
      new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.85 })
    );
    this.hoverOutline.visible = false;
    this.scene.add(this.hoverOutline);

    this.particles = [];
    this.customers = [];
    this.deliveryBoxes = [];
    this.nextEntityId = 1;
    this.customerVariantSeq = 0;

    this.mode = 'menu'; // 'menu' | 'playing' | 'tablet' | 'dayEnd'
    this.player = null;

    this.resetGame();
  }

  attachPlayer(player) {
    this.player = player;
  }

  resetGame() {
    this.money = 160;
    this.day = 1;
    this.rating = 4.8;
    this.totalServed = 0;

    this.upgrades = {
      turboBoiler: false,
      tipJar: false,
      cozyDecor: false,
      extraStorage: false,
    };
    this.decorGroup.visible = false;

    this.stock = {
      beans: 8,
      milk: 6,
      croissant: 5,
      donut: 5,
    };

    this.heldItem = null;
    if (this.player) this.player.setHeldItem(null);

    this.stations = {
      espresso: { status: 'idle', timer: 0, duration: 2.8 },
      steamer: { status: 'idle', timer: 0, duration: 2.2 },
      oven: { status: 'idle', timer: 0, duration: 3.0 },
    };

    this._clearDynamicEntities();
    this._startDayState();
    this._syncStationVisuals();
  }

  _clearDynamicEntities() {
    this.customers.forEach((c) => this.scene.remove(c.mesh));
    this.customers = [];
    this.deliveryBoxes.forEach((b) => this.scene.remove(b.mesh));
    this.deliveryBoxes = [];
    this.particles.forEach((p) => this.scene.remove(p.mesh));
    this.particles = [];
  }

  _startDayState() {
    this.clockMinutes = 8 * 60; // 08:00
    this.closeMinutes = 18 * 60; // 18:00
    this.dayRevenue = 0;
    this.dayTips = 0;
    this.dayServed = 0;
    this.dayMissed = 0;
    this.spawnTimer = 0.5; // First customer enters quickly!
    this.doorOpenTimer = 0;
    this.hoveredTarget = null;
  }

  startPlay() {
    this.mode = 'playing';
    this.ui.hideStartOverlay();
    this.ui.updateHud(this._getHudSnapshot());
  }

  startNextDay() {
    this.day += 1;
    this._clearDynamicEntities();
    // Reset in-progress machine slots cleanly at day start
    this.stations.espresso.status = 'idle';
    this.stations.espresso.timer = 0;
    this.stations.steamer.status = 'idle';
    this.stations.steamer.timer = 0;
    this.stations.oven.status = 'idle';
    this.stations.oven.timer = 0;
    this._startDayState();
    this._syncStationVisuals();
    this.mode = 'playing';
    this.ui.hideDayEnd();
    this.ui.showToast(`เปิดร้านวันที่ ${this.day} แล้ว! พร้อมรับออเดอร์ครับ`, 'success');
    audio.playBell();
  }

  getMaxStock() {
    return this.upgrades.extraStorage ? 24 : 12;
  }

  openTablet() {
    if (this.mode !== 'playing') return;
    this.mode = 'tablet';
    if (this.player) this.player.setEnabled(false);
    this.ui.showTablet(this._getTabletData());
  }

  closeTablet() {
    if (this.mode !== 'tablet') return;
    this.mode = 'playing';
    this.ui.hideTablet();
    if (this.player) this.player.setEnabled(true);
  }

  orderSupply(packId) {
    const pack = SUPPLY_PACKS[packId];
    if (!pack) return;
    if (this.money < pack.cost) {
      audio.playError();
      this.ui.showToast('เงินไม่พอสำหรับสั่งวัตถุดิบนี้', 'error');
      return;
    }
    if (this.deliveryBoxes.length >= 6) {
      audio.playError();
      this.ui.showToast('โซนรับของเต็มแล้ว กรุณายกกล่องเดิมไปเติมก่อน', 'error');
      return;
    }
    this.money -= pack.cost;
    this._spawnDeliveryBox(pack.boxType);
    audio.playCash();
    this.ui.showToast(`สั่ง ${pack.label} แล้ว! กล่องส่งมาวางที่จุดรับของหน้าประตู`, 'success');
    this.ui.updateTablet(this._getTabletData());
    this.ui.updateHud(this._getHudSnapshot());
  }

  buyUpgrade(upgradeId) {
    const upg = UPGRADES[upgradeId];
    if (!upg || this.upgrades[upgradeId]) return;
    if (this.money < upg.cost) {
      audio.playError();
      this.ui.showToast('เงินยังไม่พอสำหรับอัปเกรดนี้', 'error');
      return;
    }
    this.money -= upg.cost;
    this.upgrades[upgradeId] = true;
    if (upgradeId === 'cozyDecor') {
      this.decorGroup.visible = true;
    }
    audio.playUpgrade();
    this.ui.showToast(`ติดตั้ง "${upg.name}" สำเร็จ!`, 'success');
    this.ui.updateTablet(this._getTabletData());
    this.ui.updateHud(this._getHudSnapshot());
  }

  _spawnDeliveryBox(boxType) {
    const id = `delivery_${this.nextEntityId++}`;
    const idx = this.deliveryBoxes.length;
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const mesh = createItemMesh(boxType);
    mesh.position.set(3.32 + col * 0.44, 0.04, 2.12 + row * 0.46);
    mesh.userData.interactId = id;
    this.scene.add(mesh);
    this.deliveryBoxes.push({ id, boxType, mesh });
  }

  _spawnCustomer() {
    const occupied = new Set(this.customers.filter((c) => c.state !== 'leaving').map((c) => c.spotIndex));
    const freeIdx = [0, 1, 2].find((i) => !occupied.has(i));
    if (freeIdx === undefined) return;

    const spot = COUNTER_SPOTS[freeIdx];
    const order = ORDER_POOL[Math.floor(Math.random() * ORDER_POOL.length)];
    const mesh = createCustomerMesh(this.customerVariantSeq++);
    mesh.position.set(3.4, 0, 7.6);
    mesh.rotation.y = Math.PI;
    const id = `customer_${this.nextEntityId++}`;
    mesh.userData.interactId = id;
    this.scene.add(mesh);

    const basePatience = this.upgrades.cozyDecor ? 74 : 55;
    this.customers.push({
      id,
      mesh,
      spotIndex: freeIdx,
      order,
      state: 'entering', // 'entering' | 'waiting' | 'leaving'
      waypoints: [
        new THREE.Vector3(3.4, 0, 4.5),
        new THREE.Vector3(3.2, 0, 2.4),
        new THREE.Vector3(spot.x, 0, 2.2),
        new THREE.Vector3(spot.x, 0, spot.z),
      ],
      wpIndex: 0,
      patience: basePatience,
      maxPatience: basePatience,
      walkPhase: Math.random() * Math.PI * 2,
      happy: true,
    });

    audio.playBell();
    this.doorOpenTimer = 1.6;
  }

  _spawnParticles(pos, color, count = 10, speed = 1.6, gravity = 2.0) {
    const geo = new THREE.SphereGeometry(0.032, 6, 6);
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * speed,
        0.9 + Math.random() * speed,
        (Math.random() - 0.5) * speed
      );
      this.scene.add(m);
      this.particles.push({ mesh: m, vel, gravity, life: 0.75 + Math.random() * 0.35, maxLife: 1.0 });
    }
  }

  _spawnSteamPuff(pos) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 7, 7),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
    );
    m.position.set(pos.x + (Math.random() - 0.5) * 0.08, pos.y, pos.z + (Math.random() - 0.5) * 0.08);
    this.scene.add(m);
    this.particles.push({
      mesh: m,
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.15, 0.55, (Math.random() - 0.5) * 0.15),
      gravity: -0.2,
      life: 0.65,
      maxLife: 0.65,
      fade: true,
    });
  }

  _setHeld(itemType) {
    this.heldItem = itemType;
    if (this.player) this.player.setHeldItem(itemType);
  }

  _syncStationVisuals() {
    const em = this.stations.espresso;
    this.dynamicRefs.espressoPour.visible = em.status === 'brewing';
    this.dynamicRefs.espressoSlot.visible = em.status === 'ready';
    this.dynamicRefs.espressoLedMat.color.setHex(
      em.status === 'brewing' ? 0xf59e0b : em.status === 'ready' ? 0x38bdf8 : 0x22c55e
    );
    this.dynamicRefs.espressoLedMat.emissive.copy(this.dynamicRefs.espressoLedMat.color);

    const st = this.stations.steamer;
    this.dynamicRefs.steamerSlot.visible = st.status === 'ready';

    const ov = this.stations.oven;
    this.dynamicRefs.ovenSlot.visible = ov.status === 'ready';
    this.dynamicRefs.ovenGlowMat.emissiveIntensity =
      ov.status === 'warming' ? 1.65 : ov.status === 'ready' ? 0.35 : 0.0;

    // Pastry case stock visualization (up to 3 visible meshes each)
    this.dynamicRefs.croissantDisplayMeshes.forEach((m, i) => {
      m.visible = this.stock.croissant > i;
    });
    this.dynamicRefs.donutDisplayMeshes.forEach((m, i) => {
      m.visible = this.stock.donut > i;
    });
  }

  interact() {
    if (this.mode !== 'playing' || !this.hoveredTarget) return;
    const target = this.hoveredTarget;
    const id = target.id;
    const held = this.heldItem;

    // 1. Tablet
    if (id === 'tablet') {
      audio.playPickup();
      this.openTablet();
      return;
    }

    // 2. Delivery Box pickup
    if (id.startsWith('delivery_')) {
      if (held) {
        audio.playError();
        this.ui.showToast('มือไม่ว่าง! วางหรือทิ้งของในมือก่อนยกกล่อง', 'warn');
        return;
      }
      const idx = this.deliveryBoxes.findIndex((b) => b.id === id);
      if (idx !== -1) {
        const box = this.deliveryBoxes[idx];
        this.scene.remove(box.mesh);
        this.deliveryBoxes.splice(idx, 1);
        this._setHeld(box.boxType);
        audio.playPickup();
        this.ui.showToast(`หยิบ${ITEMS[box.boxType].name}`, 'info');
      }
      return;
    }

    // 3. Cup Stack
    if (id === 'cup_stack') {
      if (held) {
        audio.playError();
        this.ui.showToast('ถือของอยู่แล้ว นำไปทำ/เสิร์ฟหรือทิ้งก่อนครับ', 'warn');
        return;
      }
      this._setHeld('empty_cup');
      audio.playPickup();
      return;
    }

    // 4. Espresso Machine
    if (id === 'espresso_machine') {
      const em = this.stations.espresso;
      if (held === 'box_beans') {
        const max = this.getMaxStock();
        this.stock.beans = Math.min(max, this.stock.beans + SUPPLY_PACKS.beans.amount);
        this._setHeld(null);
        audio.playPickup();
        this.ui.showToast(`เติมเมล็ดกาแฟแล้ว (${this.stock.beans}/${max})`, 'success');
        return;
      }
      if (em.status === 'ready') {
        if (held) {
          audio.playError();
          this.ui.showToast('มือไม่ว่าง! กรุณาวางหรือใช้ของในมือก่อนหยิบ Espresso', 'warn');
          return;
        }
        em.status = 'idle';
        this._setHeld('espresso');
        this._syncStationVisuals();
        audio.playPickup();
        return;
      }
      if (em.status === 'brewing') {
        this.ui.showToast('กำลังสกัด Espresso อยู่ กรุณารอสักครู่...', 'info');
        return;
      }
      if (held === 'empty_cup') {
        if (this.stock.beans <= 0) {
          audio.playError();
          this.ui.showToast('เมล็ดกาแฟหมด! กด [Tab] เปิดแท็บเล็ตเพื่อสั่งเพิ่ม', 'error');
          return;
        }
        this.stock.beans -= 1;
        this._setHeld(null);
        em.status = 'brewing';
        em.timer = 0;
        this._syncStationVisuals();
        audio.playBrew();
        return;
      }
      audio.playError();
      this.ui.showToast('หยิบ "แก้วเปล่า" จากเคาน์เตอร์หน้ามาใส่ก่อนครับ', 'warn');
      return;
    }

    // 5. Milk Steamer
    if (id === 'milk_steamer') {
      const st = this.stations.steamer;
      if (held === 'box_milk') {
        const max = this.getMaxStock();
        this.stock.milk = Math.min(max, this.stock.milk + SUPPLY_PACKS.milk.amount);
        this._setHeld(null);
        audio.playPickup();
        this.ui.showToast(`เติมนมสดเข้าเครื่องแล้ว (${this.stock.milk}/${max})`, 'success');
        return;
      }
      if (st.status === 'ready') {
        if (held) {
          audio.playError();
          this.ui.showToast('มือไม่ว่าง! กรุณาเคลียร์มือก่อนหยิบ Latte', 'warn');
          return;
        }
        st.status = 'idle';
        this._setHeld('latte');
        this._syncStationVisuals();
        audio.playPickup();
        return;
      }
      if (st.status === 'steaming') {
        this.ui.showToast('กำลังสตีมนมอยู่...', 'info');
        return;
      }
      if (held === 'espresso') {
        if (this.stock.milk <= 0) {
          audio.playError();
          this.ui.showToast('นมสดหมด! สั่งเพิ่มได้ในแท็บเล็ต [Tab]', 'error');
          return;
        }
        this.stock.milk -= 1;
        this._setHeld(null);
        st.status = 'steaming';
        st.timer = 0;
        this._syncStationVisuals();
        audio.playSteam();
        return;
      }
      audio.playError();
      this.ui.showToast('ต้องชง "เอสเปรสโซร้อน" มาก่อนจึงจะสตีมนมทำลาเต้ได้', 'warn');
      return;
    }

    // 6. Ice Bin
    if (id === 'ice_bin') {
      if (held === 'espresso') {
        this._setHeld('iced_espresso');
        audio.playIce();
        this.ui.showToast('ได้อเมริกาโน่เย็น (Iced Espresso) แล้ว!', 'success');
        return;
      }
      if (held === 'latte') {
        this._setHeld('iced_latte');
        audio.playIce();
        this.ui.showToast('ได้ลาเต้เย็น (Iced Latte) แล้ว!', 'success');
        return;
      }
      audio.playError();
      this.ui.showToast('ใส่น้ำแข็งได้เฉพาะ "เอสเปรสโซร้อน" หรือ "ลาเต้ร้อน" ครับ', 'warn');
      return;
    }

    // 7. Pastry Case (Croissant)
    if (id === 'pastry_croissant') {
      if (held === 'box_croissant') {
        const max = this.getMaxStock();
        this.stock.croissant = Math.min(max, this.stock.croissant + SUPPLY_PACKS.croissant.amount);
        this._setHeld(null);
        this._syncStationVisuals();
        audio.playPickup();
        this.ui.showToast(`เติมครัวซองต์เข้าตู้แล้ว (${this.stock.croissant}/${max})`, 'success');
        return;
      }
      if (held) {
        audio.playError();
        this.ui.showToast('มือไม่ว่างครับ', 'warn');
        return;
      }
      if (this.stock.croissant <= 0) {
        audio.playError();
        this.ui.showToast('ครัวซองต์หมด! กด [Tab] สั่งในแท็บเล็ต', 'error');
        return;
      }
      this.stock.croissant -= 1;
      this._setHeld('raw_croissant');
      this._syncStationVisuals();
      audio.playPickup();
      return;
    }

    // 8. Pastry Case (Donut)
    if (id === 'pastry_donut') {
      if (held === 'box_donut') {
        const max = this.getMaxStock();
        this.stock.donut = Math.min(max, this.stock.donut + SUPPLY_PACKS.donut.amount);
        this._setHeld(null);
        this._syncStationVisuals();
        audio.playPickup();
        this.ui.showToast(`เติมโดนัทมัทฉะเข้าตู้แล้ว (${this.stock.donut}/${max})`, 'success');
        return;
      }
      if (held) {
        audio.playError();
        this.ui.showToast('มือไม่ว่างครับ', 'warn');
        return;
      }
      if (this.stock.donut <= 0) {
        audio.playError();
        this.ui.showToast('โดนัทมัทฉะหมด! กด [Tab] สั่งในแท็บเล็ต', 'error');
        return;
      }
      this.stock.donut -= 1;
      this._setHeld('donut');
      this._syncStationVisuals();
      audio.playPickup();
      return;
    }

    // 9. Warmer Oven
    if (id === 'warmer_oven') {
      const ov = this.stations.oven;
      if (ov.status === 'ready') {
        if (held) {
          audio.playError();
          this.ui.showToast('มือไม่ว่างครับ เคลียร์มือก่อนหยิบครัวซองต์', 'warn');
          return;
        }
        ov.status = 'idle';
        this._setHeld('warm_croissant');
        this._syncStationVisuals();
        audio.playPickup();
        return;
      }
      if (ov.status === 'warming') {
        this.ui.showToast('กำลังอบอุ่นครัวซองต์อยู่...', 'info');
        return;
      }
      if (held === 'raw_croissant') {
        this._setHeld(null);
        ov.status = 'warming';
        ov.timer = 0;
        this._syncStationVisuals();
        audio.playOvenStart();
        return;
      }
      audio.playError();
      this.ui.showToast('หยิบครัวซองต์จากตู้โชว์ขนมฝั่งซ้ายมาอบก่อนครับ', 'warn');
      return;
    }

    // 10. Trash Bin
    if (id === 'trash_bin') {
      if (!held) {
        this.ui.showToast('ถังขยะสำหรับทิ้งเครื่องดื่มหรือขนมที่ทำผิด', 'info');
        return;
      }
      if (held.startsWith('box_')) {
        audio.playError();
        this.ui.showToast('กล่องวัตถุดิบใช้เติมสต็อกได้ ไม่ควรทิ้งนะครับ!', 'warn');
        return;
      }
      this._setHeld(null);
      audio.playTrash();
      this.ui.showToast('ทิ้งของลงถังขยะแล้ว', 'info');
      return;
    }

    // 11. Serving a Customer
    if (id.startsWith('customer_')) {
      const cust = this.customers.find((c) => c.id === id);
      if (!cust || cust.state !== 'waiting') return;
      if (!held) {
        audio.playError();
        this.ui.showToast(`ลูกค้าต้องการ "${ITEMS[cust.order].name}"`, 'info');
        return;
      }
      if (held !== cust.order) {
        audio.playError();
        this.ui.showToast(
          `ออเดอร์ไม่ตรง! ลูกค้าสั่ง ${ITEMS[cust.order].name} (คุณถือ ${ITEMS[held].name})`,
          'error'
        );
        return;
      }

      // Successful Serve!
      const basePrice = ITEMS[cust.order].price;
      const ratio = cust.patience / cust.maxPatience;
      let tip = ratio > 0.65 ? 18 : ratio > 0.35 ? 10 : 4;
      if (this.upgrades.tipJar) tip = Math.round(tip * 1.45);
      const earned = basePrice + tip;

      this.money += earned;
      this.dayRevenue += basePrice;
      this.dayTips += tip;
      this.dayServed += 1;
      this.totalServed += 1;
      this.rating = Math.min(5.0, +(this.rating + 0.04).toFixed(2));

      this._setHeld(null);
      audio.playCash();
      this._spawnParticles(
        new THREE.Vector3(cust.mesh.position.x, 1.55, cust.mesh.position.z),
        0xfbbf24,
        14,
        2.0,
        2.5
      );
      this.ui.showToast(`เสิร์ฟสำเร็จ! +฿${basePrice} (ทิป +฿${tip})`, 'success');

      cust.state = 'leaving';
      cust.happy = true;
      cust.waypoints = [
        new THREE.Vector3(cust.mesh.position.x, 0, 2.3),
        new THREE.Vector3(3.3, 0, 2.3),
        new THREE.Vector3(3.4, 0, 5.2),
        new THREE.Vector3(3.4, 0, 8.2),
      ];
      cust.wpIndex = 0;
    }
  }

  _updateRaycast() {
    this.raycaster.setFromCamera({ x: 0, y: 0 }, this.camera);
    const targets = [
      ...this.staticInteractables,
      ...this.deliveryBoxes.map((b) => b.mesh),
      ...this.customers.filter((c) => c.state === 'waiting').map((c) => c.mesh),
    ];

    const hits = this.raycaster.intersectObjects(targets, true);
    let found = null;
    for (let i = 0; i < hits.length; i++) {
      let cur = hits[i].object;
      while (cur && !cur.userData.interactId) {
        cur = cur.parent;
      }
      if (cur && cur.userData.interactId) {
        found = { id: cur.userData.interactId, object: cur };
        break;
      }
    }

    this.hoveredTarget = found;
    if (found) {
      const box = new THREE.Box3().setFromObject(found.object);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      this.hoverOutline.position.copy(center);
      this.hoverOutline.scale.set(size.x + 0.05, size.y + 0.05, size.z + 0.05);
      this.hoverOutline.visible = true;
    } else {
      this.hoverOutline.visible = false;
    }
  }

  _getPromptInfo() {
    if (!this.hoveredTarget) return null;
    const id = this.hoveredTarget.id;
    const held = this.heldItem;
    const max = this.getMaxStock();

    if (id === 'tablet') {
      return {
        title: 'แท็บเล็ตจัดการร้าน (Tablet)',
        action: '[E / แตะ] สั่งของ & อัปเกรด',
        touchIcon: '📱',
        touchLabel: 'เปิดแท็บเล็ต',
        canAct: true,
      };
    }
    if (id === 'cup_stack') {
      return {
        title: 'ชั้นวางแก้วกาแฟ',
        action: held ? 'มือไม่ว่าง' : '[E / แตะ] หยิบแก้วเปล่า',
        touchIcon: '🥤',
        touchLabel: held ? 'มือไม่ว่าง' : 'หยิบแก้ว',
        canAct: !held,
      };
    }
    if (id === 'espresso_machine') {
      const em = this.stations.espresso;
      const meta = `เมล็ดกาแฟ ${this.stock.beans}/${max}`;
      if (held === 'box_beans') {
        return { title: 'เครื่องชง Espresso', action: '[E / แตะ] เติมเมล็ดกาแฟ (+6)', meta, touchIcon: '📦', touchLabel: 'เติมเมล็ด', canAct: true };
      }
      if (em.status === 'ready') {
        return { title: 'เครื่องชง Espresso', action: '[E / แตะ] หยิบ Espresso ร้อน', meta, touchIcon: '☕', touchLabel: 'หยิบกาแฟ', canAct: !held };
      }
      if (em.status === 'brewing') {
        return { title: 'เครื่องชง Espresso', action: 'กำลังสกัดกาแฟ...', meta, touchIcon: '⏳', touchLabel: 'กำลังชง', canAct: false };
      }
      const canBrew = held === 'empty_cup' && this.stock.beans > 0;
      return {
        title: 'เครื่องชง Espresso',
        action: held === 'empty_cup' ? '[E / แตะ] เริ่มชง Espresso' : 'ถือแก้วเปล่ามาใส่เพื่อชง',
        meta,
        touchIcon: '☕',
        touchLabel: held === 'empty_cup' ? 'ชงกาแฟ' : 'ต้องใช้แก้ว',
        canAct: canBrew,
      };
    }
    if (id === 'milk_steamer') {
      const st = this.stations.steamer;
      const meta = `นมสด ${this.stock.milk}/${max}`;
      if (held === 'box_milk') {
        return { title: 'เครื่องสตีมนม', action: '[E / แตะ] เติมนมสด (+6)', meta, touchIcon: '📦', touchLabel: 'เติมนม', canAct: true };
      }
      if (st.status === 'ready') {
        return { title: 'เครื่องสตีมนม', action: '[E / แตะ] หยิบ Hot Latte', meta, touchIcon: '🥛', touchLabel: 'หยิบลาเต้', canAct: !held };
      }
      if (st.status === 'steaming') {
        return { title: 'เครื่องสตีมนม', action: 'กำลังตีฟองนม...', meta, touchIcon: '⏳', touchLabel: 'สตีมนม', canAct: false };
      }
      const canSteam = held === 'espresso' && this.stock.milk > 0;
      return {
        title: 'เครื่องสตีมนม',
        action: held === 'espresso' ? '[E / แตะ] เติมนมทำ Latte' : 'ถือ Espresso มาเพื่อทำ Latte',
        meta,
        touchIcon: '🥛',
        touchLabel: held === 'espresso' ? 'สตีมนม' : 'ใช้เอสเปรสโซ',
        canAct: canSteam,
      };
    }
    if (id === 'ice_bin') {
      const canIce = held === 'espresso' || held === 'latte';
      return {
        title: 'ถังน้ำแข็งเย็น',
        action: canIce ? '[E / แตะ] ใส่น้ำแข็งทำเมนูเย็น' : 'ถือ Espresso / Latte มาทำเมนูเย็น',
        touchIcon: '🧊',
        touchLabel: canIce ? 'ใส่น้ำแข็ง' : 'ทำเมนูเย็น',
        canAct: canIce,
      };
    }
    if (id === 'pastry_croissant') {
      const meta = `คงเหลือ ${this.stock.croissant}/${max}`;
      if (held === 'box_croissant') {
        return { title: 'ตู้ครัวซองต์', action: '[E / แตะ] เติมครัวซองต์ (+5)', meta, touchIcon: '📦', touchLabel: 'เติมขนม', canAct: true };
      }
      const canPick = !held && this.stock.croissant > 0;
      return {
        title: 'ตู้ครัวซองต์',
        action: '[E / แตะ] หยิบครัวซองต์ (นำไปอุ่นต่อ)',
        meta,
        touchIcon: '🥐',
        touchLabel: canPick ? 'หยิบขนม' : 'หยิบไม่ได้',
        canAct: canPick,
      };
    }
    if (id === 'pastry_donut') {
      const meta = `คงเหลือ ${this.stock.donut}/${max}`;
      if (held === 'box_donut') {
        return { title: 'ตู้โดนัทมัทฉะ', action: '[E / แตะ] เติมโดนัท (+5)', meta, touchIcon: '📦', touchLabel: 'เติมโดนัท', canAct: true };
      }
      const canPick = !held && this.stock.donut > 0;
      return {
        title: 'ตู้โดนัทมัทฉะ',
        action: '[E / แตะ] หยิบโดนัทมัทฉะ (พร้อมเสิร์ฟ)',
        meta,
        touchIcon: '🍩',
        touchLabel: canPick ? 'หยิบโดนัท' : 'หยิบไม่ได้',
        canAct: canPick,
      };
    }
    if (id === 'warmer_oven') {
      const ov = this.stations.oven;
      if (ov.status === 'ready') {
        return { title: 'เตาอบอุ่นขนม', action: '[E / แตะ] หยิบครัวซองต์อุ่นร้อน', touchIcon: '🥐', touchLabel: 'หยิบขนม', canAct: !held };
      }
      if (ov.status === 'warming') {
        return { title: 'เตาอบอุ่นขนม', action: 'กำลังอุ่นร้อน...', touchIcon: '⏳', touchLabel: 'กำลังอบ', canAct: false };
      }
      const canBake = held === 'raw_croissant';
      return {
        title: 'เตาอบอุ่นขนม',
        action: canBake ? '[E / แตะ] นำครัวซองต์เข้าอบ' : 'ถือครัวซองต์มาอุ่นที่นี่',
        touchIcon: '🔥',
        touchLabel: canBake ? 'อุ่นขนม' : 'ต้องใช้ขนม',
        canAct: canBake,
      };
    }
    if (id === 'trash_bin') {
      const canTrash = Boolean(held && !held.startsWith('box_'));
      return {
        title: 'ถังขยะ',
        action: canTrash ? '[E / แตะ] ทิ้งของในมือ' : 'ทิ้งวัตถุดิบ/เครื่องดื่มที่ไม่ใช้',
        touchIcon: '🗑️',
        touchLabel: canTrash ? 'ทิ้งของ' : 'ถังขยะ',
        canAct: canTrash,
      };
    }
    if (id.startsWith('delivery_')) {
      const box = this.deliveryBoxes.find((b) => b.id === id);
      if (box) {
        return {
          title: ITEMS[box.boxType].name,
          action: '[E / แตะ] ยกกล่องไปเติมที่เครื่อง',
          touchIcon: '📦',
          touchLabel: 'ยกกล่อง',
          canAct: !held,
        };
      }
    }
    if (id.startsWith('customer_')) {
      const cust = this.customers.find((c) => c.id === id);
      if (cust) {
        const want = ITEMS[cust.order];
        const match = held === cust.order;
        return {
          title: `ลูกค้าสั่ง: ${want.icon} ${want.name}`,
          action: match ? '[E / แตะ] เสิร์ฟออเดอร์เลย!' : held ? 'ของในมือไม่ตรงออเดอร์' : `ต้องการ ${want.name}`,
          touchIcon: match ? '✅' : want.icon,
          touchLabel: match ? 'เสิร์ฟ!' : 'ออเดอร์',
          canAct: match,
        };
      }
    }
    return null;
  }

  _updateStations(dt) {
    const speedMult = this.upgrades.turboBoiler ? 2.0 : 1.0;

    // Espresso
    const em = this.stations.espresso;
    if (em.status === 'brewing') {
      em.timer += dt * speedMult;
      if (Math.random() < dt * 7) {
        this._spawnSteamPuff(new THREE.Vector3(-1.6, 1.32, -3.38));
      }
      if (em.timer >= em.duration) {
        em.status = 'ready';
        em.timer = em.duration;
        this._syncStationVisuals();
        audio.playPickup();
      }
    }

    // Steamer
    const st = this.stations.steamer;
    if (st.status === 'steaming') {
      st.timer += dt * speedMult;
      if (Math.random() < dt * 9) {
        this._spawnSteamPuff(new THREE.Vector3(0.05, 1.24, -3.4));
      }
      if (st.timer >= st.duration) {
        st.status = 'ready';
        st.timer = st.duration;
        this._syncStationVisuals();
        audio.playPickup();
      }
    }

    // Oven
    const ov = this.stations.oven;
    if (ov.status === 'warming') {
      ov.timer += dt * speedMult;
      if (Math.random() < dt * 4) {
        this._spawnSteamPuff(new THREE.Vector3(-4.05, 1.48, -1.85));
      }
      if (ov.timer >= ov.duration) {
        ov.status = 'ready';
        ov.timer = ov.duration;
        this._syncStationVisuals();
        audio.playOvenDing();
      }
    }
  }

  _updateCustomers(dt) {
    // Customer spawning during open hours
    const isOpen = this.clockMinutes < this.closeMinutes;
    if (isOpen) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        if (this.customers.filter((c) => c.state !== 'leaving').length < 3) {
          this._spawnCustomer();
        }
        const dayFactor = Math.max(4.5, 9.5 - this.day * 0.6);
        this.spawnTimer = dayFactor + Math.random() * 3.5;
      }
    }

    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      const limbs = c.mesh.userData.limbs;

      if (c.state === 'entering' || c.state === 'leaving') {
        const wp = c.waypoints[c.wpIndex];
        const dx = wp.x - c.mesh.position.x;
        const dz = wp.z - c.mesh.position.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.08) {
          c.wpIndex += 1;
          if (c.wpIndex >= c.waypoints.length) {
            if (c.state === 'entering') {
              c.state = 'waiting';
              // Face barista (-Z)
              c.mesh.rotation.y = Math.PI;
              limbs.leftLegPivot.rotation.x = 0;
              limbs.rightLegPivot.rotation.x = 0;
              limbs.leftArmPivot.rotation.x = 0;
              limbs.rightArmPivot.rotation.x = 0;
            } else {
              this.scene.remove(c.mesh);
              this.customers.splice(i, 1);
              continue;
            }
          }
        } else {
          const speed = c.state === 'leaving' ? 2.15 : 1.75;
          const step = Math.min(dist, speed * dt);
          c.mesh.position.x += (dx / dist) * step;
          c.mesh.position.z += (dz / dist) * step;

          const targetYaw = Math.atan2(dx, dz);
          c.mesh.rotation.y = targetYaw;

          c.walkPhase += dt * 9.5;
          const swing = Math.sin(c.walkPhase) * 0.55;
          limbs.leftLegPivot.rotation.x = swing;
          limbs.rightLegPivot.rotation.x = -swing;
          limbs.leftArmPivot.rotation.x = -swing * 0.7;
          limbs.rightArmPivot.rotation.x = swing * 0.7;

          // Swing door open when passing near z = 5.0
          if (Math.abs(c.mesh.position.z - 5.0) < 0.9 && c.mesh.position.x > 2.2) {
            this.doorOpenTimer = Math.max(this.doorOpenTimer, 0.9);
          }
        }
      } else if (c.state === 'waiting') {
        // Gentle idle breathing
        c.walkPhase += dt * 2.2;
        limbs.leftArmPivot.rotation.x = Math.sin(c.walkPhase) * 0.05;
        limbs.rightArmPivot.rotation.x = -Math.sin(c.walkPhase) * 0.05;

        c.patience -= dt;
        if (c.patience <= 0) {
          c.state = 'leaving';
          c.happy = false;
          this.dayMissed += 1;
          this.rating = Math.max(1.0, +(this.rating - 0.15).toFixed(2));
          audio.playError();
          this.ui.showToast('ลูกค้ารอนานเกินไปและเดินออกจากร้านไปแล้ว!', 'error');
          c.waypoints = [
            new THREE.Vector3(c.mesh.position.x, 0, 2.3),
            new THREE.Vector3(3.3, 0, 2.3),
            new THREE.Vector3(3.4, 0, 5.2),
            new THREE.Vector3(3.4, 0, 8.2),
          ];
          c.wpIndex = 0;
        }
      }
    }

    // Check End of Day when clock passes closing & all customers finished
    if (!isOpen && this.customers.length === 0 && this.mode === 'playing') {
      this.mode = 'dayEnd';
      if (this.player) this.player.setEnabled(false);
      this.ui.showDayEnd({
        day: this.day,
        served: this.dayServed,
        missed: this.dayMissed,
        revenue: this.dayRevenue,
        tips: this.dayTips,
        rating: this.rating,
        money: this.money,
      });
    }
  }

  _updateLightingAndDoor(dt) {
    // Door swing animation
    if (this.doorOpenTimer > 0) {
      this.doorOpenTimer = Math.max(0, this.doorOpenTimer - dt);
    }
    const targetAngle = this.doorOpenTimer > 0 ? -1.15 : 0;
    this.dynamicRefs.doorPivot.rotation.y += (targetAngle - this.dynamicRefs.doorPivot.rotation.y) * Math.min(1, dt * 8);

    // Sun & sky progression (08:00 = 0, 18:00 = 1)
    const t = THREE.MathUtils.clamp((this.clockMinutes - 480) / 600, 0, 1);
    const sunX = THREE.MathUtils.lerp(5.5, -5.5, t);
    const sunY = Math.sin(t * Math.PI) * 5.5 + 6.5;
    this.lights.sunLight.position.set(sunX, sunY, 9.5);

    const morningSky = new THREE.Color(0xc8e7ff);
    const noonSky = new THREE.Color(0xb6e0fe);
    const sunsetSky = new THREE.Color(0xfcd5b5);
    const skyColor = t < 0.55
      ? morningSky.lerp(noonSky, t / 0.55)
      : noonSky.lerp(sunsetSky, (t - 0.55) / 0.45);
    this.scene.background = skyColor;
    if (this.scene.fog) this.scene.fog.color.copy(skyColor);
  }

  _updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.fade) {
        p.mesh.material.opacity = 0.45 * (p.life / p.maxLife);
        p.mesh.scale.addScalar(dt * 0.9);
      }
    }
  }

  _projectWorldPoint(worldPos) {
    const v = worldPos.clone().project(this.camera);
    if (v.z > 1) return null; // behind camera
    const w = window.innerWidth;
    const h = window.innerHeight;
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
    };
  }

  _updateWorldOverlays() {
    const overlays = [];

    // Customer floating order bubbles
    this.customers.forEach((c) => {
      if (c.state !== 'waiting') return;
      const headWorld = new THREE.Vector3(c.mesh.position.x, 1.98, c.mesh.position.z);
      const scr = this._projectWorldPoint(headWorld);
      if (!scr) return;
      const item = ITEMS[c.order];
      overlays.push({
        id: c.id,
        kind: 'customer',
        x: scr.x,
        y: scr.y,
        icon: item.icon,
        label: item.name,
        ratio: Math.max(0, c.patience / c.maxPatience),
      });
    });

    // Machine progress overlays
    const machinePositions = [
      { key: 'espresso', pos: new THREE.Vector3(-1.6, 1.68, -3.55), busyStatus: 'brewing', label: 'กำลังชง Espresso', doneLabel: 'Espresso พร้อม!' },
      { key: 'steamer', pos: new THREE.Vector3(0.05, 1.62, -3.55), busyStatus: 'steaming', label: 'กำลังตีฟองนม', doneLabel: 'Latte พร้อม!' },
      { key: 'oven', pos: new THREE.Vector3(-4.25, 1.64, -1.85), busyStatus: 'warming', label: 'กำลังอบขนม', doneLabel: 'ครัวซองต์อุ่นแล้ว!' },
    ];

    machinePositions.forEach((mp) => {
      const st = this.stations[mp.key];
      if (st.status === 'idle') return;
      const scr = this._projectWorldPoint(mp.pos);
      if (!scr) return;
      const isBusy = st.status === mp.busyStatus;
      overlays.push({
        id: `st_${mp.key}`,
        kind: 'station',
        x: scr.x,
        y: scr.y,
        label: isBusy ? mp.label : mp.doneLabel,
        ratio: isBusy ? Math.min(1, st.timer / st.duration) : 1,
        ready: !isBusy,
      });
    });

    this.ui.updateWorldOverlays(overlays);
  }

  _getHudSnapshot() {
    const mins = Math.floor(this.clockMinutes);
    const hh = String(Math.floor(mins / 60)).padStart(2, '0');
    const mm = String(mins % 60).padStart(2, '0');
    return {
      money: this.money,
      day: this.day,
      clock: `${hh}:${mm}`,
      isClosingSoon: this.clockMinutes >= this.closeMinutes,
      rating: this.rating.toFixed(1),
      served: this.dayServed,
      heldItem: this.heldItem ? ITEMS[this.heldItem] : null,
      stock: { ...this.stock },
      maxStock: this.getMaxStock(),
      pendingBoxes: this.deliveryBoxes.length,
    };
  }

  _getTabletData() {
    return {
      money: this.money,
      stock: { ...this.stock },
      maxStock: this.getMaxStock(),
      pendingBoxes: this.deliveryBoxes.length,
      packs: SUPPLY_PACKS,
      upgrades: UPGRADES,
      ownedUpgrades: { ...this.upgrades },
    };
  }

  update(dt) {
    // Gentle spin for vinyl record when decor unlocked
    if (this.decorGroup.visible) {
      this.decorGroup.children.forEach((ch) => {
        if (ch.geometry && ch.geometry.type === 'CylinderGeometry' && ch.position.y > 0.85) {
          ch.rotation.y += dt * 1.4;
        }
      });
    }

    if (this.mode === 'menu') {
      this._updateLightingAndDoor(dt);
      return;
    }

    if (this.mode === 'playing') {
      // Advance clock (600 mins in 180s = 3.333 min/sec)
      if (this.clockMinutes < this.closeMinutes) {
        this.clockMinutes = Math.min(this.closeMinutes, this.clockMinutes + dt * 3.333);
      }
      this._updateStations(dt);
      this._updateCustomers(dt);
      this._updateRaycast();
      this._updateWorldOverlays();
      this.ui.setPrompt(this._getPromptInfo());
      this.ui.updateHud(this._getHudSnapshot());
    } else {
      this.hoverOutline.visible = false;
      this.ui.updateWorldOverlays([]);
      this.ui.setPrompt(null);
    }

    this._updateLightingAndDoor(dt);
    this._updateParticles(dt);
  }
}
