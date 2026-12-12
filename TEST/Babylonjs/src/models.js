import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import { GlowLayer } from '@babylonjs/core/Layers/glowLayer';
import { HighlightLayer } from '@babylonjs/core/Layers/highlightLayer';
import {
  createFloorTexture,
  createWoodTexture,
  createWallTexture,
  createChalkboardTexture,
  createCardboardTexture,
  createAwningTexture,
  createSignTexture,
  createTabletTexture,
  createParticleDotTexture,
} from './textures.js';
import { setupProceduralStudioEnv, loadGlbModel } from './assetLoader.js';

function makeMat(scene, name, { color = '#ffffff', emissive = null, alpha = 1, specular = 0.14, texture = null, emissiveTex = null } = {}) {
  const mat = new StandardMaterial(name, scene);
  if (texture) {
    mat.diffuseTexture = texture;
  } else {
    mat.diffuseColor = Color3.FromHexString(color);
  }
  if (emissive) {
    mat.emissiveColor = Color3.FromHexString(emissive);
  }
  if (emissiveTex) {
    mat.emissiveTexture = emissiveTex;
  }
  mat.specularColor = new Color3(specular, specular, specular);
  mat.alpha = alpha;
  return mat;
}

export function tagInteractable(rootNode, interactId, { pickable = true } = {}) {
  rootNode.metadata = rootNode.metadata || {};
  rootNode.metadata.interactId = interactId;
  const meshes = rootNode.getChildMeshes();
  meshes.forEach((m) => {
    m.isPickable = pickable;
    m.metadata = m.metadata || {};
    m.metadata.interactId = interactId;
    m.metadata.rootNode = rootNode;
  });
}

let boxMatCache = null;

function getBoxMaterial(scene, itemType) {
  if (!boxMatCache) {
    boxMatCache = {
      box_beans: makeMat(scene, 'mat_box_beans', { texture: createCardboardTexture(scene, 'BEANS', '#78350f'), specular: 0.05 }),
      box_milk: makeMat(scene, 'mat_box_milk', { texture: createCardboardTexture(scene, 'MILK', '#0369a1'), specular: 0.05 }),
      box_croissant: makeMat(scene, 'mat_box_croissant', { texture: createCardboardTexture(scene, 'CROISSANT', '#b45309'), specular: 0.05 }),
      box_donut: makeMat(scene, 'mat_box_donut', { texture: createCardboardTexture(scene, 'DONUT', '#15803d'), specular: 0.05 }),
    };
  }
  return boxMatCache[itemType];
}

export function createItemMesh(scene, itemType, { pickable = false } = {}) {
  const group = new TransformNode(`item_${itemType}`, scene);

  const finalize = () => {
    group.getChildMeshes().forEach((m) => {
      m.isPickable = pickable;
    });
    return group;
  };

  if (itemType.startsWith('box_')) {
    const box = MeshBuilder.CreateBox('supplyBox', { width: 0.42, height: 0.3, depth: 0.36 }, scene);
    box.material = getBoxMaterial(scene, itemType);
    box.position.y = 0.15;
    box.parent = group;
    return finalize();
  }

  if (itemType === 'empty_cup' || itemType === 'espresso' || itemType === 'latte') {
    const cupMat = makeMat(scene, `cupMat_${itemType}`, { color: '#fdfaf3', specular: 0.35 });
    const cup = MeshBuilder.CreateCylinder('cup', { diameterTop: 0.11, diameterBottom: 0.084, height: 0.115, tessellation: 16 }, scene);
    cup.material = cupMat;
    cup.position.y = 0.06;
    cup.parent = group;

    const sleeve = MeshBuilder.CreateCylinder('sleeve', { diameterTop: 0.106, diameterBottom: 0.094, height: 0.05, tessellation: 16 }, scene);
    sleeve.material = makeMat(scene, `sleeveMat_${itemType}`, { color: '#b98552', specular: 0.08 });
    sleeve.position.y = 0.055;
    sleeve.parent = group;

    const handle = MeshBuilder.CreateTorus('handle', { diameter: 0.056, thickness: 0.015, tessellation: 14 }, scene);
    handle.material = cupMat;
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0.046, 0.065, 0);
    handle.parent = group;

    if (itemType === 'espresso') {
      const liq = MeshBuilder.CreateCylinder('espLiq', { diameter: 0.102, height: 0.012, tessellation: 16 }, scene);
      liq.material = makeMat(scene, 'espLiqMat', { color: '#3b1f0e', specular: 0.4 });
      liq.position.y = 0.108;
      liq.parent = group;

      const crema = MeshBuilder.CreateCylinder('crema', { diameter: 0.096, height: 0.006, tessellation: 16 }, scene);
      crema.material = makeMat(scene, 'cremaMat', { color: '#b87333', specular: 0.2 });
      crema.position.y = 0.114;
      crema.parent = group;
    } else if (itemType === 'latte') {
      const foam = MeshBuilder.CreateCylinder('foam', { diameter: 0.104, height: 0.012, tessellation: 16 }, scene);
      foam.material = makeMat(scene, 'foamMat', { color: '#f7ecd8', specular: 0.12 });
      foam.position.y = 0.114;
      foam.parent = group;

      const swirl = MeshBuilder.CreateTorus('swirl', { diameter: 0.044, thickness: 0.01, tessellation: 14 }, scene);
      swirl.material = makeMat(scene, 'swirlMat', { color: '#8f5630', specular: 0.15 });
      swirl.position.y = 0.12;
      swirl.parent = group;
    }
    return finalize();
  }

  if (itemType === 'iced_espresso' || itemType === 'iced_latte') {
    const isLatte = itemType === 'iced_latte';
    const liq = MeshBuilder.CreateCylinder('icedLiq', { diameterTop: 0.104, diameterBottom: 0.08, height: 0.14, tessellation: 16 }, scene);
    liq.material = makeMat(scene, `icedLiqMat_${itemType}`, { color: isLatte ? '#d9b38c' : '#3f2110', specular: 0.25 });
    liq.position.y = 0.072;
    liq.parent = group;

    if (isLatte) {
      const topCoffee = MeshBuilder.CreateCylinder('topCoffee', { diameterTop: 0.102, diameterBottom: 0.1, height: 0.025, tessellation: 16 }, scene);
      topCoffee.material = makeMat(scene, 'topCoffeeMat', { color: '#5c3317', specular: 0.25 });
      topCoffee.position.y = 0.128;
      topCoffee.parent = group;
    }

    const plastic = MeshBuilder.CreateCylinder('plasticCup', { diameterTop: 0.112, diameterBottom: 0.086, height: 0.155, tessellation: 16 }, scene);
    plastic.material = makeMat(scene, 'plasticCupMat', { color: '#e6f7ff', alpha: 0.36, specular: 0.65 });
    plastic.position.y = 0.08;
    plastic.parent = group;

    const iceMat = makeMat(scene, 'iceCubeMat', { color: '#dff6ff', alpha: 0.82, specular: 0.7 });
    [
      [-0.016, 0.145, 0.01, 0.2],
      [0.018, 0.148, -0.01, -0.4],
      [0, 0.15, 0.018, 0.5],
    ].forEach(([x, y, z, rot], idx) => {
      const cube = MeshBuilder.CreateBox(`ice_${idx}`, { width: 0.026, height: 0.022, depth: 0.026 }, scene);
      cube.material = iceMat;
      cube.position.set(x, y, z);
      cube.rotation.set(rot, rot * 0.7, 0);
      cube.parent = group;
    });

    const straw = MeshBuilder.CreateCylinder('straw', { diameter: 0.009, height: 0.18, tessellation: 8 }, scene);
    straw.material = makeMat(scene, 'strawMat', { color: '#16a34a', specular: 0.35 });
    straw.position.set(0.018, 0.13, 0);
    straw.rotation.z = -0.18;
    straw.parent = group;
    return finalize();
  }

  if (itemType === 'raw_croissant' || itemType === 'warm_croissant') {
    const isWarm = itemType === 'warm_croissant';
    const plate = MeshBuilder.CreateCylinder('plate', { diameterTop: 0.22, diameterBottom: 0.18, height: 0.014, tessellation: 18 }, scene);
    plate.material = makeMat(scene, 'plateMat', { color: '#fbf8f1', specular: 0.3 });
    plate.position.y = 0.008;
    plate.parent = group;

    const pastryMat = makeMat(scene, `croisMat_${itemType}`, {
      color: isWarm ? '#d97706' : '#eab364',
      emissive: isWarm ? '#3b1800' : null,
      specular: 0.15,
    });
    const segs = [
      { x: -0.055, z: 0.024, d: 0.044, ry: 0.6 },
      { x: -0.028, z: 0.006, d: 0.058, ry: 0.3 },
      { x: 0, z: 0, d: 0.072, ry: 0 },
      { x: 0.028, z: 0.006, d: 0.058, ry: -0.3 },
      { x: 0.055, z: 0.024, d: 0.044, ry: -0.6 },
    ];
    segs.forEach((s, idx) => {
      const m = MeshBuilder.CreateSphere(`cseg_${idx}`, { diameter: s.d, segments: 8 }, scene);
      m.material = pastryMat;
      m.scaling.set(1.15, 0.85, 1.0);
      m.position.set(s.x, 0.036, s.z);
      m.rotation.y = s.ry;
      m.parent = group;
    });
    return finalize();
  }

  if (itemType === 'donut') {
    const plate = MeshBuilder.CreateCylinder('dplate', { diameterTop: 0.21, diameterBottom: 0.17, height: 0.014, tessellation: 18 }, scene);
    plate.material = makeMat(scene, 'plateMatD', { color: '#fbf8f1', specular: 0.3 });
    plate.position.y = 0.008;
    plate.parent = group;

    const dough = MeshBuilder.CreateTorus('dough', { diameter: 0.096, thickness: 0.044, tessellation: 18 }, scene);
    dough.material = makeMat(scene, 'doughMat', { color: '#dba05c', specular: 0.12 });
    dough.position.y = 0.036;
    dough.parent = group;

    const icing = MeshBuilder.CreateTorus('icing', { diameter: 0.096, thickness: 0.038, tessellation: 18 }, scene);
    icing.material = makeMat(scene, 'icingMat', { color: '#4d9b56', specular: 0.45 });
    icing.position.y = 0.043;
    icing.parent = group;

    const spColors = ['#fef08a', '#fda4af', '#ffffff'];
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const sp = MeshBuilder.CreateBox(`sp_${i}`, { width: 0.014, height: 0.005, depth: 0.005 }, scene);
      sp.material = makeMat(scene, `spMat_${i}`, { color: spColors[i % spColors.length] });
      sp.position.set(Math.cos(ang) * 0.048, 0.061, Math.sin(ang) * 0.048);
      sp.rotation.y = ang + 0.5;
      sp.parent = group;
    }
    return finalize();
  }

  return finalize();
}

const SHIRT_COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#0ea5e9'];
const SKIN_COLORS = ['#f5cfa8', '#e8b88a', '#fadcc2', '#c88d5c'];
const HAIR_COLORS = ['#291c14', '#5c3822', '#1e293b', '#9a5b25', '#4a2511'];

export function createCustomerMesh(scene, variant = 0) {
  const group = new TransformNode(`customer_${variant}`, scene);
  const shirtMat = makeMat(scene, `cShirt_${variant}`, { color: SHIRT_COLORS[variant % SHIRT_COLORS.length] });
  const skinMat = makeMat(scene, `cSkin_${variant}`, { color: SKIN_COLORS[variant % SKIN_COLORS.length] });
  const hairMat = makeMat(scene, `cHair_${variant}`, { color: HAIR_COLORS[(variant * 2) % HAIR_COLORS.length] });
  const pantsMat = makeMat(scene, `cPants_${variant}`, { color: '#334155', specular: 0.08 });
  const shoeMat = makeMat(scene, `cShoes_${variant}`, { color: '#1e293b', specular: 0.1 });
  const eyeMat = makeMat(scene, `cEyes_${variant}`, { color: '#111827', specular: 0.3 });

  const leftLegPivot = new TransformNode('legLPivot', scene);
  leftLegPivot.position.set(-0.11, 0.65, 0);
  leftLegPivot.parent = group;
  const legL = MeshBuilder.CreateCylinder('legL', { diameterTop: 0.15, diameterBottom: 0.13, height: 0.62, tessellation: 10 }, scene);
  legL.material = pantsMat;
  legL.position.y = -0.31;
  legL.parent = leftLegPivot;
  const shoeL = MeshBuilder.CreateBox('shoeL', { width: 0.14, height: 0.09, depth: 0.22 }, scene);
  shoeL.material = shoeMat;
  shoeL.position.set(0, -0.61, 0.03);
  shoeL.parent = leftLegPivot;

  const rightLegPivot = new TransformNode('legRPivot', scene);
  rightLegPivot.position.set(0.11, 0.65, 0);
  rightLegPivot.parent = group;
  const legR = MeshBuilder.CreateCylinder('legR', { diameterTop: 0.15, diameterBottom: 0.13, height: 0.62, tessellation: 10 }, scene);
  legR.material = pantsMat;
  legR.position.y = -0.31;
  legR.parent = rightLegPivot;
  const shoeR = MeshBuilder.CreateBox('shoeR', { width: 0.14, height: 0.09, depth: 0.22 }, scene);
  shoeR.material = shoeMat;
  shoeR.position.set(0, -0.61, 0.03);
  shoeR.parent = rightLegPivot;

  const torso = MeshBuilder.CreateCylinder('torso', { diameterTop: 0.42, diameterBottom: 0.36, height: 0.62, tessellation: 12 }, scene);
  torso.material = shirtMat;
  torso.position.y = 0.96;
  torso.parent = group;

  const leftArmPivot = new TransformNode('armLPivot', scene);
  leftArmPivot.position.set(-0.25, 1.22, 0);
  leftArmPivot.parent = group;
  const armL = MeshBuilder.CreateCylinder('armL', { diameterTop: 0.11, diameterBottom: 0.096, height: 0.48, tessellation: 10 }, scene);
  armL.material = shirtMat;
  armL.position.y = -0.22;
  armL.parent = leftArmPivot;
  const handL = MeshBuilder.CreateSphere('handL', { diameter: 0.104, segments: 8 }, scene);
  handL.material = skinMat;
  handL.position.y = -0.47;
  handL.parent = leftArmPivot;

  const rightArmPivot = new TransformNode('armRPivot', scene);
  rightArmPivot.position.set(0.25, 1.22, 0);
  rightArmPivot.parent = group;
  const armR = MeshBuilder.CreateCylinder('armR', { diameterTop: 0.11, diameterBottom: 0.096, height: 0.48, tessellation: 10 }, scene);
  armR.material = shirtMat;
  armR.position.y = -0.22;
  armR.parent = rightArmPivot;
  const handR = MeshBuilder.CreateSphere('handR', { diameter: 0.104, segments: 8 }, scene);
  handR.material = skinMat;
  handR.position.y = -0.47;
  handR.parent = rightArmPivot;

  const head = MeshBuilder.CreateSphere('head', { diameter: 0.38, segments: 12 }, scene);
  head.material = skinMat;
  head.position.y = 1.48;
  head.parent = group;

  const eyeL = MeshBuilder.CreateSphere('eyeL', { diameter: 0.044, segments: 6 }, scene);
  eyeL.material = eyeMat;
  eyeL.position.set(-0.065, 1.5, 0.17);
  eyeL.parent = group;

  const eyeR = MeshBuilder.CreateSphere('eyeR', { diameter: 0.044, segments: 6 }, scene);
  eyeR.material = eyeMat;
  eyeR.position.set(0.065, 1.5, 0.17);
  eyeR.parent = group;

  // Hair cap
  const hair = MeshBuilder.CreateSphere('hair', { diameter: 0.404, segments: 12, slice: 0.56 }, scene);
  hair.material = hairMat;
  hair.position.y = 1.5;
  hair.rotation.x = -0.18;
  hair.parent = group;

  if (variant % 2 === 1) {
    const bun = MeshBuilder.CreateSphere('bun', { diameter: 0.17, segments: 8 }, scene);
    bun.material = hairMat;
    bun.position.set(0, 1.58, -0.19);
    bun.parent = group;
  }

  group.metadata = {
    limbs: { leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot },
  };
  return group;
}

export function buildCafeScene(scene) {
  scene.collisionsEnabled = true;
  setupProceduralStudioEnv(scene);
  const dynamicRefs = {};

  // Lighting
  const hemiLight = new HemisphericLight('hemi', new Vector3(0, 1, 0), scene);
  hemiLight.diffuse = Color3.FromHexString('#fff8e7');
  hemiLight.groundColor = Color3.FromHexString('#c2956e');
  hemiLight.intensity = 0.92;

  const sunLight = new DirectionalLight('sun', new Vector3(-0.38, -0.82, -0.78), scene);
  sunLight.position = new Vector3(4.5, 9.5, 9.5);
  sunLight.diffuse = Color3.FromHexString('#fff0d4');
  sunLight.intensity = 1.35;

  const shadowGen = new ShadowGenerator(1024, sunLight);
  shadowGen.usePercentageCloserFiltering = true;

  const fillBar = new PointLight('fillBar', new Vector3(-0.5, 2.7, -1.6), scene);
  fillBar.diffuse = Color3.FromHexString('#ffdfb0');
  fillBar.intensity = 0.95;
  fillBar.range = 9;

  const fillDining = new PointLight('fillDining', new Vector3(-1.5, 2.7, 2.8), scene);
  fillDining.diffuse = Color3.FromHexString('#ffe6bd');
  fillDining.intensity = 0.8;
  fillDining.range = 9;

  // Glow & Highlight layers (signature Babylon features!)
  const glowLayer = new GlowLayer('glow', scene, { blurKernelSize: 28 });
  glowLayer.intensity = 0.45;

  const highlightLayer = new HighlightLayer('hl', scene, { mainTextureRatio: 0.5 });
  highlightLayer.innerGlow = false;
  highlightLayer.outerGlow = true;

  // Shared materials
  const floorTex = createFloorTexture(scene);
  const woodTex = createWoodTexture(scene, 'woodTex', '#c78a4e', '#8f5929', 2, 1);
  const darkWoodTex = createWoodTexture(scene, 'darkWoodTex', '#6b4226', '#4a2c18', 1, 1);
  const wallTex = createWallTexture(scene);

  const wallMat = makeMat(scene, 'wallMat', { texture: wallTex, specular: 0.05 });
  const sageMat = makeMat(scene, 'sageMat', { color: '#6b8f71', specular: 0.1 });
  const woodMat = makeMat(scene, 'woodMat', { texture: woodTex, specular: 0.15 });
  const darkWoodMat = makeMat(scene, 'darkWoodMat', { texture: darkWoodTex, specular: 0.2 });
  const counterTopMat = makeMat(scene, 'counterTopMat', { color: '#f7f1e5', specular: 0.35 });
  const metalMat = makeMat(scene, 'metalMat', { color: '#d1d5db', specular: 0.7 });
  const darkMetalMat = makeMat(scene, 'darkMetalMat', { color: '#262626', specular: 0.4 });
  const brassMat = makeMat(scene, 'brassMat', { color: '#d9a036', specular: 0.7 });
  const glassMat = makeMat(scene, 'glassMat', { color: '#dbeafe', alpha: 0.26, specular: 0.8 });
  const invisibleMat = makeMat(scene, 'invisMat', { alpha: 0 });

  // 1. Room shell
  const floor = MeshBuilder.CreateGround('floor', { width: 10.0, height: 9.6 }, scene);
  floor.material = makeMat(scene, 'floorMat', { texture: floorTex, specular: 0.18 });
  floor.position.set(0, 0, 0.2);
  floor.receiveShadows = true;
  floor.isPickable = false;

  const ceiling = MeshBuilder.CreatePlane('ceiling', { width: 10.0, height: 9.6 }, scene);
  ceiling.material = makeMat(scene, 'ceilMat', { color: '#f7efe1', specular: 0.04 });
  ceiling.rotation.x = -Math.PI / 2;
  ceiling.position.set(0, 3.6, 0.2);
  ceiling.isPickable = false;

  for (let z = -3.4; z <= 3.8; z += 2.4) {
    const beam = MeshBuilder.CreateBox(`beam_${z}`, { width: 10, height: 0.16, depth: 0.2 }, scene);
    beam.material = darkWoodMat;
    beam.position.set(0, 3.52, z);
    beam.isPickable = false;
  }

  // Pendant Lamps
  [-2.0, 0.4, 2.6].forEach((lx, idx) => {
    const cord = MeshBuilder.CreateCylinder(`cord_${idx}`, { diameter: 0.024, height: 0.85, tessellation: 6 }, scene);
    cord.material = darkMetalMat;
    cord.position.set(lx, 3.175, -0.3);
    cord.isPickable = false;

    const shade = MeshBuilder.CreateCylinder(`shade_${idx}`, { diameterTop: 0.08, diameterBottom: 0.44, height: 0.16, tessellation: 14 }, scene);
    shade.material = brassMat;
    shade.position.set(lx, 2.72, -0.3);
    shade.isPickable = false;

    const bulb = MeshBuilder.CreateSphere(`bulb_${idx}`, { diameter: 0.12, segments: 8 }, scene);
    bulb.material = makeMat(scene, `bulbMat_${idx}`, { color: '#fff3c4', emissive: '#ffd27d' });
    bulb.position.set(lx, 2.64, -0.3);
    bulb.isPickable = false;
  });

  // Back wall
  const backWall = MeshBuilder.CreateBox('backWall', { width: 10.2, height: 3.6, depth: 0.18 }, scene);
  backWall.material = wallMat;
  backWall.position.set(0, 1.8, -4.6);
  backWall.checkCollisions = true;
  backWall.receiveShadows = true;
  backWall.isPickable = false;

  const backWainscot = MeshBuilder.CreateBox('backWainscot', { width: 10.0, height: 1.05, depth: 0.04 }, scene);
  backWainscot.material = sageMat;
  backWainscot.position.set(0, 0.525, -4.49);
  backWainscot.isPickable = false;

  // Left wall
  const leftWall = MeshBuilder.CreateBox('leftWall', { width: 0.18, height: 3.6, depth: 9.8 }, scene);
  leftWall.material = wallMat;
  leftWall.position.set(-5.0, 1.8, 0.2);
  leftWall.checkCollisions = true;
  leftWall.receiveShadows = true;
  leftWall.isPickable = false;

  const leftWainscot = MeshBuilder.CreateBox('leftWainscot', { width: 0.04, height: 1.05, depth: 9.6 }, scene);
  leftWainscot.material = sageMat;
  leftWainscot.position.set(-4.89, 0.525, 0.2);
  leftWainscot.isPickable = false;

  // Right wall
  const rightWall = MeshBuilder.CreateBox('rightWall', { width: 0.18, height: 3.6, depth: 9.8 }, scene);
  rightWall.material = wallMat;
  rightWall.position.set(5.0, 1.8, 0.2);
  rightWall.checkCollisions = true;
  rightWall.receiveShadows = true;
  rightWall.isPickable = false;

  const rightWainscot = MeshBuilder.CreateBox('rightWainscot', { width: 0.04, height: 1.05, depth: 9.6 }, scene);
  rightWainscot.material = sageMat;
  rightWainscot.position.set(4.89, 0.525, 0.2);
  rightWainscot.isPickable = false;

  // Front Storefront Wall (z = +5.0) with doorway gap x = 2.6..4.2
  const frontLowWall = MeshBuilder.CreateBox('frontLowWall', { width: 7.6, height: 0.85, depth: 0.18 }, scene);
  frontLowWall.material = sageMat;
  frontLowWall.position.set(-1.2, 0.425, 5.0);
  frontLowWall.isPickable = false;

  const frontGlass = MeshBuilder.CreateBox('frontGlass', { width: 7.4, height: 2.05, depth: 0.04 }, scene);
  frontGlass.material = glassMat;
  frontGlass.position.set(-1.2, 1.88, 5.0);
  frontGlass.isPickable = false;

  // Invisible full front boundary so player stays cleanly inside cafe
  const frontWallBound = MeshBuilder.CreateBox('frontWallBound', { width: 10.2, height: 3.6, depth: 0.22 }, scene);
  frontWallBound.material = invisibleMat;
  frontWallBound.isVisible = false;
  frontWallBound.position.set(0, 1.8, 5.0);
  frontWallBound.checkCollisions = true;
  frontWallBound.isPickable = false;

  [-4.9, -2.4, 0.1, 2.6, 4.2, 4.95].forEach((mx, idx) => {
    const post = MeshBuilder.CreateBox(`mullion_${idx}`, { width: 0.12, height: 3.6, depth: 0.2 }, scene);
    post.material = darkWoodMat;
    post.position.set(mx, 1.8, 5.0);
    post.isPickable = false;
  });

  const frontHeader = MeshBuilder.CreateBox('frontHeader', { width: 10.2, height: 0.72, depth: 0.2 }, scene);
  frontHeader.material = wallMat;
  frontHeader.position.set(0, 3.24, 5.0);
  frontHeader.isPickable = false;

  const doorRightWall = MeshBuilder.CreateBox('doorRightWall', { width: 0.8, height: 2.9, depth: 0.18 }, scene);
  doorRightWall.material = sageMat;
  doorRightWall.position.set(4.6, 1.45, 5.0);
  doorRightWall.isPickable = false;

  // Animated Swing Glass Door
  const doorPivot = new TransformNode('doorPivot', scene);
  doorPivot.position.set(2.65, 0, 5.0);
  const doorFrame = MeshBuilder.CreateBox('doorFrame', { width: 1.48, height: 2.75, depth: 0.06 }, scene);
  doorFrame.material = darkWoodMat;
  doorFrame.position.set(0.75, 1.38, 0);
  doorFrame.parent = doorPivot;
  doorFrame.isPickable = false;
  const doorGlass = MeshBuilder.CreateBox('doorGlass', { width: 1.26, height: 2.35, depth: 0.075 }, scene);
  doorGlass.material = glassMat;
  doorGlass.position.set(0.75, 1.42, 0);
  doorGlass.parent = doorPivot;
  doorGlass.isPickable = false;
  const doorHandle = MeshBuilder.CreateCylinder('doorHandle', { diameter: 0.044, height: 0.48, tessellation: 8 }, scene);
  doorHandle.material = brassMat;
  doorHandle.position.set(1.28, 1.15, 0);
  doorHandle.parent = doorPivot;
  doorHandle.isPickable = false;
  dynamicRefs.doorPivot = doorPivot;

  // Exterior Awning & Wooden Sign (Plane facing +Z via rotation.y = Math.PI)
  const awning = MeshBuilder.CreateBox('awning', { width: 10.2, height: 0.12, depth: 1.25 }, scene);
  awning.material = makeMat(scene, 'awningMat', { texture: createAwningTexture(scene), specular: 0.05 });
  awning.position.set(0, 2.95, 5.6);
  awning.rotation.x = 0.28;
  awning.isPickable = false;
  shadowGen.addShadowCaster(awning);

  const signBack = MeshBuilder.CreateBox('signBack', { width: 3.4, height: 0.75, depth: 0.08 }, scene);
  signBack.material = darkWoodMat;
  signBack.position.set(-0.6, 3.4, 5.14);
  signBack.isPickable = false;

  const signFace = MeshBuilder.CreatePlane('signFace', { width: 3.3, height: 0.68 }, scene);
  signFace.material = makeMat(scene, 'signMat', { texture: createSignTexture(scene), specular: 0.1 });
  signFace.position.set(-0.6, 3.4, 5.19);
  signFace.rotation.y = Math.PI;
  signFace.isPickable = false;

  // Chalkboard Menu on back wall (viewed from +Z looking -Z -> rotation.y = Math.PI)
  const menuFrame = MeshBuilder.CreateBox('menuFrame', { width: 3.5, height: 2.1, depth: 0.08 }, scene);
  menuFrame.material = darkWoodMat;
  menuFrame.position.set(0, 2.38, -4.48);
  menuFrame.isPickable = false;

  const menuBoard = MeshBuilder.CreatePlane('menuBoard', { width: 3.3, height: 1.9 }, scene);
  menuBoard.material = makeMat(scene, 'menuMat', { texture: createChalkboardTexture(scene), specular: 0.04 });
  menuBoard.position.set(0, 2.38, -4.43);
  menuBoard.rotation.y = Math.PI;
  menuBoard.isPickable = false;

  // Outdoor Scenery
  const sidewalk = MeshBuilder.CreateGround('sidewalk', { width: 24, height: 5.0 }, scene);
  sidewalk.material = makeMat(scene, 'sidewalkMat', { color: '#e2dcd0', specular: 0.05 });
  sidewalk.position.set(0, -0.01, 7.5);
  sidewalk.receiveShadows = true;
  sidewalk.isPickable = false;

  const road = MeshBuilder.CreateGround('road', { width: 28, height: 7.0 }, scene);
  road.material = makeMat(scene, 'roadMat', { color: '#4b5563', specular: 0.05 });
  road.position.set(0, -0.02, 13.5);
  road.isPickable = false;

  const grass = MeshBuilder.CreateGround('grass', { width: 28, height: 8.0 }, scene);
  grass.material = makeMat(scene, 'grassMat', { color: '#7cb369', specular: 0.04 });
  grass.position.set(0, -0.025, 20.5);
  grass.isPickable = false;

  const trunkMat = makeMat(scene, 'trunkMat', { color: '#7c4d2b', specular: 0.05 });
  const crownMat1 = makeMat(scene, 'crownMat1', { color: '#4d8c46', specular: 0.05 });
  const crownMat2 = makeMat(scene, 'crownMat2', { color: '#62a856', specular: 0.05 });
  [-4.4, 0.2, 5.6].forEach((tx, idx) => {
    const tz = idx === 1 ? 18.2 : 8.6;
    const trunk = MeshBuilder.CreateCylinder(`trunk_${idx}`, { diameterTop: 0.32, diameterBottom: 0.44, height: 1.5, tessellation: 8 }, scene);
    trunk.material = trunkMat;
    trunk.position.set(tx, 0.75, tz);
    trunk.isPickable = false;
    shadowGen.addShadowCaster(trunk);

    const c1 = MeshBuilder.CreateSphere(`crown1_${idx}`, { diameter: 1.9, segments: 8 }, scene);
    c1.material = crownMat1;
    c1.position.set(tx, 2.05, tz);
    c1.isPickable = false;
    shadowGen.addShadowCaster(c1);

    const c2 = MeshBuilder.CreateSphere(`crown2_${idx}`, { diameter: 1.4, segments: 8 }, scene);
    c2.material = crownMat2;
    c2.position.set(tx + 0.3, 2.55, tz - 0.15);
    c2.isPickable = false;
  });

  // 2. Bar Counters
  const backCounterBase = MeshBuilder.CreateBox('backCounterBase', { width: 6.7, height: 0.9, depth: 1.05 }, scene);
  backCounterBase.material = darkWoodMat;
  backCounterBase.position.set(-1.15, 0.45, -3.7);
  backCounterBase.checkCollisions = true;
  backCounterBase.receiveShadows = true;
  backCounterBase.isPickable = false;
  shadowGen.addShadowCaster(backCounterBase);

  const backCounterTop = MeshBuilder.CreateBox('backCounterTop', { width: 6.8, height: 0.06, depth: 1.15 }, scene);
  backCounterTop.material = counterTopMat;
  backCounterTop.position.set(-1.15, 0.93, -3.7);
  backCounterTop.receiveShadows = true;
  backCounterTop.isPickable = false;

  const sideCounterBase = MeshBuilder.CreateBox('sideCounterBase', { width: 1.05, height: 0.9, depth: 2.3 }, scene);
  sideCounterBase.material = darkWoodMat;
  sideCounterBase.position.set(-4.35, 0.45, -1.85);
  sideCounterBase.checkCollisions = true;
  sideCounterBase.isPickable = false;
  shadowGen.addShadowCaster(sideCounterBase);

  const sideCounterTop = MeshBuilder.CreateBox('sideCounterTop', { width: 1.12, height: 0.06, depth: 2.38 }, scene);
  sideCounterTop.material = counterTopMat;
  sideCounterTop.position.set(-4.35, 0.93, -1.85);
  sideCounterTop.receiveShadows = true;
  sideCounterTop.isPickable = false;

  const frontCounterBase = MeshBuilder.CreateBox('frontCounterBase', { width: 6.7, height: 0.92, depth: 0.72 }, scene);
  frontCounterBase.material = woodMat;
  frontCounterBase.position.set(-1.0, 0.46, 0.58);
  frontCounterBase.checkCollisions = true;
  frontCounterBase.receiveShadows = true;
  frontCounterBase.isPickable = false;
  shadowGen.addShadowCaster(frontCounterBase);

  const frontCounterTop = MeshBuilder.CreateBox('frontCounterTop', { width: 6.85, height: 0.07, depth: 0.82 }, scene);
  frontCounterTop.material = counterTopMat;
  frontCounterTop.position.set(-1.0, 0.955, 0.58);
  frontCounterTop.receiveShadows = true;
  frontCounterTop.isPickable = false;

  // --- Interactive Station: Espresso Machine (GLB Pro Model with Procedural Fallback) ---
  const espressoGroup = new TransformNode('espresso_machine', scene);
  espressoGroup.position.set(-1.6, 0.96, -3.65);

  const emPlaceholder = new TransformNode('emPlaceholder', scene);
  emPlaceholder.parent = espressoGroup;

  const emBody = MeshBuilder.CreateBox('emBody', { width: 0.76, height: 0.52, depth: 0.48 }, scene);
  emBody.material = darkMetalMat;
  emBody.position.y = 0.26;
  emBody.parent = emPlaceholder;
  shadowGen.addShadowCaster(emBody);

  const emTop = MeshBuilder.CreateBox('emTop', { width: 0.78, height: 0.06, depth: 0.5 }, scene);
  emTop.material = metalMat;
  emTop.position.y = 0.54;
  emTop.parent = emPlaceholder;

  const emDrip = MeshBuilder.CreateBox('emDrip', { width: 0.7, height: 0.05, depth: 0.22 }, scene);
  emDrip.material = metalMat;
  emDrip.position.set(0, 0.03, 0.26);
  emDrip.parent = emPlaceholder;

  [-0.18, 0.18].forEach((hx, i) => {
    const head = MeshBuilder.CreateCylinder(`emHead_${i}`, { diameter: 0.13, height: 0.08, tessellation: 12 }, scene);
    head.material = metalMat;
    head.position.set(hx, 0.34, 0.27);
    head.parent = emPlaceholder;
  });

  const emHopper = MeshBuilder.CreateCylinder('emHopper', { diameterTop: 0.24, diameterBottom: 0.16, height: 0.22, tessellation: 12 }, scene);
  emHopper.material = makeMat(scene, 'hopperMat', { color: '#3b2314', alpha: 0.85, specular: 0.5 });
  emHopper.position.set(0, 0.68, -0.05);
  emHopper.parent = emPlaceholder;

  const emLedMat = makeMat(scene, 'emLedMat', { color: '#22c55e', emissive: '#22c55e' });
  const emLed = MeshBuilder.CreateSphere('emLed', { diameter: 0.044, segments: 8 }, scene);
  emLed.material = emLedMat;
  emLed.position.set(0, 0.46, 0.25);
  emLed.parent = emPlaceholder;

  const emPourStream = MeshBuilder.CreateCylinder('emPour', { diameter: 0.018, height: 0.16, tessellation: 8 }, scene);
  emPourStream.material = makeMat(scene, 'pourMat', { color: '#3b1f0e', emissive: '#241005' });
  emPourStream.position.set(0, 0.22, 0.27);
  emPourStream.isVisible = false;
  emPourStream.parent = espressoGroup;

  const emSlot = createItemMesh(scene, 'espresso', { pickable: false });
  emSlot.position.set(0, 0.055, 0.27);
  emSlot.setEnabled(false);
  emSlot.parent = espressoGroup;

  tagInteractable(espressoGroup, 'espresso_machine');
  dynamicRefs.espressoLedMat = emLedMat;
  dynamicRefs.espressoLedHex = '#22c55e';
  dynamicRefs.espressoPour = emPourStream;
  dynamicRefs.espressoSlot = emSlot;

  loadGlbModel(scene, './assets/models/machines/espresso_machine_pro.glb')
    .then(({ root: glbRoot, meshes }) => {
      glbRoot.parent = espressoGroup;
      glbRoot.position.set(0, 0, 0);
      emPlaceholder.setEnabled(false);

      // Align coffee pour stream & cup slot beneath left portafilter spout on drip tray
      emPourStream.position.set(0.17, 0.19, 0.167);
      emSlot.position.set(0.17, 0.105, 0.167);

      const ledMesh = meshes.find((m) => m.name === 'led_status' || m.name.endsWith('led_status'));
      if (ledMesh && ledMesh.material) {
        dynamicRefs.espressoLedMat = ledMesh.material;
        const col = Color3.FromHexString(dynamicRefs.espressoLedHex || '#22c55e');
        if ('albedoColor' in ledMesh.material) {
          ledMesh.material.albedoColor = col;
        } else {
          ledMesh.material.diffuseColor = col;
        }
        ledMesh.material.emissiveColor = col;
      }

      meshes.forEach((m) => {
        if (m.getTotalVertices() > 0 && m.material && m.material.transparencyMode !== 2) {
          shadowGen.addShadowCaster(m);
        }
      });

      tagInteractable(espressoGroup, 'espresso_machine');
      emPourStream.isPickable = false;
      emSlot.getChildMeshes().forEach((m) => {
        m.isPickable = false;
      });
    })
    .catch((err) => {
      console.warn('Fallback to procedural espresso machine:', err);
    });

  // --- Interactive Station: Milk Steamer ---
  const steamerGroup = new TransformNode('milk_steamer', scene);
  steamerGroup.position.set(0.05, 0.96, -3.65);

  const stBase = MeshBuilder.CreateBox('stBase', { width: 0.42, height: 0.44, depth: 0.4 }, scene);
  stBase.material = metalMat;
  stBase.position.y = 0.22;
  stBase.parent = steamerGroup;
  shadowGen.addShadowCaster(stBase);

  const stAccent = MeshBuilder.CreateBox('stAccent', { width: 0.44, height: 0.08, depth: 0.42 }, scene);
  stAccent.material = brassMat;
  stAccent.position.y = 0.45;
  stAccent.parent = steamerGroup;

  const stWand = MeshBuilder.CreateCylinder('stWand', { diameterTop: 0.024, diameterBottom: 0.02, height: 0.22, tessellation: 8 }, scene);
  stWand.material = metalMat;
  stWand.position.set(0, 0.26, 0.24);
  stWand.rotation.x = 0.28;
  stWand.parent = steamerGroup;

  const stPitcher = MeshBuilder.CreateCylinder('stPitcher', { diameterTop: 0.12, diameterBottom: 0.15, height: 0.13, tessellation: 12 }, scene);
  stPitcher.material = metalMat;
  stPitcher.position.set(0.14, 0.065, 0.18);
  stPitcher.parent = steamerGroup;

  const stCarton = MeshBuilder.CreateBox('stCarton', { width: 0.1, height: 0.22, depth: 0.1 }, scene);
  stCarton.material = makeMat(scene, 'cartonMat', { color: '#e0f2fe', specular: 0.25 });
  stCarton.position.set(-0.32, 0.11, 0.08);
  stCarton.parent = steamerGroup;

  const stLabel = MeshBuilder.CreateBox('stLabel', { width: 0.104, height: 0.08, depth: 0.104 }, scene);
  stLabel.material = makeMat(scene, 'cartonLblMat', { color: '#0284c7', specular: 0.2 });
  stLabel.position.set(-0.32, 0.13, 0.08);
  stLabel.parent = steamerGroup;

  const stSlot = createItemMesh(scene, 'latte', { pickable: false });
  stSlot.position.set(0, 0.01, 0.25);
  stSlot.setEnabled(false);
  stSlot.parent = steamerGroup;

  tagInteractable(steamerGroup, 'milk_steamer');
  dynamicRefs.steamerSlot = stSlot;

  // --- Interactive Station: Ice Bin ---
  const iceGroup = new TransformNode('ice_bin', scene);
  iceGroup.position.set(1.45, 0.96, -3.65);

  const iceBox = MeshBuilder.CreateBox('iceBox', { width: 0.56, height: 0.36, depth: 0.46 }, scene);
  iceBox.material = metalMat;
  iceBox.position.y = 0.18;
  iceBox.parent = iceGroup;
  shadowGen.addShadowCaster(iceBox);

  const iceInterior = MeshBuilder.CreateBox('iceInterior', { width: 0.46, height: 0.06, depth: 0.36 }, scene);
  iceInterior.material = makeMat(scene, 'iceIntMat', { color: '#e0f7ff', emissive: '#075985' });
  iceInterior.position.y = 0.35;
  iceInterior.parent = iceGroup;

  const iceLid = MeshBuilder.CreateBox('iceLid', { width: 0.54, height: 0.04, depth: 0.44 }, scene);
  iceLid.material = darkMetalMat;
  iceLid.position.set(0, 0.52, -0.2);
  iceLid.rotation.x = -1.15;
  iceLid.parent = iceGroup;

  const iceMat = makeMat(scene, 'iceBinCubeMat', { color: '#dff6ff', alpha: 0.85, specular: 0.7 });
  for (let i = 0; i < 6; i++) {
    const ic = MeshBuilder.CreateBox(`binIce_${i}`, { width: 0.065, height: 0.055, depth: 0.065 }, scene);
    ic.material = iceMat;
    ic.position.set((i % 3 - 1) * 0.11, 0.39, (Math.floor(i / 3) - 0.5) * 0.12);
    ic.rotation.set(i * 0.3, i * 0.5, 0.2);
    ic.parent = iceGroup;
  }
  tagInteractable(iceGroup, 'ice_bin');

  // --- Interactive Station: Warmer Oven (left side counter facing +X) ---
  const ovenGroup = new TransformNode('warmer_oven', scene);
  ovenGroup.position.set(-4.32, 0.96, -1.85);
  ovenGroup.rotation.y = Math.PI / 2; // faces +X into barista workspace

  const ovBody = MeshBuilder.CreateBox('ovBody', { width: 0.7, height: 0.48, depth: 0.54 }, scene);
  ovBody.material = darkMetalMat;
  ovBody.position.y = 0.24;
  ovBody.parent = ovenGroup;
  shadowGen.addShadowCaster(ovBody);

  const ovGlowMat = makeMat(scene, 'ovGlowMat', { color: '#2a1810', emissive: '#000000' });
  const ovInner = MeshBuilder.CreateBox('ovInner', { width: 0.46, height: 0.26, depth: 0.36 }, scene);
  ovInner.material = ovGlowMat;
  ovInner.position.set(-0.04, 0.24, 0.04);
  ovInner.parent = ovenGroup;

  const ovWindow = MeshBuilder.CreateBox('ovWindow', { width: 0.48, height: 0.28, depth: 0.04 }, scene);
  ovWindow.material = makeMat(scene, 'ovGlass', { color: '#3f2e21', alpha: 0.58, specular: 0.7 });
  ovWindow.position.set(-0.04, 0.25, 0.26);
  ovWindow.parent = ovenGroup;

  const ovKnob = MeshBuilder.CreateCylinder('ovKnob', { diameter: 0.07, height: 0.04, tessellation: 10 }, scene);
  ovKnob.material = brassMat;
  ovKnob.rotation.x = Math.PI / 2;
  ovKnob.position.set(0.26, 0.32, 0.27);
  ovKnob.parent = ovenGroup;

  const ovSlot = createItemMesh(scene, 'warm_croissant', { pickable: false });
  ovSlot.position.set(-0.04, 0.13, 0.12);
  ovSlot.setEnabled(false);
  ovSlot.parent = ovenGroup;

  tagInteractable(ovenGroup, 'warmer_oven');
  dynamicRefs.ovenGlowMat = ovGlowMat;
  dynamicRefs.ovenSlot = ovSlot;

  // --- Interactive Station: Cup Stack ---
  const cupStackGroup = new TransformNode('cup_stack', scene);
  cupStackGroup.position.set(-0.85, 0.99, 0.38);

  const cupPad = MeshBuilder.CreateCylinder('cupPad', { diameterTop: 0.28, diameterBottom: 0.3, height: 0.025, tessellation: 16 }, scene);
  cupPad.material = darkWoodMat;
  cupPad.position.y = 0.012;
  cupPad.parent = cupStackGroup;

  const stackCupMat = makeMat(scene, 'stackCupMat', { color: '#fefcf6', specular: 0.35 });
  for (let i = 0; i < 4; i++) {
    const c = MeshBuilder.CreateCylinder(`scup_${i}`, { diameterTop: 0.112, diameterBottom: 0.086, height: 0.11, tessellation: 14 }, scene);
    c.material = stackCupMat;
    c.position.y = 0.075 + i * 0.036;
    c.parent = cupStackGroup;
  }
  tagInteractable(cupStackGroup, 'cup_stack');

  // --- Interactive Station: Pastry Display Case ---
  const caseBase = MeshBuilder.CreateBox('caseBase', { width: 1.65, height: 0.07, depth: 0.56 }, scene);
  caseBase.material = darkWoodMat;
  caseBase.position.set(-2.55, 1.025, 0.56);
  caseBase.isPickable = false;

  const caseGlass = MeshBuilder.CreateBox('caseGlass', { width: 1.62, height: 0.58, depth: 0.52 }, scene);
  caseGlass.material = glassMat;
  caseGlass.position.set(-2.55, 1.34, 0.56);
  caseGlass.isPickable = false;

  const caseShelf = MeshBuilder.CreateBox('caseShelf', { width: 1.56, height: 0.025, depth: 0.44 }, scene);
  caseShelf.material = darkWoodMat;
  caseShelf.position.set(-2.55, 1.32, 0.56);
  caseShelf.isPickable = false;

  const croissantZone = new TransformNode('pastry_croissant', scene);
  croissantZone.position.set(-2.95, 1.06, 0.56);
  const cTray = MeshBuilder.CreateBox('cTray', { width: 0.7, height: 0.03, depth: 0.42 }, scene);
  cTray.material = woodMat;
  cTray.parent = croissantZone;
  const cHit = MeshBuilder.CreateBox('cHit', { width: 0.76, height: 0.55, depth: 0.5 }, scene);
  cHit.material = invisibleMat;
  cHit.isVisible = false;
  cHit.position.y = 0.28;
  cHit.parent = croissantZone;
  const croissantDisplayMeshes = [];
  for (let i = 0; i < 3; i++) {
    const cm = createItemMesh(scene, 'raw_croissant', { pickable: true });
    cm.position.set((i - 1) * 0.22, 0.27, 0);
    cm.parent = croissantZone;
    croissantDisplayMeshes.push(cm);
  }
  tagInteractable(croissantZone, 'pastry_croissant');
  dynamicRefs.croissantDisplayMeshes = croissantDisplayMeshes;

  const donutZone = new TransformNode('pastry_donut', scene);
  donutZone.position.set(-2.15, 1.06, 0.56);
  const dTray = MeshBuilder.CreateBox('dTray', { width: 0.7, height: 0.03, depth: 0.42 }, scene);
  dTray.material = woodMat;
  dTray.parent = donutZone;
  const dHit = MeshBuilder.CreateBox('dHit', { width: 0.76, height: 0.55, depth: 0.5 }, scene);
  dHit.material = invisibleMat;
  dHit.isVisible = false;
  dHit.position.y = 0.28;
  dHit.parent = donutZone;
  const donutDisplayMeshes = [];
  for (let i = 0; i < 3; i++) {
    const dm = createItemMesh(scene, 'donut', { pickable: true });
    dm.position.set((i - 1) * 0.21, 0.02, 0);
    dm.parent = donutZone;
    donutDisplayMeshes.push(dm);
  }
  tagInteractable(donutZone, 'pastry_donut');
  dynamicRefs.donutDisplayMeshes = donutDisplayMeshes;

  // --- Counter Props: POS & Tip Jar ---
  const posDrawer = MeshBuilder.CreateBox('posDrawer', { width: 0.42, height: 0.1, depth: 0.36 }, scene);
  posDrawer.material = darkMetalMat;
  posDrawer.position.set(0.95, 1.04, 0.66);
  posDrawer.isPickable = false;

  const posScreen = MeshBuilder.CreateBox('posScreen', { width: 0.32, height: 0.24, depth: 0.04 }, scene);
  posScreen.material = darkMetalMat;
  posScreen.position.set(0.95, 1.22, 0.66);
  posScreen.rotation.x = 0.35;
  posScreen.isPickable = false;

  const posDisplay = MeshBuilder.CreatePlane('posDisplay', { width: 0.28, height: 0.2 }, scene);
  posDisplay.material = makeMat(scene, 'posDispMat', { color: '#064e3b', emissive: '#10b981' });
  posDisplay.position.set(0.95, 1.229, 0.64);
  posDisplay.rotation.x = 0.35;
  posDisplay.isPickable = false;

  const jarGlass = MeshBuilder.CreateCylinder('tipJar', { diameter: 0.16, height: 0.18, tessellation: 12 }, scene);
  jarGlass.material = glassMat;
  jarGlass.position.set(0.42, 1.08, 0.72);
  jarGlass.isPickable = false;

  const coinMat = makeMat(scene, 'coinMat', { color: '#fbbf24', specular: 0.8 });
  for (let i = 0; i < 4; i++) {
    const coin = MeshBuilder.CreateCylinder(`coin_${i}`, { diameter: 0.05, height: 0.008, tessellation: 10 }, scene);
    coin.material = coinMat;
    coin.position.set(0.42 + (i % 2 - 0.5) * 0.04, 1.005 + i * 0.012, 0.72 + ((i + 1) % 2 - 0.5) * 0.04);
    coin.isPickable = false;
  }

  // --- Interactive Station: Cafe Management Tablet ---
  const tabletGroup = new TransformNode('tablet', scene);
  tabletGroup.position.set(1.92, 0.99, 0.45);

  const tabStand = MeshBuilder.CreateBox('tabStand', { width: 0.22, height: 0.06, depth: 0.18 }, scene);
  tabStand.material = darkMetalMat;
  tabStand.position.y = 0.03;
  tabStand.parent = tabletGroup;

  const tabBody = MeshBuilder.CreateBox('tabBody', { width: 0.36, height: 0.27, depth: 0.025 }, scene);
  tabBody.material = darkMetalMat;
  tabBody.position.set(0, 0.18, 0);
  tabBody.rotation.x = 0.55;
  tabBody.parent = tabletGroup;

  const tabTex = createTabletTexture(scene);
  const tabScreen = MeshBuilder.CreatePlane('tabScreen', { width: 0.33, height: 0.24 }, scene);
  tabScreen.material = makeMat(scene, 'tabScreenMat', { texture: tabTex, emissiveTex: tabTex, specular: 0.2 });
  tabScreen.position.set(0, 0.188, -0.014);
  tabScreen.rotation.x = 0.55;
  tabScreen.parent = tabletGroup;

  const tabHit = MeshBuilder.CreateBox('tabHit', { width: 0.45, height: 0.36, depth: 0.32 }, scene);
  tabHit.material = invisibleMat;
  tabHit.isVisible = false;
  tabHit.position.y = 0.18;
  tabHit.parent = tabletGroup;

  tagInteractable(tabletGroup, 'tablet');

  // --- Interactive Station: Trash Bin ---
  const trashGroup = new TransformNode('trash_bin', scene);
  trashGroup.position.set(2.95, 0, -3.55);

  const trCan = MeshBuilder.CreateCylinder('trCan', { diameterTop: 0.48, diameterBottom: 0.4, height: 0.62, tessellation: 16 }, scene);
  trCan.material = makeMat(scene, 'trashMat', { color: '#374151', specular: 0.25 });
  trCan.position.y = 0.31;
  trCan.checkCollisions = true;
  trCan.parent = trashGroup;
  shadowGen.addShadowCaster(trCan);

  const trRim = MeshBuilder.CreateTorus('trRim', { diameter: 0.48, thickness: 0.05, tessellation: 16 }, scene);
  trRim.material = metalMat;
  trRim.position.y = 0.62;
  trRim.parent = trashGroup;

  tagInteractable(trashGroup, 'trash_bin');

  // --- Delivery Zone Pallet Mat ---
  const palletBorder = MeshBuilder.CreateBox('palletBorder', { width: 1.56, height: 0.02, depth: 1.26 }, scene);
  palletBorder.material = makeMat(scene, 'palletBorderMat', { color: '#f59e0b', specular: 0.1 });
  palletBorder.position.set(3.75, 0.01, 2.35);
  palletBorder.isPickable = false;

  const palletMat = MeshBuilder.CreateBox('palletMat', { width: 1.5, height: 0.04, depth: 1.2 }, scene);
  palletMat.material = woodMat;
  palletMat.position.set(3.75, 0.02, 2.35);
  palletMat.receiveShadows = true;
  palletMat.isPickable = false;

  // 3. Dining Area (2 cozy tables with chairs)
  const vaseMat = makeMat(scene, 'vaseMat', { color: '#3b82f6', specular: 0.3 });
  const flowerMat = makeMat(scene, 'flowerMat', { color: '#fbbf24', specular: 0.1 });
  function buildDiningSet(tx, tz, idx) {
    const collider = MeshBuilder.CreateBox(`tableCol_${idx}`, { width: 1.9, height: 1.4, depth: 1.1 }, scene);
    collider.material = invisibleMat;
    collider.isVisible = false;
    collider.position.set(tx, 0.7, tz);
    collider.checkCollisions = true;
    collider.isPickable = false;

    const top = MeshBuilder.CreateCylinder(`tableTop_${idx}`, { diameter: 1.1, height: 0.05, tessellation: 18 }, scene);
    top.material = woodMat;
    top.position.set(tx, 0.75, tz);
    top.receiveShadows = true;
    top.isPickable = false;
    shadowGen.addShadowCaster(top);

    const leg = MeshBuilder.CreateCylinder(`tableLeg_${idx}`, { diameterTop: 0.12, diameterBottom: 0.16, height: 0.74, tessellation: 10 }, scene);
    leg.material = darkMetalMat;
    leg.position.set(tx, 0.37, tz);
    leg.isPickable = false;

    const base = MeshBuilder.CreateCylinder(`tableBase_${idx}`, { diameterTop: 0.56, diameterBottom: 0.6, height: 0.03, tessellation: 14 }, scene);
    base.material = darkMetalMat;
    base.position.set(tx, 0.015, tz);
    base.isPickable = false;

    const vase = MeshBuilder.CreateCylinder(`vase_${idx}`, { diameterTop: 0.08, diameterBottom: 0.11, height: 0.14, tessellation: 10 }, scene);
    vase.material = vaseMat;
    vase.position.set(tx, 0.84, tz);
    vase.isPickable = false;

    const flower = MeshBuilder.CreateSphere(`flower_${idx}`, { diameter: 0.12, segments: 8 }, scene);
    flower.material = flowerMat;
    flower.position.set(tx, 0.94, tz);
    flower.isPickable = false;

    [-0.78, 0.78].forEach((cx, ci) => {
      const seat = MeshBuilder.CreateBox(`seat_${idx}_${ci}`, { width: 0.38, height: 0.05, depth: 0.38 }, scene);
      seat.material = woodMat;
      seat.position.set(tx + cx, 0.45, tz);
      seat.isPickable = false;

      const back = MeshBuilder.CreateBox(`cback_${idx}_${ci}`, { width: 0.05, height: 0.42, depth: 0.36 }, scene);
      back.material = woodMat;
      back.position.set(tx + cx + (cx > 0 ? 0.17 : -0.17), 0.68, tz);
      back.isPickable = false;

      const cleg = MeshBuilder.CreateCylinder(`cleg_${idx}_${ci}`, { diameterTop: 0.08, diameterBottom: 0.1, height: 0.45, tessellation: 8 }, scene);
      cleg.material = darkMetalMat;
      cleg.position.set(tx + cx, 0.225, tz);
      cleg.isPickable = false;
    });
  }
  buildDiningSet(-3.3, 3.2, 0);
  buildDiningSet(-0.85, 3.45, 1);

  // 4. Unlockable Cozy Decor Group
  const decorGroup = new TransformNode('decorGroup', scene);
  const potMat = makeMat(scene, 'potMat', { color: '#c26e45', specular: 0.1 });
  const leafMat = makeMat(scene, 'leafMat', { color: '#2e7d32', specular: 0.15 });
  function createPlant(px, pz, scale, idx) {
    const p = new TransformNode(`plant_${idx}`, scene);
    p.position.set(px, 0, pz);
    p.scaling.setAll(scale);
    p.parent = decorGroup;

    const pot = MeshBuilder.CreateCylinder(`pot_${idx}`, { diameterTop: 0.44, diameterBottom: 0.32, height: 0.38, tessellation: 12 }, scene);
    pot.material = potMat;
    pot.position.y = 0.19;
    pot.parent = p;

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = MeshBuilder.CreateSphere(`leaf_${idx}_${i}`, { diameter: 0.36, segments: 6 }, scene);
      leaf.material = leafMat;
      leaf.scaling.set(1.2, 0.45, 0.75);
      leaf.position.set(Math.cos(a) * 0.16, 0.45 + (i % 2) * 0.16, Math.sin(a) * 0.16);
      leaf.rotation.set(0.3, a, 0.4);
      leaf.parent = p;
    }
  }
  createPlant(-4.4, 4.35, 1.15, 0);
  createPlant(2.35, 4.35, 1.0, 1);

  const fairyMat = makeMat(scene, 'fairyMat', { color: '#fef08a', emissive: '#f59e0b' });
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const x = -4.5 + t * 8.6;
    const sag = Math.sin(t * Math.PI) * 0.38;
    const bulb = MeshBuilder.CreateSphere(`fairy_${i}`, { diameter: 0.09, segments: 6 }, scene);
    bulb.material = fairyMat;
    bulb.position.set(x, 2.85 - sag, 4.82);
    bulb.parent = decorGroup;
  }

  [-0.2, 1.6].forEach((az, idx) => {
    const frame = MeshBuilder.CreateBox(`artFrame_${idx}`, { width: 0.05, height: 0.75, depth: 0.58 }, scene);
    frame.material = darkWoodMat;
    frame.position.set(-4.88, 2.05, az);
    frame.parent = decorGroup;

    const art = MeshBuilder.CreatePlane(`art_${idx}`, { width: 0.46, height: 0.62 }, scene);
    art.material = makeMat(scene, `artMat_${idx}`, { color: idx === 0 ? '#fde68a' : '#a7f3d0', specular: 0.05 });
    art.rotation.y = -Math.PI / 2;
    art.position.set(-4.85, 2.05, az);
    art.parent = decorGroup;
  });

  const vTable = MeshBuilder.CreateBox('vTable', { width: 0.65, height: 0.78, depth: 0.9 }, scene);
  vTable.material = darkWoodMat;
  vTable.position.set(4.55, 0.39, -0.9);
  vTable.parent = decorGroup;

  const turntable = MeshBuilder.CreateBox('turntable', { width: 0.42, height: 0.09, depth: 0.42 }, scene);
  turntable.material = woodMat;
  turntable.position.set(4.55, 0.825, -0.9);
  turntable.parent = decorGroup;

  const vinylPivot = new TransformNode('vinylPivot', scene);
  vinylPivot.position.set(4.55, 0.88, -0.9);
  vinylPivot.parent = decorGroup;
  const vinyl = MeshBuilder.CreateCylinder('vinyl', { diameter: 0.32, height: 0.015, tessellation: 18 }, scene);
  vinyl.material = makeMat(scene, 'vinylMat', { color: '#111827', specular: 0.4 });
  vinyl.parent = vinylPivot;
  const vinylLabel = MeshBuilder.CreateCylinder('vinylLabel', { diameter: 0.1, height: 0.018, tessellation: 12 }, scene);
  vinylLabel.material = makeMat(scene, 'vinylLblMat', { color: '#ef4444' });
  vinylLabel.parent = vinylPivot;
  dynamicRefs.vinylPivot = vinylPivot;

  decorGroup.getChildMeshes().forEach((m) => {
    m.isPickable = false;
  });
  decorGroup.setEnabled(false);

  const particleDotTex = createParticleDotTexture(scene);

  return {
    dynamicRefs,
    lights: { hemiLight, sunLight, fillBar, fillDining },
    decorGroup,
    highlightLayer,
    glowLayer,
    particleDotTex,
    spawnPoint: { x: 0.0, z: -1.4 },
  };
}
