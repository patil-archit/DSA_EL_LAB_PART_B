import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, Key, CheckCircle, ArrowRight, HelpCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const QUESTIONS = [
    { id: 'q1', text: "What was the name of your first pet?" },
    { id: 'q2', text: "In what city were you born?" },
    { id: 'q3', text: "What is your mother's maiden name?" },
    { id: 'q4', text: "What was the make of your first car?" },
    { id: 'q5', text: "What is your favorite book?" }
];

export function KeySetupModal({ onComplete }) {
    const { currentUser } = useAuth();
    const [step, setStep] = useState(1); // 1: Questions, 2: Reveal Key
    const [answers, setAnswers] = useState({ q1: '', q2: '', q3: '' });
    const [generatedKey, setGeneratedKey] = useState(null);
    const [error, setError] = useState(null);

    const handleSubmitAnswers = async (e) => {
        e.preventDefault();
        setError(null);

        // Prepare payload: Just taking first 3 static questions for simplicity in this lab
        const payload = [
            { id: 'q1', question: QUESTIONS[0].text, answer: answers.q1 },
            { id: 'q2', question: QUESTIONS[1].text, answer: answers.q2 },
            { id: 'q3', question: QUESTIONS[2].text, answer: answers.q3 },
        ];

        try {
            const uid = currentUser?.uid || "default_user";
            const res = await fetch('http://localhost:8000/auth/setup-keys', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-User-ID': uid },
                body: JSON.stringify({ questions: payload })
            });
            const data = await res.json();

            if (data.master_key) {
                setGeneratedKey(data.master_key);
                setStep(2);
            } else {
                setError("Setup failed: " + (data.detail || "Unknown error"));
            }
        } catch (err) {
            setError("Network error.");
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-full max-w-lg bg-white rounded-3xl overflow-hidden shadow-2xl relative"
            >
                {/* Decorative header */}
                <div className="h-32 bg-[#221F20] relative overflow-hidden flex items-center justify-center">
                    <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
                    <div className="relative z-10 text-center text-white">
                        <div className="inline-flex p-3 rounded-full bg-white/10 mb-2 skeleton-shine">
                            <Shield className="w-8 h-8 text-[#506EF5]" />
                        </div>
                        <h2 className="text-xl font-bold">Secure Setup</h2>
                    </div>
                </div>

                <div className="p-8">
                    {step === 1 ? (
                        <form onSubmit={handleSubmitAnswers} className="space-y-6">
                            <div className="text-center mb-6">
                                <h3 className="text-lg font-bold text-[#221F20]">Initialize Master Vault</h3>
                                <p className="text-sm text-gray-500">Answer 3 security questions to generate your unique Master Key. You will need this key to view passwords.</p>
                            </div>

                            {/* Question 1 */}
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">Question 1</label>
                                <p className="text-sm font-medium mb-2">{QUESTIONS[0].text}</p>
                                <input
                                    type="text"
                                    required
                                    className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm focus:ring-[#506EF5] focus:border-[#506EF5]"
                                    placeholder="Your Answer"
                                    value={answers.q1}
                                    onChange={e => setAnswers({ ...answers, q1: e.target.value })}
                                />
                            </div>

                            {/* Question 2 */}
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">Question 2</label>
                                <p className="text-sm font-medium mb-2">{QUESTIONS[1].text}</p>
                                <input
                                    type="text"
                                    required
                                    className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm focus:ring-[#506EF5] focus:border-[#506EF5]"
                                    placeholder="Your Answer"
                                    value={answers.q2}
                                    onChange={e => setAnswers({ ...answers, q2: e.target.value })}
                                />
                            </div>

                            {/* Question 3 */}
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">Question 3</label>
                                <p className="text-sm font-medium mb-2">{QUESTIONS[2].text}</p>
                                <input
                                    type="text"
                                    required
                                    className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm focus:ring-[#506EF5] focus:border-[#506EF5]"
                                    placeholder="Your Answer"
                                    value={answers.q3}
                                    onChange={e => setAnswers({ ...answers, q3: e.target.value })}
                                />
                            </div>

                            {error && <p className="text-red-500 text-sm text-center">{error}</p>}

                            <button type="submit" className="w-full py-4 bg-[#221F20] text-white font-bold rounded-xl hover:bg-[#506EF5] transition-all flex items-center justify-center gap-2">
                                Generate Secure Key <ArrowRight className="w-4 h-4" />
                            </button>
                        </form>
                    ) : (
                        <div className="text-center space-y-6">
                            <div className="bg-emerald-50 p-4 rounded-full w-16 h-16 flex items-center justify-center mx-auto">
                                <CheckCircle className="w-8 h-8 text-emerald-600" />
                            </div>

                            <div>
                                <h3 className="text-xl font-bold text-[#221F20]">Your Master Key</h3>
                                <p className="text-sm text-gray-500 mt-2">Write this down. You will need it to verify your identity.</p>
                            </div>

                            <div className="bg-[#221F20] p-6 rounded-2xl relative group">
                                <div className="font-mono text-2xl text-[#506EF5] tracking-widest font-bold break-all">
                                    {generatedKey}
                                </div>
                                <div className="text-[10px] text-gray-500 uppercase mt-2">Do not share this key</div>
                            </div>

                            <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl text-left flex gap-3">
                                <HelpCircle className="w-5 h-5 text-yellow-600 flex-shrink-0" />
                                <p className="text-xs text-yellow-800 leading-relaxed">
                                    <strong>Recovery:</strong> If you lose this key, you can recover it by answering the security questions you just set.
                                </p>
                            </div>

                            <button onClick={onComplete} className="w-full py-4 bg-[#506EF5] text-white font-bold rounded-xl hover:bg-[#405bd0] transition-all">
                                I Have Saved My Key
                            </button>
                        </div>
                    )}
                </div>
            </motion.div>
        </div>
    );
}
