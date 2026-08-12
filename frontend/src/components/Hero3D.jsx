import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Icosahedron, MeshDistortMaterial, OrbitControls } from '@react-three/drei';

function AnimatedShape() {
  const meshRef = useRef();

  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.x += delta * 0.2;
      meshRef.current.rotation.y += delta * 0.3;
    }
  });

  return (
    <Float
      speed={2} 
      rotationIntensity={1} 
      floatIntensity={2}
    >
      {/* Outer wireframe shape */}
      <Icosahedron ref={meshRef} args={[2.5, 0]} position={[0, 0, 0]}>
        <meshStandardMaterial 
          color="#6366f1" 
          wireframe={true} 
          transparent={true}
          opacity={0.3}
        />
      </Icosahedron>
      
      {/* Inner distorting blob */}
      <Icosahedron args={[1.5, 12]} position={[0, 0, 0]}>
        <MeshDistortMaterial 
          color="#4338ca"
          attach="material"
          distort={0.4}
          speed={2}
          roughness={0.2}
          metalness={0.8}
        />
      </Icosahedron>
    </Float>
  );
}

export default function Hero3D() {
  return (
    <div className="absolute inset-0 z-0 opacity-40 pointer-events-none">
      <Canvas camera={{ position: [0, 0, 8], fov: 45 }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={2} color="#818cf8" />
        <directionalLight position={[-10, -10, -5]} intensity={1} color="#c084fc" />
        
        <AnimatedShape />
        
        <OrbitControls 
          enableZoom={false} 
          enablePan={false}
          autoRotate={true}
          autoRotateSpeed={0.5}
        />
      </Canvas>
    </div>
  );
}
