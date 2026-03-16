import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, VolumeX, FastForward, X, MessageSquare, Send, Users, Shield, Clock } from 'lucide-react';

interface VoiceChatViewProps {
    onBack: () => void;
    username: string;
    interests?: string[];
}

type Message = {
    id: string;
    sender: 'me' | 'stranger' | 'system';
    text: string;
    timestamp: string;
};

const STUN_SERVERS = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
    ],
};

export default function VoiceChatView({ onBack, username, interests = [] }: VoiceChatViewProps) {
    // UI States
    const [status, setStatus] = useState<'IDLE' | 'SEARCHING' | 'MATCHED' | 'DISCONNECTED'>('IDLE');
    const statusRef = useRef(status);
    useEffect(() => { statusRef.current = status; }, [status]);
    const [isMuted, setIsMuted] = useState(false);
    const [isVolumeOn, setIsVolumeOn] = useState(true);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [callDuration, setCallDuration] = useState(0);
    const [partnerUsername, setPartnerUsername] = useState('Stranger');
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputText, setInputText] = useState('');
    const [isStrangerSpeaking, setIsStrangerSpeaking] = useState(false);

    // WebRTC & Socket Refs
    const wsRef = useRef<WebSocket | null>(null);
    const peerRef = useRef<RTCPeerConnection | null>(null);
    const localStreamRef = useRef<MediaStream | null>(null);
    const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const remoteAnalyserRef = useRef<AnalyserNode | null>(null);
    const heartbeatIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        startVoiceChat();
        return () => {
            cleanup();
        };
    }, []);

    const startVoiceChat = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            localStreamRef.current = stream;
            setupAudioAnalysis(stream, true);
            connectWebSocket();
        } catch (err) {
            console.error('Failed to get microphone permission', err);
            addSystemMessage('Microphone permission denied. Please enable it to use Voice Chat.');
            setStatus('DISCONNECTED');
        }
    };

    const setupAudioAnalysis = (stream: MediaStream, isLocal: boolean) => {
        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        const ctx = audioContextRef.current;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);

        if (isLocal) {
            analyserRef.current = analyser;
            monitorSpeaking(analyser, () => {}); // We monitor locally but don't need the state for now
        } else {
            remoteAnalyserRef.current = analyser;
            monitorSpeaking(analyser, setIsStrangerSpeaking);
        }
    };

    const monitorSpeaking = (analyser: AnalyserNode, setSpeaking: (val: boolean) => void) => {
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        
        const check = () => {
            if (!analyser) return;
            analyser.getByteFrequencyData(dataArray);
            const sum = dataArray.reduce((a, b) => a + b, 0);
            const average = sum / bufferLength;
            setSpeaking(average > 30); // Threshold for speaking
            requestAnimationFrame(check);
        };
        check();
    };

    const connectWebSocket = () => {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host;
        const userLang = navigator.language.split('-')[0] || 'en';
        const interestsParam = interests.length > 0 ? `&interests=${encodeURIComponent(interests.join(','))}` : '';
        const wsUrl = `${protocol}//${host}/ws?username=${encodeURIComponent(username || 'Anonymous')}&mode=voice&lang=${encodeURIComponent(userLang)}${interestsParam}`;
        
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
            setStatus('SEARCHING');
            addSystemMessage('Searching for someone...');
            // Start heartbeat
            if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
            heartbeatIntervalRef.current = setInterval(() => {
                if (ws.readyState === WebSocket.OPEN) {
                    ws.send(JSON.stringify({ type: 'ping' }));
                }
            }, 25000); // 25s heartbeat
        };

        ws.onmessage = async (event) => {
            const data = JSON.parse(event.data);
            if (data.type === 'pong') return; // Heartbeat response
            
            if (data.type === 'matched') {
                setPartnerUsername(data.peer_username || 'Stranger');
                setStatus('MATCHED');
                addSystemMessage(`Connected to ${data.peer_username}`);
                startCall();
            } else if (data.type === 'webrtc-offer') {
                handleOffer(JSON.parse(data.content));
            } else if (data.type === 'webrtc-answer') {
                handleAnswer(JSON.parse(data.content));
            } else if (data.type === 'ice-candidate') {
                handleIceCandidate(JSON.parse(data.content));
            } else if (data.type === 'message') {
                receiveChatMessage(data.content);
            } else if (data.type === 'stranger-disconnected' || data.type === 'session_end') {
                handleStrangerDisconnected();
            } else if (data.type === 'system') {
                addSystemMessage(data.content);
            }
        };

        ws.onclose = () => {
            if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
            setStatus('DISCONNECTED');
            // Check if we should auto-reconnect (e.g. if we were searching)
            setTimeout(() => {
                 if (statusRef.current === 'SEARCHING' || statusRef.current === 'IDLE') {
                     addSystemMessage('Connection lost. Retrying...');
                     startVoiceChat();
                 }
            }, 3000);
        };
        
        ws.onerror = (err) => {
            console.error('WebSocket Error:', err);
            ws.close();
        };
    };

    const createPeerConnection = () => {
        const pc = new RTCPeerConnection(STUN_SERVERS);
        
        pc.onicecandidate = (event) => {
            if (event.candidate && wsRef.current) {
                wsRef.current.send(JSON.stringify({
                    msg_type: 'ice-candidate',
                    content: JSON.stringify(event.candidate)
                }));
            }
        };

        pc.ontrack = (event) => {
            const remoteStream = event.streams[0];
            if (remoteAudioRef.current) {
                remoteAudioRef.current.srcObject = remoteStream;
            }
            setupAudioAnalysis(remoteStream, false);
        };

        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach(track => {
                pc.addTrack(track, localStreamRef.current!);
            });
        }

        peerRef.current = pc;
        return pc;
    };

    const startCall = async () => {
        const pc = createPeerConnection();
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        
        wsRef.current?.send(JSON.stringify({
            msg_type: 'webrtc-offer',
            content: JSON.stringify(offer)
        }));

        startTimer();
    };

    const handleOffer = async (offer: RTCSessionDescriptionInit) => {
        const pc = createPeerConnection();
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        
        wsRef.current?.send(JSON.stringify({
            msg_type: 'webrtc-answer',
            content: JSON.stringify(answer)
        }));
        
        startTimer();
    };

    const handleAnswer = async (answer: RTCSessionDescriptionInit) => {
        if (peerRef.current) {
            await peerRef.current.setRemoteDescription(new RTCSessionDescription(answer));
        }
    };

    const handleIceCandidate = async (candidate: RTCIceCandidateInit) => {
        if (peerRef.current) {
            await peerRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        }
    };

    const startTimer = () => {
        setCallDuration(0);
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = setInterval(() => {
            setCallDuration(prev => prev + 1);
        }, 1000);
    };

    const handleStrangerDisconnected = () => {
        addSystemMessage('Stranger disconnected.');
        cleanupPeer();
        setStatus('SEARCHING');
        // Automatically search for next
        setTimeout(() => {
             if (status !== 'MATCHED') skip();
        }, 2000);
    };

    const skip = () => {
        cleanupPeer();
        setMessages([]);
        wsRef.current?.send(JSON.stringify({ content: '/next' }));
        setStatus('SEARCHING');
    };

    const cleanupPeer = () => {
        if (peerRef.current) {
            peerRef.current.close();
            peerRef.current = null;
        }
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
        setCallDuration(0);
        setIsStrangerSpeaking(false);
    };

    const cleanup = () => {
        cleanupPeer();
        if (wsRef.current) wsRef.current.close();
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach(track => track.stop());
        }
        if (audioContextRef.current) {
            audioContextRef.current.close();
        }
    };

    const toggleMute = () => {
        if (localStreamRef.current) {
            localStreamRef.current.getAudioTracks().forEach(track => {
                track.enabled = !track.enabled;
            });
            setIsMuted(!isMuted);
        }
    };

    const toggleVolume = () => {
        if (remoteAudioRef.current) {
            remoteAudioRef.current.muted = isVolumeOn;
            setIsVolumeOn(!isVolumeOn);
        }
    };

    const addSystemMessage = (text: string) => {
        setMessages(prev => [...prev, {
            id: Date.now().toString(),
            sender: 'system',
            text,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
    };

    const receiveChatMessage = (text: string) => {
        setMessages(prev => [...prev, {
            id: Date.now().toString(),
            sender: 'stranger',
            text,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
    };

    const sendChatMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputText.trim() || !wsRef.current) return;

        wsRef.current.send(JSON.stringify({ content: inputText }));
        setMessages(prev => [...prev, {
            id: Date.now().toString(),
            sender: 'me',
            text: inputText,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
        setInputText('');
    };

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    return (
        <div className="flex h-[100dvh] w-full bg-[#050505] text-white font-sans overflow-hidden flex-col md:flex-row">
            <audio ref={remoteAudioRef} autoPlay />

            {/* Main Voice Panel */}
            <div className={`flex-1 flex flex-col items-center justify-center p-6 transition-all duration-500 ${isChatOpen ? 'md:mr-80' : ''}`}>
                
                {/* Header Info */}
                <div className="absolute top-8 left-8 flex items-center gap-4">
                    <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                        <X size={24} />
                    </button>
                    <div className="flex items-center gap-2 bg-vibrantBlue/10 border border-vibrantBlue/20 px-3 py-1 rounded-full">
                        <div className={`w-2 h-2 rounded-full ${status === 'MATCHED' ? 'bg-green-500 animate-pulse' : 'bg-yellow-500'}`} />
                        <span className="text-xs font-bold uppercase tracking-widest text-vibrantBlue">
                            {status === 'SEARCHING' ? 'Searching...' : status === 'MATCHED' ? 'Connected' : 'Disconnected'}
                        </span>
                    </div>
                </div>

                <div className="absolute top-8 right-8 flex items-center gap-3 text-gray-400 font-mono text-sm">
                   <Clock size={16} />
                   {formatTime(callDuration)}
                </div>

                {/* Center Animated Section */}
                <div className="flex flex-col items-center text-center">
                    <div className="relative mb-12">
                        {/* Multiple glow rings */}
                        <div className={`absolute inset-0 rounded-full bg-vibrantBlue/20 blur-3xl transition-all duration-500 scale-[2] ${isStrangerSpeaking ? 'opacity-100' : 'opacity-0'}`} />
                        
                        <div className="relative w-48 h-48 sm:w-64 sm:h-64 rounded-full bg-[#111] border border-white/5 flex items-center justify-center overflow-hidden shadow-2xl">
                             {/* Circular Waveform Mock */}
                             <div className="absolute inset-0 flex items-center justify-center gap-1 px-8">
                                {[...Array(12)].map((_, i) => (
                                    <div 
                                        key={i} 
                                        className={`w-1.5 bg-vibrantBlue rounded-full transition-all duration-200 ${isStrangerSpeaking ? 'animate-waveform' : 'h-2 opacity-20'}`}
                                        style={{ 
                                            animationDelay: `${i * 0.1}s`,
                                            height: isStrangerSpeaking ? '40%' : '8px'
                                        }}
                                    />
                                ))}
                             </div>
                             
                             {/* Center Icon */}
                             <div className="z-10 bg-black/40 backdrop-blur-md p-6 rounded-full border border-white/10">
                                <Users size={40} className={status === 'MATCHED' ? 'text-vibrantBlue' : 'text-gray-600'} />
                             </div>
                        </div>

                        {/* Speaking Label */}
                        <div className={`absolute -bottom-10 left-1/2 -translate-x-1/2 transition-opacity duration-300 ${isStrangerSpeaking ? 'opacity-100' : 'opacity-0'}`}>
                            <span className="text-vibrantBlue font-bold text-sm tracking-widest uppercase animate-pulse">Stranger is speaking...</span>
                        </div>
                    </div>

                    <h2 className="text-3xl font-bold mb-2 tracking-tight">
                        {status === 'SEARCHING' ? 'Looking for a stranger...' : status === 'MATCHED' ? partnerUsername : 'Connection lost'}
                    </h2>
                    <p className="text-gray-500 font-medium">
                        {status === 'MATCHED' ? 'Voice chat is active' : 'Matches are anonymous and private'}
                    </p>
                </div>

                {/* Bottom Control Bar */}
                <div className="absolute bottom-12 left-1/2 -translate-x-1/2 flex items-center gap-4 sm:gap-6 bg-[#111]/80 backdrop-blur-2xl px-8 py-5 rounded-[32px] border border-white/5 shadow-2xl z-40">
                    <button 
                        onClick={toggleMute}
                        className={`p-4 rounded-2xl transition-all duration-300 hover:scale-110 group relative ${isMuted ? 'bg-red-500/20 text-red-500' : 'bg-white/5 text-white hover:bg-white/10'}`}
                    >
                        {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
                        <span className="absolute -top-12 left-1/2 -translate-x-1/2 bg-black text-white px-2 py-1 rounded text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity">MUTE</span>
                    </button>

                    <button 
                        onClick={toggleVolume}
                        className={`p-4 rounded-2xl transition-all duration-300 hover:scale-110 group relative ${!isVolumeOn ? 'bg-orange-500/20 text-orange-500' : 'bg-white/5 text-white hover:bg-white/10'}`}
                    >
                        {!isVolumeOn ? <VolumeX size={24} /> : <Volume2 size={24} />}
                        <span className="absolute -top-12 left-1/2 -translate-x-1/2 bg-black text-white px-2 py-1 rounded text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity">VOLUME</span>
                    </button>

                    <div className="w-px h-8 bg-white/10 mx-2" />

                    <button 
                         onClick={skip}
                         className="flex items-center gap-3 px-8 py-4 bg-white text-black rounded-2xl font-bold hover:bg-vibrantBlue hover:text-white transition-all duration-300 hover:scale-105 active:scale-95 shadow-xl"
                    >
                        <FastForward size={20} />
                        Next
                    </button>

                    <button 
                        onClick={onBack}
                        className="p-4 rounded-2xl bg-red-600/10 text-red-500 hover:bg-red-600 hover:text-white transition-all duration-300 group relative"
                    >
                        <X size={24} />
                        <span className="absolute -top-12 left-1/2 -translate-x-1/2 bg-black text-white px-2 py-1 rounded text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">END CALL</span>
                    </button>

                    <button 
                        onClick={() => setIsChatOpen(!isChatOpen)}
                        className={`p-4 rounded-2xl transition-all duration-300 md:hidden ${isChatOpen ? 'bg-vibrantBlue text-white' : 'bg-white/5 text-white hover:bg-white/10'}`}
                    >
                        <MessageSquare size={24} />
                    </button>
                </div>
            </div>

            {/* Collapsible Chat Panel */}
            <div className={`fixed right-0 top-0 bottom-0 w-full md:w-80 bg-[#0a0a0a] border-l border-white/5 z-50 flex flex-col transition-transform duration-500 ${isChatOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0 md:opacity-0 md:pointer-events-none'}`}>
                <div className="p-6 border-b border-white/5 flex items-center justify-between">
                    <h3 className="font-bold flex items-center gap-2">
                        <MessageSquare size={18} className="text-vibrantBlue" />
                        Text Chat
                    </h3>
                    <button onClick={() => setIsChatOpen(false)} className="p-2 hover:bg-white/10 rounded-full md:hidden">
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                    {messages.map((msg) => (
                        <div key={msg.id} className={`flex flex-col ${msg.sender === 'me' ? 'items-end' : 'items-start'}`}>
                            {msg.sender === 'system' ? (
                                <span className="text-[11px] text-gray-500 uppercase tracking-widest font-bold my-2">{msg.text}</span>
                            ) : (
                                <>
                                    <div className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-[14px] leading-[1.4] font-medium ${msg.sender === 'me' ? 'bg-vibrantBlue text-white' : 'bg-[#111] text-gray-200 border border-white/5'}`}>
                                        {msg.text}
                                    </div>
                                    <span className="text-[10px] text-gray-600 mt-1">{msg.timestamp}</span>
                                </>
                            )}
                        </div>
                    ))}
                </div>

                <form onSubmit={sendChatMessage} className="p-4 bg-[#050505] border-t border-white/5">
                    <div className="flex gap-2">
                        <input 
                            type="text"
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            disabled={status !== 'MATCHED'}
                            placeholder="Type a message..."
                            className="flex-1 bg-[#111] border border-white/5 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-vibrantBlue/50 transition-colors"
                        />
                        <button 
                            type="submit"
                            disabled={!inputText.trim() || status !== 'MATCHED'}
                            className="p-2 bg-vibrantBlue text-white rounded-xl hover:bg-vibrantBlue/80 transition-colors disabled:opacity-50"
                        >
                            <Send size={18} />
                        </button>
                    </div>
                </form>
            </div>

            {/* Desktop Message Toggle */}
            {!isChatOpen && (
                <button 
                    onClick={() => setIsChatOpen(true)}
                    className="fixed right-8 bottom-32 hidden md:flex items-center justify-center w-14 h-14 bg-vibrantBlue text-white rounded-full shadow-2xl hover:scale-110 hover:bg-[#0056b3] transition-all z-40 group"
                >
                    <MessageSquare size={24} />
                    <div className="absolute right-full mr-4 bg-black text-white px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">OPEN CHAT</div>
                </button>
            )}

            <style>{`
                @keyframes waveform {
                    0%, 100% { height: 10px; opacity: 0.3; }
                    50% { height: 50%; opacity: 1; }
                }
                .animate-waveform {
                    animation: waveform 0.6s ease-in-out infinite;
                }
                .custom-scrollbar::-webkit-scrollbar {
                    width: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #222;
                    border-radius: 10px;
                }
            `}</style>

            <div className="hidden">
                 <Shield />
                 <Clock />
            </div>
        </div>
    );
}
