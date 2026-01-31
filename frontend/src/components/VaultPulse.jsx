import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';

export function VaultPulse() {
    const { currentUser } = useAuth();
    const [score, setScore] = useState(100);

    // Poll for score to update ambient bg
    useEffect(() => {
        const fetchScore = async () => {
            try {
                const uid = currentUser?.uid || "default_user";
                const res = await fetch('http://localhost:8000/analysis/report', {
                    headers: { 'X-User-ID': uid }
                });
                if (res.ok) {
                    const data = await res.json();
                    setScore(data.global_score);
                }
            } catch (e) {
                // Keep default
            }
        };

        fetchScore();
        const interval = setInterval(fetchScore, 5000); // Check every 5s
        return () => clearInterval(interval);
    }, [currentUser]);

    // Determine state
    let state = 'secure';
    if (score < 50) state = 'critical';
    else if (score < 80) state = 'warning';

    // Animation Variants
    const variants = {
        secure: {
            background: [
                "radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.15) 0%, rgba(255, 255, 255, 0) 50%)",
                "radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.05) 0%, rgba(255, 255, 255, 0) 60%)",
                "radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.15) 0%, rgba(255, 255, 255, 0) 50%)",
            ],
            transition: { duration: 8, repeat: Infinity, ease: "easeInOut" }
        },
        warning: {
            background: [
                "radial-gradient(circle at 50% 50%, rgba(249, 115, 22, 0.15) 0%, rgba(255, 255, 255, 0) 40%)",
                "radial-gradient(circle at 50% 50%, rgba(249, 115, 22, 0.25) 0%, rgba(255, 255, 255, 0) 45%)",
                "radial-gradient(circle at 50% 50%, rgba(249, 115, 22, 0.15) 0%, rgba(255, 255, 255, 0) 40%)",
            ],
            transition: { duration: 3, repeat: Infinity, ease: "easeInOut" }
        },
        critical: {
            background: [
                "radial-gradient(circle at 50% 50%, rgba(239, 68, 68, 0.15) 0%, rgba(255, 255, 255, 0) 40%)",
                "radial-gradient(circle at 50% 50%, rgba(239, 68, 68, 0.2) 0%, rgba(255, 255, 255, 0) 40%)",
                "radial-gradient(circle at 50% 50%, rgba(239, 68, 68, 0.15) 0%, rgba(255, 255, 255, 0) 40%)",
            ],
            transition: { duration: 4, repeat: Infinity, ease: "easeInOut" }
        }
    };

    return (
        <div className="fixed inset-0 pointer-events-none z-[-1] overflow-hidden bg-[#F2EDEB]">
            <motion.div
                className="absolute inset-0 w-full h-full"
                animate={state}
                variants={variants}
            />
            {/* Grid Overlay */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(34,31,32,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(34,31,32,0.03)_1px,transparent_1px)] bg-[size:40px_40px]"></div>
        </div>
    );
}
