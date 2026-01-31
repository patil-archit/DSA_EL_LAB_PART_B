import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Key, AlertTriangle, Clock, Activity, Trash2, Edit2, Plus, Search, X, PieChart } from 'lucide-react';
import { PasswordForm } from './PasswordForm';
import { PasswordAnalysisModal } from './PasswordAnalysisModal';
import { MasterKeyPrompt } from './MasterKeyPrompt';
import { useAuth } from '../contexts/AuthContext';

export function VaultTab({ stats, vaultItems, fetchData, onSimulate }) {
    const { currentUser } = useAuth();
    const [selectedService, setSelectedService] = useState('');
    const [editingItem, setEditingItem] = useState(null);
    const [viewingAnalysis, setViewingAnalysis] = useState(null);
    const [showAddForm, setShowAddForm] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    // Master Key State
    const [showMasterKeyPrompt, setShowMasterKeyPrompt] = useState(false);
    const [pendingAction, setPendingAction] = useState(null);

    const filteredItems = vaultItems.filter(item =>
        item.service.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.username.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleDelete = (service) => {
        if (!window.confirm(`Are you sure you want to delete ${service}?`)) return;
        setPendingAction({ type: 'DELETE', service });
        setShowMasterKeyPrompt(true);
    };

    const handleEditClick = (item) => {
        // Trigger Security Check
        setPendingAction({ type: 'EDIT', item });
        setShowMasterKeyPrompt(true);
    };

    const handleMasterKeySuccess = (key) => {
        if (!pendingAction) return;

        const uid = currentUser?.uid || "default_user";

        if (pendingAction.type === 'DELETE') {
            fetch(`http://localhost:8000/passwords/${pendingAction.service.replace('+', '%2B')}`, {
                method: 'DELETE',
                headers: {
                    'X-User-ID': uid,
                    'X-Master-Key': key
                }
            })
                .then(async (res) => {
                    if (!res.ok) throw new Error(await res.text());
                    fetchData();
                })
                .catch(e => {
                    alert("Deletion failed: " + e.message);
                    console.error(e);
                });
        }
        else if (pendingAction.type === 'EDIT') {
            const item = pendingAction.item;
            setEditingItem(item);
            setShowAddForm(true);
            fetch(`http://localhost:8000/passwords/${item.service}`, {
                headers: { 'X-User-ID': uid }
            })
                .then(res => res.json())
                .then(data => setEditingItem(data));
        }
        setPendingAction(null);
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
        >
            {/* HERO SECTION - HEALTH SCORE */}
            <div className="relative bg-gradient-to-br from-[#221F20] to-[#3a3a3a] rounded-3xl p-8 text-white overflow-hidden shadow-2xl">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-16 -mt-16"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-[#506EF5]/20 rounded-full blur-3xl -ml-10 -mb-10"></div>

                <div className="relative z-10 flex flex-col md:flex-row justify-between items-end md:items-center gap-6">
                    <div>
                        <div className="flex items-center gap-2 text-white/60 text-xs font-mono mb-2 uppercase tracking-widest">
                            <Activity className="w-3 h-3 text-[#506EF5]" />
                            System Status
                        </div>
                        <h2 className="text-3xl md:text-5xl font-serif mb-2">
                            {stats.weak_count === 0 && stats.reused_count === 0 ? "Fortress Secure" : "Attention Needed"}
                        </h2>
                        <p className="text-white/60 max-w-md text-sm leading-relaxed">
                            {stats.weak_count === 0 && stats.reused_count === 0
                                ? "All systems operational. Your digital footprint is encrypted and optimized."
                                : `Start mitigation. Detected ${stats.weak_count} weak and ${stats.reused_count} reused credentials.`}
                        </p>
                    </div>

                    <div className="flex gap-4">
                        <div className="text-center">
                            <div className="text-2xl font-bold">{stats.total_passwords}</div>
                            <div className="text-[10px] uppercase tracking-wider text-white/40">Total</div>
                        </div>
                        <div className="w-px bg-white/10 h-10"></div>
                        <div className="text-center text-red-400">
                            <div className="text-2xl font-bold">{stats.weak_count + stats.reused_count}</div>
                            <div className="text-[10px] uppercase tracking-wider text-white/40">Issues</div>
                        </div>
                        <div className="w-px bg-white/10 h-10"></div>
                        <div className="text-center text-purple-400">
                            <div className="text-2xl font-bold">{stats.expiring_count}</div>
                            <div className="text-[10px] uppercase tracking-wider text-white/40">Expiring</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ACTION BAR */}
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="relative w-full md:w-96 group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search className="h-4 w-4 text-gray-400 group-focus-within:text-[#506EF5] transition-colors" />
                    </div>
                    <input
                        type="text"
                        className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl leading-5 bg-white/50 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#506EF5]/50 focus:border-[#506EF5] sm:text-sm transition-all shadow-sm hover:shadow-md"
                        placeholder="Search vault..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => { setEditingItem(null); setShowAddForm(true); }}
                    className="w-full md:w-auto px-6 py-3 bg-[#221F20] text-white rounded-xl font-medium shadow-lg shadow-black/10 flex items-center justify-center gap-2 hover:bg-[#506EF5] transition-colors"
                >
                    <Plus className="w-4 h-4" />
                    Add Credential
                </motion.button>
            </div>

            {/* ADD FORM MODAL / EXPANDABLE */}
            <AnimatePresence>
                {showAddForm && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="relative bg-white/80 border border-white rounded-2xl p-1 mb-8 shadow-xl backdrop-blur-xl">
                            <button
                                onClick={() => { setShowAddForm(false); setEditingItem(null); }}
                                className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-full transition-colors z-10"
                            >
                                <X className="w-4 h-4 text-gray-500" />
                            </button>
                            <PasswordForm
                                initialData={editingItem}
                                onPasswordAdded={() => { fetchData(); setShowAddForm(false); setEditingItem(null); }}
                                onCancelEdit={() => { setShowAddForm(false); setEditingItem(null); }}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ANALYSIS MODAL */}
            <AnimatePresence>
                {viewingAnalysis && (
                    <PasswordAnalysisModal
                        service={viewingAnalysis}
                        onClose={() => setViewingAnalysis(null)}
                    />
                )}
            </AnimatePresence>

            {/* MASTER KEY PROMPT */}
            <AnimatePresence>
                {showMasterKeyPrompt && (
                    <MasterKeyPrompt
                        isOpen={showMasterKeyPrompt}
                        onClose={() => setShowMasterKeyPrompt(false)}
                        onSuccess={handleMasterKeySuccess}
                    />
                )}
            </AnimatePresence>


            {/* MASONRY GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-20">
                <AnimatePresence>
                    {filteredItems.map((item, index) => (
                        <motion.div
                            key={item.service}
                            layout
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            transition={{ delay: index * 0.05 }}
                            className="group relative bg-white/60 border border-white/60 p-6 rounded-2xl hover:shadow-xl hover:-translate-y-1 transition-all duration-300 backdrop-blur-sm"
                        >
                            <div className="flex justify-between items-start mb-4">
                                <div className="p-3 bg-white rounded-xl shadow-sm border border-gray-100 group-hover:border-[#506EF5]/30 transition-colors">
                                    <Key className="w-5 h-5 text-[#221F20]" />
                                </div>
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity translate-x-2 group-hover:translate-x-0">
                                    <button onClick={() => setViewingAnalysis(item.service)} className="p-2 hover:bg-[#506EF5] hover:text-white rounded-lg text-gray-400 transition-all" title="Deep Analysis">
                                        <PieChart className="w-3.5 h-3.5" />
                                    </button>
                                    <button onClick={() => onSimulate(item.service)} className="p-2 hover:bg-[#506EF5] hover:text-white rounded-lg text-gray-400 transition-all" title="Simulate Breach">
                                        <Activity className="w-3.5 h-3.5" />
                                    </button>
                                    <button onClick={() => handleEditClick(item)} className="p-2 hover:bg-[#506EF5] hover:text-white rounded-lg text-gray-400 transition-all">
                                        <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button onClick={() => handleDelete(item.service)} className="p-2 hover:bg-red-500 hover:text-white rounded-lg text-gray-400 transition-all">
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>

                            <h3 className="font-bold text-lg text-[#221F20] mb-1">{item.service}</h3>
                            <p className="text-sm text-gray-500 font-mono mb-4 truncate">{item.username}</p>

                            <div className="flex gap-2">
                                <div className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${item.strength_score > 90 ? 'bg-purple-100 text-purple-700' :
                                    item.strength_score > 60 ? 'bg-emerald-100 text-emerald-700' :
                                        item.strength_score > 40 ? 'bg-yellow-100 text-yellow-800' :
                                            'bg-red-100 text-red-700'
                                    }`}>
                                    {
                                        item.strength_score > 90 ? 'Crypto-Strong' :
                                            item.strength_score > 60 ? 'Strong' :
                                                item.strength_score > 40 ? 'Moderate' :
                                                    'Weak'
                                    }
                                </div>
                                {item.reuse_count > 1 && (
                                    <div className="px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider bg-red-100 text-red-700 flex items-center gap-1">
                                        <AlertTriangle className="w-3 h-3" /> Reused
                                    </div>
                                )}
                            </div>

                            {/* Decorative gradient border on hover */}
                            <div className="absolute inset-0 border-2 border-transparent group-hover:border-[#506EF5]/10 rounded-2xl pointer-events-none transition-colors"></div>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>

            {filteredItems.length === 0 && (
                <div className="text-center py-20 opacity-40">
                    <Key className="w-12 h-12 mx-auto mb-4" />
                    <p>No credentials found matching your search.</p>
                </div>
            )}
        </motion.div>
    );
}
