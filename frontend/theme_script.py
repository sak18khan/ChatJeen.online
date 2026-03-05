import re

filepath = 'e:/AntiGravity Folders n Projects/The THIRTY DAY - CHALLENGE/khanTalk-aplha/frontend/src/App.tsx'

with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update imports
content = content.replace(
    "import { Send, Users, Power, UserCheck, Zap, Lock, MessageSquare, ShieldCheck, FastForward } from 'lucide-react';",
    "import { Send, Users, Power, UserCheck, Zap, Lock, MessageSquare, ShieldCheck, FastForward, Sun, Moon } from 'lucide-react';"
)

# 2. Add state and effect
state_injection = """export default function App() {
    const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');

    useEffect(() => {
        if (isDarkMode) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
        }
    }, [isDarkMode]);"""

content = content.replace("export default function App() {", state_injection)

# 3. Add toggle to Preflight (top-right)
preflight_header_find = """                {/* Top-Left Branding */}
                <div className="absolute top-6 left-6 sm:top-8 sm:left-8 z-30 flex items-center gap-2">
                    <MessageSquare className="w-8 h-8 text-vibrantBlue" />
                    <span className="text-xl font-bold tracking-tight text-white/90">ChatJeen</span>
                </div>"""

preflight_header_replace = """                {/* Top-Left Branding */}
                <div className="absolute top-6 left-6 sm:top-8 sm:left-8 z-30 flex items-center gap-2">
                    <MessageSquare className="w-8 h-8 text-vibrantBlue" />
                    <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white/90">ChatJeen</span>
                </div>
                
                {/* Theme Toggle (Top Right) */}
                <div className="absolute top-6 right-6 sm:top-8 sm:right-8 z-30">
                    <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 rounded-full bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-300 hover:bg-black/10 dark:hover:bg-white/20 transition-all border border-black/10 dark:border-white/10 shadow-sm">
                        {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                    </button>
                </div>"""

content = content.replace(preflight_header_find, preflight_header_replace)

# 4. Add toggle to Chat Header
chat_header_find = """                <div className="flex items-center gap-1 sm:gap-2">
                </div>"""

chat_header_replace = """                <div className="flex items-center gap-1 sm:gap-2">
                    <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 sm:p-2.5 rounded-full bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-300 hover:bg-black/10 dark:hover:bg-white/20 transition-all border border-black/10 dark:border-white/10 shadow-sm ml-2">
                        {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
                    </button>
                </div>"""

content = content.replace(chat_header_find, chat_header_replace)


# 5. Class Replacements (Regex in className attributes only if possible, but global replace is fine for these distinct strings)
replacements = [
    # General Backgrounds
    ("bg-black", "bg-white dark:bg-black"),
    ("bg-[#111]", "bg-gray-100 dark:bg-[#111]"),
    ("bg-[#1a1a1a]", "bg-gray-200 dark:bg-[#1a1a1a]"),
    ("bg-[#111111]/80", "bg-white/90 dark:bg-[#111111]/80"),
    ("bg-white/5", "bg-black/5 dark:bg-white/5"),
    ("bg-white/10", "bg-black/5 dark:bg-white/10"),
    ("bg-transparent text-white", "bg-transparent text-slate-900 dark:text-white"),
    ("bg-gradient-to-b from-[#111] to-black", "bg-gradient-to-b from-gray-100 to-white dark:from-[#111] dark:to-black"),

    # Text Colors
    ("text-slate-100", "text-slate-900 dark:text-slate-100"),
    ("text-white", "text-slate-900 dark:text-white"),
    ("text-white/90", "text-slate-800 dark:text-white/90"),
    ("text-[#F2F2F7]", "text-slate-900 dark:text-[#F2F2F7]"),
    ("text-gray-400", "text-gray-600 dark:text-gray-400"),
    ("text-gray-300", "text-gray-700 dark:text-gray-300"),
    ("text-gray-500", "text-gray-500 dark:text-gray-400"),

    # Borders
    ("border-white/10", "border-black/5 dark:border-white/10"),
    ("border-white/5", "border-black/5 dark:border-white/5"),
    ("border-white/20", "border-black/10 dark:border-white/20"),
    ("border-vibrantBlue/30", "border-vibrantBlue/20 dark:border-vibrantBlue/30"),
]

for old, new in replacements:
    content = content.replace(old, new)


# Specifically fix SVG stroke colors for Preflight graphic to adapt to light/dark
# textConnect and textInstantly gradients
content = content.replace('stopColor="#ffffff"', 'stopColor="currentColor"')
content = content.replace('fill="#ffffff"', 'fill="currentColor"')
content = content.replace('fill="white"', 'fill="currentColor"')
# The animated-flow needs some text adaptation, it relies on currentColor if we change the class
content = content.replace('className="font-bold tracking-tight font-sans"', 'className="font-bold tracking-tight font-sans text-slate-900 dark:text-white"')

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated App.tsx!")
