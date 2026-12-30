import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUpRight,
  CheckCircle2,
  FileSpreadsheet,
  GitBranch,
  Scale,
  Users,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { traceAllValueForMoney } from '../domain/analytics';
import { formatRupiah } from '../domain/formatters';

export const ValueForMoneyView: React.FC = () => {
  const { setActiveRoute, db } = useStore();
  const chains = useMemo(() => traceAllValueForMoney(db), [db]);
  const [selectedDpaId, setSelectedDpaId] = useState<string>(chains[0]?.dpa.id_dpa ?? '');

  const activeChain = useMemo(
    () => chains.find((c) => c.dpa.id_dpa === selectedDpaId) ?? chains[0] ?? null,
    [chains, selectedDpaId],
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200 pb-5">
        <p className="text-xs font-medium text-emerald-700">
          Kunci 2 Benang Merah Anggaran · Money Follows Program
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Peta Penelusuran Value for Money
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Pilih satu DPA / Sub-Kegiatan untuk menelusuri alur rantai anggaran dari Kode Rekening
          Kepmendagri, Sub-Kegiatan Renstra, Pohon Kinerja, Perjanjian Kinerja, hingga daftar
          pegawai dan RHK yang dibiayai.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left List: DPA / Sub-Kegiatan Selector */}
        <div className="space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Daftar DPA / Sub-Kegiatan TA 2026 ({chains.length})
            </h2>
            <span className="text-xs text-slate-500">Klik untuk telusuri</span>
          </div>

          <div className="space-y-2.5">
            {chains.map((item) => {
              const isSelected = activeChain?.dpa.id_dpa === item.dpa.id_dpa;
              return (
                <button
                  key={item.dpa.id_dpa}
                  type="button"
                  onClick={() => setSelectedDpaId(item.dpa.id_dpa)}
                  className={`w-full rounded-lg border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-emerald-700 bg-emerald-50/50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-slate-800">
                      {item.dpa.id_dpa} · {item.kode_rekening?.kode_rekening ?? '-'}
                    </span>
                    <span
                      className={`font-semibold ${
                        item.is_anggaran_tanpa_tuan
                          ? 'text-red-700'
                          : item.has_target_drift
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      {item.is_anggaran_tanpa_tuan
                        ? 'Anggaran Tanpa Tuan'
                        : item.has_target_drift
                          ? 'Target Drift'
                          : 'Tersambung Utuh'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold leading-snug text-slate-900">
                    {item.kode_rekening?.nomenklatur_kepmendagri ?? item.dpa.id_subkeg_renstra}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {formatRupiah(item.dpa.pagu_definitif_rp)}
                    </span>
                    <span className="tabular-nums">
                      Target: {item.dpa.target_tahunan} {item.dpa.satuan} · {item.mph_items.length}{' '}
                      RHK Pegawai
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Panel: Interactive Trace Chain */}
        <div className="lg:col-span-7">
          {!activeChain ? (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Belum ada data DPA untuk ditelusuri.
            </div>
          ) : (
            <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
              {/* Top Diagnostic Banner */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-800">
                      {activeChain.dpa.id_dpa}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Lokasi: {activeChain.dpa.lokasi}</span>
                  </div>
                  <h2 className="mt-1 text-lg font-bold text-slate-900">
                    {activeChain.kode_rekening?.nomenklatur_kepmendagri}
                  </h2>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Pagu Definitif TA {activeChain.dpa.tahun_anggaran}</div>
                  <div className="font-mono text-lg font-bold tabular-nums text-emerald-700">
                    {formatRupiah(activeChain.dpa.pagu_definitif_rp)}
                  </div>
                </div>
              </div>

              {/* Warning Callout if Anggaran Tanpa Tuan or Target Drift */}
              {activeChain.is_anggaran_tanpa_tuan && (
                <div
                  role="alert"
                  className="flex items-start justify-between gap-4 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-900"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                    <div>
                      <p className="font-semibold">
                        Terdeteksi Anomali: Anggaran Tanpa Tuan (Putus Benang Merah)
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-red-800">
                        DPA ini memiliki pagu aktif sebesar{' '}
                        {formatRupiah(activeChain.dpa.pagu_definitif_rp)}, tetapi belum terhubung ke
                        Pohon Kinerja (tagging) dan/atau belum diikat dalam Perjanjian Kinerja (PK).
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveRoute(
                        activeChain.pokin_nodes.length === 0 ? 'modul3_pokin' : 'modul5_pk',
                      )
                    }
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100"
                  >
                    {activeChain.pokin_nodes.length === 0 ? 'Tagging di Pokin' : 'Buat PK di Modul 5'}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {activeChain.has_target_drift && (
                <div
                  role="alert"
                  className="flex items-start justify-between gap-4 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                    <div>
                      <p className="font-semibold">Terdeteksi Target Drift (DPA vs PK)</p>
                      <p className="mt-1 text-xs leading-relaxed text-amber-800">
                        Target DPA tercatat {activeChain.dpa.target_tahunan} {activeChain.dpa.satuan},
                        namun Perjanjian Kinerja menetapkan{' '}
                        {activeChain.pks.map((p) => p.target_pk_tahunan).join(', ')}{' '}
                        {activeChain.dpa.satuan}.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveRoute('modul5_pk')}
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    Sinkronkan PK
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Step-by-Step Vertical Chain */}
              <div className="space-y-3 pt-1">
                {/* Node 1: Rekening & Renstra */}
                <div className="rounded-md border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
                    <span>1. Kode Rekening & Sub-Kegiatan Renstra</span>
                  </div>
                  <div className="mt-2 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                    <div>
                      <span className="text-slate-500">Kode Rekening:</span>{' '}
                      <span className="font-mono font-semibold text-slate-900">
                        {activeChain.kode_rekening?.kode_rekening ?? '-'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">ID Subkeg Renstra:</span>{' '}
                      <span className="font-mono font-semibold text-slate-900">
                        {activeChain.subkeg_renstra?.id_subkeg_renstra ?? '-'}
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-slate-500">Sasaran BPSDM (Renstra):</span>{' '}
                      <span className="font-medium text-slate-800">
                        {activeChain.sasaran_opd?.uraian_sasaran_bpsdm ?? '-'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex justify-center">
                  <ArrowDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </div>

                {/* Node 2: Pohon Kinerja */}
                <div className="rounded-md border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span className="flex items-center gap-2">
                      <GitBranch className="h-4 w-4 text-emerald-700" />
                      <span>2. Dukungan Pohon Kinerja ({activeChain.pokin_nodes.length} Node)</span>
                    </span>
                    {activeChain.pokin_nodes.length === 0 && (
                      <span className="text-red-700">Belum Di-Tagging</span>
                    )}
                  </div>
                  {activeChain.pokin_nodes.length === 0 ? (
                    <p className="mt-2 text-xs text-red-700">
                      Tidak ada node Pohon Kinerja yang menautkan sub-kegiatan ini pada tabel{' '}
                      <code>pokin_tagging_subkeg</code>.
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2 text-xs">
                      {activeChain.pokin_nodes.map((node) => (
                        <li
                          key={node.id_pokin}
                          className="rounded border border-slate-200 bg-white p-2.5"
                        >
                          <div className="font-mono font-semibold text-slate-800">
                            {node.id_pokin} · Level {node.level} · {node.jenis_cascading}
                          </div>
                          <div className="mt-0.5 text-slate-700">{node.narasi_kondisi_csf}</div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex justify-center">
                  <ArrowDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </div>

                {/* Node 3: Perjanjian Kinerja & Renaksi */}
                <div className="rounded-md border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span className="flex items-center gap-2">
                      <Scale className="h-4 w-4 text-emerald-700" />
                      <span>3. Perjanjian Kinerja & Rencana Aksi ({activeChain.pks.length} PK)</span>
                    </span>
                    {activeChain.pks.length === 0 && (
                      <span className="text-red-700">Belum Masuk PK</span>
                    )}
                  </div>
                  {activeChain.pks.length === 0 ? (
                    <p className="mt-2 text-xs text-red-700">
                      DPA ini belum terikat dalam dokumen Perjanjian Kinerja (pk_perjanjian_kinerja).
                    </p>
                  ) : (
                    <div className="mt-2 space-y-2 text-xs">
                      {activeChain.pks.map((pk) => {
                        const p1 = db.ref_pegawai.find((p) => p.nip === pk.nip_pihak_1);
                        const pkRenaksis = activeChain.renaksis.filter((ra) => ra.id_pk === pk.id_pk);
                        return (
                          <div
                            key={pk.id_pk}
                            className="rounded border border-slate-200 bg-white p-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono font-semibold text-slate-900">
                                {pk.id_pk} · {pk.status_dokumen}
                              </span>
                              <span className="font-mono font-semibold tabular-nums text-emerald-700">
                                Target PK: {pk.target_pk_tahunan} {activeChain.dpa.satuan} ·{' '}
                                {formatRupiah(pk.pagu_anggaran_pk)}
                              </span>
                            </div>
                            <div className="mt-1 text-slate-600">
                              Pengampu Pihak I: {p1?.nama ?? pk.nip_pihak_1} ({p1?.nama_jabatan})
                            </div>
                            {pkRenaksis.length > 0 && (
                              <div className="mt-2 space-y-1 border-t border-slate-100 pt-2">
                                {pkRenaksis.map((ra) => (
                                  <div key={ra.id_renaksi} className="text-slate-600">
                                    <span className="font-mono font-semibold text-slate-800">
                                      {ra.id_renaksi}
                                    </span>
                                    : {ra.uraian_renaksi}{' '}
                                    <span className="font-mono text-emerald-700">
                                      (TW I–IV: {ra.target_tw1}/{ra.target_tw2}/{ra.target_tw3}/
                                      {ra.target_tw4})
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex justify-center">
                  <ArrowDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </div>

                {/* Node 4: Pegawai & RHK MPH yang dibiayai */}
                <div className="rounded-md border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-emerald-700" />
                      <span>
                        4. Pegawai, RHK (MPH) & IKI yang Dibiayai ({activeChain.mph_items.length}{' '}
                        Pengampu)
                      </span>
                    </span>
                    {activeChain.mph_items.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Terpetakan
                      </span>
                    )}
                  </div>

                  {activeChain.mph_items.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">
                      Belum ada pegawai dan RHK di Matriks Peran Hasil (MPH) yang terhubung ke pagu
                      DPA ini.
                    </p>
                  ) : (
                    <div className="mt-2 space-y-2.5">
                      {activeChain.mph_items.map(({ mph, pegawai, ikis }) => (
                        <div
                          key={mph.id_rhk_mph}
                          className="rounded border border-slate-200 bg-white p-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900">
                              {pegawai?.nama ?? mph.nip} — {pegawai?.nama_jabatan ?? ''}
                            </span>
                            <span className="font-mono text-slate-500">{mph.id_rhk_mph}</span>
                          </div>
                          <p className="mt-1 text-slate-700">
                            <span className="font-medium text-slate-800">RHK:</span>{' '}
                            {mph.narasi_rhk_intermediasi}
                          </p>
                          {ikis.length > 0 && (
                            <div className="mt-2 border-t border-slate-100 pt-2">
                              {ikis.map((iki) => (
                                <div key={iki.id_iki} className="text-slate-600">
                                  <span className="font-mono font-semibold text-emerald-800">
                                    {iki.id_iki}
                                  </span>{' '}
                                  ({iki.aspek}): {iki.narasi_iki} —{' '}
                                  <strong className="font-mono text-slate-900">
                                    Target {iki.target_individu} {iki.satuan}
                                  </strong>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
