/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'San Francisco', 'Helvetica Neue', 'sans-serif'],
            },
            colors: {
                vibrantBlue: '#007BFF',
                chatBg: '#0f172a', /* Slate 900 */
                primaryAccent: '#0ea5e9', /* Sky 500 */
                chatBubbleMy: '#0284c7', /* Sky 600 */
                chatBubbleStranger: '#475569', /* Slate 600 */
                systemText: '#94a3b8', /* Slate 400 */
                m3Bg: '#fbfdf8',
                m3Surface: '#fdfbff',
                m3SurfaceVariant: '#e1e2e8',
                m3Primary: '#0061a4',
                m3SecondaryContainer: '#d1e4ff',
                m3OnSecondaryContainer: '#001d36',
                m3Text: '#1a1c1e',
                m3TextVariant: '#43474e',
                m3BubbleMy: '#d1e4ff',
                m3BubbleStranger: '#e1e2e8',
            },
            boxShadow: {
                'm3-elevation-1': '0px 1px 2px 0px rgba(0, 0, 0, 0.3), 0px 1px 3px 1px rgba(0, 0, 0, 0.15)',
                'm3-elevation-2': '0px 1px 2px 0px rgba(0, 0, 0, 0.3), 0px 2px 6px 2px rgba(0, 0, 0, 0.15)',
                'm3-elevation-3': '0px 1px 3px 0px rgba(0, 0, 0, 0.3), 0px 4px 8px 3px rgba(0, 0, 0, 0.15)',
            },
            animation: {
                softPulse: 'softPulse 2.5s ease-in-out infinite',
                pulseSearch: 'pulseSearch 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                fadeSlideUp: 'fadeSlideUp 0.3s ease-out forwards',
                shimmer: 'shimmer 2s infinite linear',
            },
            keyframes: {
                softPulse: {
                    '0%, 100%': { opacity: '0.4', transform: 'scale(1)' },
                    '50%': { opacity: '1', transform: 'scale(1.15)' },
                },
                pulseSearch: {
                    '0%, 100%': { opacity: '1' },
                    '50%': { opacity: '.5' },
                },
                fadeSlideUp: {
                    '0%': { opacity: '0', transform: 'translateY(10px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                shimmer: {
                    '0%': { backgroundPosition: '-200% 0' },
                    '100%': { backgroundPosition: '200% 0' },
                }
            }
        },
    },
    plugins: [],
}
