import React, { useState } from 'react';
import { Cloud, Database, Loader2, Lock, Mail, ShieldCheck, UserPlus } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

interface AuthGateProps {
  onUseLocalMode: () => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onUseLocalMode }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMsg('Email dan kata sandi wajib diisi.');
      return;
    }
    if (mode === 'register' && password.length < 6) {
      setErrorMsg('Kata sandi minimal 6 karakter.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          throw error;
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim() || cleanEmail.split('@')[0],
            },
          },
        });
        if (error) {
          throw error;
        }
        if (!data.session) {
          setInfoMsg(
            'Pendaftaran berhasil. Silakan periksa kotak masuk email Anda untuk konfirmasi akun, lalu masuk kembali.',
          );
          setMode('login');
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Autentikasi gagal. Periksa kembali kredensial Anda.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 text-slate-900">
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
        {/* Top Institutional Banner */}
        <div className="bg-slate-900 px-6 py-6 text-white">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
            <Cloud className="h-3.5 w-3.5" />
            Supabase PostgreSQL Cloud · Multi-User ASN
          </div>
          <h1 className="mt-3 text-xl font-bold tracking-tight">SI-BENANG MERAH</h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Sistem Perencanaan &amp; Kinerja ASN Terintegrasi — BPSDM Provinsi Nusa Tenggara Timur
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="border-b border-slate-200 bg-slate-50 px-6 pt-4">
          <div className="grid grid-cols-2 gap-2 pb-3">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-emerald-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              Masuk Akun ASN
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-emerald-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              Daftar Akun Baru
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
            >
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900"
            >
              {infoMsg}
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-fullname" className="mb-1 block text-xs font-medium text-slate-700">
                Nama Lengkap ASN
              </label>
              <div className="relative">
                <UserPlus className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="auth-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama lengkap & gelar"
                  className="w-full rounded-md border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="mb-1 block text-xs font-medium text-slate-700">
              Email Dinas / Akun Supabase
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@nttprov.go.id"
                className="w-full rounded-md border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="mb-1 block text-xs font-medium text-slate-700">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="auth-password"
                type="password"
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full rounded-md border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Memproses Autentikasi...
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                {mode === 'login' ? 'Masuk & Sinkronkan Cloud' : 'Daftar & Aktifkan Akses Cloud'}
              </>
            )}
          </button>

          <p className="text-[11px] leading-relaxed text-slate-500">
            Seluruh 19 entitas ERD disimpan aman di PostgreSQL Cloud (terproteksi Row Level Security)
            sehingga hasil input tersinkronisasi lintas perangkat ASN BPSDM Provinsi NTT.
          </p>

          <div className="border-t border-slate-200 pt-3">
            <button
              type="button"
              onClick={onUseLocalMode}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Database className="h-3.5 w-3.5 text-slate-500" />
              Lanjutkan Sementara di Mode Lokal (Offline / Browser)
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
