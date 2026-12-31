import {useCallback, useEffect, useRef, useState} from 'react';
import {
  ChevronDown,
  ChevronUp,
  MessageSquareQuote,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ARENA_SCENES,
  ARENA_SCENE_MAP,
  type SceneId,
} from './game/arena';
import {
  CHARACTERS,
  CHARACTER_MAP,
  type CharacterId,
} from './game/characters';
import {ArenaEngine, type HudSnapshot} from './game/ArenaEngine';
import {arcadeAudio} from './game/audio';
import {getActiveGamepad} from './game/gamepad';
import {TouchControls} from './components/TouchControls';

const BEST_SCORE_STORAGE_KEY = 'critter_clash_3d_best_kills';

function readBestKills(): number {
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_STORAGE_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ArenaEngine | null>(null);

  const [selectedId, setSelectedId] = useState<CharacterId>('julius');
  const [selectedScene, setSelectedScene] = useState<SceneId>('combat');
  const [muted, setMuted] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [restartOpen, setRestartOpen] = useState(false);
  const [restartChoiceId, setRestartChoiceId] = useState<CharacterId>('julius');
  const [restartSceneId, setRestartSceneId] = useState<SceneId>('combat');
  const [bestKills, setBestKills] = useState<number>(() => readBestKills());
  const [matchGreetingVisible, setMatchGreetingVisible] = useState(false);
  const greetingTimerRef = useRef<number | null>(null);

  const [hud, setHud] = useState<HudSnapshot>({
    mode: 'select',
    playerHp: CHARACTER_MAP.julius.maxHp,
    playerMaxHp: CHARACTER_MAP.julius.maxHp,
    specialReadyRatio: 1,
    specialCooldownRemaining: 0,
    kills: 0,
    deaths: 0,
    streak: 0,
    timeRemaining: 90,
    aliveBots: 6,
    killFeed: [],
    scoreboard: [],
    hitMarkerAlpha: 0,
    damageFlashAlpha: 0,
    poisoned: false,
    lockedTargetName: null,
    lockedTargetHp: 0,
    lockedTargetMaxHp: 100,
    autoFiring: false,
    playerRespawning: false,
  });

  // Mount Three.js engine once inside isolated ref container
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;
    const engine = new ArenaEngine(mount, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Persist high score in localStorage
  useEffect(() => {
    if (hud.kills > bestKills) {
      setBestKills(hud.kills);
      try {
        window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(hud.kills));
      } catch {
        // Ignore storage quota errors
      }
    }
  }, [hud.kills, bestKills]);

  // Keyboard shortcut H to toggle dock in select mode, Escape to close restart modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (hud.mode === 'select' && e.code === 'KeyH') {
        setDockCollapsed((prev) => !prev);
      } else if (hud.mode === 'playing' && e.code === 'Escape') {
        setRestartOpen((prev) => {
          const next = !prev;
          if (next) {
            setRestartChoiceId(selectedId);
            setRestartSceneId(selectedScene);
          }
          engineRef.current?.setPaused(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.mode, selectedId, selectedScene]);

  // Close restart modal automatically if match ends
  useEffect(() => {
    if (hud.mode !== 'playing' && restartOpen) {
      setRestartOpen(false);
      engineRef.current?.setPaused(false);
    }
  }, [hud.mode, restartOpen]);

  const selectedChar = CHARACTER_MAP[selectedId];

  const speakGreeting = useCallback(
    (charId: CharacterId) => {
      if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }
      try {
        const spec = CHARACTER_MAP[charId];
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(spec.greeting);
        utter.lang = charId === 'more' ? 'en-US' : 'es-ES';
        utter.rate = 1.05;
        utter.volume = 0.85;
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore speech synthesis errors on restricted platforms
      }
    },
    [muted],
  );

  useEffect(() => {
    return () => {
      if (greetingTimerRef.current !== null) {
        window.clearTimeout(greetingTimerRef.current);
      }
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // Ignore
      }
    };
  }, []);

  const handleSelectCharacter = useCallback(
    (id: CharacterId) => {
      setSelectedId(id);
      engineRef.current?.setSelectedCharacter(id);
      speakGreeting(id);
    },
    [speakGreeting],
  );

  const handleSelectScene = useCallback((sceneId: SceneId) => {
    setSelectedScene(sceneId);
    setRestartSceneId(sceneId);
    engineRef.current?.setScene(sceneId);
  }, []);

  const startMatchAs = useCallback(
    (charId: CharacterId, sceneId?: SceneId) => {
      const targetScene = sceneId ?? selectedScene;
      setSelectedId(charId);
      setRestartChoiceId(charId);
      setSelectedScene(targetScene);
      setRestartSceneId(targetScene);
      setRestartOpen(false);
      engineRef.current?.setPaused(false);
      engineRef.current?.startMatch(charId, targetScene);
      speakGreeting(charId);
      setMatchGreetingVisible(true);
      if (greetingTimerRef.current !== null) {
        window.clearTimeout(greetingTimerRef.current);
      }
      greetingTimerRef.current = window.setTimeout(() => {
        setMatchGreetingVisible(false);
      }, 3400);
    },
    [selectedScene, speakGreeting],
  );

  const handleStartMatch = useCallback(() => {
    startMatchAs(selectedId, selectedScene);
  }, [selectedId, selectedScene, startMatchAs]);

  const handleOpenRestartMenu = useCallback(() => {
    setRestartChoiceId(selectedId);
    setRestartSceneId(selectedScene);
    setRestartOpen(true);
    engineRef.current?.setPaused(true);
  }, [selectedId, selectedScene]);

  const handleCloseRestartMenu = useCallback(() => {
    setRestartOpen(false);
    engineRef.current?.setPaused(false);
  }, []);

  const handleReturnSelect = useCallback(() => {
    setRestartOpen(false);
    setMatchGreetingVisible(false);
    engineRef.current?.setPaused(false);
    engineRef.current?.returnToSelect();
  }, []);

  // Full Xbox Bluetooth Controller menu navigation (Character Select, Restart Modal, Match Over)
  const menuStateRef = useRef({
    mode: hud.mode,
    restartOpen,
    selectedId,
    selectedScene,
    restartChoiceId,
    restartSceneId,
    handleSelectCharacter,
    handleSelectScene,
    startMatchAs,
    handleOpenRestartMenu,
    handleCloseRestartMenu,
    handleReturnSelect,
    speakGreeting,
  });
  menuStateRef.current = {
    mode: hud.mode,
    restartOpen,
    selectedId,
    selectedScene,
    restartChoiceId,
    restartSceneId,
    handleSelectCharacter,
    handleSelectScene,
    startMatchAs,
    handleOpenRestartMenu,
    handleCloseRestartMenu,
    handleReturnSelect,
    speakGreeting,
  };

  useEffect(() => {
    let rafId = 0;
    const prev = {
      a: false,
      b: false,
      x: false,
      y: false,
      start: false,
      left: false,
      right: false,
    };

    const cycleCharacter = (current: CharacterId, delta: number): CharacterId => {
      const idx = CHARACTERS.findIndex((c) => c.id === current);
      const nextIdx = (idx + delta + CHARACTERS.length) % CHARACTERS.length;
      return CHARACTERS[nextIdx].id;
    };

    const cycleScene = (current: SceneId, delta: number): SceneId => {
      const idx = ARENA_SCENES.findIndex((sc) => sc.id === current);
      const nextIdx = (idx + delta + ARENA_SCENES.length) % ARENA_SCENES.length;
      return ARENA_SCENES[nextIdx].id;
    };

    const poll = () => {
      const gp = getActiveGamepad();
      if (gp) {
        const s = menuStateRef.current;
        const a = Boolean(gp.buttons[0]?.pressed);
        const b = Boolean(gp.buttons[1]?.pressed);
        const x = Boolean(gp.buttons[2]?.pressed);
        const y = Boolean(gp.buttons[3]?.pressed);
        const start = Boolean(gp.buttons[9]?.pressed);
        const stickX = gp.axes.length > 0 ? gp.axes[0] : 0;
        const left = Boolean(
          gp.buttons[14]?.pressed || gp.buttons[4]?.pressed || stickX < -0.65,
        );
        const right = Boolean(
          gp.buttons[15]?.pressed || gp.buttons[5]?.pressed || stickX > 0.65,
        );

        const edgeA = a && !prev.a;
        const edgeB = b && !prev.b;
        const edgeX = x && !prev.x;
        const edgeY = y && !prev.y;
        const edgeStart = start && !prev.start;
        const edgeLeft = left && !prev.left;
        const edgeRight = right && !prev.right;

        if (s.mode === 'select') {
          if (edgeLeft) {
            s.handleSelectCharacter(cycleCharacter(s.selectedId, -1));
          } else if (edgeRight) {
            s.handleSelectCharacter(cycleCharacter(s.selectedId, 1));
          } else if (edgeY) {
            s.handleSelectScene(cycleScene(s.selectedScene, 1));
          } else if (edgeX) {
            engineRef.current?.triggerShowcaseTaunt();
            s.speakGreeting(s.selectedId);
          } else if (edgeA || edgeStart) {
            s.startMatchAs(s.selectedId, s.selectedScene);
          }
        } else if (s.mode === 'playing') {
          if (s.restartOpen) {
            if (edgeLeft) {
              const nextId = cycleCharacter(s.restartChoiceId, -1);
              setRestartChoiceId(nextId);
              s.speakGreeting(nextId);
            } else if (edgeRight) {
              const nextId = cycleCharacter(s.restartChoiceId, 1);
              setRestartChoiceId(nextId);
              s.speakGreeting(nextId);
            } else if (edgeY) {
              setRestartSceneId(cycleScene(s.restartSceneId, 1));
            } else if (edgeA) {
              s.startMatchAs(s.restartChoiceId, s.restartSceneId);
            } else if (edgeB || edgeStart) {
              s.handleCloseRestartMenu();
            }
          } else if (edgeStart) {
            s.handleOpenRestartMenu();
          }
        } else if (s.mode === 'gameover') {
          if (edgeLeft) {
            const nextId = cycleCharacter(s.selectedId, -1);
            setSelectedId(nextId);
            s.speakGreeting(nextId);
          } else if (edgeRight) {
            const nextId = cycleCharacter(s.selectedId, 1);
            setSelectedId(nextId);
            s.speakGreeting(nextId);
          } else if (edgeY) {
            s.handleSelectScene(cycleScene(s.selectedScene, 1));
          } else if (edgeA || edgeStart) {
            s.startMatchAs(s.selectedId, s.selectedScene);
          } else if (edgeB) {
            s.handleReturnSelect();
          }
        }

        prev.a = a;
        prev.b = b;
        prev.x = x;
        prev.y = y;
        prev.start = start;
        prev.left = left;
        prev.right = right;
      }

      rafId = requestAnimationFrame(poll);
    };

    rafId = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      arcadeAudio.setMuted(next);
      if (next) {
        try {
          window.speechSynthesis?.cancel();
        } catch {
          // Ignore
        }
      }
      return next;
    });
  }, []);

  const handleJoystickMove = useCallback((x: number, z: number) => {
    engineRef.current?.setJoystickMove(x, z);
  }, []);

  const handleAimStickMove = useCallback((x: number, y: number) => {
    engineRef.current?.setAimStick(x, y);
  }, []);

  const formatTimer = (sec: number) => {
    const total = Math.max(0, Math.ceil(sec));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const hpPct = Math.max(0, Math.min(100, (hud.playerHp / Math.max(1, hud.playerMaxHp)) * 100));
  const playerRank =
    hud.scoreboard.findIndex((r) => r.isPlayer) + 1 || 1;

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950 text-slate-50">
      {/* Isolated WebGL Viewport Canvas (zero backdrop-blur overlays!) */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 w-full h-full cursor-crosshair"
      />

      {/* Subtle damage vignette when player gets hit */}
      {hud.mode === 'playing' && hud.damageFlashAlpha > 0.02 && (
        <div
          className="pointer-events-none fixed inset-0 z-10"
          style={{
            boxShadow: `inset 0 0 95px rgba(239, 68, 68, ${hud.damageFlashAlpha * 0.72})`,
          }}
        />
      )}

      {/* FIRST-PERSON SHOOTER CENTER CROSSHAIR & AUTO-FIRE LOCK INDICATOR */}
      {hud.mode === 'playing' && !hud.playerRespawning && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div className="relative flex items-center justify-center">
            {/* Outer tactical reticle ring that tightens & lights up on enemy lock */}
            <div
              className={`rounded-full border-2 transition-all duration-100 ${
                hud.lockedTargetName
                  ? 'w-11 h-11 border-rose-400 scale-95'
                  : 'w-14 h-14 border-white/65 scale-100'
              }`}
            />
            {/* Crosshair tick lines */}
            <div
              className={`absolute -top-2 w-0.5 h-3 ${
                hud.lockedTargetName ? 'bg-rose-400' : 'bg-white/80'
              }`}
            />
            <div
              className={`absolute -bottom-2 w-0.5 h-3 ${
                hud.lockedTargetName ? 'bg-rose-400' : 'bg-white/80'
              }`}
            />
            <div
              className={`absolute -left-2 h-0.5 w-3 ${
                hud.lockedTargetName ? 'bg-rose-400' : 'bg-white/80'
              }`}
            />
            <div
              className={`absolute -right-2 h-0.5 w-3 ${
                hud.lockedTargetName ? 'bg-rose-400' : 'bg-white/80'
              }`}
            />
            {/* Center aiming dot */}
            <div
              className={`absolute w-1.5 h-1.5 rounded-full ${
                hud.lockedTargetName ? 'bg-amber-300' : 'bg-white'
              }`}
            />

            {/* Crisp hit confirmation diamond */}
            {hud.hitMarkerAlpha > 0.05 && (
              <div
                className="absolute w-7 h-7 border-2 border-amber-300 rotate-45 rounded-xs"
                style={{opacity: hud.hitMarkerAlpha}}
              />
            )}

            {/* Locked Enemy & Auto-Fire Readout directly beneath crosshair */}
            {hud.lockedTargetName && (
              <div className="absolute top-14 left-1/2 -translate-x-1/2 rounded-lg bg-slate-950/88 border border-rose-400/70 px-2.5 py-1 whitespace-nowrap shadow-lg">
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <span className="text-rose-400 uppercase tracking-wide">
                    Auto-Fire
                  </span>
                  <span className="text-white">{hud.lockedTargetName}</span>
                </div>
                <div className="mt-1 w-28 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-rose-500 transition-all duration-75"
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.lockedTargetHp / Math.max(1, hud.lockedTargetMaxHp)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Respawn overlay notice */}
      {hud.mode === 'playing' && hud.playerRespawning && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div className="rounded-xl bg-slate-950/88 border border-white/15 px-5 py-2.5 font-display text-sm font-bold text-amber-300 shadow-xl">
            Redeploying to Combat Zone...
          </div>
        </div>
      )}

      {/* TOP BAR — Minimal Floating Header (3 clean zones, zero pill clutter) */}
      <header className="pointer-events-none fixed top-0 left-0 right-0 z-20 flex items-start justify-between gap-6 px-5 pt-4">
        {/* Left: Clean Brand Wordmark & Quiet Metadata */}
        <div className="pointer-events-auto rounded-xl bg-slate-950/85 border border-white/12 px-4 py-2.5 shadow-lg">
          <div className="font-display text-lg font-extrabold tracking-tight text-white leading-none whitespace-nowrap">
            Veldaderos Arena
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs text-slate-300 whitespace-nowrap">
            <span>The Veldaderos</span>
            <span aria-hidden="true">·</span>
            <span>{ARENA_SCENE_MAP[selectedScene].subtitle}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num text-amber-400">Best {bestKills} KO</span>
          </div>
        </div>

        {/* Center: Live Match Clock & Score when Playing */}
        {hud.mode === 'playing' && (
          <div className="pointer-events-auto flex items-center gap-5 rounded-xl bg-slate-950/88 border border-white/12 px-5 py-2.5 shadow-lg">
            <div className="text-center">
              <div className="text-[11px] font-medium text-slate-400">Time</div>
              <div
                className={`font-mono-num text-xl font-bold leading-tight ${
                  hud.timeRemaining <= 15 ? 'text-rose-400' : 'text-white'
                }`}
              >
                {formatTimer(hud.timeRemaining)}
              </div>
            </div>

            <div className="h-7 w-px bg-white/12" />

            <div className="text-center">
              <div className="text-[11px] font-medium text-slate-400">KOs</div>
              <div className="font-mono-num text-xl font-bold leading-tight text-amber-400">
                {hud.kills}
              </div>
            </div>

            <div className="h-7 w-px bg-white/12" />

            <div className="text-center">
              <div className="text-[11px] font-medium text-slate-400">Rank</div>
              <div className="font-mono-num text-xl font-bold leading-tight text-sky-400">
                #{playerRank}
              </div>
            </div>

            {hud.streak >= 2 && (
              <>
                <div className="h-7 w-px bg-white/12" />
                <div className="text-center">
                  <div className="text-[11px] font-medium text-slate-400">Streak</div>
                  <div className="font-mono-num text-xl font-bold leading-tight text-emerald-400">
                    {hud.streak}x
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Right: Utility Actions */}
        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          {hud.mode === 'playing' && (
            <>
              <button
                type="button"
                onClick={handleOpenRestartMenu}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition-colors whitespace-nowrap shadow-lg"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restart
              </button>

              <button
                type="button"
                onClick={handleReturnSelect}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950/88 hover:bg-slate-900 border border-white/15 text-xs font-semibold text-slate-100 transition-colors whitespace-nowrap shadow-lg"
              >
                Roster
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="p-2.5 rounded-xl bg-slate-950/88 hover:bg-slate-900 border border-white/15 text-slate-200 transition-colors shadow-lg"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* LIVE KILL FEED & COMPACT TOP-3 (Playing mode only, clean top-right below controls) */}
      {hud.mode === 'playing' && (
        <div className="pointer-events-none fixed top-20 right-5 z-20 flex flex-col items-end gap-2 max-w-xs">
          {hud.scoreboard.length > 0 && (
            <div className="rounded-xl bg-slate-950/82 border border-white/10 px-3.5 py-2.5 w-52">
              <div className="text-[11px] font-semibold text-slate-400 mb-1.5">
                Arena Leaders
              </div>
              <div className="space-y-1">
                {hud.scoreboard.slice(0, 4).map((row, idx) => (
                  <div
                    key={row.id}
                    className={`flex items-center justify-between text-xs ${
                      row.isPlayer ? 'text-amber-300 font-bold' : 'text-slate-200'
                    }`}
                  >
                    <span className="truncate">
                      {idx + 1}. {row.name}
                    </span>
                    <span className="font-mono-num ml-2 shrink-0">
                      {row.kills} KO
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {hud.killFeed.length > 0 && (
            <div className="flex flex-col items-end gap-1">
              {hud.killFeed.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg bg-slate-950/82 border border-white/10 px-3 py-1 text-xs text-slate-200 whitespace-nowrap"
                >
                  <span
                    className={
                      item.isPlayerKiller
                        ? 'font-bold text-amber-300'
                        : 'font-semibold text-white'
                    }
                  >
                    {item.killer}
                  </span>
                  <span className="text-slate-400 mx-1.5">KO&apos;d</span>
                  <span className="font-semibold text-rose-300">{item.victim}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CHARACTER SELECT — FLOATING GREETING CALLOUT ABOVE 3D SHOWCASE */}
      {hud.mode === 'select' && (
        <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-20 max-w-[90vw]">
          <div className="inline-flex items-center gap-2.5 rounded-2xl bg-slate-950/88 border border-amber-400/50 px-4 py-2 shadow-2xl">
            <MessageSquareQuote className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-display text-sm font-bold text-amber-300 whitespace-nowrap">
              {selectedChar.name}:
            </span>
            <span className="text-sm font-semibold text-white italic">
              &ldquo;{selectedChar.greeting}&rdquo;
            </span>
          </div>
        </div>
      )}

      {/* MATCH START GREETING BANNER IN FPS ARENA */}
      {hud.mode === 'playing' && matchGreetingVisible && (
        <div className="pointer-events-none fixed top-24 left-1/2 -translate-x-1/2 z-20 max-w-[90vw]">
          <div className="inline-flex items-center gap-2.5 rounded-2xl bg-slate-950/90 border border-amber-400/60 px-4 py-2 shadow-2xl">
            <MessageSquareQuote className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-display text-sm font-extrabold text-amber-300 whitespace-nowrap">
              {selectedChar.name}:
            </span>
            <span className="text-sm font-semibold text-white italic">
              &ldquo;{selectedChar.greeting}&rdquo;
            </span>
          </div>
        </div>
      )}

      {/* CHARACTER SELECT — UNIFIED COLLAPSIBLE BOTTOM DOCK (100% unobstructed center 3D model!) */}
      {hud.mode === 'select' && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(1080px,95vw)] flex flex-col items-center">
          {/* Collapse / Expand Tab */}
          <button
            type="button"
            onClick={() => setDockCollapsed((c) => !c)}
            className="mb-1.5 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-t-lg rounded-b-md bg-slate-950/88 hover:bg-slate-900 border border-white/15 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shadow-md"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                Show Veldaderos ({selectedChar.name})
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                Hide Dock
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="w-full rounded-2xl bg-slate-950/90 border border-white/14 p-4 shadow-2xl space-y-3.5">
              {/* Top Row: Active Character Showcase Summary + Primary CTA */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className="w-11 h-11 rounded-xl shrink-0 flex items-center justify-center font-display text-lg font-extrabold text-white border border-white/20"
                    style={{backgroundColor: selectedChar.accentHex}}
                  >
                    {selectedChar.name.slice(0, 2)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <h1 className="font-display text-2xl font-extrabold text-white leading-tight">
                        {selectedChar.name}
                      </h1>
                      <span className="text-sm font-medium text-amber-300">
                        {selectedChar.species}
                      </span>
                      <span className="text-xs text-slate-400">
                        · {selectedChar.title}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                      <span>
                        <strong className="text-white">{selectedChar.attackName}:</strong>{' '}
                        {selectedChar.attackDesc}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Compact Stat Bars + Action Buttons */}
                <div className="flex items-center gap-4 shrink-0">
                  <div className="hidden lg:flex items-center gap-4 text-xs text-slate-300 pr-2 border-r border-white/10">
                    <div>
                      <div className="text-[11px] text-slate-400">HP</div>
                      <div className="font-mono-num font-bold text-white">
                        {selectedChar.maxHp}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Speed</div>
                      <div className="font-mono-num font-bold text-white">
                        {selectedChar.moveSpeed.toFixed(1)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Power</div>
                      <div className="font-mono-num font-bold text-white">
                        {selectedChar.damage}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      engineRef.current?.triggerShowcaseTaunt();
                      speakGreeting(selectedId);
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 transition-colors whitespace-nowrap"
                  >
                    Greet &amp; Test
                  </button>

                  <button
                    type="button"
                    onClick={handleStartMatch}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-extrabold transition-colors whitespace-nowrap shadow-md"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Play Arena
                  </button>
                </div>
              </div>

              {/* Scene Selector Row (live 3D environment switch!) */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 border-t border-white/10">
                <span className="text-xs font-semibold text-slate-400 whitespace-nowrap">
                  Arena Scene
                </span>
                <div className="flex flex-wrap items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-white/10">
                  {ARENA_SCENES.map((sc) => {
                    const active = sc.id === selectedScene;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => handleSelectScene(sc.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-amber-500 text-slate-950 shadow-sm'
                            : 'text-slate-300 hover:text-white hover:bg-slate-800'
                        }`}
                      >
                        {sc.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Row: All 11 Playable Cartoon Fighters Selector Strip */}
              <div className="roster-scroll flex items-center gap-2 overflow-x-auto pb-1">
                {CHARACTERS.map((char) => {
                  const active = char.id === selectedId;
                  return (
                    <button
                      key={char.id}
                      type="button"
                      onClick={() => handleSelectCharacter(char.id)}
                      className={`group flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left transition-all shrink-0 ${
                        active
                          ? 'bg-slate-800 border-amber-400 text-white shadow-sm'
                          : 'bg-slate-900/80 border-white/10 text-slate-300 hover:bg-slate-800/80 hover:border-white/25'
                      }`}
                    >
                      <span
                        className="w-3 h-8 rounded-full shrink-0"
                        style={{backgroundColor: char.accentHex}}
                      />
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold leading-tight whitespace-nowrap">
                          {char.name}
                        </div>
                        <div className="text-[11px] text-slate-400 leading-tight whitespace-nowrap">
                          {char.species}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* LIVE BATTLE BOTTOM HUD + TWIN-STICK FPS CONTROLS (Left Move circle, Center HP, Right Aim circle) */}
      {hud.mode === 'playing' && (
        <>
          <TouchControls
            isTargetLocked={Boolean(hud.lockedTargetName)}
            onJoystickMove={handleJoystickMove}
            onAimStickMove={handleAimStickMove}
          />

          <div className="pointer-events-none fixed bottom-5 left-1/2 -translate-x-1/2 z-20 hidden sm:block w-[min(360px,calc(100vw-420px))]">
            <div className="rounded-2xl bg-slate-950/88 border border-white/14 px-4 py-2.5 shadow-2xl">
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-display text-sm font-bold text-white truncate">
                    {selectedChar.name}
                  </span>
                  <span className="text-xs text-slate-400 truncate">
                    {selectedChar.species}
                  </span>
                  {hud.poisoned && (
                    <span className="text-xs font-semibold text-lime-400 shrink-0">
                      · Poisoned
                    </span>
                  )}
                </div>
                <span className="font-mono-num text-xs font-bold text-white shrink-0">
                  {hud.playerHp} / {hud.playerMaxHp}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    hpPct > 50
                      ? 'bg-emerald-500'
                      : hpPct > 25
                        ? 'bg-amber-400'
                        : 'bg-rose-500'
                  }`}
                  style={{width: `${hpPct}%`}}
                />
              </div>
            </div>
          </div>
        </>
      )}

      {/* MATCH OVER SCOREBOARD OVERLAY */}
      {hud.mode === 'gameover' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/75">
          <div className="w-full max-w-xl rounded-2xl bg-slate-900 border border-white/15 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-amber-400 text-xs font-semibold">
                  <Trophy className="w-4 h-4" />
                  <span>Veldaderos Arena Match Complete</span>
                </div>
                <h2 className="font-display text-3xl font-extrabold text-white mt-1">
                  {playerRank === 1
                    ? `${selectedChar.name} Wins Veldaderos Arena!`
                    : `Finished #${playerRank} as ${selectedChar.name}`}
                </h2>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-400">Your KOs</div>
                <div className="font-mono-num text-3xl font-bold text-amber-400">
                  {hud.kills}
                </div>
              </div>
            </div>

            {/* Clean Tabular Leaderboard */}
            <div className="rounded-xl border border-white/10 overflow-hidden bg-slate-950/70">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-slate-400">
                  <tr>
                    <th className="py-2.5 px-3 font-medium">Rank</th>
                    <th className="py-2.5 px-3 font-medium">Fighter</th>
                    <th className="py-2.5 px-3 font-medium text-right">KOs</th>
                    <th className="py-2.5 px-3 font-medium text-right">Deaths</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {hud.scoreboard.map((row, idx) => (
                    <tr
                      key={row.id}
                      className={row.isPlayer ? 'bg-amber-500/12 text-white font-semibold' : 'text-slate-300'}
                    >
                      <td className="py-2 px-3 font-mono-num">#{idx + 1}</td>
                      <td className="py-2 px-3">
                        {row.name}{' '}
                        <span className="text-slate-400 font-normal">
                          · {row.species}
                        </span>
                        {row.isPlayer && (
                          <span className="ml-2 text-amber-300">(You)</span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-right font-mono-num font-bold text-amber-300">
                        {row.kills}
                      </td>
                      <td className="py-2 px-3 text-right font-mono-num text-slate-400">
                        {row.deaths}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Quick Scene & Fighter Picker before Restarting */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-300">
                  Arena Scene
                </span>
                <div className="flex flex-wrap items-center gap-1 bg-slate-950/85 p-1 rounded-xl border border-white/10">
                  {ARENA_SCENES.map((sc) => {
                    const active = sc.id === selectedScene;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => handleSelectScene(sc.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-300 hover:text-white hover:bg-slate-800'
                        }`}
                      >
                        {sc.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-300">
                  Change Fighter for Next Match
                </div>
                <div className="roster-scroll flex items-center gap-2 overflow-x-auto pb-1">
                  {CHARACTERS.map((char) => {
                    const active = char.id === selectedId;
                    return (
                      <button
                        key={char.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(char.id);
                          speakGreeting(char.id);
                        }}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-left transition-all shrink-0 ${
                          active
                            ? 'bg-slate-800 border-amber-400 text-white'
                            : 'bg-slate-950/80 border-white/10 text-slate-300 hover:bg-slate-800/80'
                        }`}
                      >
                        <span
                          className="w-2.5 h-6 rounded-full shrink-0"
                          style={{backgroundColor: char.accentHex}}
                        />
                        <div>
                          <div className="font-display text-xs font-bold leading-tight whitespace-nowrap">
                            {char.name}
                          </div>
                          <div className="text-[10px] text-slate-400 leading-tight whitespace-nowrap">
                            {char.species}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={handleReturnSelect}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-100 transition-colors whitespace-nowrap"
              >
                Full Roster
              </button>
              <button
                type="button"
                onClick={() => startMatchAs(selectedId, selectedScene)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-extrabold transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                Restart as {selectedChar.name}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* IN-MATCH RESTART & CHANGE PLAYER MODAL */}
      {hud.mode === 'playing' && restartOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/78">
          <div className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-white/15 p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-amber-400 uppercase tracking-wide">
                  Match Paused
                </div>
                <h2 className="font-display text-2xl font-extrabold text-white mt-0.5">
                  Restart Game &amp; Choose Fighter
                </h2>
              </div>
              <button
                type="button"
                onClick={handleCloseRestartMenu}
                aria-label="Resume match"
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Selected Restart Fighter Preview + Greeting */}
            <div className="rounded-xl bg-slate-950/80 border border-white/10 p-3.5 flex items-center gap-3.5">
              <div
                className="w-11 h-11 rounded-xl shrink-0 flex items-center justify-center font-display text-lg font-extrabold text-white border border-white/20"
                style={{backgroundColor: CHARACTER_MAP[restartChoiceId].accentHex}}
              >
                {CHARACTER_MAP[restartChoiceId].name.slice(0, 2)}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-display text-lg font-extrabold text-white">
                    {CHARACTER_MAP[restartChoiceId].name}
                  </span>
                  <span className="text-xs font-medium text-amber-300">
                    {CHARACTER_MAP[restartChoiceId].species}
                  </span>
                </div>
                <div className="text-xs text-slate-300 italic mt-0.5 truncate">
                  &ldquo;{CHARACTER_MAP[restartChoiceId].greeting}&rdquo;
                </div>
              </div>
            </div>

            {/* Scene Picker inside Pause/Restart Modal */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-300">
                Arena Scene
              </span>
              <div className="flex flex-wrap items-center gap-1 bg-slate-950/85 p-1 rounded-xl border border-white/10">
                {ARENA_SCENES.map((sc) => {
                  const active = sc.id === restartSceneId;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setRestartSceneId(sc.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      {sc.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* All 11 Veldaderos Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1 roster-scroll">
              {CHARACTERS.map((char) => {
                const active = char.id === restartChoiceId;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => {
                      setRestartChoiceId(char.id);
                      speakGreeting(char.id);
                    }}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left transition-all ${
                      active
                        ? 'bg-slate-800 border-amber-400 text-white shadow-sm'
                        : 'bg-slate-950/75 border-white/10 text-slate-300 hover:bg-slate-800/80 hover:border-white/25'
                    }`}
                  >
                    <span
                      className="w-2.5 h-8 rounded-full shrink-0"
                      style={{backgroundColor: char.accentHex}}
                    />
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold leading-tight truncate">
                        {char.name}
                      </div>
                      <div className="text-[11px] text-slate-400 leading-tight truncate">
                        {char.species}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={handleCloseRestartMenu}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-100 transition-colors whitespace-nowrap"
              >
                Resume Match
              </button>

              <button
                type="button"
                onClick={() => startMatchAs(restartChoiceId, restartSceneId)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-extrabold transition-colors whitespace-nowrap shadow-md"
              >
                <RotateCcw className="w-4 h-4" />
                Restart ({ARENA_SCENE_MAP[restartSceneId].label})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
