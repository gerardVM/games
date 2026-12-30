import * as THREE from 'three';
import type {CharacterId} from './characters';

export interface AnimalRig {
  root: THREE.Group;
  body: THREE.Group;
  head?: THREE.Object3D;
  limbs: THREE.Object3D[];
  weaponPivot?: THREE.Object3D;
  tailPivot?: THREE.Object3D;
  extraPart?: THREE.Object3D; // e.g., pufferfish spines, dolphin water ring, scorpion left pincer
  hitMeshes: THREE.Mesh[];
  muzzleLocal: THREE.Vector3;
  height: number;
  baseBodyY: number;
  hoverFloat?: boolean;
}

// Cached procedural textures so we never duplicate canvas work across spawns
const textureCache = new Map<string, THREE.CanvasTexture>();

function getOrCreateTexture(
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const existing = textureCache.get(key);
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  textureCache.set(key, tex);
  return tex;
}

function getContactShadowTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('contact_shadow', 128, 128, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
    grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.22)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
}

function getCanadianSweaterTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('canadian_sweater', 256, 256, (ctx, w, h) => {
    // Cozy red knitted wool base
    ctx.fillStyle = '#c81e1e';
    ctx.fillRect(0, 0, w, h);

    // Subtle knit rows
    ctx.strokeStyle = 'rgba(127, 29, 29, 0.35)';
    ctx.lineWidth = 2;
    for (let y = 0; y < h; y += 8) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Crisp white central band (like a classic Team Canada sweater)
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 62, w, 132);

    // Dark crimson accent trim stripes
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 56, w, 8);
    ctx.fillRect(0, 192, w, 8);

    // Draw bold Canadian Maple Leaf on front (+Z maps near center) & back
    const drawMapleLeaf = (cx: number, cy: number, s: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(0, -40);
      ctx.lineTo(8, -22);
      ctx.lineTo(20, -26);
      ctx.lineTo(15, -8);
      ctx.lineTo(36, -12);
      ctx.lineTo(28, 2);
      ctx.lineTo(38, 12);
      ctx.lineTo(16, 15);
      ctx.lineTo(20, 26);
      ctx.lineTo(4, 22);
      ctx.lineTo(4, 40);
      ctx.lineTo(-4, 40);
      ctx.lineTo(-4, 22);
      ctx.lineTo(-20, 26);
      ctx.lineTo(-16, 15);
      ctx.lineTo(-38, 12);
      ctx.lineTo(-28, 2);
      ctx.lineTo(-36, -12);
      ctx.lineTo(-15, -8);
      ctx.lineTo(-20, -26);
      ctx.lineTo(-8, -22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawMapleLeaf(w * 0.25, h * 0.5, 1.05);
    drawMapleLeaf(w * 0.75, h * 0.5, 1.05);
  });
}

function getGiraffeSpotTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('giraffe_spots', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#92400e';
    const spots = [
      [34, 38, 22],
      [110, 28, 18],
      [195, 52, 24],
      [68, 110, 26],
      [162, 126, 22],
      [230, 140, 18],
      [36, 198, 24],
      [124, 212, 25],
      [210, 222, 20],
    ];
    for (const [x, y, r] of spots) {
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.78, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function getCamelBlanketTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('vila_camel_blanket', 512, 256, (ctx, w, h) => {
    // Festive Vila village woven blanket
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 26, w, 24);
    ctx.fillRect(0, 206, w, 24);
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 68, w, 120);

    // Subtle village diamond trim along edges
    ctx.fillStyle = '#fef3c7';
    for (let x = 14; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 76);
      ctx.lineTo(x + 9, 86);
      ctx.lineTo(x, 96);
      ctx.lineTo(x - 9, 86);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, 160);
      ctx.lineTo(x + 9, 170);
      ctx.lineTo(x, 180);
      ctx.lineTo(x - 9, 170);
      ctx.closePath();
      ctx.fill();
    }

    // Bold woven "VILA" village crest on both sides of Adri's blanket!
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 54px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VILA', w * 0.25, h * 0.5);
    ctx.fillText('VILA', w * 0.75, h * 0.5);
  });
}

function getMushroomCapTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('magic_mushroom_cap', 256, 256, (ctx, w, h) => {
    // Iridescent psychedelic magic mushroom gradient
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#581c87');
    grad.addColorStop(0.35, '#9333ea');
    grad.addColorStop(0.7, '#db2777');
    grad.addColorStop(1, '#3b0764');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Swirling mystic cyan & gold glow rings
    const dots: [number, number, number, string][] = [
      [38, 42, 20, '#22d3ee'],
      [128, 36, 24, '#fde047'],
      [215, 50, 18, '#f472b6'],
      [75, 118, 26, '#38bdf8'],
      [178, 122, 24, '#fef08a'],
      [32, 192, 20, '#c084fc'],
      [125, 200, 22, '#22d3ee'],
      [220, 194, 21, '#fde047'],
    ];
    for (const [x, y, r, col] of dots) {
      const glow = ctx.createRadialGradient(x, y, 2, x, y, r * 1.2);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.55, col);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function getUsFlagVestTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('us_stars_stripes_vest', 256, 256, (ctx, w, h) => {
    // Classic red & white vertical stripes with blue star-spangled yoke
    const stripeW = w / 12;
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#f8fafc';
      ctx.fillRect(i * stripeW, 0, stripeW + 1, h);
    }
    // Navy star field upper band
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, 0, w, 92);
    ctx.fillStyle = '#ffffff';
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 8; col++) {
        const sx = 16 + col * 32 + (row % 2) * 14;
        const sy = 26 + row * 36;
        ctx.beginPath();
        ctx.arc(sx, sy, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

function getPufferTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('puffer_skin', 256, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#eab308');
    grad.addColorStop(0.55, '#fde047');
    grad.addColorStop(0.7, '#fefce8');
    grad.addColorStop(1, '#fffbeb');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c2410c';
    const spots = [
      [42, 48, 13],
      [96, 36, 11],
      [165, 52, 15],
      [220, 44, 12],
      [68, 92, 12],
      [135, 86, 14],
      [200, 96, 11],
    ];
    for (const [x, y, r] of spots) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function getMeerkatTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('meerkat_fur', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d6a36c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#784421';
    for (let y = 32; y < h; y += 36) {
      ctx.fillRect(0, y, w, 12);
    }
  });
}

function mat(
  color: number,
  roughness = 0.55,
  metalness = 0.05,
  extra: Partial<THREE.MeshStandardMaterialParameters> = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra,
  });
}

function addEyes(
  parent: THREE.Object3D,
  xSep: number,
  y: number,
  z: number,
  radius = 0.11,
  hitMeshes?: THREE.Mesh[],
) {
  const whiteMat = mat(0xffffff, 0.25, 0.05);
  const pupilMat = mat(0x0f172a, 0.15, 0.1);
  const glintMat = mat(0xffffff, 0.1, 0, {emissive: 0xffffff, emissiveIntensity: 0.4});

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 10), whiteMat);
    eye.position.set(side * xSep, y, z);
    parent.add(eye);
    hitMeshes?.push(eye);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.56, 10, 8),
      pupilMat,
    );
    pupil.position.set(side * xSep, y, z + radius * 0.62);
    parent.add(pupil);

    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.22, 8, 6),
      glintMat,
    );
    glint.position.set(side * xSep + radius * 0.22, y + radius * 0.22, z + radius * 0.92);
    parent.add(glint);
  }
}

function addShadowDisc(root: THREE.Group, radius: number) {
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 24),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);
}

function enableShadows(group: THREE.Object3D, hitMeshes: THREE.Mesh[]) {
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (m.geometry.type !== 'CircleGeometry') {
        m.castShadow = true;
        m.receiveShadow = true;
        hitMeshes.push(m);
      }
    }
  });
}

export function buildAnimalModel(id: CharacterId): AnimalRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const limbs: THREE.Object3D[] = [];
  const hitMeshes: THREE.Mesh[] = [];
  let head: THREE.Object3D | undefined;
  let weaponPivot: THREE.Object3D | undefined;
  let tailPivot: THREE.Object3D | undefined;
  let extraPart: THREE.Object3D | undefined;
  let muzzleLocal = new THREE.Vector3(0, 1.0, 1.1);
  let height = 1.9;
  let baseBodyY = 0;
  let hoverFloat = false;

  switch (id) {
    // 1. JULIUS — SCORPION
    case 'julius': {
      addShadowDisc(root, 1.15);
      baseBodyY = 0.42;
      body.position.y = baseBodyY;
      height = 1.75;
      muzzleLocal.set(0, 1.45, 0.95);

      const shellMat = mat(0xea580c, 0.28, 0.22);
      const darkShellMat = mat(0x9a3412, 0.42, 0.15);
      const venomMat = mat(0x84cc16, 0.2, 0.1, {
        emissive: 0x65a30d,
        emissiveIntensity: 0.65,
      });

      // Armored cephalothorax + segmented carapace
      const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), shellMat);
      thorax.scale.set(1.05, 0.56, 1.32);
      body.add(thorax);

      for (let i = 0; i < 3; i++) {
        const plate = new THREE.Mesh(
          new THREE.CylinderGeometry(0.56 - i * 0.08, 0.6 - i * 0.08, 0.22, 14),
          i % 2 === 0 ? darkShellMat : shellMat,
        );
        plate.rotation.x = Math.PI / 2;
        plate.position.set(0, 0.06, -0.25 - i * 0.24);
        body.add(plate);
      }

      addEyes(body, 0.22, 0.22, 0.66, 0.12);

      // 6 scuttling articulated legs
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const legPivot = new THREE.Group();
          legPivot.position.set(side * 0.52, -0.05, 0.32 - i * 0.34);
          const upper = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.05, 0.55, 8),
            darkShellMat,
          );
          upper.position.set(side * 0.2, -0.14, 0);
          upper.rotation.z = side * 0.72;
          legPivot.add(upper);
          body.add(legPivot);
          limbs.push(legPivot);
        }
      }

      // Twin big front pincers
      for (const side of [-1, 1]) {
        const pincerGroup = new THREE.Group();
        pincerGroup.position.set(side * 0.52, 0.05, 0.62);
        const arm = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.08, 0.52, 10),
          shellMat,
        );
        arm.rotation.x = Math.PI / 2;
        arm.position.set(side * 0.15, 0, 0.22);
        pincerGroup.add(arm);

        const clawMain = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 12, 10),
          shellMat,
        );
        clawMain.scale.set(0.8, 0.65, 1.35);
        clawMain.position.set(side * 0.22, 0.02, 0.58);
        pincerGroup.add(clawMain);

        const clawTip = new THREE.Mesh(
          new THREE.ConeGeometry(0.11, 0.34, 8),
          darkShellMat,
        );
        clawTip.rotation.x = Math.PI / 2;
        clawTip.position.set(side * 0.1, 0.02, 0.84);
        pincerGroup.add(clawTip);

        body.add(pincerGroup);
        if (side === 1) weaponPivot = pincerGroup;
        else extraPart = pincerGroup;
      }

      // Iconic curved overhead scorpion tail + glowing green venom stinger
      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.18, -0.78);
      const segPositions: [number, number, number, number][] = [
        [0, 0.22, -0.15, -0.4],
        [0, 0.58, -0.12, 0.15],
        [0, 0.94, 0.08, 0.65],
        [0, 1.18, 0.42, 1.15],
      ];
      segPositions.forEach(([sx, sy, sz, rx], idx) => {
        const seg = new THREE.Mesh(
          new THREE.SphereGeometry(0.19 - idx * 0.015, 12, 10),
          idx % 2 === 0 ? shellMat : darkShellMat,
        );
        seg.scale.set(0.95, 1.25, 1.1);
        seg.position.set(sx, sy, sz);
        seg.rotation.x = rx;
        tailPivot!.add(seg);
      });

      const venomBulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 12, 10),
        venomMat,
      );
      venomBulb.position.set(0, 1.18, 0.72);
      tailPivot.add(venomBulb);

      const stinger = new THREE.Mesh(
        new THREE.ConeGeometry(0.09, 0.42, 10),
        venomMat,
      );
      stinger.rotation.x = Math.PI / 2 + 0.35;
      stinger.position.set(0, 1.1, 0.98);
      tailPivot.add(stinger);
      body.add(tailPivot);
      break;
    }

    // 2. ADRI — CAMEL
    case 'adri': {
      addShadowDisc(root, 1.05);
      baseBodyY = 0.92;
      body.position.y = baseBodyY;
      height = 2.25;
      muzzleLocal.set(0, 1.72, 1.25);

      const furMat = mat(0xd99b43, 0.78, 0.02);
      const darkFurMat = mat(0x925e1e, 0.85, 0.02);
      const blanketMat = mat(0xffffff, 0.72, 0.02, {map: getCamelBlanketTexture()});

      // Torso
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), furMat);
      torso.scale.set(0.92, 0.85, 1.48);
      body.add(torso);

      // Decorative woven desert blanket
      const blanket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.63, 0.65, 0.72, 16, 1, true),
        blanketMat,
      );
      blanket.rotation.x = Math.PI / 2;
      blanket.position.set(0, 0.04, -0.02);
      body.add(blanket);

      // Two classic rounded camel humps
      for (const hz of [0.24, -0.34]) {
        const hump = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), furMat);
        hump.scale.set(0.9, 1.2, 1.0);
        hump.position.set(0, 0.56, hz);
        body.add(hump);
      }

      // 4 knobby camel legs
      const legCoords: [number, number][] = [
        [-0.36, 0.5],
        [0.36, 0.5],
        [-0.36, -0.52],
        [0.36, -0.52],
      ];
      for (const [lx, lz] of legCoords) {
        const legPivot = new THREE.Group();
        legPivot.position.set(lx, -0.25, lz);
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.09, 0.78, 10),
          furMat,
        );
        leg.position.y = -0.34;
        legPivot.add(leg);
        const hoof = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.14, 0.16, 10),
          darkFurMat,
        );
        hoof.position.y = -0.7;
        legPivot.add(hoof);
        body.add(legPivot);
        limbs.push(legPivot);
      }

      // Long curved neck & cheeky camel head
      head = new THREE.Group();
      head.position.set(0, 0.22, 0.74);
      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.24, 0.85, 12),
        furMat,
      );
      neck.rotation.x = 0.28;
      neck.position.set(0, 0.32, 0.14);
      head.add(neck);

      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), furMat);
      skull.scale.set(0.92, 0.86, 1.38);
      skull.position.set(0, 0.76, 0.38);
      head.add(skull);

      // Cute puffy cheeks / muzzle
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), darkFurMat);
      snout.scale.set(1.05, 0.72, 1.15);
      snout.position.set(0, 0.68, 0.72);
      head.add(snout);

      // Floppy ears
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), darkFurMat);
        ear.scale.set(1.2, 0.6, 0.6);
        ear.position.set(side * 0.28, 0.96, 0.24);
        head.add(ear);
      }
      addEyes(head, 0.18, 0.85, 0.62, 0.09);

      // Rustic Vila village woven straw hat perched proudly on Adri's head!
      const strawMat = mat(0xfde68a, 0.82, 0.0);
      const hatBandMat = mat(0xb91c1c, 0.65, 0.02);
      const hatBrim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.48, 0.06, 16),
        strawMat,
      );
      hatBrim.position.set(0, 1.03, 0.34);
      head.add(hatBrim);
      const hatCrown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.28, 0.22, 14),
        strawMat,
      );
      hatCrown.position.set(0, 1.15, 0.34);
      head.add(hatCrown);
      const hatRibbon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.275, 0.285, 0.06, 14),
        hatBandMat,
      );
      hatRibbon.position.set(0, 1.07, 0.34);
      head.add(hatRibbon);

      body.add(head);
      weaponPivot = head;

      // Tufted tail
      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.05, -0.88);
      const tailStick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.04, 0.5, 8),
        darkFurMat,
      );
      tailStick.rotation.x = -0.35;
      tailStick.position.set(0, -0.18, -0.1);
      tailPivot.add(tailStick);
      body.add(tailPivot);
      break;
    }

    // 3. GERI — MAGIC MUSHROOM
    case 'geri': {
      addShadowDisc(root, 0.94);
      baseBodyY = 0.25;
      body.position.y = baseBodyY;
      height = 1.92;
      muzzleLocal.set(0, 1.18, 0.95);

      const stalkMat = mat(0xf3e8ff, 0.55, 0.05);
      const capMat = mat(0xffffff, 0.22, 0.14, {
        map: getMushroomCapTexture(),
        emissive: 0x581c87,
        emissiveIntensity: 0.32,
      });
      const gillMat = mat(0x22d3ee, 0.3, 0.1, {
        emissive: 0x06b6d4,
        emissiveIntensity: 0.45,
      });
      const glowCyanSpot = mat(0x67e8f9, 0.18, 0.1, {
        emissive: 0x22d3ee,
        emissiveIntensity: 0.85,
      });
      const glowGoldSpot = mat(0xfef08a, 0.18, 0.1, {
        emissive: 0xfacc15,
        emissiveIntensity: 0.8,
      });

      // Luminous mystic mushroom stalk body
      const stalk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.52, 0.95, 16),
        stalkMat,
      );
      stalk.position.y = 0.52;
      body.add(stalk);

      addEyes(body, 0.17, 0.68, 0.44, 0.12);

      // Oversized glowing psychedelic magic mushroom dome cap
      head = new THREE.Group();
      head.position.y = 0.96;
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
        capMat,
      );
      cap.scale.set(1.06, 0.88, 1.06);
      head.add(cap);

      // Glowing bioluminescent cyan gills under the cap
      const gills = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.42, 0.12, 20), gillMat);
      gills.position.y = -0.02;
      head.add(gills);

      // Raised bioluminescent neon-cyan & golden spots on the cap!
      const spotDirs = [
        [0, 0.78, 0.12],
        [0.6, 0.46, 0.4],
        [-0.58, 0.48, 0.4],
        [0.5, 0.46, -0.5],
        [-0.52, 0.48, -0.46],
        [0, 0.46, 0.76],
      ];
      spotDirs.forEach(([sx, sy, sz], idx) => {
        const spot = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 10, 8),
          idx % 2 === 0 ? glowCyanSpot : glowGoldSpot,
        );
        spot.scale.set(1, 0.55, 1);
        spot.position.set(sx, sy, sz);
        head!.add(spot);
      });

      // Orbiting halo of floating magic spore sparkles above Geri's cap!
      extraPart = new THREE.Group();
      extraPart.position.y = 0.82;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const orb = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.11, 0),
          i % 2 === 0 ? glowCyanSpot : glowGoldSpot,
        );
        orb.position.set(Math.cos(a) * 0.92, Math.sin(i * 1.4) * 0.14, Math.sin(a) * 0.92);
        extraPart.add(orb);
      }
      head.add(extraPart);
      body.add(head);

      // Stubby legs
      for (const side of [-1, 1]) {
        const legPivot = new THREE.Group();
        legPivot.position.set(side * 0.24, 0.15, 0);
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), stalkMat);
        foot.scale.set(0.9, 0.75, 1.25);
        foot.position.set(0, -0.22, 0.06);
        legPivot.add(foot);
        body.add(legPivot);
        limbs.push(legPivot);
      }

      // Stubby magic hands holding a shimmering cyan spore crystal
      for (const side of [-1, 1]) {
        const armPivot = new THREE.Group();
        armPivot.position.set(side * 0.48, 0.58, 0.12);
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.24, 6, 10), stalkMat);
        arm.rotation.z = side * 0.7;
        arm.rotation.x = 0.5;
        armPivot.add(arm);
        if (side === 1) {
          const wandOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glowCyanSpot);
          wandOrb.position.set(0.16, 0.05, 0.22);
          armPivot.add(wandOrb);
          weaponPivot = armPivot;
        }
        body.add(armPivot);
      }
      break;
    }

    // 4. ROSSY — PIG AS POLICE
    case 'rossy': {
      addShadowDisc(root, 0.9);
      baseBodyY = 0.45;
      body.position.y = baseBodyY;
      height = 2.0;
      muzzleLocal.set(0.45, 1.05, 1.05);

      const pigPink = mat(0xf9a8d4, 0.52, 0.02);
      const snoutPink = mat(0xf472b6, 0.45, 0.02);
      const navyUniform = mat(0x1e3a8a, 0.65, 0.08);
      const darkBlue = mat(0x0f172a, 0.4, 0.2);
      const goldBrass = mat(0xfacc15, 0.22, 0.85);
      const sirenBlue = mat(0x3b82f6, 0.2, 0.1, {emissive: 0x2563eb, emissiveIntensity: 0.7});
      const sirenRed = mat(0xef4444, 0.2, 0.1, {emissive: 0xdc2626, emissiveIntensity: 0.7});

      // Police tunic torso + belt + brass badge
      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.54, 0.92, 16),
        navyUniform,
      );
      torso.position.y = 0.44;
      body.add(torso);

      const belt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 0.13, 16),
        darkBlue,
      );
      belt.position.y = 0.18;
      body.add(belt);

      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.08), goldBrass);
      buckle.position.set(0, 0.18, 0.53);
      body.add(buckle);

      const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldBrass);
      badge.scale.set(1, 1.15, 0.35);
      badge.position.set(-0.2, 0.62, 0.47);
      body.add(badge);

      // Pig head + snout + pointy ears + police cap + aviator shades!
      head = new THREE.Group();
      head.position.set(0, 1.16, 0);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.44, 16, 14), pigPink);
      head.add(skull);

      const snout = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.2, 0.2, 14),
        snoutPink,
      );
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.04, 0.44);
      head.add(snout);

      for (const side of [-1, 1]) {
        const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), darkBlue);
        nostril.position.set(side * 0.065, -0.04, 0.54);
        head.add(nostril);

        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 8), pigPink);
        ear.position.set(side * 0.3, 0.34, 0.04);
        ear.rotation.z = -side * 0.45;
        ear.rotation.x = 0.25;
        head.add(ear);

        // Cool aviator sunglasses lenses
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.05), darkBlue);
        lens.position.set(side * 0.14, 0.1, 0.42);
        head.add(lens);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.04), goldBrass);
      bridge.position.set(0, 0.12, 0.42);
      head.add(bridge);

      // Crisp Peaked Police Cap
      const capTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.38, 0.22, 16),
        navyUniform,
      );
      capTop.position.set(0, 0.42, 0);
      head.add(capTop);
      const capBrim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.44, 0.06, 16, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
        darkBlue,
      );
      capBrim.position.set(0, 0.31, 0.14);
      head.add(capBrim);
      const capEmblem = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), goldBrass);
      capEmblem.scale.set(1, 1.2, 0.4);
      capEmblem.position.set(0, 0.44, 0.42);
      head.add(capEmblem);
      body.add(head);

      // Curly pink piggy tail
      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.24, -0.52);
      const tailRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.038, 8, 14), snoutPink);
      tailRing.rotation.y = Math.PI / 2;
      tailPivot.add(tailRing);
      body.add(tailPivot);

      // Police boots/legs
      for (const side of [-1, 1]) {
        const legPivot = new THREE.Group();
        legPivot.position.set(side * 0.22, 0, 0);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.45, 10), darkBlue);
        leg.position.y = -0.22;
        legPivot.add(leg);
        body.add(legPivot);
        limbs.push(legPivot);
      }

      // Right arm holding Siren Pulse Blaster with red & blue beacons!
      weaponPivot = new THREE.Group();
      weaponPivot.position.set(0.54, 0.62, 0.12);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.32, 6, 10), navyUniform);
      arm.rotation.x = Math.PI / 2;
      arm.position.z = 0.18;
      weaponPivot.add(arm);

      const blasterBody = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.56), darkBlue);
      blasterBody.position.set(0, 0.02, 0.52);
      weaponPivot.add(blasterBody);

      const redBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), sirenRed);
      redBeacon.position.set(-0.07, 0.15, 0.58);
      weaponPivot.add(redBeacon);

      const blueBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), sirenBlue);
      blueBeacon.position.set(0.07, 0.15, 0.58);
      weaponPivot.add(blueBeacon);
      body.add(weaponPivot);
      break;
    }

    // 5. PAK — GIRAFFE WITH CANADIAN SWEATER
    case 'pak': {
      addShadowDisc(root, 0.95);
      baseBodyY = 0.92;
      body.position.y = baseBodyY;
      height = 2.85;
      muzzleLocal.set(0, 2.35, 1.05);

      const spotMat = mat(0xffffff, 0.65, 0.02, {map: getGiraffeSpotTexture()});
      const sweaterMat = mat(0xffffff, 0.85, 0.0, {map: getCanadianSweaterTexture()});
      const hoofMat = mat(0x451a03, 0.5, 0.1);
      const redKnit = mat(0xdc2626, 0.85, 0.0);
      const whiteKnit = mat(0xf8fafc, 0.85, 0.0);

      // Torso dressed in the Canadian Maple Leaf knitted sweater!
      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.5, 1.15, 18),
        sweaterMat,
      );
      torso.rotation.x = Math.PI / 2;
      body.add(torso);

      // Cozy ribbed white sweater hem & red collar cuffs
      const frontRib = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.08, 10, 18),
        whiteKnit,
      );
      frontRib.position.set(0, 0, 0.55);
      body.add(frontRib);

      const backRib = new THREE.Mesh(
        new THREE.TorusGeometry(0.48, 0.08, 10, 18),
        redKnit,
      );
      backRib.position.set(0, 0, -0.55);
      body.add(backRib);

      // Long giraffe legs
      const legCoords: [number, number][] = [
        [-0.3, 0.42],
        [0.3, 0.42],
        [-0.3, -0.44],
        [0.3, -0.44],
      ];
      for (const [lx, lz] of legCoords) {
        const legPivot = new THREE.Group();
        legPivot.position.set(lx, -0.22, lz);
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.075, 0.85, 10),
          spotMat,
        );
        leg.position.y = -0.32;
        legPivot.add(leg);
        const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.16, 10), hoofMat);
        hoof.position.y = -0.7;
        legPivot.add(hoof);
        body.add(legPivot);
        limbs.push(legPivot);
      }

      // Tall spotted giraffe neck with sweater turtleneck + smiling head + ossicones
      head = new THREE.Group();
      head.position.set(0, 0.25, 0.45);

      const turtleneck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.3, 0.42, 14),
        redKnit,
      );
      turtleneck.position.set(0, 0.24, 0.04);
      head.add(turtleneck);

      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.22, 1.15, 14),
        spotMat,
      );
      neck.position.set(0, 0.92, 0.08);
      head.add(neck);

      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), spotMat);
      skull.scale.set(0.95, 0.9, 1.4);
      skull.position.set(0, 1.54, 0.24);
      head.add(skull);

      // Cute ossicone horns & ears
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.24, 8), spotMat);
        horn.position.set(side * 0.11, 1.84, 0.15);
        head.add(horn);
        const hornTip = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), hoofMat);
        hornTip.position.set(side * 0.11, 1.97, 0.15);
        head.add(hornTip);

        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), spotMat);
        ear.scale.set(1.4, 0.55, 0.6);
        ear.position.set(side * 0.28, 1.66, 0.08);
        head.add(ear);
      }

      addEyes(head, 0.16, 1.62, 0.44, 0.09);
      body.add(head);
      weaponPivot = head;

      // Tail
      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.05, -0.62);
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.52, 8), spotMat);
      tail.rotation.x = -0.3;
      tail.position.set(0, -0.2, -0.08);
      tailPivot.add(tail);
      body.add(tailPivot);
      break;
    }

    // 6. BICHO — BICHO BOLA (PILLBUG INSECT)
    case 'bicho': {
      addShadowDisc(root, 0.95);
      baseBodyY = 0.55;
      body.position.y = baseBodyY;
      height = 1.35;
      muzzleLocal.set(0, 0.72, 1.05);

      const shellMain = mat(0x4338ca, 0.26, 0.38);
      const shellAlt = mat(0x312e81, 0.35, 0.32);
      const bellyMat = mat(0x94a3b8, 0.65, 0.1);
      const amberGlow = mat(0xf59e0b, 0.2, 0.2, {emissive: 0xd97706, emissiveIntensity: 0.45});

      // Overlapping pillbug armored shell segments!
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), bellyMat);
      core.scale.set(1.0, 0.72, 1.35);
      body.add(core);

      for (let i = -2; i <= 2; i++) {
        const arc = new THREE.Mesh(
          new THREE.SphereGeometry(0.66 - Math.abs(i) * 0.05, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
          i % 2 === 0 ? shellMain : shellAlt,
        );
        arc.scale.set(1.08, 0.9, 0.42);
        arc.position.set(0, 0.06, i * 0.27);
        body.add(arc);
      }

      // Glowing amber cartoon eyes + twitching antennae
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), amberGlow);
        eye.position.set(side * 0.24, 0.06, 0.76);
        body.add(eye);

        const ant = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.035, 0.48, 8),
          shellMain,
        );
        ant.rotation.x = 0.75;
        ant.rotation.z = -side * 0.35;
        ant.position.set(side * 0.22, 0.28, 0.88);
        body.add(ant);
      }

      // 6 scurrying little pillbug feet
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const legPivot = new THREE.Group();
          legPivot.position.set(side * 0.46, -0.22, 0.34 - i * 0.34);
          const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.24, 6, 8), shellAlt);
          leg.rotation.z = side * 0.35;
          leg.position.y = -0.15;
          legPivot.add(leg);
          body.add(legPivot);
          limbs.push(legPivot);
        }
      }
      extraPart = body;
      break;
    }

    // 7. MIKI — RHINO
    case 'miki': {
      addShadowDisc(root, 1.25);
      baseBodyY = 0.78;
      body.position.y = baseBodyY;
      height = 1.95;
      muzzleLocal.set(0, 1.12, 1.45);

      const rhinoGray = mat(0x64748b, 0.62, 0.12);
      const armorGray = mat(0x475569, 0.48, 0.22);
      const ivoryHorn = mat(0xfef3c7, 0.28, 0.08);
      const accentAmber = mat(0xf59e0b, 0.35, 0.25);

      // Chunky heavyweight torso + shoulder armor plates
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 14), rhinoGray);
      torso.scale.set(1.02, 0.88, 1.38);
      body.add(torso);

      const shoulderPlate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.79, 0.76, 0.48, 16),
        armorGray,
      );
      shoulderPlate.rotation.x = Math.PI / 2;
      shoulderPlate.position.set(0, 0.04, 0.26);
      body.add(shoulderPlate);

      const band = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.06, 8, 20), accentAmber);
      band.position.set(0, 0.04, 0.26);
      body.add(band);

      // Heavy stomping pillar legs
      const legCoords: [number, number][] = [
        [-0.46, 0.5],
        [0.46, 0.5],
        [-0.46, -0.52],
        [0.46, -0.52],
      ];
      for (const [lx, lz] of legCoords) {
        const legPivot = new THREE.Group();
        legPivot.position.set(lx, -0.22, lz);
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.2, 0.62, 12),
          armorGray,
        );
        leg.position.y = -0.26;
        legPivot.add(leg);
        body.add(legPivot);
        limbs.push(legPivot);
      }

      // Fierce rhino head + giant ivory main horn & secondary horn
      head = new THREE.Group();
      head.position.set(0, 0.14, 0.82);

      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 0.82), rhinoGray);
      skull.position.set(0, 0.04, 0.24);
      head.add(skull);

      const bigHorn = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.68, 12), ivoryHorn);
      bigHorn.rotation.x = 0.42;
      bigHorn.position.set(0, 0.44, 0.62);
      head.add(bigHorn);

      const smallHorn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 10), ivoryHorn);
      smallHorn.rotation.x = 0.2;
      smallHorn.position.set(0, 0.42, 0.24);
      head.add(smallHorn);

      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 8), armorGray);
        ear.position.set(side * 0.32, 0.4, -0.05);
        ear.rotation.z = -side * 0.3;
        head.add(ear);
      }

      addEyes(head, 0.28, 0.14, 0.52, 0.095);
      body.add(head);
      weaponPivot = head;
      break;
    }

    // 8. ALBERT — US BALD EAGLE DRESSED IN STARS & STRIPES
    case 'albert': {
      addShadowDisc(root, 1.0);
      baseBodyY = 0.92;
      body.position.y = baseBodyY;
      height = 2.15;
      hoverFloat = true;
      muzzleLocal.set(0, 1.25, 1.15);

      const eagleBrown = mat(0x5c3317, 0.68, 0.04);
      const whiteFeathers = mat(0xf8fafc, 0.55, 0.02);
      const beakGold = mat(0xf59e0b, 0.3, 0.15);
      const usVestMat = mat(0xffffff, 0.65, 0.04, {map: getUsFlagVestTexture()});
      const navyBlue = mat(0x1e3a8a, 0.5, 0.08);
      const starGold = mat(0xfef08a, 0.25, 0.45);

      // Bald eagle chest wearing Stars & Stripes US vest!
      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.5, 0.95, 18),
        usVestMat,
      );
      torso.position.y = 0.25;
      body.add(torso);

      const lowerBody = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), eagleBrown);
      lowerBody.scale.set(1, 0.72, 1.12);
      lowerBody.position.y = -0.18;
      body.add(lowerBody);

      // Golden eagle talons tucked below
      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.32, 8), beakGold);
        leg.position.set(side * 0.2, -0.5, 0.08);
        body.add(leg);
        const claw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.26), beakGold);
        claw.position.set(side * 0.2, -0.66, 0.14);
        body.add(claw);
      }

      // Iconic snowy-white Bald Eagle head + fierce hooked yellow beak + Uncle Sam Top Hat!
      head = new THREE.Group();
      head.position.set(0, 0.92, 0.1);

      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), whiteFeathers);
      skull.scale.set(1.0, 0.96, 1.08);
      head.add(skull);

      // Hooked golden eagle beak
      const beakTop = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.42, 8), beakGold);
      beakTop.rotation.x = Math.PI / 2 + 0.18;
      beakTop.position.set(0, -0.02, 0.46);
      head.add(beakTop);

      addEyes(head, 0.18, 0.08, 0.32, 0.095);

      // Uncle Sam Stars & Stripes Top Hat!
      const hatBrim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 0.06, 18),
        navyBlue,
      );
      hatBrim.position.set(0, 0.34, 0);
      head.add(hatBrim);

      const hatCrown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.33, 0.3, 0.48, 18),
        usVestMat,
      );
      hatCrown.position.set(0, 0.58, 0);
      head.add(hatCrown);

      const hatBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.315, 0.31, 0.14, 18),
        navyBlue,
      );
      hatBand.position.set(0, 0.42, 0);
      head.add(hatBand);

      const frontStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), starGold);
      frontStar.position.set(0, 0.42, 0.32);
      head.add(frontStar);

      body.add(head);

      // Broad flapping chocolate-brown Bald Eagle wings!
      for (const side of [-1, 1]) {
        const wingPivot = new THREE.Group();
        wingPivot.position.set(side * 0.44, 0.38, -0.02);

        const wingMain = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.12, 0.52), eagleBrown);
        wingMain.position.set(side * 0.42, 0, -0.04);
        wingPivot.add(wingMain);

        const wingTip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 6), eagleBrown);
        wingTip.rotation.z = -side * Math.PI * 0.5;
        wingTip.scale.set(0.35, 1, 1);
        wingTip.position.set(side * 1.0, 0, -0.08);
        wingPivot.add(wingTip);

        body.add(wingPivot);
        limbs.push(wingPivot);
      }

      // White fanned eagle tail feathers
      tailPivot = new THREE.Group();
      tailPivot.position.set(0, -0.1, -0.46);
      for (const ang of [-0.32, 0, 0.32]) {
        const feather = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.58), whiteFeathers);
        feather.rotation.y = ang;
        feather.rotation.x = -0.18;
        feather.position.set(ang * 0.42, 0.02, -0.24);
        tailPivot.add(feather);
      }
      body.add(tailPivot);
      break;
    }

    // 9. MORE — SURICATO (MEERKAT)
    case 'more': {
      addShadowDisc(root, 0.72);
      baseBodyY = 0.42;
      body.position.y = baseBodyY;
      height = 1.85;
      muzzleLocal.set(0, 1.05, 0.95);

      const furMat = mat(0xffffff, 0.76, 0.02, {map: getMeerkatTexture()});
      const creamBelly = mat(0xfef3c7, 0.8, 0.0);
      const darkPatch = mat(0x291a0e, 0.65, 0.05);
      const bandanaRed = mat(0xdc2626, 0.7, 0.02);
      const woodMat = mat(0x92400e, 0.7, 0.05);

      // Upright slender meerkat torso
      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.34, 0.96, 14),
        furMat,
      );
      torso.position.y = 0.46;
      body.add(torso);

      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), creamBelly);
      belly.scale.set(0.85, 1.35, 0.6);
      belly.position.set(0, 0.42, 0.14);
      body.add(belly);

      // Desert bandana scarf
      const bandana = new THREE.Mesh(
        new THREE.TorusGeometry(0.26, 0.065, 8, 16),
        bandanaRed,
      );
      bandana.rotation.x = Math.PI / 2;
      bandana.position.y = 0.92;
      body.add(bandana);

      // Alert meerkat head with iconic dark eye masks & pointy nose
      head = new THREE.Group();
      head.position.set(0, 1.18, 0.04);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), creamBelly);
      skull.scale.set(1.02, 0.92, 1.1);
      head.add(skull);

      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 8), darkPatch);
      nose.rotation.x = Math.PI / 2;
      nose.position.set(0, -0.04, 0.38);
      head.add(nose);

      for (const side of [-1, 1]) {
        const patch = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), darkPatch);
        patch.scale.set(1.1, 0.95, 0.5);
        patch.position.set(side * 0.15, 0.05, 0.28);
        head.add(patch);

        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), darkPatch);
        ear.position.set(side * 0.28, 0.16, -0.04);
        head.add(ear);
      }
      addEyes(head, 0.15, 0.06, 0.32, 0.07);
      body.add(head);

      // Nimble legs
      for (const side of [-1, 1]) {
        const legPivot = new THREE.Group();
        legPivot.position.set(side * 0.16, 0.02, 0);
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.34, 6, 8), furMat);
        leg.position.y = -0.2;
        legPivot.add(leg);
        body.add(legPivot);
        limbs.push(legPivot);
      }

      // Upright balancing tail
      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.12, -0.32);
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.85, 8), darkPatch);
      tail.rotation.x = -0.45;
      tail.position.set(0, 0.26, -0.22);
      tailPivot.add(tail);
      body.add(tailPivot);

      // Desert Y-Slingshot in right paw!
      weaponPivot = new THREE.Group();
      weaponPivot.position.set(0.34, 0.68, 0.22);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.28, 8), woodMat);
      weaponPivot.add(handle);
      for (const side of [-1, 1]) {
        const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.24, 8), woodMat);
        prong.position.set(side * 0.09, 0.2, 0);
        prong.rotation.z = -side * 0.45;
        weaponPivot.add(prong);
      }
      const bandRubber = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.04), bandanaRed);
      bandRubber.position.set(0, 0.28, -0.02);
      weaponPivot.add(bandRubber);
      body.add(weaponPivot);
      break;
    }

    // 10. SERCH — GALLINA ATACA CON RAQUETA (CHICKEN WITH TENNIS RACKET)
    case 'serch': {
      addShadowDisc(root, 0.92);
      baseBodyY = 0.48;
      body.position.y = baseBodyY;
      height = 1.92;
      muzzleLocal.set(0.55, 1.05, 1.15);

      const featherWhite = mat(0xf8fafc, 0.68, 0.02);
      const combRed = mat(0xef4444, 0.42, 0.04);
      const beakOrange = mat(0xf59e0b, 0.35, 0.08);
      const racketGreen = mat(0x16a34a, 0.28, 0.35);
      const gripBlack = mat(0x1e293b, 0.75, 0.05);
      const stringYellow = mat(0xfef08a, 0.4, 0.1, {
        wireframe: false,
        transparent: true,
        opacity: 0.72,
      });

      // Plump cartoon chicken body
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 14), featherWhite);
      torso.scale.set(0.95, 1.05, 1.15);
      torso.position.y = 0.42;
      body.add(torso);

      // Ruffled tail feathers
      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.52, -0.58);
      for (const ang of [-0.3, 0, 0.3]) {
        const feather = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 8), featherWhite);
        feather.rotation.x = -0.7;
        feather.rotation.z = ang;
        feather.position.set(ang * 0.45, 0.18, -0.14);
        tailPivot.add(feather);
      }
      body.add(tailPivot);

      // Chicken head + sporty sweatband + red bobbing comb + wattle + golden beak
      head = new THREE.Group();
      head.position.set(0, 1.12, 0.2);

      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), featherWhite);
      head.add(skull);

      // Sporty red sweatband around forehead
      const sweatband = new THREE.Mesh(
        new THREE.TorusGeometry(0.34, 0.055, 8, 18),
        combRed,
      );
      sweatband.rotation.x = Math.PI / 2;
      sweatband.position.y = 0.14;
      head.add(sweatband);

      // 3-lobe red chicken comb
      for (let i = 0; i < 3; i++) {
        const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.12 - i * 0.015, 10, 8), combRed);
        lobe.position.set(0, 0.38 - i * 0.04, 0.12 - i * 0.16);
        head.add(lobe);
      }

      // Golden beak + red wattle
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 8), beakOrange);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, -0.02, 0.44);
      head.add(beak);

      const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), combRed);
      wattle.scale.set(0.8, 1.25, 0.8);
      wattle.position.set(0, -0.18, 0.32);
      head.add(wattle);

      addEyes(head, 0.18, 0.06, 0.29, 0.09);
      body.add(head);

      // Orange chicken legs
      for (const side of [-1, 1]) {
        const legPivot = new THREE.Group();
        legPivot.position.set(side * 0.2, -0.02, 0);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.44, 8), beakOrange);
        leg.position.y = -0.22;
        legPivot.add(leg);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.32), beakOrange);
        foot.position.set(0, -0.44, 0.08);
        legPivot.add(foot);
        body.add(legPivot);
        limbs.push(legPivot);
      }

      // Left balancing wing
      const leftWing = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), featherWhite);
      leftWing.scale.set(0.45, 0.9, 1.35);
      leftWing.position.set(-0.56, 0.48, 0);
      body.add(leftWing);

      // RIGHT WING + BIG CARTOON TENNIS RACKET!
      weaponPivot = new THREE.Group();
      weaponPivot.position.set(0.56, 0.56, 0.12);

      const rightWing = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), featherWhite);
      rightWing.scale.set(0.55, 0.85, 1.2);
      rightWing.position.set(0.06, 0, 0.12);
      weaponPivot.add(rightWing);

      // Racket handle
      const rHandle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.05, 0.48, 10),
        gripBlack,
      );
      rHandle.rotation.x = Math.PI / 2 - 0.35;
      rHandle.position.set(0.08, 0.08, 0.42);
      weaponPivot.add(rHandle);

      // Racket oval frame
      const rRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.36, 0.05, 10, 22),
        racketGreen,
      );
      rRim.scale.set(0.85, 1.15, 1);
      rRim.position.set(0.08, 0.34, 0.88);
      weaponPivot.add(rRim);

      // Racket string bed with crisscross grid bars
      const rBed = new THREE.Mesh(new THREE.CircleGeometry(0.32, 18), stringYellow);
      rBed.scale.set(0.85, 1.15, 1);
      rBed.position.set(0.08, 0.34, 0.88);
      weaponPivot.add(rBed);
      const rBedBack = rBed.clone();
      rBedBack.rotation.y = Math.PI;
      weaponPivot.add(rBedBack);

      body.add(weaponPivot);
      break;
    }

    // 11. KIK — PEZ GLOBO (PUFFERFISH)
    case 'kik': {
      addShadowDisc(root, 0.96);
      baseBodyY = 1.05;
      body.position.y = baseBodyY;
      height = 1.85;
      hoverFloat = true;
      muzzleLocal.set(0, 1.08, 1.15);

      const skinMat = mat(0xffffff, 0.38, 0.05, {map: getPufferTexture()});
      const spikeMat = mat(0xfef08a, 0.32, 0.12);
      const finMat = mat(0xfb7185, 0.45, 0.05);
      const lipMat = mat(0xf43f5e, 0.35, 0.05);

      // Spherical plump pufferfish body
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.66, 20, 16), skinMat);
      body.add(sphere);

      // Big surprised googly cartoon eyes + pouty O-shaped lips!
      addEyes(body, 0.27, 0.22, 0.56, 0.15);

      const lips = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.055, 10, 16), lipMat);
      lips.position.set(0, -0.08, 0.66);
      body.add(lips);

      // 14 radial cartoon spikes around the globe (expand when attacking!)
      extraPart = new THREE.Group();
      const spikeDirs = [
        [0, 1, 0],
        [0, -1, 0],
        [1, 0.35, 0],
        [-1, 0.35, 0],
        [0.7, 0.6, 0.45],
        [-0.7, 0.6, 0.45],
        [0.7, 0.6, -0.45],
        [-0.7, 0.6, -0.45],
        [0.7, -0.5, 0.45],
        [-0.7, -0.5, 0.45],
        [0.7, -0.5, -0.45],
        [-0.7, -0.5, -0.45],
        [0, 0.55, -0.82],
        [0, -0.3, -0.92],
      ];
      const up = new THREE.Vector3(0, 1, 0);
      for (const [dx, dy, dz] of spikeDirs) {
        const dir = new THREE.Vector3(dx, dy, dz).normalize();
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 8), spikeMat);
        spike.position.copy(dir).multiplyScalar(0.74);
        spike.quaternion.setFromUnitVectors(up, dir);
        extraPart.add(spike);
      }
      body.add(extraPart);

      // Fluttering coral side fins + cute tail fin
      for (const side of [-1, 1]) {
        const finPivot = new THREE.Group();
        finPivot.position.set(side * 0.64, -0.05, 0.05);
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 8), finMat);
        fin.scale.set(0.28, 1, 1);
        fin.rotation.z = -side * Math.PI * 0.5;
        fin.position.set(side * 0.16, 0, 0);
        finPivot.add(fin);
        body.add(finPivot);
        limbs.push(finPivot);
      }

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -0.68);
      const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 8), finMat);
      tailFin.scale.set(0.3, 1, 1);
      tailFin.rotation.x = -Math.PI / 2;
      tailFin.position.z = -0.18;
      tailPivot.add(tailFin);
      body.add(tailPivot);
      break;
    }
  }

  enableShadows(body, hitMeshes);

  return {
    root,
    body,
    head,
    limbs,
    weaponPivot,
    tailPivot,
    extraPart,
    hitMeshes,
    muzzleLocal,
    height,
    baseBodyY,
    hoverFloat,
  };
}

/**
 * Procedural per-frame character animation controller — animates walk cycle,
 * hover float, character-specific attacks (tennis racket swing, scorpion tail
 * lash, pufferfish inflation, pillbug curl roll, rhino charge), and hit squash.
 */
export function animateAnimalRig(
  rig: AnimalRig,
  id: CharacterId,
  elapsed: number,
  moveSpeedRatio: number, // 0..1
  attackTimer: number, // counts down from 0.35 -> 0
  specialTimer: number, // counts down from 0.8 -> 0
  hitFlash: number, // counts down from 0.25 -> 0
  isRolling = false,
) {
  const walkFreq = id === 'bicho' || id === 'julius' || id === 'more' ? 15 : 10;
  const stride = Math.sin(elapsed * walkFreq) * moveSpeedRatio;

  // Hover vs grounded bounce
  if (rig.hoverFloat) {
    rig.body.position.y =
      rig.baseBodyY + Math.sin(elapsed * 3.6) * 0.14 + Math.abs(stride) * 0.05;
  } else {
    rig.body.position.y =
      rig.baseBodyY + Math.abs(Math.sin(elapsed * walkFreq)) * 0.11 * moveSpeedRatio;
  }

  // Slight joyful body tilt while running
  rig.body.rotation.z = Math.cos(elapsed * walkFreq) * 0.06 * moveSpeedRatio;
  rig.body.rotation.x = moveSpeedRatio * 0.08;

  // Limb stride / wing flap / flutter animation
  rig.limbs.forEach((limb, idx) => {
    const phase = idx % 2 === 0 ? 1 : -1;
    if (id === 'albert') {
      // Majestic Bald Eagle wing flap!
      const flapSpeed = 7.5 + moveSpeedRatio * 5 + (attackTimer > 0 ? 8 : 0);
      limb.rotation.z = Math.sin(elapsed * flapSpeed) * 0.45 * phase;
    } else if (id === 'kik') {
      limb.rotation.y = Math.sin(elapsed * (9 + moveSpeedRatio * 8) + idx * Math.PI) * 0.48;
    } else if (id === 'julius' || id === 'bicho') {
      limb.rotation.y = Math.sin(elapsed * walkFreq + idx * 1.4) * 0.42 * moveSpeedRatio;
    } else {
      limb.rotation.x = stride * 0.65 * phase;
    }
  });

  // Tail wag
  if (rig.tailPivot && id !== 'julius') {
    rig.tailPivot.rotation.y = Math.sin(elapsed * (5 + moveSpeedRatio * 6)) * 0.38;
  }

  // Magic Mushroom floating glowing spore orb halo rotation
  if (id === 'geri' && rig.extraPart) {
    rig.extraPart.rotation.y = elapsed * 2.4;
  }

  // Character-specific ATTACK animations
  const atk = Math.max(0, Math.min(1, attackTimer / 0.32));
  const atkWave = Math.sin(atk * Math.PI);

  // Reset default forward thrust before character overrides
  rig.body.position.z = 0;

  if (id === 'serch' && rig.weaponPivot) {
    // Dramatic tennis racket forehand swing!
    rig.weaponPivot.rotation.y = -0.5 + atkWave * 1.95;
    rig.weaponPivot.rotation.x = -atkWave * 0.45;
  } else if (id === 'julius' && rig.tailPivot) {
    // Scorpion arched tail lashes forward to fire venom!
    rig.tailPivot.rotation.x = atkWave * 0.65;
    if (rig.weaponPivot) rig.weaponPivot.rotation.y = -atkWave * 0.45;
    if (rig.extraPart) rig.extraPart.rotation.y = atkWave * 0.45;
  } else if (id === 'kik') {
    // Pufferfish puffs up big when shooting & HUGE on Mega Puff special!
    const puff =
      1 + atkWave * 0.25 + (specialTimer > 0 ? Math.sin(Math.min(1, specialTimer) * Math.PI) * 0.58 : 0);
    rig.body.scale.set(puff, puff, puff);
  } else if (id === 'geri' && rig.head) {
    // Magic Mushroom cap bounces & pulses when lobbing mystic spores
    rig.head.position.y = 0.96 + atkWave * 0.26;
    rig.head.scale.set(1 + atkWave * 0.16, 1 - atkWave * 0.12, 1 + atkWave * 0.16);
  } else if (id === 'pak' && rig.head) {
    // Giraffe neck whips forward for maple snipe
    rig.head.rotation.x = atkWave * 0.36;
  } else if (id === 'adri' && rig.head) {
    // Vila Camel head jerks forward spitting
    rig.head.rotation.x = atkWave * 0.42;
  } else if (id === 'miki' && rig.head) {
    // MIKI RHINO HEADBUTT STRIKE! Lowers horn, thrusts body forward, and slams head!
    const slam = Math.sin(atk * Math.PI * 1.25);
    rig.body.position.z = atkWave * 0.65;
    rig.body.rotation.x = moveSpeedRatio * 0.08 + atkWave * 0.35;
    rig.head.rotation.x = slam * 0.72;
  } else if (id === 'albert' && rig.head) {
    // US Bald Eagle swoops forward firing Star-Spangled Bolts!
    rig.body.rotation.x = moveSpeedRatio * 0.14 + atkWave * 0.28;
  } else if (rig.weaponPivot) {
    // Recoil kickback for Rossy's blaster / More's slingshot
    rig.weaponPivot.rotation.x = -atkWave * 0.38;
  }

  // Bicho Roly-Poly Turbo Roll spin!
  if (id === 'bicho' && isRolling) {
    rig.body.rotation.x = elapsed * 18;
    rig.body.scale.set(1.08, 1.25, 0.85);
  } else if (id !== 'kik') {
    // Squash-and-stretch on hit flash
    const hitSquash = hitFlash > 0 ? Math.sin((hitFlash / 0.25) * Math.PI) * 0.22 : 0;
    rig.body.scale.set(1 + hitSquash, 1 - hitSquash * 0.7, 1 + hitSquash);
  }
}
