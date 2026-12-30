import * as THREE from 'three';
import type {CharacterId} from './characters';

export interface FpsViewmodel {
  group: THREE.Group;
  primaryPart: THREE.Object3D;
  secondaryPart?: THREE.Object3D;
}

function m(
  color: number,
  roughness = 0.45,
  metalness = 0.1,
  extra: Partial<THREE.MeshStandardMaterialParameters> = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({color, roughness, metalness, ...extra});
}

/**
 * Builds a character-specific first-person viewmodel mounted in camera space
 * (so each of the 11 fighters has an unmistakable foreground weapon/limb in FPS POV).
 */
export function buildFpsViewmodel(id: CharacterId): FpsViewmodel {
  const group = new THREE.Group();
  const primaryPart = new THREE.Group();
  let secondaryPart: THREE.Object3D | undefined;
  group.add(primaryPart);

  switch (id) {
    // JULIUS: Scorpion pincers & overhead glowing lime venom stinger tip
    case 'julius': {
      const shell = m(0xea580c, 0.28, 0.22);
      const venom = m(0x84cc16, 0.2, 0.1, {emissive: 0x65a30d, emissiveIntensity: 0.75});

      const rightClaw = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), shell);
      rightClaw.scale.set(0.75, 0.65, 1.5);
      rightClaw.position.set(0.42, -0.34, -0.62);
      primaryPart.add(rightClaw);

      const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 10), venom);
      stinger.rotation.x = -Math.PI / 2;
      stinger.position.set(0.36, -0.18, -0.78);
      primaryPart.add(stinger);

      const leftClaw = rightClaw.clone();
      leftClaw.position.set(-0.42, -0.34, -0.62);
      secondaryPart = leftClaw;
      group.add(leftClaw);
      break;
    }

    // ADRI: Vila Camel golden hoof + Vila woven sleeve & foamy spit launcher
    case 'adri': {
      const fur = m(0xd99b43, 0.75, 0.02);
      const vilaTeal = m(0x0f766e, 0.7, 0.05);
      const foam = m(0x7dd3fc, 0.2, 0.1, {emissive: 0x0284c7, emissiveIntensity: 0.4});

      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.34, 12), vilaTeal);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(0.36, -0.34, -0.58);
      primaryPart.add(cuff);

      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), fur);
      muzzle.position.set(0.36, -0.32, -0.78);
      primaryPart.add(muzzle);

      const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), foam);
      bubble.position.set(0.36, -0.26, -0.88);
      primaryPart.add(bubble);
      break;
    }

    // GERI: Magic Mushroom glowing cyan-violet mystic crystal orb
    case 'geri': {
      const stalk = m(0xf3e8ff, 0.55, 0.05);
      const crystal = m(0x22d3ee, 0.15, 0.15, {emissive: 0xa855f7, emissiveIntensity: 0.9});
      const goldOrb = m(0xfde047, 0.2, 0.2, {emissive: 0xeab308, emissiveIntensity: 0.7});

      const hand = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.2, 6, 10), stalk);
      hand.rotation.x = Math.PI / 2;
      hand.position.set(0.38, -0.35, -0.58);
      primaryPart.add(hand);

      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), crystal);
      gem.position.set(0.36, -0.22, -0.76);
      primaryPart.add(gem);
      secondaryPart = gem;

      const mini = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), goldOrb);
      mini.position.set(0.24, -0.14, -0.72);
      primaryPart.add(mini);
      break;
    }

    // ROSSY: Police Pig navy Siren Pulse Blaster with flashing red/blue beacons
    case 'rossy': {
      const darkBlue = m(0x0f172a, 0.35, 0.35);
      const navy = m(0x1e3a8a, 0.6, 0.1);
      const sirenRed = m(0xef4444, 0.2, 0.1, {emissive: 0xdc2626, emissiveIntensity: 0.9});
      const sirenBlue = m(0x3b82f6, 0.2, 0.1, {emissive: 0x2563eb, emissiveIntensity: 0.9});

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.5), darkBlue);
      body.position.set(0.36, -0.3, -0.68);
      primaryPart.add(body);

      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.12), navy);
      grip.position.set(0.36, -0.44, -0.55);
      primaryPart.add(grip);

      const rLight = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), sirenRed);
      rLight.position.set(0.31, -0.19, -0.74);
      primaryPart.add(rLight);

      const bLight = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), sirenBlue);
      bLight.position.set(0.41, -0.19, -0.74);
      primaryPart.add(bLight);
      break;
    }

    // PAK: Canadian Giraffe red-white sweater cuff + spinning red Maple Leaf
    case 'pak': {
      const redKnit = m(0xdc2626, 0.85, 0.0);
      const whiteKnit = m(0xf8fafc, 0.85, 0.0);
      const leafGold = m(0xfef08a, 0.3, 0.2, {emissive: 0xeab308, emissiveIntensity: 0.4});

      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.36, 14), redKnit);
      sleeve.rotation.x = Math.PI / 2;
      sleeve.position.set(0.38, -0.35, -0.56);
      primaryPart.add(sleeve);

      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.025, 8, 14), whiteKnit);
      cuff.position.set(0.38, -0.35, -0.72);
      primaryPart.add(cuff);

      const mapleDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 6), redKnit);
      mapleDisc.position.set(0.32, -0.24, -0.82);
      primaryPart.add(mapleDisc);
      secondaryPart = mapleDisc;

      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), leafGold);
      dot.position.set(0.32, -0.22, -0.82);
      primaryPart.add(dot);
      break;
    }

    // JAVI: Bicho Bola metallic indigo shell disc launcher
    case 'bicho': {
      const shell = m(0x4338ca, 0.26, 0.45);
      const glow = m(0x38bdf8, 0.2, 0.2, {emissive: 0x0284c7, emissiveIntensity: 0.65});

      const disc = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.055, 8, 16), shell);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(0.36, -0.32, -0.72);
      primaryPart.add(disc);
      secondaryPart = disc;

      const core = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), glow);
      core.position.set(0.36, -0.32, -0.72);
      primaryPart.add(core);
      break;
    }

    // MIKI: Rhino giant ivory NOSE HORN dead-center-low for headbutt smashes!
    case 'miki': {
      const ivory = m(0xfef3c7, 0.28, 0.08);
      const rhinoGray = m(0x64748b, 0.58, 0.14);

      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.36), rhinoGray);
      snout.position.set(0, -0.44, -0.58);
      primaryPart.add(snout);

      const bigHorn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 12), ivory);
      bigHorn.rotation.x = -0.38;
      bigHorn.position.set(0, -0.22, -0.74);
      primaryPart.add(bigHorn);
      break;
    }

    // ALBERT: US Bald Eagle feathered brown wings + Stars & Stripes cuff + US star bolt
    case 'albert': {
      const eagleBrown = m(0x5c3317, 0.68, 0.04);
      const usBlue = m(0x1d4ed8, 0.4, 0.15, {emissive: 0x1d4ed8, emissiveIntensity: 0.35});
      const usRed = m(0xef4444, 0.3, 0.15, {emissive: 0xdc2626, emissiveIntensity: 0.55});

      const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.44), eagleBrown);
      rightWing.rotation.z = 0.25;
      rightWing.position.set(0.46, -0.34, -0.64);
      primaryPart.add(rightWing);

      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), usBlue);
      star.position.set(0.36, -0.22, -0.78);
      primaryPart.add(star);
      secondaryPart = star;

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 16), usRed);
      ring.position.set(0.36, -0.22, -0.78);
      primaryPart.add(ring);
      break;
    }

    // MORE: Meerkat wooden Y-slingshot with taut red band
    case 'more': {
      const wood = m(0x92400e, 0.72, 0.05);
      const rubber = m(0xdc2626, 0.55, 0.02);

      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.26, 8), wood);
      handle.position.set(0.36, -0.38, -0.64);
      primaryPart.add(handle);

      for (const side of [-1, 1]) {
        const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.22, 8), wood);
        prong.position.set(0.36 + side * 0.08, -0.2, -0.64);
        prong.rotation.z = -side * 0.42;
        primaryPart.add(prong);
      }

      const band = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.028, 0.03), rubber);
      band.position.set(0.36, -0.14, -0.62);
      primaryPart.add(band);
      break;
    }

    // SERCH: Chicken gripping the green-and-yellow Tennis Racket in right foreground!
    case 'serch': {
      const grip = m(0x1e293b, 0.75, 0.05);
      const frame = m(0x16a34a, 0.28, 0.35);
      const strings = m(0xfef08a, 0.4, 0.1, {transparent: true, opacity: 0.72});

      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.3, 10), grip);
      handle.rotation.z = 0.2;
      handle.position.set(0.42, -0.44, -0.62);
      primaryPart.add(handle);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 10, 20), frame);
      rim.scale.set(0.82, 1.15, 1);
      rim.rotation.y = -0.35;
      rim.position.set(0.36, -0.16, -0.72);
      primaryPart.add(rim);

      const bed = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), strings);
      bed.scale.set(0.82, 1.15, 1);
      bed.rotation.y = -0.35;
      bed.position.set(0.36, -0.16, -0.72);
      primaryPart.add(bed);
      break;
    }

    // KIK: Pufferfish golden spikes & bubbly dart rim
    case 'kik': {
      const spikeMat = m(0xfde047, 0.3, 0.15, {emissive: 0xca8a04, emissiveIntensity: 0.4});
      const finMat = m(0xfb7185, 0.45, 0.05);

      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 8), finMat);
      fin.scale.set(0.3, 1, 1);
      fin.rotation.z = 1.1;
      fin.position.set(0.42, -0.36, -0.58);
      primaryPart.add(fin);

      for (const offset of [-0.08, 0, 0.08]) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.24, 6), spikeMat);
        spike.rotation.x = -Math.PI / 2;
        spike.position.set(0.34 + offset, -0.26, -0.74);
        primaryPart.add(spike);
      }
      break;
    }
  }

  return {group, primaryPart, secondaryPart};
}

export function animateFpsViewmodel(
  vm: FpsViewmodel,
  id: CharacterId,
  elapsed: number,
  moveSpeedRatio: number,
  attackTimer: number,
) {
  // Subtle walk bob
  const bobX = Math.cos(elapsed * 9) * 0.022 * moveSpeedRatio;
  const bobY = Math.abs(Math.sin(elapsed * 9)) * 0.024 * moveSpeedRatio;

  const atk = Math.max(0, Math.min(1, attackTimer / 0.32));
  const wave = Math.sin(atk * Math.PI);

  vm.primaryPart.position.set(bobX, -bobY, 0);
  vm.primaryPart.rotation.set(0, 0, 0);

  if (id === 'miki') {
    // Miki rhino headbutt: lowers horn & thrusts aggressively forward!
    vm.primaryPart.position.z = -wave * 0.28;
    vm.primaryPart.position.y = -bobY - wave * 0.08;
    vm.primaryPart.rotation.x = -wave * 0.45;
  } else if (id === 'serch') {
    // Serch tennis racket swings across the view!
    vm.primaryPart.position.x = bobX - wave * 0.26;
    vm.primaryPart.rotation.y = wave * 1.15;
    vm.primaryPart.rotation.z = wave * 0.5;
  } else {
    // Crisp weapon recoil kickback
    vm.primaryPart.position.z = wave * 0.14;
    vm.primaryPart.rotation.x = wave * 0.22;
  }

  if (vm.secondaryPart && (id === 'geri' || id === 'pak' || id === 'bicho' || id === 'albert')) {
    vm.secondaryPart.rotation.y = elapsed * 4.2;
  }
}
