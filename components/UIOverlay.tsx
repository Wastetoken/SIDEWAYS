
import React, { useState, useEffect } from 'react';
import { Settings, X, RotateCcw, Car, Map, Upload, Volume2, VolumeX, Music, Zap, Activity, Sliders, Wind, Rewind, Play, Pause, ChevronRight, FastForward, LayoutGrid, Camera, Move3d, Trophy, Infinity as InfinityIcon, Clock, Gamepad2 } from 'lucide-react';
import { GameParams, GameAssets, SynthConfig, GameState, LeaderboardEntry } from '../types';
import { ENGINES, CAR_PRESETS } from '../constants';

interface UIOverlayProps {
    params: GameParams;
    onParamChange: (key: keyof GameParams, value: any) => void;
    onAssetChange: (key: keyof GameAssets, file: File | string) => void;
    isOpen: boolean;
    setIsOpen: (v: boolean) => void;
    onClearTracks: () => void;
    isReplaying: boolean;
    setIsReplaying: (v: boolean) => void;
    onOpenMapMaker: () => void;
    gameState: GameState;
    leaderboard: LeaderboardEntry[];
    onSaveScore: (name: string) => void;
    showMainMenu: boolean;
    onSelectMode: (mode: 'arcade' | 'freeroam') => void;
}

const NoteButton: React.FC<{ freq: number, label: string, isActive: boolean, onClick: (f: number) => void }> = ({ freq, label, isActive, onClick }) => (
    <button
        onClick={() => onClick(freq)}
        className={`
            flex-1 h-12 rounded-sm border-b-4 text-[10px] font-bold flex items-end justify-center pb-1
            transition-all active:scale-95
            ${isActive 
                ? 'bg-indigo-500 border-indigo-700 text-white shadow-[0_0_10px_rgba(99,102,241,0.5)]' 
                : 'bg-neutral-800 border-neutral-950 text-neutral-500 hover:bg-neutral-700'
            }
        `}
    >
        {label}
    </button>
);

const SynthSlider: React.FC<{ label: string, value: number, min: number, max: number, step: number, onChange: (v: number) => void }> = ({ label, value, min, max, step, onChange }) => (
    <div className="space-y-1">
        <div className="flex justify-between items-end">
            <label className="text-[10px] uppercase font-bold text-gray-500">{label}</label>
            <span className="text-xs font-mono text-indigo-400">{value.toFixed(step < 1 ? 2 : 0)}</span>
        </div>
        <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} className="w-full" />
    </div>
);

const ControlGroup: React.FC<{ 
    label: string; 
    value: number; 
    min: number; 
    max: number; 
    step: number; 
    onChange: (val: number) => void;
}> = ({ label, value, min, max, step, onChange }) => (
    <div className="space-y-1 bg-[#222] p-3 rounded-xl border border-white/5 shadow-sm">
        <div className="flex justify-between text-sm mb-2">
            <label className="text-gray-300 font-medium">{label}</label>
            <span className="text-indigo-400 font-mono text-xs bg-black/30 px-1.5 py-0.5 rounded border border-white/5">{value.toFixed(3)}</span>
        </div>
        <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} className="w-full" />
    </div>
);

export const UIOverlay: React.FC<UIOverlayProps> = ({ 
    params, 
    onParamChange, 
    onAssetChange,
    isOpen, 
    setIsOpen,
    onClearTracks,
    isReplaying,
    setIsReplaying,
    onOpenMapMaker,
    gameState,
    leaderboard,
    onSaveScore,
    showMainMenu,
    onSelectMode
}) => {
    const [activeTab, setActiveTab] = useState<'garage' | 'tuning' | 'audio' | 'synth'>('garage');
    const [playerName, setPlayerName] = useState('');
    
    // Replay UI State
    const [replayProgress, setReplayProgress] = useState(0);
    const [replayIsPaused, setReplayIsPaused] = useState(false);
    const [replaySpeed, setReplaySpeed] = useState(1.0);

    // Listen for updates from GameCanvas
    useEffect(() => {
        const handleUpdate = (e: CustomEvent) => {
            const { current, total, isPlaying, speed } = e.detail;
            setReplayProgress(current / total);
            setReplayIsPaused(!isPlaying);
            setReplaySpeed(speed);
        };
        window.addEventListener('replay-update', handleUpdate as EventListener);
        return () => window.removeEventListener('replay-update', handleUpdate as EventListener);
    }, []);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, key: keyof GameAssets) => {
        if (e.target.files && e.target.files[0]) {
            onAssetChange(key, e.target.files[0]);
        }
    };

    const updateSynth = (key: keyof SynthConfig, value: any) => {
        onParamChange('synthConfig', { ...params.synthConfig, [key]: value });
    };

    const handleReplayAction = (type: string, value?: number) => {
        window.dispatchEvent(new CustomEvent('replay-control', { detail: { type, value } }));
    };

    const HeaderButton = ({ onClick, icon: Icon, label }: { onClick: () => void, icon: any, label: string }) => (
        <button 
            onClick={onClick}
            title={label}
            className="
                relative group w-12 h-12 rounded-full
                bg-gradient-to-b from-[#3a3a3a] to-[#1a1a1a]
                border border-[#222]
                shadow-[0_4px_8px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.15)]
                active:shadow-[inset_0_3px_8px_rgba(0,0,0,0.8)]
                active:scale-95 active:translate-y-px
                flex items-center justify-center
                transition-all duration-100 ease-out
                pointer-events-auto cursor-pointer
                z-[100]
            "
        >
            <Icon size={20} className="text-neutral-400 drop-shadow-sm group-active:text-indigo-400 transition-colors" />
        </button>
    );

    const NOTES = [
        { l: 'C', f: 65.41 }, { l: 'C#', f: 69.30 }, { l: 'D', f: 73.42 }, { l: 'D#', f: 77.78 },
        { l: 'E', f: 82.41 }, { l: 'F', f: 87.31 }, { l: 'F#', f: 92.50 }, { l: 'G', f: 98.00 },
        { l: 'G#', f: 103.83 }, { l: 'A', f: 110.00 }, { l: 'A#', f: 116.54 }, { l: 'B', f: 123.47 }
    ];

    return (
        <>
            <style>{`
                input[type=range] { -webkit-appearance: none; background: transparent; }
                input[type=range]::-webkit-slider-thumb {
                    -webkit-appearance: none; height: 16px; width: 16px; border-radius: 50%;
                    background: #d4d4d4;
                    border: 2px solid #171717;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.5);
                    margin-top: -6px; cursor: pointer;
                }
                input[type=range]::-webkit-slider-runnable-track {
                    width: 100%; height: 4px; cursor: pointer; background: #404040;
                    border-radius: 2px;
                }
                input[type=range]:focus { outline: none; }
                
                /* Custom Scrollbar */
                ::-webkit-scrollbar { width: 6px; }
                ::-webkit-scrollbar-track { background: #1a1a1a; }
                ::-webkit-scrollbar-thumb { background: #404040; border-radius: 3px; }
            `}</style>

            {/* MAIN MENU OVERLAY */}
            {showMainMenu && (
                <div className="absolute inset-0 z-[60] bg-black/95 backdrop-blur-md flex items-center justify-center animate-in fade-in duration-500">
                    <div className="flex flex-col items-center gap-8 p-4 w-full max-w-md">
                        <div className="text-center space-y-2">
                             <h1 className="text-6xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-500 drop-shadow-2xl" style={{ textShadow: '0 0 30px rgba(255,255,255,0.2)' }}>
                                SIDEWAYS
                             </h1>
                             <p className="text-gray-400 font-bold tracking-widest text-sm uppercase">Physics Drift Simulator</p>
                        </div>
                        
                        <div className="flex flex-col gap-4 w-full">
                            <button 
                                onClick={() => onSelectMode('arcade')}
                                className="group relative h-24 bg-gradient-to-r from-red-900/50 to-black border border-red-500/30 rounded-2xl overflow-hidden hover:border-red-500 transition-all active:scale-95"
                            >
                                <div className="absolute inset-0 bg-red-600/10 group-hover:bg-red-600/20 transition-colors"></div>
                                <div className="absolute inset-0 flex items-center justify-between px-8">
                                    <div className="text-left">
                                        <div className="text-3xl font-black italic text-white uppercase group-hover:translate-x-2 transition-transform">Arcade</div>
                                        <div className="text-xs text-red-300 font-bold uppercase tracking-wider">90s Time Attack</div>
                                    </div>
                                    <Clock size={40} className="text-red-500 opacity-50 group-hover:opacity-100 group-hover:scale-110 transition-all" />
                                </div>
                            </button>

                            <button 
                                onClick={() => onSelectMode('freeroam')}
                                className="group relative h-24 bg-gradient-to-r from-blue-900/50 to-black border border-blue-500/30 rounded-2xl overflow-hidden hover:border-blue-500 transition-all active:scale-95"
                            >
                                <div className="absolute inset-0 bg-blue-600/10 group-hover:bg-blue-600/20 transition-colors"></div>
                                <div className="absolute inset-0 flex items-center justify-between px-8">
                                    <div className="text-left">
                                        <div className="text-3xl font-black italic text-white uppercase group-hover:translate-x-2 transition-transform">Free Roam</div>
                                        <div className="text-xs text-blue-300 font-bold uppercase tracking-wider">No Limits • Just Drift</div>
                                    </div>
                                    <InfinityIcon size={40} className="text-blue-500 opacity-50 group-hover:opacity-100 group-hover:scale-110 transition-all" />
                                </div>
                            </button>
                        </div>

                        <button 
                             onClick={() => setIsOpen(true)}
                             className="flex items-center gap-2 text-gray-500 hover:text-white transition-colors text-sm font-bold uppercase tracking-wider mt-4"
                        >
                            <Settings size={16} /> Configure Settings
                        </button>
                    </div>
                </div>
            )}

            {/* HEADER - Increased Z-Index to z-[100] to ensure clickability over MobileControls */}
            {!isReplaying && !gameState.isGameOver && !showMainMenu && (
                <div 
                    className="absolute top-0 left-0 right-0 z-[100] p-4 pointer-events-none flex justify-between items-start animate-in fade-in slide-in-from-top-4 duration-500"
                    style={{ paddingTop: 'max(1rem, env(safe-area-inset-top) + 1rem)' }}
                >
                    <div className="pointer-events-auto pt-1 pl-1">
                       <h1 className="text-xl font-black italic tracking-tighter text-white drop-shadow-md">
                           SIDEWAYS
                       </h1>
                       
                       {/* Mode Indicator */}
                       <div className="mt-1 inline-flex items-center gap-2 bg-black/60 px-3 py-1 rounded-full border border-white/10 backdrop-blur-sm">
                           {params.gameMode === 'arcade' ? (
                               <>
                                   <Clock size={10} className="text-red-400" />
                                   <span className="text-[10px] font-bold text-red-100 uppercase tracking-widest">ARCADE</span>
                               </>
                           ) : (
                               <>
                                   <InfinityIcon size={10} className="text-blue-400" />
                                   <span className="text-[10px] font-bold text-blue-100 uppercase tracking-widest">FREE ROAM</span>
                               </>
                           )}
                       </div>
                    </div>
                    
                    <div className="flex gap-3 pointer-events-auto relative">
                        <HeaderButton onClick={() => setIsReplaying(true)} icon={Rewind} label="Instant Replay" />
                        <HeaderButton onClick={onClearTracks} icon={RotateCcw} label="Clear Tire Marks" />
                        <HeaderButton onClick={() => setIsOpen(true)} icon={Settings} label="Settings" />
                    </div>
                </div>
            )}

            {/* GAME OVER / LEADERBOARD MODAL */}
            {gameState.isGameOver && params.gameMode === 'arcade' && (
                <div className="absolute inset-0 z-[60] bg-black/80 backdrop-blur-md flex items-center justify-center p-6 animate-in zoom-in-95 duration-300">
                    <div className="w-full max-w-lg bg-[#1a1a1a] rounded-2xl border border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-full">
                        <div className="bg-gradient-to-r from-indigo-900 to-indigo-600 p-6 text-center">
                            <h2 className="text-3xl font-black italic text-white uppercase mb-2">Time's Up!</h2>
                            <div className="flex flex-col items-center">
                                <span className="text-sm font-bold text-indigo-200 uppercase tracking-widest">Final Score</span>
                                <span className="text-5xl font-black text-white drop-shadow-lg">{gameState.score.toLocaleString()}</span>
                            </div>
                        </div>

                        <div className="p-6 overflow-y-auto">
                            {/* Submit Score */}
                            <div className="mb-8">
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Enter Name for Leaderboard</label>
                                <div className="flex gap-2">
                                    <input 
                                        type="text" 
                                        value={playerName}
                                        onChange={(e) => setPlayerName(e.target.value.toUpperCase())}
                                        maxLength={10}
                                        placeholder="DRIVER NAME"
                                        className="flex-1 bg-black border border-white/20 rounded-lg px-4 py-3 text-white font-bold tracking-widest outline-none focus:border-indigo-500 transition-colors uppercase"
                                    />
                                    <button 
                                        onClick={() => onSaveScore(playerName || 'ANON')}
                                        className="bg-white text-black font-bold px-6 py-3 rounded-lg hover:bg-gray-200 transition-colors uppercase"
                                    >
                                        Submit
                                    </button>
                                </div>
                            </div>

                            {/* Leaderboard Table */}
                            <h3 className="flex items-center gap-2 text-sm font-bold text-indigo-400 uppercase mb-4 border-b border-white/5 pb-2">
                                <Trophy size={16} /> Top Drifters
                            </h3>
                            <div className="space-y-2">
                                {leaderboard.length === 0 ? (
                                    <div className="text-center text-gray-600 italic py-4">No records yet. Be the first!</div>
                                ) : (
                                    leaderboard.map((entry, idx) => (
                                        <div key={idx} className="flex items-center justify-between bg-white/5 p-3 rounded-lg border border-white/5">
                                            <div className="flex items-center gap-3">
                                                <span className={`text-sm font-bold w-6 text-center ${idx < 3 ? 'text-yellow-400' : 'text-gray-500'}`}>#{idx + 1}</span>
                                                <span className="font-bold text-white tracking-wide">{entry.name}</span>
                                            </div>
                                            <span className="font-mono text-indigo-300">{entry.score.toLocaleString()}</span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="p-4 bg-black/20 text-center border-t border-white/5">
                            <button onClick={() => onSaveScore(playerName || 'ANON')} className="text-xs text-gray-500 hover:text-white transition-colors uppercase tracking-widest">
                                Skip & Retry
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* REPLAY CONTROL BAR */}
            {isReplaying && (
                <div className="absolute bottom-0 left-0 right-0 z-50 p-6 pb-8 bg-gradient-to-t from-black via-black/90 to-transparent flex flex-col gap-4 animate-in slide-in-from-bottom-10 duration-300">
                    {/* Progress Bar */}
                    <div className="w-full relative h-6 flex items-center group">
                         <div className="absolute inset-x-0 h-1 bg-white/20 rounded-full overflow-hidden">
                            <div className="h-full bg-red-500 transition-all duration-75" style={{ width: `${replayProgress * 100}%` }}></div>
                         </div>
                         <input 
                            type="range" 
                            min={0} max={1} step={0.001} 
                            value={replayProgress} 
                            onChange={(e) => handleReplayAction('seek', parseFloat(e.target.value))}
                            className="absolute inset-0 opacity-0 cursor-pointer"
                         />
                    </div>

                    <div className="flex items-center justify-between max-w-lg mx-auto w-full">
                        {/* Play/Pause */}
                        <div className="flex gap-4">
                            <button 
                                onClick={() => handleReplayAction('togglePause')}
                                className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 active:scale-95 transition-all"
                            >
                                {replayIsPaused ? <Play fill="currentColor" /> : <Pause fill="currentColor" />}
                            </button>

                            {/* Speed Control */}
                            <div className="flex bg-white/10 rounded-full p-1 border border-white/10">
                                {[0.5, 1.0, 2.0].map(s => (
                                    <button 
                                        key={s}
                                        onClick={() => handleReplayAction('speed', s)}
                                        className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${replaySpeed === s ? 'bg-white text-black' : 'text-gray-400 hover:text-white'}`}
                                    >
                                        {s}x
                                    </button>
                                ))}
                            </div>
                        </div>

                        <button 
                            onClick={() => setIsReplaying(false)}
                            className="px-6 py-2 rounded-full border border-white/20 bg-black/40 text-white font-bold text-sm hover:bg-white/10 transition-colors uppercase tracking-wider flex items-center gap-2"
                        >
                            <X size={16} /> Exit Replay
                        </button>
                    </div>
                </div>
            )}

            {/* SETTINGS MODAL */}
            {isOpen && (
                <div className="absolute inset-0 z-[120] bg-black/60 backdrop-blur-sm flex justify-end transition-opacity">
                    <div className="w-full max-w-md bg-[#121212] h-full shadow-2xl overflow-y-auto border-l border-white/5 animate-in slide-in-from-right duration-200">
                        <div className="sticky top-0 bg-[#121212]/95 backdrop-blur z-10 p-4 border-b border-white/10 flex justify-between items-center shadow-md">
                            <h2 className="text-xl font-bold flex items-center gap-2 text-white">
                                <Settings size={20} className="text-indigo-500"/> Settings
                            </h2>
                            <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        {/* Tabs */}
                        <div className="flex p-1 gap-1 bg-[#0a0a0a] mx-4 mt-4 rounded-lg border border-white/5 overflow-x-auto">
                            {['garage', 'tuning', 'audio', 'synth'].map((tab) => (
                                <button 
                                    key={tab}
                                    onClick={() => setActiveTab(tab as any)}
                                    className={`flex-1 py-2 px-3 text-xs font-bold uppercase tracking-wider rounded transition-all whitespace-nowrap ${activeTab === tab 
                                        ? 'bg-neutral-800 text-white shadow-sm' 
                                        : 'text-gray-600 hover:text-gray-400 hover:bg-white/5'}`}
                                >
                                    {tab}
                                </button>
                            ))}
                        </div>

                        <div className="p-6 space-y-6">

                            {/* --- GARAGE TAB (NEW) --- */}
                            {activeTab === 'garage' && (
                                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    <div className="grid grid-cols-2 gap-3">
                                        {CAR_PRESETS.map((car) => (
                                            <button
                                                key={car.id}
                                                onClick={() => {
                                                    onAssetChange('carUrl', car.url);
                                                    if (car.hue !== undefined) onParamChange('carHue', car.hue);
                                                }}
                                                className="relative group aspect-[4/3] bg-[#1a1a1a] rounded-xl border border-white/5 overflow-hidden hover:border-white/20 active:scale-95 transition-all"
                                            >
                                                <img src={car.url} alt={car.name} className="w-full h-full object-contain p-4 transition-transform group-hover:scale-110" style={{ filter: `hue-rotate(${car.hue}deg)` }}/>
                                                <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/90 to-transparent">
                                                    <span className="text-[10px] font-bold text-white uppercase tracking-wide block text-center">{car.name}</span>
                                                </div>
                                            </button>
                                        ))}
                                        
                                        {/* Custom Upload Card */}
                                        <label className="relative aspect-[4/3] bg-[#1a1a1a] rounded-xl border border-dashed border-white/20 flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-white/5 hover:border-indigo-500/50 transition-all group">
                                            <div className="p-3 rounded-full bg-[#111] border border-white/10 group-hover:border-indigo-500 group-hover:text-indigo-400 text-gray-500 transition-colors">
                                                <Upload size={20} />
                                            </div>
                                            <span className="text-[10px] font-bold text-gray-500 uppercase">Upload Custom</span>
                                            <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileSelect(e, 'carUrl')} />
                                        </label>
                                    </div>
                                    
                                    <div className="p-4 bg-indigo-900/10 border border-indigo-500/30 rounded-xl flex items-center justify-between">
                                        <div className="pr-4">
                                            <h3 className="text-sm font-bold text-indigo-300">Custom Map Maker</h3>
                                            <p className="text-xs text-gray-400 mt-1">Design your own drift layout.</p>
                                        </div>
                                        <button 
                                            onClick={onOpenMapMaker}
                                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-xs shadow-lg transition-all active:scale-95"
                                        >
                                            Open Map Maker
                                        </button>
                                    </div>
                                </div>
                            )}
                            
                            {/* --- SYNTH TAB --- */}
                            {activeTab === 'synth' && (
                                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    
                                    {/* Enable/Disable Synth */}
                                    <div className="flex items-center justify-between bg-indigo-900/20 p-4 rounded-xl border border-indigo-500/30">
                                        <div className="flex items-center gap-3">
                                            <div className={`p-2 rounded-full ${params.useCustomSynth ? 'bg-indigo-500 text-white' : 'bg-neutral-800 text-gray-500'}`}>
                                                <Activity size={20} />
                                            </div>
                                            <div className="leading-tight">
                                                <h3 className="font-bold text-indigo-100">Custom Synthesizer</h3>
                                                <p className="text-xs text-indigo-300/70">Procedural Engine Audio</p>
                                            </div>
                                        </div>
                                        <button 
                                            onClick={() => onParamChange('useCustomSynth', !params.useCustomSynth)}
                                            className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-all ${
                                                params.useCustomSynth 
                                                ? 'bg-indigo-500 border-indigo-400 text-white shadow-[0_0_10px_rgba(99,102,241,0.4)]' 
                                                : 'bg-transparent border-neutral-600 text-neutral-500'
                                            }`}
                                        >
                                            {params.useCustomSynth ? 'ENABLED' : 'DISABLED'}
                                        </button>
                                    </div>

                                    {/* Keyboard */}
                                    <div className={`space-y-2 transition-opacity duration-200 ${!params.useCustomSynth ? 'opacity-50 pointer-events-none' : ''}`}>
                                        <label className="text-xs font-bold text-gray-500 uppercase px-1">Base Tone (Key)</label>
                                        <div className="flex gap-0.5 bg-black p-1 rounded border border-white/10">
                                            {NOTES.map((n) => (
                                                <NoteButton 
                                                    key={n.l} 
                                                    label={n.l} 
                                                    freq={n.f} 
                                                    isActive={Math.abs(params.synthConfig.basePitch - n.f) < 1}
                                                    onClick={(freq) => updateSynth('basePitch', freq)} 
                                                />
                                            ))}
                                        </div>
                                    </div>

                                    {/* Oscillators */}
                                    <div className={`space-y-4 p-4 bg-[#1a1a1a] rounded-xl border border-white/5 ${!params.useCustomSynth ? 'opacity-50 pointer-events-none' : ''}`}>
                                        <h3 className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase border-b border-white/5 pb-2">
                                            <Zap size={14} className="text-yellow-500"/> Oscillators
                                        </h3>
                                        
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="text-[10px] text-gray-500 uppercase">Osc 1 Wave</label>
                                                <select 
                                                    value={params.synthConfig.osc1Wave}
                                                    onChange={(e) => updateSynth('osc1Wave', e.target.value)}
                                                    className="w-full bg-black text-xs text-white p-2 rounded border border-white/10 outline-none focus:border-indigo-500"
                                                >
                                                    <option value="sawtooth">Sawtooth</option>
                                                    <option value="square">Square</option>
                                                    <option value="sine">Sine</option>
                                                    <option value="triangle">Triangle</option>
                                                </select>
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-[10px] text-gray-500 uppercase">Osc 2 Wave</label>
                                                <select 
                                                    value={params.synthConfig.osc2Wave}
                                                    onChange={(e) => updateSynth('osc2Wave', e.target.value)}
                                                    className="w-full bg-black text-xs text-white p-2 rounded border border-white/10 outline-none focus:border-indigo-500"
                                                >
                                                    <option value="sawtooth">Sawtooth</option>
                                                    <option value="square">Square</option>
                                                    <option value="sine">Sine</option>
                                                    <option value="triangle">Triangle</option>
                                                </select>
                                            </div>
                                        </div>

                                        <SynthSlider label="Osc Mix (Blend)" value={params.synthConfig.oscMix} min={0} max={1} step={0.01} onChange={(v) => updateSynth('oscMix', v)} />
                                        <SynthSlider label="Osc 2 Detune" value={params.synthConfig.osc2Detune} min={-50} max={50} step={1} onChange={(v) => updateSynth('osc2Detune', v)} />
                                    </div>

                                    {/* FX & LFO */}
                                    <div className={`space-y-4 p-4 bg-[#1a1a1a] rounded-xl border border-white/5 ${!params.useCustomSynth ? 'opacity-50 pointer-events-none' : ''}`}>
                                        <h3 className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase border-b border-white/5 pb-2">
                                            <Sliders size={14} className="text-cyan-500"/> Modulation & FX
                                        </h3>
                                        
                                        <div className="space-y-2">
                                            <label className="text-[10px] text-gray-500 uppercase">LFO Shape</label>
                                            <select 
                                                value={params.synthConfig.lfoShape}
                                                onChange={(e) => updateSynth('lfoShape', e.target.value)}
                                                className="w-full bg-black text-xs text-white p-2 rounded border border-white/10 outline-none focus:border-indigo-500"
                                            >
                                                <option value="sawtooth">The Line (Sawtooth)</option>
                                                <option value="square">Square (Hard Chop)</option>
                                                <option value="sine">Sine (Smooth)</option>
                                                <option value="triangle">Triangle</option>
                                            </select>
                                        </div>

                                        <SynthSlider label="LFO Rate (Idle Chop)" value={params.synthConfig.lfoRate} min={1} max={15} step={0.1} onChange={(v) => updateSynth('lfoRate', v)} />
                                        
                                        <div className="h-px bg-white/5 my-2"></div>
                                        <SynthSlider label="Synth Master Volume" value={params.synthConfig.synthMasterVolume || 1.0} min={0} max={2} step={0.1} onChange={(v) => updateSynth('synthMasterVolume', v)} />
                                        <SynthSlider label="Distortion" value={params.synthConfig.distortion} min={0} max={100} step={1} onChange={(v) => updateSynth('distortion', v)} />
                                        <SynthSlider label="Filter Cutoff" value={params.synthConfig.filterCutoff} min={100} max={5000} step={50} onChange={(v) => updateSynth('filterCutoff', v)} />
                                    </div>

                                     {/* Tire Synth */}
                                     <div className="space-y-4 p-4 bg-[#1a1a1a] rounded-xl border border-white/5">
                                        <h3 className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase border-b border-white/5 pb-2">
                                            <Activity size={14} className="text-orange-500"/> Tire Synth
                                        </h3>
                                        <SynthSlider label="Squeal Frequency" value={params.synthConfig.tireBasePitch} min={400} max={1500} step={10} onChange={(v) => updateSynth('tireBasePitch', v)} />
                                        <SynthSlider label="Squeal Sharpness (Q)" value={params.synthConfig.tireFilterQ} min={1} max={30} step={1} onChange={(v) => updateSynth('tireFilterQ', v)} />
                                     </div>
                                </div>
                            )}

                            {/* --- AUDIO TAB --- */}
                            {activeTab === 'audio' && (
                                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    <div className="flex items-center justify-between bg-[#222] p-4 rounded-xl border border-white/5">
                                        <span className="font-bold text-gray-300 flex items-center gap-2">
                                            {params.isMuted ? <VolumeX className="text-red-500" /> : <Volume2 className="text-green-500" />}
                                            Master Audio
                                        </span>
                                        <button 
                                            onClick={() => onParamChange('isMuted', !params.isMuted)}
                                            className={`px-4 py-2 rounded-lg font-bold text-sm transition-colors ${params.isMuted ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}
                                        >
                                            {params.isMuted ? 'MUTED' : 'ACTIVE'}
                                        </button>
                                    </div>
                                    <div className="space-y-4">
                                        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider px-1">Volume Mixer</h3>
                                        <ControlGroup label="Engine Volume" value={params.engineVolume} min={0} max={1} step={0.05} onChange={(v) => onParamChange('engineVolume', v)} />
                                        <ControlGroup label="Tire Screech" value={params.tireVolume} min={0} max={1} step={0.05} onChange={(v) => onParamChange('tireVolume', v)} />
                                        <ControlGroup label="Turbo Blowoff" value={params.turboVolume} min={0} max={1} step={0.05} onChange={(v) => onParamChange('turboVolume', v)} />
                                    </div>
                                    <div className={`space-y-2 bg-[#222] p-3 rounded-xl border border-white/5 shadow-inner transition-opacity`}>
                                        <label className="flex items-center justify-between text-sm font-semibold text-gray-300">
                                            <span className="flex items-center gap-2"><Music size={16} className="text-indigo-400" /> Engine Loop (Sample Mode)</span>
                                            <span className="text-[10px] text-gray-500 bg-black/40 px-2 py-0.5 rounded">MP3 / WAV</span>
                                        </label>
                                        <label className="flex items-center justify-center w-full h-10 border border-dashed border-white/20 rounded-lg cursor-pointer hover:bg-white/5 hover:border-indigo-500/50 transition-all group">
                                            <div className="flex items-center gap-2 text-xs text-gray-400 group-hover:text-indigo-400"><Upload size={14} /> Upload Engine Audio</div>
                                            <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleFileSelect(e, 'engineAudioUrl')} />
                                        </label>
                                        
                                        <div className="h-2"></div>

                                        <label className="flex items-center justify-between text-sm font-semibold text-gray-300">
                                            <span className="flex items-center gap-2"><Wind size={16} className="text-cyan-400" /> Turbo Blowoff (Release)</span>
                                            <span className="text-[10px] text-gray-500 bg-black/40 px-2 py-0.5 rounded">MP3 / WAV</span>
                                        </label>
                                        <label className="flex items-center justify-center w-full h-10 border border-dashed border-white/20 rounded-lg cursor-pointer hover:bg-white/5 hover:border-cyan-500/50 transition-all group">
                                            <div className="flex items-center gap-2 text-xs text-gray-400 group-hover:text-cyan-400"><Upload size={14} /> Upload Turbo Audio</div>
                                            <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleFileSelect(e, 'turboAudioUrl')} />
                                        </label>
                                    </div>
                                </div>
                            )}

                            {/* --- TUNING TAB --- */}
                            {activeTab === 'tuning' && (
                                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                    
                                    {/* Custom Assets */}
                                    <div className="space-y-4">
                                        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider px-1">Custom Assets</h3>
                                        <div className="grid grid-cols-2 gap-3">
                                            <label className="flex flex-col items-center justify-center h-20 border border-dashed border-white/20 rounded-lg cursor-pointer hover:bg-white/5 hover:border-indigo-500/50 transition-all group">
                                                <Map size={20} className="text-gray-400 group-hover:text-indigo-400 mb-1" />
                                                <span className="text-[10px] text-gray-500">Upload Track</span>
                                                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileSelect(e, 'trackUrl')} />
                                            </label>
                                        </div>
                                    </div>

                                    <hr className="border-white/5" />

                                    <div className="space-y-3">
                                        <label className="flex items-center gap-2 text-sm font-semibold text-gray-400 px-1"><Car size={16} className="text-indigo-400" /> Performance</label>
                                        <ControlGroup label="Max Speed" value={params.maxSpeed} min={5} max={25} step={0.5} onChange={(v) => onParamChange('maxSpeed', v)} />
                                        <ControlGroup label="Acceleration" value={params.accelerationFactor} min={0.05} max={1} step={0.01} onChange={(v) => onParamChange('accelerationFactor', v)} />
                                        <ControlGroup label="Reverse Speed (Negative)" value={params.maxReverseSpeed} min={-10} max={-2} step={0.5} onChange={(v) => onParamChange('maxReverseSpeed', v)} />
                                    </div>

                                    <div className="space-y-3">
                                        <label className="flex items-center gap-2 text-sm font-semibold text-gray-400 px-1"><Activity size={16} className="text-cyan-400" /> Handling</label>
                                        <ControlGroup label="Drift Factor (Loose vs Tight)" value={params.driftFactor} min={0.1} max={3.0} step={0.05} onChange={(v) => onParamChange('driftFactor', v)} />
                                        <ControlGroup label="Turn Speed" value={params.turnFactor} min={0.05} max={0.5} step={0.01} onChange={(v) => onParamChange('turnFactor', v)} />
                                        <ControlGroup label="Traction Loss (Oversteer)" value={params.oversteer} min={0.5} max={2.0} step={0.05} onChange={(v) => onParamChange('oversteer', v)} />
                                        <ControlGroup label="Braking Power (Deceleration)" value={params.decelerationFactor} min={0.01} max={0.5} step={0.01} onChange={(v) => onParamChange('decelerationFactor', v)} />
                                        <ControlGroup label="E-Brake Decay (Ice <-> Stop)" value={params.eBrakeDecay} min={0.9} max={0.999} step={0.001} onChange={(v) => onParamChange('eBrakeDecay', v)} />
                                    </div>

                                    <div className="space-y-3">
                                        <label className="flex items-center gap-2 text-sm font-semibold text-gray-400 px-1"><Zap size={16} className="text-yellow-400" /> Visuals</label>
                                        
                                        {/* Camera Mode Toggle */}
                                        <div className="flex items-center justify-between bg-[#222] p-3 rounded-xl border border-white/5">
                                            <div className="flex items-center gap-2">
                                                <Camera size={16} className="text-yellow-400" />
                                                <span className="text-sm font-medium text-gray-300">Camera Mode</span>
                                            </div>
                                            <button 
                                                onClick={() => onParamChange('cameraMode', params.cameraMode === 'follow' ? 'fixed' : 'follow')}
                                                className="px-3 py-1 bg-black/40 border border-white/10 rounded-lg text-xs font-bold text-gray-400 hover:text-white transition-colors uppercase w-20"
                                            >
                                                {params.cameraMode}
                                            </button>
                                        </div>

                                        {/* Camera Rotation Toggle */}
                                        <div className="flex items-center justify-between bg-[#222] p-3 rounded-xl border border-white/5">
                                            <div className="flex items-center gap-2">
                                                <Move3d size={16} className="text-yellow-400" />
                                                <span className="text-sm font-medium text-gray-300">Camera Rotation</span>
                                            </div>
                                            <button 
                                                onClick={() => onParamChange('cameraRotation', params.cameraRotation === 'static' ? 'dynamic' : 'static')}
                                                className="px-3 py-1 bg-black/40 border border-white/10 rounded-lg text-xs font-bold text-gray-400 hover:text-white transition-colors uppercase w-20"
                                            >
                                                {params.cameraRotation}
                                            </button>
                                        </div>

                                        <ControlGroup label="Camera Zoom" value={params.zoom} min={0.1} max={2.0} step={0.05} onChange={(v) => onParamChange('zoom', v)} />
                                        <ControlGroup label="Smoke Density" value={params.smokeAmount} min={0} max={5} step={0.1} onChange={(v) => onParamChange('smokeAmount', v)} />
                                        <ControlGroup label="Smoke Decay (Fade Speed)" value={params.smokeDecay} min={0.005} max={0.1} step={0.005} onChange={(v) => onParamChange('smokeDecay', v)} />
                                        <ControlGroup label="Tire Mark Opacity" value={params.tireMarkOpacity} min={0} max={1} step={0.1} onChange={(v) => onParamChange('tireMarkOpacity', v)} />
                                    </div>
                                </div>
                            )}

                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
