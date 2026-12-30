import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  computeRollupEvaluasiPegawai,
  computeRollupLkjipDraft,
  runStructuralAudit,
} from '../domain/analytics';
import { anonymizeLegacySeedData, createSeedData } from '../domain/seedData';
import type {
  DatabaseState,
  EntityKey,
  NavRoute,
  SemanticAuditResponse,
  StructuralAuditSummary,
} from '../domain/types';
import {
  PRIMARY_KEY_FIELD,
  validateDelete,
  validateEntireDatabase,
  validateRecord,
} from '../domain/validators';
import {
  deleteRecordFromSupabase,
  fetchFullDatabaseFromSupabase,
  fetchSbmMembership,
  insertRecordToSupabase,
  isSupabaseConfigured,
  replaceDatabaseInSupabase,
  supabase,
  syncRollupToSupabase,
  updateRecordInSupabase,
  type SbmMembership,
} from '../lib/supabaseClient';

const STORAGE_KEY = 'si_benang_merah_bpsdm_ntt_v1';

export interface MutationResult {
  ok: boolean;
  errors: string[];
}

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

export type StorageMode = 'cloud' | 'local';
export type CloudSyncStatus = 'idle' | 'loading' | 'saving' | 'error';

interface StoreContextValue {
  db: DatabaseState;
  audit: StructuralAuditSummary;
  activeRoute: NavRoute;
  setActiveRoute: (route: NavRoute) => void;
  addRecord: <K extends EntityKey>(entity: K, record: DatabaseState[K][number]) => MutationResult;
  updateRecord: <K extends EntityKey>(
    entity: K,
    pkValue: string,
    record: DatabaseState[K][number],
  ) => MutationResult;
  deleteRecord: (entity: EntityKey, pkValue: string) => MutationResult;
  resetToSeed: () => void;
  exportJson: () => void;
  importJson: (rawText: string) => MutationResult;
  syncRollupEvaluasiAndLkjip: () => {
    updatedEvaluasi: number;
    updatedLkjip: number;
    skippedIku: number;
  };
  semanticAuditResult: SemanticAuditResponse | null;
  setSemanticAuditResult: (res: SemanticAuditResponse | null) => void;
  toast: ToastMessage | null;
  showToast: (type: ToastMessage['type'], text: string) => void;
  clearToast: () => void;
  // Cloud Supabase & Auth state
  isSupabaseConfigured: boolean;
  authReady: boolean;
  authUser: User | null;
  membership: SbmMembership | null;
  storageMode: StorageMode;
  cloudSyncStatus: CloudSyncStatus;
  showAuthGate: boolean;
  authBlockReason: string | null;
  clearAuthBlockReason: () => void;
  refreshFromCloud: () => Promise<void>;
  signOut: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function loadInitialLocalState(): DatabaseState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw) as DatabaseState;
    const validation = validateEntireDatabase(parsed);
    if (!validation.valid) {
      return createSeedData();
    }
    return anonymizeLegacySeedData(parsed);
  } catch {
    return createSeedData();
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<DatabaseState>(() => loadInitialLocalState());
  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');
  const [semanticAuditResult, setSemanticAuditResult] = useState<SemanticAuditResponse | null>(
    null,
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Supabase Auth & Cloud sync states
  const [authReady, setAuthReady] = useState<boolean>(!isSupabaseConfigured);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [membership, setMembership] = useState<SbmMembership | null>(null);
  const [authBlockReason, setAuthBlockReason] = useState<string | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>('idle');

  const storageMode: StorageMode =
    isSupabaseConfigured && authUser && membership?.is_active ? 'cloud' : 'local';

  // Jika Supabase aktif, HANYA akun yang didaftarkan oleh Superadmin & berstatus aktif yang boleh masuk
  const showAuthGate =
    isSupabaseConfigured && authReady && (!authUser || !membership || !membership.is_active);

  const clearAuthBlockReason = useCallback(() => {
    setAuthBlockReason(null);
  }, []);

  const showToast = useCallback((type: ToastMessage['type'], text: string) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  const clearToast = useCallback(() => {
    setToast(null);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Cache lokal ke localStorage (juga berfungsi sebagai cache cepat saat offline)
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors in private sandboxes
    }
  }, [db]);

  const loadCloudDataForUser = useCallback(
    async (user: User, silent = false) => {
      setCloudSyncStatus('loading');
      try {
        const member = await fetchSbmMembership(user);
        if (!member) {
          setMembership(null);
          setAuthUser(null);
          setCloudSyncStatus('idle');
          setAuthBlockReason(
            'Akses ditolak: Akun Anda belum didaftarkan oleh Superadmin SI-BENANG MERAH BPSDM Provinsi NTT.',
          );
          if (supabase) {
            await supabase.auth.signOut();
          }
          return;
        }
        if (!member.is_active) {
          setMembership(null);
          setAuthUser(null);
          setCloudSyncStatus('idle');
          setAuthBlockReason(
            'Penggunaan akun Anda telah dihentikan (dinonaktifkan) oleh Superadmin BPSDM Provinsi NTT.',
          );
          if (supabase) {
            await supabase.auth.signOut();
          }
          return;
        }
        setAuthBlockReason(null);
        setMembership(member);
        const cloudDb = await fetchFullDatabaseFromSupabase();
        const isCloudEmpty =
          cloudDb.ref_pegawai.length === 0 && cloudDb.rpjmd_sasaran_daerah.length === 0;
        if (isCloudEmpty) {
          const seed = createSeedData();
          await replaceDatabaseInSupabase(seed);
          setDb(seed);
        } else {
          setDb(anonymizeLegacySeedData(cloudDb));
        }
        setCloudSyncStatus('idle');
        if (!silent) {
          showToast(
            'success',
            `Tersambung ke Supabase Cloud (${member.email} · Peran: ${member.role}).`,
          );
        }
      } catch (err: unknown) {
        setCloudSyncStatus('error');
        const msg =
          err instanceof Error ? err.message : 'Gagal memuat basis data dari Supabase Cloud.';
        showToast('error', msg);
      }
    },
    [showToast],
  );

  // Dengarkan sesi Supabase Auth saat aplikasi dibuka & saat login/logout
  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    let mounted = true;
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted) return;
        const user = data.session?.user ?? null;
        setAuthUser(user);
        if (user) {
          await loadCloudDataForUser(user, true);
        }
        if (mounted) setAuthReady(true);
      })
      .catch(() => {
        if (mounted) setAuthReady(true);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'INITIAL_SESSION') return;
      const user = session?.user ?? null;
      setAuthUser(user);
      if (user) {
        if (event === 'SIGNED_IN') {
          void loadCloudDataForUser(user, false);
        }
      } else {
        setMembership(null);
        setCloudSyncStatus('idle');
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadCloudDataForUser]);

  const refreshFromCloud = useCallback(async () => {
    if (!authUser) {
      showToast('info', 'Masuk dengan akun ASN terlebih dahulu untuk menyinkronkan data Cloud.');
      return;
    }
    await loadCloudDataForUser(authUser, false);
  }, [authUser, loadCloudDataForUser, showToast]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setAuthUser(null);
    setMembership(null);
    setActiveRoute('dashboard');
    setSemanticAuditResult(null);
    showToast('info', 'Anda telah keluar dari sesi Supabase Cloud.');
  }, [showToast]);

  const audit = useMemo(() => runStructuralAudit(db), [db]);

  const runCloudWrite = useCallback(
    (action: () => Promise<void>, rollbackDb: DatabaseState, successMsg: string) => {
      if (storageMode !== 'cloud') {
        showToast('success', successMsg);
        return;
      }
      setCloudSyncStatus('saving');
      void action()
        .then(() => {
          setCloudSyncStatus('idle');
          showToast('success', `${successMsg} (Tersimpan di Supabase Cloud)`);
        })
        .catch((err: unknown) => {
          setCloudSyncStatus('error');
          setDb(rollbackDb);
          const msg =
            err instanceof Error ? err.message : 'Gagal menyimpan perubahan ke Supabase Cloud.';
          showToast('error', `${msg} Perubahan dibatalkan.`);
        });
    },
    [storageMode, showToast],
  );

  const addRecord = useCallback(
    <K extends EntityKey>(entity: K, record: DatabaseState[K][number]): MutationResult => {
      const check = validateRecord(
        db,
        entity,
        record as unknown as Record<string, unknown>,
        'create',
      );
      if (!check.valid) {
        return { ok: false, errors: check.errors };
      }
      const prevSnapshot = db;
      setDb((prev) => ({
        ...prev,
        [entity]: [...prev[entity], record],
      }));
      runCloudWrite(
        () => insertRecordToSupabase(entity, record),
        prevSnapshot,
        `Data baru berhasil disimpan ke tabel ${entity}.`,
      );
      return { ok: true, errors: [] };
    },
    [db, runCloudWrite],
  );

  const updateRecord = useCallback(
    <K extends EntityKey>(
      entity: K,
      pkValue: string,
      record: DatabaseState[K][number],
    ): MutationResult => {
      const pkField = PRIMARY_KEY_FIELD[entity];
      const nextPkVal = String((record as unknown as Record<string, unknown>)[pkField] ?? '').trim();
      if (nextPkVal !== pkValue) {
        return {
          ok: false,
          errors: [`Primary Key (${pkField}) tidak boleh diubah saat mengedit data.`],
        };
      }
      const check = validateRecord(
        db,
        entity,
        record as unknown as Record<string, unknown>,
        'update',
      );
      if (!check.valid) {
        return { ok: false, errors: check.errors };
      }
      const prevSnapshot = db;
      setDb((prev) => ({
        ...prev,
        [entity]: (prev[entity] as unknown as Array<Record<string, unknown>>).map((row) =>
          String(row[pkField]) === pkValue ? (record as unknown as Record<string, unknown>) : row,
        ),
      }));
      runCloudWrite(
        () => updateRecordInSupabase(entity, pkValue, record),
        prevSnapshot,
        `Perubahan pada ${pkValue} (${entity}) berhasil disimpan.`,
      );
      return { ok: true, errors: [] };
    },
    [db, runCloudWrite],
  );

  const deleteRecord = useCallback(
    (entity: EntityKey, pkValue: string): MutationResult => {
      const check = validateDelete(db, entity, pkValue);
      if (!check.valid) {
        showToast('error', check.errors[0]);
        return { ok: false, errors: check.errors };
      }
      const pkField = PRIMARY_KEY_FIELD[entity];
      const prevSnapshot = db;
      setDb((prev) => ({
        ...prev,
        [entity]: (prev[entity] as unknown as Array<Record<string, unknown>>).filter(
          (row) => String(row[pkField]) !== pkValue,
        ),
      }));
      if (storageMode === 'cloud') {
        setCloudSyncStatus('saving');
        void deleteRecordFromSupabase(entity, pkValue)
          .then(() => {
            setCloudSyncStatus('idle');
            showToast('info', `Data ${pkValue} berhasil dihapus dari ${entity} (Supabase Cloud).`);
          })
          .catch((err: unknown) => {
            setCloudSyncStatus('error');
            setDb(prevSnapshot);
            const msg = err instanceof Error ? err.message : 'Gagal menghapus dari Supabase Cloud.';
            showToast('error', `${msg} Penghapusan dibatalkan.`);
          });
      } else {
        showToast('info', `Data ${pkValue} berhasil dihapus dari ${entity}.`);
      }
      return { ok: true, errors: [] };
    },
    [db, showToast, storageMode],
  );

  const resetToSeed = useCallback(() => {
    const fresh = createSeedData();
    const prevSnapshot = db;
    setDb(fresh);
    setSemanticAuditResult(null);
    if (storageMode === 'cloud') {
      setCloudSyncStatus('saving');
      void replaceDatabaseInSupabase(fresh)
        .then(() => {
          setCloudSyncStatus('idle');
          showToast(
            'info',
            'Seluruh 19 tabel di Supabase Cloud telah dikembalikan ke Data Simulasi BPSDM Provinsi NTT.',
          );
        })
        .catch((err: unknown) => {
          setCloudSyncStatus('error');
          setDb(prevSnapshot);
          const msg = err instanceof Error ? err.message : 'Gagal mereset data di Supabase Cloud.';
          showToast('error', msg);
        });
    } else {
      showToast('info', 'Seluruh 19 tabel telah dikembalikan ke Data Simulasi BPSDM Provinsi NTT.');
    }
  }, [db, showToast, storageMode]);

  const exportJson = useCallback(() => {
    const payload = JSON.stringify(db, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `si-benang-merah-bpsdm-ntt-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast('success', 'Cadangan basis data relasional (19 entitas JSON) berhasil diunduh.');
  }, [db, showToast]);

  const importJson = useCallback(
    (rawText: string): MutationResult => {
      try {
        const parsed = JSON.parse(rawText) as DatabaseState;
        const validation = validateEntireDatabase(parsed);
        if (!validation.valid) {
          showToast('error', `Import ditolak: ${validation.errors[0]}`);
          return { ok: false, errors: validation.errors };
        }
        const cleaned = anonymizeLegacySeedData(parsed);
        const prevSnapshot = db;
        setDb(cleaned);
        setSemanticAuditResult(null);
        runCloudWrite(
          () => replaceDatabaseInSupabase(cleaned),
          prevSnapshot,
          'Import JSON berhasil dan lolos validasi integritas PK/FK 19 entitas.',
        );
        return { ok: true, errors: [] };
      } catch {
        const err = 'Format berkas JSON tidak valid atau rusak.';
        showToast('error', err);
        return { ok: false, errors: [err] };
      }
    },
    [db, runCloudWrite, showToast],
  );

  const syncRollupEvaluasiAndLkjip = useCallback(() => {
    const nextEvaluasi = computeRollupEvaluasiPegawai(db);
    const nextLkjip = computeRollupLkjipDraft(db, nextEvaluasi);
    const skippedIku = Math.max(0, db.renstra_iku_opd.length - nextLkjip.length);
    const candidateDb: DatabaseState = {
      ...db,
      evaluasi_pegawai: nextEvaluasi,
      lkjip_capaian_opd: nextLkjip,
    };
    const validation = validateEntireDatabase(candidateDb);
    if (!validation.valid) {
      showToast('error', `Sinkronisasi Roll-Up dibatalkan: ${validation.errors[0]}`);
      return { updatedEvaluasi: 0, updatedLkjip: 0, skippedIku };
    }
    const prevSnapshot = db;
    setDb(candidateDb);
    runCloudWrite(
      () => syncRollupToSupabase(nextEvaluasi, nextLkjip),
      prevSnapshot,
      `Sinkronisasi Roll-Up Kunci 3 selesai: ${nextEvaluasi.length} Evaluasi Pegawai & ${nextLkjip.length} Draf LKjIP diperbarui.` +
        (skippedIku > 0
          ? ` (${skippedIku} IKU dilewati karena belum memiliki Perjanjian Kinerja / PK.)`
          : ''),
    );
    return { updatedEvaluasi: nextEvaluasi.length, updatedLkjip: nextLkjip.length, skippedIku };
  }, [db, runCloudWrite, showToast]);

  const value = useMemo<StoreContextValue>(
    () => ({
      db,
      audit,
      activeRoute,
      setActiveRoute,
      addRecord,
      updateRecord,
      deleteRecord,
      resetToSeed,
      exportJson,
      importJson,
      syncRollupEvaluasiAndLkjip,
      semanticAuditResult,
      setSemanticAuditResult,
      toast,
      showToast,
      clearToast,
      isSupabaseConfigured,
      authReady,
      authUser,
      membership,
      storageMode,
      cloudSyncStatus,
      showAuthGate,
      authBlockReason,
      clearAuthBlockReason,
      refreshFromCloud,
      signOut,
    }),
    [
      db,
      audit,
      activeRoute,
      addRecord,
      updateRecord,
      deleteRecord,
      resetToSeed,
      exportJson,
      importJson,
      syncRollupEvaluasiAndLkjip,
      semanticAuditResult,
      toast,
      showToast,
      clearToast,
      authReady,
      authUser,
      membership,
      storageMode,
      cloudSyncStatus,
      showAuthGate,
      authBlockReason,
      clearAuthBlockReason,
      refreshFromCloud,
      signOut,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore harus dipanggil di dalam StoreProvider.');
  }
  return ctx;
}
