import { useRef, useEffect, useState } from 'react';
import { FighterData } from './DrawingCanvas';
import { Activity } from 'lucide-react';

interface BattleArenaProps {
    player: FighterData;
    opponent: FighterData;
    onEnd: (winner: 'player' | 'opponent') => void;
    opponentName: string;
}

class Fighter {
    x: number;
    y: number;
    vx: number = 0;
    vy: number = 0;
    health: number;
    maxHealth: number;
    stats: FighterData['stats'];
    image: HTMLImageElement;
    isGrounded: boolean = false;
    attackCooldown: number = 0;
    side: 'left' | 'right';
    width: number = 80;
    height: number = 120;
    isAttacking: boolean = false;
    isImpacted: boolean = false;

    constructor(x: number, y: number, data: FighterData, side: 'left' | 'right') {
        this.x = x;
        this.y = y;
        this.stats = data.stats;
        this.health = data.stats.health;
        this.maxHealth = data.stats.health;
        this.side = side;
        this.image = new Image();
        this.image.src = data.outline;
    }

    update(target: Fighter, gravity: number) {
        // Simple AI
        const dist = Math.abs(target.x - this.x);
        
        if (dist > 100) {
            this.vx = (target.x > this.x ? 1 : -1) * this.stats.speed;
        } else {
            this.vx *= 0.8;
            if (this.attackCooldown <= 0) {
                this.isAttacking = true;
                this.attackCooldown = 30; // ~0.5s at 60fps
                if (dist < 120) {
                    target.takeDamage(this.stats.attack);
                }
            }
        }

        if (this.isGrounded && Math.random() < 0.02) {
            this.vy = -this.stats.jump;
            this.isGrounded = false;
        }

        // Physics
        this.vy += gravity;
        this.x += this.vx;
        this.y += this.vy;

        if (this.y > 400) {
            this.y = 400;
            this.vy = 0;
            this.isGrounded = true;
        }

        if (this.attackCooldown > 0) {
            this.attackCooldown--;
            if (this.attackCooldown < 20) this.isAttacking = false;
        }
        
        if (this.isImpacted) {
            setTimeout(() => { this.isImpacted = false; }, 100);
        }
    }

    takeDamage(amount: number) {
        this.health -= amount;
        this.isImpacted = true;
        this.vx += (this.side === 'left' ? -5 : 5); // Knockback
    }

    draw(ctx: CanvasRenderingContext2D) {
        ctx.save();
        
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(this.x + this.width/2, 415, 40, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // Glow effect if attacking or impacted
        if (this.isAttacking || this.isImpacted) {
            ctx.shadowBlur = 20;
            ctx.shadowColor = this.isAttacking ? '#007bff' : '#ff4d4d';
        }

        // Draw character image
        ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
        
        // Flash red if impacted
        if (this.isImpacted) {
          ctx.globalCompositeOperation = 'source-atop';
          ctx.fillStyle = 'rgba(255, 0, 0, 0.4)';
          ctx.fillRect(this.x, this.y, this.width, this.height);
          ctx.globalCompositeOperation = 'source-over';
        }

        ctx.restore();
    }
}

export default function BattleArena({ player, opponent, onEnd, opponentName }: BattleArenaProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [healthP, setHealthP] = useState(100);
    const [healthO, setHealthO] = useState(100);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const pFighter = new Fighter(100, 400, player, 'left');
        const oFighter = new Fighter(600, 400, opponent, 'right');
        
        let animationId: number;
        
        const loop = () => {
            // Update
            pFighter.update(oFighter, 0.5);
            oFighter.update(pFighter, 0.5);
            
            setHealthP((pFighter.health / pFighter.maxHealth) * 100);
            setHealthO((oFighter.health / oFighter.maxHealth) * 100);

            if (pFighter.health <= 0) {
                onEnd('opponent');
                return;
            }
            if (oFighter.health <= 0) {
                onEnd('player');
                return;
            }

            // Draw
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            // Draw floor
            ctx.strokeStyle = 'rgba(255,255,255,0.1)';
            ctx.lineWidth = 2;
            for(let i=0; i<10; i++) {
                ctx.beginPath();
                ctx.moveTo(0, 415 + i*15);
                ctx.lineTo(800, 415 + i*15);
                ctx.stroke();
            }

            pFighter.draw(ctx);
            oFighter.draw(ctx);

            animationId = requestAnimationFrame(loop);
        };

        animationId = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(animationId);
    }, []);

    return (
        <div className="flex flex-col items-center w-full h-full bg-[#050505] overflow-hidden">
            {/* HUD */}
            <div className="w-full p-6 flex justify-between items-start z-10">
                <div className="w-1/2 max-w-[300px] flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-white font-black italic">
                        <Activity size={16} className="text-vibrantBlue" /> YOU
                    </div>
                    <div className="w-full h-4 bg-neutral-900 rounded-full border border-white/10 overflow-hidden shadow-lg">
                        <div 
                            className="h-full bg-gradient-to-r from-blue-500 to-vibrantBlue transition-all duration-300 ease-out"
                            style={{ width: `${Math.max(0, healthP)}%` }}
                        />
                    </div>
                </div>

                <div className="flex flex-col items-center">
                    <div className="px-4 py-1.5 bg-vibrantBlue/20 border border-vibrantBlue/40 rounded-full text-xs font-black text-vibrantBlue animate-pulse tracking-widest">
                        VERSUS
                    </div>
                </div>

                <div className="w-1/2 max-w-[300px] flex flex-col items-end gap-2">
                    <div className="flex items-center gap-2 text-white font-black italic">
                        {opponentName.toUpperCase()} <Activity size={16} className="text-red-500" />
                    </div>
                    <div className="w-full h-4 bg-neutral-900 rounded-full border border-white/10 overflow-hidden shadow-lg">
                        <div 
                            className="h-full bg-gradient-to-l from-red-500 to-rose-600 transition-all duration-300 ease-out"
                            style={{ width: `${Math.max(0, healthO)}%` }}
                        />
                    </div>
                </div>
            </div>

            <canvas 
                ref={canvasRef} 
                width={800} 
                height={500} 
                className="w-full max-w-4xl aspect-[16/10] bg-transparent"
            />

            <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-4 text-white/20 font-black italic tracking-tighter text-4xl select-none pointer-events-none">
                BATTLE MODE
            </div>
        </div>
    );
}
