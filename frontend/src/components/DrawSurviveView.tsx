import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Loader2, Trophy, Flame, LayoutGrid } from 'lucide-react';
import DrawingCanvas, { FighterData } from './game/DrawingCanvas';
import BattleArena from './game/BattleArena';

interface DrawSurviveViewProps {
    onBack: () => void;
    username?: string;
}

type GamePhase = 'MATCHMAKING' | 'DRAWING' | 'WAITING_FOR_OPPONENT' | 'BATTLE' | 'RESULTS';

export default function DrawSurviveView({ onBack, username }: DrawSurviveViewProps) {
    const [phase, setPhase] = useState<GamePhase>('MATCHMAKING');
    const [socket, setSocket] = useState<WebSocket | null>(null);
    const [opponent, setOpponent] = useState<{ name: string; streak: number } | null>(null);
    const [playerData, setPlayerData] = useState<FighterData | null>(null);
    const [opponentData, setOpponentData] = useState<FighterData | null>(null);
    const [drawTimer, setDrawTimer] = useState(20);
    const [streak, setStreak] = useState(0);
    const [leaderboard, setLeaderboard] = useState<any[]>([]);
    const [showLeaderboard, setShowLeaderboard] = useState(false);
    const [lastResult, setLastResult] = useState<'WIN' | 'LOSS' | null>(null);
    const [opponentReaction, setOpponentReaction] = useState<string | null>(null);
    
    const socketId = useRef<string>(Math.random().toString(36).substring(7));

    useEffect(() => {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host === 'localhost:5173' ? 'localhost:8080' : window.location.host;
        const wsUrl = `${protocol}//${host}/ws?client_id=${socketId.current}&username=${username || 'Anonymous'}&mode=draw-survive`;
        
        const ws = new WebSocket(wsUrl);

        ws.onopen = () => {
            console.log("Draw & Survive WebSocket Connected");
            ws.send(JSON.stringify({ type: 'GET_LEADERBOARD' }));
        };

        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            console.log("Game Event:", data);

            switch (data.type) {
                case 'game-start':
                    setOpponent({ name: data.opponent, streak: data.opponent_streak });
                    setPhase('DRAWING');
                    setDrawTimer(20);
                    setOpponentData(null);
                    setPlayerData(null);
                    setOpponentReaction(null);
                    break;
                case 'message':
                    if (data.msg_type === 'draw_submit') {
                        setOpponentData(data.content);
                    }
                    break;
                case 'game-reaction':
                    setOpponentReaction(data.reaction);
                    break;
                case 'leaderboard':
                    setLeaderboard(data.data);
                    break;
                case 'stranger-disconnected':
                    if (phase === 'BATTLE' || phase === 'DRAWING' || phase === 'WAITING_FOR_OPPONENT') {
                        handleGameEnd('player'); // Auto-win
                    }
                    break;
            }
        };

        ws.onclose = () => console.log("Disconnected from game server");
        setSocket(ws);

        return () => ws.close();
    }, [username]);

    // Draw timer countdown
    useEffect(() => {
        if (phase === 'DRAWING' && drawTimer > 0) {
            const t = setInterval(() => setDrawTimer(v => v - 1), 1000);
            return () => clearInterval(t);
        }
    }, [phase, drawTimer]);

    const handleDrawSubmit = (data: FighterData) => {
        setPlayerData(data);
        if (socket) {
            socket.send(JSON.stringify({
                msg_type: 'draw_submit',
                content: data
            }));
        }
        setPhase('WAITING_FOR_OPPONENT');
    };

    useEffect(() => {
        if (playerData && opponentData && phase === 'WAITING_FOR_OPPONENT') {
            setPhase('BATTLE');
        }
    }, [playerData, opponentData, phase]);

    const handleGameEnd = (winner: 'player' | 'opponent') => {
        const win = winner === 'player';
        setLastResult(win ? 'WIN' : 'LOSS');
        setPhase('RESULTS');
        
        if (win) {
            setStreak(prev => prev + 1);
        } else {
            setStreak(0);
        }

        if (socket) {
            socket.send(JSON.stringify({
                type: 'GAME_RESULT',
                winner_id: win ? socketId.current : 'opponent' // The backend would use peer id if 'opponent'
            }));
            socket.send(JSON.stringify({ type: 'GET_LEADERBOARD' }));
        }
    };

    const sendReaction = (reaction: string) => {
        if (socket) {
            socket.send(JSON.stringify({
                type: 'GAME_REACTION',
                reaction
            }));
        }
    };

    const nextMatch = () => {
        setPhase('MATCHMAKING');
        if (socket) {
            socket.send(JSON.stringify({ type: 'user-skipped' })); // This triggers /next logic on backend
            // In our server.py implementation, /next or joining queue again handles it.
            // Let's send something to trigger matchmaking.
            socket.send(JSON.stringify({ content: '/next' }));
        }
    };

    const getStreakTitle = (s: number) => {
        if (s >= 12) return "Chaos Legend";
        if (s >= 8) return "Arena Beast";
        if (s >= 5) return "Doodle Destroyer";
        if (s >= 3) return "Sketch Fighter";
        return "Rookie";
    };

    return (
        <div className="flex h-[100dvh] w-full flex-col bg-black text-white font-sans selection:bg-vibrantBlue/30">
            {/* Header */}
            <header className="flex items-center justify-between p-4 border-b border-white/5 bg-black/50 backdrop-blur-xl z-50">
                <button onClick={onBack} className="flex items-center gap-2 px-4 py-2 rounded-2xl hover:bg-white/5 transition-all text-gray-400 hover:text-white">
                    <ArrowLeft size={20} />
                    <span className="font-bold">Exit</span>
                </button>
                
                <div className="flex items-center gap-4">
                    <div className="flex flex-col items-end">
                        <div className="flex items-center gap-1.5 text-vibrantBlue">
                            <Flame size={18} fill="currentColor" />
                            <span className="text-xl font-black italic tracking-tighter">{streak}</span>
                        </div>
                        <div className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">{getStreakTitle(streak)}</div>
                    </div>
                    <button 
                        onClick={() => setShowLeaderboard(!showLeaderboard)}
                        className={`p-3 rounded-2xl transition-all ${showLeaderboard ? 'bg-vibrantBlue text-white shadow-lg shadow-vibrantBlue/20' : 'bg-white/5 text-gray-400 hover:bg-white/10'}`}
                    >
                        <Trophy size={20} />
                    </button>
                </div>
            </header>

            <main className="flex-1 relative overflow-hidden flex flex-col">
                {phase === 'MATCHMAKING' && (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-radial-at-t from-vibrantBlue/10 to-transparent">
                        <div className="relative w-32 h-32 mb-8">
                            <div className="absolute inset-0 bg-vibrantBlue blur-3xl opacity-20 animate-pulse"></div>
                            <div className="relative w-full h-full rounded-full border-4 border-vibrantBlue/20 border-t-vibrantBlue animate-spin"></div>
                        </div>
                        <h2 className="text-4xl font-black tracking-tighter mb-4">SEARCHING FOR OPPONENT</h2>
                        <p className="text-gray-500 font-medium max-w-xs">Connecting to the Draw & Survive battle pool...</p>
                    </div>
                )}

                {phase === 'DRAWING' && (
                    <DrawingCanvas timer={drawTimer} onExport={handleDrawSubmit} />
                )}

                {phase === 'WAITING_FOR_OPPONENT' && (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 bg-neutral-900/50">
                        <div className="w-24 h-24 mb-6 rounded-3xl bg-vibrantBlue/10 border border-vibrantBlue/20 flex items-center justify-center">
                            <Loader2 className="w-10 h-10 text-vibrantBlue animate-spin" />
                        </div>
                        <h3 className="text-2xl font-black italic tracking-tight mb-2">WAITING FOR {opponent?.name.toUpperCase()}</h3>
                        <p className="text-gray-500 uppercase tracking-widest text-[10px] font-black">They are still drawing their fighter...</p>
                    </div>
                )}

                {phase === 'BATTLE' && playerData && opponentData && (
                    <BattleArena 
                        player={playerData} 
                        opponent={opponentData} 
                        opponentName={opponent?.name || 'Stranger'} 
                        onEnd={handleGameEnd} 
                    />
                )}

                {phase === 'RESULTS' && (
                    <div className={`flex-1 flex flex-col items-center justify-center p-8 relative overflow-hidden ${lastResult === 'WIN' ? 'bg-vibrantBlue/5' : 'bg-red-900/5'}`}>
                        {lastResult === 'WIN' && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 overflow-hidden">
                                <Trophy size={400} className="text-vibrantBlue -rotate-12 translate-x-12" />
                            </div>
                        )}
                        
                        <div className="relative z-10 flex flex-col items-center text-center">
                            <div className={`text-8xl font-black italic tracking-tighter mb-4 ${lastResult === 'WIN' ? 'text-vibrantBlue' : 'text-red-500'}`}>
                                {lastResult}
                            </div>
                            
                            {lastResult === 'WIN' && (
                                <div className="px-6 py-2 bg-vibrantBlue rounded-full text-white font-black text-sm mb-8 shadow-xl shadow-vibrantBlue/30 animate-bounce">
                                    NEW STREAK: {streak}!
                                </div>
                            )}

                            <div className="flex flex-col gap-4 w-full max-w-sm">
                                <div className="grid grid-cols-2 gap-3">
                                    <button onClick={() => sendReaction('😂')} className="p-6 rounded-3xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-4xl">😂</button>
                                    <button onClick={() => sendReaction('🔥')} className="p-6 rounded-3xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-4xl">🔥</button>
                                    <button onClick={() => sendReaction('🎨')} className="p-6 rounded-3xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-4xl">🎨</button>
                                    <button onClick={() => sendReaction('💀')} className="p-6 rounded-3xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-4xl">💀</button>
                                </div>

                                <button 
                                    onClick={nextMatch}
                                    className="w-full h-16 bg-white text-black font-black rounded-3xl text-xl hover:scale-105 transition-all shadow-xl"
                                >
                                    NEXT OPPONENT
                                </button>
                                
                                <button 
                                    onClick={onBack}
                                    className="w-full h-16 bg-white/5 text-white/60 font-black rounded-3xl text-sm border border-white/10 hover:bg-white/10 transition-all"
                                >
                                    EXIT TO HOME
                                </button>
                            </div>
                        </div>

                        {opponentReaction && (
                            <div className="absolute top-1/4 animate-bounce bg-white/10 backdrop-blur-xl border border-white/20 px-8 py-4 rounded-3xl">
                                <div className="text-xs text-white/60 uppercase font-black mb-2">{opponent?.name} reacted:</div>
                                <div className="text-6xl">{opponentReaction}</div>
                            </div>
                        )}
                    </div>
                )}
            </main>

            {/* Leaderboard Overlay */}
            {showLeaderboard && (
                <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-6">
                    <div className="w-full max-w-md bg-neutral-900 rounded-[3rem] border border-white/10 overflow-hidden shadow-2xl flex flex-col">
                        <div className="p-8 border-b border-white/5 bg-gradient-to-b from-vibrantBlue/20 to-transparent">
                            <div className="flex items-center justify-between mb-2">
                                <h1 className="text-3xl font-black italic tracking-tighter">LEADERBOARD</h1>
                                <Trophy className="text-vibrantBlue" size={32} />
                            </div>
                            <p className="text-xs font-bold text-white/40 uppercase tracking-widest">Global Win Streaks • Session Only</p>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto p-2">
                            {leaderboard.length > 0 ? leaderboard.map((item, i) => (
                                <div key={i} className={`flex items-center justify-between p-6 rounded-[2rem] transition-all ${i === 0 ? 'bg-vibrantBlue/10 border border-vibrantBlue/20' : ''}`}>
                                    <div className="flex items-center gap-4">
                                        <span className={`text-2xl font-black italic ${i < 3 ? 'text-vibrantBlue' : 'text-white/20'}`}>#{i + 1}</span>
                                        <div className="flex flex-col">
                                            <span className="font-bold text-lg">{item.username}</span>
                                            {i === 0 && <span className="text-[10px] uppercase font-black text-vibrantBlue tracking-widest">Current King</span>}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Flame size={16} className="text-orange-500" />
                                        <span className="text-2xl font-black italic">{item.streak}</span>
                                    </div>
                                </div>
                            )) : (
                                <div className="flex flex-col items-center justify-center py-20 text-white/20 italic">
                                    <LayoutGrid size={48} className="mb-4 opacity-10" />
                                    No records yet...
                                </div>
                            )}
                        </div>

                        <button 
                            onClick={() => setShowLeaderboard(false)}
                            className="m-6 h-14 bg-white text-black font-black rounded-2xl hover:scale-95 transition-all"
                        >
                            CLOSE
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
