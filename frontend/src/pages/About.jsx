import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Lock, Activity, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function About() {
    return (
        <div className="min-h-screen bg-[#F2EDEB] text-[#221F20] relative font-sans selection:bg-[#506EF5]/30 overflow-hidden">
            {/* Background Ambient Elements */}
            <div className="absolute top-[-20%] left-[-10%] w-[50vw] h-[50vw] bg-[#506EF5]/5 rounded-full blur-3xl" />
            <div className="absolute bottom-[-20%] right-[-10%] w-[50vw] h-[50vw] bg-[#221F20]/5 rounded-full blur-3xl" />

            {/* Navigation */}
            <nav className="fixed top-0 left-0 w-full z-40 px-6 py-6 md:px-12 flex justify-between items-center mix-blend-multiply">
                <div className="uppercase tracking-[0.2em] text-sm font-semibold">
                    <Link to="/">PassFort</Link>
                </div>
                <div>
                    <Link to="/" className="flex items-center gap-2 text-sm uppercase tracking-wider hover:opacity-60 transition-opacity">
                        <ArrowLeft className="w-4 h-4" /> Back Home
                    </Link>
                </div>
            </nav>

            <main className="relative z-10 pt-32 pb-20 px-6 md:px-12 max-w-5xl mx-auto">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                >
                    <h1 className="text-serif text-5xl md:text-7xl leading-[0.9] text-[#221F20] mb-12">
                        The Architecture of <br />
                        <span className="italic font-light">Zero-Knowledge</span>
                    </h1>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-24">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2, duration: 0.8 }}
                        className="space-y-8"
                    >
                        <div className="p-8 bg-white/50 backdrop-blur-md rounded-2xl border border-white/40 shadow-xl">
                            <Shield className="w-10 h-10 text-[#506EF5] mb-6" />
                            <h3 className="text-xl font-bold uppercase tracking-wider mb-4">Fernet Encryption</h3>
                            <p className="text-lg leading-relaxed text-[#221F20]/80">
                                Your data is secured using Fernet symmetric encryption. This relies on AES-128 in CBC mode with a 128-bit key for encryption, and HMAC using SHA-256 for authentication. We do not store your master password; it is your only key.
                            </p>
                        </div>

                        <div className="p-8 bg-[#221F20] text-[#F2EDEB] rounded-2xl shadow-2xl">
                            <Lock className="w-10 h-10 text-[#F2EDEB] mb-6" />
                            <h3 className="text-xl font-bold uppercase tracking-wider mb-4">Zero-Knowledge</h3>
                            <p className="text-lg leading-relaxed text-[#F2EDEB]/80">
                                "Zero-Knowledge" means the server knows nothing about your data. Encryption happens locally or via secure transmission where keys are never persisted in a way that allows us to access your vault. Only you hold the keys.
                            </p>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4, duration: 0.8 }}
                        className="space-y-8 pt-8 md:pt-20"
                    >
                        <div className="p-8 bg-white/50 backdrop-blur-md rounded-2xl border border-white/40 shadow-xl">
                            <Activity className="w-10 h-10 text-emerald-600 mb-6" />
                            <h3 className="text-xl font-bold uppercase tracking-wider mb-4">Graph Analysis</h3>
                            <p className="text-lg leading-relaxed text-[#221F20]/80">
                                PassFort goes beyond storage. Our breach simulation engine builds an Impact Graph of your services. If one service is compromised, we instantly visualize the cascading risk to your other accounts based on reuse patterns.
                            </p>
                        </div>

                        <div className="relative p-8 border-l-2 border-[#221F20] ml-4">
                            <p className="font-serif italic text-2xl leading-relaxed text-[#221F20]">
                                "Security is not a product, but a process. We provide the tools to make that process elegant, unbreakable, and intuitive."
                            </p>
                        </div>
                    </motion.div>
                </div>
            </main>

            <footer className="fixed bottom-6 w-full px-6 md:px-12 flex justify-between text-[10px] uppercase tracking-widest opacity-40 z-0">
                <span>© 2026 PassFort Systems</span>
                <span>Secure. Encrypted. Eternal.</span>
            </footer>
        </div>
    );
}
