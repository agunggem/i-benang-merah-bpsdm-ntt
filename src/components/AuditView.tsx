import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildSemanticAuditChains } from '../domain/analytics';
import type { AuditAnomalyCategory, SemanticAuditResponse } from '../domain/types';

type AuditTab = 'struktural' | 'semantik';

const CATEGORY_META: Array<{
  key: AuditAnomalyCategory;
  title: string;
  shortDesc: string;
}> = [
  {
    key: 'POKIN_TANPA_PENGAWAL',
    title: 'Pokin Tanpa Pengawal',
    shortDesc: 'Node Pohon Kinerja belum dipakai di MPH',
  },
  {
    key: 'ANGGARAN_TANPA_TUAN',
    title: 'Anggaran Tanpa Tuan',
    shortDesc: 'DPA berpagu tanpa tagging Pokin atau PK',
  },
  {
    key: 'TARGET_DRIFT',
    title: 'Target Drift (DPA vs PK)',
    shortDesc: 'Target DPA berbeda dengan Target PK',
  },
  {
    key: 'PARADOKS_CAPAIAN',
    title: 'Paradoks Capaian',
    shortDesc: 'SKP pegawai >= 95%, IKU LKjIP < 80%',
  },
  {
    key: 'REALISASI_TANPA_BUKTI',
    title: 'Realisasi Tanpa Bukti',
    shortDesc: 'Realisasi > 0 tanpa URL bukti / umpan balik',
  },
];

export const AuditView: React.FC = () => {
  const {
    db,
    audit,
    setActiveRoute,
    semanticAuditResult,
    setSemanticAuditResult,
    updateRecord,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AuditTab>('struktural');
  const [selectedCategory, setSelectedCategory] = useState<AuditAnomalyCategory | 'ALL'>('ALL');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [appliedIkiIds, setAppliedIkiIds] = useState<Record<string, boolean>>({});

  const semanticChains = useMemo(() => buildSemanticAuditChains(db), [db]);

  const filteredAnomalies = useMemo(() => {
    if (selectedCategory === 'ALL') return audit.semua;
    return audit.semua.filter((a) => a.kategori === selectedCategory);
  }, [audit.semua, selectedCategory]);

  const getCountByCategory = (cat: AuditAnomalyCategory): number => {
    switch (cat) {
      case 'POKIN_TANPA_PENGAWAL':
        return audit.pokin_tanpa_pengawal.length;
      case 'ANGGARAN_TANPA_TUAN':
        return audit.anggaran_tanpa_tuan.length;
      case 'TARGET_DRIFT':
        return audit.target_drift.length;
      case 'PARADOKS_CAPAIAN':
        return audit.paradoks_capaian.length;
      case 'REALISASI_TANPA_BUKTI':
        return audit.realisasi_tanpa_bukti.length;
    }
  };

  const handleRunSemanticAudit = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const response = await fetch('/api/audit-semantik', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chains: semanticChains }),
      });

      const rawBody = await response.text();
      let payload: Record<string, unknown> | null = null;
      try {
        payload = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : null;
      } catch {
        payload = null;
      }

      if (!response.ok) {
        const serverErr =
          typeof payload?.error === 'string'
            ? payload.error
            : `Server mengembalikan status HTTP ${response.status} (kemungkinan batas waktu koneksi tercapai). Silakan coba klik ulang tombol Audit AI.`;
        throw new Error(serverErr);
      }

      if (!payload || !Array.isArray(payload.temuan)) {
        throw new Error(
          'Respons server bukan format JSON hasil audit yang valid. Silakan muat ulang halaman dan coba kembali.',
        );
      }

      setSemanticAuditResult(payload as unknown as SemanticAuditResponse);
      setAppliedIkiIds({});
      showToast('success', 'Audit Substansi Semantik (Gemini API) selesai dijalankan.');
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal terhubung ke layanan Audit Semantik Gemini API.';
      setAiError(msg);
      showToast('error', msg);
    } finally {
      setAiLoading(false);
    }
  };

  const handleApplyRecommendation = (idIki: string, recommendedText: string) => {
    const existing = db.skp_rhk_indikator.find((i) => i.id_iki === idIki);
    if (!existing) {
      showToast('error', `IKI ${idIki} tidak lagi ditemukan pada basis data.`);
      return;
    }
    const res = updateRecord('skp_rhk_indikator', idIki, {
      ...existing,
      narasi_iki: recommendedText,
    });
    if (res.ok) {
      setAppliedIkiIds((prev) => ({ ...prev, [idIki]: true }));
      showToast(
        'success',
        `Narasi IKI ${idIki} diperbarui. Periksa juga keselarasan narasi RHK MPH di Modul 6 lalu jalankan Audit Ulang.`,
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            Pengawasan Integritas SAKIP & PermenPANRB No. 6 Tahun 2022
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Audit Benang Merah Kinerja & Anggaran
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Deteksi otomatis putusnya keterkaitan struktural antar-tabel ERD dan audit keselarasan
            substansi logika sebab-akibat berbasis Gemini API.
          </p>
        </div>

        {/* Segmented Tab Switcher */}
        <div
          role="tablist"
          aria-label="Jenis Audit Benang Merah"
          className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 lg:shrink-0 lg:flex-nowrap"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'struktural'}
            onClick={() => setActiveTab('struktural')}
            className={`whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
              activeTab === 'struktural'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tab 1: Audit Struktural ({audit.total_anomali})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'semantik'}
            onClick={() => setActiveTab('semantik')}
            className={`whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
              activeTab === 'semantik'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tab 2: Audit Substansi AI (Gemini)
          </button>
        </div>
      </div>

      {/* TAB 1: AUDIT STRUKTURAL OTOMATIS */}
      {activeTab === 'struktural' && (
        <div className="space-y-6">
          {/* 5 Category Warning Filter Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {CATEGORY_META.map((meta) => {
              const count = getCountByCategory(meta.key);
              const isSelected = selectedCategory === meta.key;
              return (
                <button
                  key={meta.key}
                  type="button"
                  onClick={() =>
                    setSelectedCategory((prev) => (prev === meta.key ? 'ALL' : meta.key))
                  }
                  className={`rounded-lg border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-emerald-700 bg-emerald-50/60'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700">{meta.title}</span>
                    <span
                      className={`font-mono text-lg font-bold tabular-nums ${
                        count > 0 ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {count}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-snug text-slate-500">{meta.shortDesc}</p>
                </button>
              );
            })}
          </div>

          {/* Filter status row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-slate-600">
              Menampilkan{' '}
              <strong className="font-mono font-semibold text-slate-900">
                {filteredAnomalies.length}
              </strong>{' '}
              temuan struktural real-time
              {selectedCategory !== 'ALL' && (
                <>
                  {' '}
                  · Filter aktif:{' '}
                  <span className="font-semibold text-emerald-700">
                    {CATEGORY_META.find((c) => c.key === selectedCategory)?.title}
                  </span>
                </>
              )}
            </div>
            {selectedCategory !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Tampilkan Semua Kategori
              </button>
            )}
          </div>

          {/* Detailed Structural Anomalies Table */}
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            {filteredAnomalies.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <CheckCircle2 className="h-9 w-9 text-emerald-700" />
                <h2 className="mt-3 text-base font-semibold text-slate-900">
                  Tidak Ditemukan Anomali pada Kategori Ini
                </h2>
                <p className="mt-1 max-w-md text-sm text-slate-600">
                  Seluruh relasi perencanaan, penganggaran, dan realisasi pada ruang lingkup ini
                  telah memenuhi kaidah integritas benang merah.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">Kategori & Tingkat</th>
                      <th className="px-4 py-3">Referensi Entitas</th>
                      <th className="px-4 py-3">Uraian Temuan & Dampak SAKIP</th>
                      <th className="px-4 py-3 text-right">Tindak Lanjut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAnomalies.map((item) => (
                      <tr key={item.id} className="align-top hover:bg-slate-50/70">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-semibold text-slate-900">
                            {CATEGORY_META.find((c) => c.key === item.kategori)?.title}
                          </div>
                          <div
                            className={`mt-0.5 text-xs font-semibold ${
                              item.tingkat === 'KRITIS' ? 'text-red-700' : 'text-amber-700'
                            }`}
                          >
                            {item.tingkat === 'KRITIS' ? 'Kritis — Prioritas Utama' : 'Peringatan — Perlu Sinkronisasi'}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                          {item.entitas_ref}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-slate-900">{item.judul}</p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            {item.deskripsi}
                          </p>
                          <p className="mt-1.5 text-xs text-slate-500">
                            <span className="font-medium text-slate-700">Dampak:</span> {item.dampak}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setActiveRoute(item.target_modul)}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:border-emerald-700 hover:text-emerald-700"
                          >
                            Perbaiki di Modul
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: AUDIT SUBSTANSI / SEMANTIK (GEMINI API) */}
      {activeTab === 'semantik' && (
        <div className="space-y-6">
          {/* Action Control Strip */}
          <div className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
            <div className="max-w-2xl">
              <h2 className="text-base font-semibold text-slate-900">
                Audit Substansi & Logika Sebab-Akibat Berbasis Gemini API
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Mengirim {semanticChains.length} pasangan rantai narasi{' '}
                <span className="font-medium text-slate-800">
                  Sasaran Renstra → Pohon Kinerja → RHK (MPH) → IKI (SKP)
                </span>{' '}
                untuk mendeteksi <em>Salah Jenis Indikator (Output vs Outcome)</em> dan{' '}
                <em>Putusnya Kausalitas</em> sesuai PermenPANRB No. 6 Tahun 2022.
              </p>
            </div>
            <button
              type="button"
              disabled={aiLoading || semanticChains.length === 0}
              onClick={handleRunSemanticAudit}
              className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {aiLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menganalisis Substansi...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Jalankan Audit AI (Gemini)
                </>
              )}
            </button>
          </div>

          {/* API Error State */}
          {aiError && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
              <div className="space-y-1">
                <p className="font-semibold">Audit AI Semantik Tidak Dapat Diproses</p>
                <p className="text-xs leading-relaxed text-red-800">{aiError}</p>
              </div>
            </div>
          )}

          {/* Loading Skeleton */}
          {aiLoading && (
            <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-5">
              <div className="h-5 w-1/3 animate-pulse rounded bg-slate-200" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
              <div className="mt-4 space-y-2">
                <div className="h-14 w-full animate-pulse rounded bg-slate-100" />
                <div className="h-14 w-full animate-pulse rounded bg-slate-100" />
                <div className="h-14 w-full animate-pulse rounded bg-slate-100" />
              </div>
            </div>
          )}

          {/* AI Audit Results */}
          {!aiLoading && semanticAuditResult && (
            <div className="space-y-5">
              {/* Executive Summary Panel */}
              <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-white p-5 lg:grid-cols-4">
                <div className="lg:col-span-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-emerald-700">Ringkasan Auditor AI</span>
                    <span aria-hidden="true">·</span>
                    <span>Model: {semanticAuditResult.model_used}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Waktu Audit:{' '}
                      {new Date(semanticAuditResult.audited_at).toLocaleString('id-ID')}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-800">
                    {semanticAuditResult.ringkasan_eksekutif}
                  </p>
                </div>
                <div className="flex flex-col justify-center border-t border-slate-200 pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                  <span className="text-xs font-medium text-slate-500">Skor Keselarasan Substansi</span>
                  <span
                    className={`mt-1 font-mono text-3xl font-bold tabular-nums ${
                      semanticAuditResult.skor_keselarasan >= 80
                        ? 'text-emerald-700'
                        : semanticAuditResult.skor_keselarasan >= 60
                          ? 'text-amber-700'
                          : 'text-red-700'
                    }`}
                  >
                    {semanticAuditResult.skor_keselarasan} / 100
                  </span>
                </div>
              </div>

              {/* Findings Table */}
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Hasil Telaah Semantik per Indikator Kinerja Individu (IKI)
                  </h3>
                  <button
                    type="button"
                    onClick={handleRunSemanticAudit}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Audit Ulang
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th className="px-4 py-3">IKI & Pegawai</th>
                        <th className="px-4 py-3">Diagnosis Substansi</th>
                        <th className="px-4 py-3">Analisis Kausalitas & Level Indikator</th>
                        <th className="px-4 py-3">Rekomendasi Perbaikan (PermenPANRB 6/2022)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {semanticAuditResult.temuan.map((f, idx) => {
                        const isIssue = f.kategori_temuan !== 'SELARAS';
                        const currentIki = db.skp_rhk_indikator.find((i) => i.id_iki === f.id_iki);
                        const isApplied =
                          Boolean(appliedIkiIds[f.id_iki]) ||
                          (Boolean(currentIki) &&
                            currentIki?.narasi_iki.trim() === f.rekomendasi_perbaikan_iki.trim());
                        return (
                          <tr key={`${f.id_iki}-${idx}`} className="align-top hover:bg-slate-50/70">
                            <td className="w-44 px-4 py-3.5">
                              <div className="font-mono text-xs font-semibold text-slate-800">
                                {f.id_iki}
                              </div>
                              <div className="mt-0.5 font-medium text-slate-900">
                                {f.pegawai_nama}
                              </div>
                              <div className="text-xs text-slate-500">{f.jabatan}</div>
                            </td>
                            <td className="w-48 px-4 py-3.5">
                              <div
                                className={`text-xs font-semibold ${
                                  f.kategori_temuan === 'PUTUS_KAUSALITAS'
                                    ? 'text-red-700'
                                    : f.kategori_temuan === 'SALAH_JENIS_INDIKATOR'
                                      ? 'text-amber-700'
                                      : 'text-emerald-700'
                                }`}
                              >
                                {f.kategori_temuan === 'PUTUS_KAUSALITAS'
                                  ? 'Putus Kausalitas'
                                  : f.kategori_temuan === 'SALAH_JENIS_INDIKATOR'
                                    ? 'Salah Jenis Indikator'
                                    : 'Selaras'}
                              </div>
                              <div className="mt-1 text-xs leading-snug text-slate-500">
                                {f.tingkat_keparahan} · {f.dasar_regulasi}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-xs leading-relaxed text-slate-700">
                              {f.analisis}
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="text-xs leading-relaxed text-slate-800">
                                {f.rekomendasi_perbaikan_iki}
                              </p>
                              {isIssue &&
                                (isApplied ? (
                                  <span className="mt-2 inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Rekomendasi Diterapkan
                                  </span>
                                ) : currentIki ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleApplyRecommendation(
                                        f.id_iki,
                                        f.rekomendasi_perbaikan_iki,
                                      )
                                    }
                                    className="mt-2 inline-flex items-center gap-1 whitespace-nowrap rounded border border-emerald-700 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-700 hover:text-white"
                                  >
                                    Terapkan Rekomendasi ke IKI
                                  </button>
                                ) : (
                                  <span className="mt-2 inline-block text-xs text-slate-400">
                                    IKI sudah dihapus — jalankan Audit Ulang
                                  </span>
                                ))}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Preview of Chains Queued for Gemini Semantic Audit */}
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-900">
                Daftar Rantai Narasi Kinerja Siap Diaudit ({semanticChains.length} Pasangan)
              </h3>
              <p className="text-xs text-slate-500">
                Menampilkan jejak Sasaran Renstra → Pohon Kinerja → RHK MPH → IKI SKP yang akan
                dievaluasi Gemini
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                    <th className="px-4 py-2.5">IKI / Pegawai</th>
                    <th className="px-4 py-2.5">Sasaran Renstra & Pokin Induk</th>
                    <th className="px-4 py-2.5">RHK (MPH) & Narasi IKI (SKP)</th>
                    <th className="px-4 py-2.5 text-right">Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {semanticChains.map((c) => (
                    <tr key={c.id_iki} className="align-top hover:bg-slate-50/70">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-mono font-semibold text-slate-900">{c.id_iki}</div>
                        <div className="mt-0.5 font-medium text-slate-800">{c.pegawai_nama}</div>
                        <div className="text-slate-500">{c.jabatan}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-700">{c.sasaran_opd}</div>
                        <div className="mt-1 text-slate-500">Pokin: {c.pokin_narasi}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-slate-600">
                          <span className="font-semibold text-slate-800">RHK:</span> {c.rhk_narasi}
                        </div>
                        <div className="mt-1 text-slate-800">
                          <span className="font-semibold text-emerald-800">IKI ({c.aspek}):</span>{' '}
                          {c.narasi_iki}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                        {c.target_individu} {c.satuan}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
