import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls } from "@react-three/drei";
import * as THREE from "three";

/* Follows the site's --fg colour, so the model flips with the dark/light theme. */
function useThemeColor() {
  const read = () => getComputedStyle(document.documentElement).getPropertyValue("--fg").trim() || "#f5f5f5";
  const [color, setColor] = useState(read);
  useEffect(() => {
    const mo = new MutationObserver(() => setColor(read()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  return color;
}

function Shell({ color }) {
  const points = useMemo(() => {
    const n = 420, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      // even spread over a sphere (golden spiral)
      const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996;
      const R = 2.15 + Math.random() * 0.12;
      arr.set([Math.cos(th) * r * R, y * R, Math.sin(th) * r * R], i * 3);
    }
    return arr;
  }, []);
  const ref = useRef();
  useFrame((_, dt) => { ref.current.rotation.y -= dt * 0.05; });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" array={points} count={points.length / 3} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color={color} size={0.022} sizeAttenuation transparent opacity={0.55} depthWrite={false} />
    </points>
  );
}

function Core({ color }) {
  const dark = new THREE.Color(color).getHSL({}).l > 0.5; // light --fg means dark theme
  const group = useRef(), knot = useRef(), cage = useRef();
  useFrame((state, dt) => {
    knot.current.rotation.x += dt * 0.35;
    knot.current.rotation.y += dt * 0.5;
    cage.current.rotation.y -= dt * 0.12;
    cage.current.rotation.z += dt * 0.06;
    // lean gently toward the mouse
    const { x, y } = state.pointer;
    group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, -y * 0.35, 0.05);
    group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, x * 0.5, 0.05);
  });
  return (
    <group ref={group}>
      <mesh ref={knot}>
        <torusKnotGeometry args={[0.72, 0.22, 220, 28]} />
        {/* a black metal reflects almost nothing, so the light theme gets a matte, slightly lifted grey */}
        {dark
          ? <meshStandardMaterial color={color} metalness={0.85} roughness={0.22} />
          : <meshStandardMaterial color="#2b2b2b" metalness={0.35} roughness={0.35} />}
      </mesh>
      <mesh ref={cage}>
        <icosahedronGeometry args={[1.55, 1]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.28} />
      </mesh>
    </group>
  );
}

export default function Model3D() {
  const color = useThemeColor();
  const wrap = useRef(null);
  const [visible, setVisible] = useState(true);
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // stop rendering while the hero is scrolled out of view
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(wrap.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className="model3d" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 5.1], fov: 42 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        frameloop={visible && !still ? "always" : "demand"}
      >
        <ambientLight intensity={0.35} />
        <directionalLight position={[4, 5, 3]} intensity={2.2} />
        <directionalLight position={[-5, -2, -3]} intensity={0.9} />
        <pointLight position={[0, 0, 3]} intensity={6} distance={8} />
        <Float speed={1.6} rotationIntensity={0.25} floatIntensity={0.6}>
          <Core color={color} />
        </Float>
        <Shell color={color} />
        <OrbitControls enableZoom={false} enablePan={false} autoRotate={!still} autoRotateSpeed={0.6} />
      </Canvas>
      <span className="model3d-hint mono">drag ↻</span>
    </div>
  );
}
