import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

export default function Signup() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const { signup, verifyEmail } = useAuth();
    const navigate = useNavigate();

    async function handleSubmit(e) {
        e.preventDefault();

        if (password !== confirmPassword) {
            return setError('Passwords do not match');
        }

        try {
            setError('');
            setMessage('');
            setLoading(true);
            const userCredential = await signup(email, password);
            await verifyEmail(userCredential.user);
            setMessage('Account created! Check your inbox for verification.');
            // Optional: Navigate specifically or show message
            // navigate('/login'); 
        } catch (err) {
            setError('Failed to create an account: ' + err.message);
        }
        setLoading(false);
    }

    return (
        <div className="min-h-screen flex items-center justify-center p-6 relative z-10">
            <Link to="/" className="absolute top-8 left-8 text-xs uppercase tracking-widest text-[#221F20]/60 hover:text-[#221F20] transition-colors flex items-center gap-2">
                <span>←</span> Back to Home
            </Link>
            <div className="max-w-md w-full bg-white/40 backdrop-blur-md border border-white/20 p-8 shadow-2xl">
                <h2 className="text-3xl font-serif text-[#221F20] mb-6 text-center">Join PassFort</h2>

                {error && <div className="bg-red-500/10 text-red-600 p-3 mb-4 text-sm border border-red-500/20">{error}</div>}
                {message && <div className="bg-green-500/10 text-green-600 p-3 mb-4 text-sm border border-green-500/20">{message}</div>}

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
                    <div>
                        <label className="block text-xs uppercase tracking-widest text-[#221F20]/60 mb-2">Confirm Password</label>
                        <input
                            type="password"
                            required
                            className="w-full bg-white/50 border border-[#221F20]/10 p-3 focus:outline-none focus:border-[#506EF5] transition-colors"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                        />
                    </div>

                    <button
                        disabled={loading}
                        type="submit"
                        className="w-full bg-[#221F20] text-[#F2EDEB] py-4 uppercase tracking-widest text-xs font-semibold hover:bg-[#506EF5] transition-colors"
                    >
                        Sign Up
                    </button>
                </form>

                <div className="w-full text-center mt-6 text-xs uppercase tracking-widest text-[#221F20]/60">
                    Already have an account? <Link to="/login" className="text-[#506EF5] hover:underline">Sign In</Link>
                </div>
            </div>
        </div>
    );
}
