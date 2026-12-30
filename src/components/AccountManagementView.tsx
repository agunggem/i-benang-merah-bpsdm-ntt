import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Loader2,
  Pencil,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  UserPlus,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { supabase, type SbmMembership, type SbmRole } from '../lib/supabaseClient';

const ROLE_OPTIONS: Array<{ value: SbmRole; label: string }> = [
  { value: 'OPERATOR', label: 'OPERATOR (Pengelola Kinerja / Bidang)' },
  { value: 'PEGAWAI', label: 'PEGAWAI (ASN Pelapor SKP & Dialog TW)' },
  { value: 'PIMPINAN', label: 'PIMPINAN (Kepala BPSDM / Sekretaris / Kabid)' },
  { value: 'ADMIN', label: 'ADMIN (Administrator Teknis)' },
  { value: 'SUPERADMIN', label: 'SUPERADMIN (Pengendali Penuh & Kelola Akun)' },
];

async function getAccessToken(): Promise<string> {
  if (!supabase) return '';
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? '';
}

export const AccountManagementView: React.FC = () => {
  const { db, membership, authUser, showToast } = useStore();
  const [accounts, setAccounts] = useState<SbmMembership[]>([]);
  const [hasAdminKey, setHasAdminKey] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  // Modal Tambah Akun Baru
  const [createOpen, setCreateOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newNip, setNewNip] = useState('');
  const [newRole, setNewRole] = useState<SbmRole>('OPERATOR');
  const [creating, setCreating] = useState(false);

  // Modal Edit Peran / NIP
  const [editingAccount, setEditingAccount] = useState<SbmMembership | null>(null);
  const [editRole, setEditRole] = useState<SbmRole>('OPERATOR');
  const [editFullName, setEditFullName] = useState('');
  const [editNip, setEditNip] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Modal Konfirmasi Hentikan / Aktifkan Akun
  const [confirmToggle, setConfirmToggle] = useState<SbmMembership | null>(null);

  // Modal Reset Sandi
  const [resetTarget, setResetTarget] = useState<SbmMembership | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetting, setResetting] = useState(false);

  const isSuperadmin = membership?.role === 'SUPERADMIN' && membership.is_active;

  const fetchAccounts = useCallback(async () => {
    if (!isSuperadmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin-users', {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as {
        users?: SbmMembership[];
        hasAdminKey?: boolean;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || `Gagal memuat daftar akun (HTTP ${res.status}).`);
      }
      setAccounts(data.users ?? []);
      setHasAdminKey(Boolean(data.hasAdminKey));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat daftar akun pengguna.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  }, [isSuperadmin]);

  useEffect(() => {
    void fetchAccounts();
  }, [fetchAccounts]);

  if (!isSuperadmin) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-900">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
          <div>
            <h1 className="text-base font-bold">Akses Terbatas Khusus Superadmin</h1>
            <p className="mt-1 text-xs leading-relaxed text-red-800">
              Menu Kelola Akun hanya dapat diakses oleh akun dengan peran <strong>SUPERADMIN</strong>.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setErrorMsg(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin-users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'create',
          email: newEmail.trim(),
          password: newPassword,
          full_name: newFullName.trim(),
          nip: newNip || null,
          role: newRole,
        }),
      });
      const data = (await res.json()) as {
        user?: SbmMembership;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mendaftarkan akun baru.');
      }
      showToast('success', data.message || 'Akun baru berhasil didaftarkan oleh Superadmin.');
      setCreateOpen(false);
      setNewEmail('');
      setNewPassword('');
      setNewFullName('');
      setNewNip('');
      setNewRole('OPERATOR');
      await fetchAccounts();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mendaftarkan akun baru.';
      setErrorMsg(msg);
      showToast('error', msg);
    } finally {
      setCreating(false);
    }
  };

  const handleConfirmToggleActive = async () => {
    if (!confirmToggle) return;
    const target = confirmToggle;
    const nextActive = !target.is_active;
    setConfirmToggle(null);
    setBusyUserId(target.user_id);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin-users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'toggle_active',
          user_id: target.user_id,
          is_active: nextActive,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengubah status akun.');
      }
      showToast('success', data.message || 'Status akun berhasil diperbarui.');
      await fetchAccounts();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengubah status akun.';
      showToast('error', msg);
    } finally {
      setBusyUserId(null);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    setSavingEdit(true);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin-users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'update_role',
          user_id: editingAccount.user_id,
          role: editRole,
          full_name: editFullName.trim(),
          nip: editNip || null,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memperbarui akun.');
      }
      showToast('success', data.message || 'Data akun berhasil diperbarui.');
      setEditingAccount(null);
      await fetchAccounts();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal memperbarui akun.';
      showToast('error', msg);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetting(true);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin-users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'reset_password',
          user_id: resetTarget.user_id,
          new_password: resetPassword,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mereset kata sandi.');
      }
      showToast('success', data.message || 'Kata sandi akun berhasil diperbarui.');
      setResetTarget(null);
      setResetPassword('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mereset kata sandi.';
      showToast('error', msg);
    } finally {
      setResetting(false);
    }
  };

  const activeCount = accounts.filter((a) => a.is_active).length;
  const suspendedCount = accounts.length - activeCount;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            Kontrol Akses Multi-User · Khusus Superadmin
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Kelola Akun Pengguna ASN
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Hanya akun yang didaftarkan melalui panel ini yang dapat login ke SI-BENANG MERAH.
            Superadmin dapat menghentikan atau mengaktifkan kembali akses akun kapan saja secara
            real-time.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchAccounts()}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Muat Ulang
          </button>
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <UserPlus className="h-4 w-4" />
            Daftarkan Akun Baru
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Total Akun Terdaftar</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {accounts.length}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Akun Aktif (Diizinkan Masuk)</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-emerald-700">
            {activeCount}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Akun Dihentikan (Diblokir RLS)</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-red-700">
            {suspendedCount}
          </p>
        </div>
      </div>

      {!hasAdminKey && !loading && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
          <strong>Info Aktivasi Cepat (Opsional):</strong> Anda sudah bisa mendaftarkan akun baru,
          mengubah peran, dan menghentikan/mengaktifkan akun sekarang. Jika ingin akun baru langsung
          aktif tanpa klik email verifikasi serta mengaktifkan fitur <em>Reset Sandi</em> langsung,
          tambahkan <code>SUPABASE_SECRET_KEY</code> (dari Supabase Dashboard → Project Settings →
          API Keys) ke Environment Variables Vercel.
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
        >
          {errorMsg}
        </div>
      )}

      {/* Accounts Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Memuat daftar akun terdaftar...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3">Nama &amp; Email Akun</th>
                  <th className="px-4 py-3">Tautan Pegawai (NIP)</th>
                  <th className="px-4 py-3">Peran</th>
                  <th className="px-4 py-3">Status Akses</th>
                  <th className="px-4 py-3 text-right">Kontrol Superadmin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {accounts.map((acc) => {
                  const isSelf = acc.user_id === authUser?.id;
                  const linkedPegawai = acc.nip
                    ? db.ref_pegawai.find((p) => p.nip === acc.nip)
                    : null;
                  const isBusy = busyUserId === acc.user_id;

                  return (
                    <tr key={acc.user_id} className="align-middle hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">
                          {acc.full_name || '-'}{' '}
                          {isSelf && (
                            <span className="ml-1 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                              Anda
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-xs text-slate-500">{acc.email}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {linkedPegawai ? (
                          <>
                            <div className="font-medium text-slate-800">{linkedPegawai.nama}</div>
                            <div className="font-mono text-slate-500">{linkedPegawai.nip}</div>
                          </>
                        ) : acc.nip ? (
                          <span className="font-mono">{acc.nip}</span>
                        ) : (
                          <span className="text-slate-400">Belum ditautkan</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded px-2 py-0.5 font-mono text-xs font-semibold ${
                            acc.role === 'SUPERADMIN'
                              ? 'bg-slate-900 text-emerald-300'
                              : 'bg-slate-100 text-slate-800'
                          }`}
                        >
                          {acc.role}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {acc.is_active ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                            <ShieldOff className="h-3.5 w-3.5" />
                            Dihentikan
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAccount(acc);
                              setEditRole(acc.role);
                              setEditFullName(acc.full_name);
                              setEditNip(acc.nip ?? '');
                            }}
                            title="Ubah peran atau profil akun"
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Ubah
                          </button>
                          {hasAdminKey && (
                            <button
                              type="button"
                              onClick={() => {
                                setResetTarget(acc);
                                setResetPassword('');
                              }}
                              title="Reset kata sandi akun"
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                              Sandi
                            </button>
                          )}
                          {!isSelf && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmToggle(acc)}
                              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-50 ${
                                acc.is_active
                                  ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-700 hover:text-white'
                                  : 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-700 hover:text-white'
                              }`}
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : acc.is_active ? (
                                <>
                                  <ShieldOff className="h-3.5 w-3.5" />
                                  Hentikan
                                </>
                              ) : (
                                <>
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  Aktifkan
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Daftarkan Akun Baru */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">Daftarkan Akun ASN Baru</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateAccount} className="space-y-4 p-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Nama Lengkap ASN *
                </label>
                <input
                  type="text"
                  required
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="Contoh: Kepala Bidang Pengembangan Kompetensi"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Email Akun Login *
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="pegawai@nttprov.go.id"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Kata Sandi Awal * (min. 6 karakter)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Masukkan kata sandi awal untuk diberikan ke pegawai"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Peran Akses *</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as SbmRole)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                  >
                    {ROLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Tautkan NIP Pegawai (Opsional)
                  </label>
                  <select
                    value={newNip}
                    onChange={(e) => setNewNip(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                  >
                    <option value="">-- Tidak ditautkan --</option>
                    {db.ref_pegawai.map((p) => (
                      <option key={p.nip} value={p.nip}>
                        {p.nama} ({p.nip})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  Simpan &amp; Aktifkan Akun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Ubah Peran & Profil */}
      {editingAccount && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">Ubah Peran Akun</h2>
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-4 p-5">
              <p className="font-mono text-xs text-slate-500">{editingAccount.email}</p>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Peran</label>
                <select
                  value={editRole}
                  disabled={editingAccount.user_id === authUser?.id}
                  onChange={(e) => setEditRole(e.target.value as SbmRole)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">NIP Pegawai</label>
                <select
                  value={editNip}
                  onChange={(e) => setEditNip(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">-- Tidak ditautkan --</option>
                  {db.ref_pegawai.map((p) => (
                    <option key={p.nip} value={p.nip}>
                      {p.nama} ({p.nip})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingAccount(null)}
                  className="rounded-md border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Reset Kata Sandi */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-5 shadow-xl">
            <h2 className="text-base font-bold text-slate-900">Reset Kata Sandi Akun</h2>
            <p className="mt-1 font-mono text-xs text-slate-500">{resetTarget.email}</p>
            <form onSubmit={handleResetPassword} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Kata Sandi Baru (min. 6 karakter)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="rounded-md border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={resetting}
                  className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  Simpan Sandi Baru
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hentikan / Aktifkan Akun */}
      {confirmToggle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl">
            <h2 className="text-base font-bold text-slate-900">
              {confirmToggle.is_active ? 'Hentikan Penggunaan Akun?' : 'Aktifkan Kembali Akun?'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {confirmToggle.is_active ? (
                <>
                  Akun <strong className="font-mono text-slate-900">{confirmToggle.email}</strong>{' '}
                  akan langsung dinonaktifkan. Seluruh akses baca/tulis data SI-BENANG MERAH pada
                  akun ini akan segera diblokir oleh Row Level Security (RLS) dan tidak dapat masuk
                  kembali hingga diaktifkan ulang oleh Superadmin.
                </>
              ) : (
                <>
                  Akun <strong className="font-mono text-slate-900">{confirmToggle.email}</strong>{' '}
                  akan diaktifkan kembali agar dapat masuk dan menggunakan SI-BENANG MERAH.
                </>
              )}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmToggle(null)}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmToggleActive()}
                className={`rounded-md px-4 py-2 text-xs font-semibold text-white ${
                  confirmToggle.is_active
                    ? 'bg-red-700 hover:bg-red-800'
                    : 'bg-emerald-700 hover:bg-emerald-800'
                }`}
              >
                {confirmToggle.is_active ? 'Ya, Hentikan Akun' : 'Ya, Aktifkan Akun'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
