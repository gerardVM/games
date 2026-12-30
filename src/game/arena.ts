import * as THREE from 'three';

export const ARENA_RADIUS = 25.5;
export const ARENA_HALF_W = 24.5;
export const ARENA_HALF_D = 24.5;

export interface ArenaObstacle {
  x: number;
  z: number;
  radius: number;
  height: number;
  kind: 'bunker' | 'barrel' | 'tires' | 'crate';
}

export interface ArenaBuildResult {
  group: THREE.Group;
  obstacles: ArenaObstacle[];
  spawnPoints: THREE.Vector3[];
  pickupSpots: THREE.Vector3[];
  animatedFlags: THREE.Mesh[];
}

function createConcreteFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Smooth industrial concrete base
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, size, size);

  // Subtle poured concrete slab grid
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

  // Painted yellow tactical perimeter lane lines
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
  ctx.lineWidth = 10;
  ctx.strokeRect(56, 56, size - 112, size - 112);

  // Center tactical kill-house circle & cross lanes
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.38)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 148, 0, Math.PI * 2);
  ctx.stroke();

  // Team spawn zone markings (Alpha Blue / Bravo Orange)
  ctx.fillStyle = 'rgba(37, 99, 235, 0.22)';
  ctx.fillRect(72, 72, 220, 110);
  ctx.fillStyle = 'rgba(234, 88, 12, 0.22)';
  ctx.fillRect(size - 292, size - 182, 220, 110);

  // Stencil zone typography on floor
  ctx.fillStyle = 'rgba(248, 250, 252, 0.42)';
  ctx.font = '800 44px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CQB ZONE A', 182, 128);
  ctx.fillText('CQB ZONE B', size - 182, size - 126);
  ctx.fillText('VELDADEROS ARENA', size / 2, size / 2);

  // Subtle concrete scuffs & rubber tire skid specks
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

  // Raw OSB / tactical plywood sheet
  ctx.fillStyle = '#c89b63';
  ctx.fillRect(0, 0, 512, 256);

  // Wood grain streaks
  ctx.fillStyle = 'rgba(120, 74, 30, 0.18)';
  for (let y = 0; y < 256; y += 12) {
    ctx.fillRect(0, y, 512, 4);
  }

  // Timber frame bracing
  ctx.strokeStyle = '#6b4220';
  ctx.lineWidth = 20;
  ctx.strokeRect(10, 10, 492, 236);

  // Yellow & black diagonal hazard caution strip at bottom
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

  // Tactical black spray-painted sector stencil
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

  // Industrial steel warehouse siding
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 512);

  // Vertical corrugation ribs
  for (let x = 0; x < 512; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, 0, 8, 512);
  }

  // Lower concrete dado wall & safety stripe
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

function createCrateTexture(maxAniso: number): THREE.CanvasTexture {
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

  // Stencil tactical mark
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

export function buildSingleArena(maxAniso: number): ArenaBuildResult {
  const group = new THREE.Group();
  const obstacles: ArenaObstacle[] = [];
  const animatedFlags: THREE.Mesh[] = [];

  const arenaSize = ARENA_HALF_W * 2 + 2; // 51x51 indoor warehouse arena

  // 1. Concrete Indoor Airsoft Floor
  const floorTex = createConcreteFloorTexture(maxAniso);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(arenaSize, arenaSize),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.72,
      metalness: 0.08,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // 2. Enclosed Warehouse Perimeter Walls (4 sides, corrugated steel + concrete base)
  const wallTex = createCorrugatedWallTexture(maxAniso);
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.65,
    metalness: 0.35,
  });
  const wallH = 12.5;
  const wallOffset = ARENA_HALF_W + 1.0;

  const wallConfigs: [number, number, number][] = [
    [0, -wallOffset, 0], // North
    [0, wallOffset, Math.PI], // South
    [-wallOffset, 0, Math.PI / 2], // West
    [wallOffset, 0, -Math.PI / 2], // East
  ];
  for (const [wx, wz, rotY] of wallConfigs) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(arenaSize, wallH), wallMat);
    wall.position.set(wx, wallH / 2, wz);
    wall.rotation.y = rotY;
    wall.receiveShadow = true;
    group.add(wall);
  }

  // Dark warehouse ceiling + exposed industrial steel roof trusses & overhead glowing LED light bars!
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

  // Steel roof beams + bright high-bay warehouse LED panels
  for (const bz of [-16, -5.5, 5.5, 16]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(arenaSize, 0.7, 0.65), trussMat);
    beam.position.set(0, wallH - 0.6, bz);
    group.add(beam);

    for (const lx of [-15, 0, 15]) {
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.28, 1.1), lampHousingMat);
      fixture.position.set(lx, wallH - 1.05, bz);
      group.add(fixture);

      const led = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), lampGlowMat);
      led.rotation.x = Math.PI / 2;
      led.position.set(lx, wallH - 1.2, bz);
      group.add(led);
    }
  }

  // Structural corner steel I-columns
  for (const sx of [-wallOffset + 0.5, wallOffset - 0.5]) {
    for (const sz of [-wallOffset + 0.5, wallOffset - 0.5, 0]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.1, wallH, 1.1), trussMat);
      col.position.set(sx, wallH / 2, sz);
      col.castShadow = true;
      group.add(col);
    }
  }

  // Hanging indoor CQB safety/team banners from the rafters
  const bannerColors = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981];
  for (let i = 0; i < 4; i++) {
    const bx = (i - 1.5) * 11;
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.6),
      new THREE.MeshStandardMaterial({
        color: bannerColors[i],
        roughness: 0.65,
        side: THREE.DoubleSide,
      }),
    );
    banner.position.set(bx, wallH - 2.4, -wallOffset + 0.8);
    group.add(banner);
    animatedFlags.push(banner);
  }

  // 3. CQB Kill-House Plywood Bunker Walls (4x angled inner tactical partitions)
  const bunkerSpecs: [number, number, number, string][] = [
    [9.5, 9.5, Math.PI / 4, 'CQB 01'],
    [-9.5, 9.5, -Math.PI / 4, 'CQB 02'],
    [9.5, -9.5, -Math.PI / 4, 'CQB 03'],
    [-9.5, -9.5, Math.PI / 4, 'CQB 04'],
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

    // Main angled plywood barricade
    const panel = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.75, 0.36), plyMat);
    panel.position.y = 1.375;
    panel.castShadow = true;
    panel.receiveShadow = true;
    bunker.add(panel);

    // Side wing brace for CQB corner peek feel
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.75, 2.1), plyMat);
    wing.position.set(2.02, 1.375, 0.9);
    wing.castShadow = true;
    wing.receiveShadow = true;
    bunker.add(wing);

    // Support studs
    for (const px of [-2.05, 0, 2.05]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.95, 0.48), timberPostMat);
      post.position.set(px, 1.475, 0);
      post.castShadow = true;
      bunker.add(post);
    }

    group.add(bunker);
    obstacles.push({x: bx, z: bz, radius: 2.35, height: 2.85, kind: 'bunker'});
  }

  // 4. Stacked Black Rubber Tire Barricades (4x cardinal outer cover!)
  const tireRubberMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.88,
    metalness: 0.08,
  });
  const tireCoords: [number, number][] = [
    [0, 15.5],
    [0, -15.5],
    [15.5, 0],
    [-15.5, 0],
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

  // 5. Industrial Oil Drum Clusters (4x outer corner clusters: orange, blue, olive)
  const barrelColors = [0xea580c, 0x2563eb, 0x4d7c0f, 0xdc2626];
  const barrelCoords: [number, number][] = [
    [16.5, 16.5],
    [-16.5, 16.5],
    [16.5, -16.5],
    [-16.5, -16.5],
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

      // Ribbed metal rings on barrel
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

  // 6. Central Airsoft Kill-Box Shipping Crate Stack (low enough for tense mid-map duels!)
  const crateMat = new THREE.MeshStandardMaterial({
    map: createCrateTexture(maxAniso),
    roughness: 0.78,
    metalness: 0.04,
  });
  const midCrates: [number, number, number][] = [
    [0, 4.8, 0.12],
    [0, -4.8, -0.15],
  ];
  for (const [cx, cz, rot] of midCrates) {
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

  // Spawn points safely around the open CQB lanes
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

  // Health med-kit spawn locations
  const pickupSpots: THREE.Vector3[] = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(8.5, 0, 0),
    new THREE.Vector3(-8.5, 0, 0),
    new THREE.Vector3(0, 0, 10.5),
    new THREE.Vector3(0, 0, -10.5),
  ];

  return {group, obstacles, spawnPoints, pickupSpots, animatedFlags};
}
