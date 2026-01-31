import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShieldCheck, ShieldAlert, Cpu, Activity, Fingerprint, Layers } from 'lucide-react';

import { useAuth } from '../contexts/AuthContext';

export function PasswordAnalysisModal({ service, onClose }) {
    const { currentUser } = useAuth();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!service) return;

        const uid = currentUser?.uid || "default_user";
        // Fetch detailed analysis from new endpoint
        fetch(`http://localhost:8000/passwords/${service}/analysis`, {
            headers: { 'X-User-ID': uid }
        })
            .then(res => res.json())
            .then(setData)
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [service, currentUser]);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="relative z-10 w-full max-w-2xl bg-[#F2EDEB] rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
                {/* HEADER */}
                <div className="bg-[#221F20] text-white p-6 flex justify-between items-start">
                    <div>
                        <div className="text-white/40 text-xs font-mono uppercase tracking-widest mb-2 flex items-center gap-2">
                            <Activity className="w-4 h-4 text-[#506EF5]" />
                            Deep Security Analysis
                        </div>
                        <h2 className="text-3xl font-serif">{service}</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
                    >
                        <X className="w-5 h-5 text-white" />
                    </button>
                </div>

                {/* CONTENT */}
                <div className="p-6 overflow-y-auto space-y-8">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-12 gap-4">
                            <div className="w-8 h-8 border-2 border-[#221F20] border-t-transparent rounded-full animate-spin"></div>
                            <div className="text-sm font-mono text-[#221F20]/60 animate-pulse">Running Algorithms...</div>
                        </div>
                    ) : (
                        <>
                            {/* STRENGTH SECTION */}
                            <section>
                                <h3 className="text-sm font-bold uppercase tracking-wider text-[#221F20]/40 mb-4 flex items-center gap-2">
                                    <ShieldCheck className="w-4 h-4" />
                                    Cryptographic Strength
                                </h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="bg-white p-4 rounded-2xl border border-[#221F20]/5 shadow-sm">
                                        <div className="text-xs text-[#221F20]/40 uppercase tracking-wide mb-1">Entropy Score</div>
                                        <div className="text-2xl font-bold font-mono text-[#221F20]">
                                            {data.strength.entropy} <span className="text-sm text-[#221F20]/40">bits</span>
                                        </div>
                                    </div>
                                    <div className="bg-white p-4 rounded-2xl border border-[#221F20]/5 shadow-sm">
                                        <div className="text-xs text-[#221F20]/40 uppercase tracking-wide mb-1">Crack Time</div>
                                        <div className="text-2xl font-bold font-mono text-[#221F20]">
                                            {data.strength.crack_time_display}
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* SIMILARITY PROFILING */}
                            <section>
                                <h3 className="text-sm font-bold uppercase tracking-wider text-[#221F20]/40 mb-4 flex items-center gap-2">
                                    <Fingerprint className="w-4 h-4" />
                                    Pattern Similarity Profiling
                                </h3>

                                {!data.similarity.matches || data.similarity.matches.length === 0 ? (
                                    <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-2xl flex items-center gap-3">
                                        <ShieldCheck className="w-5 h-5 text-emerald-600" />
                                        <div>
                                            <div className="font-bold text-emerald-900 text-sm">Unique Pattern</div>
                                            <div className="text-xs text-emerald-700 opacity-80">
                                                No significant structural similarities found with other passwords in your vault.
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        <div className="p-4 bg-orange-50 border border-orange-100 rounded-2xl mb-4">
                                            <div className="flex items-start gap-3">
                                                <ShieldAlert className="w-5 h-5 text-orange-600 mt-1" />
                                                <div>
                                                    <div className="font-bold text-orange-900 text-sm">Pattern Reuse Detected</div>
                                                    <div className="text-xs text-orange-800 opacity-80 leading-relaxed">
                                                        This password shares significant structural DNA with {data.similarity.match_count} other credential(s).
                                                        If one is breached, an attacker could predict this one.
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {data.similarity.matches.map((match, idx) => (
                                            <div key={idx} className="bg-white border border-[#221F20]/5 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
                                                <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#221F20]/5">
                                                    <span className="font-bold text-[#221F20]">{match.service}</span>
                                                    <span className="bg-[#221F20] text-white px-2 py-1 rounded text-[10px] font-mono font-bold">
                                                        {Math.round(match.score * 100)}% MATCH
                                                    </span>
                                                </div>

                                                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                                    <MetricBox label="Levenshtein" value={match.details.levenshtein} />
                                                    <MetricBox label="Keyboard" value={match.details.keyboard_similarity} />
                                                    <MetricBox label="N-Grams" value={match.details.ngram_cosine} />
                                                    <MetricBox label="Structure" value={match.details.lcs_ratio} />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>
                        </>
                    )}
                </div>
            </motion.div>
        </div>
    );
}

function MetricBox({ label, value }) {
    // Value is 0.0 - 1.0
    const percentage = Math.round(value * 100);
    let colorClass = "bg-emerald-100 text-emerald-700";
    if (percentage > 40) colorClass = "bg-yellow-100 text-yellow-800";
    if (percentage > 70) colorClass = "bg-red-100 text-red-700";

    return (
        <div className="bg-[#221F20]/5 rounded-lg p-2 text-center">
            <div className="text-[10px] uppercase text-[#221F20]/40 font-bold mb-1">{label}</div>
            <div className={`text-xs font-mono font-bold px-1 py-0.5 rounded inline-block ${colorClass}`}>
                {percentage}%
            </div>
        </div>
    );
}
