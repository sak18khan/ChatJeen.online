import { useState, useEffect, lazy, Suspense } from 'react';
import { MessageSquare, FastForward, Sun, Moon, Mic, Radio } from 'lucide-react';

const ChatView = lazy(() => import('./components/ChatView'));
const VoiceChatView = lazy(() => import('./components/VoiceChatView'));
const DrawSurviveView = lazy(() => import('./components/DrawSurviveView'));
import SEOPage from './components/SEOPage';
import GuidelinesPage from './components/GuidelinesPage';
import ReportAbuse from './components/ReportAbuse';
import Footer from './components/Footer';
import { SEO_CONTENT } from './data/seoContent';
import { GUIDELINES_CONTENT } from './data/guidelinesContent';


const INTEREST_TAGS = ['Music', 'Coding', 'Movies', 'Travel', 'Fitness', 'Gaming', 'Art', 'Food', 'Tech'];

export default function App() {
    const [currentPath, setCurrentPath] = useState(window.location.pathname);
    const [screen, setScreen] = useState<'PREFLIGHT' | 'CHAT' | 'VOICE_CHAT' | 'DRAW_SURVIVE' | 'SEO_PAGE' | 'GUIDELINE_PAGE' | 'REPORT_ABUSE'>(() => {
        const path = window.location.pathname;
        if (path === '/randomchat') return 'CHAT';
        if (path === '/voice-chat') return 'VOICE_CHAT';
        if (path === '/draw-survive') return 'DRAW_SURVIVE';
        if (path === '/report-abuse') return 'REPORT_ABUSE';
        if (Object.keys(SEO_CONTENT).includes(path)) return 'SEO_PAGE';
        if (Object.keys(GUIDELINES_CONTENT).includes(path)) return 'GUIDELINE_PAGE';
        return 'PREFLIGHT';
    });

    // Global states
    const [username, setUsername] = useState('');
    const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

    const toggleInterest = (interest: string) => {
        if (selectedInterests.includes(interest)) {
            setSelectedInterests(prev => prev.filter(i => i !== interest));
        } else if (selectedInterests.length < 5) {
            setSelectedInterests(prev => [...prev, interest]);
        }
    };

    const handleStartChat = () => {
        window.history.pushState(null, '', '/randomchat');
        setScreen('CHAT');
    };

    const handleStartVoiceChat = () => {
        window.history.pushState(null, '', '/voice-chat');
        setScreen('VOICE_CHAT');
    };

    const handleStartDrawSurvive = () => {
        window.history.pushState(null, '', '/draw-survive');
        setScreen('DRAW_SURVIVE');
    };

    const handleBackHome = () => {
        window.history.pushState(null, '', '/');
        setScreen('PREFLIGHT');
        setCurrentPath('/');
    };

    // Handle Direct Load & Back Button Navigation
    useEffect(() => {
        const handlePopState = () => {
            const path = window.location.pathname;
            setCurrentPath(path);
            if (path === '/randomchat') {
                setScreen('CHAT');
            } else if (path === '/voice-chat') {
                setScreen('VOICE_CHAT');
            } else if (path === '/draw-survive') {
                setScreen('DRAW_SURVIVE');
            } else if (path === '/report-abuse') {
                setScreen('REPORT_ABUSE');
            } else if (Object.keys(SEO_CONTENT).includes(path)) {
                setScreen('SEO_PAGE');
            } else if (Object.keys(GUIDELINES_CONTENT).includes(path)) {
                setScreen('GUIDELINE_PAGE');
            } else {
                setScreen('PREFLIGHT');
            }
        };

        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, [screen]);

    // Update SEO headers based on currentPath
    useEffect(() => {
        const canonicalUrl = `https://chatjeen.online${currentPath}`;
        let title = "ChatJeen – Random Chat with Strangers | Anonymous Chat No Signup";
        let description = "ChatJeen lets you instantly chat with random strangers online. No signup, no login, and completely anonymous. Start random text chat with people from around the world in seconds.";

        if (screen === 'SEO_PAGE' && SEO_CONTENT[currentPath as keyof typeof SEO_CONTENT]) {
            const pageData = SEO_CONTENT[currentPath as keyof typeof SEO_CONTENT];
            title = pageData.title;
            description = pageData.description;
        } else if (screen === 'GUIDELINE_PAGE' && GUIDELINES_CONTENT[currentPath as keyof typeof GUIDELINES_CONTENT]) {
            const pageData = GUIDELINES_CONTENT[currentPath as keyof typeof GUIDELINES_CONTENT];
            title = `${pageData.title} | ChatJeen`;
            description = `${pageData.title} and platform guidelines for ChatJeen.online.`;
        } else if (screen === 'REPORT_ABUSE') {
            title = "Report Abuse | ChatJeen";
            description = "Report inappropriate behavior, harassment, or violations of our community guidelines on ChatJeen.";
        } else if (screen === 'DRAW_SURVIVE') {
            title = "Draw & Survive - Multiplayer Drawing Battle | ChatJeen";
            description = "Draw your fighter and battle strangers in real-time. Win streaks, titles, and chaos in the arena.";
        }

        // Apply Metadata
        document.title = title;
        document.querySelector('meta[name="description"]')?.setAttribute('content', description);
        
        // Canonical Tag
        let link: HTMLLinkElement | null = document.querySelector("link[rel='canonical']");
        if (!link) {
            link = document.createElement('link');
            link.setAttribute('rel', 'canonical');
            document.head.appendChild(link);
        }
        link.setAttribute('href', canonicalUrl);

        // Open Graph Tags
        const ogTags = {
            'og:title': title,
            'og:description': description,
            'og:url': canonicalUrl,
            'og:type': 'website'
        };

        Object.entries(ogTags).forEach(([property, content]) => {
            let meta = document.querySelector(`meta[property='${property}']`);
            if (!meta) {
                meta = document.createElement('meta');
                meta.setAttribute('property', property);
                document.head.appendChild(meta);
            }
            meta.setAttribute('content', content);
        });

    }, [screen, currentPath]);

    if (screen === 'CHAT') {
        return (
            <Suspense fallback={
                <div className="flex h-[100dvh] w-full items-center justify-center bg-white dark:bg-black text-black dark:text-white relative">
                    <div className="relative w-28 h-28 mb-8 flex items-center justify-center text-vibrantBlue animate-pulse">
                        <MessageSquare size={48} />
                    </div>
                    <div className="absolute bottom-10 text-gray-400 text-sm">Preparing Connection...</div>
                </div>
            }>
                <ChatView onBack={handleBackHome} currentPath={currentPath} username={username} interests={selectedInterests} />
            </Suspense>
        );
    }

    if (screen === 'VOICE_CHAT') {
        return (
            <Suspense fallback={
                <div className="flex h-[100dvh] w-full items-center justify-center bg-black text-white relative">
                    <div className="relative w-28 h-28 mb-8 flex items-center justify-center text-vibrantBlue animate-pulse">
                        <Mic size={48} />
                    </div>
                    <div className="absolute bottom-10 text-gray-500 text-sm">Initializing Audio Stream...</div>
                </div>
            }>
                <VoiceChatView onBack={handleBackHome} username={username} interests={selectedInterests} />
            </Suspense>
        );
    }

    if (screen === 'DRAW_SURVIVE') {
        return (
            <Suspense fallback={
                <div className="flex h-[100dvh] w-full items-center justify-center bg-black text-white relative">
                    <div className="relative w-28 h-28 mb-8 flex items-center justify-center text-vibrantBlue animate-pulse">
                        <FastForward size={48} />
                    </div>
                    <div className="absolute bottom-10 text-gray-500 text-sm">Loading Arena...</div>
                </div>
            }>
                <DrawSurviveView onBack={handleBackHome} username={username} />
            </Suspense>
        );
    }

    if (screen === 'SEO_PAGE') {
        const pageData = SEO_CONTENT[currentPath as keyof typeof SEO_CONTENT];
        if (!pageData) return null;
        return (
            <div className="flex flex-col min-h-screen">
                <SEOPage {...pageData} />
                <Footer />
            </div>
        );
    }

    if (screen === 'GUIDELINE_PAGE') {
        const pageData = GUIDELINES_CONTENT[currentPath as keyof typeof GUIDELINES_CONTENT];
        if (!pageData) return null;
        return (
            <div className="flex flex-col min-h-screen">
                <GuidelinesPage {...pageData} />
                <Footer />
            </div>
        );
    }

    if (screen === 'REPORT_ABUSE') {
        return (
            <div className="flex flex-col min-h-screen">
                <ReportAbuse />
                <Footer />
            </div>
        );
    }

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

                {/* ── High-Tech Animated Background ── */}
                <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden opacity-30 dark:opacity-20 transition-opacity duration-1000">
                    <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
                        <defs>
                            <linearGradient id="glowPulse" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
                                <stop offset="50%" stopColor="currentColor" stopOpacity="1" />
                                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                            </linearGradient>
                            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                                <feGaussianBlur stdDeviation="3" result="blur" />
                                <feComposite in="SourceGraphic" in2="blur" operator="over" />
                            </filter>
                        </defs>

                        <g filter="url(#glow)" className="text-vibrantBlue">
                            <path d="M-100,100 C200,300 400,-100 800,200 S1200,600 1600,100" fill="none" stroke="url(#glowPulse)" strokeWidth="2" className="animate-[flow_4s_linear_infinite]" />
                            <path d="M-100,500 C300,700 500,200 900,400 S1400,-100 1800,500" fill="none" stroke="url(#glowPulse)" strokeWidth="1" className="animate-[flow_5s_linear_infinite_0.5s]" />
                            <path d="M1600,800 C1100,600 900,900 500,700 S0,900 -200,700" fill="none" stroke="url(#glowPulse)" strokeWidth="1.5" className="animate-[flow_6s_linear_infinite_1s]" />
                        </g>
                    </svg>

                    <style>{`
                        @keyframes flow {
                            from { stroke-dashoffset: 2000; }
                            to { stroke-dashoffset: -2000; }
                        }
                        path {
                            stroke-dasharray: 400 1600;
                        }
                    `}</style>
                </div>

                {/* ── Hero Section ── */}
                <main className="flex-1 flex flex-col items-center justify-center px-6 text-center pt-12 pb-24 border-b border-black/5 dark:border-white/5">
                    <div className="mb-6 flex items-center gap-2 px-4 py-1.5 rounded-full bg-vibrantBlue/10 border border-vibrantBlue/20 animate-bounce duration-[2000ms]">
                        <Radio size={14} className="text-vibrantBlue" />
                        <span className="text-xs font-bold text-vibrantBlue uppercase tracking-wider">Now Introducing Voice Mode</span>
                    </div>

                    <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tighter text-black dark:text-white leading-[1.05] mb-6">
                        Chat with Strangers<br />Instantly.
                    </h1>

                    <p className="text-lg sm:text-xl text-gray-500 dark:text-gray-400 mb-10 max-w-lg font-medium">
                        No registration required. 100% Anonymous.
                    </p>

                    <div className="w-full max-w-lg mb-10">
                        <div className="flex flex-wrap justify-center gap-2 mb-6">
                            {INTEREST_TAGS.map(tag => (
                                <button
                                    key={tag}
                                    onClick={() => toggleInterest(tag)}
                                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all border ${selectedInterests.includes(tag)
                                            ? 'bg-vibrantBlue text-white border-vibrantBlue shadow-lg shadow-vibrantBlue/20 scale-105'
                                            : 'bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-gray-400 border-transparent hover:border-gray-300 dark:hover:border-white/20'
                                        }`}
                                >
                                    {tag}
                                </button>
                            ))}
                        </div>
                        <div className="relative group">
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Enter a display name (optional)"
                                className="w-full h-14 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl px-5 text-lg focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white transition-all placeholder:text-gray-400"
                            />
                            <div className="absolute inset-0 rounded-2xl ring-1 ring-black/5 dark:ring-white/5 pointer-events-none group-hover:ring-black/10 dark:group-hover:ring-white/10 transition-all"></div>
                        </div>
                        <p className="text-[11px] text-gray-400 mt-3 uppercase tracking-widest font-bold">Select up to 5 interests (optional)</p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
                        <button
                            id="start-text-chat"
                            onClick={handleStartChat}
                            className="group relative inline-flex items-center justify-center gap-3 px-10 py-5 text-xl font-bold text-white bg-black dark:text-black dark:bg-white rounded-full shadow-lg hover:shadow-xl active:scale-[0.97] transition-all duration-300 w-full sm:w-auto"
                        >
                            Start Text Chat
                            <FastForward className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
                        </button>

                        <button
                            id="start-voice-chat"
                            onClick={handleStartVoiceChat}
                            className="group relative inline-flex items-center justify-center gap-3 px-10 py-5 text-xl font-bold text-white bg-vibrantBlue rounded-full shadow-[0_8px_30px_rgba(0,123,255,0.2)] hover:shadow-[0_12px_40px_rgba(0,123,255,0.4)] active:scale-[0.97] transition-all duration-300 w-full sm:w-auto overflow-hidden"
                        >
                            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            Start Voice Chat
                            <Mic className="w-6 h-6 group-hover:scale-110 transition-transform" />
                        </button>
                    </div>

                    <div className="flex flex-col items-center gap-4 mb-20 w-full max-w-lg">
                        <button
                            id="start-draw-survive"
                            onClick={handleStartDrawSurvive}
                            className="group relative w-full h-[120px] rounded-3xl overflow-hidden bg-gradient-to-r from-blue-600 to-indigo-700 shadow-2xl hover:scale-[1.02] transition-all active:scale-[0.98]"
                        >
                            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20"></div>
                            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent"></div>
                            <div className="relative h-full flex items-center justify-between px-8">
                                <div className="text-left">
                                    <div className="text-sm font-black text-blue-200 uppercase tracking-[0.2em] mb-1">New Game Mode</div>
                                    <div className="text-3xl font-black text-white tracking-tighter">DRAW & SURVIVE</div>
                                    <div className="text-xs font-bold text-white/60 uppercase tracking-widest mt-1 italic">Multiplayer Arena</div>
                                </div>
                                <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center border border-white/20 group-hover:bg-white/20 transition-colors">
                                    <FastForward className="w-8 h-8 text-white group-hover:translate-x-1 transition-transform" />
                                </div>
                            </div>
                        </button>
                        <p className="text-center text-sm text-gray-500 dark:text-gray-400 font-medium">
                            Draw your fighter. Battle strangers. Build your streak.
                        </p>
                    </div>

                    <div className="flex items-center gap-2 text-sm font-medium text-gray-400">
                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                        AI-Protected & Anonymous
                    </div>
                </main>

                {/* ── Details Sections ── */}
                <section className="py-24 px-6 max-w-5xl mx-auto w-full grid grid-cols-1 md:grid-cols-3 gap-12">
                    <div className="space-y-4">
                        <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-white/5 flex items-center justify-center text-2xl">⚡</div>
                        <h3 className="text-xl font-bold">Instant Access</h3>
                        <p className="text-gray-500 dark:text-gray-400 leading-relaxed">No signups, no emails. Just enter a name and start chatting with people worldwide in seconds.</p>
                    </div>
                    <div className="space-y-4">
                        <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-white/5 flex items-center justify-center text-2xl">🔒</div>
                        <h3 className="text-xl font-bold">Private & Secure</h3>
                        <p className="text-gray-500 dark:text-gray-400 leading-relaxed">All chats are end-to-end feel and anonymous. We don't log your conversations or personal data.</p>
                    </div>
                    <div className="space-y-4">
                        <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-white/5 flex items-center justify-center text-2xl">🌍</div>
                        <h3 className="text-xl font-bold">Global Connection</h3>
                        <p className="text-gray-500 dark:text-gray-400 leading-relaxed">Connect with interesting strangers from across the globe and have meaningful randomness.</p>
                    </div>
                </section>

                {/* ── SEO Content Section ── */}
                <section className="py-24 px-6 border-t border-black/5 dark:border-white/5 bg-gray-50/50 dark:bg-white/[0.02]">
                    <div className="max-w-4xl mx-auto space-y-12">
                        <div className="text-center space-y-4">
                            <h2 className="text-3xl sm:text-5xl font-black tracking-tighter text-black dark:text-white">Why Choose ChatJeen?</h2>
                            <p className="text-gray-500 dark:text-gray-400 text-lg max-w-2xl mx-auto">
                                The ultimate destination for random chat, connecting voices and faces across the globe.
                            </p>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left">
                            <div className="space-y-4">
                                <h3 className="text-xl font-bold flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-vibrantBlue"></div>
                                    Secure Random Chat Online
                                </h3>
                                <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                                    ChatJeen offers the most stable platform for <button onClick={() => { window.history.pushState(null, '', '/random-chat'); window.dispatchEvent(new PopStateEvent('popstate')); window.scrollTo(0,0); }} className="text-vibrantBlue hover:underline">random chat online</button>. Our unique matchmaking algorithm ensures you connect with people who share your interests, making every conversation more meaningful and less random.
                                </p>
                            </div>
                            <div className="space-y-4">
                                <h3 className="text-xl font-bold flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-vibrantBlue"></div>
                                    100% Anonymous Chat
                                </h3>
                                <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                                    Privacy is our DNA. With our <button onClick={() => { window.history.pushState(null, '', '/anonymous-chat'); window.dispatchEvent(new PopStateEvent('popstate')); window.scrollTo(0,0); }} className="text-vibrantBlue hover:underline">anonymous chat</button> features, you can talk to strangers without ever giving out your personal data. No signup, no email, no hassle—just pure human connection in its most private form.
                                </p>
                            </div>
                            <div className="space-y-4">
                                <h3 className="text-xl font-bold flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-vibrantBlue"></div>
                                    Crystal Clear Free Voice Chat
                                </h3>
                                <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                                    Experience the future of audio connections with our <button onClick={() => { window.history.pushState(null, '', '/voice-chat'); window.dispatchEvent(new PopStateEvent('popstate')); window.scrollTo(0,0); }} className="text-vibrantBlue hover:underline">free voice chat</button> mode. Using peer-to-peer technology, we provide high-definition audio that makes you feel like you're in the same room as your partner, perfect for language practice.
                                </p>
                            </div>
                            <div className="space-y-4">
                                <h3 className="text-xl font-bold flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-vibrantBlue"></div>
                                    High-Speed Text Chat Online
                                </h3>
                                <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                                    Quick, reliable, and fun. Our <button onClick={() => { window.history.pushState(null, '', '/text-chat'); window.dispatchEvent(new PopStateEvent('popstate')); window.scrollTo(0,0); }} className="text-vibrantBlue hover:underline">text chat online</button> is optimized for both desktop and mobile devices. Whether you're on a fiber connection or 4G, ChatJeen delivers a seamless chatting experience without any lag.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                <Footer />
            </div>
        );
    }
}

