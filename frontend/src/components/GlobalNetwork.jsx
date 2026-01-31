import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';

export function GlobalNetwork({ onNodeClick }) {
    const { currentUser } = useAuth();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Fetch Graph Data
    useEffect(() => {
        const fetchData = async () => {
            try {
                const uid = currentUser?.uid || "default_user";
                const res = await fetch('http://localhost:8000/simulation/graph', {
                    headers: { 'X-User-ID': uid }
                });
                if (res.ok) {
                    const json = await res.json();

                    // Validate data structure
                    if (!json || !Array.isArray(json.nodes) || !Array.isArray(json.links)) {
                        console.warn('Invalid graph data format:', json);
                        return;
                    }
                    setData(json);
                }
            } catch (e) {
                console.error("Graph fetch error:", e);
                setError(e);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
        const interval = setInterval(fetchData, 5000);
        return () => clearInterval(interval);
    }, [currentUser]);

    // Stable Node Positioning Logic
    const [nodes, setNodes] = useState([]);

    // Constants defined at component level
    const WIDTH = 800;
    const HEIGHT = 600;
    const CENTER_X = WIDTH / 2;
    const CENTER_Y = HEIGHT / 2;

    useEffect(() => {
        if (!data || !data.nodes) return;

        setNodes(prevNodes => {
            return data.nodes.map((node, i) => {
                // Try to find existing node to preserve position
                const existing = prevNodes.find(n => n.id === node.id);

                // If existing and has valid coordinates, keep it
                if (existing && Number.isFinite(existing.x) && Number.isFinite(existing.y)) {
                    return { ...existing, ...node, status: node.status, strength_score: node.strength_score };
                }

                // New node or invalid pos: Calculates new position
                const angle = (i / (data.nodes.length || 1)) * 2 * Math.PI;
                const radius = 150 + (Math.random() * 100); // Spread out more

                return {
                    ...node,
                    x: CENTER_X + Math.cos(angle) * radius,
                    y: CENTER_Y + Math.sin(angle) * radius,
                    floatDuration: 3 + Math.random() * 4,
                    floatY: 10 + Math.random() * 10
                };
            });
        });
    }, [data]);

    // --- RENDER STATES ---

    if (loading) return (
        <div className="flex items-center justify-center h-full min-h-[400px] text-[#506EF5] font-serif animate-pulse bg-gray-950 rounded-xl">
            <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-[#506EF5] border-t-transparent rounded-full animate-spin"></div>
                <div className="text-[#506EF5] font-mono tracking-widest text-xs uppercase">Initializing Neural Protocol...</div>
            </div>
        </div>
    );

    if (error) return (
        <div className="flex items-center justify-center h-full min-h-[400px] text-red-500 bg-gray-950 rounded-xl p-6 text-center">
            <div>
                <div className="font-bold mb-2">System Failure</div>
                <div className="text-xs font-mono opacity-70">{error.message}</div>
            </div>
        </div>
    );

    if (!data || data.nodes.length === 0) return (
        <div className="flex items-center justify-center h-full min-h-[400px] text-white/20 bg-gray-950 rounded-xl font-mono text-sm">
            [SYSTEM IDLE: NO NODES DETECTED]
        </div>
    );

    // Safe accessor for nodes with positions
    const renderNodes = nodes.filter(n => Number.isFinite(n.x) && Number.isFinite(n.y));

    return (
        <div className="w-full h-full min-h-[400px] relative overflow-hidden bg-gray-950 rounded-xl shadow-inner shadow-black/50 border border-white/5">
            {/* CYBER BACKGROUND GRID */}
            <div className="absolute inset-0 opacity-20"
                style={{
                    backgroundImage: "linear-gradient(rgba(80, 110, 245, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(80, 110, 245, 0.1) 1px, transparent 1px)",
                    backgroundSize: "40px 40px"
                }}>
            </div>
            {/* Vignette */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.8)_100%)] pointer-events-none"></div>

            <svg width="100%" height="100%" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="visible relative z-10" preserveAspectRatio="xMidYMid meet">
                <defs>
                    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                        <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                        <feMerge>
                            <feMergeNode in="coloredBlur" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>
                    <marker id="arrow" markerWidth="10" markerHeight="10" refX="15" refY="3" orient="auto" markerUnits="strokeWidth">
                        <path d="M0,0 L0,6 L9,3 z" fill="#ef4444" />
                    </marker>
                </defs>

                {/* 1. EDGES */}
                {data.links && data.links.map((link, i) => {
                    // Look up by ID since array index might shift
                    const source = renderNodes.find(n => n.id === link.source);
                    const target = renderNodes.find(n => n.id === link.target);

                    if (!source || !target) return null;

                    const isCritical = link.type === 'critical';

                    return (
                        <g key={`link-${i}`}>
                            <motion.path
                                d={`M${source.x},${source.y} L${target.x},${target.y}`}
                                stroke={isCritical ? "#ef4444" : "#10b981"}
                                strokeWidth={isCritical ? "2" : "1"}
                                strokeOpacity={isCritical ? "0.6" : "0.2"}
                                strokeDasharray={isCritical ? "0" : "4,4"}
                                fill="none"
                                filter={isCritical ? "url(#glow)" : ""}
                                initial={{ pathLength: 0, opacity: 0 }}
                                animate={{ pathLength: 1, opacity: 1 }}
                                transition={{ duration: 1.5, delay: i * 0.05 }}
                            />

                            {/* ACTIVE DATA PACKETS */}
                            {isCritical && (
                                <>
                                    <circle r="3" fill="#ef4444" filter="url(#glow)">
                                        <animateMotion
                                            dur={`${0.8 + Math.random()}s`}
                                            repeatCount="indefinite"
                                            path={`M${source.x},${source.y} L${target.x},${target.y}`}
                                            keyPoints="0;1"
                                            keyTimes="0;1"
                                        />
                                    </circle>
                                </>
                            )}
                        </g>
                    );
                })}

                {/* 2. NODES */}
                {renderNodes.map((node, i) => {
                    let color = "#10b981"; // Secure (Green)

                    if (node.status === "Expiring Soon") color = "#a855f7";
                    if (node.status === "Expired") color = "#f97316";
                    if ((node.reuse_count || 0) > 1 || (node.strength_score || 0) < 50) color = "#ef4444";

                    const isCritical = color === "#ef4444";

                    return (
                        <motion.g
                            key={node.id}
                            onClick={() => onNodeClick && onNodeClick(node.id)}
                            className="cursor-pointer"
                            whileHover={{ scale: 1.1 }}
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{
                                scale: 1,
                                opacity: 1,
                                y: [0, -(node.floatY || 5), 0]
                            }}
                            transition={{
                                delay: i * 0.1,
                                y: { duration: node.floatDuration || 3, repeat: Infinity, ease: "easeInOut" }
                            }}
                        >
                            {/* Outer Glow Ring */}
                            <motion.circle
                                cx={node.x} cy={node.y}
                                r="30"
                                stroke={color}
                                strokeWidth="1"
                                strokeOpacity="0.3"
                                fill="transparent"
                                animate={{ r: [30, 35, 30], opacity: [0.3, 0.1, 0.3] }}
                                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                            />

                            {/* Critical Pulse */}
                            {isCritical && (
                                <motion.circle
                                    cx={node.x} cy={node.y}
                                    r="20"
                                    stroke={color}
                                    strokeWidth="2"
                                    fill="transparent"
                                    animate={{ r: [20, 50], opacity: [0.8, 0] }}
                                    transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
                                />
                            )}

                            {/* Core Node */}
                            <circle
                                cx={node.x} cy={node.y}
                                r={isCritical ? 12 : 8}
                                fill="#000"
                                stroke={color}
                                strokeWidth="3"
                                filter="url(#glow)"
                            />

                            {/* Inner Dot */}
                            <circle cx={node.x} cy={node.y} r="3" fill="#fff" />

                            {/* Label */}
                            <g transform={`translate(${node.x}, ${node.y + 25})`}>
                                <motion.rect
                                    x="-40" y="0" width="80" height="16"
                                    fill={color}
                                    opacity="0.1"
                                    rx="4"
                                />
                                <text
                                    x="0" y="11"
                                    textAnchor="middle"
                                    fontSize="9"
                                    fontFamily="monospace"
                                    fontWeight="bold"
                                    fill={color}
                                    letterSpacing="1"
                                >
                                    {node.id && node.id.toUpperCase()}
                                </text>
                            </g>
                        </motion.g>
                    );
                })}
            </svg>

            {/* HUD OVERLAY */}
            <div className="absolute top-4 right-4 pointer-events-none">
                <div className="flex flex-col gap-1 items-end">
                    <div className="text-[10px] font-mono text-[#506EF5] animate-pulse">Scanning Network...</div>
                    <div className="flex gap-1">
                        {[1, 2, 3, 4].map(i => (
                            <div key={i} className="w-1 h-1 bg-[#506EF5] opacity-50"></div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="absolute bottom-4 left-4 text-[10px] font-mono text-white/40 bg-black/60 backdrop-blur-md p-3 rounded-lg border border-white/10 shadow-lg">
                <div className="flex items-center gap-3 mb-1">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                    </span>
                    CRITICAL / REUSE
                </div>
                <div className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 opacity-50"></span>
                    SECURE
                </div>
            </div>
        </div>
    );
}
