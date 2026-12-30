import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, ShieldAlert, Wallet } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { computeDashboardMetrics } from '../domain/analytics';
import { formatRupiah } from '../domain/formatters';

export const DashboardView: React.FC = () => {
  const { db, setActiveRoute } = useStore();
  const metrics = useMemo(() => computeDashboardMetrics(db), [db]);

  const auditRows = [
    {
      label: 'Sasaran / Pokin Tanpa Pengawal',
      desc: 'Node Pohon Kinerja belum memiliki pegawai pengampu di MPH',
      count: metrics.audit.pokin_tanpa_pengawal.length,
    },
    {
      label: 'Anggaran Tanpa Tuan',
      desc: 'DPA berpagu aktif tanpa tagging Pohon Kinerja atau Perjanjian Kinerja',
      count: metrics.audit.anggaran_tanpa_tuan.length,
    },
    {
      label: 'Target Drift (DPA vs PK)',
      desc: 'Perbedaan angka target tahunan antara DPA dan Perjanjian Kinerja',
      count: metrics.audit.target_drift.length,
    },
    {
      label: 'Paradoks Capaian (SKP vs LKjIP)',
      desc: 'Rata-rata capaian SKP >= 95% sementara capaian IKU OPD < 80%',
      count: metrics.audit.paradoks_capaian.length,
    },
    {
      label: 'Realisasi Tanpa Bukti / Dialog',
      desc: 'Klaim realisasi triwulanan tanpa tautan bukti dukung atau umpan balik atasan',
      count: metrics.audit.realisasi_tanpa_bukti.length,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            PermenPANRB No. 6 Tahun 2022 · Tahun Anggaran 2026
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Eksekutif SI-BENANG MERAH
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pemantauan keselarasan perencanaan, penganggaran, Pohon Kinerja, SKP, dan akuntabilitas
            LKjIP BPSDM Provinsi Nusa Tenggara Timur.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveRoute('vfm')}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Wallet className="h-4 w-4" />
            Peta Value for Money
          </button>
          <button
            type="button"
            onClick={() => setActiveRoute('audit')}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-700 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-800"
          >
            <ShieldAlert className="h-4 w-4" />
            Buka Audit Benang Merah
          </button>
        </div>
      </div>

      {/* 4 Primary KPI Metrics */}
      <section aria-label="Ringkasan indikator utama" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Pagu Definitif DPA 2026</p>
          <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-slate-900">
            {formatRupiah(metrics.totalPaguDpa)}
          </p>
          <p className="mt-2 text-xs text-slate-600 tabular-nums">
            Terkait PK: <strong className="font-semibold text-emerald-700">{metrics.persenPaguTerkaitPk}%</strong> ({db.renja_dpa_tahunan.length} DPA aktif)
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Rata-Rata Capaian SKP ASN</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {metrics.avgSkpCapaian}%
          </p>
          <p className="mt-2 text-xs text-slate-600 tabular-nums">
            {db.skp_tahunan.length} Dokumen SKP · {db.ref_pegawai.length} Pegawai Terdaftar
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Rata-Rata Capaian IKU (LKjIP)</p>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              metrics.avgIkuLkjip < 80 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {metrics.avgIkuLkjip}%
          </p>
          <p className="mt-2 text-xs text-slate-600 tabular-nums">
            {db.lkjip_capaian_opd.length} IKU Utama Kepala BPSDM NTT
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Temuan Audit Struktural</p>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              metrics.audit.total_anomali > 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {metrics.audit.total_anomali} Anomali
          </p>
          <p className="mt-2 text-xs text-slate-600">
            {metrics.audit.total_anomali > 0
              ? 'Perlu tindak lanjut keselarasan SAKIP'
              : 'Seluruh benang merah struktural selaras'}
          </p>
        </div>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Chart 1: Pagu DPA vs Pagu PK */}
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Pagu DPA vs Perjanjian Kinerja (Juta Rp)
              </h2>
              <p className="text-xs text-slate-500">
                Deteksi visual anggaran tanpa kontrak kinerja (Value for Money)
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.budgetChart}
                margin={{ top: 8, right: 16, left: 0, bottom: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="id_dpa" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(val) => [`Rp ${Number(val ?? 0).toLocaleString('id-ID')} Juta`, '']}
                  contentStyle={{
                    borderRadius: '6px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="pagu_dpa_juta" name="Pagu DPA (Juta)" fill="#0f172a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pagu_pk_juta" name="Pagu PK (Juta)" fill="#047857" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Perbandingan SKP Pegawai vs IKU LKjIP */}
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Perbandingan Capaian IKU LKjIP vs Rata-Rata SKP (%)
            </h2>
            <p className="text-xs text-slate-500">
              Pemantauan potensi Paradoks Capaian antara kinerja individu dan organisasi
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.skpVsIkuChart}
                margin={{ top: 8, right: 16, left: 0, bottom: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="kode" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis domain={[0, 110]} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(val) => [`${Number(val ?? 0)}%`, '']}
                  contentStyle={{
                    borderRadius: '6px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="capaian_iku" name="Capaian IKU LKjIP (%)" fill="#d97706" radius={[4, 4, 0, 0]} />
                <Bar dataKey="rata_skp" name="Rata-Rata SKP Pegawai (%)" fill="#047857" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Bottom Row: Ringkasan Audit Benang Merah & Status Relasional 19 Entitas */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Ringkasan Audit Integritas Benang Merah (Real-Time)
              </h2>
              <p className="text-xs text-slate-500">
                5 indikator kontrol struktural dari RPJMD hingga LKjIP
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveRoute('audit')}
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Lihat Detail Audit
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {auditRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-4 px-5 py-3.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">{row.label}</p>
                  <p className="text-xs text-slate-500">{row.desc}</p>
                </div>
                <div className="shrink-0 text-right">
                  <span
                    className={`font-mono text-sm font-semibold tabular-nums ${
                      row.count > 0 ? 'text-red-700' : 'text-emerald-700'
                    }`}
                  >
                    {row.count > 0 ? `${row.count} Temuan` : 'Sesuai'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cakupan 19 Entitas ERD */}
        <div className="rounded-lg border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Cakupan Data Relasional (19 ERD)
            </h2>
            <p className="text-xs text-slate-500">
              Rekap jumlah baris tersimpan di client-side store
            </p>
          </div>
          <div className="divide-y divide-slate-100 px-5 py-2 text-xs">
            {[
              ['Master Pegawai & Kode Rekening', db.ref_pegawai.length + db.ref_kode_rekening.length],
              ['RPJMD (Sasaran & IKU Daerah)', db.rpjmd_sasaran_daerah.length + db.rpjmd_iku_daerah.length],
              ['Renstra (Sasaran, IKU, Subkeg)', db.renstra_sasaran_opd.length + db.renstra_iku_opd.length + db.renstra_program_subkeg.length],
              ['Pohon Kinerja & Tagging', db.pokin_node.length + db.pokin_tagging_subkeg.length],
              ['Renja DPA, PK & Renaksi', db.renja_dpa_tahunan.length + db.pk_perjanjian_kinerja.length + db.pk_rencana_aksi.length],
              ['Matriks Peran Hasil (MPH)', db.mph_matriks_peran.length],
              ['SKP, IKI & Perilaku BerAKHLAK', db.skp_tahunan.length + db.skp_rhk_indikator.length + db.skp_perilaku_kerja.length],
              ['Dialog TW, Evaluasi & LKjIP', db.realisasi_dialog_tw.length + db.evaluasi_pegawai.length + db.lkjip_capaian_opd.length],
            ].map(([name, count]) => (
              <div key={String(name)} className="flex items-center justify-between py-2.5">
                <span className="text-slate-600">{name}</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {count} baris
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
