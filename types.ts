
export interface SynthConfig {
    // Engine Oscillator 1
    osc1Wave: 'sawtooth' | 'square' | 'sine' | 'triangle';
    osc1Detune: number; // -1200 to 1200 cents
    
    // Engine Oscillator 2
    osc2Wave: 'sawtooth' | 'square' | 'sine' | 'triangle';
    osc2Detune: number;
    oscMix: number; // 0 to 1 (blend between osc1 and osc2)

    // Modulation (The "Chop")
    lfoShape: 'sine' | 'square' | 'sawtooth' | 'triangle'; // The user asked for "The Line" (Sawtooth)
    lfoRate: number; // Hz (Idle speed)
    lfoDepth: number; // 0 to 1 (How deep the chop is)

    // FX
    distortion: number; // 0 to 100
    filterCutoff: number; // Hz
    filterResonance: number; // Q factor

    // Global
    basePitch: number; // Hz (Set by the 12 keys)
    synthMasterVolume: number; // Dedicated volume for synth layer
    
    // Tires
    tireBasePitch: number;
    tireFilterQ: number;
}

export interface MapTile {
    x: number; // Grid X
    y: number; // Grid Y
    type: string; // ID from TRACK_PARTS
    rotation: number; // 0, 90, 180, 270
}

export interface MapObject {
    id: string; // UUID
    type: string; // Asset ID
    x: number; // Pixel X
    y: number; // Pixel Y
    width: number; // Pixel Width
    height: number; // Pixel Height
    rotation: number; // Degrees
    zIndex: number; // Draw order
}

export interface MapData {
    width: number; // Total World Width in Pixels (or Tiles for legacy)
    height: number; // Total World Height in Pixels
    tiles?: MapTile[]; // Legacy grid support
    objects?: MapObject[]; // New freeform support
}

export interface LeaderboardEntry {
    name: string;
    score: number;
    date: number;
}

export interface GameState {
    score: number;
    combo: number;
    buffer: number; // Points currently being earned in a drift but not yet banked
    timeLeft: number; // Seconds
    isGameOver: boolean;
    isPlaying: boolean;
}

export interface GameParams {
    gameMode: 'arcade' | 'freeroam'; // New Game Mode Switch

    maxSpeed: number;
    maxReverseSpeed: number;
    accelerationFactor: number;
    decelerationFactor: number;
    driftFactor: number;
    turnFactor: number;
    oversteer: number;
    smokeAmount: number;
    tireMarkOpacity: number;
    smokeDecay: number;
    tireMarkDecay: number;
    zoom: number;
    carHue: number;
    // E-Brake Settings
    eBrakeDecay: number; // 0.90 (Stop) to 0.999 (Ice)

    // Camera Settings
    cameraMode: 'follow' | 'fixed';
    cameraRotation: 'static' | 'dynamic';

    // Audio Settings
    isMuted: boolean;
    engineVolume: number;
    tireVolume: number;
    turboVolume: number; 
    useCustomSynth: boolean; // Toggle between sample and synth
    synthConfig: SynthConfig;
    engineType: 'LS7' | 'SR20' | 'RB26' | '2JZ' | 'KA24';
}

export interface GameAssets {
    carUrl: string;
    trackUrl: string;
    engineAudioUrl: string;
    turboAudioUrl: string; 
}

export const DEFAULT_SYNTH_CONFIG: SynthConfig = {
    osc1Wave: 'sawtooth',
    osc1Detune: 0,
    osc2Wave: 'square',
    osc2Detune: 15,
    oscMix: 0.5,
    lfoShape: 'sawtooth', // Default to "The Line" for aggressive idle
    lfoRate: 6, 
    lfoDepth: 0, // DISABLED to prevent clipping (Was 0.6)
    distortion: 20,
    filterCutoff: 2000,
    filterResonance: 1,
    basePitch: 110, 
    synthMasterVolume: 1.0,
    tireBasePitch: 800,
    tireFilterQ: 10
};

export const DEFAULT_PARAMS: GameParams = {
    gameMode: 'arcade',
    maxSpeed: 8.0,        // Updated from 10
    maxReverseSpeed: -4,
    accelerationFactor: 0.18, // Updated from 0.2
    decelerationFactor: 0.1,
    driftFactor: 1.5,     // Updated from 0.75
    turnFactor: 0.23,     // Updated from 0.15
    oversteer: 1.2,       // Updated from 1
    smokeAmount: 1,
    tireMarkOpacity: 0.75,
    smokeDecay: 0.02,
    tireMarkDecay: 0.02,
    zoom: 0.55, 
    carHue: 0,
    eBrakeDecay: 0.995, 
    cameraMode: 'fixed', 
    cameraRotation: 'static', 
    isMuted: false,
    engineVolume: 0.5,
    tireVolume: 0.4,
    turboVolume: 0.6, 
    useCustomSynth: true, 
    synthConfig: DEFAULT_SYNTH_CONFIG,
    engineType: 'LS7'
};

export const PORTRAIT_PARAMS: Partial<GameParams> = {
    // Only adjust visual zoom for portrait, do NOT touch physics
    zoom: 0.50,
};

export interface InputState {
    up: boolean;
    down: boolean;
    left: boolean;
    right: boolean;
    brake: boolean;
    eBrake: boolean;
}

export interface Point {
    x: number;
    y: number;
}

export interface TireMark extends Point {
    opacity: number;
    size: number;
}

export interface SmokeParticle extends Point {
    opacity: number;
    size: number;
}

export interface CarState {
    xPos: number;
    yPos: number;
    xSpeed: number;
    ySpeed: number;
    speed: number;
    driftAngle: number;
    angle: number;
    angularVelocity: number;
    isTurning: boolean;
    isReversing: boolean;
    width: number;
    height: number;
}
