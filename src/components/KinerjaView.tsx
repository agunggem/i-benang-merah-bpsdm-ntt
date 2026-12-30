import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  calculateIkiRealization,
  computeRollupEvaluasiPegawai,
  determinePredikatKinerja,
  determineRatingFromCapaian,
} from '../domain/analytics';
import { formatPredikatLabel, formatRatingLabel } from '../domain/formatters';
import { generateNextId } from '../domain/validators';
import type {
  EntityKey,
  EvaluasiPegawai,
  LkjipCapaianOpd,
  MphMatriksPeran,
  RealisasiDialogTw,
  SkpPerilakuKerja,
  SkpRhkIndikator,
  SkpTahunan,
} from '../domain/types';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { EntityModal, type ModalField } from './EntityModal';

interface KinerjaViewProps {
  section: 'modul6_mph' | 'modul7_skp' | 'modul8_dialog' | 'modul9_evaluasi';
}

export const KinerjaView: React.FC<KinerjaViewProps> = ({ section }) => {
  const { db, audit, addRecord, updateRecord, deleteRecord, syncRollupEvaluasiAndLkjip } = useStore();
  const [subTab, setSubTab] = useState<string>('tab1');
  const [modalEntity, setModalEntity] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingRow, setEditingRow] = useState<Record<string, string | number | null>>({});
  const [pendingDelete, setPendingDelete] = useState<{
    entity: EntityKey;
    pkValue: string;
    label: string;
  } | null>(null);

  useEffect(() => {
    setSubTab('tab1');
  }, [section]);

  const requestDelete = (entity: EntityKey, pkValue: string, label: string) => {
    setPendingDelete({ entity, pkValue, label });
  };

  const liveRollupPreview = useMemo(() => computeRollupEvaluasiPegawai(db), [db]);

  const activeTab =
    section === 'modul7_skp'
      ? ['skp', 'iki', 'perilaku'].includes(subTab)
        ? subTab
        : 'iki'
      : section === 'modul9_evaluasi'
        ? subTab === 'lkjip'
          ? 'lkjip'
          : 'evaluasi'
        : section;

  const openCreate = (entity: string, defaults: Record<string, string | number | null>) => {
    setModalEntity(entity);
    setModalMode('create');
    setEditingRow(defaults);
  };

  const openEdit = (entity: string, row: Record<string, unknown>) => {
    setModalEntity(entity);
    setModalMode('edit');
    setEditingRow(row as Record<string, string | number | null>);
  };

  const getModalConfig = (): { title: string; subtitle?: string; fields: ModalField[] } => {
    switch (modalEntity) {
      case 'mph_matriks_peran':
        return {
          title: modalMode === 'edit' ? 'Edit Matriks Peran Hasil (MPH)' : 'Tambah Matriks Peran Hasil (MPH)',
          subtitle:
            'Kunci 1 Benang Merah: Wajib memilih Node Pohon Kinerja (id_pokin) dan Perjanjian Kinerja (id_pk).',
          fields: [
            { name: 'id_rhk_mph', label: 'ID RHK MPH (PK)', type: 'text', required: true, readOnlyOnEdit: true },
            {
              name: 'id_pokin',
              label: 'Node Pohon Kinerja Induk (FK Wajib — Kunci 1)',
              type: 'select',
              required: true,
              emptyOptionLabel: '-- Wajib pilih Node Pohon Kinerja --',
              options: db.pokin_node.map((p) => ({
                value: p.id_pokin,
                label: `${p.id_pokin} (Lv.${p.level}) — ${p.narasi_kondisi_csf.slice(0, 75)}`,
              })),
            },
            {
              name: 'id_pk',
              label: 'Perjanjian Kinerja Induk (FK Wajib — Kunci 1)',
              type: 'select',
              required: true,
              emptyOptionLabel: '-- Wajib pilih Perjanjian Kinerja (PK) --',
              options: db.pk_perjanjian_kinerja.map((pk) => ({
                value: pk.id_pk,
                label: `${pk.id_pk} (DPA ${pk.id_dpa} · Target ${pk.target_pk_tahunan})`,
              })),
            },
            {
              name: 'nip',
              label: 'Pegawai Pengampu (FK)',
              type: 'select',
              required: true,
              options: db.ref_pegawai.map((p) => ({
                value: p.nip,
                label: `${p.nama} — ${p.nama_jabatan}`,
              })),
            },
            {
              name: 'parent_rhk_id',
              label: 'RHK Induk Atasan (Opsional)',
              type: 'select',
              allowEmptyOption: true,
              emptyOptionLabel: '-- Tanpa RHK Induk (Pimpinan OPD) --',
              options: db.mph_matriks_peran.map((m) => ({
                value: m.id_rhk_mph,
                label: `${m.id_rhk_mph} — ${m.narasi_rhk_intermediasi.slice(0, 70)}`,
              })),
            },
            { name: 'peran_tim', label: 'Peran dalam Tim Kerja', type: 'text', required: true },
            {
              name: 'narasi_rhk_intermediasi',
              label: 'Narasi Rencana Hasil Kerja (RHK) Intermediasi',
              type: 'textarea',
              required: true,
            },
          ],
        };
      case 'skp_tahunan':
        return {
          title: modalMode === 'edit' ? 'Edit SKP Tahunan' : 'Tambah SKP Tahunan',
          fields: [
            { name: 'id_skp', label: 'ID SKP (PK)', type: 'text', required: true, readOnlyOnEdit: true },
            { name: 'tahun', label: 'Tahun', type: 'number', required: true },
            {
              name: 'nip',
              label: 'Pegawai Yang Dinilai (FK)',
              type: 'select',
              required: true,
              options: db.ref_pegawai.map((p) => ({
                value: p.nip,
                label: `${p.nama} — ${p.nama_jabatan}`,
              })),
            },
            {
              name: 'nip_penilai',
              label: 'Pejabat Penilai Kinerja (FK)',
              type: 'select',
              required: true,
              options: db.ref_pegawai.map((p) => ({
                value: p.nip,
                label: `${p.nama} — ${p.nama_jabatan}`,
              })),
            },
            { name: 'periode_awal', label: 'Periode Awal', type: 'date', required: true },
            { name: 'periode_akhir', label: 'Periode Akhir', type: 'date', required: true },
            {
              name: 'status_persetujuan',
              label: 'Status Persetujuan',
              type: 'select',
              required: true,
              options: [
                { value: 'DRAFT', label: 'DRAFT' },
                { value: 'DIAJUKAN', label: 'DIAJUKAN' },
                { value: 'DISETUJUI', label: 'DISETUJUI' },
              ],
            },
          ],
        };
      case 'skp_rhk_indikator':
        return {
          title: modalMode === 'edit' ? 'Edit Indikator Kinerja Individu (IKI)' : 'Tambah Indikator Kinerja Individu (IKI)',
          subtitle:
            'Kunci 1 Benang Merah: Indikator SKP wajib memilih RHK Induk dari Matriks Peran Hasil (id_rhk_mph).',
          fields: [
            { name: 'id_iki', label: 'ID IKI (PK)', type: 'text', required: true, readOnlyOnEdit: true },
            {
              name: 'id_skp',
              label: 'Dokumen SKP Tahunan (FK)',
              type: 'select',
              required: true,
              options: db.skp_tahunan.map((s) => {
                const peg = db.ref_pegawai.find((p) => p.nip === s.nip);
                return { value: s.id_skp, label: `${s.id_skp} — ${peg?.nama ?? s.nip}` };
              }),
            },
            {
              name: 'id_rhk_mph',
              label: 'RHK Matriks Peran Hasil (FK Wajib — Kunci 1)',
              type: 'select',
              required: true,
              emptyOptionLabel: '-- Wajib pilih RHK dari MPH --',
              options: db.mph_matriks_peran.map((m) => ({
                value: m.id_rhk_mph,
                label: `${m.id_rhk_mph} (${m.id_pokin}) — ${m.narasi_rhk_intermediasi.slice(0, 70)}`,
              })),
            },
            {
              name: 'jenis_rhk',
              label: 'Jenis RHK',
              type: 'select',
              required: true,
              options: [
                { value: 'UTAMA', label: 'UTAMA' },
                { value: 'TAMBAHAN', label: 'TAMBAHAN' },
              ],
            },
            {
              name: 'aspek',
              label: 'Aspek Indikator',
              type: 'select',
              required: true,
              options: [
                { value: 'KUANTITAS', label: 'KUANTITAS' },
                { value: 'KUALITAS', label: 'KUALITAS' },
                { value: 'WAKTU', label: 'WAKTU' },
              ],
            },
            { name: 'narasi_iki', label: 'Narasi Indikator Kinerja Individu (IKI)', type: 'textarea', required: true },
            { name: 'target_individu', label: 'Target Individu', type: 'number', required: true },
            { name: 'satuan', label: 'Satuan', type: 'text', required: true },
            { name: 'ekspektasi_perilaku', label: 'Ekspektasi Perilaku Pimpinan', type: 'textarea', required: true },
          ],
        };
      case 'skp_perilaku_kerja':
        return {
          title: modalMode === 'edit' ? 'Edit Perilaku Kerja BerAKHLAK' : 'Tambah Perilaku Kerja BerAKHLAK',
          fields: [
            { name: 'id_perilaku', label: 'ID Perilaku (PK)', type: 'text', required: true, readOnlyOnEdit: true },
            {
              name: 'id_skp',
              label: 'Dokumen SKP Tahunan (FK)',
              type: 'select',
              required: true,
              options: db.skp_tahunan.map((s) => {
                const peg = db.ref_pegawai.find((p) => p.nip === s.nip);
                return { value: s.id_skp, label: `${s.id_skp} — ${peg?.nama ?? s.nip}` };
              }),
            },
            {
              name: 'nilai_berakhlak',
              label: 'Core Value ASN BerAKHLAK',
              type: 'select',
              required: true,
              options: [
                'Berorientasi Pelayanan',
                'Akuntabel',
                'Kompeten',
                'Harmonis',
                'Loyal',
                'Adaptif',
                'Kolaboratif',
              ].map((v) => ({ value: v, label: v })),
            },
            { name: 'ekspektasi_khusus', label: 'Ekspektasi Khusus Pimpinan', type: 'textarea', required: true },
          ],
        };
      case 'realisasi_dialog_tw':
        return {
          title: modalMode === 'edit' ? 'Edit Realisasi & Dialog Triwulan' : 'Catat Realisasi & Dialog Triwulan',
          subtitle:
            'Sertakan tautan bukti dukung dan umpan balik dialog atasan agar lolos Audit Benang Merah.',
          fields: [
            { name: 'id_realisasi', label: 'ID Realisasi (PK)', type: 'text', required: true, readOnlyOnEdit: true },
            {
              name: 'id_iki',
              label: 'Indikator Kinerja Individu — IKI (FK)',
              type: 'select',
              required: true,
              options: db.skp_rhk_indikator.map((i) => ({
                value: i.id_iki,
                label: `${i.id_iki} (Target ${i.target_individu} ${i.satuan}) — ${i.narasi_iki.slice(0, 65)}`,
              })),
            },
            {
              name: 'id_renaksi',
              label: 'Rencana Aksi PK (FK)',
              type: 'select',
              required: true,
              options: db.pk_rencana_aksi.map((ra) => ({
                value: ra.id_renaksi,
                label: `${ra.id_renaksi} (${ra.id_pk}) — ${ra.uraian_renaksi.slice(0, 65)}`,
              })),
            },
            {
              name: 'nip',
              label: 'Pegawai Pelapor (FK)',
              type: 'select',
              required: true,
              options: db.ref_pegawai.map((p) => ({
                value: p.nip,
                label: `${p.nama} — ${p.nama_jabatan}`,
              })),
            },
            {
              name: 'triwulan',
              label: 'Triwulan',
              type: 'select',
              required: true,
              options: [
                { value: '1', label: 'Triwulan I' },
                { value: '2', label: 'Triwulan II' },
                { value: '3', label: 'Triwulan III' },
                { value: '4', label: 'Triwulan IV' },
              ],
            },
            { name: 'angka_realisasi', label: 'Angka Realisasi', type: 'number', required: true },
            { name: 'tanggal_dialog', label: 'Tanggal Dialog Kinerja', type: 'date', required: true },
            {
              name: 'url_bukti_dukung',
              label: 'URL Tautan Bukti Dukung',
              type: 'text',
              placeholder: 'https://e-kinerja.bpsdm.nttprov.go.id/bukti/...',
            },
            {
              name: 'umpan_balik_atasan',
              label: 'Umpan Balik Berkelanjutan dari Atasan',
              type: 'textarea',
              placeholder: 'Catatan pembinaan, apresiasi, atau perbaikan dari pejabat penilai...',
            },
          ],
        };
      case 'evaluasi_pegawai':
        return {
          title: 'Edit Rating Perilaku & Evaluasi Pegawai',
          subtitle:
            'Predikat Kinerja dihitung otomatis mengikuti Kuadran PermenPANRB No. 6 Tahun 2022 dari Rating Hasil Kerja dan Rating Perilaku.',
          fields: [
            { name: 'id_evaluasi', label: 'ID Evaluasi (PK)', type: 'text', required: true, readOnlyOnEdit: true },
            {
              name: 'id_skp',
              label: 'Dokumen SKP Tahunan (FK)',
              type: 'select',
              required: true,
              readOnlyOnEdit: true,
              options: db.skp_tahunan.map((s) => {
                const peg = db.ref_pegawai.find((p) => p.nip === s.nip);
                return { value: s.id_skp, label: `${s.id_skp} — ${peg?.nama ?? s.nip}` };
              }),
            },
            { name: 'persen_capaian', label: 'Persen Capaian SKP (%)', type: 'number', required: true },
            {
              name: 'rating_perilaku',
              label: 'Rating Perilaku Kerja BerAKHLAK (Penilaian Pejabat Penilai)',
              type: 'select',
              required: true,
              options: [
                { value: 'DI_ATAS_EKSPEKTASI', label: 'Di Atas Ekspektasi' },
                { value: 'SESUAI_EKSPEKTASI', label: 'Sesuai Ekspektasi' },
                { value: 'DI_BAWAH_EKSPEKTASI', label: 'Di Bawah Ekspektasi' },
              ],
            },
          ],
        };
      case 'lkjip_capaian_opd':
        return {
          title: 'Edit Draf Capaian LKjIP OPD',
          fields: [
            { name: 'id_lkjip', label: 'ID LKjIP (PK)', type: 'text', required: true, readOnlyOnEdit: true },
            {
              name: 'id_iku_opd',
              label: 'IKU Kepala BPSDM (FK)',
              type: 'select',
              required: true,
              options: db.renstra_iku_opd.map((i) => ({
                value: i.id_iku_opd,
                label: `${i.id_iku_opd} — ${i.nama_iku_kaban}`,
              })),
            },
            {
              name: 'id_pk',
              label: 'Perjanjian Kinerja (FK)',
              type: 'select',
              required: true,
              options: db.pk_perjanjian_kinerja.map((pk) => ({
                value: pk.id_pk,
                label: `${pk.id_pk} (DPA ${pk.id_dpa})`,
              })),
            },
            { name: 'tahun', label: 'Tahun', type: 'number', required: true },
            { name: 'realisasi_iku_opd', label: 'Angka Realisasi IKU', type: 'number', required: true },
            { name: 'persen_capaian_iku', label: 'Persen Capaian IKU (%)', type: 'number', required: true },
            { name: 'analisis_faktor', label: 'Analisis Faktor Pendorong & Penghambat (Narasi LKjIP)', type: 'textarea', required: true },
          ],
        };
      default:
        return { title: '', fields: [] };
    }
  };

  const handleModalSubmit = (values: Record<string, string | number | null>) => {
    if (modalEntity === 'mph_matriks_peran') {
      const payload: MphMatriksPeran = {
        id_rhk_mph: String(values.id_rhk_mph ?? ''),
        id_pokin: String(values.id_pokin ?? ''),
        id_pk: String(values.id_pk ?? ''),
        nip: String(values.nip ?? ''),
        parent_rhk_id: values.parent_rhk_id ? String(values.parent_rhk_id) : null,
        peran_tim: String(values.peran_tim ?? ''),
        narasi_rhk_intermediasi: String(values.narasi_rhk_intermediasi ?? ''),
      };
      return modalMode === 'edit'
        ? updateRecord('mph_matriks_peran', String(editingRow.id_rhk_mph), payload)
        : addRecord('mph_matriks_peran', payload);
    }
    if (modalEntity === 'skp_tahunan') {
      const payload: SkpTahunan = {
        id_skp: String(values.id_skp ?? ''),
        nip: String(values.nip ?? ''),
        nip_penilai: String(values.nip_penilai ?? ''),
        tahun: Number(values.tahun ?? 2026),
        periode_awal: String(values.periode_awal ?? '2026-01-01'),
        periode_akhir: String(values.periode_akhir ?? '2026-12-31'),
        status_persetujuan: (values.status_persetujuan as SkpTahunan['status_persetujuan']) || 'DRAFT',
      };
      return modalMode === 'edit'
        ? updateRecord('skp_tahunan', String(editingRow.id_skp), payload)
        : addRecord('skp_tahunan', payload);
    }
    if (modalEntity === 'skp_rhk_indikator') {
      const payload: SkpRhkIndikator = {
        id_iki: String(values.id_iki ?? ''),
        id_skp: String(values.id_skp ?? ''),
        id_rhk_mph: String(values.id_rhk_mph ?? ''),
        jenis_rhk: (values.jenis_rhk as SkpRhkIndikator['jenis_rhk']) || 'UTAMA',
        aspek: (values.aspek as SkpRhkIndikator['aspek']) || 'KUANTITAS',
        narasi_iki: String(values.narasi_iki ?? ''),
        target_individu: Number(values.target_individu ?? 0),
        satuan: String(values.satuan ?? ''),
        ekspektasi_perilaku: String(values.ekspektasi_perilaku ?? ''),
      };
      return modalMode === 'edit'
        ? updateRecord('skp_rhk_indikator', String(editingRow.id_iki), payload)
        : addRecord('skp_rhk_indikator', payload);
    }
    if (modalEntity === 'skp_perilaku_kerja') {
      const payload: SkpPerilakuKerja = {
        id_perilaku: String(values.id_perilaku ?? ''),
        id_skp: String(values.id_skp ?? ''),
        nilai_berakhlak: String(values.nilai_berakhlak ?? ''),
        ekspektasi_khusus: String(values.ekspektasi_khusus ?? ''),
      };
      return modalMode === 'edit'
        ? updateRecord('skp_perilaku_kerja', String(editingRow.id_perilaku), payload)
        : addRecord('skp_perilaku_kerja', payload);
    }
    if (modalEntity === 'realisasi_dialog_tw') {
      const tw = Number(values.triwulan ?? 1);
      const payload: RealisasiDialogTw = {
        id_realisasi: String(values.id_realisasi ?? ''),
        id_iki: String(values.id_iki ?? ''),
        id_renaksi: String(values.id_renaksi ?? ''),
        nip: String(values.nip ?? ''),
        triwulan: (tw >= 1 && tw <= 4 ? tw : 1) as 1 | 2 | 3 | 4,
        angka_realisasi: Number(values.angka_realisasi ?? 0),
        url_bukti_dukung: String(values.url_bukti_dukung ?? ''),
        tanggal_dialog: String(values.tanggal_dialog ?? '2026-07-15'),
        umpan_balik_atasan: String(values.umpan_balik_atasan ?? ''),
      };
      return modalMode === 'edit'
        ? updateRecord('realisasi_dialog_tw', String(editingRow.id_realisasi), payload)
        : addRecord('realisasi_dialog_tw', payload);
    }
    if (modalEntity === 'evaluasi_pegawai') {
      const persen = Number(values.persen_capaian ?? 0);
      const ratingHasil = determineRatingFromCapaian(persen);
      const ratingPerilaku =
        (values.rating_perilaku as EvaluasiPegawai['rating_perilaku']) || 'SESUAI_EKSPEKTASI';
      const predikat = determinePredikatKinerja(ratingHasil, ratingPerilaku);
      const payload: EvaluasiPegawai = {
        id_evaluasi: String(values.id_evaluasi ?? ''),
        id_skp: String(values.id_skp ?? ''),
        persen_capaian: persen,
        rating_hasil_kerja: ratingHasil,
        rating_perilaku: ratingPerilaku,
        predikat_kinerja: predikat,
      };
      return updateRecord('evaluasi_pegawai', String(editingRow.id_evaluasi), payload);
    }
    if (modalEntity === 'lkjip_capaian_opd') {
      const payload: LkjipCapaianOpd = {
        id_lkjip: String(values.id_lkjip ?? ''),
        id_iku_opd: String(values.id_iku_opd ?? ''),
        id_pk: String(values.id_pk ?? ''),
        tahun: Number(values.tahun ?? 2026),
        realisasi_iku_opd: Number(values.realisasi_iku_opd ?? 0),
        persen_capaian_iku: Number(values.persen_capaian_iku ?? 0),
        analisis_faktor: String(values.analisis_faktor ?? ''),
      };
      return modalMode === 'edit'
        ? updateRecord('lkjip_capaian_opd', String(editingRow.id_lkjip), payload)
        : addRecord('lkjip_capaian_opd', payload);
    }
    return { ok: false, errors: ['Entitas tidak dikenali.'] };
  };

  const modalCfg = getModalConfig();

  return (
    <div className="space-y-6">
      {/* MODUL 6: MPH */}
      {section === 'modul6_mph' && (
        <>
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium text-emerald-700">
                Modul 6 · Kunci 1 Benang Merah (Wajib Relasi Pokin & PK)
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Matriks Peran Hasil (MPH)
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Pembagian peran tim kerja dan RHK intermediasi dari Kepala BPSDM hingga pelaksana.
                Sistem memblokir penyimpanan apabila Node Pohon Kinerja atau PK belum dipilih.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                openCreate('mph_matriks_peran', {
                  id_rhk_mph: generateNextId(
                    db.mph_matriks_peran.map((m) => m.id_rhk_mph),
                    'RHK-',
                    3,
                  ),
                  id_pokin: '',
                  id_pk: '',
                  nip: db.ref_pegawai[5]?.nip ?? '',
                  parent_rhk_id: db.mph_matriks_peran[0]?.id_rhk_mph ?? '',
                  peran_tim: '',
                  narasi_rhk_intermediasi: '',
                })
              }
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Plus className="h-4 w-4" />
              Tambah RHK MPH
            </button>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3">ID RHK & Relasi Kunci 1</th>
                    <th className="px-4 py-3">Pegawai & Peran Tim</th>
                    <th className="px-4 py-3">Narasi RHK Intermediasi</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {db.mph_matriks_peran.map((m) => {
                    const peg = db.ref_pegawai.find((p) => p.nip === m.nip);
                    const pokin = db.pokin_node.find((p) => p.id_pokin === m.id_pokin);
                    return (
                      <tr key={m.id_rhk_mph} className="align-top hover:bg-slate-50/70">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-mono text-xs font-semibold text-slate-900">
                            {m.id_rhk_mph}
                          </div>
                          <div className="mt-0.5 font-mono text-xs text-emerald-700">
                            {m.id_pokin} · {m.id_pk}
                          </div>
                          {m.parent_rhk_id && (
                            <div className="font-mono text-xs text-slate-400">
                              Induk: {m.parent_rhk_id}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-slate-900">{peg?.nama ?? m.nip}</div>
                          <div className="text-xs text-slate-500">{m.peran_tim}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="text-sm text-slate-800">{m.narasi_rhk_intermediasi}</div>
                          {pokin && (
                            <div className="mt-1 text-xs text-slate-500">
                              Pokin: {pokin.narasi_kondisi_csf}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            aria-label={`Edit ${m.id_rhk_mph}`}
                            onClick={() => openEdit('mph_matriks_peran', m as unknown as Record<string, unknown>)}
                            className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${m.id_rhk_mph}`}
                            onClick={() =>
                              requestDelete('mph_matriks_peran', m.id_rhk_mph, 'RHK Matriks Peran Hasil')
                            }
                            className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* MODUL 7: SKP, IKI & PERILAKU BERAKHLAK */}
      {section === 'modul7_skp' && (
        <>
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium text-emerald-700">
                Modul 7 · Kunci 1 Benang Merah (Wajib Relasi RHK MPH)
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                SKP Tahunan, IKI & Perilaku BerAKHLAK
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Sasaran Kinerja Pegawai sesuai PermenPANRB No. 6/2022. Setiap IKI wajib diturunkan
                dari RHK Matriks Peran Hasil (id_rhk_mph).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
                {[
                  ['iki', `Indikator IKI (${db.skp_rhk_indikator.length})`],
                  ['skp', `Dokumen SKP (${db.skp_tahunan.length})`],
                  ['perilaku', `BerAKHLAK (${db.skp_perilaku_kerja.length})`],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSubTab(key)}
                    className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold ${
                      activeTab === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (activeTab === 'iki') {
                    openCreate('skp_rhk_indikator', {
                      id_iki: generateNextId(
                        db.skp_rhk_indikator.map((i) => i.id_iki),
                        'IKI-',
                        3,
                      ),
                      id_skp: db.skp_tahunan[0]?.id_skp ?? '',
                      id_rhk_mph: '',
                      jenis_rhk: 'UTAMA',
                      aspek: 'KUALITAS',
                      narasi_iki: '',
                      target_individu: 100,
                      satuan: 'Persen',
                      ekspektasi_perilaku: '',
                    });
                  } else if (activeTab === 'skp') {
                    openCreate('skp_tahunan', {
                      id_skp: generateNextId(
                        db.skp_tahunan.map((s) => s.id_skp),
                        'SKP-2026-',
                        2,
                      ),
                      nip: db.ref_pegawai[6]?.nip ?? '',
                      nip_penilai: db.ref_pegawai[1]?.nip ?? '',
                      tahun: 2026,
                      periode_awal: '2026-01-01',
                      periode_akhir: '2026-12-31',
                      status_persetujuan: 'DRAFT',
                    });
                  } else {
                    openCreate('skp_perilaku_kerja', {
                      id_perilaku: generateNextId(
                        db.skp_perilaku_kerja.map((p) => p.id_perilaku),
                        'PRL-',
                        3,
                      ),
                      id_skp: db.skp_tahunan[0]?.id_skp ?? '',
                      nilai_berakhlak: 'Berorientasi Pelayanan',
                      ekspektasi_khusus: '',
                    });
                  }
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <Plus className="h-4 w-4" />
                {activeTab === 'iki'
                  ? 'Tambah IKI SKP'
                  : activeTab === 'skp'
                    ? 'Tambah SKP'
                    : 'Tambah Perilaku'}
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              {activeTab === 'iki' && (
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">ID IKI & Induk MPH</th>
                      <th className="px-4 py-3">Pegawai & Jenis/Aspek</th>
                      <th className="px-4 py-3">Narasi Indikator Kinerja Individu</th>
                      <th className="px-4 py-3 text-right">Target</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {db.skp_rhk_indikator.map((iki) => {
                      const skp = db.skp_tahunan.find((s) => s.id_skp === iki.id_skp);
                      const peg = skp ? db.ref_pegawai.find((p) => p.nip === skp.nip) : null;
                      return (
                        <tr key={iki.id_iki} className="align-top hover:bg-slate-50/70">
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <div className="font-mono text-xs font-semibold text-slate-900">
                              {iki.id_iki}
                            </div>
                            <div className="font-mono text-xs text-emerald-700">
                              MPH: {iki.id_rhk_mph}
                            </div>
                            <div className="font-mono text-xs text-slate-400">{iki.id_skp}</div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-medium text-slate-900">{peg?.nama ?? '-'}</div>
                            <div className="text-xs text-slate-500">
                              {iki.jenis_rhk} · {iki.aspek}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="text-sm text-slate-800">{iki.narasi_iki}</div>
                            <div className="mt-1 text-xs text-slate-500">
                              Ekspektasi: {iki.ekspektasi_perilaku}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                            {iki.target_individu} {iki.satuan}
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              aria-label={`Edit ${iki.id_iki}`}
                              onClick={() => openEdit('skp_rhk_indikator', iki as unknown as Record<string, unknown>)}
                              className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Hapus ${iki.id_iki}`}
                              onClick={() =>
                              requestDelete('skp_rhk_indikator', iki.id_iki, 'Indikator Kinerja Individu (IKI)')
                            }
                              className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              {activeTab === 'skp' && (
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">ID SKP & Tahun</th>
                      <th className="px-4 py-3">Pegawai Yang Dinilai</th>
                      <th className="px-4 py-3">Pejabat Penilai</th>
                      <th className="px-4 py-3">Periode & Status</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {db.skp_tahunan.map((s) => {
                      const peg = db.ref_pegawai.find((p) => p.nip === s.nip);
                      const penilai = db.ref_pegawai.find((p) => p.nip === s.nip_penilai);
                      return (
                        <tr key={s.id_skp} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                            {s.id_skp} ({s.tahun})
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-medium text-slate-900">{peg?.nama ?? s.nip}</div>
                            <div className="text-xs text-slate-500">{peg?.nama_jabatan}</div>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-700">
                            {penilai?.nama ?? s.nip_penilai}
                          </td>
                          <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                            <div className="font-semibold text-emerald-700">{s.status_persetujuan}</div>
                            <div className="text-slate-500">
                              {s.periode_awal} s.d. {s.periode_akhir}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              aria-label={`Edit ${s.id_skp}`}
                              onClick={() => openEdit('skp_tahunan', s as unknown as Record<string, unknown>)}
                              className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Hapus ${s.id_skp}`}
                              onClick={() =>
                              requestDelete('skp_tahunan', s.id_skp, 'Dokumen SKP Tahunan')
                            }
                              className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              {activeTab === 'perilaku' && (
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">ID & SKP</th>
                      <th className="px-4 py-3">Core Value BerAKHLAK</th>
                      <th className="px-4 py-3">Ekspektasi Khusus Pimpinan</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {db.skp_perilaku_kerja.map((pr) => (
                      <tr key={pr.id_perilaku} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5 font-mono text-xs text-slate-800 whitespace-nowrap">
                          {pr.id_perilaku} · {pr.id_skp}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-emerald-800 whitespace-nowrap">
                          {pr.nilai_berakhlak}
                        </td>
                        <td className="px-4 py-3.5 text-sm text-slate-700">{pr.ekspektasi_khusus}</td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            aria-label={`Edit ${pr.id_perilaku}`}
                            onClick={() => openEdit('skp_perilaku_kerja', pr as unknown as Record<string, unknown>)}
                            className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${pr.id_perilaku}`}
                            onClick={() =>
                              requestDelete('skp_perilaku_kerja', pr.id_perilaku, 'Perilaku Kerja BerAKHLAK')
                            }
                            className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}

      {/* MODUL 8: DIALOG & REALISASI TRIWULAN */}
      {section === 'modul8_dialog' && (
        <>
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium text-emerald-700">
                Modul 8 · Pemantauan & Umpan Balik Berkelanjutan
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Dialog Kinerja & Realisasi Triwulan
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Catatan capaian berkala IKI yang diikat dengan Rencana Aksi, tautan bukti dukung,
                serta umpan balik langsung dari pejabat penilai.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const defaultIki = db.skp_rhk_indikator[0];
                const defaultSkp = defaultIki
                  ? db.skp_tahunan.find((s) => s.id_skp === defaultIki.id_skp)
                  : undefined;
                const defaultMph = defaultIki
                  ? db.mph_matriks_peran.find((m) => m.id_rhk_mph === defaultIki.id_rhk_mph)
                  : undefined;
                const defaultRenaksi = defaultMph
                  ? db.pk_rencana_aksi.find((ra) => ra.id_pk === defaultMph.id_pk)
                  : db.pk_rencana_aksi[0];
                openCreate('realisasi_dialog_tw', {
                  id_realisasi: generateNextId(
                    db.realisasi_dialog_tw.map((r) => r.id_realisasi),
                    'REAL-',
                    3,
                  ),
                  id_iki: defaultIki?.id_iki ?? '',
                  id_renaksi: defaultRenaksi?.id_renaksi ?? db.pk_rencana_aksi[0]?.id_renaksi ?? '',
                  nip: defaultSkp?.nip ?? db.ref_pegawai[0]?.nip ?? '',
                  triwulan: 3,
                  angka_realisasi: 10,
                  url_bukti_dukung: '',
                  tanggal_dialog: '2026-10-05',
                  umpan_balik_atasan: '',
                });
              }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Plus className="h-4 w-4" />
              Catat Realisasi TW
            </button>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3">ID & Triwulan</th>
                    <th className="px-4 py-3">Pegawai & IKI</th>
                    <th className="px-4 py-3 text-right">Realisasi</th>
                    <th className="px-4 py-3">Bukti Dukung & Umpan Balik Atasan</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {db.realisasi_dialog_tw.map((r) => {
                    const peg = db.ref_pegawai.find((p) => p.nip === r.nip);
                    const iki = db.skp_rhk_indikator.find((i) => i.id_iki === r.id_iki);
                    const missingEvidence =
                      r.angka_realisasi > 0 &&
                      (r.url_bukti_dukung.trim() === '' || r.umpan_balik_atasan.trim() === '');

                    return (
                      <tr key={r.id_realisasi} className="align-top hover:bg-slate-50/70">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-mono text-xs font-semibold text-slate-900">
                            {r.id_realisasi} · TW {r.triwulan}
                          </div>
                          <div className="text-xs text-slate-500">{r.tanggal_dialog}</div>
                          <div className="font-mono text-xs text-slate-400">RA: {r.id_renaksi}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-slate-900">{peg?.nama ?? r.nip}</div>
                          <div className="text-xs text-slate-500">
                            <span className="font-mono font-semibold text-slate-700">{r.id_iki}</span>{' '}
                            — {iki?.narasi_iki.slice(0, 75)}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                          {r.angka_realisasi} {iki?.satuan ?? ''}
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          {missingEvidence && (
                            <div className="mb-1 inline-flex items-center gap-1 font-semibold text-amber-700">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Anomali: Bukti Dukung / Umpan Balik Belum Lengkap
                            </div>
                          )}
                          <div className="text-slate-600">
                            <span className="font-medium text-slate-800">Bukti:</span>{' '}
                            {r.url_bukti_dukung ? (
                              <span className="font-mono text-emerald-700 break-all">
                                {r.url_bukti_dukung}
                              </span>
                            ) : (
                              <span className="font-semibold text-red-700">Kosong</span>
                            )}
                          </div>
                          <div className="mt-1 text-slate-600">
                            <span className="font-medium text-slate-800">Dialog Atasan:</span>{' '}
                            {r.umpan_balik_atasan ? (
                              r.umpan_balik_atasan
                            ) : (
                              <span className="font-semibold text-red-700">Belum ada umpan balik</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            aria-label={`Edit ${r.id_realisasi}`}
                            onClick={() => openEdit('realisasi_dialog_tw', r as unknown as Record<string, unknown>)}
                            className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${r.id_realisasi}`}
                            onClick={() =>
                              requestDelete('realisasi_dialog_tw', r.id_realisasi, 'Realisasi & Dialog Triwulan')
                            }
                            className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* MODUL 9: EVALUASI PEGAWAI & AUTO-DRAFT LKJIP */}
      {section === 'modul9_evaluasi' && (
        <>
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium text-emerald-700">
                Modul 9 · Kunci 3 Benang Merah (Agregasi & Roll-Up Otomatis)
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Evaluasi Kinerja Pegawai & Auto-Draft LKjIP
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Perhitungan otomatis persentase capaian dari realisasi triwulanan ke predikat SKP
                pegawai dan agregasi (roll-up) ke draf LKjIP Kepala BPSDM Provinsi NTT.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setSubTab('evaluasi')}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold ${
                    activeTab === 'evaluasi' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Evaluasi Pegawai ({db.evaluasi_pegawai.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('lkjip')}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold ${
                    activeTab === 'lkjip' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Auto-Draft LKjIP ({db.lkjip_capaian_opd.length})
                </button>
              </div>
              <button
                type="button"
                onClick={syncRollupEvaluasiAndLkjip}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Hitung Ulang Roll-Up (Kunci 3)
              </button>
            </div>
          </div>

          {/* Paradoks Capaian Alert if active */}
          {audit.paradoks_capaian.length > 0 && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Peringatan Paradoks Capaian Terdeteksi ({audit.paradoks_capaian.length} IKU)
                </p>
                <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-red-800">
                  {audit.paradoks_capaian.map((item) => (
                    <li key={item.id}>{item.deskripsi}</li>
                  ))}
                </ul>
                <p className="text-xs text-red-800">
                  Gunakan tombol &ldquo;Hitung Ulang Roll-Up (Kunci 3)&rdquo; atau perbaiki kualitas
                  indikator SKP agar selaras dengan IKU OPD.
                </p>
              </div>
            </div>
          )}

          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              {activeTab === 'evaluasi' ? (
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">ID & SKP</th>
                      <th className="px-4 py-3">Pegawai</th>
                      <th className="px-4 py-3 text-right">Capaian Tersimpan</th>
                      <th className="px-4 py-3 text-right">Hitungan Live TW</th>
                      <th className="px-4 py-3">Rating Hasil & Perilaku</th>
                      <th className="px-4 py-3">Predikat Kinerja</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {db.evaluasi_pegawai.map((ev: EvaluasiPegawai) => {
                      const skp = db.skp_tahunan.find((s) => s.id_skp === ev.id_skp);
                      const peg = skp ? db.ref_pegawai.find((p) => p.nip === skp.nip) : null;
                      const live = liveRollupPreview.find((l) => l.id_skp === ev.id_skp);
                      const ikis = db.skp_rhk_indikator.filter((i) => i.id_skp === ev.id_skp);
                      const ikiDetail = ikis.map((i) => calculateIkiRealization(db, i.id_iki));

                      return (
                        <tr key={ev.id_evaluasi} className="align-top hover:bg-slate-50/70">
                          <td className="px-4 py-3.5 font-mono text-xs text-slate-800 whitespace-nowrap">
                            <div className="font-semibold text-slate-900">{ev.id_evaluasi}</div>
                            <div className="text-slate-500">{ev.id_skp}</div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-medium text-slate-900">{peg?.nama ?? '-'}</div>
                            <div className="text-xs text-slate-500">
                              {peg?.nama_jabatan} · {ikiDetail.length} IKI
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                            {ev.persen_capaian}%
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-emerald-700 whitespace-nowrap">
                            {live ? `${live.persen_capaian}%` : '-'}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-700 whitespace-nowrap">
                            <div>Hasil: {formatRatingLabel(ev.rating_hasil_kerja)}</div>
                            <div className="text-slate-500">
                              Perilaku: {formatRatingLabel(ev.rating_perilaku)}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs font-semibold text-emerald-800 whitespace-nowrap">
                            {formatPredikatLabel(ev.predikat_kinerja)}
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              aria-label={`Edit ${ev.id_evaluasi}`}
                              onClick={() =>
                                openEdit('evaluasi_pegawai', ev as unknown as Record<string, unknown>)
                              }
                              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">ID LKjIP & PK</th>
                      <th className="px-4 py-3">IKU Kepala BPSDM NTT</th>
                      <th className="px-4 py-3 text-right">Realisasi</th>
                      <th className="px-4 py-3 text-right">Capaian (%)</th>
                      <th className="px-4 py-3">Analisis Faktor (Draf Narasi LKjIP)</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {db.lkjip_capaian_opd.map((l) => {
                      const iku = db.renstra_iku_opd.find((i) => i.id_iku_opd === l.id_iku_opd);
                      const isLow = l.persen_capaian_iku < 80;
                      return (
                        <tr key={l.id_lkjip} className="align-top hover:bg-slate-50/70">
                          <td className="px-4 py-3.5 font-mono text-xs whitespace-nowrap">
                            <div className="font-semibold text-slate-900">{l.id_lkjip}</div>
                            <div className="text-slate-500">
                              {l.id_pk} · TA {l.tahun}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-medium text-slate-900">
                              {iku?.nama_iku_kaban ?? l.id_iku_opd}
                            </div>
                            <div className="text-xs text-slate-500">
                              Target Renstra: {iku?.target_5_tahun} {iku?.satuan}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                            {l.realisasi_iku_opd} {iku?.satuan ?? ''}
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <span
                              className={`font-mono font-semibold tabular-nums ${
                                isLow ? 'text-red-700' : 'text-emerald-700'
                              }`}
                            >
                              {l.persen_capaian_iku}%
                            </span>
                            <div className="mt-0.5 text-xs text-slate-500">
                              {isLow ? (
                                <span className="text-red-700">Di bawah 80%</span>
                              ) : (
                                <span className="inline-flex items-center gap-0.5 text-emerald-700">
                                  <CheckCircle2 className="h-3 w-3" /> Optimal
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs leading-relaxed text-slate-600">
                            {l.analisis_faktor}
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              aria-label={`Edit ${l.id_lkjip}`}
                              onClick={() => openEdit('lkjip_capaian_opd', l as unknown as Record<string, unknown>)}
                              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}

      <EntityModal
        isOpen={modalEntity !== null}
        mode={modalMode}
        title={modalCfg.title}
        subtitle={modalCfg.subtitle}
        fields={modalCfg.fields}
        initialValues={editingRow}
        onClose={() => setModalEntity(null)}
        onSubmit={handleModalSubmit}
      />
      <ConfirmDeleteModal
        isOpen={pendingDelete !== null}
        entityLabel={pendingDelete?.label ?? ''}
        itemName={pendingDelete?.pkValue ?? ''}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            deleteRecord(pendingDelete.entity, pendingDelete.pkValue);
          }
          setPendingDelete(null);
        }}
      />
    </div>
  );
};
