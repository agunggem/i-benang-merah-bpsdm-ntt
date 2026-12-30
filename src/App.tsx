import React from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Layout } from './components/Layout';
import { AuthGate } from './components/AuthGate';
import { AccountManagementView } from './components/AccountManagementView';
import { DashboardView } from './components/DashboardView';
import { AuditView } from './components/AuditView';
import { ValueForMoneyView } from './components/ValueForMoneyView';
import { MasterDataView } from './components/MasterDataView';
import { PokinTreeView } from './components/PokinTreeView';
import { PerencanaanView } from './components/PerencanaanView';
import { KinerjaView } from './components/KinerjaView';
import { PanduanView } from './components/PanduanView';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan saat merender aplikasi.',
    };
  }

  private handleResetStorage = () => {
    try {
      window.localStorage.removeItem('si_benang_merah_bpsdm_ntt_v1');
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-slate-900">
          <div className="w-full max-w-lg rounded-lg border border-red-200 bg-white p-6 shadow-sm">
            <h1 className="text-lg font-bold text-red-800">
              Terjadi Gangguan Pemrosesan Data SI-BENANG MERAH
            </h1>
            <p className="mt-2 text-sm text-slate-600">{this.state.message}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Muat Ulang Halaman
              </button>
              <button
                type="button"
                onClick={this.handleResetStorage}
                className="rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
              >
                Reset ke Data Simulasi Awal
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const ActiveView: React.FC = () => {
  const { activeRoute } = useStore();

  switch (activeRoute) {
    case 'dashboard':
      return <DashboardView />;
    case 'audit':
      return <AuditView />;
    case 'vfm':
      return <ValueForMoneyView />;
    case 'master':
      return <MasterDataView />;
    case 'akun':
      return <AccountManagementView />;
    case 'panduan':
      return <PanduanView />;
    case 'modul1_rpjmd':
    case 'modul2_renstra':
    case 'modul4_renja':
    case 'modul5_pk':
      return <PerencanaanView section={activeRoute} />;
    case 'modul3_pokin':
      return <PokinTreeView />;
    case 'modul6_mph':
    case 'modul7_skp':
    case 'modul8_dialog':
    case 'modul9_evaluasi':
      return <KinerjaView section={activeRoute} />;
    default:
      return <DashboardView />;
  }
};

const AppShell: React.FC = () => {
  const { authReady, showAuthGate, authBlockReason, clearAuthBlockReason } = useStore();

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Memeriksa sesi Supabase Cloud...
      </div>
    );
  }

  if (showAuthGate) {
    return (
      <AuthGate
        blockReason={authBlockReason}
        onClearBlockReason={clearAuthBlockReason}
      />
    );
  }

  return (
    <Layout>
      <ActiveView />
    </Layout>
  );
};

export default function App() {
  return (
    <AppErrorBoundary>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </AppErrorBoundary>
  );
}
