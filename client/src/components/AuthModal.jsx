import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, AlertCircle, User, Mail, Lock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import CheckMateLogo from './CheckMateLogo';

export default function AuthModal() {
  const { authModalOpen, setAuthModalOpen, loginAccount, registerAccount, t } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!authModalOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'login') {
      const res = loginAccount({ username, password });
      if (!res.ok) {
        setError(t.auth[res.errorKey] || 'Invalid credentials');
        return;
      }
    } else {
      const res = registerAccount({ username, email, password });
      if (!res.ok) {
        setError(t.auth[res.errorKey] || 'Registration failed');
        return;
      }
    }

    setAuthModalOpen(false);
    navigate('/dashboard');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#111822] border border-white/10 shadow-2xl p-6 relative">
        <button
          onClick={() => setAuthModalOpen(false)}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-white/5 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6">
          <CheckMateLogo to="/" size="md" />
          <h2 className="mt-4 text-xl font-bold text-[#F9FAFB]">
            {mode === 'login' ? t.auth.loginTitle : t.auth.registerTitle}
          </h2>
          <p className="text-sm text-[#9CA3AF] mt-1">
            {mode === 'login' ? t.auth.loginSub : t.auth.registerSub}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0B0F14] border border-white/5 mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
              mode === 'login'
                ? 'bg-[#10B981] text-[#0B0F14]'
                : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            {t.login}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
              mode === 'register'
                ? 'bg-[#10B981] text-[#0B0F14]'
                : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            {t.register}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">
              {t.auth.username}
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="e.g. Asadbek_UZ"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0B0F14] border border-white/10 text-sm text-white focus:outline-none focus:border-[#10B981]"
              />
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">
                {t.auth.email}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="name@example.com"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0B0F14] border border-white/10 text-sm text-white focus:outline-none focus:border-[#10B981]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5">
              {t.auth.password}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0B0F14] border border-white/10 text-sm text-white focus:outline-none focus:border-[#10B981]"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 text-xs text-[#EF4444] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#10B981] hover:bg-[#0ea572] text-[#0B0F14] font-bold text-sm transition-all shadow-emeraldGlow"
          >
            {mode === 'login' ? t.auth.loginBtn : t.auth.registerBtn}
          </button>
        </form>
      </div>
    </div>
  );
}
