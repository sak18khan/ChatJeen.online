import React, { useState } from 'react';
import { ChevronLeft, Flag, CheckCircle, AlertTriangle } from 'lucide-react';

const ReportAbuse = () => {
    const [submitted, setSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        reason: 'Harassment',
        email: '',
        details: ''
    });

    const handleBack = () => {
        window.history.pushState(null, '', '/');
        window.dispatchEvent(new PopStateEvent('popstate'));
        window.scrollTo(0, 0);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        // Simulate form submission
        setTimeout(() => {
            setLoading(false);
            setSubmitted(true);
        }, 1500);
    };

    if (submitted) {
        return (
            <div className="min-h-screen bg-white dark:bg-[#0a0a0a] flex items-center justify-center p-6 text-center">
                <div className="max-w-md space-y-6">
                    <div className="w-20 h-20 bg-green-100 dark:bg-green-500/10 rounded-full flex items-center justify-center mx-auto text-green-600 dark:text-green-400">
                        <CheckCircle size={40} />
                    </div>
                    <h1 className="text-3xl font-black text-black dark:text-white">Report Received</h1>
                    <p className="text-gray-500 dark:text-gray-400">
                        Thank you for helping us keep ChatJeen safe. Our moderation team will review your report shortly.
                    </p>
                    <button
                        onClick={handleBack}
                        className="px-8 py-3 bg-black dark:bg-white text-white dark:text-black rounded-full font-bold hover:scale-105 transition-transform"
                    >
                        Back to Home
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white dark:bg-[#0a0a0a] text-slate-900 dark:text-slate-100 font-sans transition-colors duration-300">
            <header className="w-full h-16 sm:h-20 flex items-center px-6 sm:px-10 border-b border-black/5 dark:border-white/5 bg-white/80 dark:bg-black/80 backdrop-blur-md sticky top-0 z-30">
                <button onClick={handleBack} className="flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-black dark:hover:text-white transition-colors">
                    <ChevronLeft size={20} /> Back Home
                </button>
            </header>

            <main className="max-w-2xl mx-auto px-6 py-12 sm:py-20">
                <div className="space-y-4 mb-10">
                    <div className="flex items-center gap-3">
                        <Flag className="w-8 h-8 text-red-500" />
                        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-black dark:text-white">
                            Report Abuse
                        </h1>
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                        Notice something inappropriate? Report it here. We take user safety seriously and investigate every report.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-sm font-bold uppercase tracking-widest text-gray-400">Reason for Report</label>
                        <select
                            value={formData.reason}
                            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                            className="w-full h-14 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl px-5 text-lg focus:outline-none focus:ring-2 focus:ring-red-500 transition-all text-black dark:text-white"
                        >
                            <option value="Harassment">Harassment</option>
                            <option value="Nudity">Nudity / Sexual Content</option>
                            <option value="Spam">Spam / Advertising</option>
                            <option value="Hate Speech">Hate Speech</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-bold uppercase tracking-widest text-gray-400">Your Email (Optional)</label>
                        <input
                            type="email"
                            placeholder="email@example.com"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            className="w-full h-14 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl px-5 text-lg focus:outline-none focus:ring-2 focus:ring-red-500 transition-all placeholder:text-gray-400 text-black dark:text-white"
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-bold uppercase tracking-widest text-gray-400">Details</label>
                        <textarea
                            placeholder="Please provide more information about what happened..."
                            rows={4}
                            value={formData.details}
                            onChange={(e) => setFormData({ ...formData, details: e.target.value })}
                            className="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl p-5 text-lg focus:outline-none focus:ring-2 focus:ring-red-500 transition-all placeholder:text-gray-400 text-black dark:text-white min-h-[150px]"
                        />
                    </div>

                    <div className="p-4 bg-red-50 dark:bg-red-500/10 rounded-2xl flex items-start gap-3 border border-red-100 dark:border-red-500/20">
                        <AlertTriangle className="text-red-500 shrink-0 mt-0.5" size={18} />
                        <p className="text-xs text-red-600 dark:text-red-400 font-medium leading-relaxed">
                            False reporting is against our terms and may lead to a permanent ban of your IP from ChatJeen.
                        </p>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full py-5 rounded-full text-xl font-black text-white bg-red-500 shadow-lg hover:shadow-red-500/30 active:scale-[0.98] transition-all flex items-center justify-center gap-3 ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
                    >
                        {loading ? 'Submitting...' : 'Submit Report'}
                    </button>
                </form>
            </main>
        </div>
    );
};

export default ReportAbuse;
