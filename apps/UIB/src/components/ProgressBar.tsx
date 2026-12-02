import { useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';

export default function ProgressBar() {
    const [progress, setProgress] = useState(0);
    const [visible, setVisible] = useState(false);
    const location = useLocation();
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        // Démarrer la barre
        setVisible(true);
        setProgress(0);

        // Phase 1 : montée rapide à 30%
        const t1 = setTimeout(() => setProgress(30), 50);
        // Phase 2 : montée à 60%
        const t2 = setTimeout(() => setProgress(60), 200);
        // Phase 3 : montée à 80%
        const t3 = setTimeout(() => setProgress(80), 400);
        // Phase 4 : compléter à 100%
        const t4 = setTimeout(() => setProgress(100), 600);
        // Phase 5 : masquer la barre
        timeoutRef.current = setTimeout(() => {
            setVisible(false);
            setProgress(0);
        }, 900);

        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
            clearTimeout(t3);
            clearTimeout(t4);
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, [location.pathname, location.hash]);

    if (!visible && progress === 0) return null;

    return (
        <div
            className="fixed top-0 left-0 right-0 z-[9999] h-[3px] pointer-events-none"
            style={{ opacity: visible ? 1 : 0, transition: 'opacity 300ms ease-out' }}
        >
            <div
                className="h-full bg-gradient-to-r from-[#009B4D] via-[#00599C] to-[#009B4D] shadow-lg"
                style={{
                    width: `${progress}%`,
                    transition: progress === 0 ? 'none' : 'width 400ms cubic-bezier(0.4, 0, 0.2, 1)',
                    boxShadow: '0 0 10px rgba(0, 89, 156, 0.5), 0 0 5px rgba(0, 155, 77, 0.3)',
                }}
            />
        </div>
    );
}
