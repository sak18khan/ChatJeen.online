import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Users, MessageSquare, Sun, Moon, CheckCheck, Check } from 'lucide-react';

const MediaPicker = lazy(() => import('./MediaPicker'));

const RANDOM_FACTS = [
    "A single bolt of lightning contains enough energy to toast 100,000 slices of bread.",
    "Honey never spoils. Archaeologists have found 3,000-year-old honey that's still edible.",
    "Octopuses have three hearts and blue blood.",
    "Bananas are berries, but strawberries aren't.",
    "A day on Venus is longer than a year on Venus.",
    "The heart of a shrimp is located in its head.",
    "Sloths can hold their breath longer than dolphins can.",
    "It's impossible to hum while holding your nose.",
    "Wombat poop is cube-shaped.",
    "The world's oldest piece of chewing gum is over 9,000 years old."
];

type Message = {
    id: string;
    sender: 'me' | 'stranger' | 'system';
    text: string;
    timestamp?: string;
    status?: 'sent' | 'read';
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

// Removed SEO_PAGES as they belong to App.tsx

const MessageBubble = React.memo(({ msg, partnerUsername, myUsername }: { msg: Message, partnerUsername: string, myUsername: string }) => {
    if (msg.sender === 'system') {
        const isLeave = msg.text.toLowerCase().includes('disconnected') || msg.text.toLowerCase().includes('left');
        return (
            <div className="flex flex-col items-start animate-fadeSlideUp w-full my-2">
                <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-[13px] font-medium px-2 py-1">
                    {isLeave && <span className="w-2 h-2 rounded-full bg-[#E0665B] flex-shrink-0" />}
                    {isLeave ? 'Partner has left the chat.' : msg.text}
                </div>
            </div>
        );
    }

    const isMe = msg.sender === 'me';
    const bubbleColor = isMe ? 'bg-[#007BFF]' : 'bg-gray-200 dark:bg-[#2A2A2A] text-black dark:text-white';
    const textColor = isMe ? 'text-white' : '';
    const senderName = isMe ? (myUsername || 'You') : partnerUsername;

    return (
        <div className={`flex flex-col w-full animate-fadeSlideUp gap-1 group ${isMe ? 'items-end' : 'items-start'}`}>
            <div className="flex items-center gap-1.5 px-2">
                <span className={`text-[12px] font-medium ${isMe ? 'text-[#007BFF]' : 'text-gray-500 dark:text-gray-400'}`}>
                    {senderName}
                </span>
            </div>

            {/* Messages Container */}
            <div className={`flex items-end gap-2 ${isMe ? 'flex-row' : 'flex-row-reverse'}`}>
                {isMe && msg.status && (
                    <div className="flex-shrink-0 mb-1">
                        {msg.status === 'read' ? (
                            <CheckCheck size={16} className="text-[#4ADE80]" />
                        ) : (
                            <Check size={16} className="text-[#007BFF]/60" />
                        )}
                    </div>
                )}
                <div className={`relative px-5 py-3 flex flex-col ${bubbleColor} ${textColor} ${isMe ? 'rounded-[20px] rounded-br-[4px]' : 'rounded-[20px] rounded-bl-[4px]'}`}>
                    <p className="text-[15px] sm:text-[16px] leading-[1.4] whitespace-pre-wrap font-medium">{msg.text}</p>
                </div>
            </div>
        </div>
    );
});

export default function ChatView({ onBack, currentPath, username, interests = [] }: { onBack: () => void, currentPath: string, username: string, interests?: string[] }) {

    const [messages, setMessages] = useState<Message[]>([]);
    const [inputMessage, setInputMessage] = useState('');
    const [status, setStatus] = useState<'IDLE' | 'SEARCHING' | 'MATCHED'>('IDLE');

    const [chatTime, setChatTime] = useState(0);
    const [showMilestoneToast, setShowMilestoneToast] = useState(false);
    const [partnerStatus, setPartnerStatus] = useState<'online' | 'offline' | 'typing'>('online');
    const [partnerUsername, setPartnerUsername] = useState<string>('Stranger');
    const [currentFactIndex, setCurrentFactIndex] = useState(0);
    const [typingTimeout, setTypingTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);

    // New enhancement states
    const [isStrangerDisconnected, setIsStrangerDisconnected] = useState(false);
    const [showDisconnectModal, setShowDisconnectModal] = useState(false);
    const [socketStatus, setSocketStatus] = useState<'connected' | 'connecting' | 'disconnected'>('connecting');
    const [showIcebreakers, setShowIcebreakers] = useState(true);
    const [showMissions, setShowMissions] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const wsRef = useRef<WebSocket | null>(null);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const triggerMilestone = async () => {
        playSound('MILESTONE_REACHED');
        setShowMilestoneToast(true);

        // Trigger Confetti Burst
        try {
            const confetti = (await import('canvas-confetti')).default;
            confetti({
                particleCount: 150,
                spread: 100,
                origin: { x: 0.5, y: 0.5 },
                colors: ['#007BFF', '#00FFFF'],
                disableForReducedMotion: true,
                zIndex: 100
            });
        } catch (e) {
            console.error("Failed to load confetti modules", e);
        }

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

    // Handle Direct Load & Back Button Navigation
    useEffect(() => {
        if (!wsRef.current) {
            connectWebSocket();
        }

        const handlePopState = () => {
            const path = window.location.pathname;

            if (path !== '/randomchat') {
                if (wsRef.current) wsRef.current.close();
                onBack();
            }
        };

        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

    // Update SEO headers based on currentPath (inherited logic slightly modified for Chat context)
    useEffect(() => {
        document.title = "ChatJeen – Random Chat with Strangers | Anonymous Chat No Signup";
        document.querySelector('meta[name="description"]')?.setAttribute('content', "ChatJeen lets you instantly chat with random strangers online. No signup, no login, and completely anonymous. Start random text chat with people from around the world in seconds.");
    }, [currentPath]);

    // Fact Cycling Logic
    useEffect(() => {
        let interval: ReturnType<typeof setInterval>;
        if (status === 'SEARCHING') {
            interval = setInterval(() => {
                setCurrentFactIndex(prev => (prev + 1) % RANDOM_FACTS.length);
            }, 5000);
        }
        return () => clearInterval(interval);
    }, [status]);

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
        const interestsParam = interests.length > 0 ? `&interests=${encodeURIComponent(interests.join(','))}` : '';
        const wsUrl = `${protocol}//${host}/ws?username=${encodeURIComponent(username || 'Someone')}&lang=${encodeURIComponent(userLang)}${interestsParam}`;
        const ws = new WebSocket(wsUrl);

        ws.onopen = () => {
            setStatus('SEARCHING');
            setMessages([]);
            setPartnerStatus('online');
            setSocketStatus('connected');
            setIsStrangerDisconnected(false);
            setShowIcebreakers(true);
        };

        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            if (data.type === 'system') {
                let text = data.content;

                // Keep the header notification synced with the Sentence Case name logic
                if (text.includes('Connected to') && data.peer_username) {
                    text = `Connected to ${toSentenceCase(data.peer_username)}! Say hi!`;
                    setPartnerUsername(toSentenceCase(data.peer_username));
                }

                setMessages(prev => [...prev, { id: Date.now().toString() + Math.random(), sender: 'system', text }]);

                if (text.includes('Connected to') || text.includes('Say hi')) {
                    setStatus('MATCHED');
                    setIsStrangerDisconnected(false);
                    setShowDisconnectModal(false);
                    playSound('MATCH_FOUND');
                    setMessages([]); // Immediately clear the chat
                } else if (text.includes('Searching')) {
                    setStatus('SEARCHING');
                    setMessages([]); // Immediately clear the chat
                } else if (text.includes('disconnected')) {
                    // Real-time disconnect handling
                    setIsStrangerDisconnected(true);
                    setShowDisconnectModal(true);
                    playSound('STRANGER_DISCONNECTED');
                }
            } else if (data.type === 'milestone') {
                triggerMilestone();
            } else if (data.type === 'stranger-disconnected') {
                setIsStrangerDisconnected(true);
                setShowDisconnectModal(true);
                playSound('STRANGER_DISCONNECTED');
                setMessages(prev => [...prev, { id: Date.now().toString(), sender: 'system', text: 'Stranger has disconnected.' }]);
            } else if (data.type === 'message') {
                const now = new Date();
                const timestamp = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

                setMessages(prev => [...prev, { id: Date.now().toString() + Math.random(), sender: 'stranger', text: data.content, timestamp }]);
            } else if (data.type === 'session_end') {
                setMessages([]);
                setStatus('IDLE');
                if (wsRef.current) {
                    wsRef.current.close();
                }
                onBack(); // go to home via App control
            }
        };

        ws.onclose = () => {
            setStatus('IDLE');
            setSocketStatus('disconnected');
            playSound('SERVER_ERROR');
            setMessages(prev => [...prev, { id: Date.now().toString(), sender: 'system', text: 'Disconnected from server.' }]);
            wsRef.current = null;
        };

        ws.onerror = () => {
        };

        wsRef.current = ws;
    };

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputMessage.trim() || status !== 'MATCHED' || !wsRef.current) return;

        const now = new Date();
        const timestamp = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

        wsRef.current?.send(JSON.stringify({ content: inputMessage }));
        setMessages(prev => [...prev, { id: Date.now().toString() + Math.random(), sender: 'me', text: inputMessage, timestamp, status: 'sent' }]);
        setInputMessage('');
        setShowIcebreakers(false);

        // Send the real typing stopped event right away to cancel any pending typing status
        wsRef.current?.send(JSON.stringify({ msg_type: 'typing_stopped', content: '' }));
        if (typingTimeout) {
            clearTimeout(typingTimeout);
        }

        // Mock read receipt only
        setTimeout(() => {
            setMessages(prev => prev.map(m => m.sender === 'me' && m.status === 'sent' ? { ...m, status: 'read' } : m));
        }, 1500);
    };

    const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
        setInputMessage(e.target.value);
        if (status !== 'MATCHED' || !wsRef.current) return;

        wsRef.current.send(JSON.stringify({ msg_type: 'typing', content: '' }));

        if (typingTimeout) {
            clearTimeout(typingTimeout);
        }

        const timeout = setTimeout(() => {
            if (wsRef.current) {
                wsRef.current.send(JSON.stringify({ msg_type: 'typing_stopped', content: '' }));
            }
        }, 2000);
        setTypingTimeout(timeout);
    };

    const startSearching = () => {
        connectWebSocket();
    };

    const skipStranger = () => {
        if (wsRef.current && (status === 'MATCHED' || isStrangerDisconnected)) {
            if (status === 'MATCHED') {
                wsRef.current.send(JSON.stringify({ type: 'user-skipped' }));
            }
            wsRef.current.send(JSON.stringify({ content: '/next' }));
            setStatus('SEARCHING');
            setIsStrangerDisconnected(false);
            setShowDisconnectModal(false);
        }
    };

    const handleReport = () => {
        if (wsRef.current && status === 'MATCHED') {
            wsRef.current.send(JSON.stringify({ type: 'REPORT_USER' }));
            skipStranger();
        }
    };

    // Keyboard shortcut for Esc
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && status === 'MATCHED') {
                skipStranger();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [status]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (wsRef.current) {
                wsRef.current.close();
            }
        };
    }, []);

    // Render logic skips PREFLIGHT and SEO, straight to CHAT
    return (
        <div className="flex flex-col h-[100dvh] w-full overflow-x-hidden bg-white dark:bg-black text-slate-900 dark:text-[#F2F2F7] font-sans antialiased selection:bg-[#0A84FF]/30 transition-colors duration-300">
            {/* Header / Navigation Bar */}
            <header className="h-14 sm:h-16 flex items-center justify-between px-4 sm:px-6 bg-gray-50/90 dark:bg-[#111111]/80 backdrop-blur-xl border-b border-black/5 dark:border-white/5 shadow-sm z-30 sticky top-0 transition-all duration-300">
                <div className="flex items-center gap-3">
                    <div
                        className="flex items-center gap-3 cursor-pointer group"
                        onClick={() => {
                            if (wsRef.current) wsRef.current.close();
                            onBack();
                        }}
                    >
                        <div className="flex items-center justify-center group-hover:scale-105 transition-transform">
                            <MessageSquare className="w-7 h-7 text-vibrantBlue" />
                        </div>
                        <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-black dark:text-white group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors">ChatJeen</h1>
                    </div>
                    <div className="flex items-center gap-2 bg-gray-200/50 dark:bg-black/40 px-2.5 py-1 rounded-full border border-black/5 dark:border-white/5">
                        <span
                            className={`w-2 h-2 rounded-full transition-colors duration-300 flex-shrink-0 ${socketStatus === 'connected' ? 'bg-[#22C55E] animate-pulse' :
                                socketStatus === 'connecting' ? 'bg-[#EAB308]' : 'bg-[#EF4444]'
                                }`}
                            title={`Socket: ${socketStatus}`}
                        />
                        <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                            {socketStatus === 'connected' ? 'Connected' :
                                socketStatus === 'connecting' ? 'Connecting...' : 'Disconnected'}
                        </span>
                        {status === 'MATCHED' && !isStrangerDisconnected && (
                            <span className="text-vibrantBlue font-mono text-[13px] font-bold tracking-widest ml-1 border-l border-black/10 dark:border-white/10 pl-2">{formatTime(chatTime)}</span>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-1 sm:gap-2">
                    {status === 'MATCHED' && !isStrangerDisconnected && (
                        <button
                            onClick={() => setShowMissions(!showMissions)}
                            className={`p-2.5 rounded-full transition-colors ${showMissions ? 'bg-vibrantBlue text-white shadow-lg shadow-vibrantBlue/20' : 'bg-gray-200/50 dark:bg-white/10 text-gray-700 dark:text-gray-300 hover:bg-gray-300/50 dark:hover:bg-white/20'}`}
                            title="Missions"
                        >
                            <CheckCheck size={20} />
                        </button>
                    )}
                    <button
                        onClick={() => document.documentElement.classList.toggle('dark')}
                        className="p-2.5 rounded-full bg-gray-200/50 dark:bg-white/10 text-gray-700 dark:text-gray-300 hover:bg-gray-300/50 dark:hover:bg-white/20 transition-colors"
                        aria-label="Toggle theme"
                    >
                        <Sun size={20} className="hidden dark:block" />
                        <Moon size={20} className="block dark:hidden" />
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
            <main className="flex-1 relative overflow-hidden flex flex-col items-center w-full bg-white dark:bg-black">
                {/* Messages Container */}
                <div className="flex-1 overflow-y-auto w-full max-w-3xl px-4 sm:px-6 py-6 custom-scrollbar space-y-6">
                    {messages.map((msg) => (
                        <MessageBubble key={msg.id} msg={msg} partnerUsername={partnerUsername} myUsername={username} />
                    ))}
                    <div ref={messagesEndRef} className="h-2" />

                    {/* Typing indicator */}
                    {status === 'MATCHED' && partnerStatus === 'typing' && !isStrangerDisconnected && (
                        <div className="flex w-full animate-fadeSlideUp mt-2 ml-2">
                            <span className="text-gray-400 text-sm italic">{partnerUsername} is typing...</span>
                        </div>
                    )}

                    {/* Missions Panel */}
                    {status === 'MATCHED' && showMissions && !isStrangerDisconnected && (
                        <div className="w-full animate-fadeSlideUp mt-4 bg-vibrantBlue/5 border border-vibrantBlue/20 rounded-2xl p-4">
                            <h3 className="text-vibrantBlue font-bold text-xs uppercase tracking-widest mb-2">Conversation Missions</h3>
                            <ul className="space-y-2">
                                <li className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                                    <div className="w-4 h-4 rounded-full border border-vibrantBlue flex-shrink-0" />
                                    Find 3 things you both like.
                                </li>
                                <li className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                                    <div className="w-4 h-4 rounded-full border border-vibrantBlue flex-shrink-0" />
                                    Talk about your dream travel destination.
                                </li>
                            </ul>
                        </div>
                    )}

                    {/* Disconnect System Message */}
                    {isStrangerDisconnected && (
                        <div className="flex flex-col items-start animate-fadeSlideUp w-full my-2">
                            <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-[13px] font-medium px-2 py-1">
                                <span className="w-2 h-2 rounded-full bg-[#E0665B] flex-shrink-0" />
                                Partner has left the chat.
                            </div>
                        </div>
                    )}
                </div>

                {/* Stranger Disconnected Modal */}
                {showDisconnectModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        {/* Backdrop with Blur */}
                        <div
                            className="absolute inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-md animate-in fade-in duration-300"
                            onClick={() => setShowDisconnectModal(false)}
                        />

                        {/* Modal Content */}
                        <div className="relative w-full max-w-sm bg-white dark:bg-[#111] border border-black/10 dark:border-white/10 rounded-[32px] p-8 shadow-2xl animate-fadeScale overflow-hidden">
                            {/* Brand Blue Accent Glow */}
                            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-1 bg-vibrantBlue/50 blur-sm rounded-full"></div>

                            <div className="flex flex-col items-center text-center">
                                <div className="w-16 h-16 bg-vibrantBlue/10 rounded-2xl flex items-center justify-center mb-6 text-vibrantBlue">
                                    <Users size={32} />
                                </div>

                                <h3 className="text-2xl font-bold text-black dark:text-white mb-2">Stranger Disconnected</h3>
                                <p className="text-gray-500 dark:text-gray-400 mb-8 leading-relaxed">
                                    Your chat partner has left. Ready to meet someone new?
                                </p>

                                <div className="flex flex-col gap-3 w-full">
                                    <button
                                        onClick={skipStranger}
                                        className="w-full py-4 bg-vibrantBlue hover:bg-[#0056b3] text-white rounded-2xl font-bold text-[16px] shadow-lg shadow-vibrantBlue/20 transition-all active:scale-95"
                                    >
                                        Connect to New Stranger
                                    </button>
                                    <button
                                        onClick={() => setShowDisconnectModal(false)}
                                        className="w-full py-3 bg-transparent hover:bg-black/5 dark:hover:bg-white/5 text-gray-400 font-medium text-[14px] rounded-xl transition-all"
                                    >
                                        Stay on This Screen
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}



                {/* Searching Overlay */}
                {status === 'SEARCHING' && (
                    <div className="absolute inset-0 bg-white/50 dark:bg-black/50 backdrop-blur-xl flex flex-col items-center justify-center z-20">
                        <div className="relative w-28 h-28 mb-8 flex items-center justify-center">
                            <div className="absolute inset-0 rounded-full border border-vibrantBlue/30 bg-vibrantBlue/10 animate-pulseSearch"></div>
                            <div className="absolute inset-2 bg-gray-100/80 dark:bg-[#111]/80 backdrop-blur-md border border-black/10 dark:border-white/10 rounded-full flex items-center justify-center shadow-2xl">
                                <Users className="text-vibrantBlue" size={36} />
                            </div>
                        </div>
                        <h2 className="text-2xl font-semibold mb-2 text-black dark:text-white">Finding someone for you...</h2>
                        <div className="h-12 flex items-center justify-center px-8 text-center animate-pulse">
                            <p className="text-vibrantBlue text-[16px] italic">" {RANDOM_FACTS[currentFactIndex]} "</p>
                        </div>
                        <p className="text-gray-400 text-[14px] mt-2 mb-10 text-center px-6">Did you know?</p>
                        <button
                            onClick={() => {
                                if (wsRef.current) wsRef.current.close();
                            }}
                            className="px-8 py-3.5 bg-gray-100 hover:bg-gray-200 dark:bg-[#111] dark:hover:bg-[#1a1a1a] border border-black/10 dark:border-white/10 text-black dark:text-white rounded-full transition-all duration-200 active:scale-95 text-[15px] font-medium shadow-lg"
                        >
                            Cancel Search
                        </button>
                    </div>
                )}

                {/* Idle State / Intro */}
                {status === 'IDLE' && messages.length === 0 && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center z-10 bg-white dark:bg-black">
                        <div className="w-24 h-24 bg-gradient-to-b from-gray-100 to-white dark:from-[#111] dark:to-black rounded-[28px] border border-black/10 dark:border-white/10 flex items-center justify-center mb-8 shadow-2xl shadow-vibrantBlue/10">
                            <BerryLogo className="w-16 h-16" glow={true} />
                        </div>
                        <h2 className="text-3xl sm:text-4xl font-bold mb-4 tracking-tight text-black dark:text-white">ChatJeen</h2>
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

            {/* Input Area */}
            <footer className={`bg-white dark:bg-black p-2 sm:p-5 w-full flex items-center justify-center border-t border-black/5 dark:border-white/5 transition-all duration-300 z-30 ${status === 'MATCHED' && !isStrangerDisconnected ? 'opacity-100 translate-y-0' : 'opacity-50 pointer-events-none translate-y-4'}`}>
                <div className="w-full max-w-4xl flex flex-col gap-3">

                    {/* Suggested Icebreakers */}
                    {status === 'MATCHED' && !isStrangerDisconnected && showIcebreakers && (
                        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar animate-fadeSlideUp px-1">
                            {["Hi 👋", "Where are you from?", "What's your hobby?", "Movies or Music?", "Coding or Art?", "Fav travel place?"].map((icebreaker) => (
                                <button
                                    key={icebreaker}
                                    onClick={() => setInputMessage(icebreaker)}
                                    className="px-4 py-2 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 border border-black/5 dark:border-white/10 rounded-full text-[13px] font-medium text-gray-600 dark:text-gray-300 transition-all whitespace-nowrap active:scale-95"
                                >
                                    {icebreaker}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="flex items-center gap-2 sm:gap-4 px-1 sm:px-0">

                        {/* Skip / Esc Button */}
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={skipStranger}
                                disabled={status !== 'MATCHED' || isStrangerDisconnected}
                                className={`flex-shrink-0 font-semibold text-[14px] sm:text-[16px] transition-colors whitespace-nowrap px-1 sm:px-2 ${isStrangerDisconnected ? 'text-gray-400 cursor-not-allowed hidden' : 'text-[#007BFF] hover:text-[#0056b3] focus:text-[#0056b3]'
                                    }`}
                                title="Leave (Esc key)"
                            >
                                Next
                            </button>
                            <button
                                type="button"
                                className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                                title="Report User"
                                onClick={handleReport}
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                            </button>
                        </div>

                        {/* Input Container */}
                        <form onSubmit={handleSend} className="flex-1 flex gap-2 sm:gap-3 min-w-0">
                            <div className="flex-1 bg-gray-100 dark:bg-[#1A1A1A] rounded-full flex items-center px-3 sm:px-4 h-[44px] sm:h-[52px] min-w-0">
                                <input
                                    type="text"
                                    value={inputMessage}
                                    onChange={handleTyping}
                                    disabled={status !== 'MATCHED' || isStrangerDisconnected}
                                    placeholder="Type a message..."
                                    className="flex-1 bg-transparent text-black dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none text-[15px] sm:text-[16px] min-w-0"
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleSend(e);
                                        }
                                    }}
                                />

                                <div className="ml-1 sm:ml-2 flex-shrink-0">
                                    <Suspense fallback={<div className="w-[42px] h-[42px]" />}>
                                        <MediaPicker
                                            onSelectEmoji={(emoji: string) => setInputMessage(prev => prev + emoji)}
                                            disabled={status !== 'MATCHED'}
                                        />
                                    </Suspense>
                                </div>
                            </div>

                            {/* Send Button */}
                            <button
                                type="submit"
                                disabled={!inputMessage.trim() || status !== 'MATCHED' || isStrangerDisconnected}
                                className={`flex-shrink-0 px-4 sm:px-8 h-[44px] sm:h-[52px] rounded-full font-bold text-white transition-all duration-300 text-[14px] sm:text-[16px] ${inputMessage.trim() && !isStrangerDisconnected ? 'bg-[#007BFF] hover:bg-[#0056b3] active:scale-95' : 'bg-[#007BFF]/50'}`}
                            >
                                Send
                            </button>
                        </form>
                    </div>
                </div>
            </footer>

        </div>
    );
}
