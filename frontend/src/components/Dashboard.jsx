import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { VaultTab } from './VaultTab';
import { SimulationTab } from './SimulationTab';
import { AlgorithmLab } from './AlgorithmLab';
import { Navbar } from './Navbar';
import { KeySetupModal } from './KeySetupModal';

import { useAuth } from '../contexts/AuthContext';

export function Dashboard() {
    const { currentUser } = useAuth(); // Get User
    const [activeTab, setActiveTab] = useState('vault');
    const [stats, setStats] = useState({ total_passwords: 0, reused_count: 0, weak_count: 0, upcoming_expiries: [], expiring_count: 0 });
    const [vaultItems, setVaultItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showKeySetup, setShowKeySetup] = useState(false);

    const fetchData = async () => {
        try {
            const uid = currentUser?.uid || "default_user";

            // 1. Check Auth Status for Master Key
            const authRes = await fetch('http://localhost:8000/auth/status', { headers: { 'X-User-ID': uid } });
            const authData = await authRes.json();

            if (!authData.has_master_key) {
                setShowKeySetup(true);
            } else {
                setShowKeySetup(false);
            }

            // 2. Fetch Data
            const [statsRes, listRes] = await Promise.all([
                fetch('http://localhost:8000/dashboard/stats', { headers: { 'X-User-ID': uid } }),
                fetch('http://localhost:8000/passwords', { headers: { 'X-User-ID': uid } })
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
        if (currentUser) {
            fetchData();
        }
    }, [currentUser]); // Refresh when user changes

    const [selectedService, setSelectedService] = useState('');

    const handleSimulate = (serviceName) => {
        setSelectedService(serviceName);
        setActiveTab('simulation');
    };

    return (
        <div className="min-h-screen pt-32 px-6 md:px-12 font-sans text-[#221F20] pb-20">
            <Navbar />

            {/* HEADER */}
            <div className="flex flex-col md:flex-row items-center justify-between mb-8 gap-6">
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

            {/* HEADER MODALS */}
            {showKeySetup && <KeySetupModal onComplete={() => setShowKeySetup(false)} />}

            {/* TABS HEADER */}
            <div className="flex gap-6 border-b border-[#221F20]/10 mb-8">
                <button
                    onClick={() => setActiveTab('vault')}
                    className={`pb-4 px-2 text-sm font-bold uppercase tracking-wider transition-all relative ${activeTab === 'vault' ? 'text-[#221F20]' : 'text-[#221F20]/40 hover:text-[#221F20]/70'}`}
                >
                    Vault Management
                    {activeTab === 'vault' && <motion.div layoutId="tab-line" className="absolute bottom-0 left-0 w-full h-0.5 bg-[#221F20]" />}
                </button>
                <button
                    onClick={() => setActiveTab('simulation')}
                    className={`pb-4 px-2 text-sm font-bold uppercase tracking-wider transition-all relative ${activeTab === 'simulation' ? 'text-[#221F20]' : 'text-[#221F20]/40 hover:text-[#221F20]/70'}`}
                >
                    Breach Simulation Lab
                    {activeTab === 'simulation' && <motion.div layoutId="tab-line" className="absolute bottom-0 left-0 w-full h-0.5 bg-[#506EF5]" />}
                </button>
                <button
                    onClick={() => setActiveTab('lab')}
                    className={`pb-4 px-2 text-sm font-bold uppercase tracking-wider transition-all relative ${activeTab === 'lab' ? 'text-[#221F20]' : 'text-[#221F20]/40 hover:text-[#221F20]/70'}`}
                >
                    Algorithm Visualizer
                    {activeTab === 'lab' && <motion.div layoutId="tab-line" className="absolute bottom-0 left-0 w-full h-0.5 bg-[#a855f7]" />}
                </button>
            </div>

            <AnimatePresence mode='wait'>
                {activeTab === 'vault' ? (
                    <VaultTab
                        key="vault"
                        stats={stats}
                        vaultItems={vaultItems}
                        fetchData={fetchData}
                        onSimulate={handleSimulate}
                    />
                ) : activeTab === 'simulation' ? (
                    <SimulationTab
                        key="simulation"
                        selectedService={selectedService}
                        setSelectedService={setSelectedService}
                    />
                ) : (
                    <AlgorithmLab key="lab" />
                )}
            </AnimatePresence>
        </div>
    );
}

// StatCard moved to VaultTab but if needed globally, export it from a common file.
// For now, removing local declaration since it's unused in Dashboard.jsx logic directly
// but check imports.

