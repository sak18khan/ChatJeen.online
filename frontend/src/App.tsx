import React, { useState, useEffect, useRef } from 'react';
import { Send, Users, LogOut, Settings, Power, MessageSquare, FastForward, Sun, Moon } from 'lucide-react';
import confetti from 'canvas-confetti';

type Message = {
    id: string;
    sender: 'me' | 'stranger' | 'system';
    text: string;
    timestamp?: string;
};

// Abstract Digital Berry Logo Component
const BerryLogo = ({ className = "w-6 h-6", glow = false, variant = 'berry_1' }: { className?: string, glow?: boolean, variant?: string }) => {

    // Set colors based on whether this is me or stranger later, but for now gradient is fine
    // Or we can assume berry_1 to berry_5 are SVG shapes.

    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={`${className} ${glow ? 'drop-shadow-[0_0_8px_rgba(0,123,255,0.6)]' : ''}`}
        >
            <defs>
                <linearGradient id="berryGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#007BFF" />
                    <stop offset="100%" stopColor="#0056b3" />
                </linearGradient>
            </defs>

            {variant === 'berry_1' && (
                <>
                    <path d="M12 11 L16 15" stroke="#007BFF" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M8 14 L12 11" stroke="#007BFF" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M12 3 L12 8 M12 3 L9 6 M12 3 L15 6" stroke="url(#berryGradient)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="12" cy="11" r="3.5" fill="url(#berryGradient)" />
                    <circle cx="8" cy="14" r="2.5" fill="url(#berryGradient)" />
                    <circle cx="16" cy="15" r="3" fill="url(#berryGradient)" />
                    <circle cx="10" cy="18" r="2" fill="url(#berryGradient)" />
                    <circle cx="14" cy="19" r="1.5" fill="url(#berryGradient)" />
                </>
            )}
            {variant === 'berry_2' && (
                <>
                    <path d="M12 8 L18 13 L12 18 L6 13 Z" fill="url(#berryGradient)" fillOpacity="0.2" stroke="url(#berryGradient)" strokeWidth="1.5" />
                    <circle cx="12" cy="13" r="2.5" fill="url(#berryGradient)" />
                    <path d="M12 2 L12 6 M12 2 L9 5" stroke="url(#berryGradient)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </>
            )}
            {variant === 'berry_3' && (
                <>
                    <rect x="7" y="10" width="10" height="9" rx="3" fill="url(#berryGradient)" />
                    <path d="M12 2 C9 5 15 7 12 10" stroke="url(#berryGradient)" strokeWidth="2" strokeLinecap="round" fill="none" />
                    <circle cx="12" cy="14.5" r="1.5" fill="#000" />
                </>
            )}
            {variant === 'berry_4' && (
                <>
                    <path d="M12 4 L14 8 L12 10 L10 8 Z" fill="url(#berryGradient)" />
                    <path d="M12 11 L16 18 L8 18 Z" fill="url(#berryGradient)" />
                    <circle cx="12" cy="15" r="1.5" fill="#000" />
                </>
            )}
            {variant === 'berry_5' && (
                <>
                    <circle cx="9" cy="13" r="3" fill="url(#berryGradient)" />
                    <circle cx="15" cy="13" r="3" fill="url(#berryGradient)" />
                    <circle cx="12" cy="17" r="3" fill="url(#berryGradient)" />
                    <path d="M12 2 C10 6 14 8 12 11" stroke="url(#berryGradient)" strokeWidth="2" strokeLinecap="round" fill="none" />
                </>
            )}
        </svg>
    )
};

export default function App() {
    const [screen, setScreen] = useState<'PREFLIGHT' | 'CHAT'>('PREFLIGHT');
    const [username, setUsername] = useState('');
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputMessage, setInputMessage] = useState('');
    const [status, setStatus] = useState<'IDLE' | 'SEARCHING' | 'MATCHED'>('IDLE');
    const [myBerry, setMyBerry] = useState<string>('berry_1');
    const [strangerBerry, setStrangerBerry] = useState<string>('berry_2');
    const [disconnectClicks, setDisconnectClicks] = useState(0);
    const [chatTime, setChatTime] = useState(0);
    const [showMilestoneToast, setShowMilestoneToast] = useState(false);
    const [partnerUsername, setPartnerUsername] = useState<string>('Someone');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const wsRef = useRef<WebSocket | null>(null);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const triggerMilestone = () => {
        playSound('MILESTONE_REACHED');
        setShowMilestoneToast(true);

        // Trigger Confetti Burst
        confetti({
            particleCount: 150,
            spread: 100,
            origin: { x: 0.5, y: 0.5 },
            colors: ['#007BFF', '#00FFFF'],
            disableForReducedMotion: true,
            zIndex: 100
        });

        setTimeout(() => {
            setShowMilestoneToast(false);
        }, 3000); // Hide toast after 3s
    };

    const toSentenceCase = (str: string) => {
        if (!str) return str;
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    };

    // Audio synthesizer for UI sounds
    const playSound = (type: 'MATCH_FOUND' | 'STRANGER_DISCONNECTED' | 'SERVER_ERROR' | 'MILESTONE_REACHED') => {
        if (document.hidden) return; // Prevent fatigue when tab is in background

        const Ctx = window.AudioContext || (window as any).webkitAudioContext;
        if (!Ctx) return;
        const ctx = new Ctx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.connect(gain);
        gain.connect(ctx.destination);
        const now = ctx.currentTime;

        if (type === 'MATCH_FOUND') {
            // Warm upward chime
            osc.type = 'sine';
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.setValueAtTime(554.37, now + 0.1);
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(0.5, now + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
            osc.start(now);
            osc.stop(now + 0.5);
        } else if (type === 'STRANGER_DISCONNECTED') {
            // Muted downward thump
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.exponentialRampToValueAtTime(100, now + 0.2);
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(0.3, now + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
            osc.start(now);
            osc.stop(now + 0.4);
        } else if (type === 'SERVER_ERROR') {
            // Double-tap beep
            osc.type = 'square';
            osc.frequency.setValueAtTime(400, now);
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(0.2, now + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
            gain.gain.setValueAtTime(0, now + 0.15);
            gain.gain.linearRampToValueAtTime(0.2, now + 0.17);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
            osc.start(now);
            osc.stop(now + 0.3);
        } else if (type === 'MILESTONE_REACHED') {
            // High-quality success chime
            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, now);
            osc.frequency.setValueAtTime(1108.73, now + 0.15); // A5 to C#6
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(0.4, now + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.1, now + 0.15);
            gain.gain.linearRampToValueAtTime(0.4, now + 0.2);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
            osc.start(now);
            osc.stop(now + 0.5);
        }
        setTimeout(() => ctx.close(), 1000);
    };

    // Auto-scroll to bottom whenever messages change
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };
    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Timer Logic
    useEffect(() => {
        if (status === 'MATCHED') {
            setChatTime(0);
            timerRef.current = setInterval(() => {
                setChatTime(prev => prev + 1);
            }, 1000);
        } else {
            if (timerRef.current) clearInterval(timerRef.current);
            setChatTime(0);
            setShowMilestoneToast(false);
        }
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [status]);

    // Client timer has been migrated to the server-side `milestone` event.

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    const connectWebSocket = () => {
        if (wsRef.current) return;

        // Connect to backend WebSocket with username
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host;
        const userLang = navigator.language.split('-')[0] || 'en';
        const wsUrl = `${protocol}//${host}/ws?username=${encodeURIComponent(username || 'Someone')}&lang=${encodeURIComponent(userLang)}`;
        const ws = new WebSocket(wsUrl);

        ws.onopen = () => {
            setStatus('SEARCHING');
            setMessages([]);
        };

        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            if (data.type === 'system') {
                let text = data.content;

                // Keep the header notification synced with the Sentence Case name logic
                if (text.includes('Connected to') && data.peer_username) {
                    text = `Connected to ${toSentenceCase(data.peer_username)}! Say hi!`;
                }

                setMessages(prev => [...prev, { id: Date.now().toString() + Math.random(), sender: 'system', text }]);

                if (text.includes('Connected to') || text.includes('Say hi')) {
                    setStatus('MATCHED');
                    playSound('MATCH_FOUND');
                    if (data.your_berry) setMyBerry(data.your_berry);
                    if (data.peer_berry) setStrangerBerry(data.peer_berry);
                    if (data.peer_username) setPartnerUsername(toSentenceCase(data.peer_username));
                } else if (text.includes('Searching') || text.includes('disconnected')) {
                    setStatus('SEARCHING');
                    setMessages([]); // Immediately clear the chat
                    setPartnerUsername('Someone');
                    if (text.includes('disconnected')) {
                        playSound('STRANGER_DISCONNECTED');
                    }
                }
            } else if (data.type === 'milestone') {
                triggerMilestone();
            } else if (data.type === 'message') {
                const now = new Date();
                const timestamp = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
                setMessages(prev => [...prev, { id: Date.now().toString() + Math.random(), sender: 'stranger', text: data.content, timestamp }]);
            } else if (data.type === 'session_end') {
                setScreen('PREFLIGHT');
                setUsername('');
                setMessages([]);
                setStatus('IDLE');
                if (wsRef.current) {
                    wsRef.current.close();
                }
            }
        };

        ws.onclose = () => {
            setStatus('IDLE');
            playSound('SERVER_ERROR');
            setMessages(prev => [...prev, { id: Date.now().toString(), sender: 'system', text: 'Disconnected from server.' }]);
            wsRef.current = null;
        };

        wsRef.current = ws;
    };

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputMessage.trim() || status !== 'MATCHED' || !wsRef.current) return;

        const now = new Date();
        const timestamp = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

        wsRef.current.send(JSON.stringify({ content: inputMessage }));
        setMessages(prev => [...prev, { id: Date.now().toString() + Math.random(), sender: 'me', text: inputMessage, timestamp }]);
        setInputMessage('');
    };

    const startSearching = () => {
        connectWebSocket();
    };

    const skipStranger = () => {
        if (wsRef.current && status === 'MATCHED') {
            wsRef.current.send(JSON.stringify({ content: '/next' }));
            setStatus('SEARCHING');
        }
    };

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (wsRef.current) {
                wsRef.current.close();
            }
        };
    }, []);

    if (screen === 'PREFLIGHT') {
        return (
            <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-white dark:bg-[#0a0a0a] text-slate-900 dark:text-slate-100 font-sans antialiased flex flex-col">

                {/* ── Navigation Bar ── */}
                <header className="w-full h-16 sm:h-20 flex items-center justify-between px-6 sm:px-10 z-30 shrink-0">
                    <div className="flex items-center gap-2.5">
                        <MessageSquare className="w-7 h-7 text-black dark:text-white" />
                        <span className="text-xl font-bold tracking-tight text-black dark:text-white">ChatJeen</span>
                    </div>
                    <button
                        onClick={() => document.documentElement.classList.toggle('dark')}
                        className="p-2.5 rounded-full bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-white/20 transition-colors"
                        aria-label="Toggle theme"
                    >
                        <Sun size={18} className="hidden dark:block" />
                        <Moon size={18} className="block dark:hidden" />
                    </button>
                </header>

                {/* ── Hero Section ── */}
                <main className="flex-1 flex flex-col items-center justify-center px-6 text-center pb-24">
                    <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tighter text-black dark:text-white leading-[1.05] mb-6">
                        Chat with Strangers<br />Instantly.
                    </h1>

                    <p className="text-lg sm:text-xl text-gray-500 dark:text-gray-400 mb-14 max-w-lg font-medium">
                        No registration required. 100% Anonymous.
                    </p>

                    <button
                        id="start-text-chat"
                        onClick={() => {
                            setScreen('CHAT');
                            connectWebSocket();
                        }}
                        className="group relative inline-flex items-center justify-center gap-3 px-10 py-5 sm:px-14 sm:py-6 text-xl sm:text-2xl font-bold text-white bg-black dark:text-black dark:bg-white rounded-full shadow-[0_8px_30px_rgba(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgba(255,255,255,0.12)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.25)] dark:hover:shadow-[0_12px_40px_rgba(255,255,255,0.25)] active:scale-[0.97] transition-all duration-300"
                    >
                        Start Text Chat
                        <FastForward className="w-6 h-6 sm:w-7 sm:h-7 group-hover:translate-x-1 transition-transform duration-300" />
                    </button>
                </main>
            </div>
        );
    }


    return (
        <div className="flex flex-col h-screen w-full overflow-x-hidden bg-black text-[#F2F2F7] font-sans antialiased selection:bg-[#0A84FF]/30 transition-colors duration-300">
            {/* Header / Navigation Bar */}
            <header className="h-14 sm:h-16 flex items-center justify-between px-4 sm:px-6 bg-[#111111]/80 backdrop-blur-xl border-b border-white/5 shadow-sm z-30 sticky top-0 transition-all duration-300">
                <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center">
                        <MessageSquare className="w-7 h-7 text-vibrantBlue" />
                    </div>
                    <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-white">ChatJeen</h1>
                    <div className="flex items-center gap-2 bg-black/40 px-2.5 py-1 rounded-full border border-white/5">
                        <span
                            className={`w-2 h-2 rounded-full transition-colors duration-300 flex-shrink-0 ${status === 'MATCHED' ? 'bg-[#22C55E] animate-pulse' : 'bg-[#EF4444]'}`}
                            title={`Status: ${status}`}
                        />
                        {status === 'MATCHED' && (
                            <span className="text-vibrantBlue font-mono text-[13px] font-bold tracking-widest">{formatTime(chatTime)}</span>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-1 sm:gap-2">
                    <button className="p-2 sm:p-2.5 text-[#8E8E93] hover:text-white hover:bg-white/10 rounded-full transition-colors active:scale-95" title="Settings">
                        <Settings size={20} />
                    </button>
                </div>
            </header>

            {/* Milestone Toast Notification */}
            {showMilestoneToast && (
                <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-fadeSlideDown pointer-events-none">
                    <div className="bg-white/10 backdrop-blur-2xl border border-white/20 text-white px-6 py-3.5 rounded-2xl shadow-[0_10px_40px_rgba(0,123,255,0.4)] flex items-center gap-3 relative overflow-hidden">
                        {/* Shimmer effect */}
                        <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12" />
                        <span className="text-xl">✨</span>
                        <p className="font-semibold tracking-wide text-[15px]">
                            <span className="text-[#00FFFF]">You've survived 300 seconds of the void.</span> Keep going. 🌑
                        </p>
                    </div>
                </div>
            )}

            {/* Main Chat Area */}
            <main className="flex-1 relative overflow-hidden flex flex-col items-center w-full bg-black">
                {/* Messages Container */}
                <div className="flex-1 overflow-y-auto w-full max-w-3xl px-4 sm:px-6 py-6 custom-scrollbar space-y-6">
                    {messages.map((msg) => {
                        if (msg.sender === 'system') {
                            return (
                                <div key={msg.id} className="flex flex-col items-center animate-fadeSlideUp">
                                    <div className="bg-[#111] text-gray-400 text-[11px] font-semibold tracking-wider uppercase px-4 py-1.5 rounded-full mt-4 mb-2 border border-white/5">
                                        {msg.text}
                                    </div>
                                </div>
                            );
                        }

                        const isMe = msg.sender === 'me';
                        const berryType = isMe ? myBerry : strangerBerry;
                        const NameColor = isMe ? 'text-[#007BFF]' : 'text-[#A855F7]';
                        const NameLabel = isMe ? username || 'You' : partnerUsername;

                        return (
                            <div key={msg.id} className={`flex flex-row w-full animate-fadeSlideUp gap-3 items-end group ${isMe ? 'justify-end' : 'justify-start'}`}>
                                {/* Stranger Avatar */}
                                {!isMe && (
                                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#111] flex items-center justify-center border border-white/5 overflow-hidden">
                                        <BerryLogo variant={berryType} className="w-5 h-5" glow={false} />
                                    </div>
                                )}

                                {/* Message Content */}
                                <div className={`flex flex-col max-w-[75%] ${isMe ? 'items-end' : 'items-start'}`}>
                                    <span className={`text-[12px] font-bold mb-1 px-1 ${NameColor} ${isMe ? 'text-right' : 'text-left'}`}>{NameLabel}</span>
                                    <div className={`relative px-4 py-3 flex flex-col ${isMe
                                        ? 'bg-[#007BFF] text-white rounded-[18px] rounded-br-[4px]'
                                        : 'bg-[#A855F7] text-white rounded-[18px] rounded-bl-[4px]'
                                        }`}>
                                        <p className="text-[15px] sm:text-[16px] leading-[1.5] whitespace-pre-wrap font-medium">{msg.text}</p>
                                        {msg.timestamp && (
                                            <span className={`text-[11px] font-medium opacity-50 mt-1 ${isMe ? 'text-right' : 'text-left'}`}>
                                                {msg.timestamp}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* My Avatar */}
                                {isMe && (
                                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#111] flex items-center justify-center border border-white/5 overflow-hidden shadow-[0_0_8px_rgba(0,123,255,0.4)]">
                                        <BerryLogo variant={berryType} className="w-5 h-5" glow={true} />
                                    </div>
                                )}
                            </div>
                        );
                    })}
                    <div ref={messagesEndRef} className="h-2" />
                </div>



                {/* Searching Overlay */}
                {status === 'SEARCHING' && (
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-xl flex flex-col items-center justify-center z-20">
                        <div className="relative w-28 h-28 mb-8 flex items-center justify-center">
                            <div className="absolute inset-0 rounded-full border border-vibrantBlue/30 bg-vibrantBlue/10 animate-pulseSearch"></div>
                            <div className="absolute inset-2 bg-[#111]/80 backdrop-blur-md border border-white/10 rounded-full flex items-center justify-center shadow-2xl">
                                <Users className="text-vibrantBlue" size={36} />
                            </div>
                        </div>
                        <h2 className="text-2xl font-semibold mb-2 text-white">Searching for Someone...</h2>
                        <p className="text-gray-400 text-[15px] mb-10 text-center px-6">Looking for someone to chat with...</p>
                        <button
                            onClick={() => {
                                if (wsRef.current) wsRef.current.close();
                            }}
                            className="px-8 py-3.5 bg-[#111] hover:bg-[#1a1a1a] border border-white/10 text-white rounded-full transition-all duration-200 active:scale-95 text-[15px] font-medium shadow-lg"
                        >
                            Cancel Search
                        </button>
                    </div>
                )}

                {/* Idle State / Intro */}
                {status === 'IDLE' && messages.length === 0 && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center z-10 bg-black">
                        <div className="w-24 h-24 bg-gradient-to-b from-[#111] to-black rounded-[28px] border border-white/10 flex items-center justify-center mb-8 shadow-2xl shadow-vibrantBlue/10">
                            <BerryLogo className="w-16 h-16" glow={true} />
                        </div>
                        <h2 className="text-3xl sm:text-4xl font-bold mb-4 tracking-tight text-white">ChatJeen</h2>
                        <p className="text-gray-400 text-[15px] sm:text-[17px] max-w-sm mb-12 leading-relaxed">
                            A fast, minimal, and secure way to chat.
                        </p>
                        <button
                            onClick={startSearching}
                            className="w-full max-w-[280px] py-4 bg-vibrantBlue hover:bg-[#0056b3] text-white rounded-2xl font-semibold text-[17px] shadow-[0_8px_16px_rgba(0,123,255,0.25)] transition-all duration-300 active:scale-95 flex items-center justify-center gap-3"
                        >
                            <Users size={22} />
                            Start Chatting
                        </button>
                    </div>
                )}
            </main>

            {/* Input Area + Disconnect */}
            <footer className={`bg-transparent p-3 sm:p-5 w-full max-w-3xl mx-auto flex items-center transition-all duration-300 z-30 ${status === 'MATCHED' ? 'opacity-100 translate-y-0' : 'opacity-50 pointer-events-none translate-y-4'}`}>

                {/* Disconnect Button (Double Tap) */}
                {status === 'MATCHED' && (
                    <div className="relative mr-[5px] flex-shrink-0">
                        <button
                            onClick={() => {
                                if (disconnectClicks === 1) {
                                    setDisconnectClicks(0);
                                    if (wsRef.current?.readyState === WebSocket.OPEN) {
                                        playSound('STRANGER_DISCONNECTED');
                                        wsRef.current.send(JSON.stringify({ type: 'DISCONNECT_USER' }));
                                    }
                                } else {
                                    setDisconnectClicks(1);
                                    setTimeout(() => setDisconnectClicks(0), 3000); // reset after 3s
                                }
                            }}
                            className={`w-[45px] h-[45px] sm:w-[50px] sm:h-[50px] rounded-full flex items-center justify-center transition-all duration-300 border ${disconnectClicks === 1
                                ? 'bg-red-500/20 border-red-500 text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)]'
                                : 'bg-[#111] border-vibrantBlue text-white/90 shadow-[0_0_10px_rgba(0,123,255,0.4)] animate-pulse hover:bg-black hover:shadow-[0_0_15px_rgba(0,123,255,0.7)]'
                                }`}
                        >
                            <Power size={18} />
                        </button>
                        {disconnectClicks === 1 && (
                            <div className="absolute -top-10 left-1/2 -translate-x-1/2 text-[11px] font-semibold text-red-400 whitespace-nowrap animate-pulse bg-black/80 px-2 py-1 rounded-md border border-red-500/30">
                                Tap again exit
                            </div>
                        )}
                    </div>
                )}

                <form onSubmit={handleSend} className="w-full relative flex-1">
                    <div className="w-full bg-[#111] border border-vibrantBlue/50 rounded-[25px] flex items-center shadow-[0_0_8px_rgba(0,123,255,0.2)] focus-within:border-vibrantBlue focus-within:shadow-[0_0_15px_rgba(0,123,255,0.4)] transition-all duration-300">
                        <button
                            type="button"
                            onClick={skipStranger}
                            disabled={status !== 'MATCHED'}
                            className={`flex-shrink-0 h-[50px] w-[50px] rounded-full flex items-center justify-center transition-colors duration-300 ${inputMessage.trim() ? 'text-vibrantBlue' : 'text-vibrantBlue/60 hover:text-vibrantBlue'}`}
                            title="Skip (Esc)"
                        >
                            <LogOut size={22} className="rotate-180" />
                        </button>

                        <input
                            type="text"
                            value={inputMessage}
                            onChange={(e) => setInputMessage(e.target.value)}
                            disabled={status !== 'MATCHED'}
                            placeholder="iMessage"
                            className="flex-1 bg-transparent text-white placeholder-vibrantBlue/50 px-1 py-0 h-[50px] focus:outline-none leading-[50px] text-[16px]"
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleSend(e);
                                }
                            }}
                        />

                        <button
                            type="submit"
                            disabled={!inputMessage.trim() || status !== 'MATCHED'}
                            className={`flex-shrink-0 h-[50px] w-[50px] rounded-full flex items-center justify-center transition-colors duration-300 ${inputMessage.trim() ? 'text-vibrantBlue' : 'text-gray-500'}`}
                        >
                            <Send size={22} className={inputMessage.trim() ? "translate-x-0.5 -translate-y-0.5 transition-transform" : "transition-transform"} />
                        </button>
                    </div>
                </form>
            </footer>
        </div>
    );
}
