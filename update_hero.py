import re

file_path = r'e:\AntiGravity Folders n Projects\The THIRTY DAY - CHALLENGE\khanTalk-aplha\frontend\src\App.tsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

new_ui = """    if (screen === 'PREFLIGHT') {
        return (
            <div className="relative min-h-[100dvh] bg-white dark:bg-black text-slate-900 dark:text-slate-100 font-sans antialiased selection:bg-black/10 dark:selection:bg-white/20 flex flex-col">
                {/* Navigation Bar */}
                <header className="w-full h-16 sm:h-20 flex items-center justify-between px-6 sm:px-10 z-30">
                    <div className="flex items-center gap-3">
                        <MessageSquare className="w-8 h-8 text-black dark:text-white" />
                        <span className="text-xl sm:text-2xl font-bold tracking-tight text-black dark:text-white">ChatJeen</span>
                    </div>
                    <div className="flex items-center gap-4">
                        <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 sm:p-2.5 rounded-full bg-gray-100 dark:bg-[#111] text-gray-800 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-[#222] transition-colors border border-black/5 dark:border-white/5 shadow-sm">
                            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                        </button>
                    </div>
                </header>

                {/* Hero Section */}
                <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 text-center z-20 pb-20">
                    <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tighter text-black dark:text-white mb-6 leading-[1.05]">
                        Chat with Strangers <br className="hidden sm:block" /> Instantly.
                    </h1>
                    
                    <p className="text-lg sm:text-xl text-gray-500 dark:text-gray-400 mb-12 max-w-2xl font-medium tracking-wide">
                        No registration required. 100% Anonymous.
                    </p>

                    <button
                        onClick={() => {
                            setUsername(''); // Clear username to ensure anonymity
                            setScreen('CHAT');
                        }}
                        className="group relative inline-flex items-center justify-center px-8 py-4 sm:px-12 sm:py-6 text-xl sm:text-2xl font-bold tracking-wide text-white bg-black dark:bg-white dark:text-black rounded-full overflow-hidden transition-all duration-300 active:scale-95 shadow-xl hover:shadow-[0_0_40px_rgba(0,0,0,0.2)] dark:hover:shadow-[0_0_40px_rgba(255,255,255,0.2)]"
                    >
                        <span className="relative z-10 flex items-center gap-3">
                            Start Text Chat
                            <FastForward className="w-6 h-6 sm:w-7 sm:h-7 group-hover:translate-x-1 transition-transform duration-300" />
                        </span>
                        <div className="absolute inset-0 bg-white/20 dark:bg-black/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
                    </button>
                </main>
            </div>
        );
    }"""

pattern = re.compile(r"    if \(screen === 'PREFLIGHT'\) \{.*?(?=    return \()", re.DOTALL)
new_content = pattern.sub(new_ui + "\n\n", content)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(new_content)

print(f"Modifications complete.")
