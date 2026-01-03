import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Key, AlertTriangle, Clock, Activity, Search, Trash2, Edit2, Copy, Check } from 'lucide-react';
import { PasswordForm } from './PasswordForm';
import { ImpactGraph } from './ImpactGraph';
import { Navbar } from './Navbar';

export function Dashboard() {
    const [stats, setStats] = useState({ total_passwords: 0, reused_count: 0, weak_count: 0, upcoming_expiries: [] });
    const [vaultItems, setVaultItems] = useState([]);
    const [selectedService, setSelectedService] = useState('');
    const [loading, setLoading] = useState(true);
    const [editingItem, setEditingItem] = useState(null);

    const fetchData = async () => {
        try {
            const [statsRes, listRes] = await Promise.all([
                fetch('http://localhost:8000/dashboard/stats'),
                fetch('http://localhost:8000/passwords')
            ]);

            const statsData = await statsRes.json();
            const listData = await listRes.json();

            setStats(statsData);
            setVaultItems(listData);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleDelete = async (service) => {
        if (!window.confirm(`Are you sure you want to delete ${service}?`)) return;
        try {
            await fetch(`http://localhost:8000/passwords/${service}`, { method: 'DELETE' });
            fetchData();
            setSelectedService('');
        } catch (e) {
            console.error(e);
        }
    };

    const handleEdit = (item) => {
        setEditingItem(item);
        fetch(`http://localhost:8000/passwords/${item.service}`)
            .then(res => res.json())
            .then(data => {
                setEditingItem(data);
            });
    };

    return (
        <div className="min-h-screen pt-32 px-6 md:px-12 font-sans text-[#221F20] pb-20">
            <Navbar />

            {/* HEADER */}
            <div className="flex flex-col md:flex-row items-center justify-between mb-12 gap-6">
                <div>
                    <h1 className="text-4xl md:text-5xl font-serif text-[#221F20] mb-2">
                        Zero-Knowledge Vault
                    </h1>
                    <p className="text-[#221F20]/60 text-lg">Local Encrypted Storage & Algorithmic Analysis</p>
                </div>
                <div className="px-6 py-2 rounded-full border border-[#221F20]/10 bg-white/20 backdrop-blur-md flex items-center gap-2 text-sm uppercase tracking-wider font-semibold">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    System Secure
                </div>
            </div>

            {/* STATS GRID */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
                <StatCard icon={<Key />} label="Total Passwords" value={stats.total_passwords} color="text-[#506EF5]" />
                <StatCard icon={<AlertTriangle />} label="Reused Passwords" value={stats.reused_count} color="text-red-500" bg="bg-red-500/5 border-red-500/20" />
                <StatCard icon={<Activity />} label="Weak Passwords" value={stats.weak_count} color="text-orange-500" />
                <StatCard icon={<Clock />} label="Expiring Soon" value={stats.upcoming_expiries.length} color="text-purple-500" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* LEFT COLUMN: Input & List */}
                <div className="space-y-8 lg:col-span-1">
                    <PasswordForm
                        initialData={editingItem}
                        onPasswordAdded={() => { fetchData(); setEditingItem(null); }}
                        onCancelEdit={() => setEditingItem(null)}
                    />

                    {/* VAULT LIST */}
                    <div className="bg-white/40 border border-white/40 rounded-2xl p-6 backdrop-blur-sm shadow-sm max-h-[600px] overflow-y-auto">
                        <h3 className="font-bold uppercase tracking-wider text-[#221F20] mb-4 flex items-center gap-2 text-sm sticky top-0 bg-white/0 backdrop-blur-xl py-2 z-10 w-full">
                            <Shield className="w-4 h-4 text-[#221F20]/40" />
                            Stored Credentials
                        </h3>
                        <div className="space-y-3">
                            {vaultItems.length === 0 ? (
                                <p className="text-sm text-[#221F20]/40 italic">No passwords stored yet.</p>
                            ) : (
                                vaultItems.map((item) => (
                                    <div key={item.service} className="group p-4 bg-white/50 rounded-xl border border-[#221F20]/5 hover:border-[#506EF5]/30 transition-all flex justify-between items-center">
                                        <div>
                                            <div className="font-bold text-[#221F20] text-sm">{item.service}</div>
                                            <div className="text-xs text-[#221F20]/60">{item.username}</div>
                                        </div>
                                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button onClick={() => handleEdit(item)} className="p-2 hover:bg-[#506EF5]/10 rounded-lg text-[#506EF5] transition-colors" title="Edit">
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                            <button onClick={() => handleDelete(item.service)} className="p-2 hover:bg-red-500/10 rounded-lg text-red-500 transition-colors" title="Delete">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                {/* MIDDLE/RIGHT: Analysis & Visualization */}
                <div className="lg:col-span-2 space-y-6">

                    {/* SEARCH / ANALYSIS TOOL */}
                    <div className="bg-white/40 border border-white/40 rounded-2xl p-8 backdrop-blur-sm shadow-sm h-full flex flex-col">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                            <h3 className="font-bold uppercase tracking-wider text-[#221F20] flex items-center gap-2 text-sm">
                                <Activity className="w-4 h-4 text-[#506EF5]" />
                                Breach Simulation Lab
                            </h3>
                            <div className="flex items-center gap-4">
                                <div className="relative w-full md:w-auto">
                                    <Search className="absolute left-3 top-2.5 w-4 h-4 text-[#221F20]/40" />
                                    <input
                                        type="text"
                                        placeholder="Check a service..."
                                        className="w-full md:w-64 bg-white/50 border border-[#221F20]/10 rounded-full py-2 pl-9 pr-4 text-sm focus:ring-1 focus:ring-[#506EF5] outline-none transition-all placeholder-[#221F20]/30"
                                        value={selectedService}
                                        onChange={(e) => setSelectedService(e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 flex flex-col gap-8">
                            {/* The Graph */}
                            <div className="w-full h-[500px]">
                                <ImpactGraph serviceName={selectedService} />
                            </div>

                            {/* Info Box */}
                            <div className="bg-[#221F20]/5 rounded-xl p-6 text-sm text-[#221F20]/70 leading-relaxed border border-[#221F20]/5">
                                <h4 className="text-[#221F20] font-bold uppercase tracking-wider text-xs mb-3">Algorithmic Security</h4>
                                <p className="mb-3">
                                    This vault uses <strong>Shannon Entropy</strong> to calculate password strength and a <strong>Graph Adjacency List</strong> to detect cascading breach risks.
                                </p>
                            </div>
                        </div>
                    </div>

                </div>

            </div>
        </div>
    );
}

function StatCard({ icon, label, value, color, bg }) {
    return (
        <motion.div
            whileHover={{ y: -4 }}
            className={`bg-white/40 border border-white/40 p-6 rounded-2xl flex items-center gap-5 shadow-sm backdrop-blur-sm ${bg || ''}`}
        >
            <div className={`p-3 rounded-xl bg-white shadow-sm ${color} border border-[#221F20]/5`}>
                {icon}
            </div>
            <div>
                <div className="text-[#221F20]/40 text-[10px] uppercase tracking-[0.2em] font-bold mb-1">{label}</div>
                <div className="text-3xl font-serif text-[#221F20]">{value}</div>
            </div>
        </motion.div>
    );
}
