import React, { Component, ReactNode, Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Float, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

class SceneErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

/* Smooth camera movement + floating 3D Supermarket Basket Showcase */
const Supermarket3DShowcase: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        state.pointer.x * 0.35 + Math.sin(t * 0.45) * 0.12,
        0.05
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        -state.pointer.y * 0.14 + 0.08,
        0.05
      );
    }
    state.camera.position.x = THREE.MathUtils.lerp(
      state.camera.position.x,
      state.pointer.x * 0.4,
      0.04
    );
    state.camera.position.y = THREE.MathUtils.lerp(
      state.camera.position.y,
      1.35 + state.pointer.y * 0.25,
      0.04
    );
    state.camera.lookAt(0, 0.25, 0);
  });

  return (
    <>
      <ambientLight intensity={0.95} />
      <directionalLight
        position={[5, 8, 5]}
        intensity={1.55}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[-4, 3, 2]} intensity={0.9} color="#34d399" />
      <pointLight position={[4, -1, 3]} intensity={0.5} color="#fbbf24" />

      <group ref={groupRef} position={[0, 0.1, 0]}>
        {/* Main Emerald Supermarket Basket */}
        <group position={[0, -0.35, 0]}>
          {/* Basket Base */}
          <RoundedBox args={[2.35, 0.14, 1.55]} radius={0.06} position={[0, 0, 0]} castShadow>
            <meshStandardMaterial color="#059669" roughness={0.32} metalness={0.12} />
          </RoundedBox>
          {/* Basket Rim */}
          <RoundedBox args={[2.55, 0.14, 1.75]} radius={0.06} position={[0, 0.95, 0]} castShadow>
            <meshStandardMaterial color="#047857" roughness={0.28} metalness={0.18} />
          </RoundedBox>
          {/* Basket Translucent Sides */}
          <RoundedBox args={[2.3, 0.85, 1.5]} radius={0.05} position={[0, 0.48, 0]}>
            <meshStandardMaterial
              color="#10b981"
              transparent
              opacity={0.34}
              roughness={0.2}
              metalness={0.1}
            />
          </RoundedBox>
          {/* Basket Top Trim Bars */}
          {[-0.8, -0.4, 0, 0.4, 0.8].map((x) => (
            <mesh key={x} position={[x, 0.48, 0.76]} castShadow>
              <cylinderGeometry args={[0.035, 0.035, 0.88, 12]} />
              <meshStandardMaterial color="#065f46" roughness={0.35} />
            </mesh>
          ))}
          {/* Twin Basket Handles */}
          <mesh position={[-1.18, 1.15, 0]} rotation={[0, 0, 0.2]}>
            <torusGeometry args={[0.38, 0.045, 12, 24, Math.PI]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.2} />
          </mesh>
          <mesh position={[1.18, 1.15, 0]} rotation={[0, 0, -0.2]}>
            <torusGeometry args={[0.38, 0.045, 12, 24, Math.PI]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.2} />
          </mesh>
        </group>

        {/* Inside Basket Items: Dairy Milk Carton + Golden Atta Sack + Fresh Fruits */}
        <Float speed={1.8} rotationIntensity={0.15} floatIntensity={0.22}>
          {/* Blue-and-white Dairy Carton */}
          <group position={[-0.58, 0.65, 0.12]} rotation={[0.08, 0.3, -0.06]}>
            <RoundedBox args={[0.52, 1.02, 0.48]} radius={0.05} castShadow>
              <meshStandardMaterial color="#2563eb" roughness={0.35} />
            </RoundedBox>
            <RoundedBox args={[0.54, 0.36, 0.5]} radius={0.03} position={[0, 0.1, 0]}>
              <meshStandardMaterial color="#ffffff" roughness={0.25} />
            </RoundedBox>
            <mesh position={[0.1, 0.54, 0.1]} castShadow>
              <cylinderGeometry args={[0.08, 0.08, 0.08, 16]} />
              <meshStandardMaterial color="#f8fafc" />
            </mesh>
          </group>
        </Float>

        <Float speed={1.6} rotationIntensity={0.18} floatIntensity={0.2}>
          {/* Golden-Orange Biscuit / Snacks Box */}
          <group position={[0.15, 0.55, -0.18]} rotation={[-0.08, -0.25, 0.1]}>
            <RoundedBox args={[0.72, 0.88, 0.36]} radius={0.06} castShadow>
              <meshStandardMaterial color="#f59e0b" roughness={0.38} />
            </RoundedBox>
            <RoundedBox args={[0.6, 0.34, 0.38]} radius={0.03} position={[0, 0.08, 0]}>
              <meshStandardMaterial color="#fef3c7" roughness={0.3} />
            </RoundedBox>
          </group>
        </Float>

        <Float speed={2.2} rotationIntensity={0.25} floatIntensity={0.28}>
          {/* Fresh Red Apple */}
          <group position={[0.72, 0.5, 0.32]}>
            <mesh castShadow>
              <sphereGeometry args={[0.28, 24, 24]} />
              <meshStandardMaterial color="#dc2626" roughness={0.25} metalness={0.05} />
            </mesh>
            <mesh position={[0.05, 0.28, 0]} rotation={[0, 0, -0.4]}>
              <boxGeometry args={[0.16, 0.06, 0.08]} />
              <meshStandardMaterial color="#22c55e" roughness={0.4} />
            </mesh>
          </group>
        </Float>

        <Float speed={2.0} rotationIntensity={0.25} floatIntensity={0.24}>
          {/* Juicy Orange */}
          <mesh position={[-0.12, 0.42, 0.46]} castShadow>
            <sphereGeometry args={[0.25, 24, 24]} />
            <meshStandardMaterial color="#f97316" roughness={0.45} />
          </mesh>
        </Float>

        {/* Orbiting Ambient 3D Floating Produce & Grocery Cubes */}
        <Float speed={2.4} rotationIntensity={0.45} floatIntensity={0.55}>
          {/* Floating Green Apple top-left */}
          <mesh position={[-1.8, 1.3, -0.3]} castShadow>
            <sphereGeometry args={[0.24, 20, 20]} />
            <meshStandardMaterial color="#4ade80" roughness={0.28} />
          </mesh>
        </Float>

        <Float speed={1.9} rotationIntensity={0.5} floatIntensity={0.45}>
          {/* Floating Beverage Can top-right */}
          <group position={[1.85, 1.15, -0.15]} rotation={[0.2, 0.3, -0.25]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.22, 0.22, 0.62, 24]} />
              <meshStandardMaterial color="#ef4444" roughness={0.22} metalness={0.45} />
            </mesh>
            <mesh position={[0, 0.31, 0]}>
              <cylinderGeometry args={[0.21, 0.21, 0.03, 24]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
            </mesh>
          </group>
        </Float>

        <Float speed={2.1} rotationIntensity={0.35} floatIntensity={0.4}>
          {/* Floating Golden Mango/Produce bottom-right */}
          <mesh position={[1.55, -0.25, 0.7]} scale={[1, 1.25, 0.9]} castShadow>
            <sphereGeometry args={[0.2, 20, 20]} />
            <meshStandardMaterial color="#facc15" roughness={0.32} />
          </mesh>
        </Float>
      </group>

      <ContactShadows position={[0, -0.75, 0]} opacity={0.35} scale={8} blur={2.4} far={3} />
    </>
  );
};

export const Hero3DScene: React.FC<{ fallbackImageUrl?: string }> = ({
  fallbackImageUrl = '/uploads/hero-indian-supermarket.jpg'
}) => {
  const [canRender3D, setCanRender3D] = useState(false);

  useEffect(() => {
    setCanRender3D(isWebGLAvailable());
  }, []);

  const fallbackView = (
    <div className="relative w-full h-full min-h-[260px] rounded-2xl overflow-hidden shadow-xl border border-white/25 bg-emerald-950/30 backdrop-blur-sm">
      <img
        src={fallbackImageUrl}
        alt="Retailmedium Indian Supermarket Interior"
        className="w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/70 via-transparent to-transparent" />
      <div className="absolute bottom-3 left-3 right-3 text-white text-xs font-bold">
        18 Curated Indian Aisles · Live Storefront
      </div>
    </div>
  );

  if (!canRender3D) {
    return fallbackView;
  }

  return (
    <SceneErrorBoundary fallback={fallbackView}>
      <div className="relative w-full h-[270px] sm:h-[320px] lg:h-[360px] rounded-2xl overflow-hidden bg-gradient-to-br from-emerald-900/40 via-emerald-800/30 to-teal-900/40 border border-white/20 backdrop-blur-xs shadow-2xl">
        <Canvas
          shadows
          dpr={[1, 1.75]}
          camera={{ position: [0, 1.35, 5.2], fov: 42 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <Suspense fallback={null}>
            <Supermarket3DShowcase />
          </Suspense>
        </Canvas>
        <div className="pointer-events-none absolute bottom-2.5 right-3 px-2.5 py-1 rounded-full bg-slate-950/50 text-emerald-100 text-[10px] font-bold backdrop-blur-xs border border-white/10">
          Interactive 3D Storefront · Move cursor
        </div>
      </div>
    </SceneErrorBoundary>
  );
};
