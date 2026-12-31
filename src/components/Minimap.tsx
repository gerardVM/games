import {ARENA_SCENE_MAP, type SceneId} from '../game/arena';
import type {MinimapSnapshot} from '../game/ArenaEngine';

interface MinimapProps {
  data: MinimapSnapshot;
  sceneId: SceneId;
}

const SCENE_MAP_THEME: Record<
  SceneId,
  {bg: string; grid: string; border: string; obstacle: string}
> = {
  combat: {
    bg: '#3b342b',
    grid: 'rgba(255,255,255,0.08)',
    border: '#d97706',
    obstacle: '#8c7a62',
  },
  airsoft: {
    bg: '#334155',
    grid: 'rgba(250,204,21,0.12)',
    border: '#3b82f6',
    obstacle: '#94a3b8',
  },
  restaurant: {
    bg: '#3d2219',
    grid: 'rgba(250,204,21,0.12)',
    border: '#e11d48',
    obstacle: '#b45309',
  },
  paintball: {
    bg: '#1f5a2b',
    grid: 'rgba(255,255,255,0.16)',
    border: '#22c55e',
    obstacle: '#facc15',
  },
  space: {
    bg: '#111827',
    grid: 'rgba(56,189,248,0.16)',
    border: '#38bdf8',
    obstacle: '#64748b',
  },
};

const MAP_SIZE = 148;
const PAD = 7;
const INNER = MAP_SIZE - PAD * 2;

export function Minimap({data, sceneId}: MinimapProps) {
  const theme = SCENE_MAP_THEME[sceneId];
  const halfW = Math.max(1, data.arenaHalfW);
  const halfD = Math.max(1, data.arenaHalfD);

  const toX = (worldX: number) =>
    PAD + ((worldX + halfW) / (2 * halfW)) * INNER;
  const toY = (worldZ: number) =>
    PAD + ((worldZ + halfD) / (2 * halfD)) * INNER;
  const toR = (worldR: number) => (worldR / (2 * halfW)) * INNER;

  const player = data.fighters.find((f) => f.isPlayer && f.alive);

  // Build directional vision cone path for our red player marker
  let visionPath = '';
  if (player) {
    const px = toX(player.x);
    const py = toY(player.z);
    const coneLen = 20;
    const halfSpread = 0.42;
    const leftAngle = player.yaw - halfSpread;
    const rightAngle = player.yaw + halfSpread;
    const x1 = px + Math.sin(leftAngle) * coneLen;
    const y1 = py + Math.cos(leftAngle) * coneLen;
    const x2 = px + Math.sin(rightAngle) * coneLen;
    const y2 = py + Math.cos(rightAngle) * coneLen;
    visionPath = `M ${px} ${py} L ${x1} ${y1} A ${coneLen} ${coneLen} 0 0 0 ${x2} ${y2} Z`;
  }

  return (
    <div className="pointer-events-none select-none rounded-xl bg-slate-950/88 border border-white/15 p-2 shadow-2xl">
      <div className="flex items-center justify-between px-0.5 pb-1.5 text-[10px] font-bold tracking-wide text-slate-300">
        <span className="truncate">{ARENA_SCENE_MAP[sceneId].label}</span>
        <span className="text-slate-400 font-mono-num">TOP VIEW</span>
      </div>

      <svg
        width={MAP_SIZE}
        height={MAP_SIZE}
        viewBox={`0 0 ${MAP_SIZE} ${MAP_SIZE}`}
        className="block rounded-lg overflow-hidden"
        aria-label="Arena top-down minimap"
      >
        {/* Arena ground fill */}
        <rect
          x={0}
          y={0}
          width={MAP_SIZE}
          height={MAP_SIZE}
          fill={theme.bg}
        />

        {/* Subtle tactical quadrant grid */}
        <line
          x1={MAP_SIZE / 2}
          y1={PAD}
          x2={MAP_SIZE / 2}
          y2={MAP_SIZE - PAD}
          stroke={theme.grid}
          strokeWidth={1}
        />
        <line
          x1={PAD}
          y1={MAP_SIZE / 2}
          x2={MAP_SIZE - PAD}
          y2={MAP_SIZE / 2}
          stroke={theme.grid}
          strokeWidth={1}
        />
        <circle
          cx={MAP_SIZE / 2}
          cy={MAP_SIZE / 2}
          r={INNER * 0.14}
          fill="none"
          stroke={theme.grid}
          strokeWidth={1}
        />

        {/* Perimeter border */}
        <rect
          x={PAD}
          y={PAD}
          width={INNER}
          height={INNER}
          fill="none"
          stroke={theme.border}
          strokeWidth={1.5}
          strokeOpacity={0.75}
          rx={3}
        />

        {/* Arena cover obstacles */}
        {data.obstacles.map((ob, idx) => (
          <circle
            key={idx}
            cx={toX(ob.x)}
            cy={toY(ob.z)}
            r={Math.max(2.6, toR(ob.radius))}
            fill={theme.obstacle}
            fillOpacity={0.75}
            stroke="rgba(15,23,42,0.75)"
            strokeWidth={0.8}
          />
        ))}

        {/* Active Health Pickups (small green dots) */}
        {data.pickups.map((p, idx) =>
          p.active ? (
            <circle
              key={`hp_${idx}`}
              cx={toX(p.x)}
              cy={toY(p.z)}
              r={2.1}
              fill="#10b981"
            />
          ) : null,
        )}

        {/* Active TNT Explosive Boxes (bright orange squares) */}
        {data.tntBoxes.map((t, idx) =>
          t.active ? (
            <rect
              key={`tnt_${idx}`}
              x={toX(t.x) - 2.3}
              y={toY(t.z) - 2.3}
              width={4.6}
              height={4.6}
              fill="#f97316"
              stroke="#fef08a"
              strokeWidth={0.7}
              rx={0.7}
            />
          ) : null,
        )}

        {/* Player facing vision cone (red) */}
        {visionPath && (
          <path d={visionPath} fill="rgba(239, 68, 68, 0.28)" />
        )}

        {/* Rival Fighters (bright cyan dots; white ring if flying on jetpack) */}
        {data.fighters.map((f) => {
          if (f.isPlayer || !f.alive) return null;
          const fx = toX(f.x);
          const fy = toY(f.z);
          return (
            <g key={f.id}>
              {f.flying && (
                <circle
                  cx={fx}
                  cy={fy}
                  r={5.2}
                  fill="none"
                  stroke="#facc15"
                  strokeWidth={1}
                  strokeOpacity={0.85}
                />
              )}
              <circle
                cx={fx}
                cy={fy}
                r={3.4}
                fill="#38bdf8"
                stroke="#0f172a"
                strokeWidth={1}
              />
            </g>
          );
        })}

        {/* Our Player (vivid RED marker with white crisp outline) */}
        {player && (
          <g>
            {player.flying && (
              <circle
                cx={toX(player.x)}
                cy={toY(player.z)}
                r={6.4}
                fill="none"
                stroke="#fca5a5"
                strokeWidth={1.2}
              />
            )}
            <circle
              cx={toX(player.x)}
              cy={toY(player.z)}
              r={4.3}
              fill="#ef4444"
              stroke="#ffffff"
              strokeWidth={1.3}
            />
          </g>
        )}
      </svg>

      {/* Compact color key */}
      <div className="mt-1.5 flex items-center justify-between px-0.5 text-[10px] text-slate-300">
        <span className="inline-flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
          You
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-sky-400 inline-block" />
          Rivals
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2 h-2 rounded-xs bg-orange-500 inline-block" />
          TNT
        </span>
      </div>
    </div>
  );
}
