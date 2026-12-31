import {useCallback, useEffect, useRef, useState} from 'react';
import {Crosshair, Flame} from 'lucide-react';

interface TouchControlsProps {
  isTargetLocked: boolean;
  lockedTargetIsTnt?: boolean;
  jetpackGas: number;
  jetpackMaxGas: number;
  jetpackActive: boolean;
  onJoystickMove: (x: number, z: number) => void;
  onAimStickMove: (x: number, y: number) => void;
  onJetpackHoldChange: (held: boolean) => void;
}

const PAD_SIZE = 136;
const KNOB_SIZE = 54;
const MAX_OFFSET = (PAD_SIZE - KNOB_SIZE) / 2;

export function TouchControls({
  isTargetLocked,
  lockedTargetIsTnt = false,
  jetpackGas,
  jetpackMaxGas,
  jetpackActive,
  onJoystickMove,
  onAimStickMove,
  onJetpackHoldChange,
}: TouchControlsProps) {
  // Left circle: Move stick
  const movePadRef = useRef<HTMLDivElement | null>(null);
  const movePointerId = useRef<number | null>(null);
  const [moveOffset, setMoveOffset] = useState({x: 0, y: 0});
  const [moveDragging, setMoveDragging] = useState(false);

  // Right circle: Aim stick
  const aimPadRef = useRef<HTMLDivElement | null>(null);
  const aimPointerId = useRef<number | null>(null);
  const [aimOffset, setAimOffset] = useState({x: 0, y: 0});
  const [aimDragging, setAimDragging] = useState(false);

  // Jetpack hold button pointer tracking
  const jetPointerId = useRef<number | null>(null);
  const [jetPressed, setJetPressed] = useState(false);

  // Release all virtual controls cleanly on unmount
  useEffect(() => {
    return () => {
      onJoystickMove(0, 0);
      onAimStickMove(0, 0);
      onJetpackHoldChange(false);
    };
  }, [onJoystickMove, onAimStickMove, onJetpackHoldChange]);

  const computeStickOffset = (
    pad: HTMLDivElement | null,
    clientX: number,
    clientY: number,
  ) => {
    if (!pad) return null;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_OFFSET) {
      dx = (dx / dist) * MAX_OFFSET;
      dy = (dy / dist) * MAX_OFFSET;
    }
    return {dx, dy, nx: dx / MAX_OFFSET, ny: dy / MAX_OFFSET};
  };

  const updateMoveStick = useCallback(
    (clientX: number, clientY: number) => {
      const res = computeStickOffset(movePadRef.current, clientX, clientY);
      if (!res) return;
      setMoveOffset({x: res.dx, y: res.dy});
      onJoystickMove(res.nx, res.ny);
    },
    [onJoystickMove],
  );

  const updateAimStick = useCallback(
    (clientX: number, clientY: number) => {
      const res = computeStickOffset(aimPadRef.current, clientX, clientY);
      if (!res) return;
      setAimOffset({x: res.dx, y: res.dy});
      onAimStickMove(res.nx, res.ny);
    },
    [onAimStickMove],
  );

  // Move pad pointer handlers
  const handleMoveDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (movePointerId.current !== null) return;
    movePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setMoveDragging(true);
    updateMoveStick(e.clientX, e.clientY);
  };

  const handleMoveMove = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (movePointerId.current !== e.pointerId) return;
    updateMoveStick(e.clientX, e.clientY);
  };

  const handleMoveUp = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (movePointerId.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    movePointerId.current = null;
    setMoveDragging(false);
    setMoveOffset({x: 0, y: 0});
    onJoystickMove(0, 0);
  };

  // Aim pad pointer handlers
  const handleAimDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (aimPointerId.current !== null) return;
    aimPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setAimDragging(true);
    updateAimStick(e.clientX, e.clientY);
  };

  const handleAimMove = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (aimPointerId.current !== e.pointerId) return;
    updateAimStick(e.clientX, e.clientY);
  };

  const handleAimUp = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (aimPointerId.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    aimPointerId.current = null;
    setAimDragging(false);
    setAimOffset({x: 0, y: 0});
    onAimStickMove(0, 0);
  };

  // Jetpack hold button handlers
  const handleJetDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (jetPointerId.current !== null) return;
    jetPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setJetPressed(true);
    onJetpackHoldChange(true);
  };

  const handleJetUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (jetPointerId.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    jetPointerId.current = null;
    setJetPressed(false);
    onJetpackHoldChange(false);
  };

  const gasRatio = Math.max(0, Math.min(1, jetpackGas / Math.max(0.01, jetpackMaxGas)));
  const ringR = 29;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - gasRatio);

  return (
    <>
      {/* BOTTOM LEFT: Circular Movement Stick */}
      <div className="fixed bottom-5 left-5 z-30 flex flex-col items-center gap-1.5 select-none touch-none">
        <div
          ref={movePadRef}
          role="slider"
          aria-label="Move player stick"
          aria-valuetext={`${Math.round((moveOffset.x / MAX_OFFSET) * 100)}, ${Math.round((moveOffset.y / MAX_OFFSET) * 100)}`}
          onPointerDown={handleMoveDown}
          onPointerMove={handleMoveMove}
          onPointerUp={handleMoveUp}
          onPointerCancel={handleMoveUp}
          style={{width: PAD_SIZE, height: PAD_SIZE}}
          className={`relative rounded-full bg-slate-950/80 border-2 shadow-2xl cursor-grab active:cursor-grabbing transition-colors ${
            moveDragging
              ? 'border-sky-400'
              : 'border-white/22 hover:border-white/40'
          }`}
        >
          {/* Inner directional guide ring & compass ticks */}
          <div className="pointer-events-none absolute inset-4 rounded-full border border-white/12" />
          <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 w-1.5 h-2 rounded-full bg-white/32" />
          <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 w-1.5 h-2 rounded-full bg-white/32" />
          <div className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 w-2 h-1.5 rounded-full bg-white/32" />
          <div className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-2 h-1.5 rounded-full bg-white/32" />

          {/* Draggable Thumb Knob */}
          <div
            style={{
              width: KNOB_SIZE,
              height: KNOB_SIZE,
              transform: `translate(calc(-50% + ${moveOffset.x}px), calc(-50% + ${moveOffset.y}px))`,
            }}
            className={`pointer-events-none absolute top-1/2 left-1/2 rounded-full border-2 shadow-lg flex items-center justify-center transition-colors ${
              moveDragging
                ? 'bg-sky-400 border-white'
                : 'bg-slate-800 border-sky-300/80'
            }`}
          >
            <div
              className={`w-3 h-3 rounded-full ${
                moveDragging ? 'bg-slate-950' : 'bg-sky-400'
              }`}
            />
          </div>
        </div>
        <span className="pointer-events-none text-[11px] font-semibold text-slate-200 drop-shadow">
          Move
        </span>
      </div>

      {/* BOTTOM RIGHT: Jetpack Hold Button (above) + Circular Aim Target Stick */}
      <div className="fixed bottom-5 right-5 z-30 flex flex-col items-center gap-3 select-none touch-none">
        {/* Jetpack Circular Hold Button with 5s Gas Ring */}
        <div className="flex flex-col items-center gap-1">
          <button
            type="button"
            aria-label="Hold to use jetpack"
            onPointerDown={handleJetDown}
            onPointerUp={handleJetUp}
            onPointerCancel={handleJetUp}
            className={`relative w-[68px] h-[68px] rounded-full bg-slate-950/86 border shadow-xl flex flex-col items-center justify-center transition-transform active:scale-95 ${
              jetpackActive || jetPressed
                ? 'border-orange-400'
                : gasRatio > 0.05
                  ? 'border-white/25 hover:border-orange-300/70'
                  : 'border-slate-700 opacity-80'
            }`}
          >
            <svg
              width={68}
              height={68}
              viewBox="0 0 68 68"
              className="pointer-events-none absolute inset-0 -rotate-90"
            >
              <circle
                cx={34}
                cy={34}
                r={ringR}
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth={4}
              />
              <circle
                cx={34}
                cy={34}
                r={ringR}
                fill="none"
                stroke={
                  jetpackActive
                    ? '#fb923c'
                    : gasRatio > 0.25
                      ? '#38bdf8'
                      : '#f43f5e'
                }
                strokeWidth={4}
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <Flame
              className={`w-5 h-5 ${
                jetpackActive
                  ? 'text-orange-400'
                  : gasRatio > 0.05
                    ? 'text-sky-300'
                    : 'text-slate-500'
              }`}
            />
            <span className="font-mono-num text-[10px] font-bold text-white leading-none mt-0.5">
              {jetpackGas.toFixed(1)}s
            </span>
          </button>
          <span className="pointer-events-none text-[10px] font-semibold text-slate-200 drop-shadow">
            Jetpack · Space
          </span>
        </div>

        {/* Circular Aim Target Stick */}
        <div className="flex flex-col items-center gap-1.5">
          <div
            ref={aimPadRef}
            role="slider"
            aria-label="Aim target stick"
            aria-valuetext={`${Math.round((aimOffset.x / MAX_OFFSET) * 100)}, ${Math.round((aimOffset.y / MAX_OFFSET) * 100)}`}
            onPointerDown={handleAimDown}
            onPointerMove={handleAimMove}
            onPointerUp={handleAimUp}
            onPointerCancel={handleAimUp}
            style={{width: PAD_SIZE, height: PAD_SIZE}}
            className={`relative rounded-full bg-slate-950/80 border-2 shadow-2xl cursor-grab active:cursor-grabbing transition-colors ${
              isTargetLocked
                ? lockedTargetIsTnt
                  ? 'border-orange-400'
                  : 'border-rose-400'
                : aimDragging
                  ? 'border-amber-400'
                  : 'border-white/22 hover:border-white/40'
            }`}
          >
            <div className="pointer-events-none absolute inset-4 rounded-full border border-white/12" />
            <div className="pointer-events-none absolute top-3 bottom-3 left-1/2 -translate-x-1/2 w-px bg-white/14" />
            <div className="pointer-events-none absolute left-3 right-3 top-1/2 -translate-y-1/2 h-px bg-white/14" />

            <div
              style={{
                width: KNOB_SIZE,
                height: KNOB_SIZE,
                transform: `translate(calc(-50% + ${aimOffset.x}px), calc(-50% + ${aimOffset.y}px))`,
              }}
              className={`pointer-events-none absolute top-1/2 left-1/2 rounded-full border-2 shadow-lg flex items-center justify-center transition-colors ${
                isTargetLocked
                  ? lockedTargetIsTnt
                    ? 'bg-orange-500 border-white text-white'
                    : 'bg-rose-500 border-white text-white'
                  : aimDragging
                    ? 'bg-amber-400 border-white text-slate-950'
                    : 'bg-slate-800 border-amber-300/80 text-amber-300'
              }`}
            >
              <Crosshair className="w-6 h-6 stroke-[2.4]" />
            </div>
          </div>
          <span
            className={`pointer-events-none text-[11px] font-semibold drop-shadow ${
              isTargetLocked
                ? lockedTargetIsTnt
                  ? 'text-orange-300'
                  : 'text-rose-300'
                : 'text-amber-200'
            }`}
          >
            {isTargetLocked
              ? lockedTargetIsTnt
                ? 'Detonating TNT'
                : 'Auto-Firing'
              : 'Aim Target'}
          </span>
        </div>
      </div>
    </>
  );
}
