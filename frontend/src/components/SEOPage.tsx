import React from 'react';
import { ChevronRight, Home, MessageSquare, Shield, Clock, Globe, FastForward } from 'lucide-react';

interface FAQ {
    question: string;
    answer: string;
}

interface SEOPageProps {
    path: string;
    title: string;
    description: string;
    heading: string;
    intro: string;
    howItWorks: string;
    benefits: string;
    safety: string;
    faqs: FAQ[];
    ctaRoute: string;
    keyword: string;
}

const SEOPage: React.FC<SEOPageProps> = (props) => {
    const {
        path,
        heading,
        intro,
        howItWorks,
        benefits,
        safety,
        faqs,
        ctaRoute,
        keyword
    } = props;

    const handleNavigate = (route: string) => {
        window.history.pushState(null, '', route);
        window.dispatchEvent(new PopStateEvent('popstate'));
        window.scrollTo(0, 0);
    };

    // FAQ Schema
    const faqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": faqs.map(faq => ({
            "@type": "Question",
            "name": faq.question,
            "acceptedAnswer": {
                "@type": "Answer",
                "text": faq.answer
            }
        }))
    };

    return (
        <article className="min-h-screen bg-white dark:bg-[#0a0a0a] text-slate-900 dark:text-slate-100 font-sans transition-colors duration-300">
            {/* SEO Data (Rendered via useEffect in App.tsx, but structure here for completeness if needed) */}
            <script type="application/ld+json">
                {JSON.stringify(faqSchema)}
            </script>

            <header className="w-full h-16 sm:h-20 flex items-center justify-between px-6 sm:px-10 border-b border-black/5 dark:border-white/5 z-30 bg-white/80 dark:bg-black/80 backdrop-blur-md sticky top-0">
                <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => handleNavigate('/')}>
                    <MessageSquare className="w-7 h-7 text-vibrantBlue" />
                    <span className="text-xl font-bold tracking-tight text-black dark:text-white">ChatJeen</span>
                </div>
                <button
                    onClick={() => handleNavigate(ctaRoute)}
                    className="px-5 py-2 rounded-full bg-black dark:bg-white text-white dark:text-black text-sm font-bold hover:scale-105 transition-transform"
                >
                    Start Chat
                </button>
            </header>

            <main className="max-w-4xl mx-auto px-6 py-12 sm:py-20">
                {/* Breadcrumbs */}
                <nav className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gray-400 mb-8 overflow-x-auto whitespace-nowrap pb-2 no-scrollbar">
                    <button onClick={() => handleNavigate('/')} className="hover:text-vibrantBlue flex items-center gap-1">
                        <Home size={12} /> Home
                    </button>
                    <ChevronRight size={12} />
                    <span className="text-vibrantBlue">{path.replace('/', '').replace('-', ' ')}</span>
                </nav>

                {/* Hero Content */}
                <section className="space-y-6 mb-20 text-center sm:text-left">
                    <h1 className="text-4xl sm:text-6xl font-black tracking-tighter text-black dark:text-white leading-tight">
                        {heading}
                    </h1>
                    <div className="flex flex-wrap justify-center sm:justify-start gap-4 text-sm font-medium text-gray-400">
                        <div className="flex items-center gap-1.5"><Clock size={16} /> 100% Instant</div>
                        <div className="flex items-center gap-1.5"><Shield size={16} /> No Logs</div>
                        <div className="flex items-center gap-1.5"><Globe size={16} /> Global Match</div>
                    </div>
                </section>

                <section className="prose prose-slate dark:prose-invert max-w-none space-y-16">
                    {/* Intro */}
                    <div className="space-y-4">
                        <h2 className="text-2xl sm:text-3xl font-bold text-black dark:text-white">Introduction</h2>
                        <div className="text-lg leading-relaxed text-gray-600 dark:text-gray-400 whitespace-pre-line">
                            {intro}
                        </div>
                    </div>

                    {/* How It Works */}
                    <div className="p-8 sm:p-12 bg-gray-50 dark:bg-white/5 rounded-3xl space-y-8 border border-black/5 dark:border-white/5">
                        <h2 className="text-2xl sm:text-3xl font-bold text-black dark:text-white flex items-center gap-3">
                            <FastForward className="text-vibrantBlue" /> How It Works
                        </h2>
                        <div className="text-lg leading-relaxed text-gray-600 dark:text-gray-400 whitespace-pre-line">
                            {howItWorks}
                        </div>
                    </div>

                    {/* Benefits */}
                    <div className="space-y-4">
                        <h2 className="text-2xl sm:text-3xl font-bold text-black dark:text-white">Why Choose {keyword}?</h2>
                        <div className="text-lg leading-relaxed text-gray-600 dark:text-gray-400 whitespace-pre-line">
                            {benefits}
                        </div>
                    </div>

                    {/* Safety */}
                    <div className="p-8 sm:p-12 border-2 border-vibrantBlue/20 bg-vibrantBlue/5 rounded-3xl space-y-6">
                        <h2 className="text-2xl sm:text-3xl font-bold text-black dark:text-white flex items-center gap-3">
                            <Shield className="text-vibrantBlue" /> Your Safety First
                        </h2>
                        <div className="text-lg leading-relaxed text-gray-600 dark:text-gray-400 whitespace-pre-line">
                            {safety}
                        </div>
                        <button 
                            onClick={() => handleNavigate('/safety-tips')}
                            className="text-vibrantBlue font-bold hover:underline"
                        >
                            Read our full Safety Tips →
                        </button>
                    </div>

                    {/* FAQ Section */}
                    <div className="space-y-8">
                        <h2 className="text-2xl sm:text-3xl font-bold text-black dark:text-white">Frequently Asked Questions</h2>
                        <div className="space-y-4">
                            {faqs.map((faq, index) => (
                                <details key={index} className="group border border-black/5 dark:border-white/5 rounded-2xl p-6 transition-all hover:bg-gray-50 dark:hover:bg-white/5">
                                    <summary className="text-lg font-bold text-black dark:text-white list-none cursor-pointer flex justify-between items-center capitalize">
                                        {faq.question}
                                        <ChevronRight className="w-5 h-5 text-gray-300 group-open:rotate-90 transition-transform" />
                                    </summary>
                                    <div className="mt-4 text-gray-500 dark:text-gray-400 leading-relaxed">
                                        {faq.answer}
                                    </div>
                                </details>
                            ))}
                        </div>
                    </div>

                    {/* CTA Section */}
                    <section className="py-20 text-center space-y-8 border-t border-black/5 dark:border-white/5">
                        <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-black dark:text-white">
                            Ready to dive in?
                        </h2>
                        <p className="text-gray-500 dark:text-gray-400 text-lg">
                            Experience the best {keyword} experience today.
                        </p>
                        <button
                            onClick={() => handleNavigate(ctaRoute)}
                            className="inline-flex items-center gap-3 px-12 py-6 text-2xl font-black text-white bg-vibrantBlue rounded-full shadow-[0_20px_50px_rgba(0,123,255,0.3)] hover:shadow-[0_25px_60px_rgba(0,123,255,0.5)] active:scale-95 transition-all"
                        >
                            Start Now
                            <FastForward size={24} />
                        </button>
                    </section>
                </section>
            </main>
        </article>
    );
};

export default SEOPage;
