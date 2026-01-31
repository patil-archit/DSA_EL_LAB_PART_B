import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Network, AlertOctagon, ShieldCheck } from 'lucide-react';

import { useAuth } from '../contexts/AuthContext';

export function ImpactGraph({ serviceName }) {
    const { currentUser } = useAuth();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!serviceName) return;

        const fetchData = async () => {
            setLoading(true);
            setError(null);
            try {
                const uid = currentUser?.uid || "default_user";
                const res = await fetch(`http://localhost:8000/impact/${serviceName}`, {
                    headers: { 'X-User-ID': uid }
                });
                if (res.ok) {
                    const json = await res.json();
                    setData(json);
                } else {
                    setData(null);
                    setError("Service not found in vault.");
                }
            } catch (e) {
                console.error(e);
                setError("Failed to connect to analysis server.");
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [serviceName]);

    if (!serviceName) return (
        <div className="h-64 flex flex-col items-center justify-center text-[#221F20]/40 border-2 border-dashed border-[#221F20]/10 rounded-2xl bg-[#221F20]/5">
            <Network className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-sm">Select a service to analyze impact</p>
        </div>
    );

    if (loading) return (
        <div className="h-64 flex items-center justify-center text-[#506EF5] font-semibold animate-pulse text-sm">
            Analyzing Network Graph...
        </div>
    );

    if (error) return (
        <div className="h-64 flex flex-col items-center justify-center text-red-500/60 border-2 border-dashed border-red-500/10 rounded-2xl bg-red-500/5">
            <AlertOctagon className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-sm font-semibold">{error}</p>
        </div>
    );

    if (!data) return null;

    // Combine critical and safe links for visualization logic
    // We want to visualize BOTH
    const critical = data.critical_links || [];
    const safe = data.safe_links || [];
    const totalNodes = critical.length + safe.length;

    if (totalNodes === 0) return (
        <div className="h-64 flex flex-col items-center justify-center text-[#221F20]/60 bg-[#221F20]/5 rounded-2xl border border-[#221F20]/5">
            <div className="w-16 h-16 bg-[#506EF5]/10 rounded-full flex items-center justify-center mb-3">
                <span className="text-2xl">🛡️</span>
            </div>
            <h3 className="text-lg font-bold text-[#221F20]">{serviceName} is isolated.</h3>
            <p className="text-sm">No other services share this password or username.</p>
        </div>
    );

    // Simple Radial Layout
    const radius = 100;
    const cx = 150;
    const cy = 150;

    // Helper to get coords
    const getCoords = (index, total) => {
        const angle = (index / total) * 2 * Math.PI;
        return {
            x: cx + radius * Math.cos(angle),
            y: cy + radius * Math.sin(angle)
        };
    };

    return (
        <div className="bg-white/40 border border-red-100 rounded-2xl p-6 shadow-sm backdrop-blur-sm">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                    <AlertOctagon className="text-red-500 w-5 h-5" />
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[#221F20]">Breach Impact Analysis</h3>
                </div>
                <div className="flex gap-4 text-[10px] font-bold uppercase tracking-wider">
                    <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div> Critical</div>
                    <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500"></div> Safe</div>
                </div>
            </div>

            <div className="flex justify-center mb-4">
                <svg width="300" height="300" viewBox="0 0 300 300" className="overflow-visible">
                    <defs>
                        <radialGradient id="gradCritical" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                            <stop offset="0%" style={{ stopColor: 'rgb(239, 68, 68)', stopOpacity: 0.9 }} />
                            <stop offset="100%" style={{ stopColor: 'rgb(185, 28, 28)', stopOpacity: 0 }} />
                        </radialGradient>
                        <radialGradient id="gradSafe" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                            <stop offset="0%" style={{ stopColor: 'rgb(16, 185, 129)', stopOpacity: 0.9 }} />
                            <stop offset="100%" style={{ stopColor: 'rgb(5, 150, 105)', stopOpacity: 0 }} />
                        </radialGradient>
                    </defs>

                    {/* LINES */}
                    {[...critical, ...safe].map((svc, i) => {
                        const { x, y } = getCoords(i, totalNodes);
                        const isCritical = i < critical.length;
                        return (
                            <motion.line
                                initial={{ pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: 0.5, delay: i * 0.1 }}
                                key={`line-${i}`}
                                x1={cx} y1={cy}
                                x2={x} y2={y}
                                stroke={isCritical ? "#ef4444" : "#10b981"}
                                strokeWidth="2"
                                strokeOpacity={isCritical ? "0.3" : "0.3"}
                                strokeDasharray={isCritical ? "0" : "4,4"} // Dashed for safe
                            />
                        );
                    })}

                    {/* CENTRAL NODE */}
                    <g transform={`translate(${cx}, ${cy})`}>
                        <circle r="30" fill={critical.length > 0 ? "#ef4444" : "#10b981"} />
                        <circle r="30" fill={critical.length > 0 ? "url(#gradCritical)" : "url(#gradSafe)"} className="animate-pulse" />
                        <text textAnchor="middle" dy="5" fill="white" fontSize="10" fontWeight="bold">
                            {data.service.substring(0, 8)}
                        </text>
                    </g>

                    {/* SATELLITE NODES */}
                    {[...critical, ...safe].map((svc, i) => {
                        const { x, y } = getCoords(i, totalNodes);
                        const isCritical = i < critical.length;
                        return (
                            <motion.g
                                initial={{ scale: 0, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ delay: 0.3 + (i * 0.1) }}
                                key={`node-${i}`}
                                transform={`translate(${x}, ${y})`}
                            >
                                <circle r="24" fill="white" stroke={isCritical ? "#ef4444" : "#10b981"} strokeWidth="2" />
                                <text textAnchor="middle" dy="4" fill="#221F20" fontSize="9" fontWeight="500">
                                    {svc.substring(0, 6)}
                                </text>
                                {/* Icon Overlay */}
                                <text x="12" y="-12" fontSize="10">{isCritical ? "⚠️" : "✓"}</text>
                            </motion.g>
                        );
                    })}
                </svg>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="bg-red-50 p-3 rounded-xl border border-red-100 text-red-800 text-xs leading-relaxed">
                    <strong>CRITICAL ({critical.length}):</strong> Shared passwords. Breaching {data.service} compromises these immediately.
                </div>
                <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100 text-emerald-800 text-xs leading-relaxed">
                    <strong>SAFE ({safe.length}):</strong> Shared username only. different passwords used. Good practice!
                </div>
            </div>
        </div>
    );
}
