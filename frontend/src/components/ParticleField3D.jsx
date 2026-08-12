import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';

function MovingStars() {
  const starsRef = useRef();
  
  useFrame((state, delta) => {
    if (starsRef.current) {
      starsRef.current.rotation.x -= delta / 15;
      starsRef.current.rotation.y -= delta / 20;
    }
  });

  return (
    <Stars 
      ref={starsRef} 
      radius={50} 
      depth={50} 
      count={3000} 
      factor={6} 
      saturation={1} 
      fade 
      speed={2} 
    />
  );
}

export default function ParticleField3D() {
  return (
    <div className="absolute inset-0 z-0 pointer-events-none opacity-40">
      <Canvas camera={{ position: [0, 0, 1] }}>
        <color attach="background" args={['#000000']} />
        
        {/* Adds a slight gradient overlay to the particles using a huge plane or lighting */}
        <ambientLight intensity={1} />
        <directionalLight position={[0, 0, 5]} color="#ec4899" intensity={2} />
        
        <MovingStars />
      </Canvas>
    </div>
  );
}
