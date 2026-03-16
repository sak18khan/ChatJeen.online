import React, { useRef, useState, useEffect } from 'react';
import { Undo, Trash2, Check, Clock } from 'lucide-react';

interface DrawingCanvasProps {
    onExport: (data: FighterData) => void;
    timer: number;
}

export interface FighterData {
    stats: {
        health: number;
        speed: number;
        attack: number;
        jump: number;
    };
    outline: string; // Base64 image
}

export default function DrawingCanvas({ onExport, timer }: DrawingCanvasProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [brushSize, setBrushSize] = useState(5);
    const [history, setHistory] = useState<string[]>([]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Set initial state
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#ffffff';
    }, []);

    const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
        setIsDrawing(true);
        draw(e);
    };

    const stopDrawing = () => {
        setIsDrawing(false);
        const canvas = canvasRef.current;
        if (canvas) {
            setHistory(prev => [...prev, canvas.toDataURL()]);
        }
    };

    const draw = (e: React.MouseEvent | React.TouchEvent) => {
        if (!isDrawing) return;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        const rect = canvas.getBoundingClientRect();
        const x = ('touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX) - rect.left;
        const y = ('touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY) - rect.top;

        ctx.lineWidth = brushSize;
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y);
    };

    const clearCanvas = () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.beginPath();
        setHistory([]);
    };

    const undo = () => {
        if (history.length === 0) return;
        const newHistory = [...history];
        newHistory.pop();
        setHistory(newHistory);

        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        const img = new Image();
        img.src = newHistory.length > 0 ? newHistory[newHistory.length - 1] : '';
        img.onload = () => {
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            if (newHistory.length > 0) ctx.drawImage(img, 0, 0);
        };
    };

    const analyzeDrawing = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        
        let minX = canvas.width, maxX = 0, minY = canvas.height, maxY = 0;
        let whitePixels = 0;

        for (let y = 0; y < canvas.height; y++) {
            for (let x = 0; x < canvas.width; x++) {
                const i = (y * canvas.width + x) * 4;
                if (data[i] > 128) { // White pixel
                    whitePixels++;
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }

        const width = maxX - minX;
        const height = maxY - minY;
        const density = whitePixels / (width * height || 1);

        const stats = {
            health: Math.floor(100 + (density * 200)),
            speed: Math.max(2, 10 - (width / 50)),
            attack: Math.floor(10 + (width / 20)),
            jump: Math.max(5, height / 15)
        };

        onExport({ stats, outline: canvas.toDataURL() });
    };

    useEffect(() => {
        if (timer === 0) {
            analyzeDrawing();
        }
    }, [timer]);

    return (
        <div className="flex flex-col items-center w-full h-full bg-black touch-none">
            <div className="w-full max-w-2xl flex-1 relative bg-neutral-900 border-x border-neutral-800">
                <canvas
                    ref={canvasRef}
                    width={500}
                    height={700}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseOut={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                    className="w-full h-full cursor-crosshair"
                />
                
                <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-md border border-white/20 px-6 py-2 rounded-full flex items-center gap-3">
                    <Clock className="w-5 h-5 text-vibrantBlue animate-pulse" />
                    <span className="text-2xl font-black text-white tabular-nums">{timer}s</span>
                </div>
            </div>

            <div className="w-full p-6 bg-black border-t border-white/5 flex flex-col gap-6">
                <div className="flex justify-center gap-4">
                    {[3, 6, 12].map(size => (
                        <button
                            key={size}
                            onClick={() => setBrushSize(size)}
                            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${brushSize === size ? 'bg-white text-black scale-110 shadow-lg' : 'bg-white/10 text-white hover:bg-white/20'}`}
                        >
                            <div style={{ width: size, height: size }} className="rounded-full bg-current" />
                        </button>
                    ))}
                </div>

                <div className="flex items-center justify-between gap-4">
                    <div className="flex gap-2">
                        <button onClick={undo} className="p-4 rounded-2xl bg-white/5 text-white hover:bg-white/10 active:scale-95 transition-all">
                            <Undo size={24} />
                        </button>
                        <button onClick={clearCanvas} className="p-4 rounded-2xl bg-white/5 text-red-400 hover:bg-red-400/10 active:scale-95 transition-all">
                            <Trash2 size={24} />
                        </button>
                    </div>

                    <button
                        onClick={analyzeDrawing}
                        className="flex-1 max-w-[200px] h-14 bg-vibrantBlue text-white font-black rounded-2xl flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition-all"
                    >
                        <Check size={24} />
                        SUBMIT
                    </button>
                </div>
            </div>
        </div>
    );
}
