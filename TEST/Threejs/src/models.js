import * as THREE from 'three';
import {
  createFloorTexture,
  createWoodTexture,
  createWallTexture,
  createChalkboardTexture,
  createCardboardTexture,
  createAwningTexture,
  createSignTexture,
  createTabletTexture,
} from './textures.js';

// Shared materials cache for held/placed item meshes
let cachedBoxMaterials = null;

function getBoxMaterial(type) {
  if (!cachedBoxMaterials) {
    cachedBoxMaterials = {
      box_beans: new THREE.MeshStandardMaterial({
        map: createCardboardTexture('BEANS', '#78350f'),
        roughness: 0.85,
      }),
      box_milk: new THREE.MeshStandardMaterial({
        map: createCardboardTexture('MILK', '#0369a1'),
        roughness: 0.85,
      }),
      box_croissant: new THREE.MeshStandardMaterial({
        map: createCardboardTexture('CROISSANT', '#b45309'),
        roughness: 0.85,
      }),
      box_donut: new THREE.MeshStandardMaterial({
        map: createCardboardTexture('DONUT', '#15803d'),
        roughness: 0.85,
      }),
    };
  }
  return cachedBoxMaterials[type];
}

export function createItemMesh(itemType) {
  const group = new THREE.Group();

  if (itemType.startsWith('box_')) {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.3, 0.36),
      getBoxMaterial(itemType)
    );
    box.position.y = 0.15;
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);
    return group;
  }

  if (itemType === 'empty_cup' || itemType === 'espresso' || itemType === 'latte') {
    const cupMat = new THREE.MeshStandardMaterial({
      color: 0xfdfaf3,
      roughness: 0.25,
    });
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.042, 0.115, 16),
      cupMat
    );
    cup.position.y = 0.06;
    cup.castShadow = true;
    group.add(cup);

    // Kraft paper sleeve
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.046, 0.05, 16, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xb98552, roughness: 0.8, side: THREE.DoubleSide })
    );
    sleeve.position.y = 0.055;
    group.add(sleeve);

    // Handle
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.028, 0.008, 8, 14, Math.PI),
      cupMat
    );
    handle.rotation.z = -Math.PI / 2;
    handle.position.set(0.052, 0.065, 0);
    group.add(handle);

    if (itemType === 'espresso') {
      const liq = new THREE.Mesh(
        new THREE.CylinderGeometry(0.051, 0.051, 0.012, 16),
        new THREE.MeshStandardMaterial({ color: 0x3b1f0e, roughness: 0.2 })
      );
      liq.position.y = 0.106;
      group.add(liq);

      const crema = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.048, 0.006, 16),
        new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.5 })
      );
      crema.position.y = 0.112;
      group.add(crema);
    } else if (itemType === 'latte') {
      const foam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.052, 0.012, 16),
        new THREE.MeshStandardMaterial({ color: 0xf7ecd8, roughness: 0.65 })
      );
      foam.position.y = 0.112;
      group.add(foam);

      const swirl = new THREE.Mesh(
        new THREE.TorusGeometry(0.022, 0.005, 6, 16),
        new THREE.MeshStandardMaterial({ color: 0x8f5630, roughness: 0.5 })
      );
      swirl.rotation.x = Math.PI / 2;
      swirl.position.y = 0.118;
      group.add(swirl);
    }
    return group;
  }

  if (itemType === 'iced_espresso' || itemType === 'iced_latte') {
    const isLatte = itemType === 'iced_latte';
    // Drink body
    const liquid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.04, 0.14, 16),
      new THREE.MeshStandardMaterial({
        color: isLatte ? 0xd9b38c : 0x3f2110,
        roughness: 0.22,
      })
    );
    liquid.position.y = 0.072;
    liquid.castShadow = true;
    group.add(liquid);

    if (isLatte) {
      // Top espresso swirl layer
      const topCoffee = new THREE.Mesh(
        new THREE.CylinderGeometry(0.051, 0.05, 0.025, 16),
        new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.25 })
      );
      topCoffee.position.y = 0.128;
      group.add(topCoffee);
    }

    // Clear plastic cup shell
    const plastic = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.043, 0.155, 16),
      new THREE.MeshStandardMaterial({
        color: 0xe6f7ff,
        transparent: true,
        opacity: 0.35,
        roughness: 0.1,
      })
    );
    plastic.position.y = 0.08;
    group.add(plastic);

    // Ice cubes floating on top
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0xdff6ff,
      transparent: true,
      opacity: 0.8,
      roughness: 0.1,
    });
    const iceOffsets = [
      [-0.016, 0.145, 0.01, 0.2],
      [0.018, 0.148, -0.01, -0.4],
      [0, 0.15, 0.018, 0.5],
    ];
    iceOffsets.forEach(([x, y, z, rot]) => {
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.022, 0.026), iceMat);
      cube.position.set(x, y, z);
      cube.rotation.set(rot, rot * 0.7, 0);
      group.add(cube);
    });

    // Green cafe straw
    const straw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0045, 0.0045, 0.18, 8),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.3 })
    );
    straw.position.set(0.018, 0.13, 0);
    straw.rotation.z = -0.18;
    group.add(straw);
    return group;
  }

  if (itemType === 'raw_croissant' || itemType === 'warm_croissant') {
    const isWarm = itemType === 'warm_croissant';
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.09, 0.014, 18),
      new THREE.MeshStandardMaterial({ color: 0xfbf8f1, roughness: 0.3 })
    );
    plate.position.y = 0.008;
    group.add(plate);

    const pastryMat = new THREE.MeshStandardMaterial({
      color: isWarm ? 0xd97706 : 0xeab364,
      emissive: isWarm ? 0x3b1800 : 0x000000,
      emissiveIntensity: isWarm ? 0.25 : 0,
      roughness: isWarm ? 0.45 : 0.65,
    });

    // 5-segment curved croissant
    const segs = [
      { x: -0.055, z: 0.024, r: 0.022, ry: 0.6 },
      { x: -0.028, z: 0.006, r: 0.029, ry: 0.3 },
      { x: 0, z: 0, r: 0.036, ry: 0 },
      { x: 0.028, z: 0.006, r: 0.029, ry: -0.3 },
      { x: 0.055, z: 0.024, r: 0.022, ry: -0.6 },
    ];
    segs.forEach((s) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(s.r, 10, 8), pastryMat);
      m.scale.set(1.15, 0.85, 1.0);
      m.position.set(s.x, 0.036, s.z);
      m.rotation.y = s.ry;
      m.castShadow = true;
      group.add(m);
    });
    return group;
  }

  if (itemType === 'donut') {
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.085, 0.014, 18),
      new THREE.MeshStandardMaterial({ color: 0xfbf8f1, roughness: 0.3 })
    );
    plate.position.y = 0.008;
    group.add(plate);

    const dough = new THREE.Mesh(
      new THREE.TorusGeometry(0.048, 0.022, 12, 20),
      new THREE.MeshStandardMaterial({ color: 0xdba05c, roughness: 0.6 })
    );
    dough.rotation.x = Math.PI / 2;
    dough.position.y = 0.036;
    dough.castShadow = true;
    group.add(dough);

    // Matcha glaze
    const icing = new THREE.Mesh(
      new THREE.TorusGeometry(0.048, 0.019, 10, 20),
      new THREE.MeshStandardMaterial({ color: 0x4d9b56, roughness: 0.2 })
    );
    icing.rotation.x = Math.PI / 2;
    icing.position.y = 0.043;
    group.add(icing);

    // Sprinkles
    const spColors = [0xfef08a, 0xfda4af, 0xffffff];
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const sp = new THREE.Mesh(
        new THREE.BoxGeometry(0.014, 0.005, 0.005),
        new THREE.MeshStandardMaterial({ color: spColors[i % spColors.length] })
      );
      sp.position.set(Math.cos(ang) * 0.048, 0.061, Math.sin(ang) * 0.048);
      sp.rotation.y = ang + 0.5;
      group.add(sp);
    }
    return group;
  }

  return group;
}

const SHIRT_COLORS = [0x3b82f6, 0xef4444, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899, 0x0ea5e9];
const SKIN_COLORS = [0xf5cfa8, 0xe8b88a, 0xfadcc2, 0xc88d5c];
const HAIR_COLORS = [0x291c14, 0x5c3822, 0x1e293b, 0x9a5b25, 0x4a2511];

export function createCustomerMesh(variant = 0) {
  const group = new THREE.Group();
  const shirtColor = SHIRT_COLORS[variant % SHIRT_COLORS.length];
  const skinColor = SKIN_COLORS[variant % SKIN_COLORS.length];
  const hairColor = HAIR_COLORS[(variant * 2) % HAIR_COLORS.length];

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.7 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.7 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.75 });

  // Legs
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.11, 0.65, 0);
  const legMeshL = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.62, 10), pantsMat);
  legMeshL.position.y = -0.31;
  legMeshL.castShadow = true;
  const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.22), shoeMat);
  shoeL.position.set(0, -0.61, 0.03);
  leftLegPivot.add(legMeshL, shoeL);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.11, 0.65, 0);
  const legMeshR = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.62, 10), pantsMat);
  legMeshR.position.y = -0.31;
  legMeshR.castShadow = true;
  const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.22), shoeMat);
  shoeR.position.set(0, -0.61, 0.03);
  rightLegPivot.add(legMeshR, shoeR);

  // Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.18, 0.62, 12), shirtMat);
  torso.position.y = 0.96;
  torso.castShadow = true;

  // Arms
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.25, 1.22, 0);
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.48, 10), shirtMat);
  armL.position.y = -0.22;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), skinMat);
  handL.position.y = -0.47;
  leftArmPivot.add(armL, handL);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.25, 1.22, 0);
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.48, 10), shirtMat);
  armR.position.y = -0.22;
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), skinMat);
  handR.position.y = -0.47;
  rightArmPivot.add(armR, handR);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), skinMat);
  head.position.y = 1.48;
  head.castShadow = true;

  // Eyes (facing +Z in local space)
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
  eyeL.position.set(-0.065, 1.5, 0.17);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
  eyeR.position.set(0.065, 1.5, 0.17);

  // Hair cap
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.202, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hair.position.y = 1.5;
  hair.rotation.x = -0.18;

  if (variant % 2 === 1) {
    // Ponytail / bun
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), hairMat);
    bun.position.set(0, 1.58, -0.19);
    group.add(bun);
  }

  group.add(leftLegPivot, rightLegPivot, torso, leftArmPivot, rightArmPivot, head, eyeL, eyeR, hair);
  group.userData.limbs = { leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot };
  return group;
}

export function buildCafeScene(scene) {
  const colliders = [];
  const interactables = [];
  const dynamicRefs = {};

  function addCollider(minX, maxX, minZ, maxZ) {
    colliders.push({ minX, maxX, minZ, maxZ });
  }

  function registerInteractable(obj, id) {
    obj.userData.interactId = id;
    interactables.push(obj);
    return obj;
  }

  // Textures & common materials
  const floorTex = createFloorTexture();
  const woodTex = createWoodTexture('#c78a4e', '#8f5929', 2, 1);
  const darkWoodTex = createWoodTexture('#6b4226', '#4a2c18', 1, 1);
  const wallTex = createWallTexture();

  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.88 });
  const sageWainscotMat = new THREE.MeshStandardMaterial({ color: 0x6b8f71, roughness: 0.72 });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.65 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.55 });
  const counterTopMat = new THREE.MeshStandardMaterial({ color: 0xf7f1e5, roughness: 0.32 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.75, roughness: 0.25 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x262626, metalness: 0.45, roughness: 0.4 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a036, metalness: 0.78, roughness: 0.28 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.28,
    roughness: 0.08,
    metalness: 0.1,
  });

  // 1. Lighting
  const hemiLight = new THREE.HemisphereLight(0xfff8e7, 0xc2956e, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff0d4, 1.75);
  sunLight.position.set(4.5, 9.5, 9.5);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 26;
  sunLight.shadow.camera.left = -7;
  sunLight.shadow.camera.right = 7;
  sunLight.shadow.camera.top = 7;
  sunLight.shadow.camera.bottom = -7;
  sunLight.shadow.bias = -0.0008;
  scene.add(sunLight);

  // Warm interior fill lights
  const fillBar = new THREE.PointLight(0xffdfb0, 1.5, 9, 1.5);
  fillBar.position.set(-0.5, 2.7, -1.6);
  scene.add(fillBar);

  const fillDining = new THREE.PointLight(0xffe6bd, 1.2, 9, 1.5);
  fillDining.position.set(-1.5, 2.7, 2.8);
  scene.add(fillDining);

  // 2. Room Shell (10m x 9.6m, height 3.6m)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(10.0, 9.6),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.65 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 0.2);
  floor.receiveShadow = true;
  scene.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(10.0, 9.6),
    new THREE.MeshStandardMaterial({ color: 0xf7efe1, roughness: 0.9 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 3.6, 0.2);
  scene.add(ceiling);

  // Ceiling timber beams
  for (let z = -3.4; z <= 3.8; z += 2.4) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(10, 0.16, 0.2), darkWoodMat);
    beam.position.set(0, 3.52, z);
    scene.add(beam);
  }

  // Hanging brass pendant lamps
  [-2.0, 0.4, 2.6].forEach((lx) => {
    const lampGroup = new THREE.Group();
    lampGroup.position.set(lx, 3.6, -0.3);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.85, 6), darkMetalMat);
    cord.position.y = -0.425;
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 16, 1, true), brassMat);
    shade.position.y = -0.88;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffd27d, emissiveIntensity: 1.6 })
    );
    bulb.position.y = -0.92;
    lampGroup.add(cord, shade, bulb);
    scene.add(lampGroup);
  });

  // Back wall (z = -4.6)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.2, 3.6, 0.18), wallMat);
  backWall.position.set(0, 1.8, -4.6);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const backWainscot = new THREE.Mesh(new THREE.BoxGeometry(10.0, 1.05, 0.04), sageWainscotMat);
  backWainscot.position.set(0, 0.525, -4.49);
  scene.add(backWainscot);

  // Left wall (x = -5.0)
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.6, 9.8), wallMat);
  leftWall.position.set(-5.0, 1.8, 0.2);
  leftWall.receiveShadow = true;
  scene.add(leftWall);

  const leftWainscot = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.05, 9.6), sageWainscotMat);
  leftWainscot.position.set(-4.89, 0.525, 0.2);
  scene.add(leftWainscot);

  // Right wall (x = +5.0)
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.6, 9.8), wallMat);
  rightWall.position.set(5.0, 1.8, 0.2);
  rightWall.receiveShadow = true;
  scene.add(rightWall);

  const rightWainscot = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.05, 9.6), sageWainscotMat);
  rightWainscot.position.set(4.89, 0.525, 0.2);
  scene.add(rightWainscot);

  // Front Storefront Wall (z = +5.0) with big glass window & doorway gap (x = +2.6..+4.2)
  const frontLowWall = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.85, 0.18), sageWainscotMat);
  frontLowWall.position.set(-1.2, 0.425, 5.0);
  scene.add(frontLowWall);

  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(7.4, 2.05, 0.04), glassMat);
  frontGlass.position.set(-1.2, 1.88, 5.0);
  scene.add(frontGlass);

  // Window mullions
  [-4.9, -2.4, 0.1, 2.6, 4.2, 4.95].forEach((mx) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 0.2), darkWoodMat);
    post.position.set(mx, 1.8, 5.0);
    scene.add(post);
  });

  // Top lintel & right pillar beside door
  const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.72, 0.2), wallMat);
  frontHeader.position.set(0, 3.24, 5.0);
  scene.add(frontHeader);

  const doorRightWall = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.9, 0.18), sageWainscotMat);
  doorRightWall.position.set(4.6, 1.45, 5.0);
  scene.add(doorRightWall);

  // Animated Swing Glass Door (hinged at x = 2.65, z = 5.0)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(2.65, 0, 5.0);
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.75, 0.06), darkWoodMat);
  doorFrame.position.set(0.75, 1.38, 0);
  // Cut-out look using inner glass
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(1.26, 2.35, 0.075), glassMat);
  doorGlass.position.set(0.75, 1.42, 0);
  const doorHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.48, 8), brassMat);
  doorHandle.position.set(1.28, 1.15, 0);
  doorPivot.add(doorFrame, doorGlass, doorHandle);
  scene.add(doorPivot);
  dynamicRefs.doorPivot = doorPivot;

  // Storefront Exterior Awning & Wooden Sign
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(10.2, 0.12, 1.25),
    new THREE.MeshStandardMaterial({ map: createAwningTexture(), roughness: 0.75 })
  );
  awning.position.set(0, 2.95, 5.6);
  awning.rotation.x = 0.28;
  awning.castShadow = true;
  scene.add(awning);

  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.75, 0.1),
    new THREE.MeshStandardMaterial({ map: createSignTexture(), roughness: 0.5 })
  );
  signBoard.position.set(-0.6, 3.4, 5.15);
  scene.add(signBoard);

  // Hanging Chalkboard Menu on back wall
  const menuFrame = new THREE.Mesh(new THREE.BoxGeometry(3.5, 2.1, 0.08), darkWoodMat);
  menuFrame.position.set(0, 2.38, -4.48);
  const menuBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(3.3, 1.9),
    new THREE.MeshStandardMaterial({ map: createChalkboardTexture(), roughness: 0.85 })
  );
  menuBoard.position.set(0, 2.38, -4.43);
  scene.add(menuFrame, menuBoard);

  // Room boundary colliders (leave doorway open visually; keep player inside bounds)
  addCollider(-5.5, -4.85, -5.0, 5.5); // left wall
  addCollider(4.85, 5.5, -5.0, 5.5);   // right wall
  addCollider(-5.5, 5.5, -5.0, -4.45); // back wall
  addCollider(-5.5, 5.5, 4.85, 5.5);   // front window wall

  // 3. Outdoor Scenery (visible through front glass window & door)
  const sidewalk = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 5.0),
    new THREE.MeshStandardMaterial({ color: 0xe2dcd0, roughness: 0.9 })
  );
  sidewalk.rotation.x = -Math.PI / 2;
  sidewalk.position.set(0, -0.01, 7.5);
  sidewalk.receiveShadow = true;
  scene.add(sidewalk);

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 7.0),
    new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.95 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, -0.02, 13.5);
  scene.add(road);

  const grassStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 8.0),
    new THREE.MeshStandardMaterial({ color: 0x7cb369, roughness: 0.95 })
  );
  grassStrip.rotation.x = -Math.PI / 2;
  grassStrip.position.set(0, -0.025, 20.5);
  scene.add(grassStrip);

  // Low-poly trees outside
  [-4.4, 0.2, 5.6].forEach((tx, idx) => {
    const tree = new THREE.Group();
    tree.position.set(tx, 0, idx === 1 ? 18.2 : 8.6);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.22, 1.5, 8),
      new THREE.MeshStandardMaterial({ color: 0x7c4d2b, roughness: 0.9 })
    );
    trunk.position.y = 0.75;
    trunk.castShadow = true;
    const crown1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x4d8c46, roughness: 0.85 })
    );
    crown1.position.y = 2.05;
    crown1.castShadow = true;
    const crown2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.7, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x62a856, roughness: 0.85 })
    );
    crown2.position.set(0.3, 2.55, -0.15);
    tree.add(trunk, crown1, crown2);
    scene.add(tree);
  });

  // 4. Bar Counters & Workstations
  // Back Bar (x: -4.5..2.2, z: -4.25..-3.15)
  const backCounterBase = new THREE.Mesh(new THREE.BoxGeometry(6.7, 0.9, 1.05), darkWoodMat);
  backCounterBase.position.set(-1.15, 0.45, -3.7);
  backCounterBase.castShadow = true;
  backCounterBase.receiveShadow = true;
  const backCounterTop = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.06, 1.15), counterTopMat);
  backCounterTop.position.set(-1.15, 0.93, -3.7);
  backCounterTop.receiveShadow = true;
  scene.add(backCounterBase, backCounterTop);
  addCollider(-4.6, 2.3, -4.35, -3.08);

  // Side Oven Counter (left wall: x: -4.85..-3.7, z: -3.0..-0.6)
  const sideCounterBase = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.9, 2.3), darkWoodMat);
  sideCounterBase.position.set(-4.35, 0.45, -1.85);
  sideCounterBase.castShadow = true;
  const sideCounterTop = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, 2.38), counterTopMat);
  sideCounterTop.position.set(-4.35, 0.93, -1.85);
  scene.add(sideCounterBase, sideCounterTop);
  addCollider(-4.95, -3.75, -3.1, -0.6);

  // Front Service Counter (x: -4.4..2.4, z: 0.22..0.96) -> open walkway on right x > 2.4!
  const frontCounterBase = new THREE.Mesh(new THREE.BoxGeometry(6.7, 0.92, 0.72), woodMat);
  frontCounterBase.position.set(-1.0, 0.46, 0.58);
  frontCounterBase.castShadow = true;
  frontCounterBase.receiveShadow = true;
  const frontCounterTop = new THREE.Mesh(new THREE.BoxGeometry(6.85, 0.07, 0.82), counterTopMat);
  frontCounterTop.position.set(-1.0, 0.955, 0.58);
  frontCounterTop.receiveShadow = true;
  scene.add(frontCounterBase, frontCounterTop);
  addCollider(-4.5, 2.48, 0.16, 1.02);

  // --- Interactive Station: Espresso Machine (back bar left) ---
  const espressoGroup = new THREE.Group();
  espressoGroup.position.set(-1.6, 0.96, -3.65);
  const emBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.48), darkMetalMat);
  emBody.position.y = 0.26;
  emBody.castShadow = true;
  const emTop = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 0.5), metalMat);
  emTop.position.y = 0.54;
  const emDrip = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.22), metalMat);
  emDrip.position.set(0, 0.03, 0.26);
  const emHeadL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 12), metalMat);
  emHeadL.position.set(-0.18, 0.34, 0.27);
  const emHeadR = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 12), metalMat);
  emHeadR.position.set(0.18, 0.34, 0.27);
  const emHopper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.08, 0.22, 12),
    new THREE.MeshStandardMaterial({ color: 0x3b2314, transparent: true, opacity: 0.85, roughness: 0.2 })
  );
  emHopper.position.set(0, 0.68, -0.05);
  const emLedMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.3 });
  const emLed = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), emLedMat);
  emLed.position.set(0, 0.46, 0.25);

  // Brewing animated coffee stream & placed cup
  const emPourStream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.009, 0.009, 0.16, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b1f0e, emissive: 0x241005 })
  );
  emPourStream.position.set(0, 0.22, 0.27);
  emPourStream.visible = false;

  const emSlotGroup = new THREE.Group();
  emSlotGroup.position.set(0, 0.055, 0.27);
  emSlotGroup.visible = false;
  emSlotGroup.add(createItemMesh('espresso'));

  espressoGroup.add(emBody, emTop, emDrip, emHeadL, emHeadR, emHopper, emLed, emPourStream, emSlotGroup);
  scene.add(espressoGroup);
  registerInteractable(espressoGroup, 'espresso_machine');
  dynamicRefs.espressoLedMat = emLedMat;
  dynamicRefs.espressoPour = emPourStream;
  dynamicRefs.espressoSlot = emSlotGroup;

  // --- Interactive Station: Milk Steamer (back bar center) ---
  const steamerGroup = new THREE.Group();
  steamerGroup.position.set(0.05, 0.96, -3.65);
  const stBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.4), metalMat);
  stBase.position.y = 0.22;
  stBase.castShadow = true;
  const stAccent = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.42), brassMat);
  stAccent.position.y = 0.45;
  const stWand = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.01, 0.22, 8), metalMat);
  stWand.position.set(0, 0.26, 0.24);
  stWand.rotation.x = 0.28;
  const stPitcher = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.13, 12), metalMat);
  stPitcher.position.set(0.14, 0.065, 0.18);
  const stCarton = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.22, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.4 })
  );
  stCarton.position.set(-0.32, 0.11, 0.08);
  const stLabel = new THREE.Mesh(
    new THREE.BoxGeometry(0.104, 0.08, 0.104),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
  );
  stLabel.position.set(-0.32, 0.13, 0.08);
  const stSlot = new THREE.Group();
  stSlot.position.set(0, 0.01, 0.25);
  stSlot.visible = false;
  stSlot.add(createItemMesh('latte'));

  steamerGroup.add(stBase, stAccent, stWand, stPitcher, stCarton, stLabel, stSlot);
  scene.add(steamerGroup);
  registerInteractable(steamerGroup, 'milk_steamer');
  dynamicRefs.steamerSlot = stSlot;

  // --- Interactive Station: Ice Bin (back bar right) ---
  const iceGroup = new THREE.Group();
  iceGroup.position.set(1.45, 0.96, -3.65);
  const iceBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.46), metalMat);
  iceBox.position.y = 0.18;
  iceBox.castShadow = true;
  const iceInterior = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.06, 0.36),
    new THREE.MeshStandardMaterial({ color: 0xe0f7ff, emissive: 0x0ea5e9, emissiveIntensity: 0.15, roughness: 0.15 })
  );
  iceInterior.position.y = 0.35;
  const iceLid = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.44), darkMetalMat);
  iceLid.position.set(0, 0.52, -0.2);
  iceLid.rotation.x = -1.15;
  iceGroup.add(iceBox, iceInterior, iceLid);
  // Decorative ice cubes inside bin
  for (let i = 0; i < 6; i++) {
    const ic = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.055, 0.065),
      new THREE.MeshStandardMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.85, roughness: 0.08 })
    );
    ic.position.set((i % 3 - 1) * 0.11, 0.39, (Math.floor(i / 3) - 0.5) * 0.12);
    ic.rotation.set(i * 0.3, i * 0.5, 0.2);
    iceGroup.add(ic);
  }
  scene.add(iceGroup);
  registerInteractable(iceGroup, 'ice_bin');

  // --- Interactive Station: Warmer Oven (left side counter) ---
  const ovenGroup = new THREE.Group();
  ovenGroup.position.set(-4.32, 0.96, -1.85);
  ovenGroup.rotation.y = Math.PI / 2; // faces +X towards barista
  const ovBody = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.48, 0.54), darkMetalMat);
  ovBody.position.y = 0.24;
  ovBody.castShadow = true;
  const ovWindow = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.28, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x3f2e21, transparent: true, opacity: 0.65, roughness: 0.1 })
  );
  ovWindow.position.set(-0.04, 0.25, 0.26);
  const ovGlowMat = new THREE.MeshStandardMaterial({
    color: 0x2a1810,
    emissive: 0xff6b1a,
    emissiveIntensity: 0.0,
    roughness: 0.6,
  });
  const ovInner = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.36), ovGlowMat);
  ovInner.position.set(-0.04, 0.24, 0.04);
  const ovKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 10), brassMat);
  ovKnob.rotation.x = Math.PI / 2;
  ovKnob.position.set(0.26, 0.32, 0.27);
  const ovSlot = new THREE.Group();
  ovSlot.position.set(-0.04, 0.13, 0.12);
  ovSlot.visible = false;
  ovSlot.add(createItemMesh('warm_croissant'));

  ovenGroup.add(ovBody, ovInner, ovWindow, ovKnob, ovSlot);
  scene.add(ovenGroup);
  registerInteractable(ovenGroup, 'warmer_oven');
  dynamicRefs.ovenGlowMat = ovGlowMat;
  dynamicRefs.ovenSlot = ovSlot;

  // --- Interactive Station: Cup Stack (front counter) ---
  const cupStackGroup = new THREE.Group();
  cupStackGroup.position.set(-0.85, 0.99, 0.38);
  const cupDispenserPad = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.025, 16), darkWoodMat);
  cupDispenserPad.position.y = 0.012;
  cupStackGroup.add(cupDispenserPad);
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.043, 0.11, 14),
      new THREE.MeshStandardMaterial({ color: 0xfefcf6, roughness: 0.25 })
    );
    c.position.y = 0.075 + i * 0.036;
    c.castShadow = true;
    cupStackGroup.add(c);
  }
  scene.add(cupStackGroup);
  registerInteractable(cupStackGroup, 'cup_stack');

  // --- Interactive Station: Pastry Display Case (2 zones: Croissant & Donut) ---
  const caseBase = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.07, 0.56), darkWoodMat);
  caseBase.position.set(-2.55, 1.025, 0.56);
  const caseGlass = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.58, 0.52), glassMat);
  caseGlass.position.set(-2.55, 1.34, 0.56);
  const caseShelf = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.025, 0.44), darkWoodMat);
  caseShelf.position.set(-2.55, 1.32, 0.56);
  scene.add(caseBase, caseGlass, caseShelf);

  // Left half: Croissant tray
  const croissantZone = new THREE.Group();
  croissantZone.position.set(-2.95, 1.06, 0.56);
  const cTray = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 0.42), woodMat);
  croissantZone.add(cTray);
  // invisible hit volume covering left side of glass case so pointing anywhere on left half works smoothly
  const cHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.55, 0.5),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  cHit.position.y = 0.28;
  croissantZone.add(cHit);
  const croissantDisplayMeshes = [];
  for (let i = 0; i < 3; i++) {
    const cm = createItemMesh('raw_croissant');
    cm.position.set((i - 1) * 0.22, 0.27, 0);
    croissantZone.add(cm);
    croissantDisplayMeshes.push(cm);
  }
  scene.add(croissantZone);
  registerInteractable(croissantZone, 'pastry_croissant');
  dynamicRefs.croissantDisplayMeshes = croissantDisplayMeshes;

  // Right half: Donut tray
  const donutZone = new THREE.Group();
  donutZone.position.set(-2.15, 1.06, 0.56);
  const dTray = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 0.42), woodMat);
  donutZone.add(dTray);
  const dHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.55, 0.5),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  dHit.position.y = 0.28;
  donutZone.add(dHit);
  const donutDisplayMeshes = [];
  for (let i = 0; i < 3; i++) {
    const dm = createItemMesh('donut');
    dm.position.set((i - 1) * 0.21, 0.02, 0);
    donutZone.add(dm);
    donutDisplayMeshes.push(dm);
  }
  scene.add(donutZone);
  registerInteractable(donutZone, 'pastry_donut');
  dynamicRefs.donutDisplayMeshes = donutDisplayMeshes;

  // --- Counter Props: POS Cash Register & Tip Jar ---
  const posGroup = new THREE.Group();
  posGroup.position.set(0.95, 0.99, 0.66);
  const posDrawer = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.36), darkMetalMat);
  posDrawer.position.y = 0.05;
  const posScreen = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.04), darkMetalMat);
  posScreen.position.set(0, 0.23, 0);
  posScreen.rotation.x = 0.35;
  const posDisplay = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x064e3b, emissive: 0x10b981, emissiveIntensity: 0.45 })
  );
  posDisplay.position.set(0, 0.23, -0.022);
  posDisplay.rotation.y = Math.PI;
  posDisplay.rotation.x = -0.35;
  posGroup.add(posDrawer, posScreen, posDisplay);
  scene.add(posGroup);

  // Tip Jar
  const tipJarGroup = new THREE.Group();
  tipJarGroup.position.set(0.42, 0.99, 0.72);
  const jarGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 12), glassMat);
  jarGlass.position.y = 0.09;
  tipJarGroup.add(jarGlass);
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 });
  for (let i = 0; i < 4; i++) {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.008, 10), coinMat);
    coin.position.set((i % 2 - 0.5) * 0.04, 0.015 + i * 0.012, ((i + 1) % 2 - 0.5) * 0.04);
    tipJarGroup.add(coin);
  }
  scene.add(tipJarGroup);

  // --- Interactive Station: Cafe Management Tablet (front counter right) ---
  const tabletGroup = new THREE.Group();
  tabletGroup.position.set(1.92, 0.99, 0.45);
  const tabStand = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.18), darkMetalMat);
  tabStand.position.y = 0.03;
  const tabBody = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.27, 0.025), darkMetalMat);
  tabBody.position.set(0, 0.18, 0);
  tabBody.rotation.x = 0.55; // angled towards barista (-Z)
  const tabScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.33, 0.24),
    new THREE.MeshStandardMaterial({
      map: createTabletTexture(),
      emissive: 0xffffff,
      emissiveMap: createTabletTexture(),
      emissiveIntensity: 0.45,
      roughness: 0.2,
    })
  );
  tabScreen.position.set(0, 0.18, -0.014);
  tabScreen.rotation.y = Math.PI;
  tabScreen.rotation.x = -0.55;
  // Invisible click buffer
  const tabHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.36, 0.32),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  tabHit.position.y = 0.18;
  tabletGroup.add(tabStand, tabBody, tabScreen, tabHit);
  scene.add(tabletGroup);
  registerInteractable(tabletGroup, 'tablet');

  // --- Interactive Station: Trash Bin ---
  const trashGroup = new THREE.Group();
  trashGroup.position.set(2.95, 0, -3.55);
  const trCan = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.2, 0.62, 16),
    new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.6, metalness: 0.3 })
  );
  trCan.position.y = 0.31;
  trCan.castShadow = true;
  const trRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 16), metalMat);
  trRim.rotation.x = Math.PI / 2;
  trRim.position.y = 0.62;
  trashGroup.add(trCan, trRim);
  scene.add(trashGroup);
  registerInteractable(trashGroup, 'trash_bin');
  addCollider(2.65, 3.25, -3.85, -3.25);

  // --- Delivery Zone Mat (front right inside door) ---
  const palletMat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 1.2), woodMat);
  palletMat.position.set(3.75, 0.02, 2.35);
  palletMat.receiveShadow = true;
  scene.add(palletMat);
  const palletBorder = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.02, 1.26),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.7 })
  );
  palletBorder.position.set(3.75, 0.01, 2.35);
  scene.add(palletBorder);

  // 5. Dining Area (2 cozy tables with chairs, leaving clear aisle x = +1.8..+4.8)
  function buildDiningSet(tx, tz) {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, tz);
    const tabletop = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 18), woodMat);
    tabletop.position.y = 0.75;
    tabletop.castShadow = true;
    tabletop.receiveShadow = true;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.74, 10), darkMetalMat);
    leg.position.y = 0.37;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.03, 14), darkMetalMat);
    base.position.y = 0.015;
    // Little tabletop bud vase
    const vase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.055, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.3 })
    );
    vase.position.y = 0.84;
    const flower = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.7 })
    );
    flower.position.y = 0.94;
    tGroup.add(tabletop, leg, base, vase, flower);

    [-0.78, 0.78].forEach((cx) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.38), woodMat);
      seat.position.set(cx, 0.45, 0);
      seat.castShadow = true;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.36), woodMat);
      back.position.set(cx + (cx > 0 ? 0.17 : -0.17), 0.68, 0);
      const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.45, 8), darkMetalMat);
      cLeg.position.set(cx, 0.225, 0);
      tGroup.add(seat, back, cLeg);
    });

    scene.add(tGroup);
    addCollider(tx - 0.95, tx + 0.95, tz - 0.55, tz + 0.55);
  }

  buildDiningSet(-3.3, 3.2);
  buildDiningSet(-0.85, 3.45);

  // 6. Unlockable Cozy Decor Group (visible when Cozy Decor upgrade purchased)
  const decorGroup = new THREE.Group();
  decorGroup.visible = false;

  // Potted plants
  function createPlant(px, pz, scale = 1) {
    const p = new THREE.Group();
    p.position.set(px, 0, pz);
    p.scale.setScalar(scale);
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.16, 0.38, 12),
      new THREE.MeshStandardMaterial({ color: 0xc26e45, roughness: 0.75 })
    );
    pot.position.y = 0.19;
    pot.castShadow = true;
    p.add(pot);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.6 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), leafMat);
      leaf.scale.set(1.2, 0.45, 0.75);
      leaf.position.set(Math.cos(a) * 0.16, 0.45 + (i % 2) * 0.16, Math.sin(a) * 0.16);
      leaf.rotation.set(0.3, a, 0.4);
      p.add(leaf);
    }
    decorGroup.add(p);
  }
  createPlant(-4.4, 4.35, 1.15);
  createPlant(2.35, 4.35, 1.0);

  // String Fairy Lights across front window
  const bulbGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.8,
  });
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const x = -4.5 + t * 8.6;
    const sag = Math.sin(t * Math.PI) * 0.38;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), bulbGlowMat);
    bulb.position.set(x, 2.85 - sag, 4.82);
    decorGroup.add(bulb);
  }

  // Wall Art frames on left & right walls
  [-0.2, 1.6].forEach((az, idx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.75, 0.58), darkWoodMat);
    frame.position.set(-4.88, 2.05, az);
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.62),
      new THREE.MeshStandardMaterial({ color: idx === 0 ? 0xfde68a : 0xa7f3d0, roughness: 0.8 })
    );
    art.rotation.y = Math.PI / 2;
    art.position.set(-4.85, 2.05, az);
    decorGroup.add(frame, art);
  });

  // Vintage Vinyl Corner on right wall
  const vTable = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.78, 0.9), darkWoodMat);
  vTable.position.set(4.55, 0.39, -0.9);
  const turntable = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.42), woodMat);
  turntable.position.set(4.55, 0.825, -0.9);
  const vinyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.015, 20),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3 })
  );
  vinyl.position.set(4.55, 0.88, -0.9);
  const vinylLabel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.018, 12),
    new THREE.MeshStandardMaterial({ color: 0xef4444 })
  );
  vinylLabel.position.set(4.55, 0.88, -0.9);
  decorGroup.add(vTable, turntable, vinyl, vinylLabel);

  scene.add(decorGroup);

  return {
    colliders,
    interactables,
    dynamicRefs,
    lights: { hemiLight, sunLight, fillBar, fillDining },
    decorGroup,
    spawnPoint: { x: 0.0, z: -1.4 },
  };
}
