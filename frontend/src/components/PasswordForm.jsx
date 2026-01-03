import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, User, Globe, AlertTriangle, CheckCircle, ShieldAlert } from 'lucide-react';

export function PasswordForm({ onPasswordAdded, initialData, onCancelEdit }) {
  const [formData, setFormData] = useState({ service: '', username: '', password: '' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  // Effect to populate form when editing
  useEffect(() => {
    if (initialData) {
      setFormData({
        service: initialData.service,
        username: initialData.username,
        password: initialData.password || ''
      });
      setResult(null);
    } else {
      setFormData({ service: '', username: '', password: '' });
    }
  }, [initialData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const response = await fetch('http://localhost:8000/passwords', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      setResult(data);
      if (onPasswordAdded) onPasswordAdded();
    } catch (error) {
      console.error("Error saving password:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/40 border border-white/40 p-8 rounded-2xl shadow-sm backdrop-blur-sm"
    >
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold flex items-center gap-2 text-[#221F20] uppercase tracking-wider text-sm">
          <Lock className="w-4 h-4 text-[#506EF5]" />
          {initialData ? "Edit Password" : "Add New Password"}
        </h2>
        {initialData && (
          <button
            onClick={onCancelEdit}
            className="text-xs text-[#221F20]/60 hover:text-[#221F20] underline transition-colors"
            type="button"
          >
            Cancel
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="relative">
          <Globe className="absolute left-4 top-3.5 w-4 h-4 text-[#221F20]/40" />
          <input
            type="text"
            placeholder="Service (e.g. Netflix)"
            className={`w-full bg-white/50 text-[#221F20] pl-10 pr-4 py-3 rounded-xl border ${initialData ? 'border-[#506EF5]/30 bg-[#506EF5]/5 cursor-not-allowed' : 'border-[#221F20]/10'} focus:ring-1 focus:ring-[#506EF5] outline-none transition-all placeholder-[#221F20]/30 text-sm`}
            value={formData.service}
            onChange={(e) => setFormData({ ...formData, service: e.target.value })}
            required
            readOnly={!!initialData}
            title={initialData ? "To rename a service, please delete and re-add it." : ""}
          />
        </div>

        <div className="relative">
          <User className="absolute left-4 top-3.5 w-4 h-4 text-[#221F20]/40" />
          <input
            type="text"
            placeholder="Username"
            className="w-full bg-white/50 text-[#221F20] pl-10 pr-4 py-3 rounded-xl border border-[#221F20]/10 focus:ring-1 focus:ring-[#506EF5] outline-none transition-all placeholder-[#221F20]/30 text-sm"
            value={formData.username}
            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
            required
          />
        </div>

        <div className="relative">
          <ShieldAlert className="absolute left-4 top-3.5 w-4 h-4 text-[#221F20]/40" />
          <input
            type="password"
            placeholder="Password"
            className="w-full bg-white/50 text-[#221F20] pl-10 pr-4 py-3 rounded-xl border border-[#221F20]/10 focus:ring-1 focus:ring-[#506EF5] outline-none transition-all placeholder-[#221F20]/30 text-sm"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            required
          />
        </div>

        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          type="submit"
          disabled={loading}
          className="w-full bg-[#221F20] text-[#F2EDEB] font-semibold py-3 rounded-xl hover:bg-[#506EF5] transition-all disabled:opacity-50 text-sm uppercase tracking-wider shadow-lg shadow-[#221F20]/10"
        >
          {loading ? "Encrypting & Analyzing..." : (initialData ? "Update Credentials" : "Secure Save")}
        </motion.button>
      </form>

      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-6 overflow-hidden"
          >
            <div className={`p-5 rounded-xl border ${result.analysis.strength_desc === 'Weak' ? 'bg-red-50 border-red-100' : 'bg-emerald-50 border-emerald-100'}`}>
              <div className="flex items-center gap-2 mb-3">
                {result.analysis.strength_desc === 'Weak' ? <AlertTriangle className="text-red-500 w-4 h-4" /> : <CheckCircle className="text-emerald-500 w-4 h-4" />}
                <h3 className={`font-bold text-sm uppercase tracking-wider ${result.analysis.strength_desc === 'Weak' ? 'text-red-800' : 'text-emerald-800'}`}>Analysis Result</h3>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs mb-4">
                <div className="text-[#221F20]/60">Entropy: <span className="text-[#221F20] font-mono font-medium">{result.analysis.entropy} bits</span></div>
                <div className="text-[#221F20]/60">Crack Time: <span className="text-[#221F20] font-medium">{result.analysis.crack_time_display}</span></div>
                <div className="text-[#221F20]/60">Reuse Status:
                  {result.analysis.is_reused ?
                    <span className="text-red-600 font-bold ml-1">DETECTED!</span> :
                    <span className="text-emerald-600 font-bold ml-1">Unique</span>
                  }
                </div>
              </div>

              <div className="bg-white/60 p-4 rounded-lg text-sm text-[#221F20]/80 italic border border-[#221F20]/5">
                <p className="not-italic font-bold text-[#506EF5] text-[10px] uppercase tracking-wider mb-2">AI Insight</p>
                {result.ai_explanation}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
