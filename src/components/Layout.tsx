import React, { useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Cloud,
  CloudOff,
  Database,
  Download,
  FileSpreadsheet,
  GitBranch,
  Landmark,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Scale,
  ShieldAlert,
  Target,
  Upload,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { NavRoute } from '../domain/types';

interface NavItem {
  id: NavRoute;
  label: string;
  shortTitle: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'utama' | 'siklus';
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard Eksekutif',
    shortTitle: 'Dashboard Eksekutif',
    icon: LayoutDashboard,
    group: 'utama',
  },
  {
    id: 'audit',
    label: 'Audit Benang Merah',
    shortTitle: 'Audit Benang Merah',
    icon: ShieldAlert,
    group: 'utama',
  },
  {
    id: 'vfm',
    label: 'Peta Value for Money',
    shortTitle: 'Peta Value for Money',
    icon: Wallet,
    group: 'utama',
  },
  {
    id: 'master',
    label: 'Master Data',
    shortTitle: 'Master Data (Pegawai & Rekening)',
    icon: Database,
    group: 'utama',
  },
  {
    id: 'panduan',
    label: 'Panduan & Dokumen',
    shortTitle: 'Panduan, Diagram, Video & SPBE',
    icon: BookOpen,
    group: 'utama',
  },
  {
    id: 'modul1_rpjmd',
    label: '1. RPJMD Daerah',
    shortTitle: 'Modul 1 — RPJMD Provinsi NTT',
    icon: Landmark,
    group: 'siklus',
  },
  {
    id: 'modul2_renstra',
    label: '2. Renstra BPSDM',
    shortTitle: 'Modul 2 — Renstra BPSDM NTT',
    icon: Target,
    group: 'siklus',
  },
  {
    id: 'modul3_pokin',
    label: '3. Pohon Kinerja',
    shortTitle: 'Modul 3 — Pohon Kinerja & Tagging',
    icon: GitBranch,
    group: 'siklus',
  },
  {
    id: 'modul4_renja',
    label: '4. Renja & DPA',
    shortTitle: 'Modul 4 — Renja & DPA Tahunan',
    icon: FileSpreadsheet,
    group: 'siklus',
  },
  {
    id: 'modul5_pk',
    label: '5. PK & Renaksi',
    shortTitle: 'Modul 5 — Perjanjian Kinerja & Renaksi',
    icon: Scale,
    group: 'siklus',
  },
  {
    id: 'modul6_mph',
    label: '6. Matriks Peran (MPH)',
    shortTitle: 'Modul 6 — Matriks Peran Hasil (MPH)',
    icon: Users,
    group: 'siklus',
  },
  {
    id: 'modul7_skp',
    label: '7. SKP & IKI',
    shortTitle: 'Modul 7 — SKP, IKI & Perilaku BerAKHLAK',
    icon: ClipboardCheck,
    group: 'siklus',
  },
  {
    id: 'modul8_dialog',
    label: '8. Dialog & Realisasi TW',
    shortTitle: 'Modul 8 — Dialog Kinerja & Realisasi Triwulan',
    icon: MessageSquare,
    group: 'siklus',
  },
  {
    id: 'modul9_evaluasi',
    label: '9. Evaluasi & LKjIP',
    shortTitle: 'Modul 9 — Evaluasi Pegawai & Auto-Draft LKjIP',
    icon: Award,
    group: 'siklus',
  },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeRoute,
    setActiveRoute,
    audit,
    exportJson,
    importJson,
    resetToSeed,
    toast,
    clearToast,
    isSupabaseConfigured,
    membership,
    storageMode,
    cloudSyncStatus,
    openAuthGate,
    refreshFromCloud,
    signOut,
  } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeRoute) ?? NAV_ITEMS[0];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const renderNavLinks = (group: 'utama' | 'siklus') =>
    NAV_ITEMS.filter((item) => item.group === group).map((item) => {
      const Icon = item.icon;
      const isActive = activeRoute === item.id;
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => {
            setActiveRoute(item.id);
            setMobileOpen(false);
          }}
          aria-current={isActive ? 'page' : undefined}
          className={`flex w-full items-center justify-between gap-2.5 rounded-md px-3 py-2 text-left text-sm transition-colors ${
            isActive
              ? 'bg-emerald-700 font-semibold text-white'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <Icon className="h-4 w-4 shrink-0 opacity-90" />
            <span className="truncate">{item.label}</span>
          </span>
          {item.id === 'audit' && audit.total_anomali > 0 && (
            <span
              className={`font-mono text-xs font-semibold tabular-nums ${
                isActive ? 'text-emerald-100' : 'text-amber-400'
              }`}
            >
              {audit.total_anomali}
            </span>
          )}
        </button>
      );
    });

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-900 text-slate-100 lg:flex print:hidden">
        <div className="border-b border-slate-800 px-5 py-5">
          <div className="text-base font-bold tracking-tight text-white">SI-BENANG MERAH</div>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            BPSDM Provinsi Nusa Tenggara Timur
          </p>
        </div>

        <nav
          aria-label="Navigasi utama"
          className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
        >
          <div className="space-y-1">
            <div className="px-3 pb-1 text-xs font-medium text-slate-400">
              Eksekutif & Pengawasan
            </div>
            {renderNavLinks('utama')}
          </div>

          <div className="space-y-1 border-t border-slate-800 pt-4">
            <div className="px-3 pb-1 text-xs font-medium text-slate-400">
              Alur PermenPANRB 6/2022
            </div>
            {renderNavLinks('siklus')}
          </div>
        </nav>

        <div className="space-y-2 border-t border-slate-800 px-4 py-3.5 text-xs">
          {storageMode === 'cloud' && membership ? (
            <div className="rounded-md border border-emerald-800/70 bg-emerald-950/60 p-2.5">
              <div className="flex items-center justify-between gap-2 text-emerald-300">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  {cloudSyncStatus === 'loading' || cloudSyncStatus === 'saving' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Cloud className="h-3.5 w-3.5" />
                  )}
                  Supabase Cloud
                </span>
                <span className="font-mono text-[10px] uppercase text-emerald-200">
                  {membership.role}
                </span>
              </div>
              <p className="mt-1 truncate text-[11px] text-slate-300" title={membership.email}>
                {membership.email}
              </p>
              <div className="mt-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void refreshFromCloud()}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
                >
                  <RefreshCw className="h-3 w-3" />
                  Sinkron
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex items-center justify-center gap-1 rounded bg-slate-800 px-2 py-1 text-[11px] font-medium text-red-300 hover:bg-red-950/70"
                >
                  <LogOut className="h-3 w-3" />
                  Keluar
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-md border border-slate-700 bg-slate-800/70 p-2.5">
              <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                <CloudOff className="h-3.5 w-3.5" />
                Mode Lokal (Browser)
              </div>
              {isSupabaseConfigured && (
                <button
                  type="button"
                  onClick={openAuthGate}
                  className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded bg-emerald-700 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-600"
                >
                  <LogIn className="h-3 w-3" />
                  Masuk Supabase Cloud
                </button>
              )}
            </div>
          )}
          <div className="px-1 text-slate-400">Tahun Anggaran 2026 · 19 Entitas ERD</div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-slate-900 text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <div>
                <div className="text-base font-bold text-white">SI-BENANG MERAH</div>
                <p className="text-xs text-slate-400">BPSDM Provinsi NTT</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Tutup menu navigasi"
                className="rounded-md p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav aria-label="Navigasi seluler" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
              <div className="space-y-1">
                <div className="px-3 pb-1 text-xs font-medium text-slate-400">
                  Eksekutif & Pengawasan
                </div>
                {renderNavLinks('utama')}
              </div>
              <div className="space-y-1 border-t border-slate-800 pt-4">
                <div className="px-3 pb-1 text-xs font-medium text-slate-400">
                  Alur PermenPANRB 6/2022
                </div>
                {renderNavLinks('siklus')}
              </div>
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract: Breadcrumb on left, compact data controls on right */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 print:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden font-medium text-slate-500 sm:inline whitespace-nowrap">
                BPSDM Prov. NTT
              </span>
              <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate font-semibold text-slate-900">
                {currentNav.shortTitle}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {storageMode === 'cloud' ? (
              <button
                type="button"
                onClick={() => void refreshFromCloud()}
                title="Sinkronkan ulang data terbaru dari Supabase PostgreSQL Cloud"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
              >
                {cloudSyncStatus === 'loading' || cloudSyncStatus === 'saving' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Cloud className="h-3.5 w-3.5" />
                )}
                <span className="hidden md:inline">
                  {cloudSyncStatus === 'saving'
                    ? 'Menyimpan...'
                    : cloudSyncStatus === 'loading'
                      ? 'Memuat...'
                      : 'Cloud Aktif'}
                </span>
              </button>
            ) : isSupabaseConfigured ? (
              <button
                type="button"
                onClick={openAuthGate}
                title="Masuk dengan akun ASN untuk penyimpanan Supabase Cloud"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Masuk Cloud</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setActiveRoute('panduan')}
              aria-label="Panduan"
              title="Buka Panduan, Diagram, Video Demo & Dokumen SPBE"
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 ${
                activeRoute === 'panduan'
                  ? 'border-emerald-700 bg-emerald-700 text-white'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Panduan</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Pilih berkas JSON cadangan"
            />
            <button
              type="button"
              onClick={exportJson}
              aria-label="Export JSON"
              title="Export JSON"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:px-3"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export JSON</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Import JSON"
              title="Import JSON"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:px-3"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Import JSON</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              aria-label="Reset Simulasi"
              title="Reset Simulasi"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 sm:px-3"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Reset Simulasi</span>
            </button>
          </div>
        </header>

        {/* Inline Toast Banner */}
        {toast && (
          <div
            role="status"
            className={`border-b px-4 py-2.5 text-sm sm:px-6 print:hidden ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : toast.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-900'
                  : 'border-slate-200 bg-slate-100 text-slate-800'
            }`}
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{toast.text}</span>
              </div>
              <button
                type="button"
                onClick={clearToast}
                aria-label="Tutup notifikasi"
                className="rounded p-1 opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* Confirmation Dialog for Reset Simulasi (No window.confirm!) */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
        >
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl">
            <h2 id="reset-dialog-title" className="text-base font-semibold text-slate-900">
              Reset ke Data Simulasi BPSDM NTT?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Seluruh perubahan yang tersimpan pada penyimpanan lokal browser akan dikembalikan ke
              data simulasi awal (19 entitas ERD lengkap beserta skenario uji anomali Audit Benang
              Merah).
            </p>
            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="whitespace-nowrap rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  resetToSeed();
                  setConfirmResetOpen(false);
                }}
                className="whitespace-nowrap rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
              >
                Ya, Reset Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
