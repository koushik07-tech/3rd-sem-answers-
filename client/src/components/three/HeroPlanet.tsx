import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Float, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { useStudyStore } from '../../store/useStudyStore';
import { WebGLErrorBoundary, canUseWebGL } from '../common/WebGLErrorBoundary';

function KnowledgeCluster({ mouse }: { mouse: React.MutableRefObject<{ x: number; y: number }> }) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const knotRef = useRef<THREE.Mesh>(null);

  const particlePositions = useMemo(() => {
    const count = 140;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 2.4 + Math.random() * 1.4;
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      arr[i * 3 + 2] = r * Math.cos(phi);
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.25;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        mouse.current.y * 0.35,
        0.05,
      );
      groupRef.current.rotation.z = THREE.MathUtils.lerp(
        groupRef.current.rotation.z,
        -mouse.current.x * 0.25,
        0.05,
      );
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.45;
    }
    if (knotRef.current) {
      knotRef.current.rotation.x += delta * 0.35;
      knotRef.current.rotation.y -= delta * 0.2;
    }
    state.camera.position.x = THREE.MathUtils.lerp(
      state.camera.position.x,
      mouse.current.x * 0.85,
      0.04,
    );
    state.camera.position.y = THREE.MathUtils.lerp(
      state.camera.position.y,
      mouse.current.y * 0.55,
      0.04,
    );
    state.camera.lookAt(0, 0, 0);
  });

  return (
    <>
      <ambientLight intensity={0.45} />
      <pointLight position={[4, 4, 4]} intensity={22} color="#22d3ee" />
      <pointLight position={[-4, -3, 3]} intensity={18} color="#7c5cff" />
      <Stars radius={18} depth={20} count={450} factor={2.5} saturation={0.3} fade speed={0.8} />
      <Environment preset="night" />

      <Float speed={1.8} rotationIntensity={0.35} floatIntensity={0.7}>
        <group ref={groupRef}>
          {/* Core low-poly knowledge planet */}
          <mesh>
            <icosahedronGeometry args={[1.15, 1]} />
            <meshStandardMaterial
              color="#7c5cff"
              emissive="#4c1d95"
              emissiveIntensity={0.65}
              roughness={0.28}
              metalness={0.55}
              flatShading
            />
          </mesh>

          {/* Wireframe geodesic shell */}
          <mesh scale={1.24}>
            <icosahedronGeometry args={[1.15, 1]} />
            <meshBasicMaterial color="#22d3ee" wireframe transparent opacity={0.45} />
          </mesh>

          {/* Subtle bloom halo */}
          <mesh scale={1.48}>
            <sphereGeometry args={[1.1, 24, 24]} />
            <meshBasicMaterial
              color="#7c5cff"
              transparent
              opacity={0.09}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>

          {/* Orbiting torus knot */}
          <mesh ref={knotRef} position={[1.9, 0.45, 0]}>
            <torusKnotGeometry args={[0.26, 0.08, 48, 12]} />
            <meshStandardMaterial
              color="#a3e635"
              emissive="#65a30d"
              emissiveIntensity={0.45}
              metalness={0.6}
              roughness={0.25}
            />
          </mesh>

          {/* Orbital ring */}
          <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0.3, 0]}>
            <torusGeometry args={[1.85, 0.03, 12, 64]} />
            <meshStandardMaterial
              color="#22d3ee"
              emissive="#22d3ee"
              emissiveIntensity={0.7}
            />
          </mesh>

          {/* Particle cloud */}
          <points>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                count={particlePositions.length / 3}
                array={particlePositions}
                itemSize={3}
              />
            </bufferGeometry>
            <pointsMaterial
              size={0.05}
              color="#a3e635"
              transparent
              opacity={0.85}
              sizeAttenuation
            />
          </points>
        </group>
      </Float>
    </>
  );
}

function HeroFallback2D() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-violet-950/90 via-[#0b1020] to-cyan-950/80">
      <div className="h-36 w-36 rounded-full bg-gradient-to-tr from-violet-600 via-cyan-400 to-lime-300 opacity-85 blur-[1px] shadow-glow" />
      <div className="absolute h-52 w-52 rounded-full border border-cyan-400/30" />
      <div className="absolute h-64 w-64 rounded-full border border-violet-500/20" />
    </div>
  );
}

export default function HeroPlanet() {
  const reduceMotion = useStudyStore((s) => s.settings.reduceMotion);
  const [isMobile, setIsMobile] = useState(false);
  const [webglOk, setWebglOk] = useState(true);
  const mouse = useRef({ x: 0, y: 0 });

  useEffect(() => {
    setWebglOk(canUseWebGL());
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  if (reduceMotion || isMobile || !webglOk) {
    return <HeroFallback2D />;
  }

  return (
    <WebGLErrorBoundary fallback={<HeroFallback2D />}>
      <div
        className="h-full w-full"
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          mouse.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          mouse.current.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
        }}
      >
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 5.2], fov: 44 }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <KnowledgeCluster mouse={mouse} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
