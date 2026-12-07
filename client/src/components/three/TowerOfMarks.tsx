import { useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, OrbitControls, Text } from '@react-three/drei';
import { useNavigate } from 'react-router-dom';
import { useStudyStore } from '../../store/useStudyStore';
import type { QuestionSummary } from '../../types';
import { WebGLErrorBoundary, canUseWebGL } from '../common/WebGLErrorBoundary';

const SUBJECT_COLORS: Record<string, string> = {
  'Node.js + Express + MongoDB': '#a3e635',
  'Statistics & Data Analytics': '#22d3ee',
  'Generative AI in Finance': '#c084fc',
  'Data Structures & Algorithms (Coding)': '#7c5cff',
};

function BlockMesh({
  question,
  position,
  completed,
  hoveredId,
  onHover,
  onSelect,
}: {
  question: QuestionSummary;
  position: [number, number, number];
  completed: boolean;
  hoveredId: string | null;
  onHover: (q: QuestionSummary | null) => void;
  onSelect: (id: string) => void;
}) {
  const isHovered = hoveredId === question.id;
  const activeColor = SUBJECT_COLORS[question.subject] ?? '#22d3ee';

  return (
    <mesh
      position={position}
      scale={isHovered ? 1.12 : 1}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(question.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHover(question);
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
        onHover(null);
      }}
    >
      <boxGeometry args={[0.78, 0.34, 0.78]} />
      <meshStandardMaterial
        color={completed ? activeColor : isHovered ? '#38bdf8' : '#1e293b'}
        emissive={completed ? activeColor : isHovered ? '#22d3ee' : '#000000'}
        emissiveIntensity={completed ? 0.55 : isHovered ? 0.45 : 0}
        roughness={0.3}
        metalness={0.4}
        transparent={!completed && !isHovered}
        opacity={completed || isHovered ? 1 : 0.72}
      />
    </mesh>
  );
}

function TowerFallback2D({
  questions,
  completedSet,
  onSelect,
}: {
  questions: QuestionSummary[];
  completedSet: Set<string>;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="grid grid-cols-5 gap-1.5 p-3 sm:grid-cols-9">
      {questions.map((q) => {
        const done = completedSet.has(q.id);
        return (
          <button
            key={q.id}
            type="button"
            onClick={() => onSelect(q.id)}
            title={`${q.id}: ${q.title}`}
            className={`rounded-lg border px-2 py-2 font-mono text-[11px] font-semibold transition ${
              done
                ? 'border-lime-400/60 bg-lime-400/20 text-lime-300'
                : 'border-slate-700 bg-slate-900/60 text-slate-400 hover:border-cyan-400'
            }`}
          >
            {q.id}
          </button>
        );
      })}
    </div>
  );
}

export default function TowerOfMarks() {
  const questions = useStudyStore((s) => s.questions);
  const completedIds = useStudyStore((s) => s.progress.completedIds);
  const reduceMotion = useStudyStore((s) => s.settings.reduceMotion);
  const navigate = useNavigate();

  const [hovered, setHovered] = useState<QuestionSummary | null>(null);
  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);
  const show3d = !reduceMotion && canUseWebGL();

  // 5 levels × 9 blocks (3×3 grid per level) = 45 blocks
  const blockPositions = useMemo(() => {
    return questions.map((_, index) => {
      const layer = Math.floor(index / 9);
      const cell = index % 9;
      const col = (cell % 3) - 1;
      const row = Math.floor(cell / 3) - 1;
      return [col * 0.92, (layer - 2) * 0.48, row * 0.92] as [number, number, number];
    });
  }, [questions]);

  if (questions.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-xs text-slate-400">
        Loading 45-block Tower of Marks...
      </div>
    );
  }

  return (
    <div className="relative h-72 w-full overflow-hidden rounded-2xl border border-slate-500/20 bg-slate-950/65 sm:h-80">
      {/* HUD Overlay */}
      <div className="pointer-events-none absolute left-3 top-3 z-10 rounded-xl border border-slate-700/70 bg-slate-950/80 px-3 py-1.5 text-xs backdrop-blur">
        {hovered ? (
          <div>
            <span className="font-mono font-bold text-cyan-300">{hovered.id}</span>
            <span className="mx-1.5 text-slate-500">·</span>
            <span className="font-medium text-white">{hovered.title}</span>
          </div>
        ) : (
          <span className="text-slate-300">
            Tower of Marks ({completedIds.length}/45 lit) · Drag to orbit, click any block
          </span>
        )}
      </div>

      {show3d ? (
        <WebGLErrorBoundary
          fallback={
            <TowerFallback2D
              questions={questions}
              completedSet={completedSet}
              onSelect={(id) => navigate(`/q/${id}`)}
            />
          }
        >
          <Canvas dpr={[1, 1.5]} camera={{ position: [4.2, 2.8, 4.4], fov: 42 }}>
            <ambientLight intensity={0.5} />
            <pointLight position={[5, 6, 5]} intensity={20} color="#22d3ee" />
            <pointLight position={[-5, -2, -4]} intensity={14} color="#7c5cff" />
            <Environment preset="night" />
            <OrbitControls enablePan={false} minDistance={3.2} maxDistance={8.5} autoRotate={!hovered} autoRotateSpeed={0.8} />

            <group position={[0, -0.1, 0]}>
              {questions.map((q, idx) => (
                <BlockMesh
                  key={q.id}
                  question={q}
                  position={blockPositions[idx]}
                  completed={completedSet.has(q.id)}
                  hoveredId={hovered?.id ?? null}
                  onHover={setHovered}
                  onSelect={(id) => navigate(`/q/${id}`)}
                />
              ))}

              <Text
                position={[0, 1.7, 0]}
                fontSize={0.28}
                color="#a3e635"
                anchorX="center"
                anchorY="middle"
              >
                {`${completedIds.length * 15} / 675 MARKS`}
              </Text>
            </group>
          </Canvas>
        </WebGLErrorBoundary>
      ) : (
        <div className="h-full overflow-y-auto pt-10">
          <TowerFallback2D
            questions={questions}
            completedSet={completedSet}
            onSelect={(id) => navigate(`/q/${id}`)}
          />
        </div>
      )}
    </div>
  );
}
