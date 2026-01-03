import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login, loginWithGoogle } = useAuth();
    const navigate = useNavigate();

    async function handleSubmit(e) {
        e.preventDefault();
        try {
            setError('');
            setLoading(true);
            await login(email, password);
            navigate('/');
        } catch (err) {
            setError('Failed to sign in: ' + err.message);
        }
        setLoading(false);
    }

    async function handleGoogleSignIn() {
        try {
            setError('');
            setLoading(true);
            await loginWithGoogle();
            navigate('/');
        } catch (err) {
            setError('Failed to sign in with Google: ' + err.message);
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center p-6 relative z-10">
            <Link to="/" className="absolute top-8 left-8 text-xs uppercase tracking-widest text-[#221F20]/60 hover:text-[#221F20] transition-colors flex items-center gap-2">
                <span>←</span> Back to Home
            </Link>
            <div className="max-w-md w-full bg-white/40 backdrop-blur-md border border-white/20 p-8 shadow-2xl">
                <h2 className="text-3xl font-serif text-[#221F20] mb-6 text-center">Welcome Back</h2>

                {error && <div className="bg-red-500/10 text-red-600 p-3 mb-4 text-sm border border-red-500/20">{error}</div>}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs uppercase tracking-widest text-[#221F20]/60 mb-2">Email</label>
                        <input
                            type="email"
                            required
                            className="w-full bg-white/50 border border-[#221F20]/10 p-3 focus:outline-none focus:border-[#506EF5] transition-colors"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-xs uppercase tracking-widest text-[#221F20]/60 mb-2">Password</label>
                        <input
                            type="password"
                            required
                            className="w-full bg-white/50 border border-[#221F20]/10 p-3 focus:outline-none focus:border-[#506EF5] transition-colors"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>

                    <button
                        disabled={loading}
                        type="submit"
                        className="w-full bg-[#221F20] text-[#F2EDEB] py-4 uppercase tracking-widest text-xs font-semibold hover:bg-[#506EF5] transition-colors"
                    >
                        Sign In
                    </button>
                </form>

                <div className="mt-4 flex items-center justify-between">
                    <hr className="w-full border-[#221F20]/10" />
                    <span className="px-4 text-xs text-[#221F20]/40 uppercase">or</span>
                    <hr className="w-full border-[#221F20]/10" />
                </div>

                <button
                    onClick={handleGoogleSignIn}
                    disabled={loading}
                    className="w-full mt-4 bg-white/60 border border-[#221F20]/10 py-4 uppercase tracking-widest text-xs font-semibold hover:bg-white transition-colors flex items-center justify-center gap-2"
                >
                    {/* Simple G icon */}
                    <span className="font-bold">G</span> Continue with Google
                </button>

                <div className="w-full text-center mt-6 text-xs uppercase tracking-widest text-[#221F20]/60">
                    Need an account? <Link to="/signup" className="text-[#506EF5] hover:underline">Sign Up</Link>
                </div>
            </div>
        </div>
    );
}
