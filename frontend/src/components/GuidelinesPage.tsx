import React from 'react';
import { ChevronLeft, ShieldCheck, FileText, Lock, HeartHandshake } from 'lucide-react';

interface GuidelinesPageProps {
    title: string;
    content: React.ReactNode;
}

const GuidelinesPage: React.FC<GuidelinesPageProps> = ({ title, content }) => {
    const handleBack = () => {
        window.history.pushState(null, '', '/');
        window.dispatchEvent(new PopStateEvent('popstate'));
        window.scrollTo(0, 0);
    };

    const getIcon = () => {
        if (title.toLowerCase().includes('guidelines')) return <ShieldCheck className="w-8 h-8 text-vibrantBlue" />;
        if (title.toLowerCase().includes('privacy')) return <Lock className="w-8 h-8 text-vibrantBlue" />;
        if (title.toLowerCase().includes('terms')) return <FileText className="w-8 h-8 text-vibrantBlue" />;
        return <HeartHandshake className="w-8 h-8 text-vibrantBlue" />;
    };

    return (
        <div className="min-h-screen bg-white dark:bg-[#0a0a0a] text-slate-900 dark:text-slate-100 font-sans transition-colors duration-300">
            <header className="w-full h-16 sm:h-20 flex items-center px-6 sm:px-10 border-b border-black/5 dark:border-white/5 bg-white/80 dark:bg-black/80 backdrop-blur-md sticky top-0 z-30">
                <button onClick={handleBack} className="flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-black dark:hover:text-white transition-colors">
                    <ChevronLeft size={20} /> Back Home
                </button>
            </header>

            <main className="max-w-3xl mx-auto px-6 py-12 sm:py-20">
                <div className="flex items-center gap-4 mb-8">
                    {getIcon()}
                    <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-black dark:text-white">
                        {title}
                    </h1>
                </div>

                <div className="prose prose-slate dark:prose-invert max-w-none prose-h2:text-xl prose-h2:font-bold prose-p:text-gray-600 dark:prose-p:text-gray-400 prose-li:text-gray-600 dark:prose-li:text-gray-400">
                    {content}
                </div>
            </main>
        </div>
    );
};

export default GuidelinesPage;
