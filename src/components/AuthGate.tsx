import React, { useState } from 'react';
import { Cloud, Loader2, Lock, Mail, ShieldAlert, ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

interface AuthGateProps {
  blockReason: string | null;
  onClearBlockReason: () => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ blockReason, onClearBlockReason }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMsg('Email dan kata sandi wajib diisi.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    onClearBlockReason();

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        throw error;
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Autentikasi gagal. Periksa kembali email dan kata sandi Anda.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const activeError = blockReason || errorMsg;

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 text-slate-900">
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
        {/* Top Institutional Banner */}
        <div className="bg-slate-900 px-6 py-6 text-white">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
            <Cloud className="h-3.5 w-3.5" />
            Supabase PostgreSQL Cloud · Akses Terkendali Superadmin
          </div>
          <h1 className="mt-3 text-xl font-bold tracking-tight">SI-BENANG MERAH</h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Sistem Perencanaan &amp; Kinerja ASN Terintegrasi — BPSDM Provinsi Nusa Tenggara Timur
          </p>
        </div>

        {/* Restricted Access Notice */}
        <div className="border-b border-slate-200 bg-slate-50 px-6 py-3.5">
          <div className="flex items-start gap-2.5 text-xs text-slate-600">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <p className="leading-relaxed">
              <strong>Akses Khusus Akun Terdaftar:</strong> Pendaftaran mandiri dinonaktifkan. Hanya
              akun ASN yang didaftarkan dan diaktifkan oleh <strong>Superadmin</strong> BPSDM
              Provinsi NTT yang dapat masuk.
            </p>
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {activeError && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-relaxed text-red-800"
            >
              {activeError}
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="mb-1 block text-xs font-medium text-slate-700">
              Email Akun ASN Terdaftar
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
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi akun Anda"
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
                Memverifikasi Hak Akses...
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                Masuk SI-BENANG MERAH
              </>
            )}
          </button>

          <p className="text-center text-[11px] leading-relaxed text-slate-500">
            Belum memiliki akun atau akses Anda dihentikan? Hubungi <strong>Superadmin BPSDM Provinsi NTT</strong>.
          </p>
        </form>
      </div>
    </div>
  );
};
