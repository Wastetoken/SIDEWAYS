
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { UIOverlay } from './components/UIOverlay';
import { MobileControls } from './components/MobileControls';
import { MapEditor } from './components/MapEditor';
import { GameParams, GameAssets, DEFAULT_PARAMS, PORTRAIT_PARAMS, InputState, MapData, GameState, LeaderboardEntry } from './types';
import { ASSETS } from './constants';
import { SoundEngine } from './utils/SoundEngine';

// Shared input state
const inputState: InputState = {
  up: false,
  down: false,
  left: false,
  right: false,
  brake: false,
  eBrake: false
};

const MAP_STORAGE_KEY = 'driftjs_custom_map';
const LEADERBOARD_KEY = 'driftjs_leaderboard';
const ROUND_TIME = 90; // 90 Seconds

const INTRO_ASSETS = {
  LOGO: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/Sideways.png',
  VIDEO: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/Intro-clip.mp4'
};

export default function App() {
  const [params, setParams] = useState<GameParams>(DEFAULT_PARAMS);
  const [assets, setAssets] = useState<GameAssets>({
    carUrl: ASSETS.CAR_IMAGE,
    trackUrl: ASSETS.TRACK_BG,
    engineAudioUrl: ASSETS.ENGINE_AUDIO,
    turboAudioUrl: ASSETS.TURBO_AUDIO
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);
  const [debugInfo, setDebugInfo] = useState<string>('');
  
  // Intro & Menu State
  const [introPhase, setIntroPhase] = useState<'logo' | 'video' | 'complete'>('logo');
  const [showMainMenu, setShowMainMenu] = useState(false);

  // Map Maker State
  const [isMapEditorOpen, setIsMapEditorOpen] = useState(false);
  const [customMapData, setCustomMapData] = useState<MapData | null>(null);

  // Scoring & Game Loop State
  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    combo: 1,
    buffer: 0,
    timeLeft: ROUND_TIME,
    isGameOver: false,
    isPlaying: false
  });
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  const soundEngineRef = useRef<SoundEngine>(new SoundEngine());
  const videoRef = useRef<HTMLVideoElement>(null);

  // Intro Sequence Logic
  useEffect(() => {
    // Phase 1: Logo
    if (introPhase === 'logo') {
      const timer = setTimeout(() => {
        setIntroPhase('video');
      }, 3500); // 3.5s Logo duration (Fade In/Out handled in CSS)
      return () => clearTimeout(timer);
    }
    
    // Phase 2: Video
    if (introPhase === 'video' && videoRef.current) {
        videoRef.current.play().catch(e => console.log("Auto-play blocked", e));
        
        // Failsafe timeout in case video event doesn't fire
        const timer = setTimeout(() => {
             setIntroPhase('complete');
             setShowMainMenu(true);
        }, 8000); 

        videoRef.current.onended = () => {
             setIntroPhase('complete');
             setShowMainMenu(true);
             clearTimeout(timer);
        };
    }
  }, [introPhase]);

  // Detect orientation and set ZOOM ONLY (Init)
  useEffect(() => {
    const handleOrientationCheck = () => {
      // We ONLY update zoom if we are in portrait, we do NOT touch physics parameters
      // This preserves user tuning.
      if (window.innerHeight > window.innerWidth) {
        setParams(prev => ({ ...prev, zoom: (PORTRAIT_PARAMS.zoom || 0.5) }));
      }
    };
    
    // Only run once on mount to set initial zoom if needed
    handleOrientationCheck();
  }, []);

  // Load Map & Leaderboard
  useEffect(() => {
      try {
          const savedMap = localStorage.getItem(MAP_STORAGE_KEY);
          if (savedMap) {
              const parsed = JSON.parse(savedMap);
              if (parsed && (parsed.objects || parsed.tiles)) {
                  setCustomMapData(parsed);
              }
          }
          
          const savedScores = localStorage.getItem(LEADERBOARD_KEY);
          if (savedScores) {
              setLeaderboard(JSON.parse(savedScores));
          }
      } catch (e) {
          console.warn("Failed to load storage", e);
      }
  }, []);

  // Timer Loop (ONLY for Arcade Mode)
  useEffect(() => {
    let interval: any;
    // Check Game Mode and Menu State
    if (!showMainMenu && params.gameMode === 'arcade' && gameState.isPlaying && !gameState.isGameOver && !isReplaying && !isSettingsOpen && !isMapEditorOpen) {
        interval = setInterval(() => {
            setGameState(prev => {
                if (prev.timeLeft <= 1) {
                    return { ...prev, timeLeft: 0, isGameOver: true, isPlaying: false };
                }
                return { ...prev, timeLeft: prev.timeLeft - 1 };
            });
        }, 1000);
    }
    return () => clearInterval(interval);
  }, [gameState.isPlaying, gameState.isGameOver, isReplaying, isSettingsOpen, isMapEditorOpen, params.gameMode, showMainMenu]);

  const handleModeSelect = (mode: 'arcade' | 'freeroam') => {
      setParams(prev => ({ ...prev, gameMode: mode }));
      setShowMainMenu(false);
      handleStartGame();
  };

  const handleStartGame = () => {
      setGameState({
          score: 0,
          combo: 1,
          buffer: 0,
          timeLeft: ROUND_TIME,
          isGameOver: false,
          isPlaying: true
      });
      window.dispatchEvent(new CustomEvent('game-start-round'));
  };

  const handleSaveScore = (name: string) => {
      const newEntry: LeaderboardEntry = { name, score: gameState.score, date: Date.now() };
      const newBoard = [...leaderboard, newEntry].sort((a, b) => b.score - a.score).slice(0, 10);
      setLeaderboard(newBoard);
      localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(newBoard));
      setGameState(prev => ({ ...prev, isGameOver: false, isPlaying: false, timeLeft: ROUND_TIME, score: 0 }));
      // Return to main menu after save
      setShowMainMenu(true);
  };

  const handleParamChange = useCallback((key: keyof GameParams, value: any) => {
    setParams(prev => ({ ...prev, [key]: value }));
  }, []);

  const handleAssetChange = useCallback((key: keyof GameAssets, value: File | string) => {
    soundEngineRef.current.init();

    let url: string;
    if (typeof value === 'string') {
        url = value;
    } else {
        url = URL.createObjectURL(value);
    }

    setAssets(prev => ({ ...prev, [key]: url }));
    if (key === 'engineAudioUrl') {
        setParams(prev => ({ ...prev, useCustomSynth: false }));
    }
  }, []);

  const handleInput = useCallback((key: keyof InputState, active: boolean) => {
    // Prevent interaction if in main menu or intro
    if (showMainMenu || introPhase !== 'complete') return;

    // Start game on first input if not playing
    if (!gameState.isPlaying && !gameState.isGameOver && !isMapEditorOpen && !isSettingsOpen) {
        handleStartGame();
    }

    if (key === 'up' && !active && inputState.up) {
       soundEngineRef.current.triggerTurbo(params);
    }

    inputState[key] = active;
    
    if (active) {
        soundEngineRef.current.init();
    }
  }, [params, gameState.isPlaying, gameState.isGameOver, isMapEditorOpen, isSettingsOpen, showMainMenu, introPhase]);

  const handleReset = useCallback(() => {
    window.dispatchEvent(new CustomEvent('game-reset-tracks'));
  }, []);

  const handleMapSave = (data: MapData) => {
      setCustomMapData(data);
      try {
          localStorage.setItem(MAP_STORAGE_KEY, JSON.stringify(data));
      } catch (e) {
          console.error("Failed to save map", e);
      }
      setIsMapEditorOpen(false);
      setIsSettingsOpen(false);
      setTimeout(() => window.dispatchEvent(new CustomEvent('game-reset-tracks')), 100);
      
      // Reset game when map changes
      setGameState(prev => ({...prev, isPlaying: false, score: 0, timeLeft: ROUND_TIME}));
  };

  // Skip Intro Handler (Tap 3 times or hidden button)
  const skipIntro = () => {
      if (introPhase !== 'complete') {
          setIntroPhase('complete');
          setShowMainMenu(true);
      }
  };

  return (
    <div className="relative w-full h-screen bg-neutral-900 overflow-hidden text-white">
      
      {/* INTRO LAYER */}
      {introPhase !== 'complete' && (
          <div className="absolute inset-0 z-[100] bg-black flex items-center justify-center">
              {/* Skip Hitbox */}
              <div onClick={skipIntro} className="absolute inset-0 z-[101]" />

              {introPhase === 'logo' && (
                  <div className="animate-in fade-in zoom-in duration-1000 slide-out-to-top fade-out duration-1000 delay-2000 fill-mode-forwards">
                       <img src={INTRO_ASSETS.LOGO} alt="Sideways" className="w-[60vmin] object-contain drop-shadow-2xl" />
                  </div>
              )}

              {introPhase === 'video' && (
                  <video 
                    ref={videoRef}
                    src={INTRO_ASSETS.VIDEO} 
                    className="w-full h-full object-cover animate-in fade-in duration-1000"
                    playsInline 
                    muted 
                  />
              )}
          </div>
      )}

      {/* Game Layer */}
      <GameCanvas 
        params={params} 
        assets={assets}
        inputState={inputState} 
        setDebugInfo={setDebugInfo}
        soundEngine={soundEngineRef.current}
        isReplaying={isReplaying}
        mapData={customMapData}
        gameState={gameState}
        setGameState={setGameState}
      />

      {/* UI Layer */}
      <UIOverlay 
        params={params}
        onParamChange={handleParamChange}
        onAssetChange={handleAssetChange}
        isOpen={isSettingsOpen}
        setIsOpen={setIsSettingsOpen}
        onClearTracks={handleReset}
        isReplaying={isReplaying}
        setIsReplaying={setIsReplaying}
        onOpenMapMaker={() => setIsMapEditorOpen(true)}
        gameState={gameState}
        leaderboard={leaderboard}
        onSaveScore={handleSaveScore}
        showMainMenu={showMainMenu}
        onSelectMode={handleModeSelect}
      />

      {/* Map Editor Layer */}
      {isMapEditorOpen && (
          <MapEditor 
              initialData={customMapData}
              onSave={handleMapSave}
              onClose={() => setIsMapEditorOpen(false)}
          />
      )}

      {/* Mobile Controls Layer */}
      {!showMainMenu && introPhase === 'complete' && !isReplaying && !isMapEditorOpen && !gameState.isGameOver && (
        <div className="absolute inset-0 z-20 pointer-events-none">
          <MobileControls onInput={handleInput} />
        </div>
      )}
    </div>
  );
}
