import { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import { BarChart3, Cpu, Database, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import type * as THREE from 'three';
import { useStudyStore } from '../../store/useStudyStore';
import { ProgressRing } from '../common/ProgressRing';
import { WebGLErrorBoundary, canUseWebGL } from '../common/WebGLErrorBoundary';

type SubjectKind = 'node' | 'stats' | 'genai' | 'dsa';

function detectKind(name: string): SubjectKind {
  const lower = name.toLowerCase();
  if (lower.includes('node') || lower.includes('mongo')) return 'node';
  if (lower.includes('stat')) return 'stats';
  if (lower.includes('gen') || lower.includes('finance')) return 'genai';
  return 'dsa';
}

function MiniSubjectMesh({ kind }: { kind: SubjectKind }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_s, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.9;
    }
  });

  return (
    <Float speed={2} floatIntensity={0.4} rotationIntensity={0.2}>
      <group ref={ref}>
        {kind === 'dsa' && (
          <>
            <mesh rotation={[0.4, 0.5, 0]}>
              <boxGeometry args={[1.15, 1.15, 1.15]} />
              <meshStandardMaterial color="#7c5cff" metalness={0.5} roughness={0.25} />
            </mesh>
            <mesh rotation={[0.4, 0.5, 0]} scale={1.15}>
              <boxGeometry args={[1.15, 1.15, 1.15]} />
              <meshBasicMaterial color="#22d3ee" wireframe />
            </mesh>
          </>
        )}

        {kind === 'node' && (
          <group>
            {[-0.45, 0, 0.45].map((y, idx) => (
              <mesh key={idx} position={[0, y, 0]}>
                <cylinderGeometry args={[0.72, 0.72, 0.28, 24]} />
                <meshStandardMaterial
                  color={idx === 1 ? '#a3e635' : '#22d3ee'}
                  metalness={0.45}
                  roughness={0.3}
                />
              </mesh>
            ))}
          </group>
        )}

        {kind === 'stats' && (
          <group position={[0, -0.35, 0]}>
            {[
              [-0.65, 0.35],
              [-0.32, 0.75],
              [0, 1.2],
              [0.32, 0.75],
              [0.65, 0.35],
            ].map(([x, h], idx) => (
              <mesh key={idx} position={[x, h / 2, 0]}>
                <boxGeometry args={[0.24, h, 0.35]} />
                <meshStandardMaterial color={idx === 2 ? '#a3e635' : '#22d3ee'} roughness={0.3} />
              </mesh>
            ))}
          </group>
        )}

        {kind === 'genai' && (
          <group>
            <mesh>
              <sphereGeometry args={[0.62, 16, 16]} />
              <meshStandardMaterial
                color="#7c5cff"
                emissive="#4c1d95"
                emissiveIntensity={0.6}
                wireframe
              />
            </mesh>
            <mesh rotation={[0.8, 0.2, 0]}>
              <torusGeometry args={[0.92, 0.05, 10, 40]} />
              <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.5} />
            </mesh>
            <mesh rotation={[-0.7, 0.5, 0.3]}>
              <torusGeometry args={[0.92, 0.04, 10, 40]} />
              <meshStandardMaterial color="#a3e635" />
            </mesh>
          </group>
        )}
      </group>
    </Float>
  );
}

function IconFallback({ kind }: { kind: SubjectKind }) {
  const Icon =
    kind === 'node'
      ? Database
      : kind === 'stats'
        ? BarChart3
        : kind === 'genai'
          ? Sparkles
          : Cpu;
  return (
    <div className="flex h-full w-full items-center justify-center rounded-xl bg-violet-500/15 text-cyan-400">
      <Icon className="h-7 w-7" />
    </div>
  );
}

interface SubjectCard3DProps {
  name: string;
  count: number;
  completedCount: number;
}

export function SubjectCard3D({ name, count, completedCount }: SubjectCard3DProps) {
  const reduceMotion = useStudyStore((s) => s.settings.reduceMotion);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const kind = detectKind(name);
  const show3d = !reduceMotion && canUseWebGL();

  const accent =
    kind === 'node'
      ? '#a3e635'
      : kind === 'stats'
        ? '#22d3ee'
        : kind === 'genai'
          ? '#c084fc'
          : '#7c5cff';

  return (
    <Link
      to={`/library?subject=${encodeURIComponent(name)}`}
      onMouseMove={(e) => {
        if (reduceMotion) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        setTilt({ rx: -py * 10, ry: px * 12 });
      }}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: 'transform 160ms ease-out',
      }}
      className="sq-panel sq-focus-ring group flex flex-col justify-between gap-4 p-4 hover:border-cyan-400/50 hover:shadow-glow-cyan"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-500/20 bg-slate-950/60">
          {show3d ? (
            <WebGLErrorBoundary fallback={<IconFallback kind={kind} />}>
              <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 3.1], fov: 42 }}>
                <ambientLight intensity={0.7} />
                <pointLight position={[3, 3, 3]} intensity={12} color="#ffffff" />
                <MiniSubjectMesh kind={kind} />
              </Canvas>
            </WebGLErrorBoundary>
          ) : (
            <IconFallback kind={kind} />
          )}
        </div>

        <ProgressRing
          value={completedCount}
          max={count}
          size={54}
          strokeWidth={5}
          color={accent}
          label={`${name} completion`}
        />
      </div>

      <div>
        <h3 className="font-display text-sm font-bold leading-snug group-hover:text-cyan-400">
          {name}
        </h3>
        <p className="mt-1 font-mono text-xs text-slate-400">
          {completedCount} / {count} done · {count * 15} marks
        </p>
      </div>
    </Link>
  );
}
