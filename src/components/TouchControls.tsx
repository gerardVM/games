import {useCallback, useEffect, useRef, useState} from 'react';
import {Crosshair} from 'lucide-react';

interface TouchControlsProps {
  isTargetLocked: boolean;
  onJoystickMove: (x: number, z: number) => void;
  onAimStickMove: (x: number, y: number) => void;
}

const PAD_SIZE = 136;
const KNOB_SIZE = 54;
const MAX_OFFSET = (PAD_SIZE - KNOB_SIZE) / 2;

export function TouchControls({
  isTargetLocked,
  onJoystickMove,
  onAimStickMove,
}: TouchControlsProps) {
  // Left circle: Move stick
  const movePadRef = useRef<HTMLDivElement | null>(null);
  const movePointerId = useRef<number | null>(null);
  const [moveOffset, setMoveOffset] = useState({x: 0, y: 0});
  const [moveDragging, setMoveDragging] = useState(false);

  // Right circle: Aim stick ("Apuntar objetivo")
  const aimPadRef = useRef<HTMLDivElement | null>(null);
  const aimPointerId = useRef<number | null>(null);
  const [aimOffset, setAimOffset] = useState({x: 0, y: 0});
  const [aimDragging, setAimDragging] = useState(false);

  // Release both sticks cleanly on unmount
  useEffect(() => {
    return () => {
      onJoystickMove(0, 0);
      onAimStickMove(0, 0);
    };
  }, [onJoystickMove, onAimStickMove]);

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

      {/* BOTTOM RIGHT: Circular Aim Target Stick ("Apuntar objetivo") */}
      <div className="fixed bottom-5 right-5 z-30 flex flex-col items-center gap-1.5 select-none touch-none">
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
              ? 'border-rose-400'
              : aimDragging
                ? 'border-amber-400'
                : 'border-white/22 hover:border-white/40'
          }`}
        >
          {/* Tactical reticle guide lines inside the Aim circle */}
          <div className="pointer-events-none absolute inset-4 rounded-full border border-white/12" />
          <div className="pointer-events-none absolute top-3 bottom-3 left-1/2 -translate-x-1/2 w-px bg-white/14" />
          <div className="pointer-events-none absolute left-3 right-3 top-1/2 -translate-y-1/2 h-px bg-white/14" />

          {/* Draggable Aim Thumb Knob */}
          <div
            style={{
              width: KNOB_SIZE,
              height: KNOB_SIZE,
              transform: `translate(calc(-50% + ${aimOffset.x}px), calc(-50% + ${aimOffset.y}px))`,
            }}
            className={`pointer-events-none absolute top-1/2 left-1/2 rounded-full border-2 shadow-lg flex items-center justify-center transition-colors ${
              isTargetLocked
                ? 'bg-rose-500 border-white text-white'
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
            isTargetLocked ? 'text-rose-300' : 'text-amber-200'
          }`}
        >
          {isTargetLocked ? 'Auto-Firing' : 'Aim Target'}
        </span>
      </div>
    </>
  );
}
