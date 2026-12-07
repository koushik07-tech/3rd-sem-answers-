import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { soundFx } from '../../lib/sound';
import { useStudyStore } from '../../store/useStudyStore';
import { WebGLErrorBoundary, canUseWebGL } from '../common/WebGLErrorBoundary';
import { GameShell } from './GameShell';

interface StackLayer {
  x: number;
  z: number;
  w: number;
  d: number;
  y: number;
  color: string;
}

const PALETTE = ['#7c5cff', '#22d3ee', '#a3e635', '#38bdf8', '#c084fc'];

function MovingSlabScene({
  layers,
  activeWidth,
  activeDepth,
  activeY,
  phase,
  moverXRef,
}: {
  layers: StackLayer[];
  activeWidth: number;
  activeDepth: number;
  activeY: number;
  phase: 'start' | 'playing' | 'paused' | 'gameover';
  moverXRef: React.MutableRefObject<number>;
}) {
  const dirRef = useRef(1);

  useFrame((state, delta) => {
    if (phase === 'playing') {
      moverXRef.current += dirRef.current * delta * 2.5;
      if (moverXRef.current > 2.2) {
        moverXRef.current = 2.2;
        dirRef.current = -1;
      } else if (moverXRef.current < -2.2) {
        moverXRef.current = -2.2;
        dirRef.current = 1;
      }
    }
    const targetCamY = Math.max(2.6, activeY + 1.8);
    state.camera.position.y += (targetCamY - state.camera.position.y) * 0.08;
    state.camera.lookAt(0, Math.max(0, activeY - 1), 0);
  });

  return (
    <>
      <ambientLight intensity={0.65} />
      <directionalLight position={[4, 8, 5]} intensity={1.5} color="#ffffff" />
      <pointLight position={[-4, activeY + 2, 3]} intensity={14} color="#22d3ee" />

      {layers.map((layer, idx) => (
        <mesh key={idx} position={[layer.x, layer.y, layer.z]}>
          <boxGeometry args={[layer.w, 0.38, layer.d]} />
          <meshStandardMaterial color={layer.color} roughness={0.25} metalness={0.35} />
        </mesh>
      ))}

      {phase === 'playing' && (
        <MoverBox
          moverXRef={moverXRef}
          w={activeWidth}
          d={activeDepth}
          y={activeY}
          color={PALETTE[layers.length % PALETTE.length]}
        />
      )}
    </>
  );
}

function MoverBox({
  moverXRef,
  w,
  d,
  y,
  color,
}: {
  moverXRef: React.MutableRefObject<number>;
  w: number;
  d: number;
  y: number;
  color: string;
}) {
  const meshRef = useRef<import('three').Mesh>(null);
  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.position.x = moverXRef.current;
    }
  });
  return (
    <mesh ref={meshRef} position={[moverXRef.current, y, 0]}>
      <boxGeometry args={[w, 0.38, d]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} />
    </mesh>
  );
}

export default function BlockStack3D() {
  const soundEnabled = useStudyStore((s) => s.settings.soundEnabled);
  const [phase, setPhase] = useState<'start' | 'playing' | 'paused' | 'gameover'>('start');
  const [score, setScore] = useState(0);
  const [layers, setLayers] = useState<StackLayer[]>([
    { x: 0, z: 0, w: 2.2, d: 2.2, y: 0, color: PALETTE[0] },
  ]);
  const moverXRef = useRef(0);
  const webglOk = canUseWebGL();

  const resetGame = useCallback(() => {
    setLayers([{ x: 0, z: 0, w: 2.2, d: 2.2, y: 0, color: PALETTE[0] }]);
    moverXRef.current = -1.6;
    setScore(0);
    setPhase('playing');
  }, []);

  const dropBlock = useCallback(() => {
    if (phase !== 'playing') return;
    const prev = layers[layers.length - 1];
    const currentX = moverXRef.current;
    const deltaX = currentX - prev.x;
    const overlap = prev.w - Math.abs(deltaX);

    if (overlap <= 0.08) {
      setPhase('gameover');
      return;
    }

    const newW = overlap;
    const newX = prev.x + deltaX / 2;
    const nextLayer: StackLayer = {
      x: newX,
      z: 0,
      w: newW,
      d: prev.d,
      y: layers.length * 0.4,
      color: PALETTE[layers.length % PALETTE.length],
    };

    soundFx.gamePoint(soundEnabled);
    setLayers((l) => [...l, nextLayer]);
    setScore((s) => s + 15);
    moverXRef.current = layers.length % 2 === 0 ? -2.0 : 2.0;
  }, [phase, layers, soundEnabled]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (phase !== 'playing') return;
      if (e.key === ' ') {
        e.preventDefault();
        dropBlock();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, dropBlock]);

  const topLayer = layers[layers.length - 1];

  return (
    <GameShell
      gameId="block-stack"
      title="3D Block Stack"
      description="Drop sliding 3D slabs cleanly onto the tower."
      controls="Press Space or click/tap the 3D stage to drop the moving slab."
      score={score}
      phase={phase}
      onStart={resetGame}
      onPauseToggle={() => setPhase((p) => (p === 'playing' ? 'paused' : 'playing'))}
      onRestart={resetGame}
    >
      <div
        onClick={dropBlock}
        className="h-[340px] w-full cursor-pointer select-none"
        role="button"
        tabIndex={0}
        aria-label="Drop 3D block"
      >
        {webglOk ? (
          <WebGLErrorBoundary
            fallback={
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                WebGL unavailable in this environment.
              </div>
            }
          >
            <Canvas dpr={[1, 1.5]} camera={{ position: [4.2, 3.0, 4.2], fov: 44 }}>
              <MovingSlabScene
                layers={layers}
                activeWidth={topLayer.w}
                activeDepth={topLayer.d}
                activeY={layers.length * 0.4}
                phase={phase}
                moverXRef={moverXRef}
              />
            </Canvas>
          </WebGLErrorBoundary>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center">
            <p className="text-sm font-semibold text-cyan-300">Height: {layers.length - 1}</p>
            <p className="text-xs text-slate-400">Tap to stack (WebGL 2D fallback)</p>
          </div>
        )}
      </div>
    </GameShell>
  );
}
