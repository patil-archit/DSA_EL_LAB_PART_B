import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './pages/Login';
import Signup from './pages/Signup';
import { Dashboard } from './components/Dashboard';
import About from './pages/About';
import { Profile } from './pages/Profile';
import { VaultPulse } from './components/VaultPulse';
import { Navbar } from './components/Navbar';

// Protected Route Component
function PrivateRoute({ children }) {
  const { currentUser } = useAuth();
  return currentUser ? children : <Navigate to="/login" />;
}

// Landing Page Component (Extracted from previous App.js)
function LandingPage() {
  const { currentUser, logout } = useAuth();

  return (
    <>
      <Navbar />

      <main className="relative z-10 pt-32 pb-20 px-6 md:px-12 max-w-7xl mx-auto flex flex-col justify-center min-h-[80vh]">
        <h1 className="text-serif text-5xl md:text-8xl lg:text-9xl leading-[0.9] text-[#221F20] mb-8 opacity-0 animate-[fadeIn_1s_ease-out_forwards]">
          The Standard <br />
          <span className="italic font-light">for</span> Digital Security
        </h1>

        <div className="max-w-xl ml-auto mt-12 opacity-0 animate-[slideUp_1s_ease-out_0.3s_forwards]">
          <p className="text-lg md:text-xl leading-relaxed text-[#221F20]/80 mb-8">
            {currentUser
              ? `Welcome back, ${currentUser.email}. Your vault is secure.`
              : "PassFort secures your digital legacy with uncompromising elegance. Encryption meets high design in a sanctuary for your most critical assets."}
          </p>

          <Link to="/dashboard" className="group relative block w-fit px-8 py-4 bg-[#221F20] text-[#F2EDEB] overflow-hidden rounded-none hover:shadow-2xl transition-all duration-500">
            <span className="relative z-10 uppercase tracking-widest text-xs font-semibold group-hover:tracking-[0.3em] transition-all">
              {currentUser ? "Enter Vault" : "Enter Session"}
            </span>
          </Link>
        </div>
      </main>

      <footer className="fixed bottom-6 w-full px-6 md:px-12 flex justify-between text-[10px] uppercase tracking-widest opacity-40 z-0">
        <span>© 2026 PassFort Systems</span>
        <span>Secure. Encrypted. Eternal.</span>
      </footer>
    </>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="min-h-screen relative font-sans text-[#221F20]">
          {/* Dynamic Ambient Background */}
          <VaultPulse />

          {/* Fixed Ambient Glow (Overlay) */}
          <div className="vignette-glow" />

          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/about" element={<About />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <Dashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <PrivateRoute>
                  <Profile />
                </PrivateRoute>
              }
            />
          </Routes>
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;
