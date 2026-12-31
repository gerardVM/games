import * as THREE from 'three';
import {
  buildAirsoftArena,
  buildPaintballArena,
  buildRestaurantArena,
  buildSpaceArena,
} from './arenasExtra';

export const ARENA_RADIUS = 25.5;
export const ARENA_HALF_W = 24.5;
export const ARENA_HALF_D = 24.5;

export type SceneId =
  | 'combat'
  | 'airsoft'
  | 'restaurant'
  | 'paintball'
  | 'space';

export interface ArenaSceneMeta {
  id: SceneId;
  label: string;
  subtitle: string;
  accentHex: string;
}

export const ARENA_SCENES: ArenaSceneMeta[] = [
  {
    id: 'combat',
    label: 'Combat Zone',
    subtitle: 'Tactical Combat',
    accentHex: '#d97706',
  },
  {
    id: 'airsoft',
    label: 'Airsoft',
    subtitle: 'Indoor Airsoft',
    accentHex: '#3b82f6',
  },
  {
    id: 'restaurant',
    label: 'Restaurant',
    subtitle: 'Bistro Dining Hall',
    accentHex: '#e11d48',
  },
  {
    id: 'paintball',
    label: 'Paintball',
    subtitle: 'Pro Speedball Field',
    accentHex: '#22c55e',
  },
  {
    id: 'space',
    label: 'Space',
    subtitle: 'Orbital Planets Arena',
    accentHex: '#38bdf8',
  },
];

export const ARENA_SCENE_MAP: Record<SceneId, ArenaSceneMeta> = ARENA_SCENES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<SceneId, ArenaSceneMeta>,
);

export interface ArenaObstacle {
  x: number;
  z: number;
  radius: number;
  height: number;
  kind:
    | 'container'
    | 'vehicle'
    | 'barrier'
    | 'depot'
    | 'crate'
    | 'bunker'
    | 'barrel'
    | 'tires';
}

export interface GunshipRig {
  root: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
}

export interface SmokePlume {
  mesh: THREE.Mesh;
  baseY: number;
  phase: number;
  speed: number;
}

export interface ArenaLightingConfig {
  background: number;
  fogColor: number;
  fogDensity: number;
  exposure: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  keyColor: number;
  keyIntensity: number;
  keyPos: [number, number, number];
  rimColor: number;
  rimIntensity: number;
  rimPos: [number, number, number];
  gameoverOrbitRadius: number;
  gameoverOrbitY: number;
}

export interface ArenaBuildResult {
  group: THREE.Group;
  obstacles: ArenaObstacle[];
  spawnPoints: THREE.Vector3[];
  pickupSpots: THREE.Vector3[];
  animatedFlags: THREE.Mesh[];
  gunship: GunshipRig | null;
  smokePlumes: SmokePlume[];
  animatedOrbitals: THREE.Object3D[];
  lighting: ArenaLightingConfig;
}

// --- PROCEDURAL COMBAT TEXTURES ---

function createCombatPlazaTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Sun-baked cracked warzone asphalt & concrete base
  ctx.fillStyle = '#474540';
  ctx.fillRect(0, 0, size, size);

  // Subtle dusty concrete patches & weathered blotches
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 40 + Math.random() * 110;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
    const sandy = i % 2 === 0;
    grad.addColorStop(
      0,
      sandy ? 'rgba(138, 121, 95, 0.22)' : 'rgba(28, 30, 34, 0.26)',
    );
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Concrete expansion joint grid
  ctx.strokeStyle = 'rgba(20, 22, 24, 0.42)';
  ctx.lineWidth = 3;
  const step = 128;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Two intersecting worn military road lanes (North-South & East-West)
  ctx.fillStyle = 'rgba(38, 39, 41, 0.55)';
  ctx.fillRect(size / 2 - 96, 0, 192, size);
  ctx.fillRect(0, size / 2 - 96, size, 192);

  // Faded tactical amber lane dashes
  ctx.strokeStyle = 'rgba(217, 170, 74, 0.55)';
  ctx.lineWidth = 6;
  ctx.setLineDash([28, 22]);
  ctx.beginPath();
  ctx.moveTo(size / 2, 24);
  ctx.lineTo(size / 2, size - 24);
  ctx.moveTo(24, size / 2);
  ctx.lineTo(size - 24, size / 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Central Military Helipad / Extraction LZ-01 Circle
  ctx.fillStyle = 'rgba(42, 44, 46, 0.78)';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 134, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(234, 179, 8, 0.72)';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 126, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 108, 0, Math.PI * 2);
  ctx.stroke();

  // Bold Helipad 'H' stencil in the center
  ctx.fillStyle = 'rgba(234, 179, 8, 0.68)';
  ctx.fillRect(size / 2 - 42, size / 2 - 52, 16, 104);
  ctx.fillRect(size / 2 + 26, size / 2 - 52, 16, 104);
  ctx.fillRect(size / 2 - 42, size / 2 - 8, 84, 16);

  // Stencil combat zone labels
  ctx.fillStyle = 'rgba(226, 232, 240, 0.42)';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LZ-ALPHA // VELDADEROS', size / 2, size / 2 + 86);
  ctx.fillText('SECTOR 01', 150, 110);
  ctx.fillText('SECTOR 02', size - 150, size - 110);

  // Cracks, rubble specks, and tire tracks
  ctx.strokeStyle = 'rgba(15, 16, 18, 0.52)';
  ctx.lineWidth = 2;
  for (let c = 0; c < 34; c++) {
    let cx = Math.random() * size;
    let cy = Math.random() * size;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (Math.random() - 0.5) * 44;
      cy += (Math.random() - 0.5) * 44;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(196, 176, 142, 0.14)'
        : i % 3 === 1
          ? 'rgba(15, 18, 22, 0.18)'
          : 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createDesertDirtTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#736552';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(92, 78, 60, 0.28)' : 'rgba(156, 138, 110, 0.22)';
    const w = 2 + Math.random() * 8;
    ctx.fillRect(Math.random() * size, Math.random() * size, w, w);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAniso;
  return tex;
}

function createContainerTexture(
  baseColor: string,
  stripeColor: string,
  code: string,
  maxAniso: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 256);

  // Corrugated steel vertical ribs
  for (let x = 0; x < 512; x += 16) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(x, 14, 5, 228);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
    ctx.fillRect(x + 8, 14, 6, 228);
  }

  // Heavy top and bottom structural rails
  ctx.fillStyle = 'rgba(15, 20, 24, 0.55)';
  ctx.fillRect(0, 0, 512, 18);
  ctx.fillRect(0, 238, 512, 18);

  // Grime & desert dust weathering near base
  const grime = ctx.createLinearGradient(0, 170, 0, 256);
  grime.addColorStop(0, 'rgba(122, 104, 78, 0)');
  grime.addColorStop(1, 'rgba(92, 78, 58, 0.65)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, 170, 512, 86);

  // Tactical military ID stripe & stencil code
  ctx.fillStyle = stripeColor;
  ctx.fillRect(28, 36, 150, 12);

  ctx.fillStyle = 'rgba(241, 245, 249, 0.86)';
  ctx.font = '800 50px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 30, 114);

  ctx.fillStyle = 'rgba(241, 245, 249, 0.52)';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('NATO SPEC // ARMORED CARGO', 32, 154);

  // Scratches & chipped metal
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(25, 25, 25, 0.22)' : 'rgba(220, 205, 185, 0.14)';
    ctx.fillRect(Math.random() * 512, Math.random() * 256, 4, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createConcreteWallTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Weathered military T-wall concrete
  ctx.fillStyle = '#8b857b';
  ctx.fillRect(0, 0, 512, 256);

  // Vertical precast concrete slab joints
  ctx.fillStyle = 'rgba(25, 24, 22, 0.45)';
  for (let x = 0; x < 512; x += 128) {
    ctx.fillRect(x, 0, 5, 256);
  }

  // Water/soot streaks from top edge
  for (let i = 0; i < 45; i++) {
    const sx = Math.random() * 512;
    const sh = 40 + Math.random() * 140;
    ctx.fillStyle = 'rgba(38, 35, 30, 0.18)';
    ctx.fillRect(sx, 0, 4 + Math.random() * 8, sh);
  }

  // Bottom dust wash
  const dust = ctx.createLinearGradient(0, 175, 0, 256);
  dust.addColorStop(0, 'rgba(115, 98, 76, 0)');
  dust.addColorStop(1, 'rgba(98, 84, 66, 0.72)');
  ctx.fillStyle = dust;
  ctx.fillRect(0, 175, 512, 81);

  // Subtle amber military perimeter hazard stripe
  ctx.fillStyle = 'rgba(217, 155, 38, 0.58)';
  ctx.fillRect(0, 198, 512, 10);

  // Bullet pockmarks & concrete pitting
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(28, 28, 28, 0.18)' : 'rgba(240, 232, 220, 0.12)';
    ctx.fillRect(Math.random() * 512, Math.random() * 256, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(5, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

function createBuildingFacadeTexture(
  baseHex: string,
  maxAniso: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 512);

  // Horizontal concrete floor slabs
  ctx.fillStyle = 'rgba(20, 22, 24, 0.32)';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(0, y, 256, 7);
  }

  // Dark blown-out / shaded apartment & office windows
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 4; col++) {
      const wx = 18 + col * 60;
      const wy = 18 + row * 64;
      ctx.fillStyle = '#181c22';
      ctx.fillRect(wx, wy, 38, 36);
      // Occasional warm faint interior ember/amber light
      if ((row * 7 + col * 3) % 11 === 0) {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
        ctx.fillRect(wx + 4, wy + 6, 30, 24);
      }
      // Concrete windowsill
      ctx.fillStyle = 'rgba(215, 206, 192, 0.35)';
      ctx.fillRect(wx - 2, wy + 36, 42, 4);
    }
  }

  // Blast scorching & weathering noise
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(18, 18, 20, 0.16)' : 'rgba(180, 165, 145, 0.12)';
    ctx.fillRect(Math.random() * 256, Math.random() * 512, 4, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createAmmoCrateTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Olive-drab NATO ordnance crate
  ctx.fillStyle = '#4a5539';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#38412b';
  for (let y = 0; y < 256; y += 64) {
    ctx.fillRect(0, y, 256, 7);
  }

  ctx.strokeStyle = '#2a3120';
  ctx.lineWidth = 20;
  ctx.strokeRect(10, 10, 236, 236);

  // Corner steel latch brackets
  ctx.fillStyle = '#1f2428';
  ctx.fillRect(0, 0, 34, 34);
  ctx.fillRect(222, 0, 34, 34);
  ctx.fillRect(0, 222, 34, 34);
  ctx.fillRect(222, 222, 34, 34);

  // Stenciled ordnance marking
  ctx.fillStyle = '#eab308';
  ctx.font = '800 30px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('5.56 NATO', 128, 114);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('TACTICAL SUPPLY', 128, 152);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createWarzoneSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Cinematic Call of Duty hazy desert-dusk combat sky
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#27384d'); // Deep tactical steel zenith
  grad.addColorStop(0.32, '#4c6175'); // Overcast dusty slate
  grad.addColorStop(0.52, '#8b8378'); // Haze band
  grad.addColorStop(0.64, '#bfa07d'); // Warm sunlit desert dust horizon
  grad.addColorStop(0.75, '#7e6e5c'); // Ground haze transition
  grad.addColorStop(1.0, '#4f463b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Soft golden low-hanging sun glow on the horizon
  const sunGrad = ctx.createRadialGradient(355, 134, 4, 355, 134, 92);
  sunGrad.addColorStop(0, 'rgba(255, 245, 214, 0.92)');
  sunGrad.addColorStop(0.28, 'rgba(251, 191, 112, 0.45)');
  sunGrad.addColorStop(1, 'rgba(251, 191, 112, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(250, 30, 210, 210);

  // High hazy desert cloud streaks & distant smoke bands
  for (let i = 0; i < 38; i++) {
    const cx = Math.random() * 512;
    const cy = 50 + Math.random() * 88;
    const w = 45 + Math.random() * 120;
    const h = 6 + Math.random() * 16;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(235, 212, 180, 0.14)'
        : 'rgba(42, 48, 56, 0.15)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- COMPOSITE TACTICAL PROP BUILDERS ---

function buildSandbagWall(
  countX: number,
  rows: number,
  sandbagMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const bagGeo = new THREE.BoxGeometry(0.62, 0.24, 0.36);
  for (let r = 0; r < rows; r++) {
    const cols = countX - (r % 2 === 1 ? 1 : 0);
    for (let c = 0; c < cols; c++) {
      const bag = new THREE.Mesh(bagGeo, sandbagMat);
      const x = (c - (cols - 1) / 2) * 0.6;
      const y = 0.12 + r * 0.22;
      const z = ((r + c) % 2 === 0 ? 1 : -1) * 0.03;
      bag.position.set(x, y, z);
      bag.rotation.y = ((r * 3 + c) % 5 - 2) * 0.035;
      bag.castShadow = true;
      bag.receiveShadow = true;
      g.add(bag);
    }
  }
  return g;
}

function buildJerseyBarrier(
  length: number,
  concreteMat: THREE.Material,
  stripeMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();

  // Sloped concrete highway/FOB Jersey barrier profile
  const shape = new THREE.Shape();
  shape.moveTo(-0.36, 0);
  shape.lineTo(0.36, 0);
  shape.lineTo(0.34, 0.24);
  shape.lineTo(0.16, 0.48);
  shape.lineTo(0.12, 1.12);
  shape.lineTo(-0.12, 1.12);
  shape.lineTo(-0.16, 0.48);
  shape.lineTo(-0.34, 0.24);
  shape.closePath();

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  extrude.translate(0, 0, -length / 2);

  const body = new THREE.Mesh(extrude, concreteMat);
  body.rotation.y = Math.PI / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Top amber tactical reflector marker
  const marker = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.22), stripeMat);
  marker.position.set(0, 1.16, 0);
  g.add(marker);

  return g;
}

function buildArmoredHumvee(
  armorMat: THREE.Material,
  darkMetalMat: THREE.Material,
  tireMat: THREE.Material,
  glassMat: THREE.Material,
): THREE.Group {
  const v = new THREE.Group();

  // 1. Lower armored chassis frame
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.56, 4.6), darkMetalMat);
  chassis.position.set(0, 0.68, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  v.add(chassis);

  // 2. Main desert-tan armored hull body
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.72, 4.45), armorMat);
  hull.position.set(0, 1.12, -0.04);
  hull.castShadow = true;
  hull.receiveShadow = true;
  v.add(hull);

  // 3. Sloped tactical hood + front brush guard & grille
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.22, 1.48), armorMat);
  hood.position.set(0, 1.54, 1.38);
  hood.rotation.x = 0.08;
  hood.castShadow = true;
  v.add(hood);

  const bullbar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.52, 0.2), darkMetalMat);
  bullbar.position.set(0, 1.05, 2.34);
  bullbar.castShadow = true;
  v.add(bullbar);

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });
  for (const hx of [-0.76, 0.76]) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 10), headlightMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(hx, 1.24, 2.26);
    v.add(lamp);
  }

  // 4. Armored troop cabin + ballistic glass windshield & side windows
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.88, 2.38), armorMat);
  cabin.position.set(0, 1.88, -0.35);
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  v.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.56, 0.12), glassMat);
  windshield.position.set(0, 1.92, 0.82);
  windshield.rotation.x = -0.22;
  v.add(windshield);

  const sideWindows = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.46, 1.85), glassMat);
  sideWindows.position.set(0, 1.92, -0.38);
  v.add(sideWindows);

  // 5. Roof-mounted armored gun turret cupola + heavy .50 cal barrel
  const turretRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.64, 0.24, 14),
    darkMetalMat,
  );
  turretRing.position.set(0, 2.42, -0.3);
  turretRing.castShadow = true;
  v.add(turretRing);

  const gunShield = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.52, 0.1), armorMat);
  gunShield.position.set(0, 2.66, 0.22);
  gunShield.castShadow = true;
  v.add(gunShield);

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.72), darkMetalMat);
  receiver.position.set(0, 2.72, 0.05);
  v.add(receiver);

  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.065, 1.35, 10),
    darkMetalMat,
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 2.74, 0.92);
  barrel.castShadow = true;
  v.add(barrel);

  // 6. Radio whip antenna
  const whip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.025, 2.1, 6),
    darkMetalMat,
  );
  whip.position.set(-0.98, 2.65, -2.05);
  v.add(whip);

  // 7. Four heavy off-road military wheels + steel hubs
  const wheelGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.44, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.48, 12);
  hubGeo.rotateZ(Math.PI / 2);

  const wheelPositions: [number, number, number][] = [
    [-1.18, 0.56, 1.48],
    [1.18, 0.56, 1.48],
    [-1.18, 0.56, -1.48],
    [1.18, 0.56, -1.48],
  ];
  for (const [wx, wy, wz] of wheelPositions) {
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.position.set(wx, wy, wz);
    tire.castShadow = true;
    tire.receiveShadow = true;
    v.add(tire);

    const hub = new THREE.Mesh(hubGeo, armorMat);
    hub.position.set(wx, wy, wz);
    v.add(hub);
  }

  return v;
}

function buildGunshipHelicopter(): GunshipRig {
  const root = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x2b3136,
    roughness: 0.48,
    metalness: 0.55,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.12,
    metalness: 0.85,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.4,
    metalness: 0.6,
  });

  // Fuselage
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.65, 6.2), hullMat);
  root.add(body);

  // Armored nose canopy
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.18, 2.5, 4), glassMat);
  nose.rotation.x = Math.PI / 2;
  nose.rotation.y = Math.PI / 4;
  nose.position.set(0, -0.1, 4.1);
  root.add(nose);

  // Stub weapon wings with rocket pods
  const wings = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.28, 1.3), hullMat);
  wings.position.set(0, 0.1, 0.4);
  root.add(wings);

  for (const px of [-2.4, 2.4]) {
    const pod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 1.65, 10),
      bladeMat,
    );
    pod.rotation.x = Math.PI / 2;
    pod.position.set(px, -0.22, 0.45);
    root.add(pod);
  }

  // Tail boom + vertical stabilizer
  const tailBoom = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.72, 6.4), hullMat);
  tailBoom.position.set(0, 0.32, -5.8);
  root.add(tailBoom);

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.2, 1.15), hullMat);
  fin.position.set(0, 1.05, -8.8);
  fin.rotation.x = -0.25;
  root.add(fin);

  // Aviation nav strobe lights
  const redLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 8, 8),
    new THREE.MeshBasicMaterial({color: 0xef4444}),
  );
  redLight.position.set(-3.1, 0.1, 0.4);
  root.add(redLight);

  const greenLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 8, 8),
    new THREE.MeshBasicMaterial({color: 0x22c55e}),
  );
  greenLight.position.set(3.1, 0.1, 0.4);
  root.add(greenLight);

  // Main 4-blade rotor
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 1.35, 0.2);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.85, 8), bladeMat);
  mast.position.y = -0.25;
  mainRotor.add(mast);

  const b1 = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.08, 0.42), bladeMat);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 11.6), bladeMat);
  mainRotor.add(b1, b2);
  root.add(mainRotor);

  // Tail rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.32, 1.45, -8.9);
  const tb1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 0.22), bladeMat);
  const tb2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 2.2), bladeMat);
  tailRotor.add(tb1, tb2);
  root.add(tailRotor);

  root.position.set(34, 24, 0);
  return {root, mainRotor, tailRotor};
}

function buildCzechHedgehog(metalMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const beamGeo = new THREE.BoxGeometry(0.14, 1.55, 0.14);
  const tilts: [number, number, number][] = [
    [0.62, 0.3, 0.55],
    [-0.62, 0.2, 0.55],
    [0.12, -0.4, -0.78],
  ];
  for (const [rx, ry, rz] of tilts) {
    const beam = new THREE.Mesh(beamGeo, metalMat);
    beam.position.y = 0.62;
    beam.rotation.set(rx, ry, rz);
    beam.castShadow = true;
    g.add(beam);
  }
  return g;
}

// --- MAIN ARENA BUILDER ---

export function buildSingleArena(maxAniso: number): ArenaBuildResult {
  const group = new THREE.Group();
  const obstacles: ArenaObstacle[] = [];
  const animatedFlags: THREE.Mesh[] = [];
  const smokePlumes: SmokePlume[] = [];

  // Shared PBR combat materials
  const desertTanMat = new THREE.MeshStandardMaterial({
    color: 0xa8926d,
    roughness: 0.72,
    metalness: 0.18,
  });
  const oliveDrabMat = new THREE.MeshStandardMaterial({
    color: 0x4b563c,
    roughness: 0.68,
    metalness: 0.25,
  });
  const darkGunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x262b31,
    roughness: 0.44,
    metalness: 0.68,
  });
  const rustedIronMat = new THREE.MeshStandardMaterial({
    color: 0x4c3b31,
    roughness: 0.78,
    metalness: 0.52,
  });
  const tireRubberMat = new THREE.MeshStandardMaterial({
    color: 0x191d22,
    roughness: 0.9,
    metalness: 0.06,
  });
  const ballisticGlassMat = new THREE.MeshStandardMaterial({
    color: 0x13202d,
    roughness: 0.14,
    metalness: 0.86,
  });
  const sandbagMat = new THREE.MeshStandardMaterial({
    color: 0x9b896a,
    roughness: 0.94,
    metalness: 0.02,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x87837a,
    roughness: 0.88,
    metalness: 0.05,
  });
  const hazardAmberMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
    roughness: 0.45,
  });

  // 1. Warzone Sky Dome (seamless desert-dusk horizon)
  const skyGeo = new THREE.SphereGeometry(135, 32, 20);
  const skyMat = new THREE.MeshBasicMaterial({
    map: createWarzoneSkyTexture(),
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  // 2. Vast Outer Arid Terrain (extends smoothly into horizon fog, zero floating void!)
  const outerDirt = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({
      map: createDesertDirtTexture(maxAniso),
      roughness: 0.95,
      metalness: 0.02,
    }),
  );
  outerDirt.rotation.x = -Math.PI / 2;
  outerDirt.position.y = -0.02;
  outerDirt.receiveShadow = true;
  group.add(outerDirt);

  // 3. Playable Urban Combat Asphalt & Helipad Plaza (52x52)
  const arenaSize = ARENA_HALF_W * 2 + 3;
  const plazaFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(arenaSize, arenaSize),
    new THREE.MeshStandardMaterial({
      map: createCombatPlazaTexture(maxAniso),
      roughness: 0.84,
      metalness: 0.06,
    }),
  );
  plazaFloor.rotation.x = -Math.PI / 2;
  plazaFloor.position.y = 0.01;
  plazaFloor.receiveShadow = true;
  group.add(plazaFloor);

  // 4. Military FOB Perimeter Blast Walls (T-Walls + HESCO bastions + razor-wire fence posts)
  const tWallTex = createConcreteWallTexture(maxAniso);
  const tWallMat = new THREE.MeshStandardMaterial({
    map: tWallTex,
    roughness: 0.88,
    metalness: 0.06,
  });
  const wallOffset = ARENA_HALF_W + 1.05;
  const wallHeight = 3.6;

  const perimSides: [number, number, number, number][] = [
    [0, -wallOffset, arenaSize, 0], // North
    [0, wallOffset, arenaSize, Math.PI], // South
    [-wallOffset, 0, arenaSize, Math.PI / 2], // West
    [wallOffset, 0, arenaSize, -Math.PI / 2], // East
  ];
  for (const [wx, wz, len, rotY] of perimSides) {
    const sideGroup = new THREE.Group();
    sideGroup.position.set(wx, 0, wz);
    sideGroup.rotation.y = rotY;

    // Reinforced precast concrete T-Wall barrier
    const wallMesh = new THREE.Mesh(
      new THREE.BoxGeometry(len, wallHeight, 0.85),
      tWallMat,
    );
    wallMesh.position.y = wallHeight / 2;
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    sideGroup.add(wallMesh);

    // Steel barbed-wire fence stanchions along top of blast wall
    for (let px = -22; px <= 22; px += 5.5) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 1.35, 0.14),
        darkGunmetalMat,
      );
      post.position.set(px, wallHeight + 0.62, 0);
      sideGroup.add(post);
    }

    // Horizontal razor-wire coil rails
    for (const wy of [wallHeight + 0.45, wallHeight + 0.95]) {
      const wire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, len - 2, 6),
        darkGunmetalMat,
      );
      wire.rotation.z = Math.PI / 2;
      wire.position.set(0, wy, 0);
      sideGroup.add(wire);
    }

    group.add(sideGroup);
  }

  // 4x Corner Military Guard Watchtowers & Radio Masts with fluttering tactical flags
  const towerCorners: [number, number, number][] = [
    [wallOffset + 2.2, -wallOffset - 2.2, -Math.PI / 4],
    [-wallOffset - 2.2, -wallOffset - 2.2, Math.PI / 4],
    [wallOffset + 2.2, wallOffset + 2.2, (-3 * Math.PI) / 4],
    [-wallOffset - 2.2, wallOffset + 2.2, (3 * Math.PI) / 4],
  ];
  const flagColors = [0xd97706, 0x3b82f6, 0xdc2626, 0x65a30d];

  towerCorners.forEach(([tx, tz, rotY], idx) => {
    const tower = new THREE.Group();
    tower.position.set(tx, 0, tz);
    tower.rotation.y = rotY;

    // 4 steel support stilts
    for (const sx of [-1.6, 1.6]) {
      for (const sz of [-1.6, 1.6]) {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 8.2, 0.32),
          darkGunmetalMat,
        );
        leg.position.set(sx, 4.1, sz);
        leg.castShadow = true;
        tower.add(leg);
      }
    }

    // Guard platform & armored parapet
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.35, 4.4), concreteMat);
    deck.position.y = 7.8;
    deck.castShadow = true;
    tower.add(deck);

    const parapet = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 1.25, 4.2),
      oliveDrabMat,
    );
    parapet.position.y = 8.55;
    tower.add(parapet);

    // Roof canopy
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.22, 4.8), darkGunmetalMat);
    roof.position.y = 10.7;
    tower.add(roof);

    // Radio mast + red aircraft warning beacon + fluttering flag
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.1, 4.8, 8),
      darkGunmetalMat,
    );
    mast.position.set(1.6, 13.0, 1.6);
    tower.add(mast);

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshBasicMaterial({color: 0xef4444}),
    );
    beacon.position.set(1.6, 15.5, 1.6);
    tower.add(beacon);

    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.15),
      new THREE.MeshStandardMaterial({
        color: flagColors[idx % flagColors.length],
        roughness: 0.72,
        side: THREE.DoubleSide,
      }),
    );
    flag.position.set(2.8, 14.3, 1.6);
    tower.add(flag);
    animatedFlags.push(flag);

    group.add(tower);
  });

  // 5. Surrounding War-Torn Urban Cityscape Silhouette (outside compound perimeter!)
  const facadeMats = [
    new THREE.MeshStandardMaterial({
      map: createBuildingFacadeTexture('#7a7267', maxAniso),
      roughness: 0.9,
      metalness: 0.04,
    }),
    new THREE.MeshStandardMaterial({
      map: createBuildingFacadeTexture('#686a6d', maxAniso),
      roughness: 0.88,
      metalness: 0.06,
    }),
    new THREE.MeshStandardMaterial({
      map: createBuildingFacadeTexture('#8c7b66', maxAniso),
      roughness: 0.9,
      metalness: 0.04,
    }),
  ];

  // Ring of urban blocks, bombed-out towers, radar arrays & desert ridges outside the FOB
  const skylineSpecs: [number, number, number, number, number, number][] = [
    // [x, z, width, height, depth, matIdx]
    [-26, -42, 16, 22, 12, 0],
    [-4, -46, 18, 28, 14, 1],
    [22, -44, 15, 19, 12, 2],
    [44, -22, 14, 24, 16, 0],
    [46, 4, 13, 18, 18, 2],
    [42, 28, 16, 26, 14, 1],
    [20, 46, 18, 21, 13, 0],
    [-6, 48, 16, 30, 14, 1],
    [-28, 44, 15, 18, 12, 2],
    [-46, 22, 14, 25, 16, 1],
    [-48, -4, 14, 20, 17, 0],
    [-44, -28, 15, 27, 14, 2],
    // Secondary distant skyline towers for deep parallax
    [-58, -62, 22, 38, 18, 1],
    [12, -68, 24, 42, 18, 0],
    [64, -48, 20, 35, 18, 2],
    [66, 36, 22, 34, 18, 1],
    [-56, 62, 24, 36, 18, 0],
  ];

  for (const [bx, bz, bw, bh, bd, matIdx] of skylineSpecs) {
    const bldg = new THREE.Group();
    bldg.position.set(bx, 0, bz);

    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      facadeMats[matIdx % facadeMats.length],
    );
    tower.position.y = bh / 2;
    bldg.add(tower);

    // Rooftop parapet trim + mechanical box / antenna
    const roofRim = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.5, 0.9, bd + 0.5),
      concreteMat,
    );
    roofRim.position.y = bh + 0.35;
    bldg.add(roofRim);

    const hvac = new THREE.Mesh(
      new THREE.BoxGeometry(bw * 0.3, 1.8, bd * 0.3),
      darkGunmetalMat,
    );
    hvac.position.set(bw * 0.18, bh + 1.1, -bd * 0.12);
    bldg.add(hvac);

    group.add(bldg);
  }

  // Rising distant smoke plumes from outer warzone sectors (subtle cinematic atmosphere)
  const smokeMat = new THREE.MeshBasicMaterial({
    color: 0x2a2927,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const smokeGeo = new THREE.DodecahedronGeometry(3.2, 1);
  const smokeOrigins: [number, number][] = [
    [-34, -36],
    [38, -32],
    [36, 38],
  ];
  smokeOrigins.forEach(([sx, sz], idx) => {
    for (let p = 0; p < 5; p++) {
      const puff = new THREE.Mesh(smokeGeo, smokeMat);
      const baseY = 5 + p * 4.5;
      puff.position.set(sx + p * 1.1, baseY, sz - p * 0.6);
      puff.scale.setScalar(0.85 + p * 0.35);
      group.add(puff);
      smokePlumes.push({
        mesh: puff,
        baseY,
        phase: idx * 2.1 + p * 1.25,
        speed: 0.65 + (p % 3) * 0.15,
      });
    }
  });

  // 6. INNER DIAGONAL COVER: 4x Military ISO Shipping Containers + Sandbag Emplacements
  // (Classic COD Shipment / Shoot House angled CQB sightlines!)
  const containerSpecs: [number, number, number, string, string, string][] = [
    [9.5, 9.5, Math.PI / 4, '#47523a', '#eab308', 'TF-141'],
    [-9.5, 9.5, -Math.PI / 4, '#7d694f', '#dc2626', 'BRAVO-6'],
    [9.5, -9.5, -Math.PI / 4, '#3c4a57', '#f59e0b', 'ALPHA-2'],
    [-9.5, -9.5, Math.PI / 4, '#6b3a30', '#e2e8f0', 'OP-04'],
  ];

  for (const [cx, cz, rotY, baseCol, stripeCol, code] of containerSpecs) {
    const unit = new THREE.Group();
    unit.position.set(cx, 0, cz);
    unit.rotation.y = rotY;

    const cMat = new THREE.MeshStandardMaterial({
      map: createContainerTexture(baseCol, stripeCol, code, maxAniso),
      roughness: 0.56,
      metalness: 0.42,
    });

    // Main 20ft-style armored steel shipping container
    const box = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.75, 2.15), cMat);
    box.position.y = 1.375;
    box.castShadow = true;
    box.receiveShadow = true;
    unit.add(box);

    // Steel corner castings & vertical door lock bars
    for (const lx of [-2.38, 2.38]) {
      for (const lz of [-1.05, 1.05]) {
        const corner = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 2.8, 0.18),
          darkGunmetalMat,
        );
        corner.position.set(lx, 1.4, lz);
        unit.add(corner);
      }
    }

    // Tactical sandbag firing shelf nestled on the front flank
    const bags = buildSandbagWall(5, 3, sandbagMat);
    bags.position.set(0, 0, 1.38);
    unit.add(bags);

    group.add(unit);
    obstacles.push({x: cx, z: cz, radius: 2.5, height: 2.85, kind: 'container'});
  }

  // 7. CARDINAL MID-OUTER COVER:
  // 2x Armored Tactical Humvees (North & South) + 2x Concrete Jersey Barrier Checkpoints (East & West)
  const humveeCoords: [number, number, number][] = [
    [0, 15.5, Math.PI / 2 + 0.18],
    [0, -15.5, -Math.PI / 2 + 0.15],
  ];
  for (const [vx, vz, rotY] of humveeCoords) {
    const humvee = buildArmoredHumvee(
      desertTanMat,
      darkGunmetalMat,
      tireRubberMat,
      ballisticGlassMat,
    );
    humvee.position.set(vx, 0, vz);
    humvee.rotation.y = rotY;
    group.add(humvee);
    obstacles.push({x: vx, z: vz, radius: 2.15, height: 2.35, kind: 'vehicle'});
  }

  const checkpointCoords: [number, number, number][] = [
    [15.5, 0, Math.PI / 2],
    [-15.5, 0, -Math.PI / 2],
  ];
  for (const [bx, bz, rotY] of checkpointCoords) {
    const cp = new THREE.Group();
    cp.position.set(bx, 0, bz);
    cp.rotation.y = rotY;

    // Pair of heavy concrete Jersey barriers
    const jb1 = buildJerseyBarrier(2.6, concreteMat, hazardAmberMat);
    jb1.position.set(-1.35, 0, 0);
    cp.add(jb1);

    const jb2 = buildJerseyBarrier(2.6, concreteMat, hazardAmberMat);
    jb2.position.set(1.35, 0, 0.2);
    jb2.rotation.y = -0.18;
    cp.add(jb2);

    // Stacked sandbags behind barrier + Czech hedgehog anti-tank obstacle
    const bags = buildSandbagWall(4, 4, sandbagMat);
    bags.position.set(0, 0, -0.75);
    cp.add(bags);

    const hedgehog = buildCzechHedgehog(rustedIronMat);
    hedgehog.position.set(-2.3, 0, 0.85);
    cp.add(hedgehog);

    group.add(cp);
    obstacles.push({x: bx, z: bz, radius: 2.0, height: 1.55, kind: 'barrier'});
  }

  // 8. OUTER CORNER COVER: 4x Military Field Munitions & Fuel Depots
  const ammoCrateMat = new THREE.MeshStandardMaterial({
    map: createAmmoCrateTexture(maxAniso),
    roughness: 0.72,
    metalness: 0.14,
  });
  const hazardDrumMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.42,
    metalness: 0.56,
  });
  const depotCoords: [number, number, number][] = [
    [16.5, 16.5, -Math.PI / 4],
    [-16.5, 16.5, Math.PI / 4],
    [16.5, -16.5, (-3 * Math.PI) / 4],
    [-16.5, -16.5, (3 * Math.PI) / 4],
  ];

  depotCoords.forEach(([dx, dz, rotY]) => {
    const depot = new THREE.Group();
    depot.position.set(dx, 0, dz);
    depot.rotation.y = rotY;

    // Armored NATO ordnance crate
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.25, 1.25), ammoCrateMat);
    crate.position.set(-0.55, 0.625, 0.2);
    crate.castShadow = true;
    crate.receiveShadow = true;
    depot.add(crate);

    // Pair of military fuel drums (olive & hazard red)
    const drumPositions: [number, number, boolean][] = [
      [0.72, 0.35, true],
      [0.25, -0.78, false],
    ];
    for (const [fx, fz, isRed] of drumPositions) {
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 1.48, 14),
        isRed ? hazardDrumMat : oliveDrabMat,
      );
      drum.position.set(fx, 0.74, fz);
      drum.castShadow = true;
      drum.receiveShadow = true;
      depot.add(drum);

      for (const ry of [0.42, 1.06]) {
        const rib = new THREE.Mesh(
          new THREE.TorusGeometry(0.49, 0.035, 6, 14),
          darkGunmetalMat,
        );
        rib.rotation.x = Math.PI / 2;
        rib.position.set(fx, ry, fz);
        depot.add(rib);
      }
    }

    // Low protective sandbag wrap
    const bags = buildSandbagWall(4, 2, sandbagMat);
    bags.position.set(0, 0, 1.1);
    depot.add(bags);

    group.add(depot);
    obstacles.push({x: dx, z: dz, radius: 1.75, height: 1.65, kind: 'depot'});
  });

  // 9. CENTRAL HELIPAD COMBAT COVER: 2x Low Tactical Concrete Barrier & Ammo Stacks
  // (Allows fast COD mid-lane peeking & cross-plaza firefights!)
  const midCoverSpecs: [number, number, number][] = [
    [0, 5.2, 0.1],
    [0, -5.2, -0.1],
  ];
  for (const [mx, mz, rot] of midCoverSpecs) {
    const stack = new THREE.Group();
    stack.position.set(mx, 0, mz);
    stack.rotation.y = rot;

    const jb = buildJerseyBarrier(2.8, concreteMat, hazardAmberMat);
    stack.add(jb);

    const supplyBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.95, 0.95),
      ammoCrateMat,
    );
    supplyBox.position.set(0.45, 0.475, -0.78);
    supplyBox.rotation.y = 0.25;
    supplyBox.castShadow = true;
    supplyBox.receiveShadow = true;
    stack.add(supplyBox);

    group.add(stack);
    obstacles.push({x: mx, z: mz, radius: 1.5, height: 1.25, kind: 'crate'});
  }

  // 10. Overhead Orbiting Combat Gunship Helicopter
  const gunship = buildGunshipHelicopter();
  group.add(gunship.root);

  // Spawn points safely along clear tactical combat lanes
  const spawnPoints: THREE.Vector3[] = [
    new THREE.Vector3(0, 0, 21),
    new THREE.Vector3(0, 0, -21),
    new THREE.Vector3(21, 0, 0),
    new THREE.Vector3(-21, 0, 0),
    new THREE.Vector3(19, 0, 10),
    new THREE.Vector3(-19, 0, -10),
    new THREE.Vector3(19, 0, -10),
    new THREE.Vector3(-19, 0, 10),
  ];

  // Combat med-kit pickup locations
  const pickupSpots: THREE.Vector3[] = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(8.5, 0, 0),
    new THREE.Vector3(-8.5, 0, 0),
    new THREE.Vector3(0, 0, 10.5),
    new THREE.Vector3(0, 0, -10.5),
  ];

  return {
    group,
    obstacles,
    spawnPoints,
    pickupSpots,
    animatedFlags,
    gunship,
    smokePlumes,
    animatedOrbitals: [],
    lighting: {
      background: 0x9b8a77,
      fogColor: 0x9b8a77,
      fogDensity: 0.0088,
      exposure: 1.08,
      hemiSky: 0xa3bdd6,
      hemiGround: 0x5c4c3a,
      hemiIntensity: 0.96,
      keyColor: 0xffdfba,
      keyIntensity: 2.25,
      keyPos: [24, 32, 18],
      rimColor: 0x8bb0cf,
      rimIntensity: 0.72,
      rimPos: [-22, 18, -20],
      gameoverOrbitRadius: 21,
      gameoverOrbitY: 11.5,
    },
  };
}

export function buildArenaByScene(
  sceneId: SceneId,
  maxAniso: number,
): ArenaBuildResult {
  switch (sceneId) {
    case 'airsoft':
      return buildAirsoftArena(maxAniso);
    case 'restaurant':
      return buildRestaurantArena(maxAniso);
    case 'paintball':
      return buildPaintballArena(maxAniso);
    case 'space':
      return buildSpaceArena(maxAniso);
    case 'combat':
    default:
      return buildSingleArena(maxAniso);
  }
}

export function disposeArenaGroup(group: THREE.Group): void {
  const seenGeos = new Set<THREE.BufferGeometry>();
  const seenMats = new Set<THREE.Material>();
  const seenTex = new Set<THREE.Texture>();

  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !seenGeos.has(mesh.geometry)) {
      seenGeos.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    const mats = Array.isArray(mesh.material)
      ? mesh.material
      : mesh.material
        ? [mesh.material]
        : [];
    for (const m of mats) {
      if (seenMats.has(m)) continue;
      seenMats.add(m);
      const std = m as THREE.MeshStandardMaterial;
      if (std.map && !seenTex.has(std.map)) {
        seenTex.add(std.map);
        std.map.dispose();
      }
      m.dispose();
    }
  });
}
