import React from 'react';

interface SplashScreenProps {
  onStart: () => void;
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onStart }) => {
  return (
    <div 
      onClick={onStart}
      className="fixed inset-0 bg-[#1a1c18] flex flex-col items-center justify-center cursor-pointer overflow-hidden"
    >
      {/* Texture Background Overlay */}
      <div className="absolute inset-0 opacity-10 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"></div>
      
      <div className="relative z-10 flex flex-col items-center animate-fade-in">
        {/* Logo Container with Glow */}
        <div className="relative w-64 h-64 md:w-80 md:h-80 mb-8 transition-transform active:scale-95 duration-300">
          <div className="absolute inset-0 bg-hunter-accent/20 rounded-full blur-3xl animate-pulse"></div>
          <img 
            src="https://r.jina.ai/i/05e254f195d54020b72be4822004443f" 
            alt="Hunt Connect Logo" 
            className="w-full h-full object-contain relative z-10 drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
          />
        </div>
        
        {/* Text & Guidance */}
        <div className="text-center space-y-4">
          <h1 className="text-white text-3xl font-bold tracking-[0.2em] opacity-90">HUNTER CONNECT</h1>
          <div className="flex items-center justify-center gap-2">
            <div className="h-px w-8 bg-hunter-accent/50"></div>
            <p className="text-hunter-accent text-sm font-medium tracking-widest uppercase">Smart Hunting System</p>
            <div className="h-px w-8 bg-hunter-accent/50"></div>
          </div>
        </div>

        <div className="mt-20 animate-pulse text-white/40 text-xs font-bold tracking-[0.3em] uppercase">
          Tap to Start
        </div>
      </div>

      {/* Subtle bottom detail */}
      <div className="absolute bottom-10 text-white/20 text-[10px] tracking-widest uppercase font-medium">
        Authenticated Professional Access Only
      </div>
    </div>
  );
};

export default SplashScreen;