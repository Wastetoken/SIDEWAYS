
import React, { useState, useRef, useEffect } from 'react';
import { X, Save, Trash2, RotateCw, Layers, ArrowUp, ArrowDown, Plus, ZoomIn, ZoomOut, MousePointer2 } from 'lucide-react';
import { TRACK_PARTS } from '../constants';
import { MapObject, MapData } from '../types';

interface MapEditorProps {
    initialData: MapData | null;
    onSave: (data: MapData) => void;
    onClose: () => void;
}

const generateId = () => Math.random().toString(36).substr(2, 9);
const WORLD_SIZE = 4000;

export const MapEditor: React.FC<MapEditorProps> = ({ initialData, onSave, onClose }) => {
    const [objects, setObjects] = useState<MapObject[]>(initialData?.objects || []);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    
    // Pan & Zoom State
    const [view, setView] = useState({ x: -1500, y: -1500, zoom: 0.5 });
    const lastPanRef = useRef({ x: 0, y: 0 });

    const interactionRef = useRef<{
        mode: 'IDLE' | 'DRAG' | 'RESIZE' | 'ROTATE' | 'PAN';
        startX: number;
        startY: number;
        initialObj?: MapObject;
        handle?: string; 
    }>({ mode: 'IDLE', startX: 0, startY: 0 });

    const handleWheel = (e: React.WheelEvent) => {
        const scaleAmount = -e.deltaY * 0.001;
        const newZoom = Math.min(Math.max(0.1, view.zoom + scaleAmount), 3);
        
        // Zoom towards mouse pointer... ideally. For now, center zoom is safer/simpler to prevent jump.
        setView(prev => ({ ...prev, zoom: newZoom }));
    };

    const zoomIn = () => setView(prev => ({ ...prev, zoom: Math.min(prev.zoom + 0.1, 3) }));
    const zoomOut = () => setView(prev => ({ ...prev, zoom: Math.max(prev.zoom - 0.1, 0.1) }));

    const addObject = (type: string) => {
        const part = TRACK_PARTS.find(p => p.id === type);
        if (!part) return;

        // Place in center of view
        const worldCX = (window.innerWidth / 2 - view.x) / view.zoom;
        const worldCY = (window.innerHeight / 2 - view.y) / view.zoom;

        const newObj: MapObject = {
            id: generateId(),
            type: type,
            x: worldCX,
            y: worldCY,
            width: 500,
            height: 500,
            rotation: 0,
            zIndex: objects.length + 1
        };
        setObjects([...objects, newObj]);
        setSelectedId(newObj.id);
    };

    const updateObject = (id: string, changes: Partial<MapObject>) => {
        setObjects(prev => prev.map(o => o.id === id ? { ...o, ...changes } : o));
    };

    const deleteObject = () => {
        if (!selectedId) return;
        setObjects(prev => prev.filter(o => o.id !== selectedId));
        setSelectedId(null);
    };

    const changeLayer = (dir: 'up' | 'down') => {
        if (!selectedId) return;
        const objIndex = objects.findIndex(o => o.id === selectedId);
        if (objIndex === -1) return;
        
        const newObjects = [...objects];
        const obj = newObjects[objIndex];
        
        if (dir === 'up') obj.zIndex += 1;
        else obj.zIndex -= 1;
        
        setObjects(newObjects.sort((a, b) => a.zIndex - b.zIndex));
    };

    const handleSave = () => {
        onSave({
            width: WORLD_SIZE,
            height: WORLD_SIZE,
            objects: objects
        });
    };

    const handlePointerDown = (e: React.PointerEvent, type: 'BG' | 'OBJ' | 'HANDLE' | 'ROTATE', id?: string, handle?: string) => {
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        
        const clientX = e.clientX;
        const clientY = e.clientY;

        if (type === 'BG') {
            interactionRef.current = { mode: 'PAN', startX: clientX, startY: clientY };
            lastPanRef.current = { x: view.x, y: view.y };
            setSelectedId(null); 
        } else if (type === 'OBJ' && id) {
            setSelectedId(id);
            const obj = objects.find(o => o.id === id);
            if (obj) {
                interactionRef.current = { mode: 'DRAG', startX: clientX, startY: clientY, initialObj: { ...obj } };
            }
        } else if (type === 'HANDLE' && selectedId && handle) {
            const obj = objects.find(o => o.id === selectedId);
            if (obj) {
                interactionRef.current = { mode: 'RESIZE', startX: clientX, startY: clientY, initialObj: { ...obj }, handle };
            }
        } else if (type === 'ROTATE' && selectedId) {
             const obj = objects.find(o => o.id === selectedId);
             if (obj) {
                 interactionRef.current = { mode: 'ROTATE', startX: clientX, startY: clientY, initialObj: { ...obj } };
             }
        }
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        const { mode, startX, startY, initialObj } = interactionRef.current;
        if (mode === 'IDLE') return;

        const dx = (e.clientX - startX) / view.zoom;
        const dy = (e.clientY - startY) / view.zoom;

        if (mode === 'PAN') {
            const panDx = e.clientX - startX;
            const panDy = e.clientY - startY;
            setView(prev => ({
                ...prev,
                x: lastPanRef.current.x + panDx,
                y: lastPanRef.current.y + panDy
            }));
            return;
        }

        if (!initialObj) return;

        if (mode === 'DRAG') {
            updateObject(initialObj.id, {
                x: initialObj.x + dx,
                y: initialObj.y + dy
            });
        } 
        else if (mode === 'RESIZE') {
            // Simple center-out scaling based on distance
            const mouseWorldX = (e.clientX - view.x) / view.zoom;
            const mouseWorldY = (e.clientY - view.y) / view.zoom;
            const dist = Math.sqrt(Math.pow(mouseWorldX - initialObj.x, 2) + Math.pow(mouseWorldY - initialObj.y, 2));
            const initialDist = Math.sqrt(Math.pow(initialObj.width/2, 2) + Math.pow(initialObj.height/2, 2));
            const scale = dist / initialDist;
            
            updateObject(initialObj.id, {
                width: initialObj.width * scale,
                height: initialObj.height * scale
            });
        }
        else if (mode === 'ROTATE') {
            const cx = (initialObj.x * view.zoom) + view.x;
            const cy = (initialObj.y * view.zoom) + view.y;
            const angle = Math.atan2(e.clientY - cy, e.clientX - cx);
            const deg = angle * (180 / Math.PI) + 90;
            updateObject(initialObj.id, { rotation: deg });
        }
    };

    const handlePointerUp = (e: React.PointerEvent) => {
        e.currentTarget.releasePointerCapture(e.pointerId);
        interactionRef.current = { mode: 'IDLE', startX: 0, startY: 0 };
    };

    return (
        <div className="absolute inset-0 z-50 bg-[#050505] flex flex-col overflow-hidden select-none">
            
            {/* --- CANVAS AREA --- */}
            <div 
                className="flex-1 relative overflow-hidden cursor-move touch-none"
                onPointerDown={(e) => handlePointerDown(e, 'BG')}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onWheel={handleWheel}
            >
                {/* World Container */}
                <div 
                    style={{
                        transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
                        transformOrigin: '0 0',
                        width: WORLD_SIZE,
                        height: WORLD_SIZE,
                        position: 'absolute',
                        backgroundColor: '#111',
                        border: '4px dashed rgba(239, 68, 68, 0.6)',
                        boxShadow: '0 0 0 9999px rgba(0,0,0,0.85)', 
                        backgroundImage: `
                            linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), 
                            linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)
                        `,
                        backgroundSize: '100px 100px'
                    }}
                >
                    <div className="absolute -top-8 left-0 text-red-500 font-bold font-mono text-xs tracking-wider">MAP LIMIT (0,0)</div>
                    <div className="absolute -bottom-8 right-0 text-red-500 font-bold font-mono text-xs tracking-wider">MAP LIMIT ({WORLD_SIZE},{WORLD_SIZE})</div>
                    <div className="absolute top-0 left-0 w-2 h-full bg-red-500/10 z-0 pointer-events-none"></div>
                    <div className="absolute top-0 left-0 w-full h-2 bg-green-500/10 z-0 pointer-events-none"></div>

                    {objects.map((obj) => {
                        const part = TRACK_PARTS.find(p => p.id === obj.type);
                        const isSelected = obj.id === selectedId;

                        return (
                            <div
                                key={obj.id}
                                onPointerDown={(e) => handlePointerDown(e, 'OBJ', obj.id)}
                                style={{
                                    position: 'absolute',
                                    left: obj.x,
                                    top: obj.y,
                                    width: obj.width,
                                    height: obj.height,
                                    transform: `translate(-50%, -50%) rotate(${obj.rotation}deg)`,
                                    zIndex: obj.zIndex,
                                    cursor: 'pointer'
                                }}
                                className="group"
                            >
                                <img 
                                    src={part?.src} 
                                    alt="part" 
                                    className="w-full h-full object-contain pointer-events-none select-none"
                                    draggable={false}
                                />
                                {isSelected && (
                                    <div className="absolute inset-0 border-2 border-indigo-500 pointer-events-none">
                                        {['nw', 'ne', 'sw', 'se'].map(h => (
                                            <div
                                                key={h}
                                                onPointerDown={(e) => handlePointerDown(e, 'HANDLE', obj.id, h)}
                                                className={`
                                                    absolute w-8 h-8 bg-white border-2 border-indigo-500 rounded-full pointer-events-auto
                                                    ${h.includes('n') ? '-top-4' : '-bottom-4'}
                                                    ${h.includes('w') ? '-left-4' : '-right-4'}
                                                `}
                                            />
                                        ))}
                                        <div className="absolute -top-16 left-1/2 -translate-x-1/2 h-16 w-0.5 bg-indigo-500"></div>
                                        <div 
                                            onPointerDown={(e) => handlePointerDown(e, 'ROTATE', obj.id)}
                                            className="absolute -top-20 left-1/2 -translate-x-1/2 w-10 h-10 bg-indigo-500 rounded-full flex items-center justify-center shadow-lg cursor-grab active:cursor-grabbing pointer-events-auto"
                                        >
                                            <RotateCw size={20} className="text-white" />
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* HUD Info */}
                <div className="absolute top-20 left-4 pointer-events-none flex flex-col gap-2">
                    <div className="bg-black/50 backdrop-blur text-xs text-gray-400 font-mono px-3 py-1 rounded border border-white/10">
                        Zoom: {(view.zoom * 100).toFixed(0)}%
                    </div>
                </div>

                {/* Zoom Controls */}
                <div className="absolute top-20 right-4 flex flex-col gap-2">
                    <button onClick={zoomIn} className="p-2 bg-neutral-800 rounded border border-white/10 hover:bg-neutral-700 text-white"><ZoomIn size={20}/></button>
                    <button onClick={zoomOut} className="p-2 bg-neutral-800 rounded border border-white/10 hover:bg-neutral-700 text-white"><ZoomOut size={20}/></button>
                </div>
            </div>

            {/* --- TOP HEADER --- */}
            <div className="h-16 bg-[#151515] border-b border-white/5 flex items-center justify-between px-4 z-50 shadow-lg">
                <h2 className="font-black italic text-white text-xl hidden sm:block">MAP<span className="text-indigo-500">MAKER</span></h2>
                
                {selectedId ? (
                    <div className="flex items-center gap-2">
                        <button onClick={() => changeLayer('down')} className="p-2 bg-[#222] rounded hover:text-indigo-400 text-gray-400"><Layers size={18} /><ArrowDown size={12} className="inline ml-1"/></button>
                        <button onClick={() => changeLayer('up')} className="p-2 bg-[#222] rounded hover:text-indigo-400 text-gray-400"><Layers size={18} /><ArrowUp size={12} className="inline ml-1"/></button>
                        <div className="w-px h-6 bg-white/10 mx-1"></div>
                        <button onClick={deleteObject} className="px-4 py-2 bg-red-500/10 text-red-500 rounded font-bold flex items-center gap-2 hover:bg-red-500 hover:text-white transition-all"><Trash2 size={18}/> Delete</button>
                    </div>
                ) : (
                    <div className="text-xs text-gray-500 font-bold uppercase tracking-wider flex items-center gap-2">
                        <MousePointer2 size={14} /> Drag BG to Pan • Wheel to Zoom
                    </div>
                )}

                <div className="flex gap-2">
                    <button onClick={onClose} className="px-4 py-2 text-gray-400 font-bold hover:bg-white/5 rounded">Exit</button>
                    <button onClick={handleSave} className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded shadow-[0_0_15px_rgba(79,70,229,0.4)] flex items-center gap-2">
                        <Save size={18} /> Save & Play
                    </button>
                </div>
            </div>

            {/* --- BOTTOM DRAWER --- */}
            <div className="h-32 bg-[#151515] border-t border-white/5 flex items-center gap-4 px-4 overflow-x-auto z-50">
                {TRACK_PARTS.map(part => (
                    <button
                        key={part.id}
                        onClick={() => addObject(part.id)}
                        className="flex-shrink-0 flex flex-col items-center gap-2 group min-w-[80px]"
                    >
                        <div className="w-20 h-20 bg-[#222] rounded-xl border border-white/5 flex items-center justify-center group-hover:border-indigo-500 group-active:scale-95 transition-all relative overflow-hidden">
                            <img src={part.src} className="w-16 h-16 object-contain opacity-80 group-hover:opacity-100" />
                            <div className="absolute inset-0 bg-indigo-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            <Plus size={20} className="absolute text-white opacity-0 group-hover:opacity-100 drop-shadow-md" />
                        </div>
                        <span className="text-[10px] text-gray-500 font-bold uppercase group-hover:text-indigo-400">{part.name}</span>
                    </button>
                ))}
            </div>

        </div>
    );
};
