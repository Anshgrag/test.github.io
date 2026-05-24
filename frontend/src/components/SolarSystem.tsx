import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture, Html, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../stores/useStore';
import { ParticleSystem } from './ParticleSystem';
import { audio } from '../audio/AudioEngine';

const planetsData = [
  { name: 'Sun', radius: 4, distance: 0, speed: 0.002, map: 'sun.jpg', info: 'Center of the solar system.' },
  { name: 'Mercury', radius: 0.4, distance: 7, speed: 0.04, map: 'mercury.jpg', info: 'Smallest planet.' },
  { name: 'Venus', radius: 0.9, distance: 10, speed: 0.015, map: 'venus.jpg', info: 'Hottest planet.' },
  { name: 'Earth', radius: 1, distance: 14, speed: 0.01, map: 'earth.jpg', info: 'Our home.' },
  { name: 'Mars', radius: 0.5, distance: 18, speed: 0.008, map: 'mars.jpg', info: 'The red planet.' },
  { name: 'Jupiter', radius: 2.2, distance: 26, speed: 0.002, map: 'jupiter.jpg', info: 'Gas giant.' },
  { name: 'Saturn', radius: 1.8, distance: 34, speed: 0.0009, map: 'saturn.jpg', info: 'Has a prominent ring system.', hasRings: true },
  { name: 'Uranus', radius: 1.2, distance: 42, speed: 0.0004, map: 'uranus.jpg', info: 'Ice giant.' },
  { name: 'Neptune', radius: 1.1, distance: 48, speed: 0.0001, map: 'neptune.jpg', info: 'Farthest planet.' }
];

const Planet = ({ data }: { data: typeof planetsData[0] }) => {
  const ref = useRef<THREE.Group>(null);
  const planetRef = useRef<THREE.Mesh>(null);

  const texture = useTexture(`/assets/textures/2k/${data.map}`);
  const { selectedPlanet, setSelectedPlanet } = useStore();
  const { camera } = useThree();

  const isSelected = selectedPlanet === data.name;

  useFrame((_state, delta) => {
    if (ref.current && !isSelected) {
      ref.current.rotation.y += data.speed * 10 * delta;
    }
    if (planetRef.current) {
      planetRef.current.rotation.y += 0.01;
    }

    if (isSelected && planetRef.current) {
      // Smoothly move camera towards planet
      const worldPos = new THREE.Vector3();
      planetRef.current.getWorldPosition(worldPos);

      const targetPos = worldPos.clone().add(new THREE.Vector3(0, 0, data.radius * 4));
      camera.position.lerp(targetPos, 0.05);
      camera.lookAt(worldPos);
    }
  });

  const handleClick = (e: any) => {
    e.stopPropagation();
    if (selectedPlanet === data.name) {
      setSelectedPlanet(null);
      audio.playUIClick();
    } else {
      setSelectedPlanet(data.name);
      audio.playUIClick();
    }
  };

  return (
    <group ref={ref}>
      <mesh
        ref={planetRef}
        position={[data.distance, 0, 0]}
        onClick={handleClick}
        onPointerOver={() => { document.body.style.cursor = 'pointer'; audio.playUIHover(); }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
        <sphereGeometry args={[data.radius, 64, 64]} />
        {data.name === 'Sun' ? (
          <meshBasicMaterial map={texture} />
        ) : (
          <meshStandardMaterial map={texture} roughness={0.7} metalness={0.1} />
        )}

        {data.hasRings && (
          <mesh rotation={[Math.PI / 2 + 0.3, 0, 0]}>
            <ringGeometry args={[data.radius * 1.4, data.radius * 2.2, 64]} />
            <meshStandardMaterial map={texture} side={THREE.DoubleSide} transparent opacity={0.8} />
          </mesh>
        )}

        {isSelected && (
          <Html center distanceFactor={15} zIndexRange={[100, 0]}>
            <div className="bg-space-dark/80 backdrop-blur-md border border-space-accent/30 p-6 rounded-xl text-white w-64 pointer-events-none transform translate-x-20">
              <h2 className="text-2xl font-bold text-space-accent mb-2">{data.name}</h2>
              <p className="text-sm text-gray-300">{data.info}</p>
              <div className="mt-4 flex gap-2">
                <div className="text-xs text-gray-500">Radius</div>
                <div className="text-xs text-gray-300">{data.radius}x Earth</div>
              </div>
            </div>
          </Html>
        )}
      </mesh>
    </group>
  );
};

export const SolarSystem = () => {
  const { selectedPlanet } = useStore();
  const { camera } = useThree();

  useFrame((state) => {
    if (!selectedPlanet) {
      // Idle exhibition camera movement
      const time = state.clock.getElapsedTime();
      const radius = 60;
      const targetPos = new THREE.Vector3(
        Math.cos(time * 0.05) * radius,
        15 + Math.sin(time * 0.1) * 10,
        Math.sin(time * 0.05) * radius
      );
      camera.position.lerp(targetPos, 0.02);
      camera.lookAt(0, 0, 0);
    }
  });

  return (
    <>
      <ambientLight intensity={0.1} />
      <pointLight position={[0, 0, 0]} intensity={100} distance={200} decay={2} />

      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />

      <ParticleSystem />

      {planetsData.map((data) => (
        <React.Suspense fallback={null} key={data.name}>
          <Planet data={data} />
        </React.Suspense>
      ))}
    </>
  );
};
