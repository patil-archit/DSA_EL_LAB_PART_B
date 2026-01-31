import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Grid, Clock, Hash, Database, Search, Terminal, Zap, Server, ArrowRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function AlgorithmLab() {
    const [mode, setMode] = useState('hashmap'); // 'hashmap' or 'heap'

    return (
        <div className="h-[calc(100vh-200px)] min-h-[600px] flex flex-col md:flex-row gap-6">
            {/* SIDEBAR */}
            <div className="w-full md:w-72 bg-[#1a1a1a]/90 border border-white/10 rounded-3xl p-6 backdrop-blur-xl shadow-2xl flex flex-col gap-4 text-white">
                <div className="text-xs font-bold uppercase tracking-[0.2em] text-white/30 mb-2 pl-2 flex items-center gap-2">
                    <Terminal className="w-3 h-3" />
                    Core Engines
                </div>

                <NavButton
                    active={mode === 'hashmap'}
                    onClick={() => setMode('hashmap')}
                    icon={<Hash className="w-5 h-5" />}
                    label="Storage Engine"
                    sub="Hash Map (O(1))"
                    desc="Visualizes how passwords are routed to memory buckets using hashing."
                    color="text-[#506EF5]"
                    bg="bg-[#506EF5]"
                />
                <NavButton
                    active={mode === 'heap'}
                    onClick={() => setMode('heap')}
                    icon={<Clock className="w-5 h-5" />}
                    label="Expiry Engine"
                    sub="Min-Heap Priority Queue"
                    desc="Visualizes the binary heap structure managing credential TTL."
                    color="text-purple-400"
                    bg="bg-purple-500"
                />
            </div>

            {/* MAIN STAGE */}
            <div className="flex-1 bg-[#121212] border border-white/10 rounded-3xl relative overflow-hidden backdrop-blur-md shadow-2xl flex flex-col">
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none"></div>
                <div className="absolute inset-0 bg-gradient-to-br from-black via-[#1a1a1a] to-black opacity-90 z-0"></div>

                <div className="relative z-10 h-full">
                    <AnimatePresence mode='wait'>
                        {mode === 'hashmap' ? <HashMapVisualizer key="hash" /> : <HeapVisualizer key="heap" />}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
}

function NavButton({ active, onClick, icon, label, sub, desc, color, bg }) {
    return (
        <button
            onClick={onClick}
            className={`w-full text-left p-4 rounded-2xl transition-all border duration-300 group relative overflow-hidden ${active ? `bg-white/5 border-${color.split('-')[1]}-500/50` : 'hover:bg-white/5 border-transparent'}`}
        >
            {active && <div className={`absolute left-0 top-0 bottom-0 w-1 ${bg} shadow-[0_0_10px_rgba(80,110,245,0.5)]`}></div>}

            <div className="flex items-start gap-4 mb-2 relative z-10">
                <div className={`p-2 rounded-lg ${active ? 'bg-white/10 text-white' : 'bg-white/5 text-gray-400 group-hover:text-white'} transition-colors`}>
                    {icon}
                </div>
                <div>
                    <div className={`font-bold text-sm mb-0.5 ${active ? 'text-white' : 'text-gray-300'}`}>{label}</div>
                    <div className={`text-[10px] uppercase tracking-wider font-bold ${active ? color : 'text-gray-500'}`}>{sub}</div>
                </div>
            </div>
            <div className={`text-xs leading-relaxed ${active ? 'text-gray-400' : 'text-gray-600 group-hover:text-gray-500'}`}>{desc}</div>
        </button>
    );
}

// --- SUB-COMPONENTS ---

function HashMapVisualizer() {
    const { currentUser } = useAuth();
    const [buckets, setBuckets] = useState([]);
    const [query, setQuery] = useState('');
    const [targetIndex, setTargetIndex] = useState(null);
    const [hoveredBucket, setHoveredBucket] = useState(null);

    // Initial Fetch
    const fetchMap = () => {
        const uid = currentUser?.uid || "default_user";
        fetch('http://localhost:8000/visualize/hashmap', {
            headers: { 'X-User-ID': uid }
        })
            .then(res => res.json())
            .then(setBuckets)
            .catch(console.error);
    };

    useEffect(() => {
        fetchMap();
        // Periodically refresh to catch updates
        const interval = setInterval(fetchMap, 5000);
        return () => clearInterval(interval);
    }, [currentUser]);

    useEffect(() => {
        if (!query) {
            setTargetIndex(null);
            return;
        }

        // Find if this service exists in buckets
        let found = false;
        for (const bucket of buckets) {
            for (const item of bucket.items) {
                if (item.service.toLowerCase().includes(query.toLowerCase())) {
                    setTargetIndex(bucket.index);
                    found = true;
                    break;
                }
            }
            if (found) break;
        }
        if (!found) setTargetIndex(null);
    }, [query, buckets]);


    return (
        <div className="p-8 h-full flex flex-col text-white">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h2 className="text-2xl font-serif mb-1">Secure Vault Hash Map</h2>
                    <div className="flex items-center gap-2 text-xs text-white/40 font-mono">
                        <Database className="w-3 h-3" />
                        MEMORY LAYOUT (Size: 47 Buckets)
                    </div>
                </div>

                <div className="flex gap-2 relative">
                    <Search className="absolute left-3 top-3 w-4 h-4 text-white/30" />
                    <input
                        className="bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-[#506EF5] focus:ring-1 focus:ring-[#506EF5] text-white w-64 transition-all"
                        placeholder="Inspect Service..."
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                    />
                </div>
            </div>

            {/* HASH GRID */}
            <div className="flex-1 overflow-y-auto pr-2">
                <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
                    {buckets.map((bucket) => {
                        const isTarget = targetIndex === bucket.index;
                        const hasItems = bucket.items.length > 0;
                        const collision = bucket.items.length > 1;

                        return (
                            <motion.div
                                key={bucket.index}
                                layout
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                whileHover={{ scale: 1.05, borderColor: 'rgba(255,255,255,0.4)' }}
                                onClick={() => setHoveredBucket(bucket)}
                                className={`
                                    relative aspect-square rounded-xl border flex flex-col items-center justify-center cursor-pointer transition-all duration-300
                                    ${isTarget ? 'bg-[#506EF5]/20 border-[#506EF5] shadow-[0_0_20px_rgba(80,110,245,0.4)]' :
                                        hasItems ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-transparent border-white/5 opacity-30'}
                                `}
                            >
                                <div className="absolute top-2 left-3 text-[10px] font-mono opacity-50">#{bucket.index}</div>

                                {hasItems ? (
                                    <div className="flex flex-col items-center gap-1">
                                        <Database className={`w-5 h-5 ${isTarget ? 'text-[#506EF5]' : 'text-emerald-400'}`} />
                                        <div className="text-xs font-bold mt-1 text-center truncate px-2 w-full">
                                            {bucket.items.length} Item{bucket.items.length > 1 && 's'}
                                        </div>
                                        {collision && (
                                            <div className="text-[9px] text-orange-400 font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-orange-400/10 border border-orange-400/20">
                                                Collision
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="w-1 h-1 rounded-full bg-white/20"></div>
                                )}
                            </motion.div>
                        );
                    })}
                </div>
            </div>

            {/* BUCKET INSPECTOR (MODAL/LOWER PANEL) */}
            <AnimatePresence>
                {hoveredBucket && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                        className="absolute bottom-6 left-6 right-6 bg-[#1a1a1a] border border-white/20 rounded-2xl p-6 shadow-2xl z-50 backdrop-blur-xl"
                    >
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h3 className="text-lg font-bold flex items-center gap-2">
                                    <Hash className="w-5 h-5 text-[#506EF5]" />
                                    Bucket #{hoveredBucket.index}
                                </h3>
                                <p className="text-xs text-gray-400 mt-1">
                                    Memory Address: {hoveredBucket.items[0]?.hash_val ? `0x${hoveredBucket.items[0].hash_val.toString(16).toUpperCase()}` : 'NULL'}
                                </p>
                            </div>
                            <button onClick={() => setHoveredBucket(null)} className="text-gray-500 hover:text-white p-2">✕</button>
                        </div>

                        <div className="flex gap-4 overflow-x-auto pb-2">
                            {hoveredBucket.items && hoveredBucket.items.length > 0 ? hoveredBucket.items.map((item, i) => (
                                <div key={i} className="min-w-[200px] bg-black/40 border border-white/10 rounded-xl p-4 flex flex-col gap-2 relative group">
                                    <div className="absolute top-0 left-0 w-1 h-full bg-[#506EF5] rounded-l-xl"></div>
                                    <div className="font-bold text-sm">{item?.service || 'Unknown Service'}</div>
                                    <div className="text-xs text-gray-400">{item?.username || 'Unknown User'}</div>
                                    <div className="text-[10px] font-mono bg-white/5 p-1 rounded text-gray-500 mt-2 truncate">
                                        Hash: {item?.hash_val ?? 'N/A'}
                                    </div>

                                    {/* Linked List Connector Visualization */}
                                    {i < hoveredBucket.items.length - 1 && (
                                        <div className="absolute -right-6 top-1/2 -translate-y-1/2 text-white/20">
                                            <ArrowRight className="w-4 h-4" />
                                        </div>
                                    )}
                                </div>
                            )) : (
                                <div className="text-gray-500 italic text-sm">Empty Memory Slot</div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function HeapVisualizer() {
    const { currentUser } = useAuth();
    const [heap, setHeap] = useState([]);
    const [view, setView] = useState('tree'); // 'tree' or 'array'

    useEffect(() => {
        const fetchHeap = () => {
            const uid = currentUser?.uid || "default_user";
            fetch('http://localhost:8000/visualize/heap', {
                headers: { 'X-User-ID': uid }
            })
                .then(res => res.json())
                .then(setHeap)
                .catch(console.error);
        };
        fetchHeap();
        const interval = setInterval(fetchHeap, 5000);
        return () => clearInterval(interval);
    }, [currentUser]);

    // --- COORDINATE MATH ---
    // 1. Tree Layout
    const getTreePos = (index, total) => {
        const level = Math.floor(Math.log2(index + 1));
        const nodesInLevel = Math.pow(2, level);
        const offset = index - nodesInLevel + 1;
        const width = 800; // Canvas width
        const x = (width / (nodesInLevel + 1)) * (offset + 1);
        const y = 80 + (level * 80);
        return { x, y, scale: 1 };
    };

    // 2. Array Layout (Grid of tiles) -> Positioned at BOTTOM to simulate "Falling"
    const getArrayPos = (index) => {
        const cols = 6;
        const width = 100; // Slightly smaller to fit
        const height = 100;
        const startX = 60;
        const startY = 320; // Lower down (was 80) to make them "drop"

        const col = index % cols;
        const row = Math.floor(index / cols);

        return {
            x: startX + (col * width),
            y: startY + (row * height),
            scale: 1
        };
    };

    return (
        <div className="p-4 h-full flex flex-col items-center overflow-hidden text-white relative">
            <div className="mb-4 text-center z-10 relative">
                <h2 className="text-xl font-serif">Min-Heap Expiry Queue</h2>
                <p className="text-white/40 text-xs mt-1 mb-4">
                    {view === 'tree' ? 'Visualizing Logical Hierarchy (Parent ≤ Child)' : 'Visualizing Physical Memory (Array Storage)'}
                </p>

                <div className="flex bg-black/40 rounded-full p-1 border border-white/10 backdrop-blur-md">
                    <button
                        onClick={() => setView('tree')}
                        className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${view === 'tree' ? 'bg-[#506EF5] text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}
                    >
                        Tree Structure
                    </button>
                    <button
                        onClick={() => setView('array')}
                        className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${view === 'array' ? 'bg-purple-500 text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}
                    >
                        Array Memory
                    </button>
                </div>
            </div>

            {/* VISUALIZATION CANVAS */}
            <div className="relative w-[800px] h-[580px] bg-white/5 rounded-3xl border border-white/10 shadow-2xl overflow-hidden">
                <div className="absolute top-4 left-4 text-[10px] bg-black/40 px-3 py-1 rounded-full text-gray-400 font-mono tracking-widest uppercase">
                    {view === 'tree' ? 'BINARY TREE MODE' : 'LINEAR MEMORY MODE'}
                </div>

                {/* SVG Connectors (Only visible in Tree Mode) */}
                <svg className="w-full h-full absolute top-0 left-0 pointer-events-none z-0">
                    <AnimatePresence>
                        {view === 'tree' && heap.map((_, i) => {
                            if (i === 0) return null;
                            const parentIdx = Math.floor((i - 1) / 2);
                            const pos = getTreePos(i, heap.length);
                            const parentPos = getTreePos(parentIdx, heap.length);

                            return (
                                <motion.line
                                    key={`link-${i}`}
                                    initial={{ opacity: 0, pathLength: 0 }}
                                    animate={{ opacity: 1, pathLength: 1 }}
                                    exit={{ opacity: 0, pathLength: 0 }}
                                    transition={{ duration: 0.3 }}
                                    x1={parentPos.x} y1={parentPos.y}
                                    x2={pos.x} y2={pos.y}
                                    stroke="rgba(255,255,255,0.15)"
                                    strokeWidth="2"
                                />
                            );
                        })}
                    </AnimatePresence>
                </svg>

                {/* NODES (They animate between positions!) */}
                {heap.map((item, i) => {
                    // Calculate target position based on mode
                    const target = view === 'tree' ? getTreePos(i, heap.length) : getArrayPos(i);
                    const isRoot = i === 0;

                    // Improve Display Name
                    const displayName = item.service.length > 8 ? item.service.substring(0, 8) + '..' : item.service;

                    return (
                        <motion.div
                            layoutId={item.service} // Crucial for smooth morphological transition
                            key={item.service}
                            initial={false}
                            animate={{
                                x: target.x - 40, // Centering offset (Half of width)
                                y: target.y - 40,
                                borderRadius: view === 'tree' ? '50%' : '12px',
                                width: view === 'tree' ? 80 : 90, // Increased size
                                height: view === 'tree' ? 80 : 70,
                                backgroundColor: isRoot ? 'rgba(124, 58, 237, 0.8)' : 'rgba(30,30,30,0.9)',
                                borderColor: isRoot ? 'rgba(167, 139, 250, 1)' : 'rgba(255,255,255,0.2)',
                                rotate: view === 'array' ? 360 : 0,
                            }}
                            transition={{
                                type: "spring",
                                stiffness: view === 'array' ? 120 : 60,
                                damping: view === 'array' ? 8 : 12,
                                mass: 1 + (i * 0.1),
                                delay: i * 0.05,
                            }}
                            className="absolute border backdrop-blur-md flex flex-col items-center justify-center z-10 overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.4)] cursor-pointer hover:border-white/40 group text-center"
                            title={item.service}
                        >
                            <motion.div className="flex flex-col items-center px-2">
                                {view === 'array' && (
                                    <span className="absolute top-1 left-2 text-[9px] text-purple-400 font-mono opacity-60">[{i}]</span>
                                )}
                                <span className={`font-bold ${view === 'tree' ? 'text-[9px]' : 'text-xs'} text-white leading-tight break-words w-full`}>
                                    {view === 'tree' ? displayName : item.service}
                                </span>
                                {view === 'array' && (
                                    <span className="text-[8px] text-gray-500 font-mono mt-0.5">
                                        {Math.floor((item.timestamp - Date.now() / 1000) / 86400)}d
                                    </span>
                                )}
                            </motion.div>
                        </motion.div>
                    );
                })}
            </div>
        </div>
    );
}
