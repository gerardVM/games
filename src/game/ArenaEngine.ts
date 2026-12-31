import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {
  CHARACTERS,
  CHARACTER_MAP,
  type CharacterId,
  type CharacterSpec,
} from './characters';
import {animateAnimalRig, buildAnimalModel, type AnimalRig} from './animalModels';
import {
  ARENA_HALF_D,
  ARENA_HALF_W,
  buildArenaByScene,
  disposeArenaGroup,
  type ArenaLightingConfig,
  type ArenaObstacle,
  type GunshipRig,
  type SceneId,
  type SmokePlume,
} from './arena';
import {arcadeAudio} from './audio';
import {
  animateFpsViewmodel,
  buildFpsViewmodel,
  type FpsViewmodel,
} from './fpsViewmodel';
import {readGamepadPlayInput, triggerGamepadRumble} from './gamepad';

export type GameMode = 'select' | 'playing' | 'gameover';

export interface KillFeedItem {
  id: number;
  killer: string;
  victim: string;
  attack: string;
  isPlayerKiller: boolean;
  timestamp: number;
}

export interface FighterScoreRow {
  id: string;
  characterId: CharacterId;
  name: string;
  species: string;
  kills: number;
  deaths: number;
  hp: number;
  maxHp: number;
  isPlayer: boolean;
}

export interface MinimapObstacle {
  x: number;
  z: number;
  radius: number;
  kind: ArenaObstacle['kind'];
}

export interface MinimapFighter {
  id: string;
  x: number;
  z: number;
  y: number;
  yaw: number;
  isPlayer: boolean;
  alive: boolean;
  flying: boolean;
}

export interface MinimapPoint {
  x: number;
  z: number;
  active: boolean;
}

export interface MinimapSnapshot {
  arenaHalfW: number;
  arenaHalfD: number;
  obstacles: MinimapObstacle[];
  fighters: MinimapFighter[];
  pickups: MinimapPoint[];
  tntBoxes: MinimapPoint[];
}

export interface HudSnapshot {
  mode: GameMode;
  playerHp: number;
  playerMaxHp: number;
  specialReadyRatio: number; // 0..1
  specialCooldownRemaining: number;
  jetpackGas: number;
  jetpackMaxGas: number;
  jetpackActive: boolean;
  kills: number;
  deaths: number;
  streak: number;
  timeRemaining: number;
  aliveBots: number;
  killFeed: KillFeedItem[];
  scoreboard: FighterScoreRow[];
  hitMarkerAlpha: number;
  damageFlashAlpha: number;
  poisoned: boolean;
  lockedTargetName: string | null;
  lockedTargetHp: number;
  lockedTargetMaxHp: number;
  lockedTargetIsTnt: boolean;
  autoFiring: boolean;
  playerRespawning: boolean;
  minimap: MinimapSnapshot;
}

interface FighterEntity {
  id: string;
  spec: CharacterSpec;
  isPlayer: boolean;
  rig: AnimalRig;
  jetpackFlame: THREE.Group;
  labelSprite: THREE.Sprite;
  hpBarFill: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  velY: number;
  knockVel: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  jetpackGas: number;
  jetpackActive: boolean;
  jetpackLockout: number;
  jetpackParticleAccum: number;
  fireCooldown: number;
  specialCooldown: number;
  attackAnim: number;
  specialAnim: number;
  hitFlash: number;
  poisonTimer: number;
  poisonOwnerId: string | null;
  slowTimer: number;
  chargeTimer: number;
  chargeDir: THREE.Vector3;
  chargeHitSet: Set<string>;
  respawnTimer: number;
  kills: number;
  deaths: number;
  sirenToggle: boolean;
  // AI state
  aiStrafeDir: number;
  aiStrafeTimer: number;
  aiTargetId: string | null;
  aiRetargetTimer: number;
  aiJetpackTimer: number;
  aiJetpackCooldown: number;
}

interface ProjectileEntity {
  mesh: THREE.Object3D;
  ownerId: string;
  spec: CharacterSpec;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  radius: number;
  damage: number;
  life: number;
  gravity: number;
  bouncesLeft: number;
  piercing: boolean;
  hitIds: Set<string>;
  knockback: number;
  poisonOnHit: boolean;
  slowOnHit: boolean;
  explodeCloud: boolean;
  spinRate: number;
}

interface SporeCloudEntity {
  mesh: THREE.Mesh;
  ownerId: string;
  pos: THREE.Vector3;
  radius: number;
  life: number;
  tickTimer: number;
}

interface ParticleEntity {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
}

interface PickupEntity {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  active: boolean;
  respawnTimer: number;
}

interface TntBoxEntity {
  id: string;
  mesh: THREE.Group;
  beacon: THREE.Mesh;
  hpBarFill: THREE.Mesh;
  pos: THREE.Vector3;
  hp: number;
  maxHp: number;
  active: boolean;
  respawnTimer: number;
  hitFlash: number;
}

interface ExplosionVfx {
  sphere: THREE.Mesh;
  ring: THREE.Mesh;
  life: number;
  maxLife: number;
  maxRadius: number;
}

type CrosshairLockTarget =
  | {kind: 'fighter'; fighter: FighterEntity}
  | {kind: 'tnt'; tnt: TntBoxEntity};

const MATCH_DURATION = 90;
const BOT_COUNT = 6;
export const PLAYER_HP_MULTIPLIER = 2.5;
export const JETPACK_MAX_GAS = 5.0; // 5 seconds full burn
export const JETPACK_RECHARGE_SECONDS = 30.0; // 30 seconds full recovery
const JETPACK_RECHARGE_RATE = JETPACK_MAX_GAS / JETPACK_RECHARGE_SECONDS;
const TNT_MAX_HP = 28;
const TNT_BLAST_RADIUS = 10.5;
const TNT_RESPAWN_SECONDS = 18;
const TNT_SPAWN_COORDS: [number, number][] = [
  [8.5, 8.5],
  [-8.5, 8.5],
  [8.5, -8.5],
  [-8.5, -8.5],
  [21, 9],
  [-21, -9],
  [21, -9],
  [-21, 9],
];

// Reusable scratch vectors (zero per-frame GC churn!)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createNameLabelSprite(
  name: string,
  accentHex: string,
  isPlayer: boolean,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 64);

  ctx.fillStyle = isPlayer ? 'rgba(15, 23, 42, 0.85)' : 'rgba(15, 23, 42, 0.72)';
  ctx.beginPath();
  ctx.roundRect(16, 10, 224, 44, 12);
  ctx.fill();

  ctx.strokeStyle = isPlayer ? '#facc15' : accentHex;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isPlayer ? `${name} (YOU)` : name, 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({map: tex, transparent: true, depthTest: false});
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.4, 0.6, 1);
  return sprite;
}

function createTntCrateTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Vivid explosive crimson wood planks
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#991b1b';
  for (let y = 0; y < 256; y += 52) {
    ctx.fillRect(0, y, 256, 6);
  }

  // Dark wooden reinforcing frame
  ctx.strokeStyle = '#450a0a';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, 234, 234);

  // Bright yellow/black hazard top & bottom bands
  for (const bandY of [24, 208]) {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(22, bandY, 212, 24);
    ctx.fillStyle = '#18181b';
    for (let x = 22; x < 234; x += 28) {
      ctx.fillRect(x, bandY, 12, 24);
    }
  }

  // White label plate with bold TNT stencil
  ctx.fillStyle = '#fef2f2';
  ctx.fillRect(28, 76, 200, 104);
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 6;
  ctx.strokeRect(28, 76, 200, 104);

  ctx.fillStyle = '#dc2626';
  ctx.font = '900 76px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TNT', 128, 130);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function attachJetpackToRig(rig: AnimalRig): THREE.Group {
  const pack = new THREE.Group();
  pack.position.set(0, 0.16, -0.44);

  const tankMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.28,
    metalness: 0.78,
  });
  const harnessMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    metalness: 0.5,
  });
  const nozzleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.85,
  });

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.18), harnessMat);
  pack.add(bridge);

  const flameGroup = new THREE.Group();
  const outerFlameMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.88,
  });
  const innerFlameMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.95,
  });

  for (const sx of [-0.19, 0.19]) {
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.36, 6, 10), tankMat);
    tank.position.set(sx, 0.04, -0.08);
    tank.castShadow = true;
    pack.add(tank);

    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.16, 10), nozzleMat);
    nozzle.position.set(sx, -0.26, -0.08);
    pack.add(nozzle);

    const outerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 8), outerFlameMat);
    outerFlame.rotation.x = Math.PI;
    outerFlame.position.set(sx, -0.62, -0.08);
    flameGroup.add(outerFlame);

    const innerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.38, 8), innerFlameMat);
    innerFlame.rotation.x = Math.PI;
    innerFlame.position.set(sx, -0.5, -0.08);
    flameGroup.add(innerFlame);
  }

  flameGroup.visible = false;
  pack.add(flameGroup);
  rig.body.add(pack);
  return flameGroup;
}

export class ArenaEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private currentSceneId: SceneId = 'combat';
  private arenaGroup: THREE.Group | null = null;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private currentLighting: ArenaLightingConfig | null = null;
  private obstacles: ArenaObstacle[] = [];
  private spawnPoints: THREE.Vector3[] = [];
  private animatedFlags: THREE.Mesh[] = [];
  private gunship: GunshipRig | null = null;
  private smokePlumes: SmokePlume[] = [];
  private animatedOrbitals: THREE.Object3D[] = [];

  private fighters: FighterEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private sporeClouds: SporeCloudEntity[] = [];
  private particles: ParticleEntity[] = [];
  private pickups: PickupEntity[] = [];
  private tntBoxes: TntBoxEntity[] = [];
  private explosions: ExplosionVfx[] = [];
  private tntTexture: THREE.CanvasTexture | null = null;

  private mode: GameMode = 'select';
  private paused = false;
  private selectedCharacter: CharacterId = 'julius';
  private showcaseRig: AnimalRig | null = null;
  private showcaseAttackTimer = 0;
  private showcaseSpecialTimer = 0;

  // First-person viewmodel & controls state
  private fpsViewmodel: FpsViewmodel | null = null;
  private keys = new Set<string>();
  private joystickMove = {x: 0, z: 0};
  private aimStick = {x: 0, y: 0};
  private virtualJetpackHeld = false;
  private aimYawVel = 0;
  private aimPitchVel = 0;
  private pointerLookId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private playerPitch = 0;
  private screenShake = 0;

  // Auto-fire target lock telemetry
  private lockedTargetName: string | null = null;
  private lockedTargetHp = 0;
  private lockedTargetMaxHp = 100;
  private lockedTargetIsTnt = false;
  private autoFiring = false;

  // Match telemetry
  private timeRemaining = MATCH_DURATION;
  private playerStreak = 0;
  private killFeed: KillFeedItem[] = [];
  private nextKillId = 1;
  private hitMarkerAlpha = 0;
  private damageFlashAlpha = 0;

  // Loop & lifecycle
  private clock = new THREE.Clock();
  private elapsed = 0;
  private frameId = 0;
  private disposed = false;
  private hudEmitAccum = 0;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  // Shared particle geometry
  private particleGeo = new THREE.SphereGeometry(0.16, 6, 6);

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9b8a77);
    this.scene.fog = new THREE.FogExp2(0x9b8a77, 0.0088);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.08, 460);
    this.camera.position.set(0, 4.2, 8.2);
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);

    // Studio RoomEnvironment reflection map on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Scene 3-point lighting rig (dynamically updated per selected scene)
    this.hemiLight = new THREE.HemisphereLight(0xa3bdd6, 0x5c4c3a, 0.96);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffdfba, 2.25);
    this.keyLight.position.set(36, 48, 28);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.left = -52;
    this.keyLight.shadow.camera.right = 52;
    this.keyLight.shadow.camera.top = 52;
    this.keyLight.shadow.camera.bottom = -52;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 130;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x8bb0cf, 0.72);
    this.rimLight.position.set(-22, 18, -20);
    this.scene.add(this.rimLight);

    // Build initial combat arena
    this.loadSceneInternal('combat');

    // Build initial character showcase on the central pad
    this.setSelectedCharacter('julius');

    // Bind input & resize listeners
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.clock.start();
    this.tick();
  }

  private clearFpsViewmodel() {
    if (this.fpsViewmodel) {
      this.camera.remove(this.fpsViewmodel.group);
      this.fpsViewmodel = null;
    }
  }

  private createHealthPickup(spot: THREE.Vector3): PickupEntity {
    const g = new THREE.Group();
    g.position.set(spot.x, 0.75, spot.z);

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.75, 0.75),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        roughness: 0.3,
        metalness: 0.2,
        emissive: 0x059669,
        emissiveIntensity: 0.35,
      }),
    );
    box.castShadow = true;
    g.add(box);

    const crossMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.25,
      emissive: 0xffffff,
      emissiveIntensity: 0.25,
    });
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.82), crossMat);
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.82), crossMat);
    g.add(bar1, bar2);

    g.visible = false;
    this.scene.add(g);

    return {
      mesh: g,
      pos: spot.clone(),
      active: false,
      respawnTimer: 0,
    };
  }

  private createTntBox(id: string, x: number, z: number): TntBoxEntity {
    if (!this.tntTexture) {
      this.tntTexture = createTntCrateTexture(
        this.renderer.capabilities.getMaxAnisotropy(),
      );
    }

    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const crateMat = new THREE.MeshStandardMaterial({
      map: this.tntTexture,
      roughness: 0.68,
      metalness: 0.08,
    });
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.42, 1.42), crateMat);
    crate.position.y = 0.71;
    crate.castShadow = true;
    crate.receiveShadow = true;
    g.add(crate);

    // Top detonator cap + pulsing danger beacon
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.3, 0.16, 12),
      new THREE.MeshStandardMaterial({color: 0x18181b, roughness: 0.4, metalness: 0.6}),
    );
    cap.position.y = 1.48;
    g.add(cap);

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 10),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xff3b30,
        emissiveIntensity: 1.5,
        roughness: 0.15,
      }),
    );
    beacon.position.y = 1.66;
    g.add(beacon);

    // Compact 3D HP bar above TNT box
    const hpBg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.13),
      new THREE.MeshBasicMaterial({
        color: 0x0f172a,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
      }),
    );
    hpBg.position.set(0, 2.02, 0);
    g.add(hpBg);

    const hpBarFill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.12, 0.08),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        side: THREE.DoubleSide,
      }),
    );
    hpBarFill.position.set(0, 0, 0.01);
    hpBg.add(hpBarFill);

    g.visible = false;
    this.scene.add(g);

    return {
      id,
      mesh: g,
      beacon,
      hpBarFill,
      pos: new THREE.Vector3(x, 0, z),
      hp: TNT_MAX_HP,
      maxHp: TNT_MAX_HP,
      active: false,
      respawnTimer: 0,
      hitFlash: 0,
    };
  }

  public setSelectedCharacter(id: CharacterId) {
    this.selectedCharacter = id;
    if (this.mode !== 'select') return;

    if (this.showcaseRig) {
      this.scene.remove(this.showcaseRig.root);
      this.showcaseRig = null;
    }
    const rig = buildAnimalModel(id);
    rig.root.position.set(0, 0.14, 0);
    rig.root.scale.setScalar(1.25);
    this.scene.add(rig.root);
    this.showcaseRig = rig;
    this.showcaseAttackTimer = 0.32;
    this.emitHud();
  }

  public triggerShowcaseTaunt() {
    if (this.mode !== 'select') return;
    this.showcaseAttackTimer = 0.35;
    this.showcaseSpecialTimer = 0.75;
    const spec = CHARACTER_MAP[this.selectedCharacter];
    arcadeAudio.playAttack(spec.attackBehavior, 0.85);
    this.spawnBurst(
      new THREE.Vector3(0, 1.35, 1.15),
      new THREE.Color(spec.secondaryHex),
      10,
    );
  }

  private loadSceneInternal(sceneId: SceneId) {
    if (this.arenaGroup) {
      this.scene.remove(this.arenaGroup);
      disposeArenaGroup(this.arenaGroup);
      this.arenaGroup = null;
    }

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const built = buildArenaByScene(sceneId, maxAniso);
    this.currentSceneId = sceneId;
    this.arenaGroup = built.group;
    this.scene.add(built.group);
    this.obstacles = built.obstacles;
    this.spawnPoints = built.spawnPoints;
    this.animatedFlags = built.animatedFlags;
    this.gunship = built.gunship;
    this.smokePlumes = built.smokePlumes;
    this.animatedOrbitals = built.animatedOrbitals;
    this.currentLighting = built.lighting;

    // Apply per-scene sky background, horizon fog, tone exposure, and 3-point lighting
    const L = built.lighting;
    this.scene.background = new THREE.Color(L.background);
    this.scene.fog = new THREE.FogExp2(L.fogColor, L.fogDensity);
    this.renderer.toneMappingExposure = L.exposure;

    this.hemiLight.color.setHex(L.hemiSky);
    this.hemiLight.groundColor.setHex(L.hemiGround);
    this.hemiLight.intensity = L.hemiIntensity;

    this.keyLight.color.setHex(L.keyColor);
    this.keyLight.intensity = L.keyIntensity;
    this.keyLight.position.set(L.keyPos[0], L.keyPos[1], L.keyPos[2]);

    this.rimLight.color.setHex(L.rimColor);
    this.rimLight.intensity = L.rimIntensity;
    this.rimLight.position.set(L.rimPos[0], L.rimPos[1], L.rimPos[2]);

    // Sync health pickup positions on first load or scene swap
    while (this.pickups.length < built.pickupSpots.length) {
      this.pickups.push(
        this.createHealthPickup(built.pickupSpots[this.pickups.length]),
      );
    }
    built.pickupSpots.forEach((spot, idx) => {
      const p = this.pickups[idx];
      if (p) {
        p.pos.copy(spot);
        p.mesh.position.set(spot.x, 0.75, spot.z);
      }
    });

    // Initialize tactical TNT explosive boxes once
    if (this.tntBoxes.length === 0) {
      TNT_SPAWN_COORDS.forEach(([tx, tz], idx) => {
        this.tntBoxes.push(this.createTntBox(`tnt_${idx}`, tx, tz));
      });
    }
  }

  public setScene(sceneId: SceneId) {
    if (sceneId === this.currentSceneId && this.arenaGroup) return;
    this.loadSceneInternal(sceneId);
  }

  public startMatch(characterId: CharacterId, sceneId?: SceneId) {
    if (sceneId && sceneId !== this.currentSceneId) {
      this.loadSceneInternal(sceneId);
    }
    this.selectedCharacter = characterId;
    this.clearBattleEntities();
    this.clearFpsViewmodel();

    if (this.showcaseRig) {
      this.scene.remove(this.showcaseRig.root);
      this.showcaseRig = null;
    }

    this.mode = 'playing';
    this.paused = false;
    this.timeRemaining = MATCH_DURATION;
    this.playerStreak = 0;
    this.killFeed = [];
    this.hitMarkerAlpha = 0;
    this.damageFlashAlpha = 0;
    this.playerPitch = 0;
    this.aimYawVel = 0;
    this.aimPitchVel = 0;
    this.lockedTargetName = null;
    this.lockedTargetIsTnt = false;
    this.autoFiring = false;
    this.virtualJetpackHeld = false;
    this.joystickMove.x = 0;
    this.joystickMove.z = 0;
    this.aimStick.x = 0;
    this.aimStick.y = 0;

    // Wider immersive 1st-person field of view
    this.camera.fov = 66;
    this.camera.updateProjectionMatrix();

    // Activate arena health pickups
    this.pickups.forEach((p, idx) => {
      p.active = idx > 0;
      p.mesh.visible = p.active;
      p.respawnTimer = idx === 0 ? 6 : 0;
    });

    // Activate tactical TNT explosive boxes across the arena
    this.tntBoxes.forEach((t) => {
      t.active = true;
      t.hp = t.maxHp;
      t.respawnTimer = 0;
      t.hitFlash = 0;
      t.mesh.visible = true;
      t.mesh.position.copy(t.pos);
    });

    // Spawn Player (body mesh hidden in 1st-person POV; foreground weapon viewmodel attached to camera)
    const playerSpec = CHARACTER_MAP[characterId];
    const playerSpawn = this.spawnPoints[0].clone();
    const playerEntity = this.createFighter('player', playerSpec, true, playerSpawn);
    playerEntity.rig.root.visible = false;
    this.fighters.push(playerEntity);

    this.fpsViewmodel = buildFpsViewmodel(characterId);
    this.camera.add(this.fpsViewmodel.group);

    // Pick 6 distinct rival cartoon animals from the remaining 10
    const rivals = CHARACTERS.filter((c) => c.id !== characterId);
    for (let i = rivals.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rivals[i], rivals[j]] = [rivals[j], rivals[i]];
    }
    const chosenBots = rivals.slice(0, BOT_COUNT);
    chosenBots.forEach((botSpec, idx) => {
      const sp = this.spawnPoints[(idx + 1) % this.spawnPoints.length].clone();
      this.fighters.push(
        this.createFighter(`bot_${botSpec.id}`, botSpec, false, sp),
      );
    });

    this.emitHud();
  }

  public returnToSelect() {
    this.clearBattleEntities();
    this.clearFpsViewmodel();
    this.mode = 'select';
    this.paused = false;
    this.lockedTargetName = null;
    this.lockedTargetIsTnt = false;
    this.autoFiring = false;
    this.virtualJetpackHeld = false;
    this.camera.fov = 48;
    this.camera.updateProjectionMatrix();
    this.pickups.forEach((p) => {
      p.active = false;
      p.mesh.visible = false;
    });
    this.tntBoxes.forEach((t) => {
      t.active = false;
      t.mesh.visible = false;
    });
    this.setSelectedCharacter(this.selectedCharacter);
    this.emitHud();
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) {
      this.keys.clear();
      this.pointerLookId = null;
      this.virtualJetpackHeld = false;
      this.joystickMove.x = 0;
      this.joystickMove.z = 0;
      this.aimStick.x = 0;
      this.aimStick.y = 0;
      this.aimYawVel = 0;
      this.aimPitchVel = 0;
    }
  }

  private createFighter(
    id: string,
    spec: CharacterSpec,
    isPlayer: boolean,
    spawnPos: THREE.Vector3,
  ): FighterEntity {
    const rig = buildAnimalModel(spec.id);
    rig.root.position.copy(spawnPos);
    this.scene.add(rig.root);

    // Mount sleek twin-thruster jetpack on the back of every fighter
    const jetpackFlame = attachJetpackToRig(rig);

    // Floating name sprite + compact 3D HP bar above character
    const labelSprite = createNameLabelSprite(spec.name, spec.accentHex, isPlayer);
    labelSprite.position.set(0, rig.height + 0.85, 0);
    rig.root.add(labelSprite);

    const hpBg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 0.16),
      new THREE.MeshBasicMaterial({
        color: 0x0f172a,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      }),
    );
    hpBg.position.set(0, rig.height + 0.42, 0);
    rig.root.add(hpBg);

    const hpBarFill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.38, 0.1),
      new THREE.MeshBasicMaterial({
        color: isPlayer ? 0x22c55e : 0xf43f5e,
        side: THREE.DoubleSide,
      }),
    );
    hpBarFill.position.set(0, 0, 0.01);
    hpBg.add(hpBarFill);

    // Longer player life (2.5x base HP) so human players stay in action longer!
    const computedMaxHp = isPlayer
      ? Math.round(spec.maxHp * PLAYER_HP_MULTIPLIER)
      : spec.maxHp;

    return {
      id,
      spec,
      isPlayer,
      rig,
      jetpackFlame,
      labelSprite,
      hpBarFill,
      pos: spawnPos.clone(),
      vel: new THREE.Vector3(),
      velY: 0,
      knockVel: new THREE.Vector3(),
      yaw: Math.atan2(-spawnPos.x, -spawnPos.z),
      hp: computedMaxHp,
      maxHp: computedMaxHp,
      jetpackGas: JETPACK_MAX_GAS,
      jetpackActive: false,
      jetpackLockout: 0,
      jetpackParticleAccum: 0,
      fireCooldown: 0.4 + Math.random() * 0.4,
      specialCooldown: 2.0 + Math.random() * 2.0,
      attackAnim: 0,
      specialAnim: 0,
      hitFlash: 0,
      poisonTimer: 0,
      poisonOwnerId: null,
      slowTimer: 0,
      chargeTimer: 0,
      chargeDir: new THREE.Vector3(0, 0, 1),
      chargeHitSet: new Set(),
      respawnTimer: 0,
      kills: 0,
      deaths: 0,
      sirenToggle: false,
      aiStrafeDir: Math.random() > 0.5 ? 1 : -1,
      aiStrafeTimer: 1.5,
      aiTargetId: null,
      aiRetargetTimer: 0.5,
      aiJetpackTimer: 0,
      aiJetpackCooldown: 4 + Math.random() * 6,
    };
  }

  private clearBattleEntities() {
    for (const f of this.fighters) this.scene.remove(f.rig.root);
    this.fighters = [];

    for (const p of this.projectiles) this.scene.remove(p.mesh);
    this.projectiles = [];

    for (const c of this.sporeClouds) this.scene.remove(c.mesh);
    this.sporeClouds = [];

    for (const pt of this.particles) this.scene.remove(pt.mesh);
    this.particles = [];

    for (const ex of this.explosions) {
      this.scene.remove(ex.sphere);
      this.scene.remove(ex.ring);
    }
    this.explosions = [];
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('contextmenu', this.handleContextMenu);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (
      document.activeElement &&
      ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)
    ) {
      return;
    }
    const code = e.code;
    this.keys.add(code);

    if (this.mode === 'playing') {
      if (code === 'Space') {
        e.preventDefault();
      }
      if (code === 'KeyE') {
        const player = this.fighters.find((f) => f.isPlayer);
        if (player && player.respawnTimer <= 0) {
          this.tryTriggerSpecial(player);
        }
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleBlur = () => {
    this.keys.clear();
    this.pointerLookId = null;
    this.virtualJetpackHeld = false;
    this.joystickMove.x = 0;
    this.joystickMove.z = 0;
    this.aimStick.x = 0;
    this.aimStick.y = 0;
    this.aimYawVel = 0;
    this.aimPitchVel = 0;
  };

  public setJoystickMove(x: number, z: number) {
    this.joystickMove.x = THREE.MathUtils.clamp(x, -1, 1);
    this.joystickMove.z = THREE.MathUtils.clamp(z, -1, 1);
  }

  public setAimStick(x: number, y: number) {
    this.aimStick.x = THREE.MathUtils.clamp(x, -1, 1);
    this.aimStick.y = THREE.MathUtils.clamp(y, -1, 1);
  }

  public setJetpackHeld(held: boolean) {
    this.virtualJetpackHeld = held;
  }

  public triggerVirtualSpecial() {
    if (this.mode !== 'playing') return;
    const player = this.fighters.find((f) => f.isPlayer);
    if (player && player.respawnTimer <= 0) {
      this.tryTriggerSpecial(player);
    }
  }

  private hasClearLineOfSight(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
  ): boolean {
    const segX = bx - ax;
    const segZ = bz - az;
    const segLenSq = segX * segX + segZ * segZ;
    if (segLenSq < 0.0001) return true;

    for (const ob of this.obstacles) {
      if (ob.height < 1.3) continue; // Low crates can be shot over
      const t = Math.max(
        0,
        Math.min(1, ((ob.x - ax) * segX + (ob.z - az) * segZ) / segLenSq),
      );
      const rayY = ay + (by - ay) * t;
      if (rayY > ob.height + 0.15) continue; // Firing cleanly over obstacles while flying!
      const cx = ax + segX * t;
      const cz = az + segZ * t;
      const dSq = (ob.x - cx) * (ob.x - cx) + (ob.z - cz) * (ob.z - cz);
      const blockR = ob.radius * 0.86;
      if (dSq < blockR * blockR) {
        return false;
      }
    }
    return true;
  }

  private shapeStickAxis(raw: number, deadzone = 0.06, exponent = 1.55): number {
    const abs = Math.abs(raw);
    if (abs <= deadzone) return 0;
    const norm = Math.min(1, (abs - deadzone) / (1 - deadzone));
    return Math.sign(raw) * Math.pow(norm, exponent);
  }

  private findAimAssistTarget(
    player: FighterEntity,
  ): {
    yawDiff: number;
    pitchDiff: number;
    dist: number;
  } | null {
    const eyeY = player.pos.y + Math.max(1.42, player.rig.height * 0.84);
    const maxRange = player.spec.attackBehavior === 'seismic_slab' ? 18 : 56;
    const maxYawCone = 0.36;

    let best: {
      yawDiff: number;
      pitchDiff: number;
      dist: number;
      score: number;
    } | null = null;

    for (const f of this.fighters) {
      if (f.isPlayer || f.respawnTimer > 0) continue;

      const dx = f.pos.x - player.pos.x;
      const dz = f.pos.z - player.pos.z;
      const horizDist = Math.hypot(dx, dz);
      if (horizDist < 0.6 || horizDist > maxRange) continue;

      const targetYaw = Math.atan2(dx, dz);
      let yawDiff = targetYaw - player.yaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;

      if (Math.abs(yawDiff) > maxYawCone) continue;

      const targetY = f.pos.y + Math.max(0.85, f.rig.height * 0.56);
      const targetPitch = Math.atan2(targetY - eyeY, horizDist);
      const pitchDiff = targetPitch - this.playerPitch;
      if (Math.abs(pitchDiff) > 0.52) continue;

      if (
        !this.hasClearLineOfSight(
          player.pos.x,
          eyeY,
          player.pos.z,
          f.pos.x,
          targetY,
          f.pos.z,
        )
      ) {
        continue;
      }

      const score = Math.abs(yawDiff) + horizDist * 0.003;
      if (!best || score < best.score) {
        best = {yawDiff, pitchDiff, dist: horizDist, score};
      }
    }

    // Also assist slightly toward active TNT crates when aiming near them
    for (const t of this.tntBoxes) {
      if (!t.active) continue;
      const dx = t.pos.x - player.pos.x;
      const dz = t.pos.z - player.pos.z;
      const horizDist = Math.hypot(dx, dz);
      if (horizDist < 1.0 || horizDist > maxRange) continue;

      const targetYaw = Math.atan2(dx, dz);
      let yawDiff = targetYaw - player.yaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;

      if (Math.abs(yawDiff) > 0.24) continue;

      const targetY = 0.85;
      const targetPitch = Math.atan2(targetY - eyeY, horizDist);
      const pitchDiff = targetPitch - this.playerPitch;
      if (Math.abs(pitchDiff) > 0.42) continue;

      if (
        !this.hasClearLineOfSight(
          player.pos.x,
          eyeY,
          player.pos.z,
          t.pos.x,
          targetY,
          t.pos.z,
        )
      ) {
        continue;
      }

      const score = Math.abs(yawDiff) + 0.04 + horizDist * 0.003;
      if (!best || score < best.score) {
        best = {yawDiff, pitchDiff, dist: horizDist, score};
      }
    }

    return best
      ? {
          yawDiff: best.yawDiff,
          pitchDiff: best.pitchDiff,
          dist: best.dist,
        }
      : null;
  }

  private detectCrosshairTarget(player: FighterEntity): CrosshairLockTarget | null {
    const eyeY = player.pos.y + Math.max(1.42, player.rig.height * 0.84);
    const cosPitch = Math.cos(this.playerPitch);
    const rayX = Math.sin(player.yaw) * cosPitch;
    const rayY = Math.sin(this.playerPitch);
    const rayZ = Math.cos(player.yaw) * cosPitch;

    const maxRange = player.spec.attackBehavior === 'seismic_slab' ? 14.5 : 56;
    let bestTarget: CrosshairLockTarget | null = null;
    let bestAngError = Infinity;

    for (const f of this.fighters) {
      if (f.isPlayer || f.respawnTimer > 0) continue;

      const targetY = f.pos.y + Math.max(0.85, f.rig.height * 0.56);
      const tx = f.pos.x - player.pos.x;
      const ty = targetY - eyeY;
      const tz = f.pos.z - player.pos.z;

      const proj = tx * rayX + ty * rayY + tz * rayZ;
      if (proj < 0.5 || proj > maxRange) continue;

      const rx = tx - rayX * proj;
      const ry = ty - rayY * proj;
      const rz = tz - rayZ * proj;
      const perpDist = Math.hypot(rx, ry * 0.72, rz);
      const lockRadius = 1.18 + proj * 0.036;
      if (perpDist > lockRadius) continue;

      if (
        !this.hasClearLineOfSight(
          player.pos.x,
          eyeY,
          player.pos.z,
          f.pos.x,
          targetY,
          f.pos.z,
        )
      ) {
        continue;
      }

      const angError = perpDist / proj;
      if (angError < bestAngError) {
        bestAngError = angError;
        bestTarget = {kind: 'fighter', fighter: f};
      }
    }

    // Also allow aiming and auto-firing straight at active TNT explosive boxes!
    for (const t of this.tntBoxes) {
      if (!t.active) continue;

      const targetY = 0.85;
      const tx = t.pos.x - player.pos.x;
      const ty = targetY - eyeY;
      const tz = t.pos.z - player.pos.z;

      const proj = tx * rayX + ty * rayY + tz * rayZ;
      if (proj < 0.8 || proj > maxRange) continue;

      const rx = tx - rayX * proj;
      const ry = ty - rayY * proj;
      const rz = tz - rayZ * proj;
      const perpDist = Math.hypot(rx, ry * 0.78, rz);
      const lockRadius = 1.1 + proj * 0.032;
      if (perpDist > lockRadius) continue;

      if (
        !this.hasClearLineOfSight(
          player.pos.x,
          eyeY,
          player.pos.z,
          t.pos.x,
          targetY,
          t.pos.z,
        )
      ) {
        continue;
      }

      const angError = perpDist / proj;
      if (angError < bestAngError) {
        bestAngError = angError;
        bestTarget = {kind: 'tnt', tnt: t};
      }
    }

    return bestTarget;
  }

  private handlePointerMove = (e: PointerEvent) => {
    if (this.mode !== 'playing' || this.pointerLookId !== e.pointerId) return;
    const player = this.fighters.find((f) => f.isPlayer);
    if (!player) return;

    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    player.yaw -= dx * 0.0055;
    this.playerPitch = THREE.MathUtils.clamp(
      this.playerPitch - dy * 0.0038,
      -0.78,
      0.78,
    );
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (this.mode === 'select') {
      this.triggerShowcaseTaunt();
      return;
    }
    if (this.mode !== 'playing') return;

    if (e.button === 2) {
      const player = this.fighters.find((f) => f.isPlayer);
      if (player && player.respawnTimer <= 0) {
        this.tryTriggerSpecial(player);
      }
      return;
    }

    if (e.button === 0 && this.pointerLookId === null) {
      this.pointerLookId = e.pointerId;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (this.pointerLookId === e.pointerId) {
      this.pointerLookId = null;
    }
  };

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  // --- COMBAT & PROJECTILE FACTORY ---

  private createProjectileMesh(
    spec: CharacterSpec,
    sirenBlue: boolean,
    isSpecial: boolean,
  ): THREE.Object3D {
    const group = new THREE.Group();
    const scale = isSpecial ? 1.3 : 1.0;

    switch (spec.attackBehavior) {
      case 'venom_dart': {
        const dart = new THREE.Mesh(
          new THREE.ConeGeometry(0.18, 0.85, 8),
          new THREE.MeshStandardMaterial({
            color: 0xa3e635,
            emissive: 0x65a30d,
            emissiveIntensity: 0.8,
            roughness: 0.2,
          }),
        );
        dart.rotation.x = Math.PI / 2;
        group.add(dart);
        break;
      }
      case 'spit_glob': {
        const glob = new THREE.Mesh(
          new THREE.SphereGeometry(0.36, 12, 10),
          new THREE.MeshStandardMaterial({
            color: 0x7dd3fc,
            emissive: 0x0284c7,
            emissiveIntensity: 0.35,
            roughness: 0.15,
            transparent: true,
            opacity: 0.9,
          }),
        );
        glob.scale.set(0.9, 0.85, 1.35);
        group.add(glob);
        break;
      }
      case 'spore_lob': {
        const pod = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.38, 0),
          new THREE.MeshStandardMaterial({
            color: 0x22d3ee,
            emissive: 0xa855f7,
            emissiveIntensity: 0.85,
            roughness: 0.2,
          }),
        );
        group.add(pod);
        break;
      }
      case 'siren_pulse': {
        const col = sirenBlue ? 0x3b82f6 : 0xef4444;
        const bolt = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.16, 0.55, 6, 8),
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 0.9,
            roughness: 0.15,
          }),
        );
        bolt.rotation.x = Math.PI / 2;
        group.add(bolt);
        break;
      }
      case 'maple_shuriken': {
        // Bold spinning red Canadian Maple Star-Leaf!
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.42, 0.08, 6),
          new THREE.MeshStandardMaterial({
            color: 0xdc2626,
            emissive: 0x991b1b,
            emissiveIntensity: 0.5,
            roughness: 0.25,
          }),
        );
        group.add(disc);
        const core = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.18, 0.11, 6),
          new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: 0xeab308,
            emissiveIntensity: 0.45,
          }),
        );
        group.add(core);
        break;
      }
      case 'shell_ricochet': {
        const shell = new THREE.Mesh(
          new THREE.TorusGeometry(0.32, 0.13, 8, 14),
          new THREE.MeshStandardMaterial({
            color: 0x6366f1,
            emissive: 0x3730a3,
            emissiveIntensity: 0.6,
            roughness: 0.2,
            metalness: 0.55,
          }),
        );
        shell.rotation.x = Math.PI / 2;
        group.add(shell);
        break;
      }
      case 'seismic_slab': {
        // Short-range golden horn-headbutt impact shockwave crescent
        const arc = new THREE.Mesh(
          new THREE.TorusGeometry(0.68, 0.18, 8, 16, Math.PI),
          new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xd97706,
            emissiveIntensity: 0.7,
            roughness: 0.35,
          }),
        );
        arc.rotation.x = Math.PI / 2;
        arc.rotation.z = -Math.PI / 2;
        group.add(arc);
        break;
      }
      case 'sonar_pierce': {
        // Albert US Bald Eagle Star-Spangled Red-White-Blue Bolt!
        const outerRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.4, 0.08, 8, 18),
          new THREE.MeshStandardMaterial({
            color: 0xef4444,
            emissive: 0xdc2626,
            emissiveIntensity: 0.75,
            roughness: 0.2,
          }),
        );
        group.add(outerRing);
        const starCore = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.26, 0),
          new THREE.MeshStandardMaterial({
            color: 0xf8fafc,
            emissive: 0x3b82f6,
            emissiveIntensity: 0.9,
            roughness: 0.15,
          }),
        );
        group.add(starCore);
        break;
      }
      case 'pebble_gatling': {
        const pebble = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.22, 0),
          new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            emissive: 0xb45309,
            emissiveIntensity: 0.35,
            roughness: 0.7,
          }),
        );
        group.add(pebble);
        break;
      }
      case 'tennis_smash': {
        // Neon-yellow cartoon Tennis Ball with crisp white seam!
        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(0.3, 14, 12),
          new THREE.MeshStandardMaterial({
            color: isSpecial ? 0xfb923c : 0xd9f99d,
            emissive: isSpecial ? 0xea580c : 0x84cc16,
            emissiveIntensity: 0.55,
            roughness: 0.65,
          }),
        );
        group.add(ball);
        const seam = new THREE.Mesh(
          new THREE.TorusGeometry(0.29, 0.035, 6, 16),
          new THREE.MeshBasicMaterial({color: 0xffffff}),
        );
        group.add(seam);
        break;
      }
      case 'needle_spread': {
        const needle = new THREE.Mesh(
          new THREE.ConeGeometry(0.12, 0.68, 6),
          new THREE.MeshStandardMaterial({
            color: 0xfde047,
            emissive: 0xca8a04,
            emissiveIntensity: 0.6,
            roughness: 0.25,
          }),
        );
        needle.rotation.x = Math.PI / 2;
        group.add(needle);
        break;
      }
    }

    group.scale.setScalar(scale);
    return group;
  }

  private spawnProjectile(
    owner: FighterEntity,
    angleOffset: number,
    overrides: Partial<{
      speed: number;
      damage: number;
      bounces: number;
      gravity: number;
      life: number;
      radius: number;
      knockback: number;
      isSpecial: boolean;
      explodeCloud: boolean;
      piercing: boolean;
      aimTarget: FighterEntity | null;
      aimPoint: THREE.Vector3 | null;
    }> = {},
  ) {
    const spec = owner.spec;
    let baseYaw = owner.yaw;
    let targetPoint: THREE.Vector3 | null = overrides.aimPoint ?? null;
    if (!targetPoint && overrides.aimTarget) {
      targetPoint = new THREE.Vector3(
        overrides.aimTarget.pos.x,
        overrides.aimTarget.pos.y + Math.max(0.85, overrides.aimTarget.rig.height * 0.56),
        overrides.aimTarget.pos.z,
      );
    }
    if (targetPoint) {
      baseYaw = Math.atan2(
        targetPoint.x - owner.pos.x,
        targetPoint.z - owner.pos.z,
      );
    }
    const yaw = baseYaw + angleOffset;
    const dirX = Math.sin(yaw);
    const dirZ = Math.cos(yaw);

    const start = owner.pos.clone();
    start.x += dirX * 1.15;
    start.y =
      owner.pos.y +
      (owner.isPlayer
        ? Math.max(1.18, owner.rig.height * 0.72)
        : Math.max(0.85, owner.rig.muzzleLocal.y));
    start.z += dirZ * 1.15;

    owner.sirenToggle = !owner.sirenToggle;
    const mesh = this.createProjectileMesh(
      spec,
      owner.sirenToggle,
      Boolean(overrides.isSpecial),
    );
    mesh.position.copy(start);
    mesh.rotation.y = yaw;
    this.scene.add(mesh);

    const speed = overrides.speed ?? spec.projectileSpeed;
    const gravity =
      overrides.gravity ??
      (spec.attackBehavior === 'spore_lob'
        ? 20
        : spec.attackBehavior === 'tennis_smash'
          ? 12
          : 0);
    let vy =
      spec.attackBehavior === 'spore_lob'
        ? 7.8
        : spec.attackBehavior === 'tennis_smash'
          ? 3.4
          : 0;

    if (gravity === 0) {
      if (targetPoint) {
        const horizDist = Math.max(
          1,
          Math.hypot(targetPoint.x - start.x, targetPoint.z - start.z),
        );
        vy = ((targetPoint.y - start.y) / horizDist) * speed;
      } else if (owner.isPlayer) {
        vy = Math.sin(this.playerPitch) * speed;
      }
    }

    this.projectiles.push({
      mesh,
      ownerId: owner.id,
      spec,
      pos: start,
      vel: new THREE.Vector3(dirX * speed, vy, dirZ * speed),
      radius: overrides.radius ?? spec.projectileRadius,
      damage: overrides.damage ?? spec.damage,
      life: overrides.life ?? (spec.attackBehavior === 'seismic_slab' ? 1.05 : 2.6),
      gravity,
      bouncesLeft:
        overrides.bounces ??
        (spec.attackBehavior === 'shell_ricochet'
          ? 2
          : spec.attackBehavior === 'tennis_smash'
            ? 1
            : 0),
      piercing: overrides.piercing ?? spec.attackBehavior === 'sonar_pierce',
      hitIds: new Set(),
      knockback:
        overrides.knockback ??
        (spec.attackBehavior === 'seismic_slab'
          ? 16
          : spec.attackBehavior === 'spit_glob'
            ? 11
            : 4.5),
      poisonOnHit: spec.attackBehavior === 'venom_dart',
      slowOnHit:
        spec.attackBehavior === 'siren_pulse' ||
        spec.attackBehavior === 'maple_shuriken',
      explodeCloud: overrides.explodeCloud ?? spec.attackBehavior === 'spore_lob',
      spinRate:
        spec.attackBehavior === 'maple_shuriken' ||
        spec.attackBehavior === 'shell_ricochet' ||
        spec.attackBehavior === 'tennis_smash'
          ? 14
          : 0,
    });
  }

  private firePrimary(
    owner: FighterEntity,
    aimTarget: FighterEntity | null = null,
    aimPoint: THREE.Vector3 | null = null,
  ) {
    const spec = owner.spec;
    owner.fireCooldown = spec.fireRate;
    owner.attackAnim = 0.34;

    if (owner.isPlayer) {
      arcadeAudio.playAttack(spec.attackBehavior, 1.0);
      this.screenShake = Math.max(this.screenShake, 0.07);
    }

    if (spec.attackBehavior === 'needle_spread') {
      // Kik shoots tight 3-needle puffer dart cluster
      this.spawnProjectile(owner, -0.13, {aimTarget, aimPoint});
      this.spawnProjectile(owner, 0, {aimTarget, aimPoint});
      this.spawnProjectile(owner, 0.13, {aimTarget, aimPoint});
    } else if (spec.attackBehavior === 'tennis_smash') {
      // Serch smashes a bouncing tennis ball AND deals close-range racket whack!
      this.spawnProjectile(owner, 0, {aimTarget, aimPoint});
      this.applyMeleeArc(owner, 3.1, 16, 12);
    } else if (spec.attackBehavior === 'seismic_slab') {
      // Miki Rhino HEADBUTT SMASH
      const dirX = Math.sin(owner.yaw);
      const dirZ = Math.cos(owner.yaw);
      owner.knockVel.x += dirX * 11.5;
      owner.knockVel.z += dirZ * 11.5;
      this.applyMeleeArc(owner, 4.4, 30, 19);
      this.spawnBurst(
        new THREE.Vector3(
          owner.pos.x + dirX * 1.6,
          owner.pos.y + 1.0,
          owner.pos.z + dirZ * 1.6,
        ),
        new THREE.Color(0xf59e0b),
        10,
      );
      this.spawnProjectile(owner, 0, {
        life: 0.56,
        speed: 26,
        damage: 24,
        knockback: 16,
        aimTarget,
        aimPoint,
      });
    } else if (spec.attackBehavior === 'pebble_gatling') {
      // morenox69 rapid slingshot with lively micro-spread
      this.spawnProjectile(owner, (Math.random() - 0.5) * 0.08, {
        aimTarget,
        aimPoint,
      });
    } else {
      this.spawnProjectile(owner, 0, {aimTarget, aimPoint});
    }
  }

  private tryTriggerSpecial(owner: FighterEntity) {
    if (owner.specialCooldown > 0) return;
    const spec = owner.spec;
    owner.specialCooldown = spec.specialCooldown;
    owner.specialAnim = 0.85;
    owner.attackAnim = 0.36;

    if (owner.isPlayer) {
      arcadeAudio.playSpecial(spec.specialBehavior);
      this.screenShake = Math.max(this.screenShake, 0.22);
    }

    switch (spec.specialBehavior) {
      case 'venom_fan':
        for (const a of [-0.28, 0, 0.28]) {
          this.spawnProjectile(owner, a, {
            damage: 22,
            isSpecial: true,
            speed: 34,
          });
        }
        break;
      case 'spit_barrage':
        for (const a of [-0.32, -0.16, 0, 0.16, 0.32]) {
          this.spawnProjectile(owner, a, {
            damage: 16,
            isSpecial: true,
            knockback: 14,
          });
        }
        break;
      case 'spore_nova':
        for (let i = 0; i < 8; i++) {
          this.spawnProjectile(owner, (i / 8) * Math.PI * 2, {
            damage: 20,
            speed: 17,
            isSpecial: true,
            explodeCloud: true,
          });
        }
        this.spawnBurst(owner.pos, new THREE.Color(0xc084fc), 18);
        break;
      case 'siren_flash':
        for (const a of [-0.36, -0.18, 0, 0.18, 0.36]) {
          this.spawnProjectile(owner, a, {
            damage: 17,
            speed: 38,
            knockback: 15,
            isSpecial: true,
          });
        }
        this.spawnBurst(owner.pos, new THREE.Color(0x3b82f6), 14);
        break;
      case 'maple_barrage':
        for (const a of [-0.14, 0, 0.14]) {
          this.spawnProjectile(owner, a, {
            damage: 24,
            speed: 44,
            isSpecial: true,
          });
        }
        break;
      case 'roly_roll':
        owner.chargeTimer = 0.85;
        owner.chargeDir.set(Math.sin(owner.yaw), 0, Math.cos(owner.yaw));
        owner.chargeHitSet.clear();
        this.spawnBurst(owner.pos, new THREE.Color(0x6366f1), 16);
        break;
      case 'rhino_charge':
        owner.chargeTimer = 0.78;
        owner.chargeDir.set(Math.sin(owner.yaw), 0, Math.cos(owner.yaw));
        owner.chargeHitSet.clear();
        this.spawnBurst(owner.pos, new THREE.Color(0xf59e0b), 18);
        break;
      case 'tidal_wave':
        for (const a of [-0.36, -0.18, 0, 0.18, 0.36]) {
          this.spawnProjectile(owner, a, {
            damage: 18,
            speed: 36,
            piercing: true,
            isSpecial: true,
          });
        }
        // Dolphin skims briskly back!
        owner.knockVel.x -= Math.sin(owner.yaw) * 10;
        owner.knockVel.z -= Math.cos(owner.yaw) * 10;
        break;
      case 'burrow_pop':
        // Sand dash forward + 6-pebble shotgun spread
        owner.knockVel.x += Math.sin(owner.yaw) * 18;
        owner.knockVel.z += Math.cos(owner.yaw) * 18;
        for (const a of [-0.3, -0.18, -0.06, 0.06, 0.18, 0.3]) {
          this.spawnProjectile(owner, a, {
            damage: 12,
            speed: 38,
            isSpecial: true,
          });
        }
        this.spawnBurst(owner.pos, new THREE.Color(0xfbbf24), 16);
        break;
      case 'grand_slam':
        for (const a of [-0.2, 0, 0.2]) {
          this.spawnProjectile(owner, a, {
            damage: 25,
            speed: 40,
            bounces: 2,
            isSpecial: true,
            knockback: 12,
          });
        }
        break;
      case 'mega_puff':
        for (let i = 0; i < 12; i++) {
          this.spawnProjectile(owner, (i / 12) * Math.PI * 2, {
            damage: 18,
            speed: 31,
            isSpecial: true,
            knockback: 14,
          });
        }
        this.spawnBurst(owner.pos, new THREE.Color(0xfde047), 22);
        break;
    }
  }

  private applyMeleeArc(
    attacker: FighterEntity,
    range: number,
    damage: number,
    knockback: number,
  ) {
    const fwdX = Math.sin(attacker.yaw);
    const fwdZ = Math.cos(attacker.yaw);
    for (const target of this.fighters) {
      if (target.id === attacker.id || target.respawnTimer > 0) continue;
      const dx = target.pos.x - attacker.pos.x;
      const dz = target.pos.z - attacker.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > range || dist < 0.001) continue;
      const dot = (dx * fwdX + dz * fwdZ) / dist;
      if (dot > 0.35 && Math.abs(target.pos.y - attacker.pos.y) < 2.2) {
        this.damageFighter(target, attacker, damage, (dx / dist) * knockback, (dz / dist) * knockback);
      }
    }
    // Melee strikes can also smash & detonate TNT crates!
    for (const t of this.tntBoxes) {
      if (!t.active) continue;
      const dx = t.pos.x - attacker.pos.x;
      const dz = t.pos.z - attacker.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > range + 0.5 || dist < 0.001 || attacker.pos.y > 2.4) continue;
      const dot = (dx * fwdX + dz * fwdZ) / dist;
      if (dot > 0.35) {
        this.damageTntBox(t, attacker, damage);
      }
    }
  }

  private spawnSporeCloud(pos: THREE.Vector3, ownerId: string) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.8, 0.45, 20),
      new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.5,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );
    mesh.position.set(pos.x, 0.25, pos.z);
    this.scene.add(mesh);
    this.sporeClouds.push({
      mesh,
      ownerId,
      pos: new THREE.Vector3(pos.x, 0, pos.z),
      radius: 2.75,
      life: 3.2,
      tickTimer: 0.1,
    });
    this.spawnBurst(pos, new THREE.Color(0xc084fc), 12);
  }

  private spawnBurst(pos: THREE.Vector3, color: THREE.Color, count: number) {
    const pMat = new THREE.MeshBasicMaterial({color});
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, pMat);
      m.position.set(pos.x, Math.max(0.45, pos.y), pos.z);
      const a = Math.random() * Math.PI * 2;
      const spd = 3 + Math.random() * 7;
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(
          Math.cos(a) * spd,
          2.5 + Math.random() * 5,
          Math.sin(a) * spd,
        ),
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        gravity: 16,
      });
    }
  }

  private damageFighter(
    victim: FighterEntity,
    attacker: FighterEntity | null,
    amount: number,
    kx: number,
    kz: number,
    poison = false,
    slow = false,
  ) {
    if (victim.respawnTimer > 0) return;
    victim.hp = Math.max(0, victim.hp - amount);
    victim.hitFlash = 0.25;
    victim.knockVel.x += kx;
    victim.knockVel.z += kz;
    if (poison) {
      victim.poisonTimer = 2.6;
      victim.poisonOwnerId = attacker?.id ?? null;
    }
    if (slow) {
      victim.slowTimer = 1.6;
    }

    if (victim.isPlayer) {
      this.damageFlashAlpha = 0.65;
      this.screenShake = Math.max(this.screenShake, 0.24);
      arcadeAudio.playHurt();
      triggerGamepadRumble(160, 0.45, 0.65);
    } else if (attacker?.isPlayer) {
      this.hitMarkerAlpha = 1.0;
      arcadeAudio.playHit(victim.hp <= 0);
      triggerGamepadRumble(victim.hp <= 0 ? 150 : 65, 0.35, victim.hp <= 0 ? 0.55 : 0.18);
    }

    this.spawnBurst(
      new THREE.Vector3(victim.pos.x, 1.1, victim.pos.z),
      new THREE.Color(attacker ? attacker.spec.secondaryHex : '#ef4444'),
      victim.hp <= 0 ? 20 : 7,
    );

    if (victim.hp <= 0) {
      victim.deaths += 1;
      victim.respawnTimer = 2.8;
      victim.rig.root.visible = false;
      victim.poisonTimer = 0;
      victim.chargeTimer = 0;

      if (attacker && attacker.id !== victim.id) {
        attacker.kills += 1;
        if (attacker.isPlayer) this.playerStreak += 1;
        this.killFeed.unshift({
          id: this.nextKillId++,
          killer: attacker.spec.name,
          victim: victim.spec.name,
          attack: attacker.spec.attackName,
          isPlayerKiller: attacker.isPlayer,
          timestamp: Date.now(),
        });
        if (this.killFeed.length > 5) this.killFeed.pop();
      } else {
        this.killFeed.unshift({
          id: this.nextKillId++,
          killer: 'TNT Blast',
          victim: victim.spec.name,
          attack: 'TNT Explosion',
          isPlayerKiller: false,
          timestamp: Date.now(),
        });
        if (this.killFeed.length > 5) this.killFeed.pop();
      }
      if (victim.isPlayer) {
        this.playerStreak = 0;
      }
    }
  }

  private damageTntBox(
    tnt: TntBoxEntity,
    attacker: FighterEntity | null,
    amount: number,
  ) {
    if (!tnt.active) return;
    tnt.hp = Math.max(0, tnt.hp - amount);
    tnt.hitFlash = 0.2;
    if (attacker?.isPlayer) {
      this.hitMarkerAlpha = 1.0;
      arcadeAudio.playHit(tnt.hp <= 0);
      triggerGamepadRumble(tnt.hp <= 0 ? 220 : 55, 0.35, tnt.hp <= 0 ? 0.75 : 0.18);
    }
    this.spawnBurst(
      new THREE.Vector3(tnt.pos.x, 1.0, tnt.pos.z),
      new THREE.Color(0xf97316),
      8,
    );
    if (tnt.hp <= 0) {
      this.detonateTntBox(tnt, attacker);
    }
  }

  private detonateTntBox(tnt: TntBoxEntity, attacker: FighterEntity | null) {
    if (!tnt.active) return;
    tnt.active = false;
    tnt.hp = 0;
    tnt.mesh.visible = false;
    tnt.respawnTimer = TNT_RESPAWN_SECONDS;

    const origin = tnt.pos.clone();
    origin.y = 0.9;

    // Synthesized explosive boom, camera shake, and gamepad dual-rumble
    arcadeAudio.playExplosion();
    this.screenShake = Math.max(this.screenShake, 0.58);
    triggerGamepadRumble(320, 0.9, 1.0);

    // Expanding fiery shockwave sphere + ground scorch ring
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.0, 20, 14),
      new THREE.MeshBasicMaterial({
        color: 0xff7b00,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
      }),
    );
    sphere.position.copy(origin);
    this.scene.add(sphere);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 1.0, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(origin.x, 0.18, origin.z);
    this.scene.add(ring);

    this.explosions.push({
      sphere,
      ring,
      life: 0.58,
      maxLife: 0.58,
      maxRadius: TNT_BLAST_RADIUS * 0.92,
    });

    // Multi-layered fireball + bright flash + dark blast smoke particles
    this.spawnBurst(origin, new THREE.Color(0xfef08a), 14);
    this.spawnBurst(origin, new THREE.Color(0xf97316), 16);
    this.spawnBurst(origin, new THREE.Color(0xef4444), 12);
    this.spawnBurst(origin, new THREE.Color(0x1f2937), 10);

    // Massive lethal blast damage to everyone nearby!
    for (const f of this.fighters) {
      if (f.respawnTimer > 0) continue;
      const dx = f.pos.x - origin.x;
      const dy = f.pos.y + 0.9 - origin.y;
      const dz = f.pos.z - origin.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist <= TNT_BLAST_RADIUS) {
        const falloff = 1 - (dist / TNT_BLAST_RADIUS) * 0.4;
        const dmg = Math.round(440 * falloff);
        const hDist = Math.max(0.1, Math.hypot(dx, dz));
        const push = 24 * falloff;
        f.velY = Math.max(f.velY, 6.0 * falloff);
        this.damageFighter(
          f,
          attacker,
          dmg,
          (dx / hDist) * push,
          (dz / hDist) * push,
        );
      }
    }

    // Chain-detonate any adjacent TNT boxes in range!
    for (const other of this.tntBoxes) {
      if (!other.active || other.id === tnt.id) continue;
      if (other.pos.distanceTo(tnt.pos) <= TNT_BLAST_RADIUS + 1.2) {
        this.detonateTntBox(other, attacker);
      }
    }
  }

  // --- MOVEMENT, COLLISION & AI ---

  private resolveArenaCollision(pos: THREE.Vector3, entityRadius: number) {
    // Keep within arena perimeter walls
    const maxX = ARENA_HALF_W - entityRadius;
    const maxZ = ARENA_HALF_D - entityRadius;
    pos.x = THREE.MathUtils.clamp(pos.x, -maxX, maxX);
    pos.z = THREE.MathUtils.clamp(pos.z, -maxZ, maxZ);

    // Push cleanly out of cover obstacles (unless jetpacking cleanly above them!)
    for (const ob of this.obstacles) {
      if (pos.y > ob.height + 0.15) continue;
      const dx = pos.x - ob.x;
      const dz = pos.z - ob.z;
      const d = Math.hypot(dx, dz);
      const minD = ob.radius + entityRadius;
      if (d < minD && d > 0.0001) {
        const push = minD - d;
        pos.x += (dx / d) * push;
        pos.z += (dz / d) * push;
      }
    }

    // Keep fighters from walking through active TNT boxes when on the ground
    for (const t of this.tntBoxes) {
      if (!t.active || pos.y > 1.55) continue;
      const dx = pos.x - t.pos.x;
      const dz = pos.z - t.pos.z;
      const d = Math.hypot(dx, dz);
      const minD = 0.85 + entityRadius;
      if (d < minD && d > 0.0001) {
        const push = minD - d;
        pos.x += (dx / d) * push;
        pos.z += (dz / d) * push;
      }
    }
  }

  private getJetpackMaxAltitude(): number {
    return this.currentSceneId === 'airsoft' || this.currentSceneId === 'restaurant'
      ? 11.2
      : 16.5;
  }

  private updateFighterJetpack(
    f: FighterEntity,
    wantsThrust: boolean,
    dt: number,
  ) {
    if (f.jetpackLockout > 0) {
      f.jetpackLockout = Math.max(0, f.jetpackLockout - dt);
    }

    const canThrust = wantsThrust && f.jetpackGas > 0.02 && f.jetpackLockout <= 0;
    if (canThrust) {
      f.jetpackActive = true;
      f.jetpackGas = Math.max(0, f.jetpackGas - dt);
      if (f.jetpackGas <= 0.01) {
        f.jetpackGas = 0;
        f.jetpackActive = false;
        f.jetpackLockout = 0.45;
      }
      // Smooth upward boost
      f.velY = THREE.MathUtils.damp(f.velY, 8.8, 7.2, dt);
    } else {
      f.jetpackActive = false;
      // 30-second full recovery from 0 to 5s gas
      f.jetpackGas = Math.min(
        JETPACK_MAX_GAS,
        f.jetpackGas + dt * JETPACK_RECHARGE_RATE,
      );
      if (f.pos.y > 0.001) {
        // Slow, smooth parachute-like controlled descent
        f.velY = Math.max(-2.3, f.velY - 5.2 * dt);
      } else {
        f.velY = 0;
      }
    }

    f.pos.y += f.velY * dt;
    const maxAlt = this.getJetpackMaxAltitude();
    if (f.pos.y >= maxAlt) {
      f.pos.y = maxAlt;
      if (f.velY > 0) f.velY = 0;
    }
    if (f.pos.y <= 0) {
      f.pos.y = 0;
      f.velY = 0;
    }

    // Animate 3D jetpack flames & exhaust sparks
    f.jetpackFlame.visible = f.jetpackActive;
    if (f.jetpackActive) {
      const flicker = 0.85 + Math.sin(this.elapsed * 42 + f.pos.x) * 0.25;
      f.jetpackFlame.scale.set(1, flicker, 1);
      f.jetpackParticleAccum += dt;
      if (f.jetpackParticleAccum >= 0.07) {
        f.jetpackParticleAccum = 0;
        const pMat = new THREE.MeshBasicMaterial({
          color: Math.random() > 0.4 ? 0xf97316 : 0xfef08a,
        });
        const m = new THREE.Mesh(this.particleGeo, pMat);
        m.position.set(
          f.pos.x + (Math.random() - 0.5) * 0.35,
          Math.max(0.25, f.pos.y + 0.35),
          f.pos.z + (Math.random() - 0.5) * 0.35,
        );
        this.scene.add(m);
        this.particles.push({
          mesh: m,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 1.4,
            -4.5 - Math.random() * 2.5,
            (Math.random() - 0.5) * 1.4,
          ),
          life: 0.26,
          maxLife: 0.26,
          gravity: 2,
        });
      }
    }
  }

  private findSafeRespawnPoint(): THREE.Vector3 {
    let best = this.spawnPoints[0];
    let bestMinDist = -1;
    for (const sp of this.spawnPoints) {
      let minD = 999;
      for (const f of this.fighters) {
        if (f.respawnTimer > 0) continue;
        const d = sp.distanceTo(f.pos);
        if (d < minD) minD = d;
      }
      if (minD > bestMinDist) {
        bestMinDist = minD;
        best = sp;
      }
    }
    return best.clone();
  }

  private updatePlayer(player: FighterEntity, dt: number) {
    // Poll connected Xbox / Bluetooth controller via HTML5 Gamepad API
    const gp = readGamepadPlayInput();

    // Check if an enemy is within our generous magnetic aim-assist cone
    const assist = this.findAimAssistTarget(player);

    // Smooth curved response for Right Aim Circle + Xbox Right Stick + ArrowLeft/ArrowRight
    const combinedAimX = THREE.MathUtils.clamp(
      this.aimStick.x + (gp ? gp.aimX : 0),
      -1,
      1,
    );
    const combinedAimY = THREE.MathUtils.clamp(
      this.aimStick.y + (gp ? gp.aimY : 0),
      -1,
      1,
    );

    let rawTurn = this.shapeStickAxis(combinedAimX, 0.06, 1.55);
    const rawPitch = this.shapeStickAxis(combinedAimY, 0.08, 1.65);
    if (this.keys.has('ArrowLeft')) rawTurn -= 0.72;
    if (this.keys.has('ArrowRight')) rawTurn += 0.72;
    rawTurn = THREE.MathUtils.clamp(rawTurn, -1, 1);

    // Slight aim friction when gliding over an enemy so the crosshair never overshoots
    const nearEnemyFriction = assist && Math.abs(assist.yawDiff) < 0.2 ? 0.58 : 1.0;
    const targetYawVel = -rawTurn * 2.4 * nearEnemyFriction;
    const targetPitchVel = -rawPitch * 1.05 * nearEnemyFriction;

    this.aimYawVel = THREE.MathUtils.damp(this.aimYawVel, targetYawVel, 14, dt);
    this.aimPitchVel = THREE.MathUtils.damp(this.aimPitchVel, targetPitchVel, 14, dt);

    player.yaw += this.aimYawVel * dt;
    this.playerPitch = THREE.MathUtils.clamp(
      this.playerPitch + this.aimPitchVel * dt,
      -0.78,
      0.78,
    );

    // Magnetic Auto-Aim: when close to aiming at a visible enemy or TNT box, glide smoothly right onto them!
    if (assist) {
      const breakingAway =
        Math.abs(rawTurn) > 0.65 && Math.sign(-rawTurn) !== Math.sign(assist.yawDiff);
      if (!breakingAway) {
        const pullRate = Math.abs(rawTurn) < 0.22 ? 12.0 : 7.5;
        const t = 1 - Math.exp(-pullRate * dt);
        player.yaw += assist.yawDiff * t;
        this.playerPitch = THREE.MathUtils.clamp(
          this.playerPitch + assist.pitchDiff * t,
          -0.78,
          0.78,
        );
      }
    } else if (
      Math.abs(rawPitch) < 0.04 &&
      this.pointerLookId === null &&
      player.pos.y < 0.5
    ) {
      // Gently self-level pitch back to horizon when exploring on ground
      this.playerPitch = THREE.MathUtils.damp(this.playerPitch, 0, 2.6, dt);
    }

    // Jetpack control: Space, Shift, F, Virtual Jetpack button, or Xbox LB/LT/B
    const wantsJetpack =
      this.virtualJetpackHeld ||
      this.keys.has('Space') ||
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      this.keys.has('KeyF') ||
      Boolean(gp?.jetpack);
    this.updateFighterJetpack(player, wantsJetpack, dt);

    if (player.chargeTimer > 0) {
      // Rolling pillbug / Rhino stampede override!
      const speed = player.spec.id === 'bicho' ? 23 : 21;
      player.pos.x += player.chargeDir.x * speed * dt;
      player.pos.z += player.chargeDir.z * speed * dt;
      player.yaw = Math.atan2(player.chargeDir.x, player.chargeDir.z);
      this.checkChargeImpacts(player);
      this.lockedTargetName = null;
      this.lockedTargetIsTnt = false;
      this.autoFiring = false;
      return;
    }

    // First-person movement relative to player's current facing yaw
    let inX = this.joystickMove.x + (gp ? gp.moveX : 0);
    let inZ = this.joystickMove.z + (gp ? gp.moveZ : 0);
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inZ += 1;
    if (this.keys.has('KeyA')) inX -= 1;
    if (this.keys.has('KeyD')) inX += 1;

    const len = Math.hypot(inX, inZ);
    const speedMult = player.slowTimer > 0 ? 0.62 : 1.0;
    const airBonus = player.pos.y > 0.35 ? 1.12 : 1.0;
    const moveSpd = player.spec.moveSpeed * speedMult * airBonus;

    if (len > 0.05) {
      const mag = Math.min(1, len);
      const strafe = inX / len;
      const forward = -inZ / len;
      const fwdX = Math.sin(player.yaw);
      const fwdZ = Math.cos(player.yaw);
      const rightX = -fwdZ;
      const rightZ = fwdX;
      const wx = fwdX * forward + rightX * strafe;
      const wz = fwdZ * forward + rightZ * strafe;
      player.vel.x = THREE.MathUtils.damp(player.vel.x, wx * moveSpd * mag, 14, dt);
      player.vel.z = THREE.MathUtils.damp(player.vel.z, wz * moveSpd * mag, 14, dt);
    } else {
      player.vel.x = THREE.MathUtils.damp(player.vel.x, 0, 14, dt);
      player.vel.z = THREE.MathUtils.damp(player.vel.z, 0, 14, dt);
    }

    player.pos.x += player.vel.x * dt;
    player.pos.z += player.vel.z * dt;

    // Automatic enemy & TNT box detection under FPS crosshair + automatic firing!
    const locked = this.detectCrosshairTarget(player);
    if (locked) {
      if (locked.kind === 'fighter') {
        this.lockedTargetName = locked.fighter.spec.name;
        this.lockedTargetHp = Math.ceil(locked.fighter.hp);
        this.lockedTargetMaxHp = locked.fighter.maxHp;
        this.lockedTargetIsTnt = false;
        this.autoFiring = true;
        if (player.fireCooldown <= 0) {
          this.firePrimary(player, locked.fighter, null);
        }
      } else {
        this.lockedTargetName = 'TNT Box';
        this.lockedTargetHp = Math.ceil(locked.tnt.hp);
        this.lockedTargetMaxHp = locked.tnt.maxHp;
        this.lockedTargetIsTnt = true;
        this.autoFiring = true;
        if (player.fireCooldown <= 0) {
          this.firePrimary(
            player,
            null,
            new THREE.Vector3(locked.tnt.pos.x, 0.85, locked.tnt.pos.z),
          );
        }
      }
    } else {
      this.lockedTargetName = null;
      this.lockedTargetIsTnt = false;
      this.autoFiring = false;
      // Optional manual shot via Xbox RT or Xbox A
      if (gp?.manualFire && player.fireCooldown <= 0) {
        this.firePrimary(player, null, null);
      }
    }
  }

  private updateBot(bot: FighterEntity, dt: number) {
    if (bot.chargeTimer > 0) {
      const speed = bot.spec.id === 'bicho' ? 21 : 19;
      bot.pos.x += bot.chargeDir.x * speed * dt;
      bot.pos.z += bot.chargeDir.z * speed * dt;
      bot.yaw = Math.atan2(bot.chargeDir.x, bot.chargeDir.z);
      this.checkChargeImpacts(bot);
      return;
    }

    bot.aiRetargetTimer -= dt;
    bot.aiStrafeTimer -= dt;
    if (bot.aiStrafeTimer <= 0) {
      bot.aiStrafeDir = Math.random() > 0.5 ? 1 : -1;
      bot.aiStrafeTimer = 1.2 + Math.random() * 1.6;
    }

    // Acquire nearest living fighter (bots battle BOTH the player AND each other!)
    let target: FighterEntity | null = null;
    if (bot.aiTargetId) {
      const existing = this.fighters.find(
        (f) => f.id === bot.aiTargetId && f.respawnTimer <= 0,
      );
      if (existing) target = existing;
    }
    if (!target || bot.aiRetargetTimer <= 0) {
      bot.aiRetargetTimer = 2.0 + Math.random() * 1.5;
      let bestScore = Infinity;
      for (const candidate of this.fighters) {
        if (candidate.id === bot.id || candidate.respawnTimer > 0) continue;
        const d = bot.pos.distanceTo(candidate.pos);
        // Slightly prioritize closer targets
        const score = d * (candidate.isPlayer ? 0.92 : 1.0);
        if (score < bestScore) {
          bestScore = score;
          target = candidate;
        }
      }
      bot.aiTargetId = target?.id ?? null;
    }

    if (!target) return;

    const dx = target.pos.x - bot.pos.x;
    const dz = target.pos.z - bot.pos.z;
    const dist = Math.max(0.01, Math.hypot(dx, dz));
    const nx = dx / dist;
    const nz = dz / dist;

    // Smoothly rotate toward target
    const desiredYaw = Math.atan2(dx, dz);
    let diff = desiredYaw - bot.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    bot.yaw += diff * Math.min(1, dt * 8);

    // Preferred combat spacing per archetype
    const idealDist =
      bot.spec.id === 'miki' || bot.spec.id === 'serch' ? 7.5 : 12.5;
    let moveX = 0;
    let moveZ = 0;
    if (dist > idealDist + 2) {
      moveX += nx;
      moveZ += nz;
    } else if (dist < idealDist - 3) {
      moveX -= nx * 0.7;
      moveZ -= nz * 0.7;
    }
    // Strafe perpendicular
    moveX += -nz * bot.aiStrafeDir * 0.85;
    moveZ += nx * bot.aiStrafeDir * 0.85;

    // Gentle obstacle avoidance steering
    for (const ob of this.obstacles) {
      const ox = bot.pos.x - ob.x;
      const oz = bot.pos.z - ob.z;
      const od = Math.hypot(ox, oz);
      if (od < ob.radius + 2.6 && od > 0.01) {
        moveX += (ox / od) * 1.4;
        moveZ += (oz / od) * 1.4;
      }
    }

    const mLen = Math.hypot(moveX, moveZ);
    const spd = bot.spec.moveSpeed * 0.82 * (bot.slowTimer > 0 ? 0.65 : 1);
    if (mLen > 0.01) {
      bot.vel.x = THREE.MathUtils.damp(bot.vel.x, (moveX / mLen) * spd, 8, dt);
      bot.vel.z = THREE.MathUtils.damp(bot.vel.z, (moveZ / mLen) * spd, 8, dt);
    }
    bot.pos.x += bot.vel.x * dt;
    bot.pos.z += bot.vel.z * dt;

    // AI Bot Jetpack behavior (same 5s gas / 30s recovery rules!)
    bot.aiJetpackCooldown = Math.max(0, bot.aiJetpackCooldown - dt);
    if (bot.aiJetpackTimer > 0) {
      bot.aiJetpackTimer = Math.max(0, bot.aiJetpackTimer - dt);
      if (bot.jetpackGas <= 0.1) {
        bot.aiJetpackTimer = 0;
        bot.aiJetpackCooldown = 10 + Math.random() * 12;
      }
    } else if (
      bot.aiJetpackCooldown <= 0 &&
      bot.jetpackGas >= 2.2 &&
      dist < 32 &&
      Math.random() < 0.03
    ) {
      bot.aiJetpackTimer = 1.4 + Math.random() * 1.8;
      bot.aiJetpackCooldown = 9 + Math.random() * 12;
    }
    this.updateFighterJetpack(bot, bot.aiJetpackTimer > 0, dt);

    // Fire when lined up and in range (pass target so bots aim in 3D when flying!)
    if (dist < 36 && Math.abs(diff) < 0.35) {
      if (bot.specialCooldown <= 0 && dist < 18 && Math.random() < 0.45) {
        this.tryTriggerSpecial(bot);
      } else if (bot.fireCooldown <= 0) {
        this.firePrimary(bot, target, null);
        bot.fireCooldown += 0.24 + Math.random() * 0.26;
      }
    }
  }

  private checkChargeImpacts(charger: FighterEntity) {
    const isRhino = charger.spec.id === 'miki';
    for (const target of this.fighters) {
      if (
        target.id === charger.id ||
        target.respawnTimer > 0 ||
        charger.chargeHitSet.has(target.id)
      ) {
        continue;
      }
      const dist = charger.pos.distanceTo(target.pos);
      if (dist < 2.15) {
        charger.chargeHitSet.add(target.id);
        this.damageFighter(
          target,
          charger,
          isRhino ? 34 : 28,
          charger.chargeDir.x * 19,
          charger.chargeDir.z * 19,
        );
      }
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.life <= 0) {
        if (p.explodeCloud) this.spawnSporeCloud(p.pos, p.ownerId);
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }

      p.vel.y -= p.gravity * dt;
      p.pos.addScaledVector(p.vel, dt);

      // Floor bounce or spore cloud landing
      if (p.pos.y <= 0.32) {
        if (p.explodeCloud) {
          this.spawnSporeCloud(p.pos, p.ownerId);
          this.scene.remove(p.mesh);
          this.projectiles.splice(i, 1);
          continue;
        }
        if (p.bouncesLeft > 0 && p.vel.y < 0) {
          p.pos.y = 0.34;
          p.vel.y = Math.abs(p.vel.y) * 0.78 + 3.2;
          p.bouncesLeft -= 1;
          arcadeAudio.playBounce();
        } else {
          p.pos.y = 0.34;
        }
      }

      // Indoor warehouse perimeter wall check (ricochet or despawn)
      const hitWallX = Math.abs(p.pos.x) >= ARENA_HALF_W - 0.3;
      const hitWallZ = Math.abs(p.pos.z) >= ARENA_HALF_D - 0.3;
      if (hitWallX || hitWallZ) {
        if (p.bouncesLeft > 0) {
          if (hitWallX) {
            p.vel.x = -p.vel.x;
            p.pos.x = Math.sign(p.pos.x) * (ARENA_HALF_W - 0.35);
          }
          if (hitWallZ) {
            p.vel.z = -p.vel.z;
            p.pos.z = Math.sign(p.pos.z) * (ARENA_HALF_D - 0.35);
          }
          p.bouncesLeft -= 1;
          this.spawnBurst(p.pos, new THREE.Color(p.spec.secondaryHex), 5);
          arcadeAudio.playBounce();
        } else {
          if (p.explodeCloud) this.spawnSporeCloud(p.pos, p.ownerId);
          this.scene.remove(p.mesh);
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      // Obstacle collision / ricochet
      let removed = false;
      for (const ob of this.obstacles) {
        const dx = p.pos.x - ob.x;
        const dz = p.pos.z - ob.z;
        const d = Math.hypot(dx, dz);
        if (d < ob.radius + p.radius && p.pos.y < ob.height) {
          if (p.bouncesLeft > 0 && d > 0.001) {
            const nx = dx / d;
            const nz = dz / d;
            const dot = p.vel.x * nx + p.vel.z * nz;
            p.vel.x -= 2 * dot * nx;
            p.vel.z -= 2 * dot * nz;
            p.pos.x = ob.x + nx * (ob.radius + p.radius + 0.12);
            p.pos.z = ob.z + nz * (ob.radius + p.radius + 0.12);
            p.bouncesLeft -= 1;
            this.spawnBurst(p.pos, new THREE.Color(p.spec.secondaryHex), 6);
            arcadeAudio.playBounce();
          } else {
            if (p.explodeCloud) this.spawnSporeCloud(p.pos, p.ownerId);
            else this.spawnBurst(p.pos, new THREE.Color(p.spec.secondaryHex), 5);
            this.scene.remove(p.mesh);
            this.projectiles.splice(i, 1);
            removed = true;
          }
          break;
        }
      }
      if (removed) continue;

      // TNT Crate collision (short life -> BOOM!)
      const owner = this.fighters.find((f) => f.id === p.ownerId) ?? null;
      for (const t of this.tntBoxes) {
        if (!t.active) continue;
        const dx = t.pos.x - p.pos.x;
        const dz = t.pos.z - p.pos.z;
        const hitR = 0.95 + p.radius;
        if (dx * dx + dz * dz < hitR * hitR && Math.abs(p.pos.y - 0.8) < 1.25 + p.radius) {
          this.damageTntBox(t, owner, p.damage);
          if (!p.piercing) {
            this.scene.remove(p.mesh);
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        }
      }
      if (removed) continue;

      // Fighter collision (3D horizontal + vertical check for jetpack aerial combat)
      for (const f of this.fighters) {
        if (f.id === p.ownerId || f.respawnTimer > 0 || p.hitIds.has(f.id)) {
          continue;
        }
        const dx = f.pos.x - p.pos.x;
        const dz = f.pos.z - p.pos.z;
        const hitR = 0.98 + p.radius;
        const centerY = f.pos.y + Math.max(0.85, f.rig.height * 0.54);
        const vertTol = Math.max(1.15, f.rig.height * 0.62) + p.radius;
        if (dx * dx + dz * dz < hitR * hitR && Math.abs(centerY - p.pos.y) < vertTol) {
          p.hitIds.add(f.id);
          const vLen = Math.max(0.1, Math.hypot(p.vel.x, p.vel.z));
          this.damageFighter(
            f,
            owner,
            p.damage,
            (p.vel.x / vLen) * p.knockback,
            (p.vel.z / vLen) * p.knockback,
            p.poisonOnHit,
            p.slowOnHit,
          );
          if (p.explodeCloud) {
            this.spawnSporeCloud(p.pos, p.ownerId);
          }
          if (!p.piercing) {
            this.scene.remove(p.mesh);
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        }
      }
      if (removed) continue;

      p.mesh.position.copy(p.pos);
      if (p.spinRate > 0) {
        p.mesh.rotation.y += p.spinRate * dt;
        p.mesh.rotation.x += p.spinRate * 0.4 * dt;
      } else {
        p.mesh.rotation.y = Math.atan2(p.vel.x, p.vel.z);
      }
    }
  }

  private updateSporeClouds(dt: number) {
    for (let i = this.sporeClouds.length - 1; i >= 0; i--) {
      const c = this.sporeClouds[i];
      c.life -= dt;
      c.tickTimer -= dt;
      c.mesh.rotation.y += dt * 1.6;
      const mat = c.mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = Math.min(0.55, c.life * 0.4);

      if (c.tickTimer <= 0) {
        c.tickTimer = 0.45;
        const owner = this.fighters.find((f) => f.id === c.ownerId) ?? null;
        for (const f of this.fighters) {
          if (f.id === c.ownerId || f.respawnTimer > 0) continue;
          if (f.pos.distanceTo(c.pos) < c.radius + 0.65) {
            this.damageFighter(f, owner, 6, 0, 0);
          }
        }
      }

      if (c.life <= 0) {
        this.scene.remove(c.mesh);
        this.sporeClouds.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vel.y -= pt.gravity * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      const s = Math.max(0.01, pt.life / pt.maxLife);
      pt.mesh.scale.setScalar(s);
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  private updatePickups(dt: number) {
    for (const p of this.pickups) {
      if (!p.active) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) {
          p.active = true;
          p.mesh.visible = true;
        }
        continue;
      }
      p.mesh.rotation.y += dt * 2.1;
      p.mesh.position.y = 0.78 + Math.sin(this.elapsed * 3.5) * 0.16;

      for (const f of this.fighters) {
        if (f.respawnTimer > 0 || f.hp >= f.maxHp) continue;
        if (f.pos.distanceTo(p.pos) < 1.85) {
          const healAmt = f.isPlayer ? 75 : 42;
          f.hp = Math.min(f.maxHp, f.hp + healAmt);
          p.active = false;
          p.mesh.visible = false;
          p.respawnTimer = 11;
          this.spawnBurst(p.pos, new THREE.Color(0x10b981), 12);
          if (f.isPlayer) arcadeAudio.playPickup();
          break;
        }
      }
    }
  }

  private updateTntBoxes(dt: number) {
    for (const t of this.tntBoxes) {
      if (!t.active) {
        t.respawnTimer -= dt;
        if (t.respawnTimer <= 0) {
          t.active = true;
          t.hp = t.maxHp;
          t.hitFlash = 0;
          t.mesh.visible = true;
          t.mesh.position.copy(t.pos);
          this.spawnBurst(
            new THREE.Vector3(t.pos.x, 0.8, t.pos.z),
            new THREE.Color(0xfacc15),
            6,
          );
        }
        continue;
      }

      t.hitFlash = Math.max(0, t.hitFlash - dt);
      const beaconMat = t.beacon.material as THREE.MeshStandardMaterial;
      beaconMat.emissiveIntensity =
        1.1 + Math.sin(this.elapsed * 9 + t.pos.x) * 0.65;

      // Slight rattle when damaged
      if (t.hitFlash > 0) {
        t.mesh.position.set(
          t.pos.x + (Math.random() - 0.5) * 0.14,
          0,
          t.pos.z + (Math.random() - 0.5) * 0.14,
        );
      } else {
        t.mesh.position.copy(t.pos);
      }

      const hpParent = t.hpBarFill.parent;
      if (hpParent) {
        hpParent.quaternion.copy(this.camera.quaternion);
      }
      const ratio = Math.max(0.001, t.hp / t.maxHp);
      t.hpBarFill.scale.x = ratio;
      t.hpBarFill.position.x = -(1 - ratio) * 0.56;
    }
  }

  private updateExplosions(dt: number) {
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.life -= dt;
      const progress = 1 - Math.max(0, ex.life / ex.maxLife);
      const radius = 0.8 + progress * ex.maxRadius;
      ex.sphere.scale.setScalar(radius);
      (ex.sphere.material as THREE.MeshBasicMaterial).opacity =
        (1 - progress) * 0.78;
      ex.ring.scale.setScalar(radius * 1.15);
      (ex.ring.material as THREE.MeshBasicMaterial).opacity =
        (1 - progress) * 0.9;

      if (ex.life <= 0) {
        this.scene.remove(ex.sphere);
        this.scene.remove(ex.ring);
        ex.sphere.geometry.dispose();
        (ex.sphere.material as THREE.Material).dispose();
        ex.ring.geometry.dispose();
        (ex.ring.material as THREE.Material).dispose();
        this.explosions.splice(i, 1);
      }
    }
  }

  private stepSimulation(dt: number) {
    this.elapsed += dt;

    // Flutter tactical outpost flags in desert wind
    this.animatedFlags.forEach((flag, idx) => {
      flag.rotation.y = Math.sin(this.elapsed * 3.4 + idx * 0.7) * 0.24;
    });

    // Patrol combat gunship helicopter overhead with spinning rotors
    if (this.gunship) {
      const orbitA = this.elapsed * 0.22;
      const orbitR = 54;
      this.gunship.root.position.set(
        Math.cos(orbitA) * orbitR,
        30 + Math.sin(this.elapsed * 0.9) * 1.4,
        Math.sin(orbitA) * orbitR,
      );
      this.gunship.root.rotation.y = -orbitA;
      this.gunship.root.rotation.z = 0.16;
      this.gunship.root.rotation.x = 0.07;
      this.gunship.mainRotor.rotation.y += dt * 26;
      this.gunship.tailRotor.rotation.x += dt * 34;
    }

    // Drift distant warzone smoke plumes upward
    for (const s of this.smokePlumes) {
      const cycle = ((this.elapsed * s.speed + s.phase) % 10) / 10;
      s.mesh.position.y = s.baseY + cycle * 9.5;
      s.mesh.rotation.y += dt * 0.28;
    }

    // Gently rotate celestial planets, moons, and zero-G asteroids in Space scene
    this.animatedOrbitals.forEach((obj, idx) => {
      const rate = idx < 4 ? 0.075 : 0.22 + (idx % 3) * 0.08;
      obj.rotation.y += dt * rate;
      if (idx >= 4) {
        obj.rotation.x += dt * 0.14;
      }
    });

    if (this.mode === 'select') {
      // Smooth turntable showcase of the selected 3D cartoon animal on the central LZ helipad
      const orbitAngle = this.elapsed * 0.42;
      _v1.set(Math.sin(orbitAngle) * 7.2, 3.6, Math.cos(orbitAngle) * 7.2);
      this.camera.position.lerp(_v1, 1 - Math.exp(-5 * dt));
      this.camera.lookAt(0, 1.35, 0);

      if (this.showcaseRig) {
        this.showcaseAttackTimer = Math.max(0, this.showcaseAttackTimer - dt);
        this.showcaseSpecialTimer = Math.max(0, this.showcaseSpecialTimer - dt);
        animateAnimalRig(
          this.showcaseRig,
          this.selectedCharacter,
          this.elapsed,
          0.35,
          this.showcaseAttackTimer,
          this.showcaseSpecialTimer,
          0,
          this.selectedCharacter === 'bicho' && this.showcaseSpecialTimer > 0.2,
        );
      }
      this.updateParticles(dt);
      return;
    }

    if (this.mode === 'gameover') {
      // Cinematic victory camera sweep calibrated to outdoor/indoor ceiling bounds
      const a = this.elapsed * 0.22;
      const orbitR = this.currentLighting?.gameoverOrbitRadius ?? 20;
      const orbitY = this.currentLighting?.gameoverOrbitY ?? 10;
      _v1.set(Math.sin(a) * orbitR, orbitY, Math.cos(a) * orbitR);
      this.camera.position.lerp(_v1, 1 - Math.exp(-3 * dt));
      this.camera.lookAt(0, 1.4, 0);
      this.updateParticles(dt);
      return;
    }

    // Playing mode pause & match timer
    if (this.paused) {
      return;
    }
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    if (this.timeRemaining <= 0) {
      this.mode = 'gameover';
      this.lockedTargetName = null;
      this.autoFiring = false;
      this.pointerLookId = null;
      this.clearFpsViewmodel();
      this.camera.fov = 52;
      this.camera.updateProjectionMatrix();
      for (const f of this.fighters) {
        if (f.isPlayer && f.respawnTimer <= 0) {
          f.rig.root.visible = true;
        }
      }
      this.emitHud();
      return;
    }

    this.hitMarkerAlpha = Math.max(0, this.hitMarkerAlpha - dt * 3.8);
    this.damageFlashAlpha = Math.max(0, this.damageFlashAlpha - dt * 2.2);
    this.screenShake = Math.max(0, this.screenShake - dt * 1.4);

    // Update all fighters
    for (const f of this.fighters) {
      if (f.respawnTimer > 0) {
        f.respawnTimer -= dt;
        if (f.isPlayer) {
          this.lockedTargetName = null;
          this.autoFiring = false;
        }
        if (f.respawnTimer <= 0) {
          f.hp = f.maxHp;
          f.pos.copy(this.findSafeRespawnPoint());
          f.vel.set(0, 0, 0);
          f.velY = 0;
          f.knockVel.set(0, 0, 0);
          f.jetpackGas = JETPACK_MAX_GAS;
          f.jetpackActive = false;
          f.jetpackLockout = 0;
          f.yaw = Math.atan2(-f.pos.x, -f.pos.z);
          // Keep player body hidden in 1st-person POV
          f.rig.root.visible = !f.isPlayer;
          this.spawnBurst(f.pos, new THREE.Color(f.spec.accentHex), 12);
        }
        continue;
      }

      f.fireCooldown = Math.max(0, f.fireCooldown - dt);
      f.specialCooldown = Math.max(0, f.specialCooldown - dt);
      f.attackAnim = Math.max(0, f.attackAnim - dt);
      f.specialAnim = Math.max(0, f.specialAnim - dt);
      f.hitFlash = Math.max(0, f.hitFlash - dt);
      f.slowTimer = Math.max(0, f.slowTimer - dt);

      if (f.chargeTimer > 0) {
        f.chargeTimer = Math.max(0, f.chargeTimer - dt);
        if (f.chargeTimer === 0 && f.spec.id === 'miki') {
          // Rhino stampede ends with an arena slam shockwave!
          this.applyMeleeArc(f, 4.2, 22, 16);
          this.spawnBurst(f.pos, new THREE.Color(0xf59e0b), 16);
        }
      }

      // Venom poison DoT tick
      if (f.poisonTimer > 0) {
        f.poisonTimer = Math.max(0, f.poisonTimer - dt);
        const prevTick = Math.floor((f.poisonTimer + dt) * 2);
        const curTick = Math.floor(f.poisonTimer * 2);
        if (curTick < prevTick) {
          const killer =
            this.fighters.find((x) => x.id === f.poisonOwnerId) ?? null;
          this.damageFighter(f, killer, 4, 0, 0);
        }
      }

      if (f.isPlayer) this.updatePlayer(f, dt);
      else this.updateBot(f, dt);

      // Apply decaying knockback
      f.pos.addScaledVector(f.knockVel, dt);
      f.knockVel.multiplyScalar(Math.exp(-8 * dt));

      this.resolveArenaCollision(f.pos, 0.92);

      // Sync 3D transform & animate limbs/weapons
      f.rig.root.position.copy(f.pos);
      f.rig.root.rotation.y = f.yaw;

      const speedRatio = Math.min(
        1,
        Math.hypot(f.vel.x, f.vel.z) / Math.max(1, f.spec.moveSpeed),
      );
      animateAnimalRig(
        f.rig,
        f.spec.id,
        this.elapsed,
        f.chargeTimer > 0 ? 1 : speedRatio,
        f.attackAnim,
        f.specialAnim,
        f.hitFlash,
        f.spec.id === 'bicho' && f.chargeTimer > 0,
      );

      // Billboard HP bar toward camera & scale by HP ratio
      const hpParent = f.hpBarFill.parent;
      if (hpParent) {
        hpParent.quaternion.copy(this.camera.quaternion);
        hpParent.quaternion.premultiply(
          f.rig.root.quaternion.clone().invert(),
        );
      }
      const ratio = Math.max(0.001, f.hp / f.maxHp);
      f.hpBarFill.scale.x = ratio;
      f.hpBarFill.position.x = -(1 - ratio) * 0.69;
    }

    this.updateProjectiles(dt);
    this.updateSporeClouds(dt);
    this.updateParticles(dt);
    this.updatePickups(dt);
    this.updateTntBoxes(dt);
    this.updateExplosions(dt);

    // First-Person Shooter (FPS) Eye-Level Camera & Foreground Viewmodel
    const player = this.fighters.find((f) => f.isPlayer);
    if (player) {
      const alive = player.respawnTimer <= 0;
      if (this.fpsViewmodel) {
        this.fpsViewmodel.group.visible = alive;
      }

      if (alive) {
        const speedRatio = Math.min(
          1,
          Math.hypot(player.vel.x, player.vel.z) / Math.max(1, player.spec.moveSpeed),
        );
        const bobY =
          player.pos.y < 0.2
            ? Math.abs(Math.sin(this.elapsed * 9)) * 0.065 * speedRatio
            : 0;
        const eyeY =
          player.pos.y + Math.max(1.42, player.rig.height * 0.84) + bobY;

        const shakeX =
          this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake * 0.32 : 0;
        const shakeY =
          this.screenShake > 0 ? (Math.random() - 0.5) * this.screenShake * 0.28 : 0;

        this.camera.position.set(
          player.pos.x + shakeX,
          eyeY + shakeY,
          player.pos.z,
        );

        const cosPitch = Math.cos(this.playerPitch);
        const fwdX = Math.sin(player.yaw) * cosPitch;
        const fwdY = Math.sin(this.playerPitch);
        const fwdZ = Math.cos(player.yaw) * cosPitch;

        _v3.set(
          this.camera.position.x + fwdX * 12,
          this.camera.position.y + fwdY * 12,
          this.camera.position.z + fwdZ * 12,
        );
        this.camera.lookAt(_v3);

        if (this.fpsViewmodel) {
          animateFpsViewmodel(
            this.fpsViewmodel,
            player.spec.id,
            this.elapsed,
            player.chargeTimer > 0 ? 1 : speedRatio,
            player.attackAnim,
          );
        }
      } else {
        // Brief tactical overhead view while respawning
        _v2.set(player.pos.x * 0.5, 8.2, player.pos.z * 0.5 + 8);
        this.camera.position.lerp(_v2, 1 - Math.exp(-4 * dt));
        this.camera.lookAt(0, 1.2, 0);
      }
    }

    // Emit HUD state at ~15 Hz so React stays silky smooth
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.065) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private emitHud() {
    const player = this.fighters.find((f) => f.isPlayer);
    const spec = CHARACTER_MAP[this.selectedCharacter];
    const scoreboard: FighterScoreRow[] = this.fighters
      .map((f) => ({
        id: f.id,
        characterId: f.spec.id,
        name: f.spec.name,
        species: f.spec.species,
        kills: f.kills,
        deaths: f.deaths,
        hp: Math.ceil(f.hp),
        maxHp: f.maxHp,
        isPlayer: f.isPlayer,
      }))
      .sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);

    const defaultMaxHp = Math.round(spec.maxHp * PLAYER_HP_MULTIPLIER);

    this.onHudUpdate({
      mode: this.mode,
      playerHp: player ? Math.ceil(player.hp) : defaultMaxHp,
      playerMaxHp: player ? player.maxHp : defaultMaxHp,
      specialReadyRatio: player
        ? 1 - Math.min(1, player.specialCooldown / player.spec.specialCooldown)
        : 1,
      specialCooldownRemaining: player ? player.specialCooldown : 0,
      jetpackGas: player ? player.jetpackGas : JETPACK_MAX_GAS,
      jetpackMaxGas: JETPACK_MAX_GAS,
      jetpackActive: Boolean(player && player.jetpackActive),
      kills: player ? player.kills : 0,
      deaths: player ? player.deaths : 0,
      streak: this.playerStreak,
      timeRemaining: this.timeRemaining,
      aliveBots: this.fighters.filter((f) => !f.isPlayer && f.respawnTimer <= 0)
        .length,
      killFeed: [...this.killFeed],
      scoreboard,
      hitMarkerAlpha: this.hitMarkerAlpha,
      damageFlashAlpha: this.damageFlashAlpha,
      poisoned: Boolean(player && player.poisonTimer > 0),
      lockedTargetName: this.lockedTargetName,
      lockedTargetHp: this.lockedTargetHp,
      lockedTargetMaxHp: this.lockedTargetMaxHp,
      lockedTargetIsTnt: this.lockedTargetIsTnt,
      autoFiring: this.autoFiring,
      playerRespawning: Boolean(player && player.respawnTimer > 0),
      minimap: {
        arenaHalfW: ARENA_HALF_W,
        arenaHalfD: ARENA_HALF_D,
        obstacles: this.obstacles.map((o) => ({
          x: o.x,
          z: o.z,
          radius: o.radius,
          kind: o.kind,
        })),
        fighters: this.fighters.map((f) => ({
          id: f.id,
          x: f.pos.x,
          z: f.pos.z,
          y: f.pos.y,
          yaw: f.yaw,
          isPlayer: f.isPlayer,
          alive: f.respawnTimer <= 0,
          flying: f.pos.y > 0.35,
        })),
        pickups: this.pickups.map((p) => ({
          x: p.pos.x,
          z: p.pos.z,
          active: p.active,
        })),
        tntBoxes: this.tntBoxes.map((t) => ({
          x: t.pos.x,
          z: t.pos.z,
          active: t.active,
        })),
      },
    });
  }

  // Software-WebGL safe render pacing (wait for GPU sync before sleeping 80ms)
  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const dt = Math.min(0.05, this.clock.getDelta());
    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('pointerup', this.handlePointerUp);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('contextmenu', this.handleContextMenu);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);

    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
