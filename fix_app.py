file_path = r'e:\AntiGravity Folders n Projects\The THIRTY DAY - CHALLENGE\khanTalk-aplha\frontend\src\App.tsx'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

# New PREFLIGHT block (lines 308-502 in original, 0-indexed 307-501)
new_preflight = r"""    if (screen === 'PREFLIGHT') {
        return (
            <div className="relative min-h-[100dvh] bg-white dark:bg-[#0a0a0a] text-slate-900 dark:text-slate-100 font-sans antialiased flex flex-col">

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

"""

# Replace lines 308-502 (0-indexed 307-501) with the new block
new_lines = lines[:307] + [new_preflight] + lines[502:]
content = ''.join(new_lines)

# Update imports
content = content.replace(
    "import { Send, Users, LogOut, Settings, Power } from 'lucide-react';",
    "import { Send, Users, MessageSquare, FastForward, Sun, Moon } from 'lucide-react';"
)

# Replace BerryLogo with MessageSquare in the chat screen header
content = content.replace('<BerryLogo className="w-7 h-7" glow={true} />', '<MessageSquare className="w-7 h-7 text-vibrantBlue" />')
content = content.replace('ChatBerry', 'ChatJeen')

# Fix WebSocket URL to be dynamic
content = content.replace(
    "const ws = new WebSocket(`ws://localhost:8000/ws?username=${encodeURIComponent(username || 'Someone')}`);",
    "const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';\n        const host = window.location.host;\n        const userLang = navigator.language.split('-')[0] || 'en';\n        const wsUrl = `${protocol}//${host}/ws?username=${encodeURIComponent(username || 'Someone')}&lang=${encodeURIComponent(userLang)}`;\n        const ws = new WebSocket(wsUrl);"
)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print(f"Done. File now has {content.count(chr(10)) + 1} lines.")
