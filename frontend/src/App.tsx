import React from 'react';
import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { LoadingScreen } from './components/LoadingScreen';
import { SolarSystem } from './components/SolarSystem';
import { UIOverlay } from './components/UIOverlay';
import { WebSocketClient } from './components/WebSocketClient';
import { useStore } from './stores/useStore';
import { Stats } from '@react-three/drei';

function App() {
  const { isLoaded, updateHandState } = useStore();

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        updateHandState({ leftHand: { x: 0.5, y: 0.5, z: 0, openness: 0, fistStrength: 1, gestureType: 'fist', isPinching: false }, mode: 'interactive' });
      } else if (e.code === 'KeyE') {
        updateHandState({ leftHand: { x: 0.5, y: 0.5, z: 0, openness: 1, fistStrength: 0, gestureType: 'open', isPinching: false }, mode: 'interactive' });
      } else if (e.code === 'KeyP') {
        updateHandState({ leftHand: { x: 0.5, y: 0.5, z: 0, openness: 0, fistStrength: 0, gestureType: 'pinch', isPinching: true }, mode: 'interactive' });
      }
    };

    const handleKeyUp = () => {
      updateHandState({ leftHand: null });
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (useStore.getState().leftHand) {
        updateHandState({ leftHand: { ...useStore.getState().leftHand, x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight } });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [updateHandState]);

  return (
    <div className="w-screen h-screen bg-space-dark overflow-hidden relative">
      <WebSocketClient />
      <LoadingScreen />

      {isLoaded && (
        <>
          <UIOverlay />
          <Canvas camera={{ position: [0, 20, 60], fov: 45 }} gl={{ antialias: false, powerPreference: "high-performance" }}>
            <color attach="background" args={['#030508']} />
            <React.Suspense fallback={null}>
              <SolarSystem />
              <EffectComposer enableNormalPass={false}>
                <Bloom luminanceThreshold={0.2} mipmapBlur intensity={1.5} />
              </EffectComposer>
            </React.Suspense>
            <Stats className="absolute top-24 right-8 z-50" />
          </Canvas>
        </>
      )}
    </div>
  );
}

export default App;
