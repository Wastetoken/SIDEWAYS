
import React, { useEffect, useRef, useState } from 'react';
import { GameParams, GameAssets, InputState, CarState, TireMark, SmokeParticle, MapData, GameState } from '../types';
import { PHYSICS, TILE_SIZE, TRACK_PARTS } from '../constants';
import { SoundEngine } from '../utils/SoundEngine';

interface GameCanvasProps {
    params: GameParams;
    assets: GameAssets;
    inputState: InputState;
    setDebugInfo?: (info: string) => void;
    soundEngine: SoundEngine;
    isReplaying: boolean;
    mapData: MapData | null;
    gameState: GameState;
    setGameState: React.Dispatch<React.SetStateAction<GameState>>;
}

const REFERENCE_WIDTH = 390;
const REPLAY_MAX_FRAMES = 1800; // 30 seconds @ 60fps
const CAR_RES_MULT = 8; // Internal resolution multiplier for crisp rendering
const COMBO_TIMEOUT_MS = 2500; // Time to chain drifts
const WALL_BONUS_DIST = 100; // Pixels to world bounds for bonus

export const GameCanvas: React.FC<GameCanvasProps> = ({ params, assets, inputState, setDebugInfo, soundEngine, isReplaying, mapData, gameState, setGameState }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [scaleFactor, setScaleFactor] = useState(1);
    
    // Scoring State Refs (Mutable for loop performance)
    const scoreRef = useRef({
        buffer: 0,
        combo: 1,
        lastDriftTime: 0,
        isDrifting: false,
        wallProximity: false
    });

    // GameState Ref for Render Loop (Fixes Stale Closure Issue)
    const gameStateRef = useRef<GameState>(gameState);

    // Sync Ref with Prop
    useEffect(() => {
        gameStateRef.current = gameState;
    }, [gameState]);

    // Replay State
    const replayDataRef = useRef<CarState[]>([]);
    const replayStateRef = useRef({
        index: 0,
        isPlaying: true,
        speed: 1.0,
        framesSinceLastUIUpdate: 0
    });

    // Mutable Game State
    const carRef = useRef<CarState>({
        xPos: 0, yPos: 0, xSpeed: 0, ySpeed: 0, speed: 0,
        driftAngle: 0, angle: 0, angularVelocity: 0,
        isTurning: false, isReversing: false,
        width: 25, height: 50
    });
    
    const particlesRef = useRef({
        tireMarks: [] as TireMark[],
        smokeClouds: [] as SmokeParticle[]
    });

    const assetsRef = useRef({
        carImage: new Image(),
        trackImage: new Image(),
        offscreenCanvas: document.createElement('canvas'),
        offscreenCtx: null as CanvasRenderingContext2D | null,
        // Map Caching
        mapCanvas: document.createElement('canvas'),
        mapCtx: null as CanvasRenderingContext2D | null,
        carLoaded: false,
        trackLoaded: false,
        mapRendered: false
    });

    // Load Assets
    useEffect(() => {
        const carImg = assetsRef.current.carImage;
        assetsRef.current.carLoaded = false;
        carImg.src = assets.carUrl;
        carImg.onload = () => {
            assetsRef.current.carLoaded = true;
            assetsRef.current.offscreenCanvas.width = 25 * CAR_RES_MULT;
            assetsRef.current.offscreenCanvas.height = 50 * CAR_RES_MULT;
            assetsRef.current.offscreenCtx = assetsRef.current.offscreenCanvas.getContext('2d', { willReadFrequently: true });
        };
        carImg.onerror = () => {
             console.warn("Failed to load car image. Check URL or CORS.");
        };

        const trackImg = assetsRef.current.trackImage;
        assetsRef.current.trackLoaded = false;
        trackImg.src = assets.trackUrl;
        trackImg.onload = () => {
            assetsRef.current.trackLoaded = true;
        };
        
        // Load Audio
        if (assets.engineAudioUrl) {
            soundEngine.loadAudio(assets.engineAudioUrl, assets.turboAudioUrl);
        }
    }, [assets, soundEngine]);

    // Pre-render Map & Set Spawn Point
    useEffect(() => {
        const mCanvas = assetsRef.current.mapCanvas;
        
        // --- CUSTOM MAP LOGIC ---
        if (mapData) {
            let worldW = mapData.width;
            let worldH = mapData.height;

            if (mapData.tiles && !mapData.objects) {
                worldW = mapData.width * TILE_SIZE;
                worldH = mapData.height * TILE_SIZE;
            }

            mCanvas.width = worldW;
            mCanvas.height = worldH;
            const ctx = mCanvas.getContext('2d');
            if (ctx) {
                assetsRef.current.mapCtx = ctx;
                ctx.fillStyle = '#1a1a1a';
                ctx.fillRect(0, 0, mCanvas.width, mCanvas.height);

                if (mapData.objects && mapData.objects.length > 0) {
                    let loadedCount = 0;
                    const objects = [...mapData.objects].sort((a, b) => a.zIndex - b.zIndex);
                    const total = objects.length;

                    objects.forEach(obj => {
                        const part = TRACK_PARTS.find(p => p.id === obj.type);
                        if (part) {
                            const img = new Image();
                            img.src = part.src;
                            const draw = () => {
                                ctx.save();
                                ctx.translate(obj.x, obj.y);
                                ctx.rotate((obj.rotation * Math.PI) / 180);
                                ctx.drawImage(img, -obj.width / 2, -obj.height / 2, obj.width, obj.height);
                                ctx.restore();
                                loadedCount++;
                                if (loadedCount >= total) assetsRef.current.mapRendered = true;
                            };
                            if (img.complete) draw();
                            else {
                                img.onload = draw;
                                img.onerror = () => { loadedCount++; if (loadedCount >= total) assetsRef.current.mapRendered = true; };
                            }
                        } else {
                            loadedCount++;
                        }
                    });
                } else {
                    assetsRef.current.mapRendered = true;
                }
            }

            // --- SET SPAWN POINT FOR CUSTOM MAP ---
            let spawnX = worldW / 2;
            let spawnY = worldH / 2;
            let spawnAngle = 0;

            const startObj = mapData.objects?.find(o => o.type === 'start');
            if (startObj) {
                spawnX = startObj.x;
                spawnY = startObj.y;
                spawnAngle = startObj.rotation + 90; 
            } else if (mapData.tiles) {
                const startTile = mapData.tiles.find(t => t.type === 'start');
                if (startTile) {
                    spawnX = startTile.x * TILE_SIZE + TILE_SIZE/2;
                    spawnY = startTile.y * TILE_SIZE + TILE_SIZE/2;
                    spawnAngle = startTile.rotation + 90;
                }
            }

            carRef.current.xPos = spawnX;
            carRef.current.yPos = spawnY;
            carRef.current.angle = spawnAngle;
            carRef.current.driftAngle = 0;
            carRef.current.speed = 0;

        } else {
            // --- DEFAULT MAP SPAWN LOGIC ---
            // The default map image "drift-course.webp" usually has start line in bottom-left.
            
            // We need to calculate based on window inner dimensions *inverted* by zoom.
            const initialScale = window.innerWidth / REFERENCE_WIDTH;
            const effectiveZoom = params.zoom * initialScale;
            const effectiveWidth = window.innerWidth / effectiveZoom;
            const effectiveHeight = window.innerHeight / effectiveZoom;

            carRef.current.xPos = effectiveWidth * 0.20; // 20% from Left
            carRef.current.yPos = effectiveHeight * 0.70; // 70% from Top (Bottom Left)
            carRef.current.angle = 90; // Face Right
            carRef.current.driftAngle = 0;
            carRef.current.speed = 0;
            
            assetsRef.current.mapRendered = false;
        }
        
        particlesRef.current.tireMarks = [];
        particlesRef.current.smokeClouds = [];

    }, [mapData, params.zoom]); // Re-run if map changes or zoom changes drastically

    // Game Logic Reset Listener
    useEffect(() => {
        const handleStart = () => {
            carRef.current.speed = 0;
            scoreRef.current = { buffer: 0, combo: 1, lastDriftTime: 0, isDrifting: false, wallProximity: false };
            replayDataRef.current = [];
            // Reset position logic repeated for safety on round restart
            if (mapData) {
                 const startObj = mapData.objects?.find(o => o.type === 'start');
                 if (startObj) {
                     carRef.current.xPos = startObj.x;
                     carRef.current.yPos = startObj.y;
                     carRef.current.angle = startObj.rotation + 90;
                 }
            } else {
                // Default Map Restart Pos
                const initialScale = window.innerWidth / REFERENCE_WIDTH;
                const effectiveZoom = params.zoom * initialScale;
                const effectiveWidth = window.innerWidth / effectiveZoom;
                const effectiveHeight = window.innerHeight / effectiveZoom;
                carRef.current.xPos = effectiveWidth * 0.20;
                carRef.current.yPos = effectiveHeight * 0.70;
                carRef.current.angle = 90;
            }
        };
        window.addEventListener('game-start-round', handleStart);
        return () => window.removeEventListener('game-start-round', handleStart);
    }, [mapData, params.zoom]);

    // Handle Replay Mode
    useEffect(() => {
        if (isReplaying) {
            replayStateRef.current.index = 0;
            replayStateRef.current.isPlaying = true;
            replayStateRef.current.speed = 1.0;
        } else {
            if (replayDataRef.current.length > 0) {
                 carRef.current = { ...replayDataRef.current[replayDataRef.current.length - 1] };
            }
        }

        const handleReplayControl = (e: CustomEvent) => {
            const { type, value } = e.detail;
            if (type === 'seek') {
                const frame = Math.floor(value * (replayDataRef.current.length - 1));
                replayStateRef.current.index = Math.max(0, Math.min(frame, replayDataRef.current.length - 1));
            } else if (type === 'togglePause') {
                replayStateRef.current.isPlaying = !replayStateRef.current.isPlaying;
            } else if (type === 'speed') {
                replayStateRef.current.speed = value;
            }
        };

        window.addEventListener('replay-control', handleReplayControl as EventListener);
        return () => window.removeEventListener('replay-control', handleReplayControl as EventListener);
    }, [isReplaying]);

    // Main Game Loop
    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d', { alpha: false }); 
        if (!canvas || !ctx) return;

        let animationFrameId: number;
        let then = performance.now();
        const interval = 1000 / PHYSICS.FPS;

        const updatePhysics = (effectiveZoom: number, effectiveWidth: number, effectiveHeight: number) => {
            const currentGameState = gameStateRef.current;

            if (isReplaying) {
                // Replay Logic ... (Same as before)
                const state = replayStateRef.current;
                const totalFrames = replayDataRef.current.length;
                if (totalFrames === 0) return;
                if (state.isPlaying) {
                    state.index += state.speed;
                    if (state.index >= totalFrames) state.index = 0;
                }
                const frameIndex = Math.floor(state.index);
                if (replayDataRef.current[frameIndex]) {
                    carRef.current = { ...replayDataRef.current[frameIndex] };
                    if (state.isPlaying) {
                        soundEngine.update(carRef.current.speed, carRef.current.driftAngle, carRef.current.speed > carRef.current.xSpeed, params);
                    }
                }
                state.framesSinceLastUIUpdate++;
                if (state.framesSinceLastUIUpdate > 5) {
                    window.dispatchEvent(new CustomEvent('replay-update', {
                        detail: { current: frameIndex, total: totalFrames, isPlaying: state.isPlaying, speed: state.speed }
                    }));
                    state.framesSinceLastUIUpdate = 0;
                }
                return;
            }

            // --- LIVE LOGIC ---
            if (!currentGameState.isPlaying && !isReplaying) return; // Freeze physics if game over/not started

            const car = carRef.current;
            
            // 1. Acceleration / Braking
            const throttle = inputState.up && !inputState.eBrake;
            if (throttle) if (car.speed < params.maxSpeed) car.speed += params.accelerationFactor;
            if (inputState.down) if (car.speed > params.maxReverseSpeed) car.speed -= params.decelerationFactor;

            // 2. Turning
            const isMoving = Math.abs(car.speed) > 0.1;
            if (inputState.left && isMoving) {
                car.isTurning = true;
                const dir = inputState.up ? 1 : (car.speed > 0 ? 1 : -1); 
                car.angularVelocity -= params.turnFactor * (inputState.up ? 1 : (car.speed / params.maxSpeed) * 2) * dir;
            }
            if (inputState.right && isMoving) {
                car.isTurning = true;
                const dir = inputState.up ? 1 : (car.speed > 0 ? 1 : -1);
                car.angularVelocity += params.turnFactor * (inputState.up ? 1 : (car.speed / params.maxSpeed) * 2) * dir;
            }

            // 3. Drift Physics
            car.isReversing = car.speed < 0;
            const angularDamping = 0.94;
            car.angularVelocity *= angularDamping;
            if (!car.isReversing) car.driftAngle += params.driftFactor * car.angularVelocity * params.oversteer;
            const driftDamping = 0.94;
            car.driftAngle *= driftDamping;
            car.angle += car.angularVelocity;
            
            // Friction
            const drag = inputState.eBrake ? params.eBrakeDecay : 0.98; 
            const lateralFriction = inputState.eBrake ? 0.15 : 1.0; 
            car.speed = car.speed * drag - (car.isReversing ? -1 : 1) * ((Math.abs(car.driftAngle) * car.speed) / 1000) * lateralFriction;

            // Vectors
            const turnDrag = (car.isTurning && !inputState.eBrake) ? 0.94 : 1.0;
            car.xSpeed = Math.sin((Math.PI / 180) * (car.angle - car.driftAngle)) * car.speed * turnDrag;
            car.ySpeed = Math.cos((Math.PI / 180) * (car.angle - car.driftAngle)) * car.speed * turnDrag;

            car.xPos += car.xSpeed;
            car.yPos -= car.ySpeed;

            // Bounds Wrapping / Collision
            let mapW = Math.max(effectiveWidth, 100);
            let mapH = Math.max(effectiveHeight, 100);
            if (mapData) {
                mapW = mapData.width;
                mapH = mapData.height;
                if (mapData.tiles && !mapData.objects) {
                    mapW = mapData.width * TILE_SIZE;
                    mapH = mapData.height * TILE_SIZE;
                }
            }

            // Wall Collision (Map Boundaries)
            let wallHit = false;
            // Wall Proximity Check
            let nearWall = false;

            if (car.xPos > mapW) { car.xPos = mapW; car.speed *= 0.5; wallHit = true; }
            else if (car.xPos < 0) { car.xPos = 0; car.speed *= 0.5; wallHit = true; }
            else if (car.xPos < WALL_BONUS_DIST || car.xPos > mapW - WALL_BONUS_DIST) { nearWall = true; }

            if (car.yPos > mapH) { car.yPos = mapH; car.speed *= 0.5; wallHit = true; }
            else if (car.yPos < 0) { car.yPos = 0; car.speed *= 0.5; wallHit = true; }
            else if (car.yPos < WALL_BONUS_DIST || car.yPos > mapH - WALL_BONUS_DIST) { nearWall = true; }

            // --- SCORING SYSTEM ---
            const driftMag = Math.abs(car.driftAngle);
            const isDrifting = driftMag > 15 && Math.abs(car.speed) > 2;
            const spinOut = driftMag > 90;

            if (wallHit || spinOut) {
                // PENALTY: Lose current buffer and reset combo
                scoreRef.current.buffer = 0;
                scoreRef.current.combo = 1;
                scoreRef.current.isDrifting = false;
            } else if (isDrifting) {
                scoreRef.current.isDrifting = true;
                scoreRef.current.lastDriftTime = Date.now();
                scoreRef.current.wallProximity = nearWall;

                // Points Formula: Angle * Speed * Multiplier
                let framePoints = (driftMag * Math.abs(car.speed)) * 0.05;
                
                // Bonuses
                if (nearWall) framePoints *= 2.0; // Wall Tap Bonus
                if (driftMag > 45) framePoints *= 1.5; // Angle Bonus

                scoreRef.current.buffer += framePoints;

                // Combo increases slowly while sustaining drift
                if (Math.random() > 0.95 && scoreRef.current.combo < 10) {
                    scoreRef.current.combo += 1;
                }

            } else {
                // Not drifting
                if (scoreRef.current.isDrifting) {
                    scoreRef.current.isDrifting = false;
                }

                // Combo decay logic
                const timeSince = Date.now() - scoreRef.current.lastDriftTime;
                
                if (timeSince > COMBO_TIMEOUT_MS && scoreRef.current.buffer > 0) {
                    // BANK POINTS
                    const totalBank = Math.floor(scoreRef.current.buffer * scoreRef.current.combo);
                    setGameState(prev => ({ ...prev, score: prev.score + totalBank }));
                    scoreRef.current.buffer = 0;
                    scoreRef.current.combo = 1;
                }
            }

            // Sync Score Refs
            // Note: We don't call setGameState for buffer updates every frame to avoid React thrashing,
            // we let the HUD read from scoreRef.current.buffer for the live "potential" score,
            // but we do need to update the ref if we banked points.
            // The HUD rendering below uses scoreRef for the buffer display.

            // Audio Update
            soundEngine.update(car.speed, car.driftAngle, throttle, params);

            // 6. Record State for Replay
            replayDataRef.current.push({ ...car });
            if (replayDataRef.current.length > REPLAY_MAX_FRAMES) {
                replayDataRef.current.shift();
            }
        };

        const render = () => {
            const currentGameState = gameStateRef.current;
            const safeScale = Math.max(scaleFactor, 0.1);
            const effectiveZoom = Math.max(params.zoom * safeScale, 0.1);
            
            const effectiveWidth = canvas.width / effectiveZoom;
            const effectiveHeight = canvas.height / effectiveZoom;
            
            updatePhysics(effectiveZoom, effectiveWidth, effectiveHeight);

            // --- RENDERING ---
            // Clear screen
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.fillStyle = '#111';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            const car = carRef.current;
            
            // --- WORLD CAMERA TRANSFORM ---
            const cx = canvas.width / 2;
            const cy = canvas.height / 2;

            let targetX = car.xPos;
            let targetY = car.yPos;

            if (params.cameraMode === 'fixed') {
                if (mapData) {
                    targetX = (mapData.width || 0) / 2;
                    targetY = (mapData.height || 0) / 2;
                } else {
                    targetX = effectiveWidth / 2;
                    targetY = effectiveHeight / 2;
                }
            }

            let camRotation = 0;
            if (params.cameraRotation === 'dynamic') {
                camRotation = -car.angle * (Math.PI / 180);
            }

            ctx.setTransform(effectiveZoom, 0, 0, effectiveZoom, cx, cy);
            ctx.rotate(camRotation);
            ctx.translate(-targetX, -targetY);

            // --- DRAW MAP ---
            if (mapData) {
                if (assetsRef.current.mapRendered) {
                     ctx.drawImage(assetsRef.current.mapCanvas, 0, 0);
                } else {
                    let mapW = mapData.width;
                    let mapH = mapData.height;
                    if (mapData.tiles && !mapData.objects) {
                         mapW *= TILE_SIZE;
                         mapH *= TILE_SIZE;
                    }

                    ctx.strokeStyle = '#333';
                    ctx.strokeRect(0, 0, mapW, mapH);
                    ctx.fillStyle = '#151515';
                    ctx.fillRect(0, 0, mapW, mapH);
                    
                    ctx.beginPath();
                    ctx.strokeStyle = '#222';
                    for(let i=0; i<mapW; i+=250) { ctx.moveTo(i, 0); ctx.lineTo(i, mapH); }
                    for(let i=0; i<mapH; i+=250) { ctx.moveTo(0, i); ctx.lineTo(mapW, i); }
                    ctx.stroke();
                }
            } else {
                if (assetsRef.current.trackLoaded) {
                    const img = assetsRef.current.trackImage;
                    const isPortrait = effectiveHeight > effectiveWidth;
                    const isLandscapeImage = img.width > img.height;
                    const shouldRotate = isPortrait && isLandscapeImage;

                    if (shouldRotate) {
                        const scale = Math.max(effectiveWidth / img.height, effectiveHeight / img.width);
                        const dw = img.width * scale;
                        const dh = img.height * scale;
                        ctx.save();
                        ctx.translate(effectiveWidth / 2, effectiveHeight / 2);
                        ctx.rotate(Math.PI / 2);
                        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
                        ctx.restore();
                    } else {
                        const scale = Math.max(effectiveWidth / img.width, effectiveHeight / img.height);
                        const dw = img.width * scale;
                        const dh = img.height * scale;
                        const dx = (effectiveWidth - dw) / 2;
                        const dy = (effectiveHeight - dh) / 2;
                        ctx.drawImage(img, dx, dy, dw, dh);
                    }
                }
            }

            // Draw Particles
            const { tireMarks, smokeClouds } = particlesRef.current;
            if (!isReplaying && (Math.abs(car.speed) > 2 || Math.abs(car.driftAngle) > 5)) {
                const rad = (Math.PI / 180) * (car.angle + car.driftAngle);
                const cos = Math.cos(rad);
                const sin = Math.sin(rad);
                const offsetX = 10;
                const offsetY = 15;

                const bt1 = { x: car.xPos - sin * offsetY - cos * offsetX, y: car.yPos + cos * offsetY - sin * offsetX };
                const bt2 = { x: car.xPos - sin * offsetY + cos * offsetX, y: car.yPos + cos * offsetY + sin * offsetX };

                tireMarks.push({ ...bt1, opacity: params.tireMarkOpacity, size: 4 });
                tireMarks.push({ ...bt2, opacity: params.tireMarkOpacity, size: 4 });

                if (Math.random() < 0.3 * params.smokeAmount) {
                    smokeClouds.push({ ...bt1, opacity: params.tireMarkOpacity * params.smokeAmount, size: 10 });
                    smokeClouds.push({ ...bt2, opacity: params.tireMarkOpacity * params.smokeAmount, size: 10 });
                }
            }

            ctx.fillStyle = `rgba(0, 0, 0, 1)`;
            particlesRef.current.tireMarks = tireMarks.filter(mark => mark.opacity > 0.01);
            particlesRef.current.tireMarks.forEach(mark => {
                ctx.globalAlpha = mark.opacity;
                ctx.fillRect(mark.x, mark.y, mark.size, mark.size);
                mark.opacity -= params.tireMarkDecay;
            });
            ctx.globalAlpha = 1.0;

            particlesRef.current.smokeClouds = smokeClouds.filter(s => s.opacity > 0.01);
            if (particlesRef.current.smokeClouds.length > PHYSICS.MAX_SMOKE_PARTICLES) {
                 particlesRef.current.smokeClouds.splice(0, particlesRef.current.smokeClouds.length - PHYSICS.MAX_SMOKE_PARTICLES);
            }
            particlesRef.current.smokeClouds.forEach(smoke => {
                ctx.fillStyle = `rgba(210, 210, 210, ${smoke.opacity})`;
                ctx.beginPath();
                const growthFactor = 1 + (1 - smoke.opacity / (params.tireMarkOpacity * params.smokeAmount)) * 2;
                const radius = Math.max((smoke.size * growthFactor), 0.1);
                ctx.arc(smoke.x, smoke.y, radius, 0, Math.PI * 2);
                ctx.fill();
                smoke.opacity -= params.smokeDecay;
            });

            // Draw Car
            if (assetsRef.current.carLoaded && assetsRef.current.offscreenCtx) {
                const offCtx = assetsRef.current.offscreenCtx;
                const offCv = assetsRef.current.offscreenCanvas;
                
                offCtx.clearRect(0, 0, offCv.width, offCv.height);
                offCtx.globalCompositeOperation = 'source-over';
                offCtx.filter = `hue-rotate(${params.carHue}deg)`;
                offCtx.drawImage(assetsRef.current.carImage, 0, 0, offCv.width, offCv.height);
                offCtx.filter = 'none';

                ctx.save();
                ctx.translate(car.xPos, car.yPos);
                ctx.rotate((car.angle + car.driftAngle) * Math.PI / 180);
                ctx.drawImage(offCv, -car.width / 2, -car.height / 2, car.width, car.height);
                ctx.restore();
            } else {
                 ctx.save();
                 ctx.translate(car.xPos, car.yPos);
                 ctx.rotate((car.angle + car.driftAngle) * Math.PI / 180);
                 ctx.fillStyle = '#ff3333';
                 ctx.fillRect(-car.width/2, -car.height/2, car.width, car.height);
                 ctx.restore();
            }

            // --- HUD RENDERING (CANVAS) ---
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            
            if (currentGameState.isPlaying && !currentGameState.isGameOver) {
                // Score Buffer / Combo (BELOW HUD)
                if (scoreRef.current.buffer > 0) {
                    ctx.save();
                    ctx.translate(canvas.width / 2, 120); // Moved down slightly
                    
                    // Combo Text
                    ctx.textAlign = 'center';
                    ctx.shadowColor = 'black';
                    ctx.shadowBlur = 4;
                    ctx.font = 'italic 900 32px Inter, sans-serif';
                    ctx.fillStyle = '#fbbf24'; // Amber
                    ctx.fillText(`x${scoreRef.current.combo}`, 0, 0);

                    // Points Text
                    ctx.font = 'italic 700 24px Inter, sans-serif';
                    ctx.fillStyle = 'white';
                    ctx.fillText(`${Math.floor(scoreRef.current.buffer)}`, 0, 30);
                    
                    // Wall Tap Text
                    if (scoreRef.current.wallProximity) {
                         ctx.font = '900 16px Inter, sans-serif';
                         ctx.fillStyle = '#ef4444';
                         ctx.fillText(`WALL TAP!`, 0, 55);
                    }
                    
                    ctx.restore();
                }

                // Main HUD (Top Center) - Moved from Right
                ctx.textAlign = 'center';
                ctx.shadowColor = 'black';
                ctx.shadowBlur = 6;
                ctx.font = 'italic 900 32px Inter, sans-serif';
                ctx.fillStyle = 'white';
                // USE REF FOR LIVE SCORE
                ctx.fillText(`${currentGameState.score.toLocaleString()}`, canvas.width / 2, 50);
                
                // Timer / Mode (Top Center, below score)
                ctx.font = 'italic 700 16px Inter, sans-serif';
                if (params.gameMode === 'arcade') {
                    ctx.fillStyle = currentGameState.timeLeft < 10 ? '#ef4444' : '#60a5fa';
                    ctx.fillText(`TIME: ${currentGameState.timeLeft}`, canvas.width / 2, 75);
                } else {
                    ctx.fillStyle = '#60a5fa'; // Blue
                    ctx.fillText(`FREE ROAM`, canvas.width / 2, 75);
                }
            }
            else if (!currentGameState.isPlaying && !currentGameState.isGameOver && !isReplaying) {
                // "Press to Start" overlay (handled by UI overlay mostly, but good fallback)
            }

            // Replay UI
            if (isReplaying) {
                ctx.fillStyle = 'rgba(0, 20, 0, 0.1)'; 
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
                for (let i = 0; i < canvas.height; i += 4) {
                    ctx.fillRect(0, i, canvas.width, 1);
                }
                ctx.shadowColor = 'black';
                ctx.shadowBlur = 2;
                ctx.font = 'bold 24px monospace';
                ctx.fillStyle = 'white';
                
                if (replayStateRef.current.isPlaying) ctx.fillText("▶ PLAY", 40, 60);
                else ctx.fillText("❚❚ PAUSE", 40, 60);
            }
        };

        const loop = (now: number) => {
            animationFrameId = requestAnimationFrame(loop);
            const delta = now - then;
            if (delta > interval) {
                then = now - (delta % interval);
                render();
            }
        };

        const handleResize = () => {
            if (!canvasRef.current) return;
            canvasRef.current.width = window.innerWidth;
            canvasRef.current.height = window.innerHeight;
            setScaleFactor(window.innerWidth / REFERENCE_WIDTH);
        };
        
        window.addEventListener('resize', handleResize);
        handleResize();

        loop(performance.now());

        return () => {
            cancelAnimationFrame(animationFrameId);
            window.removeEventListener('resize', handleResize);
        };
    }, [params, scaleFactor, assets, soundEngine, isReplaying, mapData]); 
    // Removed `gameState.isPlaying` dependency to prevent loop restart.
    // The loop checks the ref internally now.

    // Input Listeners
    useEffect(() => {
        const handleKey = (e: KeyboardEvent, isDown: boolean) => {
            if (isReplaying) return;
            const key = e.key;
            if (!isDown && (key === 'ArrowUp' || key === 'w')) {
                soundEngine.triggerTurbo(params);
            }
            switch(key) {
                case 'ArrowUp': inputState.up = isDown; break;
                case 'w': inputState.up = isDown; break;
                case 'ArrowDown': inputState.down = isDown; break;
                case 's': inputState.down = isDown; break;
                case 'ArrowLeft': inputState.left = isDown; break;
                case 'a': inputState.left = isDown; break;
                case 'ArrowRight': inputState.right = isDown; break;
                case 'd': inputState.right = isDown; break;
                case 'e': inputState.eBrake = isDown; break;
                case 'Shift': inputState.eBrake = isDown; break;
            }
            if (isDown) soundEngine.init();
        };
        const down = (e: KeyboardEvent) => handleKey(e, true);
        const up = (e: KeyboardEvent) => handleKey(e, false);
        window.addEventListener('keydown', down);
        window.addEventListener('keyup', up);
        return () => {
            window.removeEventListener('keydown', down);
            window.removeEventListener('keyup', up);
        };
    }, [inputState, soundEngine, params, isReplaying]);

    return (
        <div ref={containerRef} className="absolute inset-0 overflow-hidden bg-black">
            <canvas 
                ref={canvasRef}
                className="block w-full h-full relative z-10 touch-none"
            />
        </div>
    );
};
