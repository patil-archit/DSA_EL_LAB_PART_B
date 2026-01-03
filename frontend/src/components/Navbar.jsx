import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function Navbar() {
    const { currentUser, logout } = useAuth();

    return (
        <nav className="fixed top-0 left-0 w-full z-40 px-6 py-6 md:px-12 flex justify-between items-center mix-blend-multiply pointer-events-auto">
            <Link to="/" className="uppercase tracking-[0.2em] text-sm font-semibold text-[#221F20] no-underline">
                PassFort
            </Link>
            <div className="flex gap-4 items-center">
                <Link to="/about" className="text-sm uppercase tracking-wider hover:opacity-60 transition-opacity mr-4 text-[#221F20]">
                    About
                </Link>

                <Link to="/profile" className="text-sm uppercase tracking-wider hover:opacity-60 transition-opacity mr-4 text-[#221F20]">
                    Analysis
                </Link>

                <Link to="/dashboard" className="text-sm uppercase tracking-wider hover:opacity-60 transition-opacity mr-4 text-[#221F20]">
                    Vault
                </Link>

                {currentUser ? (
                    <button onClick={logout} className="px-6 py-2 rounded-full border border-[#221F20]/10 bg-white/10 backdrop-blur-md text-sm uppercase tracking-wider hover:bg-white/20 transition-all cursor-pointer text-[#221F20]">
                        Logout
                    </button>
                ) : (
                    <>
                        <Link to="/login" className="px-6 py-2 rounded-full border border-[#221F20]/10 bg-white/10 backdrop-blur-md text-sm uppercase tracking-wider hover:bg-white/20 transition-all cursor-pointer text-[#221F20]">
                            Login
                        </Link>
                        <Link to="/signup" className="hidden md:block px-6 py-2 rounded-full bg-[#221F20] text-[#F2EDEB] text-sm uppercase tracking-wider hover:bg-[#506EF5] transition-all cursor-pointer">
                            Sign Up
                        </Link>
                    </>
                )}
            </div>
        </nav>
    );
}
