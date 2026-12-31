import * as THREE from 'three';
import {
  ARENA_HALF_D,
  ARENA_HALF_W,
  type ArenaBuildResult,
  type ArenaObstacle,
} from './arena';

// ============================================================================
// 1. INDOOR AIRSOFT WAREHOUSE (Original CQB Arena)
// ============================================================================

function createAirsoftFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.lineWidth = 4;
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

  ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
  ctx.lineWidth = 10;
  ctx.strokeRect(56, 56, size - 112, size - 112);

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.38)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 148, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(37, 99, 235, 0.22)';
  ctx.fillRect(72, 72, 220, 110);
  ctx.fillStyle = 'rgba(234, 88, 12, 0.22)';
  ctx.fillRect(size - 292, size - 182, 220, 110);

  ctx.fillStyle = 'rgba(248, 250, 252, 0.42)';
  ctx.font = '800 44px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CQB ZONE A', 182, 128);
  ctx.fillText('CQB ZONE B', size - 182, size - 126);
  ctx.fillText('VELDADEROS ARENA', size / 2, size / 2);

  for (let i = 0; i < 2800; i++) {
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.14)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 4, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createPlywoodBunkerTexture(
  label: string,
  maxAniso: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c89b63';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = 'rgba(120, 74, 30, 0.18)';
  for (let y = 0; y < 256; y += 12) {
    ctx.fillRect(0, y, 512, 4);
  }

  ctx.strokeStyle = '#6b4220';
  ctx.lineWidth = 20;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.save();
  ctx.beginPath();
  ctx.rect(20, 198, 472, 38);
  ctx.clip();
  ctx.fillStyle = '#facc15';
  ctx.fillRect(20, 198, 472, 38);
  ctx.fillStyle = '#0f172a';
  for (let x = -40; x < 540; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, 198);
    ctx.lineTo(x + 22, 198);
    ctx.lineTo(x + 4, 236);
    ctx.lineTo(x - 18, 236);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = '#1e293b';
  ctx.font = '800 62px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 108);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createCorrugatedWallTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 512);

  for (let x = 0; x < 512; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, 0, 8, 512);
  }

  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 350, 512, 162);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 342, 512, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

function createAirsoftCrateTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#8d643b';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#6f4c2b';
  for (let y = 0; y < 256; y += 64) {
    ctx.fillRect(0, y, 256, 6);
  }

  ctx.strokeStyle = '#4a3119';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, 234, 234);

  ctx.beginPath();
  ctx.moveTo(24, 24);
  ctx.lineTo(232, 232);
  ctx.moveTo(232, 24);
  ctx.lineTo(24, 232);
  ctx.lineWidth = 16;
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BB-6MM', 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function buildAirsoftArena(maxAniso: number): ArenaBuildResult {
  const group = new THREE.Group();
  const obstacles: ArenaObstacle[] = [];
  const animatedFlags: THREE.Mesh[] = [];

  const arenaSize = ARENA_HALF_W * 2 + 2;

  // Floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(arenaSize, arenaSize),
    new THREE.MeshStandardMaterial({
      map: createAirsoftFloorTexture(maxAniso),
      roughness: 0.72,
      metalness: 0.08,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Enclosed Warehouse Perimeter Walls
  const wallMat = new THREE.MeshStandardMaterial({
    map: createCorrugatedWallTexture(maxAniso),
    roughness: 0.65,
    metalness: 0.35,
  });
  const wallH = 16.5;
  const wallOffset = ARENA_HALF_W + 1.0;

  const wallConfigs: [number, number, number][] = [
    [0, -wallOffset, 0],
    [0, wallOffset, Math.PI],
    [-wallOffset, 0, Math.PI / 2],
    [wallOffset, 0, -Math.PI / 2],
  ];
  for (const [wx, wz, rotY] of wallConfigs) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(arenaSize, wallH), wallMat);
    wall.position.set(wx, wallH / 2, wz);
    wall.rotation.y = rotY;
    wall.receiveShadow = true;
    group.add(wall);
  }

  // Ceiling + industrial roof beams + glowing high-bay LED panels
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(arenaSize, arenaSize),
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.9,
      metalness: 0.2,
    }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = wallH;
  group.add(ceiling);

  const trussMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.55,
    metalness: 0.6,
  });
  const lampHousingMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.5,
    metalness: 0.5,
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xfffbeb,
    emissiveIntensity: 1.6,
    roughness: 0.1,
  });

  for (const bz of [-30, -15, 0, 15, 30]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(arenaSize, 0.75, 0.65), trussMat);
    beam.position.set(0, wallH - 0.6, bz);
    group.add(beam);

    for (const lx of [-26, 0, 26]) {
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.28, 1.15), lampHousingMat);
      fixture.position.set(lx, wallH - 1.05, bz);
      group.add(fixture);

      const led = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.88), lampGlowMat);
      led.rotation.x = Math.PI / 2;
      led.position.set(lx, wallH - 1.2, bz);
      group.add(led);
    }
  }

  // Structural corner steel I-columns
  for (const sx of [-wallOffset + 0.5, wallOffset - 0.5]) {
    for (const sz of [-wallOffset + 0.5, -18, 0, 18, wallOffset - 0.5]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.1, wallH, 1.1), trussMat);
      col.position.set(sx, wallH / 2, sz);
      col.castShadow = true;
      group.add(col);
    }
  }

  // Hanging CQB banners
  const bannerColors = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981];
  for (let i = 0; i < 4; i++) {
    const bx = (i - 1.5) * 18;
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 2.0),
      new THREE.MeshStandardMaterial({
        color: bannerColors[i],
        roughness: 0.65,
        side: THREE.DoubleSide,
      }),
    );
    banner.position.set(bx, wallH - 3.0, -wallOffset + 0.8);
    group.add(banner);
    animatedFlags.push(banner);
  }

  // CQB Plywood Bunker Walls
  const bunkerSpecs: [number, number, number, string][] = [
    [15.5, 15.5, Math.PI / 4, 'CQB 01'],
    [-15.5, 15.5, -Math.PI / 4, 'CQB 02'],
    [15.5, -15.5, -Math.PI / 4, 'CQB 03'],
    [-15.5, -15.5, Math.PI / 4, 'CQB 04'],
  ];
  const timberPostMat = new THREE.MeshStandardMaterial({
    color: 0x5c3a1e,
    roughness: 0.85,
  });

  for (const [bx, bz, rotY, label] of bunkerSpecs) {
    const bunker = new THREE.Group();
    bunker.position.set(bx, 0, bz);
    bunker.rotation.y = rotY;

    const plyMat = new THREE.MeshStandardMaterial({
      map: createPlywoodBunkerTexture(label, maxAniso),
      roughness: 0.78,
      metalness: 0.04,
    });

    const panel = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.75, 0.36), plyMat);
    panel.position.y = 1.375;
    panel.castShadow = true;
    panel.receiveShadow = true;
    bunker.add(panel);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.75, 2.1), plyMat);
    wing.position.set(2.02, 1.375, 0.9);
    wing.castShadow = true;
    wing.receiveShadow = true;
    bunker.add(wing);

    for (const px of [-2.05, 0, 2.05]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.95, 0.48), timberPostMat);
      post.position.set(px, 1.475, 0);
      post.castShadow = true;
      bunker.add(post);
    }

    group.add(bunker);
    obstacles.push({x: bx, z: bz, radius: 2.35, height: 2.85, kind: 'bunker'});
  }

  // Stacked Rubber Tire Barricades
  const tireRubberMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.88,
    metalness: 0.08,
  });
  const tireCoords: [number, number][] = [
    [0, 25.5],
    [0, -25.5],
    [25.5, 0],
    [-25.5, 0],
  ];
  for (const [tx, tz] of tireCoords) {
    const stack = new THREE.Group();
    stack.position.set(tx, 0, tz);
    const offsets: [number, number, number][] = [
      [-0.75, 0.28, 0.2],
      [0.75, 0.28, -0.15],
      [0, 0.28, -0.85],
      [-0.65, 0.84, 0.15],
      [0.65, 0.84, -0.1],
      [0, 1.4, 0.05],
    ];
    for (const [ox, oy, oz] of offsets) {
      const tire = new THREE.Mesh(
        new THREE.TorusGeometry(0.62, 0.26, 10, 18),
        tireRubberMat,
      );
      tire.rotation.x = Math.PI / 2;
      tire.position.set(ox, oy, oz);
      tire.castShadow = true;
      tire.receiveShadow = true;
      stack.add(tire);
    }
    group.add(stack);
    obstacles.push({x: tx, z: tz, radius: 1.85, height: 1.85, kind: 'tires'});
  }

  // Oil Drum Clusters
  const barrelColors = [0xea580c, 0x2563eb, 0x4d7c0f, 0xdc2626];
  const barrelCoords: [number, number][] = [
    [28.5, 28.5],
    [-28.5, 28.5],
    [28.5, -28.5],
    [-28.5, -28.5],
  ];
  barrelCoords.forEach(([bx, bz], idx) => {
    const cluster = new THREE.Group();
    cluster.position.set(bx, 0, bz);

    const matMain = new THREE.MeshStandardMaterial({
      color: barrelColors[idx % barrelColors.length],
      roughness: 0.36,
      metalness: 0.55,
    });
    const matDark = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.42,
      metalness: 0.65,
    });

    const drumPos: [number, number, number][] = [
      [-0.65, 0.85, 0.35],
      [0.65, 0.85, 0.35],
      [0, 0.85, -0.7],
    ];
    drumPos.forEach(([dx, dy, dz], j) => {
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.58, 0.58, 1.7, 16),
        j === 2 ? matDark : matMain,
      );
      drum.position.set(dx, dy, dz);
      drum.castShadow = true;
      drum.receiveShadow = true;
      cluster.add(drum);

      for (const ry of [0.5, 1.2]) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.59, 0.04, 6, 16), matDark);
        rib.rotation.x = Math.PI / 2;
        rib.position.set(dx, ry, dz);
        cluster.add(rib);
      }
    });

    group.add(cluster);
    obstacles.push({x: bx, z: bz, radius: 1.7, height: 1.9, kind: 'barrel'});
  });

  // Central BB Crates
  const crateMat = new THREE.MeshStandardMaterial({
    map: createAirsoftCrateTexture(maxAniso),
    roughness: 0.78,
    metalness: 0.04,
  });
  for (const [cx, cz, rot] of [
    [0, 8.8, 0.12],
    [0, -8.8, -0.15],
    [11.0, 0, Math.PI / 2 + 0.1],
    [-11.0, 0, -Math.PI / 2 - 0.1],
  ] as [number, number, number][]) {
    const stack = new THREE.Group();
    stack.position.set(cx, 0, cz);
    stack.rotation.y = rot;

    const c1 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.55, 1.55), crateMat);
    c1.position.set(0, 0.775, 0);
    c1.castShadow = true;
    c1.receiveShadow = true;
    stack.add(c1);

    const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.1, 1.15), crateMat);
    c2.position.set(0.35, 2.08, 0);
    c2.rotation.y = 0.22;
    c2.castShadow = true;
    stack.add(c2);

    group.add(stack);
    obstacles.push({x: cx, z: cz, radius: 1.45, height: 2.6, kind: 'crate'});
  }

  return {
    group,
    obstacles,
    spawnPoints: defaultSpawnPoints(),
    pickupSpots: defaultPickupSpots(),
    animatedFlags,
    gunship: null,
    smokePlumes: [],
    animatedOrbitals: [],
    lighting: {
      background: 0x1e293b,
      fogColor: 0x1e293b,
      fogDensity: 0.0062,
      exposure: 1.12,
      hemiSky: 0xe2e8f0,
      hemiGround: 0x334155,
      hemiIntensity: 1.05,
      keyColor: 0xfffbeb,
      keyIntensity: 1.85,
      keyPos: [16, 32, 18],
      rimColor: 0x93c5fd,
      rimIntensity: 0.85,
      rimPos: [-22, 22, -22],
      gameoverOrbitRadius: 28,
      gameoverOrbitY: 12.2,
    },
  };
}

// ============================================================================
// 2. GRAND BISTRO RESTAURANT ARENA
// ============================================================================

function createBistroFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Classic Parisian/Spanish grand bistro marble checkerboard tiles
  const tile = 64;
  for (let y = 0; y < size; y += tile) {
    for (let x = 0; x < size; x += tile) {
      const dark = ((x / tile + y / tile) & 1) === 1;
      ctx.fillStyle = dark ? '#2a221e' : '#e6d8c3';
      ctx.fillRect(x, y, tile, tile);

      // Subtle marble veining
      ctx.strokeStyle = dark
        ? 'rgba(255, 240, 220, 0.06)'
        : 'rgba(90, 65, 45, 0.08)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 8, y + tile * 0.3);
      ctx.lineTo(x + tile - 8, y + tile * 0.72);
      ctx.stroke();
    }
  }

  // Warm gold & burgundy inlaid dining hall border runner
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 26;
  ctx.strokeRect(72, 72, size - 144, size - 144);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 6;
  ctx.strokeRect(90, 90, size - 180, size - 180);

  // Center circular burgundy & gold medallion rug
  ctx.fillStyle = '#6b161d';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 146, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 134, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(254, 243, 199, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 118, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#fef3c7';
  ctx.font = '800 36px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('RESTAURANTE', size / 2, size / 2 - 20);
  ctx.fillStyle = '#facc15';
  ctx.font = '800 32px "Bricolage Grotesque", sans-serif';
  ctx.fillText('VELDADEROS', size / 2, size / 2 + 22);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createBistroWallTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm plaster upper wall
  ctx.fillStyle = '#d9c5a7';
  ctx.fillRect(0, 0, 512, 320);

  // Subtle vertical striped damask wallpaper accent
  ctx.fillStyle = 'rgba(139, 92, 46, 0.09)';
  for (let x = 0; x < 512; x += 32) {
    ctx.fillRect(x, 0, 14, 320);
  }

  // Dark mahogany wood wainscoting on lower wall
  ctx.fillStyle = '#4a2515';
  ctx.fillRect(0, 320, 512, 192);
  ctx.fillStyle = '#c89b3c';
  ctx.fillRect(0, 314, 512, 10);

  // Carved wood wainscoting panels
  ctx.strokeStyle = '#2d140a';
  ctx.lineWidth = 8;
  for (let x = 18; x < 500; x += 124) {
    ctx.strokeRect(x, 344, 96, 136);
  }

  // Framed bistro painting on upper wall
  ctx.fillStyle = '#b45309';
  ctx.fillRect(156, 76, 200, 152);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(168, 88, 176, 128);
  // Warm abstract wine/sunset artwork inside frame
  const artGrad = ctx.createLinearGradient(168, 88, 344, 216);
  artGrad.addColorStop(0, '#991b1b');
  artGrad.addColorStop(0.55, '#d97706');
  artGrad.addColorStop(1, '#451a03');
  ctx.fillStyle = artGrad;
  ctx.fillRect(172, 92, 168, 120);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(5, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

export function buildRestaurantArena(maxAniso: number): ArenaBuildResult {
  const group = new THREE.Group();
  const obstacles: ArenaObstacle[] = [];
  const animatedFlags: THREE.Mesh[] = [];

  const arenaSize = ARENA_HALF_W * 2 + 2;
  const wallH = 15.5;
  const wallOffset = ARENA_HALF_W + 1.0;

  // Shared restaurant materials
  const walnutWoodMat = new THREE.MeshStandardMaterial({
    color: 0x4b2615,
    roughness: 0.52,
    metalness: 0.08,
  });
  const oakWoodMat = new THREE.MeshStandardMaterial({
    color: 0x8a542c,
    roughness: 0.58,
    metalness: 0.06,
  });
  const velvetRedMat = new THREE.MeshStandardMaterial({
    color: 0x881337,
    roughness: 0.85,
    metalness: 0.04,
  });
  const linenWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8f4ec,
    roughness: 0.86,
    metalness: 0.02,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a345,
    roughness: 0.24,
    metalness: 0.88,
  });
  const marbleTopMat = new THREE.MeshStandardMaterial({
    color: 0xe7e2d9,
    roughness: 0.22,
    metalness: 0.12,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.2,
    metalness: 0.9,
  });
  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.45,
    roughness: 0.15,
  });
  const wineGreenMat = new THREE.MeshStandardMaterial({
    color: 0x14532d,
    roughness: 0.18,
    metalness: 0.25,
  });
  const wineRedMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    roughness: 0.22,
    metalness: 0.2,
  });

  // 1. Checkered Marble Bistro Floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(arenaSize, arenaSize),
    new THREE.MeshStandardMaterial({
      map: createBistroFloorTexture(maxAniso),
      roughness: 0.42,
      metalness: 0.1,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // 2. Dining Hall Perimeter Walls + Wainscoting
  const wallMat = new THREE.MeshStandardMaterial({
    map: createBistroWallTexture(maxAniso),
    roughness: 0.72,
    metalness: 0.05,
  });
  const wallConfigs: [number, number, number][] = [
    [0, -wallOffset, 0],
    [0, wallOffset, Math.PI],
    [-wallOffset, 0, Math.PI / 2],
    [wallOffset, 0, -Math.PI / 2],
  ];
  for (const [wx, wz, rotY] of wallConfigs) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(arenaSize, wallH), wallMat);
    wall.position.set(wx, wallH / 2, wz);
    wall.rotation.y = rotY;
    wall.receiveShadow = true;
    group.add(wall);
  }

  // Coffered Wood Ceiling + Hanging Warm Brass Chandeliers!
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(arenaSize, arenaSize),
    new THREE.MeshStandardMaterial({
      color: 0x2b1810,
      roughness: 0.85,
    }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = wallH;
  group.add(ceiling);

  for (const bz of [-30, -15, 0, 15, 30]) {
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(arenaSize, 0.55, 0.55),
      walnutWoodMat,
    );
    beam.position.set(0, wallH - 0.3, bz);
    group.add(beam);
  }

  // 9 ornate hanging bistro pendant chandeliers
  for (const cx of [-24, 0, 24]) {
    for (const cz of [-24, 0, 24]) {
      const ch = new THREE.Group();
      ch.position.set(cx, wallH - 2.1, cz);

      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8),
        brassMat,
      );
      rod.position.y = 1.0;
      ch.add(rod);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.08, 8, 18), brassMat);
      ring.rotation.x = Math.PI / 2;
      ch.add(ring);

      for (let b = 0; b < 4; b++) {
        const a = (b / 4) * Math.PI * 2;
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), warmGlowMat);
        globe.position.set(Math.cos(a) * 1.25, 0.16, Math.sin(a) * 1.25);
        ch.add(globe);
      }
      group.add(ch);
    }
  }

  // Decorative hanging velvet bistro menu drapes along North wall
  const drapeColors = [0x991b1b, 0xb45309, 0x991b1b, 0xb45309];
  for (let i = 0; i < 4; i++) {
    const drape = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 2.8),
      new THREE.MeshStandardMaterial({
        color: drapeColors[i],
        roughness: 0.78,
        side: THREE.DoubleSide,
      }),
    );
    drape.position.set((i - 1.5) * 18, wallH - 3.2, -wallOffset + 0.65);
    group.add(drape);
    animatedFlags.push(drape);
  }

  // 3. INNER DIAGONAL COVER: 4x Plush Burgundy Velvet Dining Booths + Brass Partitions
  const boothSpecs: [number, number, number][] = [
    [15.5, 15.5, Math.PI / 4],
    [-15.5, 15.5, -Math.PI / 4],
    [15.5, -15.5, -Math.PI / 4],
    [-15.5, -15.5, Math.PI / 4],
  ];
  for (const [bx, bz, rotY] of boothSpecs) {
    const booth = new THREE.Group();
    booth.position.set(bx, 0, bz);
    booth.rotation.y = rotY;

    // Tall mahogany & brass privacy divider backrest
    const divider = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 2.35, 0.34),
      walnutWoodMat,
    );
    divider.position.set(0, 1.175, 0);
    divider.castShadow = true;
    divider.receiveShadow = true;
    booth.add(divider);

    const brassRail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 4.4, 8),
      brassMat,
    );
    brassRail.rotation.z = Math.PI / 2;
    brassRail.position.set(0, 2.52, 0);
    booth.add(brassRail);

    // Velvet padded seats on both sides
    for (const side of [-1, 1]) {
      const seat = new THREE.Mesh(
        new THREE.BoxGeometry(4.1, 0.56, 0.92),
        velvetRedMat,
      );
      seat.position.set(0, 0.38, side * 0.62);
      seat.castShadow = true;
      seat.receiveShadow = true;
      booth.add(seat);

      const backPad = new THREE.Mesh(
        new THREE.BoxGeometry(4.1, 1.1, 0.22),
        velvetRedMat,
      );
      backPad.position.set(0, 1.1, side * 0.24);
      booth.add(backPad);
    }

    // Bistro table with glowing brass candle lamp in front of booth
    const tableBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.35, 0.95, 10),
      brassMat,
    );
    tableBase.position.set(0, 0.48, 1.55);
    booth.add(tableBase);

    const tableTop = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.14, 1.15),
      linenWhiteMat,
    );
    tableTop.position.set(0, 0.98, 1.55);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    booth.add(tableTop);

    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.32, 10), warmGlowMat);
    lamp.position.set(0, 1.22, 1.55);
    booth.add(lamp);

    group.add(booth);
    obstacles.push({x: bx, z: bz, radius: 2.35, height: 2.55, kind: 'bunker'});
  }

  // 4. CARDINAL MID-OUTER COVER:
  // North & South: Marble Bistro Bar & Open Kitchen Pass Counters with Stools & Espresso Machine
  for (const [bx, bz, rotY] of [
    [0, 25.5, Math.PI],
    [0, -25.5, 0],
  ] as [number, number, number][]) {
    const bar = new THREE.Group();
    bar.position.set(bx, 0, bz);
    bar.rotation.y = rotY;

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 1.35, 1.45),
      walnutWoodMat,
    );
    body.position.y = 0.675;
    body.castShadow = true;
    body.receiveShadow = true;
    bar.add(body);

    const counterTop = new THREE.Mesh(
      new THREE.BoxGeometry(4.65, 0.16, 1.75),
      marbleTopMat,
    );
    counterTop.position.y = 1.42;
    counterTop.castShadow = true;
    counterTop.receiveShadow = true;
    bar.add(counterTop);

    // Chrome espresso machine + stainless serving domes on counter
    const espresso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.68, 0.65), chromeMat);
    espresso.position.set(-1.1, 1.84, 0);
    espresso.castShadow = true;
    bar.add(espresso);

    for (const dx of [0.3, 1.2]) {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        chromeMat,
      );
      dome.position.set(dx, 1.5, 0.1);
      bar.add(dome);
    }

    // 3 Brass & Red Leather Bar Stools in front
    for (const sx of [-1.4, 0, 1.4]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.24, 0.85, 8), brassMat);
      leg.position.set(sx, 0.425, 1.25);
      bar.add(leg);
      const cushion = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.18, 12),
        velvetRedMat,
      );
      cushion.position.set(sx, 0.9, 1.25);
      cushion.castShadow = true;
      bar.add(cushion);
    }

    group.add(bar);
    obstacles.push({x: bx, z: bz, radius: 2.15, height: 1.95, kind: 'barrier'});
  }

  // East & West: Round White-Tablecloth Banquet Tables + Dining Chairs
  for (const [tx, tz] of [
    [25.5, 0],
    [-25.5, 0],
  ] as [number, number][]) {
    const banquet = new THREE.Group();
    banquet.position.set(tx, 0, tz);

    // Draped white cloth cylinder
    const cloth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.62, 1.05, 20),
      linenWhiteMat,
    );
    cloth.position.y = 0.525;
    cloth.castShadow = true;
    cloth.receiveShadow = true;
    banquet.add(cloth);

    // Silver champagne bucket & floral centerpiece
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.45, 10), brassMat);
    vase.position.y = 1.28;
    banquet.add(vase);

    const bouquet = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.34, 0),
      new THREE.MeshStandardMaterial({color: 0xe11d48, roughness: 0.7}),
    );
    bouquet.position.y = 1.62;
    banquet.add(bouquet);

    // 4 surrounding wooden chairs
    for (let c = 0; c < 4; c++) {
      const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
      const chair = new THREE.Group();
      chair.position.set(Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75);
      chair.rotation.y = -a + Math.PI / 2;

      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.62), velvetRedMat);
      seat.position.y = 0.55;
      chair.add(seat);

      const back = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.85, 0.1), oakWoodMat);
      back.position.set(0, 0.98, -0.26);
      back.castShadow = true;
      chair.add(back);

      for (const lx of [-0.25, 0.25]) {
        for (const lz of [-0.25, 0.25]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.08), oakWoodMat);
          leg.position.set(lx, 0.275, lz);
          chair.add(leg);
        }
      }
      banquet.add(chair);
    }

    group.add(banquet);
    obstacles.push({x: tx, z: tz, radius: 2.05, height: 1.65, kind: 'tires'});
  }

  // 5. OUTER CORNERS: 4x Tall Oak Wine Cellar Racks & Sommelier Cabinets
  const cornerCoords: [number, number, number][] = [
    [28.5, 28.5, -Math.PI / 4],
    [-28.5, 28.5, Math.PI / 4],
    [28.5, -28.5, (-3 * Math.PI) / 4],
    [-28.5, -28.5, (3 * Math.PI) / 4],
  ];
  for (const [cx, cz, rotY] of cornerCoords) {
    const rack = new THREE.Group();
    rack.position.set(cx, 0, cz);
    rack.rotation.y = rotY;

    const cabinet = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 2.5, 1.15),
      walnutWoodMat,
    );
    cabinet.position.y = 1.25;
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    rack.add(cabinet);

    // Rows of glossy wine bottles resting on shelves
    for (let row = 0; row < 3; row++) {
      for (let col = -3; col <= 3; col++) {
        const bottle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.075, 0.08, 0.42, 8),
          (row + col) % 2 === 0 ? wineGreenMat : wineRedMat,
        );
        bottle.rotation.x = Math.PI / 2;
        bottle.position.set(col * 0.28, 0.72 + row * 0.62, 0.52);
        rack.add(bottle);
      }
    }

    group.add(rack);
    obstacles.push({x: cx, z: cz, radius: 1.7, height: 2.5, kind: 'depot'});
  }

  // 6. CENTRAL DINING FLOOR COVER: 2x Rolling Brass Dessert / Flambé Carts
  for (const [cx, cz, rotY] of [
    [0, 8.8, 0.14],
    [0, -8.8, -0.14],
    [11.0, 0, Math.PI / 2 + 0.1],
    [-11.0, 0, -Math.PI / 2 - 0.1],
  ] as [number, number, number][]) {
    const cart = new THREE.Group();
    cart.position.set(cx, 0, cz);
    cart.rotation.y = rotY;

    const lowerShelf = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 1.15), walnutWoodMat);
    lowerShelf.position.y = 0.36;
    cart.add(lowerShelf);

    const upperShelf = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 1.15), marbleTopMat);
    upperShelf.position.y = 1.08;
    upperShelf.castShadow = true;
    upperShelf.receiveShadow = true;
    cart.add(upperShelf);

    for (const px of [-0.95, 0.95]) {
      for (const pz of [-0.48, 0.48]) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.045, 1.1, 8),
          brassMat,
        );
        post.position.set(px, 0.55, pz);
        cart.add(post);
      }
    }

    // Cake / cloche dome on cart
    const cloche = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      chromeMat,
    );
    cloche.position.set(0.25, 1.15, 0);
    cloche.castShadow = true;
    cart.add(cloche);

    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.52, 8), wineGreenMat);
    bottle.position.set(-0.55, 1.4, 0.15);
    cart.add(bottle);

    group.add(cart);
    obstacles.push({x: cx, z: cz, radius: 1.45, height: 1.5, kind: 'crate'});
  }

  return {
    group,
    obstacles,
    spawnPoints: defaultSpawnPoints(),
    pickupSpots: defaultPickupSpots(),
    animatedFlags,
    gunship: null,
    smokePlumes: [],
    animatedOrbitals: [],
    lighting: {
      background: 0x261812,
      fogColor: 0x261812,
      fogDensity: 0.0058,
      exposure: 1.14,
      hemiSky: 0xfde68a,
      hemiGround: 0x451a03,
      hemiIntensity: 1.0,
      keyColor: 0xffdfb3,
      keyIntensity: 2.05,
      keyPos: [14, 28, 16],
      rimColor: 0xfca5a5,
      rimIntensity: 0.65,
      rimPos: [-20, 18, -20],
      gameoverOrbitRadius: 27,
      gameoverOrbitY: 11.8,
    },
  };
}

// ============================================================================
// 3. OUTDOOR TOURNAMENT PAINTBALL SPEEDBALL FIELD
// ============================================================================

function createPaintballTurfTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Mowed tournament green turf stripes
  const stripeW = 64;
  for (let x = 0; x < size; x += stripeW) {
    ctx.fillStyle = (x / stripeW) % 2 === 0 ? '#2f7d3a' : '#286c32';
    ctx.fillRect(x, 0, stripeW, size);
  }

  // Crisp white speedball field boundary & yard lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.lineWidth = 8;
  ctx.strokeRect(48, 48, size - 96, size - 96);

  // 50-yard center line & circle
  ctx.beginPath();
  ctx.moveTo(48, size / 2);
  ctx.lineTo(size - 48, size / 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 132, 0, Math.PI * 2);
  ctx.stroke();

  // Start boxes at North & South ends
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 6;
  ctx.strokeRect(size / 2 - 90, 60, 180, 72);
  ctx.strokeRect(size / 2 - 90, size - 132, 180, 72);

  // Center logo
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.font = '800 38px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VELDADEROS', size / 2, size / 2 - 18);
  ctx.fillStyle = 'rgba(250, 204, 21, 0.72)';
  ctx.font = '800 30px "JetBrains Mono", monospace';
  ctx.fillText('SPEEDBALL PRO', size / 2, size / 2 + 22);

  // Vivid neon paintball splatter spots scattered across the turf!
  const splatColors = [
    'rgba(236, 72, 153, 0.75)', // neon pink
    'rgba(250, 204, 21, 0.8)', // bright yellow
    'rgba(6, 182, 212, 0.78)', // electric cyan
    'rgba(132, 204, 22, 0.78)', // lime
    'rgba(249, 115, 22, 0.78)', // vivid orange
  ];
  for (let i = 0; i < 160; i++) {
    const sx = 64 + Math.random() * (size - 128);
    const sy = 64 + Math.random() * (size - 128);
    const col = splatColors[i % splatColors.length];
    ctx.fillStyle = col;
    const r = 4 + Math.random() * 11;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    for (let d = 0; d < 4; d++) {
      const a = Math.random() * Math.PI * 2;
      const dist = r + 3 + Math.random() * 10;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(a) * dist, sy + Math.sin(a) * dist, 2 + Math.random() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createInflatableBunkerTexture(
  primaryHex: string,
  accentHex: string,
  maxAniso: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, 512, 512);

  // Bold diagonal tournament airball stripe
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.moveTo(0, 320);
  ctx.lineTo(512, 160);
  ctx.lineTo(512, 260);
  ctx.lineTo(0, 420);
  ctx.closePath();
  ctx.fill();

  // Airball vinyl seam lines
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 492);

  // Colorful paintball hits splattered on the inflatable bunker!
  const hits = ['#ec4899', '#facc15', '#22d3ee', '#a3e635', '#fb923c', '#ffffff'];
  for (let i = 0; i < 36; i++) {
    const hx = 36 + Math.random() * 440;
    const hy = 36 + Math.random() * 440;
    const hr = 6 + Math.random() * 16;
    ctx.fillStyle = hits[i % hits.length];
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
    for (let k = 0; k < 5; k++) {
      const a = Math.random() * Math.PI * 2;
      const dist = hr + 4 + Math.random() * 14;
      ctx.beginPath();
      ctx.arc(hx + Math.cos(a) * dist, hy + Math.sin(a) * dist, 2.5 + Math.random() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createSunnySkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#1d4ed8');
  grad.addColorStop(0.35, '#3b82f6');
  grad.addColorStop(0.62, '#93c5fd');
  grad.addColorStop(0.76, '#dbeafe');
  grad.addColorStop(1.0, '#4d7c3f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Bright sun glow
  const sun = ctx.createRadialGradient(140, 82, 4, 140, 82, 66);
  sun.addColorStop(0, 'rgba(255, 253, 240, 0.98)');
  sun.addColorStop(0.4, 'rgba(254, 240, 138, 0.45)');
  sun.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(60, 10, 160, 160);

  // Fluffy stadium clouds
  for (let i = 0; i < 26; i++) {
    const cx = Math.random() * 512;
    const cy = 40 + Math.random() * 84;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 24 + Math.random() * 44, 7 + Math.random() * 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSafetyNetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 128; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(34, 6);
  return tex;
}

export function buildPaintballArena(maxAniso: number): ArenaBuildResult {
  const group = new THREE.Group();
  const obstacles: ArenaObstacle[] = [];
  const animatedFlags: THREE.Mesh[] = [];

  // 1. Bright Blue Sunny Tournament Sky Dome
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(225, 32, 20),
    new THREE.MeshBasicMaterial({
      map: createSunnySkyTexture(),
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  group.add(sky);

  // 2. Expansive Outdoor Grass Parkland beyond the speedball field
  const outerGrass = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 360),
    new THREE.MeshStandardMaterial({
      color: 0x3b6e35,
      roughness: 0.94,
    }),
  );
  outerGrass.rotation.x = -Math.PI / 2;
  outerGrass.position.y = -0.02;
  outerGrass.receiveShadow = true;
  group.add(outerGrass);

  // 3. Tournament Speedball Turf Field
  const arenaSize = ARENA_HALF_W * 2 + 2;
  const turf = new THREE.Mesh(
    new THREE.PlaneGeometry(arenaSize, arenaSize),
    new THREE.MeshStandardMaterial({
      map: createPaintballTurfTexture(maxAniso),
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  turf.rotation.x = -Math.PI / 2;
  turf.position.y = 0.01;
  turf.receiveShadow = true;
  group.add(turf);

  // 4. Perimeter Pro Paintball Safety Netting + Steel Posts + Low Sponsor Boards
  const wallOffset = ARENA_HALF_W + 1.0;
  const netH = 8.6;
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.72,
  });
  const boardMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.65,
    metalness: 0.25,
  });
  const netMat = new THREE.MeshBasicMaterial({
    map: createSafetyNetTexture(),
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const sides: [number, number, number][] = [
    [0, -wallOffset, 0],
    [0, wallOffset, Math.PI],
    [-wallOffset, 0, Math.PI / 2],
    [wallOffset, 0, -Math.PI / 2],
  ];
  for (const [wx, wz, rotY] of sides) {
    const side = new THREE.Group();
    side.position.set(wx, 0, wz);
    side.rotation.y = rotY;

    // Low padded perimeter kickboard
    const kickboard = new THREE.Mesh(new THREE.BoxGeometry(arenaSize, 1.0, 0.32), boardMat);
    kickboard.position.y = 0.5;
    kickboard.castShadow = true;
    side.add(kickboard);

    // Tall transparent tournament safety netting
    const net = new THREE.Mesh(new THREE.PlaneGeometry(arenaSize, netH), netMat);
    net.position.y = 1.0 + netH / 2;
    side.add(net);

    // Netting poles
    for (let px = -40; px <= 40; px += 10) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, netH + 1.2, 8), postMat);
      pole.position.set(px, (netH + 1.2) / 2, 0);
      side.add(pole);
    }

    group.add(side);
  }

  // Spectator Bleachers, Pine Tree Grove & Corner Floodlights outside the netting!
  const treeTrunkMat = new THREE.MeshStandardMaterial({color: 0x5c3a21, roughness: 0.9});
  const pineMat = new THREE.MeshStandardMaterial({color: 0x1e5229, roughness: 0.86});
  const pineLightMat = new THREE.MeshStandardMaterial({color: 0x2b6e38, roughness: 0.84});
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2;
    const radius = 58 + (i % 3) * 11;
    const tree = new THREE.Group();
    tree.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    const scale = 0.9 + (i % 4) * 0.24;
    tree.scale.setScalar(scale);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 3.6, 8), treeTrunkMat);
    trunk.position.y = 1.8;
    tree.add(trunk);

    const cone1 = new THREE.Mesh(
      new THREE.ConeGeometry(2.8, 5.2, 8),
      i % 2 === 0 ? pineMat : pineLightMat,
    );
    cone1.position.y = 5.4;
    tree.add(cone1);

    const cone2 = new THREE.Mesh(
      new THREE.ConeGeometry(2.1, 4.4, 8),
      i % 2 === 0 ? pineLightMat : pineMat,
    );
    cone2.position.y = 8.2;
    tree.add(cone2);
    group.add(tree);
  }

  // Spectator bleachers along West & East sidelines outside the net
  const bleacherMat = new THREE.MeshStandardMaterial({color: 0x94a3b8, roughness: 0.5, metalness: 0.5});
  for (const sideX of [-50, 50]) {
    const stand = new THREE.Group();
    stand.position.set(sideX, 0, 0);
    for (let step = 0; step < 4; step++) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 44), bleacherMat);
      bench.position.set(Math.sign(sideX) * step * 1.1, 0.5 + step * 0.72, 0);
      stand.add(bench);
    }
    group.add(stand);
  }

  // 4 Corner Stadium Floodlights + Fluttering Tournament Flags
  const flagPalette = [0xec4899, 0x06b6d4, 0xfacc15, 0x22c55e];
  const corners: [number, number][] = [
    [46, -46],
    [-46, -46],
    [46, 46],
    [-46, 46],
  ];
  corners.forEach(([fx, fz], idx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 20, 8), postMat);
    pole.position.set(fx, 10, fz);
    group.add(pole);

    const lightHead = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.3, 0.55),
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0xffffff,
        emissiveIntensity: 0.9,
      }),
    );
    lightHead.position.set(fx, 20, fz);
    lightHead.lookAt(0, 0, 0);
    group.add(lightHead);

    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 1.6),
      new THREE.MeshStandardMaterial({
        color: flagPalette[idx],
        roughness: 0.6,
        side: THREE.DoubleSide,
      }),
    );
    flag.position.set(fx, 16.5, fz);
    group.add(flag);
    animatedFlags.push(flag);
  });

  // Shared Airball Inflatable Vinyl Materials (bright tournament colors + splatters!)
  const airYellowMat = new THREE.MeshStandardMaterial({
    map: createInflatableBunkerTexture('#facc15', '#0f172a', maxAniso),
    roughness: 0.34,
    metalness: 0.06,
  });
  const airRedMat = new THREE.MeshStandardMaterial({
    map: createInflatableBunkerTexture('#ef4444', '#1e293b', maxAniso),
    roughness: 0.34,
    metalness: 0.06,
  });
  const airCyanMat = new THREE.MeshStandardMaterial({
    map: createInflatableBunkerTexture('#06b6d4', '#0f172a', maxAniso),
    roughness: 0.34,
    metalness: 0.06,
  });
  const airOrangeMat = new THREE.MeshStandardMaterial({
    map: createInflatableBunkerTexture('#f97316', '#18181b', maxAniso),
    roughness: 0.34,
    metalness: 0.06,
  });

  // 5. INNER DIAGONAL COVER: 4x Iconic Inflatable "Dorito" Pyramid & Tall Brick Airballs
  const diagSpecs: [number, number, number, THREE.Material][] = [
    [15.5, 15.5, Math.PI / 4, airYellowMat],
    [-15.5, 15.5, -Math.PI / 4, airCyanMat],
    [15.5, -15.5, -Math.PI / 4, airRedMat],
    [-15.5, -15.5, Math.PI / 4, airOrangeMat],
  ];
  for (const [bx, bz, rotY, mat] of diagSpecs) {
    const bunker = new THREE.Group();
    bunker.position.set(bx, 0, bz);
    bunker.rotation.y = rotY;

    // Giant triangular Dorito inflatable pyramid
    const dorito = new THREE.Mesh(new THREE.ConeGeometry(2.15, 2.85, 3), mat);
    dorito.position.set(-0.7, 1.425, 0);
    dorito.castShadow = true;
    dorito.receiveShadow = true;
    bunker.add(dorito);

    // Adjacent inflatable Brick cushion
    const brick = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.35, 1.5), mat);
    brick.position.set(1.25, 1.175, 0.25);
    brick.castShadow = true;
    brick.receiveShadow = true;
    bunker.add(brick);

    group.add(bunker);
    obstacles.push({x: bx, z: bz, radius: 2.35, height: 2.75, kind: 'bunker'});
  }

  // 6. CARDINAL MID-OUTER COVER:
  // North & South: Inflatable "Snake" Horizontal Airball Tubes
  for (const [sx, sz, mat] of [
    [0, 25.5, airOrangeMat],
    [0, -25.5, airCyanMat],
  ] as [number, number, THREE.Material][]) {
    const snake = new THREE.Group();
    snake.position.set(sx, 0, sz);

    const beam = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.78, 3.2, 8, 16),
      mat,
    );
    beam.rotation.z = Math.PI / 2;
    beam.position.y = 0.78;
    beam.castShadow = true;
    beam.receiveShadow = true;
    snake.add(beam);

    // Two anchor end-caps
    for (const ex of [-1.7, 1.7]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.85, 1.8, 14), airYellowMat);
      cap.position.set(ex, 0.9, 0);
      cap.castShadow = true;
      snake.add(cap);
    }

    group.add(snake);
    obstacles.push({x: sx, z: sz, radius: 2.0, height: 1.8, kind: 'barrier'});
  }

  // East & West: Tall Inflatable "Can" & "Temple" Airball Clusters
  for (const [cx, cz, mat] of [
    [25.5, 0, airRedMat],
    [-25.5, 0, airYellowMat],
  ] as [number, number, THREE.Material][]) {
    const cluster = new THREE.Group();
    cluster.position.set(cx, 0, cz);

    const mainCan = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 2.5, 18), mat);
    mainCan.position.set(0, 1.25, -0.35);
    mainCan.castShadow = true;
    mainCan.receiveShadow = true;
    cluster.add(mainCan);

    const miniCan = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.82, 1.75, 16), airCyanMat);
    miniCan.position.set(0.85, 0.875, 0.85);
    miniCan.castShadow = true;
    cluster.add(miniCan);

    group.add(cluster);
    obstacles.push({x: cx, z: cz, radius: 1.9, height: 2.5, kind: 'tires'});
  }

  // 7. OUTER CORNERS: 4x Corner Inflatable Aztec Cubes + Mini Wedges
  const cornerAir: [number, number, THREE.Material][] = [
    [28.5, 28.5, airCyanMat],
    [-28.5, 28.5, airRedMat],
    [28.5, -28.5, airYellowMat],
    [-28.5, -28.5, airOrangeMat],
  ];
  for (const [ax, az, mat] of cornerAir) {
    const pod = new THREE.Group();
    pod.position.set(ax, 0, az);

    const cube = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.05, 2.05), mat);
    cube.position.y = 1.025;
    cube.rotation.y = Math.PI / 4;
    cube.castShadow = true;
    cube.receiveShadow = true;
    pod.add(cube);

    group.add(pod);
    obstacles.push({x: ax, z: az, radius: 1.65, height: 2.1, kind: 'depot'});
  }

  // 8. CENTRAL 50-YARD LINE COVER: Inflatable X-Ball Wedges
  for (const [mx, mz, rot, mat] of [
    [0, 8.8, 0.08, airRedMat],
    [0, -8.8, -0.08, airYellowMat],
    [11.0, 0, Math.PI / 2, airCyanMat],
    [-11.0, 0, -Math.PI / 2, airOrangeMat],
  ] as [number, number, number, THREE.Material][]) {
    const mid = new THREE.Group();
    mid.position.set(mx, 0, mz);
    mid.rotation.y = rot;

    const wedge = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.55, 1.55, 4), mat);
    wedge.position.y = 0.775;
    wedge.rotation.y = Math.PI / 4;
    wedge.castShadow = true;
    wedge.receiveShadow = true;
    mid.add(wedge);

    group.add(mid);
    obstacles.push({x: mx, z: mz, radius: 1.45, height: 1.55, kind: 'crate'});
  }

  return {
    group,
    obstacles,
    spawnPoints: defaultSpawnPoints(),
    pickupSpots: defaultPickupSpots(),
    animatedFlags,
    gunship: null,
    smokePlumes: [],
    animatedOrbitals: [],
    lighting: {
      background: 0x8ec5ea,
      fogColor: 0x8ec5ea,
      fogDensity: 0.0038,
      exposure: 1.06,
      hemiSky: 0x93c5fd,
      hemiGround: 0x2f6b35,
      hemiIntensity: 1.08,
      keyColor: 0xfff8e7,
      keyIntensity: 2.2,
      keyPos: [34, 48, 26],
      rimColor: 0xbae6fd,
      rimIntensity: 0.65,
      rimPos: [-28, 28, -28],
      gameoverOrbitRadius: 34,
      gameoverOrbitY: 16,
    },
  };
}

// ============================================================================
// 4. OUTER SPACE & PLANETS ORBITAL ARENA
// ============================================================================

function createSpaceSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Deep cosmic gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#02040d');
  grad.addColorStop(0.45, '#070e24');
  grad.addColorStop(0.75, '#0c122e');
  grad.addColorStop(1.0, '#03050d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft swirling cosmic nebula clouds (violet, indigo, cyan)
  const nebulae: [number, number, number, string][] = [
    [260, 210, 190, 'rgba(99, 102, 241, 0.22)'],
    [420, 240, 220, 'rgba(14, 165, 233, 0.16)'],
    [680, 180, 210, 'rgba(168, 85, 247, 0.2)'],
    [840, 260, 175, 'rgba(236, 72, 153, 0.12)'],
    [130, 290, 160, 'rgba(34, 211, 238, 0.14)'],
  ];
  for (const [nx, ny, nr, col] of nebulae) {
    const ng = ctx.createRadialGradient(nx, ny, 8, nx, ny, nr);
    ng.addColorStop(0, col);
    ng.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = ng;
    ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
  }

  // Crisp starfield (1,500 stars across multiple color temperatures)
  const starPalette = ['#ffffff', '#e0f2fe', '#fef3c7', '#c7d2fe', '#bae6fd'];
  for (let i = 0; i < 1500; i++) {
    const sx = Math.random() * 1024;
    const sy = Math.random() * 512;
    const r = Math.random() < 0.08 ? 1.8 + Math.random() * 1.1 : 0.6 + Math.random() * 1.0;
    ctx.fillStyle = starPalette[i % starPalette.length];
    ctx.globalAlpha = 0.4 + Math.random() * 0.6;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGasGiantTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const bands = [
    '#d4a373',
    '#b07d4f',
    '#e9c89b',
    '#8c5a32',
    '#d9b082',
    '#c4874b',
    '#f2dec0',
    '#9a6338',
    '#c99663',
    '#7c4d2b',
  ];
  const bandH = 256 / bands.length;
  bands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * bandH, 512, bandH + 2);
  });

  // Swirling storm streaks & Great Storm oval
  for (let i = 0; i < 85; i++) {
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255, 244, 224, 0.16)' : 'rgba(69, 32, 12, 0.18)';
    ctx.fillRect(Math.random() * 512, Math.random() * 256, 30 + Math.random() * 90, 4 + Math.random() * 6);
  }
  ctx.fillStyle = 'rgba(185, 68, 34, 0.72)';
  ctx.beginPath();
  ctx.ellipse(290, 152, 34, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createPlanetTexture(
  baseHex: string,
  secondaryHex: string,
  craterColor: string,
  maxAniso: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 256);

  for (let i = 0; i < 48; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 256;
    const r = 12 + Math.random() * 44;
    ctx.fillStyle = secondaryHex;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.4, r * 0.75, Math.random(), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (let c = 0; c < 42; c++) {
    const cx = Math.random() * 512;
    const cy = Math.random() * 256;
    const cr = 4 + Math.random() * 14;
    ctx.fillStyle = craterColor;
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createSpaceDeckTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Dark titanium-basalt orbital deck plating
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 0, size, size);

  // Sci-fi deck panel grid with beveled seams
  const step = 128;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      ctx.fillStyle = ((x / step + y / step) & 1) === 0 ? '#243042' : '#1b2534';
      ctx.fillRect(x + 4, y + 4, step - 8, step - 8);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 6, y + 6, step - 12, step - 12);
    }
  }

  // Glowing cyan orbital perimeter deck lines
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
  ctx.lineWidth = 8;
  ctx.strokeRect(48, 48, size - 96, size - 96);

  // Cross docking lanes
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
  ctx.lineWidth = 6;
  ctx.setLineDash([24, 18]);
  ctx.beginPath();
  ctx.moveTo(size / 2, 64);
  ctx.lineTo(size / 2, size - 64);
  ctx.moveTo(64, size / 2);
  ctx.lineTo(size - 64, size / 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Central Orbital Landing Pad & Cosmic Emblem
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 140, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 132, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 110, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#e0f2fe';
  ctx.font = '800 32px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ORBITAL STATION', size / 2, size / 2 - 18);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 30px "Bricolage Grotesque", sans-serif';
  ctx.fillText('VELDADEROS', size / 2, size / 2 + 22);

  // Fine metallic grit
  for (let i = 0; i < 2200; i++) {
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(2, 6, 23, 0.16)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createAirlockPanelTexture(
  code: string,
  maxAniso: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d8dee9';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillRect(0, 214, 512, 42);

  // Cyan sci-fi trim bar
  ctx.fillStyle = '#06b6d4';
  ctx.fillRect(28, 52, 456, 12);

  // Yellow-black orbital airlock warning stripe
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(28, 194, 456, 14);

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 54px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 256, 124);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function buildLunarRover(
  hullMat: THREE.Material,
  goldFoilMat: THREE.Material,
  darkAlloyMat: THREE.Material,
  wheelMat: THREE.Material,
  cyanGlowMat: THREE.Material,
): THREE.Group {
  const r = new THREE.Group();

  // Lower lunar chassis & gold thermal-foil engine bay
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.52, 4.1), goldFoilMat);
  base.position.set(0, 0.65, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  r.add(base);

  // Pressurized white astronaut cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.05, 2.35), hullMat);
  cabin.position.set(0, 1.42, 0.35);
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  r.add(cabin);

  // Gold-tinted helmet-visor cockpit windshield
  const visor = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.62, 0.16), goldFoilMat);
  visor.position.set(0, 1.52, 1.54);
  visor.rotation.x = -0.22;
  r.add(visor);

  // Rear scientific cryo-cargo pack + parabolic dish antenna
  const cargo = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.78, 1.15), darkAlloyMat);
  cargo.position.set(0, 1.28, -1.35);
  cargo.castShadow = true;
  r.add(cargo);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.1, 8), darkAlloyMat);
  mast.position.set(0.55, 2.05, -1.3);
  r.add(mast);

  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(0.52, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
    hullMat,
  );
  dish.position.set(0.55, 2.55, -1.3);
  dish.rotation.x = 0.75;
  r.add(dish);

  // Glowing cyan headlights
  for (const hx of [-0.72, 0.72]) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 10), cyanGlowMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(hx, 1.02, 2.06);
    r.add(lamp);
  }

  // 6 heavy wire-mesh lunar rover wheels
  const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.36, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const wz of [-1.45, 0, 1.45]) {
    for (const wx of [-1.22, 1.22]) {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.position.set(wx, 0.46, wz);
      wheel.castShadow = true;
      r.add(wheel);
    }
  }

  return r;
}

export function buildSpaceArena(maxAniso: number): ArenaBuildResult {
  const group = new THREE.Group();
  const obstacles: ArenaObstacle[] = [];
  const animatedFlags: THREE.Mesh[] = [];
  const animatedOrbitals: THREE.Object3D[] = [];

  // Shared PBR Sci-Fi / Space Materials
  const hullWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.42,
    metalness: 0.28,
  });
  const darkAlloyMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.38,
    metalness: 0.76,
  });
  const goldFoilMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.22,
    metalness: 0.9,
  });
  const solarPanelMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.82,
  });
  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.5,
    roughness: 0.12,
  });
  const orangeTankMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.38,
    metalness: 0.45,
  });
  const moonRockMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.92,
    metalness: 0.08,
  });
  const wheelMeshMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.65,
    metalness: 0.62,
  });

  // 1. Deep-Space Starfield & Nebula Sky Dome
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(235, 32, 22),
    new THREE.MeshBasicMaterial({
      map: createSpaceSkyTexture(),
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  group.add(sky);

  // 2. GIANT CELESTIAL PLANETS LOOMING ALL AROUND THE ORBITAL ARENA!
  // A) Massive Banded Ringed Gas Giant (Saturn/Jupiter) to the North-East
  const saturnGroup = new THREE.Group();
  saturnGroup.position.set(74, 34, -104);
  saturnGroup.rotation.z = 0.32;
  saturnGroup.rotation.x = 0.18;

  const saturnBody = new THREE.Mesh(
    new THREE.SphereGeometry(24, 32, 24),
    new THREE.MeshStandardMaterial({
      map: createGasGiantTexture(maxAniso),
      roughness: 0.72,
      metalness: 0.05,
    }),
  );
  saturnGroup.add(saturnBody);
  animatedOrbitals.push(saturnBody);

  const saturnRing = new THREE.Mesh(
    new THREE.RingGeometry(30, 46, 64),
    new THREE.MeshStandardMaterial({
      color: 0xe6c89c,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.74,
      roughness: 0.7,
    }),
  );
  saturnRing.rotation.x = Math.PI / 2;
  saturnGroup.add(saturnRing);

  const saturnInnerRing = new THREE.Mesh(
    new THREE.RingGeometry(27, 29.5, 48),
    new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.42,
      roughness: 0.6,
    }),
  );
  saturnInnerRing.rotation.x = Math.PI / 2;
  saturnGroup.add(saturnInnerRing);
  group.add(saturnGroup);

  // B) Cratered Red Planet (Mars) to the South-West
  const mars = new THREE.Mesh(
    new THREE.SphereGeometry(18, 28, 22),
    new THREE.MeshStandardMaterial({
      map: createPlanetTexture('#c2410c', '#fb923c', 'rgba(67, 20, 7, 0.55)', maxAniso),
      roughness: 0.85,
      metalness: 0.04,
    }),
  );
  mars.position.set(-84, 26, 82);
  group.add(mars);
  animatedOrbitals.push(mars);

  // C) Lush Ocean-Blue Exoplanet with Orbiting Silver Moon to the North-West
  const oceanPivot = new THREE.Group();
  oceanPivot.position.set(-86, 30, -76);

  const oceanPlanet = new THREE.Mesh(
    new THREE.SphereGeometry(15.5, 28, 22),
    new THREE.MeshStandardMaterial({
      map: createPlanetTexture('#0284c7', '#e0f2fe', 'rgba(16, 185, 129, 0.45)', maxAniso),
      roughness: 0.52,
      metalness: 0.12,
    }),
  );
  oceanPivot.add(oceanPlanet);

  const tinyMoon = new THREE.Mesh(
    new THREE.SphereGeometry(3.4, 16, 14),
    moonRockMat,
  );
  tinyMoon.position.set(22, 4.5, 5);
  oceanPivot.add(tinyMoon);
  group.add(oceanPivot);
  animatedOrbitals.push(oceanPivot);

  // D) Glowing Violet Ice Planet to the South-East
  const icePlanet = new THREE.Mesh(
    new THREE.SphereGeometry(14.5, 24, 18),
    new THREE.MeshStandardMaterial({
      map: createPlanetTexture('#6d28d9', '#38bdf8', 'rgba(196, 181, 253, 0.45)', maxAniso),
      roughness: 0.46,
      metalness: 0.18,
    }),
  );
  icePlanet.position.set(88, 22, 74);
  group.add(icePlanet);
  animatedOrbitals.push(icePlanet);

  // E) Floating Zero-G Asteroid Belt ringing the orbital platform!
  const asteroidGeo = new THREE.DodecahedronGeometry(1.0, 0);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const rad = 58 + (i % 4) * 9.5;
    const rock = new THREE.Mesh(asteroidGeo, moonRockMat);
    rock.position.set(
      Math.cos(a) * rad,
      -2 + ((i * 5) % 18),
      Math.sin(a) * rad,
    );
    const s = 1.4 + (i % 4) * 0.95;
    rock.scale.set(s * 1.15, s * 0.82, s);
    rock.rotation.set(i * 0.7, i * 1.1, i * 0.4);
    group.add(rock);
    animatedOrbitals.push(rock);
  }

  // 3. Playable Floating Orbital Station Combat Deck (52 x 52 + armored hull underside)
  const arenaSize = ARENA_HALF_W * 2 + 2;
  const deck = new THREE.Mesh(
    new THREE.PlaneGeometry(arenaSize, arenaSize),
    new THREE.MeshStandardMaterial({
      map: createSpaceDeckTexture(maxAniso),
      roughness: 0.56,
      metalness: 0.34,
    }),
  );
  deck.rotation.x = -Math.PI / 2;
  deck.receiveShadow = true;
  group.add(deck);

  const deckUnderside = new THREE.Mesh(
    new THREE.BoxGeometry(arenaSize + 0.8, 1.8, arenaSize + 0.8),
    darkAlloyMat,
  );
  deckUnderside.position.y = -0.92;
  group.add(deckUnderside);

  // 4. Low Perimeter Bulkhead Curbs + Translucent Cyan Force-Field Panels (unobstructed planet view!)
  const wallOffset = ARENA_HALF_W + 1.0;
  const shieldMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const sides: [number, number, number][] = [
    [0, -wallOffset, 0],
    [0, wallOffset, Math.PI],
    [-wallOffset, 0, Math.PI / 2],
    [wallOffset, 0, -Math.PI / 2],
  ];
  for (const [wx, wz, rotY] of sides) {
    const edge = new THREE.Group();
    edge.position.set(wx, 0, wz);
    edge.rotation.y = rotY;

    const curb = new THREE.Mesh(new THREE.BoxGeometry(arenaSize, 1.15, 0.7), darkAlloyMat);
    curb.position.y = 0.575;
    curb.castShadow = true;
    curb.receiveShadow = true;
    edge.add(curb);

    const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(arenaSize - 1, 0.12, 0.76), cyanGlowMat);
    glowStrip.position.y = 1.18;
    edge.add(glowStrip);

    // Translucent holographic containment field
    const shield = new THREE.Mesh(new THREE.PlaneGeometry(arenaSize - 1, 2.8), shieldMat);
    shield.position.y = 2.6;
    edge.add(shield);

    // Energy emitter pylons along the rail
    for (let px = -36; px <= 36; px += 12) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.1, 0.65), hullWhiteMat);
      pylon.position.set(px, 2.05, 0);
      pylon.castShadow = true;
      edge.add(pylon);

      const emitter = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), cyanGlowMat);
      emitter.position.set(px, 4.2, 0);
      edge.add(emitter);
    }

    group.add(edge);
  }

  // 5. INNER DIAGONAL COVER: 4x Armored Orbital Station Airlock Bunkers
  const moduleSpecs: [number, number, number, string][] = [
    [15.5, 15.5, Math.PI / 4, 'AIRLOCK 01'],
    [-15.5, 15.5, -Math.PI / 4, 'ORBIT 02'],
    [15.5, -15.5, -Math.PI / 4, 'HAB-03'],
    [-15.5, -15.5, Math.PI / 4, 'DECK-04'],
  ];
  for (const [bx, bz, rotY, label] of moduleSpecs) {
    const mod = new THREE.Group();
    mod.position.set(bx, 0, bz);
    mod.rotation.y = rotY;

    const panelMat = new THREE.MeshStandardMaterial({
      map: createAirlockPanelTexture(label, maxAniso),
      roughness: 0.44,
      metalness: 0.36,
    });

    const mainHull = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.7, 2.05), panelMat);
    mainHull.position.y = 1.35;
    mainHull.castShadow = true;
    mainHull.receiveShadow = true;
    mod.add(mainHull);

    // Rooftop gold-foil thermal manifold + glowing beacon
    const manifold = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.38, 1.35), goldFoilMat);
    manifold.position.y = 2.88;
    mod.add(manifold);

    // Twin pressurized O2 cylinders strapped to the side
    for (const ox of [-0.65, 0.65]) {
      const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.3, 6, 12), hullWhiteMat);
      tank.position.set(ox, 1.05, 1.25);
      tank.castShadow = true;
      mod.add(tank);
    }

    group.add(mod);
    obstacles.push({x: bx, z: bz, radius: 2.4, height: 2.9, kind: 'container'});
  }

  // 6. CARDINAL MID-OUTER COVER:
  // North & South: 6-Wheel Lunar Rovers
  for (const [rx, rz, rotY] of [
    [0, 25.5, Math.PI / 2 + 0.16],
    [0, -25.5, -Math.PI / 2 + 0.12],
  ] as [number, number, number][]) {
    const rover = buildLunarRover(
      hullWhiteMat,
      goldFoilMat,
      darkAlloyMat,
      wheelMeshMat,
      cyanGlowMat,
    );
    rover.position.set(rx, 0, rz);
    rover.rotation.y = rotY;
    group.add(rover);
    obstacles.push({x: rx, z: rz, radius: 2.1, height: 2.25, kind: 'vehicle'});
  }

  // East & West: Glowing Plasma Reactors + Angled Solar Array Wings
  for (const [sx, sz, rotY] of [
    [25.5, 0, Math.PI / 2],
    [-25.5, 0, -Math.PI / 2],
  ] as [number, number, number][]) {
    const reactor = new THREE.Group();
    reactor.position.set(sx, 0, sz);
    reactor.rotation.y = rotY;

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.55, 0.65, 14), darkAlloyMat);
    base.position.y = 0.325;
    base.castShadow = true;
    reactor.add(base);

    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.35, 16), cyanGlowMat);
    core.position.y = 1.65;
    reactor.add(core);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.42, 14), hullWhiteMat);
    cap.position.y = 2.95;
    cap.castShadow = true;
    reactor.add(cap);

    // Twin angled blue solar array wings
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 1.35), solarPanelMat);
      wing.position.set(side * 1.65, 1.75, 0);
      wing.rotation.z = side * 0.25;
      wing.castShadow = true;
      reactor.add(wing);
    }

    group.add(reactor);
    obstacles.push({x: sx, z: sz, radius: 2.0, height: 3.0, kind: 'barrier'});
  }

  // 7. OUTER CORNERS: 4x Pressurized Cryo-Fuel Spheres & Moon Boulders
  const cornerSpecs: [number, number][] = [
    [28.5, 28.5],
    [-28.5, 28.5],
    [28.5, -28.5],
    [-28.5, -28.5],
  ];
  for (const [cx, cz] of cornerSpecs) {
    const cluster = new THREE.Group();
    cluster.position.set(cx, 0, cz);

    const tank = new THREE.Mesh(new THREE.SphereGeometry(1.05, 18, 14), orangeTankMat);
    tank.position.set(-0.35, 1.18, 0);
    tank.castShadow = true;
    tank.receiveShadow = true;
    cluster.add(tank);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.08, 8, 18), darkAlloyMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(-0.35, 1.18, 0);
    cluster.add(collar);

    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 0), moonRockMat);
    boulder.position.set(0.95, 0.72, 0.55);
    boulder.castShadow = true;
    cluster.add(boulder);

    group.add(cluster);
    obstacles.push({x: cx, z: cz, radius: 1.75, height: 2.2, kind: 'depot'});
  }

  // 8. CENTRAL LANDING PAD COVER: Low Gold-Foil Orbital Supply Pods
  for (const [mx, mz, rot] of [
    [0, 8.8, 0.12],
    [0, -8.8, -0.12],
    [11.0, 0, Math.PI / 2 + 0.1],
    [-11.0, 0, -Math.PI / 2 - 0.1],
  ] as [number, number, number][]) {
    const pod = new THREE.Group();
    pod.position.set(mx, 0, mz);
    pod.rotation.y = rot;

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.15, 1.2), hullWhiteMat);
    body.position.y = 0.575;
    body.castShadow = true;
    body.receiveShadow = true;
    pod.add(body);

    const foil = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.45, 0.92), goldFoilMat);
    foil.position.set(0.35, 1.35, 0);
    foil.castShadow = true;
    pod.add(foil);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.12, 1.24), cyanGlowMat);
    strip.position.y = 0.92;
    pod.add(strip);

    group.add(pod);
    obstacles.push({x: mx, z: mz, radius: 1.45, height: 1.55, kind: 'crate'});
  }

  return {
    group,
    obstacles,
    spawnPoints: defaultSpawnPoints(),
    pickupSpots: defaultPickupSpots(),
    animatedFlags,
    gunship: null,
    smokePlumes: [],
    animatedOrbitals,
    lighting: {
      background: 0x050918,
      fogColor: 0x050918,
      fogDensity: 0.0026,
      exposure: 1.14,
      hemiSky: 0x7dd3fc,
      hemiGround: 0x1e1b4b,
      hemiIntensity: 0.94,
      keyColor: 0xeef6ff,
      keyIntensity: 2.3,
      keyPos: [36, 44, 26],
      rimColor: 0xf59e0b,
      rimIntensity: 0.85,
      rimPos: [-28, 22, -32],
      gameoverOrbitRadius: 34,
      gameoverOrbitY: 16,
    },
  };
}

function defaultSpawnPoints(): THREE.Vector3[] {
  return [
    new THREE.Vector3(0, 0, 36),
    new THREE.Vector3(0, 0, -36),
    new THREE.Vector3(36, 0, 0),
    new THREE.Vector3(-36, 0, 0),
    new THREE.Vector3(33, 0, 18),
    new THREE.Vector3(-33, 0, -18),
    new THREE.Vector3(33, 0, -18),
    new THREE.Vector3(-33, 0, 18),
    new THREE.Vector3(18, 0, 33),
    new THREE.Vector3(-18, 0, -33),
  ];
}

function defaultPickupSpots(): THREE.Vector3[] {
  return [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(16, 0, 0),
    new THREE.Vector3(-16, 0, 0),
    new THREE.Vector3(0, 0, 17),
    new THREE.Vector3(0, 0, -17),
    new THREE.Vector3(22, 0, 22),
    new THREE.Vector3(-22, 0, -22),
  ];
}
