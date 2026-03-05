import { useState, useEffect, useRef } from 'react';

export function useSessionTimer(isActive: boolean) {
    const [chatTime, setChatTime] = useState(0);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        if (isActive) {
            setChatTime(0);
            timerRef.current = setInterval(() => {
                setChatTime(prev => prev + 1);
            }, 1000);
        } else {
            if (timerRef.current) clearInterval(timerRef.current);
            setChatTime(0);
        }
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [isActive]);

    const formattedTime = (() => {
        const m = Math.floor(chatTime / 60).toString().padStart(2, '0');
        const s = (chatTime % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    })();

    return { chatTime, formattedTime };
}
