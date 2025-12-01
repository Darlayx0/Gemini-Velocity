
import React, { useState, useEffect, useRef } from 'react';
import { GameState, LevelPreset, LEVELS, GameMode } from './types';
import GameScene from './components/GameScene';
import { audioManager } from './services/audioService';
import { Volume2, VolumeX, Play, Pause, RotateCcw, Home, Activity, ChevronLeft, ChevronRight, Zap, Target, Wind, Eye, Aperture, Skull, Shield, AlertTriangle, Terminal, XCircle } from 'lucide-react';

const STORAGE_PREFIX = 'GEMINI_RUNNER_HS_V1_';

const TechStat = ({ label, value, max, icon: Icon, color }: { label: string, value: number, max: number, icon: any, color: string }) => {
  let percentage = (value / max) * 100;
  percentage = Math.max(0, Math.min(100, percentage));

  return (
    <div className="flex flex-col gap-1 w-full group">
      <div className="flex items-center justify-between text-[10px] uppercase font-bold tracking-widest text-white/40 mb-0.5 group-hover:text-white/70 transition-colors font-rajdhani">
        <div className="flex items-center gap-1.5">
            <Icon className="w-3 h-3" />
            <span>{label}</span>
        </div>
        <span className="font-mono text-[var(--accent)]">{Math.round(percentage)}%</span>
      </div>
      <div className="h-1 w-full bg-white/10 rounded-sm overflow-hidden flex items-center">
        <div 
          className="h-full transition-all duration-700 ease-out relative" 
          style={{ width: `${percentage}%`, backgroundColor: color }}
        >
            <div className="absolute right-0 top-0 bottom-0 w-2 bg-white/50 blur-[2px]"></div>
        </div>
      </div>
    </div>
  );
};

const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    const ms = Math.floor((time * 100) % 100);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [currentLevelIndex, setCurrentLevelIndex] = useState(0);
  const [gameMode, setGameMode] = useState<GameMode>(GameMode.SUDDEN_DEATH);
  const [gameId, setGameId] = useState(0); 
  
  const scoreValueRef = useRef(0);
  const scoreDisplayRef = useRef<HTMLDivElement>(null);
  const speedRef = useRef(0); // Sync speed from game loop
  const speedDisplayRef = useRef<HTMLDivElement>(null);
  const damageOverlayRef = useRef<HTMLDivElement>(null);

  const [playerHealth, setPlayerHealth] = useState(100); 
  const [highScore, setHighScore] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  const currentLevel = LEVELS[currentLevelIndex];

  // Loop to update UI elements that change every frame (Speedometer)
  useEffect(() => {
    let animId: number;
    const updateUI = () => {
        if (gameState === GameState.PLAYING) {
            if (speedDisplayRef.current) {
                speedDisplayRef.current.innerText = Math.round(speedRef.current).toString();
            }
        }
        animId = requestAnimationFrame(updateUI);
    }
    animId = requestAnimationFrame(updateUI);
    return () => cancelAnimationFrame(animId);
  }, [gameState]);

  useEffect(() => {
    const modeSuffix = gameMode === GameMode.SUDDEN_DEATH ? 'SUDDEN' : 'ARMORED';
    const key = `${STORAGE_PREFIX}${modeSuffix}_${currentLevel.id}`;
    const stored = localStorage.getItem(key);
    const oldKey = `${STORAGE_PREFIX}${currentLevel.id}`;
    const oldStored = localStorage.getItem(oldKey);

    if (stored) {
        setHighScore(parseFloat(stored));
    } else if (gameMode === GameMode.SUDDEN_DEATH && oldStored) {
        localStorage.setItem(key, oldStored);
        setHighScore(parseFloat(oldStored));
    } else {
        setHighScore(0);
    }
  }, [currentLevelIndex, gameMode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState === GameState.MENU) {
        if (e.key === 'ArrowRight') nextLevel();
        if (e.key === 'ArrowLeft') prevLevel();
        if (e.key === 'Enter') handleStartGame();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, currentLevelIndex, gameMode]);

  const nextLevel = () => {
    audioManager.playUISelect();
    setCurrentLevelIndex((prev) => (prev + 1) % LEVELS.length);
  };

  const prevLevel = () => {
    audioManager.playUISelect();
    setCurrentLevelIndex((prev) => (prev - 1 + LEVELS.length) % LEVELS.length);
  };

  const jumpToLevel = (index: number) => {
    audioManager.playUISelect();
    setCurrentLevelIndex(index);
  }

  const handleStartGame = () => {
    audioManager.init();
    audioManager.resume();
    audioManager.playUISelect();
    audioManager.startAmbiance();
    
    scoreValueRef.current = 0;
    if (scoreDisplayRef.current) scoreDisplayRef.current.innerText = formatTime(0);
    setPlayerHealth(100);
    setGameId(prev => prev + 1);
    setGameState(GameState.PLAYING);
  };

  const handlePauseGame = () => {
    if (gameState === GameState.PLAYING) {
      setGameState(GameState.PAUSED);
      audioManager.playUISelect();
      audioManager.stopEngine();
    }
  };

  const handleResumeGame = () => {
    if (gameState === GameState.PAUSED) {
      setGameState(GameState.PLAYING);
      audioManager.playUISelect();
      audioManager.startEngine();
    }
  };

  const handleRestartGame = () => {
    scoreValueRef.current = 0;
    if (scoreDisplayRef.current) scoreDisplayRef.current.innerText = formatTime(0);
    setPlayerHealth(100);
    setGameId(prev => prev + 1);
    setGameState(GameState.PLAYING);
    audioManager.playUISelect();
  }

  const handleQuitGame = () => {
    setGameState(GameState.MENU);
    audioManager.playUISelect();
  }

  const handleToggleMute = () => {
    audioManager.init();
    const muted = audioManager.toggleMute();
    setIsMuted(muted);
  };

  const toggleGameMode = () => {
      audioManager.playUISelect();
      setGameMode(prev => prev === GameMode.SUDDEN_DEATH ? GameMode.ARMORED_CORE : GameMode.SUDDEN_DEATH);
  }

  const handleScoreUpdate = (newScore: number) => {
    scoreValueRef.current = newScore;
    if (scoreDisplayRef.current) {
        scoreDisplayRef.current.innerText = formatTime(newScore);
    }
  };
  
  const handleHealthUpdate = (hp: number) => {
     setPlayerHealth(hp); 
  };

  // Triggered by hook when collision happens
  const handleDamage = () => {
      if (damageOverlayRef.current) {
          damageOverlayRef.current.style.opacity = '0.8';
          setTimeout(() => {
              if (damageOverlayRef.current) damageOverlayRef.current.style.opacity = '0';
          }, 300);
      }
  }

  const handleGameOver = (finalScore: number) => {
    setGameState(GameState.GAME_OVER);
    scoreValueRef.current = finalScore;
    if (finalScore > highScore) {
      setHighScore(finalScore);
      const modeSuffix = gameMode === GameMode.SUDDEN_DEATH ? 'SUDDEN' : 'ARMORED';
      localStorage.setItem(`${STORAGE_PREFIX}${modeSuffix}_${currentLevel.id}`, finalScore.toString());
    }
  };

  const getHealthColor = (hp: number) => {
      if (hp > 50) return '#10b981'; // Green
      if (hp > 20) return '#facc15'; // Yellow
      return '#ef4444'; // Red
  };

  return (
    <div 
      className="relative w-full h-screen select-none touch-none overflow-hidden font-rajdhani text-white" 
      style={{ '--accent': currentLevel.theme.colors.accent } as React.CSSProperties}
    >
      {/* 3D Game Layer */}
      <div className="absolute inset-0 z-0 transition-colors duration-1000 bg-black">
        <GameScene 
          level={currentLevel} 
          gameState={gameState}
          gameMode={gameMode} 
          onGameOver={handleGameOver}
          onScoreUpdate={handleScoreUpdate}
          onHealthUpdate={handleHealthUpdate}
          onDamage={handleDamage}
          gameId={gameId}
          speedRef={speedRef}
        />
      </div>
      
      {/* DAMAGE FLASH OVERLAY */}
      <div 
        ref={damageOverlayRef}
        className="absolute inset-0 bg-red-600 pointer-events-none z-40 transition-opacity duration-100 opacity-0 mix-blend-overlay"
      ></div>

      {/* --- HUD OVERLAY --- */}
      <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-2 md:p-6 pb-4">
        
        {/* --- GAMEPLAY HUD --- */}
        {gameState === GameState.PLAYING && (
            <>
                {/* TOP BAR FLEX CONTAINER */}
                <div className="flex justify-between items-start w-full relative">
                    
                    {/* Top Left: Pause & Mission Details */}
                    <div className="flex items-start gap-3 md:gap-4 animate-in slide-in-from-left duration-500">
                        {/* PAUSE BUTTON */}
                        <div className="pointer-events-auto">
                            <button 
                                onClick={handlePauseGame}
                                className="w-10 h-10 md:w-12 md:h-12 bg-black/40 border border-white/20 hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-black rounded-tl-lg rounded-br-lg flex items-center justify-center transition-all group backdrop-blur-sm clip-path-slant shadow-lg"
                            >
                                <Pause className="w-4 h-4 md:w-5 md:h-5 text-white/70 group-hover:text-black fill-current" />
                            </button>
                        </div>

                        {/* Level Info - Fixed Layout */}
                        <div className="flex flex-col pt-1">
                             <div className="flex items-center gap-2 mb-0.5">
                                <div className="px-1.5 py-0.5 bg-[var(--accent)]/10 border border-[var(--accent)]/30 text-[var(--accent)] text-[9px] font-bold uppercase tracking-widest rounded-sm whitespace-nowrap">
                                    SECTOR {currentLevel.id.replace('lvl', '0')}
                                </div>
                                <div className="text-[9px] text-white/40 font-bold uppercase tracking-widest hidden sm:block">
                                    // {gameMode === GameMode.SUDDEN_DEATH ? 'SUDDEN DEATH' : 'ARMORED CORE'}
                                </div>
                             </div>
                             <h2 className="text-xl md:text-2xl font-black italic uppercase font-orbitron leading-none text-white/90 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                                 {currentLevel.theme.name}
                             </h2>
                        </div>
                    </div>

                    {/* Top Right: Timer & Stats - Fixed Widths to prevent jumping */}
                    <div className="flex flex-col items-end gap-1 md:gap-2 animate-in slide-in-from-right duration-500 delay-75">
                        
                        {/* High Score Label */}
                        <div className="text-[9px] font-bold uppercase tracking-widest text-white/50 flex items-center gap-2 bg-black/40 backdrop-blur px-2 py-0.5 rounded border border-white/5 shadow-sm">
                            <span>BEST RUN</span>
                            <span className="text-[var(--accent)] font-mono">{formatTime(highScore)}</span>
                        </div>

                        {/* Timer Container - REDESIGNED */}
                        <div className="flex flex-col items-end">
                            <div className="bg-black/60 backdrop-blur-md border border-white/10 rounded-bl-2xl p-2 pl-4 md:p-3 md:pl-5 clip-path-slant-left shadow-lg flex flex-col items-end min-w-[150px] md:min-w-[190px]">
                                
                                {/* Header Row inside Box */}
                                <div className="flex items-center justify-end gap-2 w-full mb-0.5 border-b border-white/5 pb-1">
                                    <div className="flex items-center gap-1.5">
                                        <div className="w-1.5 h-1.5 bg-[var(--accent)] rounded-full animate-pulse shadow-[0_0_8px_var(--accent)]"></div>
                                        <span className="text-[var(--accent)] text-[8px] font-bold font-orbitron tracking-widest">LIVE</span>
                                    </div>
                                    <span className="text-[7px] md:text-[8px] uppercase tracking-widest text-white/40 font-bold">SURVIVAL TIME</span>
                                </div>

                                {/* The Time Digits - Fixed Width Font */}
                                <div 
                                    ref={scoreDisplayRef}
                                    className="text-2xl md:text-4xl font-black font-mono tracking-tighter text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.3)] tabular-nums leading-none mt-1"
                                >
                                    00:00.00
                                </div>
                            </div>
                        </div>

                        {/* Speedometer */}
                        <div className="flex items-center gap-2 mt-1">
                             {/* Mobile Protocol Fallback */}
                            <div className="sm:hidden px-2 py-0.5 bg-white/5 border border-white/10 text-[8px] font-bold text-white/50 uppercase tracking-widest rounded">
                                {gameMode === GameMode.SUDDEN_DEATH ? 'SUDDEN' : 'ARMORED'}
                            </div>
                            
                            <div className="flex items-center gap-2 bg-black/40 backdrop-blur-sm px-2 py-1 md:px-3 md:py-1 rounded-bl-lg border border-white/5">
                                <span className="text-[7px] md:text-[9px] font-bold text-white/50 uppercase tracking-widest hidden sm:inline">VELOCITY</span>
                                <div className="flex items-baseline gap-1">
                                    <span ref={speedDisplayRef} className="text-lg md:text-xl font-bold font-orbitron text-[var(--accent)] tabular-nums">0</span>
                                    <span className="text-[7px] md:text-[9px] font-bold text-[var(--accent)]">KM/H</span>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>

                {/* Bottom Center: Health (Armored Core) */}
                {gameMode === GameMode.ARMORED_CORE && (
                    <div className="absolute bottom-6 md:bottom-8 left-1/2 -translate-x-1/2 w-[90%] max-w-lg px-2 md:px-4 animate-in slide-in-from-bottom duration-500">
                        <div className="flex flex-col gap-1 w-full bg-black/20 backdrop-blur-sm p-2 rounded-lg border border-white/5">
                            <div className="flex justify-between items-end px-1 mb-1">
                                <div className="flex items-center gap-2">
                                    <Shield className={`w-3 h-3 ${playerHealth < 30 ? 'text-red-500 animate-pulse' : 'text-[var(--accent)]'}`} />
                                    <span className={`text-[8px] md:text-[10px] font-black uppercase tracking-widest font-orbitron ${playerHealth < 30 ? 'text-red-500 animate-pulse' : 'text-[var(--accent)]'}`}>
                                        HULL INTEGRITY
                                    </span>
                                </div>
                                <span className="font-mono text-xs md:text-sm font-bold">{playerHealth}%</span>
                            </div>
                            {/* Segmented Bar */}
                            <div className="flex gap-0.5 md:gap-1 h-2 md:h-3 w-full">
                                {[...Array(20)].map((_, i) => {
                                    const threshold = (i + 1) * 5;
                                    const active = playerHealth >= threshold;
                                    const color = getHealthColor(playerHealth);
                                    return (
                                        <div 
                                            key={i} 
                                            className={`h-full flex-1 rounded-[1px] transform -skew-x-12 transition-all duration-300 ${active ? '' : 'opacity-20 bg-white'}`}
                                            style={{ backgroundColor: active ? color : undefined, boxShadow: active ? `0 0 5px ${color}` : 'none' }}
                                        />
                                    )
                                })}
                            </div>
                        </div>
                    </div>
                )}
            </>
        )}

        {/* --- MAIN MENU --- */}
        {gameState === GameState.MENU && (
          <div className="absolute inset-0 flex flex-col pointer-events-auto bg-black/40 backdrop-blur-sm z-50 overflow-hidden">
            
            {/* Background Texture */}
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none"></div>
            <div className="absolute inset-0 scanline opacity-10 pointer-events-none"></div>

            {/* Header / Nav Top */}
            <div className="w-full p-4 md:p-6 flex justify-between items-center z-10 bg-gradient-to-b from-black/80 to-transparent flex-shrink-0">
                 <div className="flex items-center gap-3">
                    <Activity className="w-5 h-5 text-[var(--accent)]" />
                    <div className="flex flex-col">
                        <span className="text-[9px] text-white/50 tracking-[0.3em] font-bold hidden md:block">SYSTEM READY</span>
                        <h2 className="text-lg md:text-xl font-black italic tracking-tighter text-white font-orbitron">GEMINI VELOCITY</h2>
                    </div>
                 </div>
                 <button 
                    onClick={handleToggleMute}
                    className="p-2 md:p-3 bg-white/5 hover:bg-white/10 rounded-full border border-white/10 transition group"
                 >
                    {isMuted ? <VolumeX className="w-4 h-4 md:w-5 md:h-5 text-red-400" /> : <Volume2 className="w-4 h-4 md:w-5 md:h-5 text-white group-hover:text-[var(--accent)]" />}
                 </button>
            </div>

            {/* Middle Area: Interactive Level Select - SPLIT VIEW */}
            <div className="flex-1 flex items-center justify-between px-2 md:px-12 relative min-h-0 w-full max-w-7xl mx-auto">
                
                {/* Left Navigation (Desktop) */}
                <button onClick={prevLevel} className="hidden md:flex p-4 rounded-full border border-white/10 bg-black/20 hover:bg-[var(--accent)] hover:text-black transition-all group z-20">
                    <ChevronLeft className="w-8 h-8 group-hover:-translate-x-1 transition-transform" />
                </button>

                {/* Main Content Split View */}
                <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-12 items-end md:items-center w-full h-full md:h-auto pb-4 md:pb-0">
                    
                    {/* LEFT COLUMN: VISUAL IDENTITY (Title/Desc) */}
                    <div className="md:col-span-7 flex flex-col justify-end md:justify-center items-center md:items-start text-center md:text-left space-y-2 md:space-y-4">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--accent)]/30 bg-[var(--accent)]/10 text-[var(--accent)] text-[10px] font-bold tracking-widest uppercase">
                             <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-pulse"></div>
                             SECTOR {currentLevel.id.replace('lvl', '0')} // {currentLevel.theme.shape}
                        </div>
                        
                        {/* Title with overflow protection */}
                        <div className="w-full relative overflow-visible">
                            <h1 className="text-5xl md:text-8xl lg:text-9xl font-black italic uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-white via-white to-white/50 drop-shadow-[0_0_30px_rgba(255,255,255,0.1)] leading-tight py-2 pb-4 pr-4 font-orbitron break-words">
                                {currentLevel.theme.name}
                            </h1>
                        </div>
                        
                        <p className="text-xs md:text-lg text-white/70 leading-snug md:leading-relaxed max-w-xl border-l-0 md:border-l-4 border-[var(--accent)] pl-0 md:pl-6 line-clamp-3 md:line-clamp-none font-rajdhani font-medium">
                            {currentLevel.theme.description}
                        </p>
                    </div>

                    {/* RIGHT COLUMN: CONTROL PANEL (Stats + Button) */}
                    <div className="md:col-span-5 w-full flex flex-col justify-end gap-3 md:gap-4">
                        
                        {/* MODE SELECTOR */}
                        <div className="bg-black/60 backdrop-blur-md border border-white/10 rounded-lg p-1 flex relative">
                            <button 
                                onClick={() => { if(gameMode !== GameMode.SUDDEN_DEATH) toggleGameMode(); }}
                                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded text-[10px] md:text-xs font-bold uppercase tracking-wider transition-all relative z-10 ${gameMode === GameMode.SUDDEN_DEATH ? 'text-black' : 'text-white/50 hover:text-white'}`}
                            >
                                <Skull className="w-3 h-3" /> <span className="hidden sm:inline">SUDDEN DEATH</span><span className="sm:hidden">SUDDEN</span>
                            </button>
                            <button 
                                onClick={() => { if(gameMode !== GameMode.ARMORED_CORE) toggleGameMode(); }}
                                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded text-[10px] md:text-xs font-bold uppercase tracking-wider transition-all relative z-10 ${gameMode === GameMode.ARMORED_CORE ? 'text-black' : 'text-white/50 hover:text-white'}`}
                            >
                                <Shield className="w-3 h-3" /> <span className="hidden sm:inline">ARMORED CORE</span><span className="sm:hidden">ARMORED</span>
                            </button>
                            {/* Sliding Background */}
                            <div className={`absolute top-1 bottom-1 w-[calc(50%-4px)] bg-[var(--accent)] rounded transition-all duration-300 ease-out ${gameMode === GameMode.SUDDEN_DEATH ? 'left-1' : 'left-[calc(50%+4px)]'}`}></div>
                        </div>

                        <div className="bg-black/60 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden shadow-2xl relative">
                             {/* Decorative Top Bar */}
                             <div className="h-1 w-full bg-white/10 flex">
                                <div className="h-full bg-[var(--accent)] w-1/3"></div>
                             </div>

                             <div className="p-4 md:p-6 space-y-4 md:space-y-6">
                                <div className="flex items-center justify-between border-b border-white/5 pb-2 md:pb-4">
                                    <h3 className="text-[10px] md:text-xs font-bold text-white/50 uppercase tracking-widest flex items-center gap-2">
                                        <Target className="w-3 h-3 text-[var(--accent)]" /> 
                                        Mission Analysis
                                    </h3>
                                    {highScore > 0 && (
                                        <span className="font-mono text-[10px] md:text-xs text-[var(--accent)] bg-[var(--accent)]/10 px-2 py-0.5 rounded">
                                            REC: {formatTime(highScore)}
                                        </span>
                                    )}
                                </div>
                                
                                <div className="grid grid-cols-2 gap-x-4 gap-y-3 md:gap-y-4">
                                    <TechStat label="Velocity" icon={Wind} value={currentLevel.mechanics.initialSpeed} max={110} color={currentLevel.theme.colors.accent} />
                                    <TechStat label="Density" icon={Zap} value={45 - currentLevel.mechanics.spawnInterval} max={30} color={currentLevel.theme.colors.accent} />
                                    <TechStat label="Visibility" icon={Eye} value={currentLevel.mechanics.fogDistance} max={200} color={currentLevel.theme.colors.accent} />
                                    <TechStat label="Dynamics" icon={Aperture} value={currentLevel.mechanics.cameraFov} max={90} color={currentLevel.theme.colors.accent} />
                                </div>

                                <button 
                                    onClick={handleStartGame}
                                    className="w-full relative overflow-hidden group px-6 py-3 md:py-4 bg-[var(--accent)] text-black font-black uppercase tracking-widest text-xs md:text-sm hover:brightness-110 transition-all clip-path-slant mt-2 font-orbitron"
                                >
                                    <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                                    <span className="relative flex items-center justify-center gap-2">
                                        INITIATE RUN <Play className="w-4 h-4 fill-black" />
                                    </span>
                                </button>
                             </div>
                        </div>
                    </div>

                </div>

                {/* Right Navigation (Desktop) */}
                <button onClick={nextLevel} className="hidden md:flex p-4 rounded-full border border-white/10 bg-black/20 hover:bg-[var(--accent)] hover:text-black transition-all group z-20">
                    <ChevronRight className="w-8 h-8 group-hover:translate-x-1 transition-transform" />
                </button>
            </div>

            {/* Bottom Nav / Carousel Dots */}
            <div className="w-full p-4 md:p-6 flex flex-col items-center gap-2 md:gap-4 bg-gradient-to-t from-black/90 to-transparent pb-6 md:pb-8 flex-shrink-0 z-20">
                 {/* Mobile Arrows */}
                 <div className="flex md:hidden w-full items-center justify-between px-2 gap-4">
                    <button onClick={prevLevel} className="p-2 bg-white/10 rounded-full active:bg-[var(--accent)] active:text-black"><ChevronLeft size={18}/></button>
                    
                    <div className="flex items-center gap-1 overflow-x-auto max-w-full no-scrollbar justify-center">
                        {LEVELS.map((lvl, idx) => (
                            <button 
                                key={lvl.id}
                                onClick={() => jumpToLevel(idx)}
                                className={`h-1.5 transition-all duration-300 rounded-full ${idx === currentLevelIndex ? 'w-6 bg-[var(--accent)] shadow-[0_0_10px_var(--accent)]' : 'w-2 bg-white/20'}`}
                            />
                        ))}
                    </div>

                    <button onClick={nextLevel} className="p-2 bg-white/10 rounded-full active:bg-[var(--accent)] active:text-black"><ChevronRight size={18}/></button>
                 </div>

                 {/* Desktop Dots */}
                 <div className="hidden md:flex items-center gap-1.5 overflow-x-auto max-w-full px-4 no-scrollbar">
                    {LEVELS.map((lvl, idx) => (
                        <button 
                            key={lvl.id}
                            onClick={() => jumpToLevel(idx)}
                            className={`h-1.5 transition-all duration-300 rounded-full ${idx === currentLevelIndex ? 'w-12 bg-[var(--accent)] shadow-[0_0_10px_var(--accent)]' : 'w-3 bg-white/20 hover:bg-white/40'}`}
                        />
                    ))}
                 </div>
            </div>

          </div>
        )}

        {/* --- PAUSE MENU (CLEAN & SYMMETRICAL) --- */}
        {gameState === GameState.PAUSED && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-auto z-50 animate-in fade-in duration-300">
                <div className="absolute inset-0 bg-black/80 backdrop-blur-md"></div>
                
                {/* Modal Container */}
                <div className="relative w-full max-w-md mx-4 bg-black/90 border border-[var(--accent)]/50 rounded-2xl p-1 shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden">
                    
                    {/* Glowing Border effect */}
                    <div className="absolute inset-0 bg-[var(--accent)]/10 pointer-events-none"></div>
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-[1px] bg-[var(--accent)] shadow-[0_0_15px_var(--accent)]"></div>
                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1/2 h-[1px] bg-[var(--accent)] shadow-[0_0_15px_var(--accent)]"></div>

                    <div className="bg-black/80 rounded-xl p-8 flex flex-col items-center gap-8 relative z-10">
                        
                        {/* Header */}
                        <div className="text-center">
                            <h2 className="text-3xl font-black text-white italic tracking-tighter font-orbitron drop-shadow-md">
                                SYSTEM PAUSED
                            </h2>
                            <div className="text-[10px] text-[var(--accent)] uppercase tracking-[0.4em] font-bold mt-2 flex items-center justify-center gap-2">
                                <span className="w-1 h-1 rounded-full bg-[var(--accent)]"></span>
                                AWAITING INPUT
                                <span className="w-1 h-1 rounded-full bg-[var(--accent)]"></span>
                            </div>
                        </div>
                        
                        {/* Button Stack */}
                        <div className="flex flex-col gap-3 w-full max-w-[280px]">
                            <button 
                                onClick={handleResumeGame}
                                className="w-full py-4 bg-[var(--accent)] hover:bg-white text-black font-black uppercase tracking-widest text-xs transition-all rounded clip-path-slant hover:scale-[1.02]"
                            >
                                <span className="flex items-center justify-center gap-2">
                                    <Play className="w-4 h-4 fill-current" /> Resume
                                </span>
                            </button>
                            
                            <button 
                                onClick={handleRestartGame}
                                className="w-full py-4 bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/30 text-white font-bold uppercase tracking-widest text-xs transition-all rounded clip-path-slant"
                            >
                                <span className="flex items-center justify-center gap-2">
                                    <RotateCcw className="w-4 h-4" /> Restart Sector
                                </span>
                            </button>

                            <button 
                                onClick={handleQuitGame}
                                className="w-full py-4 bg-transparent text-white/40 hover:text-red-400 font-bold uppercase tracking-widest text-[10px] transition-all flex items-center justify-center gap-2"
                            >
                                <XCircle className="w-3 h-3" /> Abort Mission
                            </button>
                        </div>

                        {/* Footer Info */}
                        <div className="text-[9px] text-white/20 font-mono tracking-wider mt-2">
                            SESSION ID: {gameId.toString().padStart(4, '0')}
                        </div>
                    </div>
                </div>
            </div>
        )}

        {/* --- GAME OVER (DIAGNOSTIC FAILURE) --- */}
        {gameState === GameState.GAME_OVER && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-auto z-50 animate-in zoom-in-95 duration-300">
            <div className="absolute inset-0 bg-red-950/80 backdrop-blur-md"></div>
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.8)_100%)]"></div>
            
            <div className="w-full max-w-2xl p-4 relative z-10">
                
                {/* Diagnostic Window */}
                <div className="bg-black/90 border border-red-500/30 shadow-[0_0_100px_rgba(220,38,38,0.2)] relative overflow-hidden flex flex-col md:flex-row">
                    
                    {/* Decorative Red Strip */}
                    <div className="absolute top-0 left-0 w-1 h-full bg-red-600 animate-pulse"></div>
                    <div className="absolute top-0 left-0 w-full h-1 bg-red-600 animate-pulse"></div>

                    {/* Left Column: Icon & Title */}
                    <div className="p-8 flex flex-col justify-center items-center md:items-start border-b md:border-b-0 md:border-r border-red-900/30 bg-red-950/20">
                         <div className="w-16 h-16 md:w-20 md:h-20 border-2 border-red-500 rounded-full flex items-center justify-center mb-4 relative">
                             <div className="absolute inset-0 border border-red-500/50 rounded-full animate-ping"></div>
                             <AlertTriangle className="w-8 h-8 md:w-10 md:h-10 text-red-500" />
                         </div>
                         <h2 className="text-4xl md:text-5xl font-black italic text-white font-orbitron tracking-tighter leading-none mb-1">
                             FATAL<br/><span className="text-red-500">ERROR</span>
                         </h2>
                         <div className="text-[10px] font-mono text-red-400 mt-2">
                             ERR_CODE: COLLISION_DETECTED
                         </div>
                    </div>

                    {/* Right Column: Stats Grid */}
                    <div className="flex-1 p-6 md:p-8 flex flex-col">
                        
                        <div className="grid grid-cols-2 gap-4 mb-8">
                            {/* Stat Box 1 */}
                            <div className="bg-red-900/10 border border-red-500/20 p-3 relative group hover:bg-red-900/20 transition-colors">
                                <div className="absolute top-0 right-0 p-1 opacity-50"><Terminal className="w-3 h-3 text-red-500"/></div>
                                <div className="text-[9px] uppercase tracking-widest text-red-400 font-bold mb-1">Elapsed Time</div>
                                <div className="text-xl md:text-2xl font-mono text-white font-orbitron tabular-nums">
                                    {formatTime(scoreValueRef.current)}
                                </div>
                            </div>

                            {/* Stat Box 2 */}
                            <div className="bg-[var(--accent)]/5 border border-[var(--accent)]/20 p-3 relative group hover:bg-[var(--accent)]/10 transition-colors">
                                <div className="absolute top-0 right-0 p-1 opacity-50"><Target className="w-3 h-3 text-[var(--accent)]"/></div>
                                <div className="text-[9px] uppercase tracking-widest text-[var(--accent)] font-bold mb-1">Sector Record</div>
                                <div className="text-xl md:text-2xl font-mono text-white font-orbitron tabular-nums">
                                    {formatTime(highScore)}
                                </div>
                            </div>
                        </div>

                        {/* Mode Info */}
                        <div className="mb-8 font-mono text-[10px] text-white/40 border-t border-b border-white/5 py-2 flex justify-between">
                            <span>MODE: {gameMode === GameMode.SUDDEN_DEATH ? 'SUDDEN DEATH' : 'ARMORED CORE'}</span>
                            <span>INTEGRITY: 0%</span>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-4 mt-auto">
                            <button 
                                onClick={() => {
                                    audioManager.playUISelect();
                                    setGameState(GameState.MENU);
                                }}
                                className="flex-1 py-3 border border-white/10 text-white/60 hover:text-white hover:bg-white/5 hover:border-white/30 text-[10px] font-bold uppercase tracking-widest transition-all"
                            >
                                <span className="flex items-center justify-center gap-2">
                                    <Home className="w-3 h-3" /> Eject
                                </span>
                            </button>
                            <button 
                                onClick={handleStartGame}
                                className="flex-[2] py-3 bg-red-600 hover:bg-red-500 text-black font-black uppercase tracking-widest text-xs transition-all clip-path-slant"
                            >
                                <span className="flex items-center justify-center gap-2">
                                    <RotateCcw className="w-3 h-3" /> Re-Initialize
                                </span>
                            </button>
                        </div>
                    </div>

                </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
