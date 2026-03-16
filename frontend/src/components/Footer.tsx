import { MessageSquare, Shield, Lock, Globe, Zap } from 'lucide-react';

const Footer = () => {
    const handleNavigate = (path: string) => {
        window.history.pushState(null, '', path);
        window.dispatchEvent(new PopStateEvent('popstate'));
        window.scrollTo(0, 0);
    };

    return (
        <footer className="bg-white dark:bg-[#050505] border-t border-black/5 dark:border-white/5 py-16 px-6 sm:px-10 transition-colors duration-300">
            <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 text-left">
                {/* Brand Column */}
                <div className="space-y-6">
                    <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => handleNavigate('/')}>
                        <MessageSquare className="w-6 h-6 text-vibrantBlue" />
                        <span className="text-xl font-bold tracking-tight text-black dark:text-white">ChatJeen</span>
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed max-w-xs">
                        The ultimate random chat platform. Connect instantly with strangers worldwide. 100% anonymous, safe, and free.
                    </p>
                    <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest">
                        <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                        Live Now: All Systems Optimal
                    </div>
                </div>

                {/* Popular Modes */}
                <div className="space-y-6">
                    <h4 className="text-sm font-black uppercase tracking-widest text-black dark:text-white">Chat Modes</h4>
                    <ul className="space-y-3">
                        {['/random-chat', '/text-chat', '/voice-chat', '/video-chat', '/anonymous-chat'].map((path) => (
                            <li key={path}>
                                <button
                                    onClick={() => handleNavigate(path)}
                                    className="text-gray-500 dark:text-gray-400 hover:text-vibrantBlue transition-colors text-sm font-medium capitalize"
                                >
                                    {path.replace('/', '').replace('-', ' ')}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Platform & Safety */}
                <div className="space-y-6">
                    <h4 className="text-sm font-black uppercase tracking-widest text-black dark:text-white">Platform & Safety</h4>
                    <ul className="space-y-3">
                        {[
                            { label: 'Community Guidelines', path: '/community-guidelines' },
                            { label: 'Privacy Policy', path: '/privacy-policy' },
                            { label: 'Terms of Service', path: '/terms-of-service' },
                            { label: 'Safety Tips', path: '/safety-tips' },
                            { label: 'Report Abuse', path: '/report-abuse' }
                        ].map((link) => (
                            <li key={link.path}>
                                <button
                                    onClick={() => handleNavigate(link.path)}
                                    className="text-gray-500 dark:text-gray-400 hover:text-vibrantBlue transition-colors text-sm font-medium"
                                >
                                    {link.label}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Internal SEO Links */}
                <div className="space-y-6">
                    <h4 className="text-sm font-black uppercase tracking-widest text-black dark:text-white">Global Talk</h4>
                    <ul className="space-y-3">
                        <li>
                            <button onClick={() => handleNavigate('/omegle-alternative')} className="text-gray-500 dark:text-gray-400 hover:text-vibrantBlue transition-colors text-sm font-medium">
                                Omegle Alternative
                            </button>
                        </li>
                        <li>
                            <button onClick={() => handleNavigate('/')} className="text-gray-500 dark:text-gray-400 hover:text-vibrantBlue transition-colors text-sm font-medium">
                                Random Chat Online
                            </button>
                        </li>
                        <li>
                            <button onClick={() => handleNavigate('/voice-chat')} className="text-gray-500 dark:text-gray-400 hover:text-vibrantBlue transition-colors text-sm font-medium">
                                Free Voice Chat
                            </button>
                        </li>
                    </ul>
                </div>
            </div>

            <div className="max-w-7xl mx-auto mt-16 pt-8 border-t border-black/5 dark:border-white/5 flex flex-col sm:flex-row justify-between items-center gap-6">
                <p className="text-xs text-gray-400 font-medium">
                    © {new Date().getFullYear()} ChatJeen. All rights reserved. 18+ Only.
                </p>
                <div className="flex gap-6">
                    <Shield className="w-5 h-5 text-gray-300 dark:text-white/10" />
                    <Lock className="w-5 h-5 text-gray-300 dark:text-white/10" />
                    <Globe className="w-5 h-5 text-gray-300 dark:text-white/10" />
                    <Zap className="w-5 h-5 text-gray-300 dark:text-white/10" />
                </div>
            </div>
        </footer>
    );
};

export default Footer;
