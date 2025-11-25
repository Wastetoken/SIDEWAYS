

export const ASSETS = {
    CAR_IMAGE: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/C1.png',
    TRACK_BG: 'https://assets.codepen.io/9981/drift-course.webp',
    // Audio assets are left empty to avoid cross-origin/404 errors on load.
    // The game now defaults to the procedural Synth engine.
    // Users can upload their own samples in the settings menu.
    ENGINE_AUDIO: '',
    TURBO_AUDIO: '' 
};

export const PHYSICS = {
    MAX_SMOKE_PARTICLES: 500,
    FPS: 60,
};

// Map Maker Constants
export const TILE_SIZE = 256; // Resolution of one map tile
export const GRID_SIZE = 16;  // 16x16 grid

export const TRACK_PARTS = [
    { id: 'start', name: 'Start', src: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/start.png' },
    { id: 'straight', name: 'Straight', src: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/straight.png' },
    { id: 'turn_1', name: 'Turn', src: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/turn-1.png' },
    { id: 'u_turn', name: 'U-Turn', src: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/u-turn.png' },
    { id: '2_curve', name: 'S-Curve', src: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/2-curve.png' },
    { id: 'm_curve', name: 'M-Curve', src: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/m-curve.png' },
    { id: 'large_s', name: 'Large S', src: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/large-s.png' },
    { id: 'check_corner', name: 'Check Corner', src: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/check-mark-corner.png' },
    { id: 'cross', name: 'Cross', src: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/cross.png' },
    { id: 'double_u', name: 'Double U', src: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/double-u-turn.png' },
    { id: 'loop', name: 'Loop', src: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/eight-infinite.png' },
    { id: 'road_1', name: 'Road Alt', src: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/road-1.png' },
    { id: 'road_bumpers', name: 'Bumpers', src: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/road-with-bumpers.png' },
    { id: 'generic', name: 'Asphalt', src: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/generic.png' },
    { id: 'large_full', name: 'Large Full', src: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/large-full.png' },
    { id: 'small_full', name: 'Small Full', src: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/small-full.png' },
    { id: 'border_1', name: 'Border 1', src: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/track-border-1.png' },
    { id: 'border_2', name: 'Border 2', src: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/track-border-2.png' },
];

export const CAR_PRESETS = [
    {
        id: 'stock_gt3',
        name: '911 GT3 Stock',
        url: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/C1.png',
        hue: 0
    },
    {
        id: 'crimson_gt',
        name: 'Crimson GT',
        url: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/C2.png',
        hue: 0 
    },
    {
        id: 'street_king',
        name: 'Street King',
        url: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/C3.png',
        hue: 0
    },
    {
        id: 'blue_thunder',
        name: 'Blue Thunder',
        url: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/C4.png',
        hue: 0
    },
    {
        id: 'cavertc_red',
        name: 'Cavertc Red',
        url: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/C5.png',
        hue: 0
    },
    {
        id: 'stealth_ops',
        name: 'Stealth Ops',
        url: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/C6.png',
        hue: 0
    },
    {
        id: 'night_runner',
        name: 'Night Runner',
        url: 'https://pub-dcb143f570ec45b0bb144e4fffa50137.r2.dev/C7.png',
        hue: 0
    }
];

export const ENGINES = {
    LS7: {
        label: 'Corvette LS7 V8',
        cylinders: 8,
        basePitch: 0.6, 
        roughness: 1.0
    },
    SR20: {
        label: 'Nissan SR20DET',
        cylinders: 4,
        basePitch: 1.0,
        roughness: 0.4 
    },
    RB26: {
        label: 'Nissan RB26DETT',
        cylinders: 6,
        basePitch: 1.2,
        roughness: 0.1 
    },
    '2JZ': {
        label: 'Toyota 2JZ-GTE',
        cylinders: 6,
        basePitch: 1.1,
        roughness: 0.2
    },
    KA24: {
        label: 'Nissan KA24DE',
        cylinders: 4,
        basePitch: 0.8,
        roughness: 0.7
    }
};