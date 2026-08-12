import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, TorusKnot, MeshTransmissionMaterial } from '@react-three/drei';

function CyberTorus() {
  const meshRef = useRef();

  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.x += delta * 0.1;
      meshRef.current.rotation.y += delta * 0.15;
    }
  });

  return (
    <Float speed={1.5} rotationIntensity={0.5} floatIntensity={1}>
      <TorusKnot ref={meshRef} args={[3, 0.8, 256, 32]} position={[0, 0, -2]}>
        <MeshTransmissionMaterial 
          backside
          backsideThickness={1}
          thickness={0.5}
          chromaticAberration={0.8}
          anisotropicBlur={0.2}
          clearcoat={1}
          clearcoatRoughness={0.1}
          envMapIntensity={2}
          color="#ec4899" // Hot Pink
        />
      </TorusKnot>
    </Float>
  );
}

export default function Auth3DBackground() {
  return (
    <div className="absolute inset-0 z-0 opacity-60 pointer-events-none">
      <Canvas camera={{ position: [0, 0, 8], fov: 45 }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 10, 5]} intensity={2} color="#22d3ee" /> {/* Cyan */}
        <directionalLight position={[-5, -10, -5]} intensity={3} color="#db2777" /> {/* Deep Pink */}
        <pointLight position={[0, 0, 0]} intensity={2} color="#ffffff" distance={10} />
        
        <CyberTorus />
      </Canvas>
    </div>
  );
}
