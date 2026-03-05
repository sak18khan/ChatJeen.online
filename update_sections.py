import re

with open('frontend/src/App.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

start_marker = "{/* SECTION 1: What is ChatJeen? */}"
end_marker = "                        {/* Sticky CTA Button */}"

start_idx = content.find(start_marker)
end_idx = content.find(end_marker)

if start_idx == -1 or end_idx == -1:
    print("Could not find markers.")
    exit(1)

new_sections = """{/* SECTION 1: How It Works */}
                        <section className="w-full">
                            <h2 className="text-3xl sm:text-4xl font-bold mb-12 tracking-tight text-white text-center">How It Works</h2>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 flex-col md:flex-row">
                                {/* Step 1 */}
                                <div className="glass-card p-8 rounded-[28px] flex flex-col items-center text-center transform transition-transform duration-300 hover:-translate-y-2">
                                    <div className="w-16 h-16 rounded-2xl bg-vibrantBlue/20 border border-vibrantBlue/30 flex items-center justify-center mb-6 text-vibrantBlue">
                                        <UserCheck size={32} />
                                    </div>
                                    <h3 className="text-xl font-bold text-white mb-3 tracking-wide">1. Enter Name</h3>
                                    <p className="text-gray-400 text-[15px] leading-relaxed">
                                        No accounts or passwords. Just pick a handle and optionally list your interests to get started instantly.
                                    </p>
                                </div>

                                {/* Step 2 */}
                                <div className="glass-card p-8 rounded-[28px] flex flex-col items-center text-center transform transition-transform duration-300 hover:-translate-y-2">
                                    <div className="w-16 h-16 rounded-2xl bg-[#A855F7]/20 border border-[#A855F7]/30 flex items-center justify-center mb-6 text-[#A855F7]">
                                        <Zap size={32} />
                                    </div>
                                    <h3 className="text-xl font-bold text-white mb-3 tracking-wide">2. Get Matched</h3>
                                    <p className="text-gray-400 text-[15px] leading-relaxed">
                                        Our fast matching system pairs you instantly with a random stranger globally based on availability.
                                    </p>
                                </div>

                                {/* Step 3 */}
                                <div className="glass-card p-8 rounded-[28px] flex flex-col items-center text-center transform transition-transform duration-300 hover:-translate-y-2">
                                    <div className="w-16 h-16 rounded-2xl bg-[#22C55E]/20 border border-[#22C55E]/30 flex items-center justify-center mb-6 text-[#22C55E]">
                                        <Lock size={32} />
                                    </div>
                                    <h3 className="text-xl font-bold text-white mb-3 tracking-wide">3. Chat Privately</h3>
                                    <p className="text-gray-400 text-[15px] leading-relaxed">
                                        Converse safely in a secure, encrypted void where zero logs exist and messages vaporize upon disconnect.
                                    </p>
                                </div>
                            </div>
                        </section>

                        {/* SECTION 2: Features */}
                        <section className="w-full">
                            <div className="glass-card rounded-[32px] p-8 sm:p-12 border border-white/10 shadow-2xl overflow-hidden relative">
                                <div className="absolute top-0 left-0 w-64 h-64 bg-[#A855F7]/10 rounded-full blur-[80px] -z-10 pointer-events-none"></div>

                                <h2 className="text-3xl sm:text-4xl font-bold mb-10 tracking-tight text-white flex items-center gap-4">
                                    <Zap className="text-[#A855F7]" size={40} />
                                    Features
                                </h2>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="flex items-start gap-4">
                                        <div className="p-3 rounded-xl bg-white/5 border border-white/10 mt-1 shrink-0">
                                            <Users className="text-gray-300" size={24} />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-bold text-white mb-2">Real-Time Matching</h3>
                                            <p className="text-gray-400 text-[15px] leading-relaxed">
                                                Jump between anonymous chats blazingly fast with a single tap, maintained by low-latency WebSockets.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-4">
                                        <div className="p-3 rounded-xl bg-white/5 border border-white/10 mt-1 shrink-0">
                                            <MessageSquare className="text-gray-300" size={24} />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-bold text-white mb-2">Rich Media Support</h3>
                                            <p className="text-gray-400 text-[15px] leading-relaxed">
                                                Express yourself beautifully with built-in Emoji selections and integrated GIF support directly within the chat interface.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-4 md:col-span-2">
                                        <div className="p-3 rounded-xl bg-white/5 border border-white/10 mt-1 shrink-0">
                                            <Zap className="text-gray-300" size={24} />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-bold text-white mb-2">Mobile-First Interface</h3>
                                            <p className="text-gray-400 text-[15px] leading-relaxed">
                                                Designed perfectly for small screens with dynamic viewports, safe-area insets, and thumb-zone optimization for an effortless experience.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* SECTION 3: Community Guidelines */}
                        <section className="flex flex-col items-center text-center">
                            <h2 className="text-3xl sm:text-4xl font-bold mb-8 tracking-tight text-white flex items-center justify-center gap-4">
                                <ShieldCheck className="text-[#22C55E]" size={40} />
                                Community Guidelines
                            </h2>
                            <div className="glass-card p-8 sm:p-12 rounded-[32px] w-full max-w-3xl flex flex-col items-center text-center shadow-2xl border-l-[4px] border-l-[#22C55E]">
                                <p className="text-lg sm:text-xl text-gray-300 leading-relaxed mb-6">
                                    ChatJeen relies on a foundation of <span className="text-white font-semibold">mutual respect.</span> We employ AI-assisted heuristics to quickly mute toxic behavior, but safety begins with you.
                                </p>
                                <p className="text-lg sm:text-xl text-gray-300 leading-relaxed">
                                    Always remember there's a real human on the other end of the line. <span className="text-white font-semibold">Keep it clean, stay respectful, and never share identifiable data.</span> Let's keep the void a warm place.
                                </p>
                            </div>
                        </section>
"""

new_content = content[:start_idx] + new_sections + "\n" + content[end_idx:]

with open('frontend/src/App.tsx', 'w', encoding='utf-8') as f:
    f.write(new_content)
    
print("Updated successfully")
