import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Key, Lock, AlertTriangle, HelpCircle, CheckCircle, ArrowRight, ArrowLeft } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const QUESTIONS = [
    { id: 'q1', text: "What was the name of your first pet?" },
    { id: 'q2', text: "In what city were you born?" },
    { id: 'q3', text: "What is your mother's maiden name?" }
];

export function MasterKeyPrompt({ isOpen, onClose, onSuccess }) {
    const { currentUser } = useAuth();
    const [keyInput, setKeyInput] = useState('');
    const [error, setError] = useState(null);
    const [mode, setMode] = useState('VERIFY'); // VERIFY | RECOVER | SUCCESS

    // Recovery State
    const [recoveryAnswers, setRecoveryAnswers] = useState({ q1: '', q2: '', q3: '' });
    const [recoveredKey, setRecoveredKey] = useState(null);

    const handleVerifySubmit = async (e) => {
        e.preventDefault();
        setError(null);

        try {
            const uid = currentUser?.uid || "default_user";
            const res = await fetch('http://localhost:8000/auth/verify-key', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-User-ID': uid },
                body: JSON.stringify({ key: keyInput })
            });
            const data = await res.json();

            if (data.valid) {
                onSuccess(keyInput);
                onClose();
            } else {
                setError("Incorrect Master Key.");
            }
        } catch (err) {
            setError("Verification failed.");
        }
    };

    const handleRecoverySubmit = async (e) => {
        e.preventDefault();
        setError(null);

        try {
            const uid = currentUser?.uid || "default_user";
            const payload = [
                { id: 'q1', answer: recoveryAnswers.q1 },
                { id: 'q2', answer: recoveryAnswers.q2 },
                { id: 'q3', answer: recoveryAnswers.q3 }
            ];

            const res = await fetch('http://localhost:8000/auth/recover-key', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-User-ID': uid },
                body: JSON.stringify({ answers: payload })
            });

            if (res.ok) {
                const data = await res.json();
                setRecoveredKey(data.master_key);
                setMode('SUCCESS');
            } else {
                setError("Incorrect answers. Please try again.");
            }
        } catch (err) {
            setError("Recovery failed.");
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="relative w-full max-w-md bg-[#221F20] border border-[#506EF5]/30 rounded-2xl shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="bg-[#1a1818] p-6 border-b border-white/5 flex items-center gap-4">
                    <div className="p-3 bg-[#506EF5]/10 rounded-full">
                        <Lock className="w-6 h-6 text-[#506EF5]" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white">
                            {mode === 'VERIFY' ? 'Security Check' : mode === 'RECOVER' ? 'Account Recovery' : 'Key Retrieved'}
                        </h2>
                        <p className="text-white/40 text-sm">
                            {mode === 'VERIFY' ? 'Master Key Required' : mode === 'RECOVER' ? 'Answer Security Questions' : 'Success'}
                        </p>
                    </div>
                </div>

                <div className="p-8">
                    {mode === 'VERIFY' && (
                        <>
                            <p className="text-white/60 text-sm mb-6 leading-relaxed">
                                This vault is encrypted. Please enter your <strong>Master Key</strong> to decrypt and view sensitive credentials.
                            </p>

                            <form onSubmit={handleVerifySubmit} className="space-y-4">
                                <div>
                                    <label className="block text-xs uppercase tracking-wider text-white/30 font-bold mb-2">Master Key</label>
                                    <div className="relative">
                                        <Key className="absolute left-4 top-3.5 w-4 h-4 text-[#506EF5]" />
                                        <input
                                            type="text"
                                            value={keyInput}
                                            onChange={(e) => setKeyInput(e.target.value)}
                                            placeholder="MK-XXXX-XXXX"
                                            className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-11 pr-4 text-white placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-[#506EF5] font-mono text-center tracking-widest uppercase"
                                            autoFocus
                                        />
                                    </div>
                                </div>

                                {error && (
                                    <div className="flex items-center gap-2 text-red-400 text-xs bg-red-500/10 p-3 rounded-lg border border-red-500/20">
                                        <AlertTriangle className="w-4 h-4" />
                                        {error}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    className="w-full py-3 bg-[#506EF5] hover:bg-[#405bd0] text-white font-bold rounded-xl transition-all shadow-lg shadow-[#506EF5]/20 flex items-center justify-center gap-2"
                                >
                                    <span>Authenticate</span>
                                    <ArrowRight className="w-4 h-4" />
                                </button>
                            </form>

                            <div className="mt-6 text-center">
                                <button
                                    onClick={() => setMode('RECOVER')}
                                    className="text-xs text-white/30 hover:text-white transition-colors underline"
                                >
                                    Forgot Master Key?
                                </button>
                            </div>
                        </>
                    )}

                    {mode === 'RECOVER' && (
                        <>
                            <p className="text-white/60 text-sm mb-6 leading-relaxed">
                                Answer your security questions to recover your Master Key.
                            </p>

                            <form onSubmit={handleRecoverySubmit} className="space-y-4">
                                {QUESTIONS.map((q, idx) => (
                                    <div key={q.id}>
                                        <label className="block text-xs uppercase tracking-wider text-white/30 font-bold mb-2">
                                            Question {idx + 1}
                                        </label>
                                        <p className="text-white/80 text-sm mb-2">{q.text}</p>
                                        <input
                                            type="text"
                                            value={recoveryAnswers[q.id]}
                                            onChange={(e) => setRecoveryAnswers({ ...recoveryAnswers, [q.id]: e.target.value })}
                                            placeholder="Your Answer"
                                            className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-white placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-[#506EF5]"
                                            required
                                        />
                                    </div>
                                ))}

                                {error && (
                                    <div className="flex items-center gap-2 text-red-400 text-xs bg-red-500/10 p-3 rounded-lg border border-red-500/20">
                                        <AlertTriangle className="w-4 h-4" />
                                        {error}
                                    </div>
                                )}

                                <div className="flex gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setMode('VERIFY')}
                                        className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                                    >
                                        <ArrowLeft className="w-4 h-4" />
                                        <span>Back</span>
                                    </button>
                                    <button
                                        type="submit"
                                        className="flex-1 py-3 bg-[#506EF5] hover:bg-[#405bd0] text-white font-bold rounded-xl transition-all shadow-lg shadow-[#506EF5]/20"
                                    >
                                        Recover Key
                                    </button>
                                </div>
                            </form>
                        </>
                    )}

                    {mode === 'SUCCESS' && (
                        <div className="text-center space-y-6">
                            <div className="bg-emerald-50 p-4 rounded-full w-16 h-16 flex items-center justify-center mx-auto">
                                <CheckCircle className="w-8 h-8 text-emerald-600" />
                            </div>

                            <div>
                                <h3 className="text-xl font-bold text-white">Key Retrieved</h3>
                                <p className="text-white/60 text-sm mt-2">Your Master Key has been recovered.</p>
                            </div>

                            <div className="bg-white/5 p-6 rounded-2xl border border-white/10">
                                <div className="font-mono text-2xl text-[#506EF5] tracking-widest font-bold break-all">
                                    {recoveredKey}
                                </div>
                                <div className="text-[10px] text-white/30 uppercase mt-2">Write this down</div>
                            </div>

                            <button
                                onClick={onClose}
                                className="w-full py-3 bg-[#506EF5] hover:bg-[#405bd0] text-white font-bold rounded-xl transition-all"
                            >
                                Close
                            </button>
                        </div>
                    )}
                </div>
            </motion.div>
        </div>
    );
}
