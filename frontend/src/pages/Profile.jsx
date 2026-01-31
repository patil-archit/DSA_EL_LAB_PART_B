import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, AlertTriangle, CheckCircle, Clock, Activity, Lock, AlertOctagon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';

import { useAuth } from '../contexts/AuthContext';

export function Profile() {
    const { currentUser } = useAuth();
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const uid = currentUser?.uid || "default_user";
        fetch('http://localhost:8000/analysis/report', {
            headers: { 'X-User-ID': uid }
        })
            .then(res => res.json())
            .then(data => {
                setReport(data);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    }, [currentUser]);

    if (loading) return (
        <div className="min-h-screen pt-32 flex justify-center text-[#221F20]/60 animate-pulse">
            Calculating Security Profile...
        </div>
    );

    if (!report) return null;

    // Calculate color based on global score
    const scoreColor = report.global_score > 80 ? 'text-emerald-500' : (report.global_score > 50 ? 'text-orange-500' : 'text-red-500');

    return (
        <div className="min-h-screen pt-32 px-6 md:px-12 font-sans text-[#221F20] pb-20">
            <Navbar />

            {/* Header / Score Card */}
            <div className="flex flex-col md:flex-row gap-8 mb-12">
                <div className="flex-1">
                    <h1 className="text-4xl md:text-5xl font-serif text-[#221F20] mb-2">Security Profile</h1>
                    <p className="text-[#221F20]/60 text-lg">Comprehensive Analysis Report</p>
                </div>

                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-white/40 border border-white/40 p-6 rounded-2xl flex items-center gap-6 shadow-sm backdrop-blur-sm"
                >
                    <div className="relative w-24 h-24 flex items-center justify-center">
                        <svg className="w-full h-full transform -rotate-90">
                            <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-[#221F20]/5" />
                            <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent"
                                className={`${scoreColor}`}
                                strokeDasharray="251.2"
                                strokeDashoffset={251.2 - (251.2 * report.global_score) / 100}
                            />
                        </svg>
                        <div className={`absolute text-2xl font-bold ${scoreColor}`}>{report.global_score}</div>
                    </div>
                    <div>
                        <div className="text-sm uppercase tracking-wider font-bold text-[#221F20]/40 mb-1">Security Score</div>
                        <div className="text-sm text-[#221F20]/70">
                            {report.global_score > 80 ? "Your vault is correctly secured." : "Your vault needs attention."}
                        </div>
                    </div>
                </motion.div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                <div className="bg-white/40 border border-white/40 p-5 rounded-xl shadow-sm backdrop-blur-sm flex items-center gap-4">
                    <div className="p-3 bg-red-500/10 text-red-500 rounded-lg"><AlertTriangle className="w-6 h-6" /></div>
                    <div>
                        <div className="text-2xl font-bold text-[#221F20]">{report.weak_count}</div>
                        <div className="text-xs uppercase tracking-wider text-[#221F20]/50">Weak Passwords</div>
                    </div>
                </div>
                <div className="bg-white/40 border border-white/40 p-5 rounded-xl shadow-sm backdrop-blur-sm flex items-center gap-4">
                    <div className="p-3 bg-orange-500/10 text-orange-500 rounded-lg"><AlertOctagon className="w-6 h-6" /></div>
                    <div>
                        <div className="text-2xl font-bold text-[#221F20]">{report.reused_count}</div>
                        <div className="text-xs uppercase tracking-wider text-[#221F20]/50">Reused Passwords</div>
                    </div>
                </div>
                <div className="bg-white/40 border border-white/40 p-5 rounded-xl shadow-sm backdrop-blur-sm flex items-center gap-4">
                    <div className="p-3 bg-[#506EF5]/10 text-[#506EF5] rounded-lg"><Lock className="w-6 h-6" /></div>
                    <div>
                        <div className="text-2xl font-bold text-[#221F20]">{report.total_passwords}</div>
                        <div className="text-xs uppercase tracking-wider text-[#221F20]/50">Total Protected</div>
                    </div>
                </div>
            </div>

            {/* Detailed Table */}
            <div className="bg-white/40 border border-white/40 rounded-2xl p-8 backdrop-blur-sm shadow-sm overflow-hidden">
                <h3 className="font-bold uppercase tracking-wider text-[#221F20] mb-6 flex items-center gap-2 text-sm">
                    <Activity className="w-4 h-4 text-[#506EF5]" />
                    Detailed Analysis
                </h3>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="text-xs uppercase tracking-wider text-[#221F20]/40 border-b border-[#221F20]/5">
                                <th className="pb-4 font-semibold">Service</th>
                                <th className="pb-4 font-semibold">Status</th>
                                <th className="pb-4 font-semibold">Entropy</th>
                                <th className="pb-4 font-semibold">Est. Crack Time</th>
                                <th className="pb-4 font-semibold">Reuse Risk</th>
                            </tr>
                        </thead>
                        <tbody className="text-sm">
                            {report.details.map((item, idx) => (
                                <tr key={idx} className="group border-b border-[#221F20]/5 last:border-0 hover:bg-white/30 transition-colors">
                                    <td className="py-4 font-medium text-[#221F20]">
                                        <div className="flex flex-col">
                                            <span>{item.service}</span>
                                            <span className="text-xs text-[#221F20]/40 font-normal">{item.username}</span>
                                        </div>
                                    </td>
                                    <td className="py-4">
                                        <span className={`px-2 py-1 rounded text-xs font-bold uppercase tracking-wider ${item.status === 'Critical' ? 'bg-red-100 text-red-700' :
                                            item.status === 'Warning' ? 'bg-orange-100 text-orange-700' :
                                                'bg-emerald-100 text-emerald-700'
                                            }`}>
                                            {item.status}
                                        </span>
                                    </td>
                                    <td className="py-4 font-mono text-[#221F20]/70">{item.entropy} bits</td>
                                    <td className="py-4 text-[#221F20]/70">{item.crack_time_display}</td>
                                    <td className="py-4">
                                        {item.is_reused ?
                                            <div className="flex items-center gap-1 text-red-500 font-semibold text-xs">
                                                <AlertOctagon className="w-3 h-3" /> Detect
                                            </div>
                                            :
                                            <div className="flex items-center gap-1 text-emerald-500 font-semibold text-xs">
                                                <CheckCircle className="w-3 h-3" /> Secure
                                            </div>
                                        }
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
