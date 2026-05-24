import { useStore } from '../stores/useStore';

export const UIOverlay = () => {
  const { handDetected, selectedPlanet, mode, leftHand, rightHand } = useStore();

  return (
    <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-8">
      {/* Top Bar */}
      <div className="flex justify-between items-start">
        <div className="font-mono">
          <h1 className="text-2xl font-bold tracking-widest text-white shadow-lg">SOLAR<span className="text-space-accent">SYSTEM</span></h1>
          <div className="text-xs text-gray-400 mt-1 uppercase tracking-widest flex items-center gap-2">
            Status: <span className={handDetected ? "text-green-400" : "text-yellow-400"}>{handDetected ? "ACTIVE" : "EXHIBITION"}</span>
            <div className={`w-2 h-2 rounded-full ${handDetected ? "bg-green-400" : "bg-yellow-400"} animate-pulse`} />
          </div>
        </div>

        <div className="text-right font-mono text-xs text-gray-500 uppercase tracking-widest bg-black/40 backdrop-blur-md p-3 rounded-lg border border-white/5">
          <div>MODE: <span className="text-space-accent font-bold">{mode}</span></div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="flex justify-between items-end">
        <div className="bg-black/40 backdrop-blur-md p-4 rounded-xl border border-white/10 font-mono text-sm max-w-sm">
          <div className="text-space-accent mb-2 uppercase tracking-wider font-bold">Interaction Guide</div>
          <div className="grid grid-cols-2 gap-2 text-xs text-gray-300">
            <div><span className="text-white">Open Palm</span><br/>Expand Field</div>
            <div><span className="text-white">Closed Fist</span><br/>Compress Field</div>
            <div><span className="text-white">Pinch</span><br/>Vortex Anomaly</div>
            <div><span className="text-white">Click Planet</span><br/>Data Uplink</div>
          </div>
        </div>

        {/* Hand Status Indicator */}
        <div className="flex gap-4">
          <HandIndicator hand={leftHand} label="LEFT" />
          <HandIndicator hand={rightHand} label="RIGHT" />
        </div>
      </div>

      {/* Back Button if planet selected */}
      {selectedPlanet && (
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 pointer-events-auto">
          <button
            onClick={() => useStore.getState().setSelectedPlanet(null)}
            className="px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/30 rounded-full text-white font-mono text-sm tracking-widest transition-all"
          >
            RETURN TO ORBIT
          </button>
        </div>
      )}
    </div>
  );
};

const HandIndicator = ({ hand, label }: { hand: any, label: string }) => {
  if (!hand) {
    return (
      <div className="w-24 h-24 rounded-full border border-gray-800 flex items-center justify-center text-xs text-gray-600 font-mono">
        NO {label}
      </div>
    );
  }

  const isFist = hand.gestureType === 'fist';
  const isOpen = hand.gestureType === 'open';
  const isPinch = hand.isPinching;

  return (
    <div className={`w-24 h-24 rounded-full border-2 flex items-center justify-center flex-col transition-colors ${isFist ? 'border-red-500 bg-red-500/10' : isOpen ? 'border-space-accent bg-space-accent/10' : isPinch ? 'border-purple-500 bg-purple-500/10' : 'border-white/30 bg-white/5'}`}>
      <div className="text-xs font-mono font-bold text-white mb-1">{label}</div>
      <div className="text-[10px] font-mono text-gray-400 uppercase">
        {isPinch ? 'VORTEX' : isFist ? 'COMPRESS' : isOpen ? 'EXPAND' : 'TRACKING'}
      </div>
    </div>
  );
};
