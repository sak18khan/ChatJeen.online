import re

with open('frontend/src/App.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add interests state
content = content.replace(
    "const [username, setUsername] = useState('');",
    "const [username, setUsername] = useState('');\n    const [interests, setInterests] = useState('');"
)

# 2. Update WebSocket URL
if "const queryParams" not in content and "interests" not in content.split("wsUrl.replace")[0]:
    ws_code = """        const wsUrl = baseUrl.replace(/^https?/, 'wss');
        const ws = new WebSocket(`${wsUrl}/ws?username=${encodeURIComponent(username || 'Someone')}&client_id=${clientIdRef.current}`);"""

    new_ws_code = """        const wsUrl = baseUrl.replace(/^https?/, 'wss');
        const params = new URLSearchParams({ 
            username: username || 'Someone', 
            client_id: clientIdRef.current 
        });
        if (interests.trim()) params.append('interests', interests.trim());
        const ws = new WebSocket(`${wsUrl}/ws?${params.toString()}`);"""

    content = content.replace(ws_code, new_ws_code)

# 3. Structural Replacement for layout
# Find where PREFLIGHT starts
preflight_start = content.find("if (screen === 'PREFLIGHT') {")
if preflight_start == -1:
    print("Preflight start not found!")
    exit(1)

# Find where CHAT return starts
chat_return_start = content.find("return (\n        <div className=\"flex flex-col h-[var(--viewport-height,100vh)] bg-black text-[#F2F2F7]")
if chat_return_start == -1:
    print("Chat return start not found!")
    exit(1)

# The content before preflight
before_render = content[:preflight_start]

# The PREFLIGHT block
preflight_block = content[preflight_start:chat_return_start]
# Extract the inner preflight JSX
preflight_jsx_start = preflight_block.find("<div className=\"flex flex-col min-h-[var(--viewport-height,100vh)] bg-black text-slate-100")
preflight_jsx_end = preflight_block.rfind(");\n    }")
if preflight_jsx_start == -1 or preflight_jsx_end == -1:
    print("Could not extract preflight JSX!")
    exit(1)
preflight_jsx = preflight_block[preflight_jsx_start:preflight_jsx_end]

# Extract the CHAT block
chat_block = content[chat_return_start:]
chat_jsx_start = chat_block.find("<div className=\"flex flex-col h-[var(--viewport-height,100vh)] bg-black")
chat_jsx_end = chat_block.rfind(");\n}")
if chat_jsx_start == -1 or chat_jsx_end == -1:
    print("Could not extract chat JSX!")
    exit(1)
chat_jsx = chat_block[chat_jsx_start:chat_jsx_end]

# Extract the header from CHAT JSX
header_start = chat_jsx.find("<header")
header_end = chat_jsx.find("</header>") + 9
if header_start != -1 and header_end != -1:
    header_jsx = chat_jsx[header_start:header_end]
    chat_jsx_without_header = chat_jsx[:header_start] + chat_jsx[header_end:]
else:
    header_jsx = ""
    chat_jsx_without_header = chat_jsx

# 1. Remove the Top-Left Branding since we'll use the unified header
brand_start = preflight_jsx.find("{/* Top-Left Branding */}")
if brand_start != -1:
    brand_end = preflight_jsx.find("</div>", brand_start) + 6
    preflight_jsx = preflight_jsx[:brand_start] + preflight_jsx[brand_end:]

# 2. Add interests input field to preflight_jsx
username_input_chunk = """                            <div className="w-full bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.37)] focus-within:ring-2 focus-within:ring-vibrantBlue/50 focus-within:bg-white/15 transition-all duration-300 mb-6 flex items-center px-4 py-1.5 h-16 relative overflow-hidden">
                                <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none"></div>
                                <Users className="text-gray-300 mr-3 shrink-0 relative z-10" size={22} />
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="What should we call you tonight?"
                                    className="bg-transparent text-white placeholder-gray-400 w-full focus:outline-none text-[17px] font-medium relative z-10"
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && username.trim().length >= 3) {
                                            setScreen('CHAT');
                                        }
                                    }}
                                    autoFocus
                                />
                            </div>"""

interests_input_chunk = username_input_chunk + """

                            <div className="w-full bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.37)] focus-within:ring-2 focus-within:ring-vibrantBlue/50 focus-within:bg-white/15 transition-all duration-300 mb-6 flex items-center px-4 py-1.5 h-16 relative overflow-hidden">
                                <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none"></div>
                                <span className="text-gray-300 mr-3 shrink-0 relative z-10 font-bold">#</span>
                                <input
                                    type="text"
                                    value={interests}
                                    onChange={(e) => setInterests(e.target.value)}
                                    placeholder="Interests (comma-separated, optional)"
                                    className="bg-transparent text-white placeholder-gray-400 w-full focus:outline-none text-[17px] font-medium relative z-10"
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && username.trim().length >= 3) {
                                            setScreen('CHAT');
                                        }
                                    }}
                                />
                            </div>"""

preflight_jsx = preflight_jsx.replace(username_input_chunk, interests_input_chunk)

# Modify header JSX to conditionally style based on screen using a wrapper if needed
# Actually, it's safer to just replace it directly
header_status_regex = r"(<div className=\"flex items-center gap-2 bg-black/40[^>]*>.*?</div>)"
header_jsx = re.sub(header_status_regex, r"{screen === 'CHAT' && (\1)}", header_jsx, flags=re.DOTALL)

# Format the final unified render:
unified_render_block = f"""
    // Return unified wrapper
    return (
        <div className="flex flex-col h-[var(--viewport-height,100vh)] bg-black text-[#F2F2F7] font-sans antialiased selection:bg-[#0A84FF]/30 transition-colors duration-300 relative overflow-hidden">
            {header_jsx}
            
            {{/* PREFLIGHT STAGE */}}
            <div className={{`absolute inset-0 top-[56px] sm:top-[64px] z-20 flex flex-col bg-black overflow-y-auto custom-scrollbar transition-all duration-700 ease-in-out ${{screen === 'PREFLIGHT' ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 -translate-y-8 pointer-events-none'}}`}}>
                {preflight_jsx.replace('min-h-[var(--viewport-height,100vh)]', 'min-h-[calc(var(--viewport-height,100vh)-64px)]')}
            </div>
            
            {{/* CHAT STAGE */}}
            <div className={{`absolute inset-0 top-[56px] sm:top-[64px] z-10 flex flex-col bg-black overflow-hidden transition-all duration-700 ease-in-out ${{screen === 'CHAT' ? 'opacity-100 translate-y-0 pointer-events-auto delay-300' : 'opacity-0 translate-y-8 pointer-events-none'}}`}}>
                {chat_jsx_without_header.replace('<div className="flex flex-col h-[var(--viewport-height,100vh)] bg-black text-[#F2F2F7] font-sans antialiased selection:bg-[#0A84FF]/30 transition-colors duration-300">', '')[:-6]}
            </div>
        </div>
    );
}}
"""

new_content = before_render + unified_render_block
with open('frontend/src/App.tsx', 'w', encoding='utf-8') as f:
    f.write(new_content)
    print("Successfully updated frontend/src/App.tsx")
