import { useState, useEffect, useRef } from 'react';
import { Smile, X } from 'lucide-react';

const EMOJIS = [
    '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇',
    '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚',
    '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🤩',
    '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '☹️', '😣',
    '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬',
    '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🤔',
    '❤️', '🔥', '✨', '👍', '👎', '✌️', '🤞', '🤌', '👋', '🙌',
    '🎉', '💀', '👀', '💯', '🚀', '👽', '👻', '🤖', '💩', '🤡'
];

interface MediaPickerProps {
    onSelectEmoji: (emoji: string) => void;
    disabled?: boolean;
}

export default function MediaPicker({ onSelectEmoji, disabled }: MediaPickerProps) {
    const [isOpen, setIsOpen] = useState(false);
    const popoverRef = useRef<HTMLDivElement>(null);

    // Close popover when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelectEmoji = (emoji: string) => {
        onSelectEmoji(emoji);
        // We do not close the emoji popover immediately so they can type multiple
    };

    return (
        <div className="relative flex items-center" ref={popoverRef}>
            <button
                type="button"
                disabled={disabled}
                onClick={() => setIsOpen(!isOpen)}
                className={`flex-shrink-0 h-[44px] w-[44px] rounded-full flex items-center justify-center transition-colors duration-300 ${isOpen ? 'text-vibrantBlue bg-white/10' : 'text-gray-400 hover:text-vibrantBlue hover:bg-white/5'} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                title="Emojis"
            >
                <Smile size={20} />
            </button>

            {/* Emoji Popover */}
            {isOpen && (
                <div className="fixed sm:absolute bottom-0 sm:bottom-[60px] left-0 sm:left-auto md:-left-12 w-full sm:w-[350px] h-[50dvh] sm:h-[350px] bg-[#1a1a1a] border border-white/10 rounded-t-[24px] sm:rounded-2xl shadow-[0_-10px_40px_rgba(0,0,0,0.5)] sm:shadow-[0_10px_40px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden z-50 animate-fadeSlideUp sm:mb-0">
                    {/* Header */}
                    <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#222]">
                        <h3 className="text-white font-medium">Emojis</h3>
                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            className="text-gray-400 hover:text-white transition-colors"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    {/* Emoji Content */}
                    <div className="flex-1 overflow-y-auto custom-scrollbar p-3">
                        <div className="text-center text-sm text-gray-400 mb-4 px-4 pb-2 border-b border-white/5">
                            Pro tip: Type <span className="text-vibrantBlue font-mono bg-vibrantBlue/10 px-1 py-0.5 rounded">:smile</span> in the chat box to quickly search and insert emojis!
                        </div>
                        <div className="grid grid-cols-6 sm:grid-cols-7 gap-2">
                            {EMOJIS.map((emoji, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => handleSelectEmoji(emoji)}
                                    className="text-2xl hover:bg-white/10 rounded-lg aspect-square flex items-center justify-center transition-colors duration-200 active:scale-90"
                                >
                                    {emoji}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
