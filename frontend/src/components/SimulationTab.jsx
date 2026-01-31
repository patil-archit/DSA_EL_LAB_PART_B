import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Activity, Search, ShieldAlert, Cpu, Share2 } from 'lucide-react';
import { ImpactGraph } from './ImpactGraph';
import { GlobalNetwork } from './GlobalNetwork';
import { useAuth } from '../contexts/AuthContext';

export function SimulationTab({ selectedService, setSelectedService }) {
    const { currentUser } = useAuth();
    const [details, setDetails] = useState(null);

    // Fetch details when service is selected to show metrics
    useEffect(() => {
        if (!selectedService) {
            setDetails(null);
            return;
        }

        const uid = currentUser?.uid || "default_user";
        fetch(`http://localhost:8000/passwords/${selectedService}`, {
            headers: { 'X-User-ID': uid }
        })
            .then(res => {
                if (res.ok) return res.json();
                return null;
            })
            .then(data => {
                // Also fetch impact data to get accurate counts if needed, 
                // but Graph handles its own fetching. We just need basic stats here.
                setDetails(data);
            })
            .catch(err => console.error(err));
    }, [selectedService, currentUser]);

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="h-[calc(100vh-200px)] min-h-[600px] flex flex-col lg:flex-row gap-6"
        >
            {/* LEFT: Simulation Control & Graph */}
            <div className="flex-1 bg-white/40 border border-white/40 rounded-2xl p-6 backdrop-blur-sm shadow-sm flex flex-col">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold uppercase tracking-wider text-[#221F20] flex items-center gap-2 text-sm">
                        <Activity className="w-4 h-4 text-[#506EF5]" />
                        Breach Simulation Lab
                    </h3>

                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 w-4 h-4 text-[#221F20]/40" />
                        <input
                            type="text"
                            placeholder="Check a service..."
                            className="bg-white/50 border border-[#221F20]/10 rounded-full py-2 pl-9 pr-4 text-sm focus:ring-1 focus:ring-[#506EF5] outline-none w-64 transition-all"
                            value={selectedService}
                            onChange={(e) => setSelectedService(e.target.value)}
                        />
                    </div>
                </div>

                <div className="flex-1 rounded-xl bg-[#221F20]/5 border border-[#221F20]/5 relative overflow-hidden">
                    {selectedService ? (
                        <ImpactGraph serviceName={selectedService} />
                    ) : (
                        <GlobalNetwork onNodeClick={setSelectedService} />
                    )}
                </div>
            </div>

            {/* RIGHT: Details Panel */}
            <div className="w-full lg:w-80 bg-white/60 border border-white/60 rounded-2xl p-6 backdrop-blur-md shadow-sm h-full overflow-y-auto">
                <h3 className="font-bold uppercase tracking-wider text-[#221F20]/40 text-xs mb-6">Target Metrics</h3>

                {details ? (
                    <div className="space-y-6">
                        <div className="text-center mb-6">
                            <div className="w-16 h-16 bg-[#221F20] rounded-2xl mx-auto flex items-center justify-center text-white text-2xl font-serif mb-3 shadow-lg shadow-[#221F20]/20">
                                {details.service.charAt(0).toUpperCase()}
                            </div>
                            <h2 className="text-xl font-bold text-[#221F20]">{details.service}</h2>
                            <p className="text-xs text-[#221F20]/60">{details.username}</p>
                        </div>

                        <div className="space-y-4">
                            <DetailItem
                                icon={<Cpu className="w-4 h-4" />}
                                label="Encryption Strength"
                                value={`${details.strength_score || 0} bits`} // Assuming we pass score, or fetch analysis
                                sub={details.strength_score < 50 ? "Weak Encryption" : "Strong Encryption"}
                            />
                            <DetailItem
                                icon={<Share2 className="w-4 h-4" />}
                                label="Reuse Count"
                                value={details.reuse_count}
                                sub="Linked Services"
                                alert={details.reuse_count > 1}
                            />
                            <DetailItem
                                icon={<ShieldAlert className="w-4 h-4" />}
                                label="Status"
                                value={details.status}
                                alert={details.status !== "Active"}
                            />
                        </div>

                        <div className="pt-6 border-t border-[#221F20]/10">
                            <p className="text-xs leading-relaxed text-[#221F20]/60">
                                <strong>Simulation Note:</strong> If this node is compromised, the graph shows the cascading effect through reused credentials (red lines) and user correlation (dashed lines).
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                        <Activity className="w-8 h-8 mb-3" />
                        <p className="text-sm">Select a service to view calculated metrics.</p>
                    </div>
                )}
            </div>
        </motion.div>
    );
}

function DetailItem({ icon, label, value, sub, alert }) {
    return (
        <div className={`p-3 rounded-xl border ${alert ? "bg-red-50 border-red-100" : "bg-white border-[#221F20]/5"}`}>
            <div className="flex items-center gap-3 mb-1">
                <div className={`p-1.5 rounded-lg ${alert ? "bg-red-100 text-red-600" : "bg-[#221F20]/5 text-[#221F20]/60"}`}>
                    {icon}
                </div>
                <div className="text-xs uppercase tracking-wider font-bold text-[#221F20]/40">{label}</div>
            </div>
            <div className={`text-lg font-bold ${alert ? "text-red-900" : "text-[#221F20]"}`}>{value}</div>
            {sub && <div className={`text-xs ${alert ? "text-red-700" : "text-[#221F20]/40"}`}>{sub}</div>}
        </div>
    );
}
