import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../stores/useStore';
import { audio } from '../audio/AudioEngine';

const phrases = [
  "Initializing Space Observatory...",
  "Calibrating Orbital Mechanics...",
  "Connecting Deep Space Sensors...",
  "Loading Planetary Data..."
];

export const LoadingScreen = () => {
  const { loadingProgress, isLoaded, setLoaded, setLoadingProgress } = useStore();
  const [phraseIdx, setPhraseIdx] = useState(0);

  useEffect(() => {
    // Simulate loading progress
    let p = 0;
    const interval = setInterval(() => {
      p += Math.random() * 5;
      if (p >= 100) {
        p = 100;
        clearInterval(interval);
        setTimeout(() => {
          setLoaded(true);
        }, 500);
      }
      setLoadingProgress(Math.floor(p));
    }, 100);

    const phraseInterval = setInterval(() => {
      setPhraseIdx((prev) => (prev + 1) % phrases.length);
    }, 1500);

    return () => {
      clearInterval(interval);
      clearInterval(phraseInterval);
    };
  }, [setLoaded, setLoadingProgress]);

  const handleStart = () => {
    audio.init();
    audio.playUIClick();
  };

  return (
    <AnimatePresence>
      {!isLoaded && (
        <motion.div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black text-white font-mono"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 1.5, ease: "easeInOut" } }}
          onClick={handleStart}
        >
          <motion.div
            className="text-4xl mb-8 font-light tracking-widest text-space-accent"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            SYSTEM STARTUP
          </motion.div>

          <div className="w-64 h-1 bg-gray-800 rounded-full overflow-hidden mb-4">
            <motion.div
              className="h-full bg-space-accent"
              initial={{ width: 0 }}
              animate={{ width: `${loadingProgress}%` }}
              transition={{ ease: "linear" }}
            />
          </div>

          <div className="flex justify-between w-64 text-sm text-gray-400 mb-8">
            <AnimatePresence mode="wait">
              <motion.span
                key={phraseIdx}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
              >
                {phrases[phraseIdx]}
              </motion.span>
            </AnimatePresence>
            <span>{loadingProgress}%</span>
          </div>

          <div className="mt-12 text-xs text-gray-600">
            Click anywhere to enable audio and interact
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
