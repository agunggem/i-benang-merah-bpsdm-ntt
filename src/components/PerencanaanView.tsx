import React, { useEffect, useState } from 'react';
import { AlertTriangle, Pencil, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatNumberId, formatRupiah } from '../domain/formatters';
import { generateNextId } from '../domain/validators';
import type {
  EntityKey,
  PkPerjanjianKinerja,
  PkRencanaAksi,
  RenjaDpaTahunan,
  RenstraIkuOpd,
  RenstraProgramSubkeg,
  RenstraSasaranOpd,
  RpjmdIkuDaerah,
  RpjmdSasaranDaerah,
} from '../domain/types';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { EntityModal, type ModalField } from './EntityModal';

interface PerencanaanViewProps {
  section: 'modul1_rpjmd' | 'modul2_renstra' | 'modul4_renja' | 'modul5_pk';
}

export const PerencanaanView: React.FC<PerencanaanViewProps> = ({ section }) => {
  const { db, addRecord, updateRecord, deleteRecord } = useStore();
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

  // Reset subTab neatly if section changes
  const activeTab =
    section === 'modul1_rpjmd'
      ? subTab === 'iku'
        ? 'iku'
        : 'sasaran'
      : section === 'modul2_renstra'
        ? ['sasaran', 'iku', 'subkeg'].includes(subTab)
          ? subTab
          : 'sasaran'
        : section === 'modul5_pk'
          ? subTab === 'renaksi'
            ? 'renaksi'
            : 'pk'
          : 'dpa';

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

  const getModalConfig = (): { title: string; fields: ModalField[] } => {
    switch (modalEntity) {
      case 'rpjmd_sasaran_daerah':
        return {
          title: modalMode === 'edit' ? 'Edit Sasaran Daerah (RPJMD)' : 'Tambah Sasaran Daerah (RPJMD)',
          fields: [
            { name: 'id_sasaran_daerah', label: 'ID Sasaran Daerah (PK)', type: 'text', required: true, readOnlyOnEdit: true },
            { name: 'periode_tahun', label: 'Periode Tahun', type: 'text', required: true },
            { name: 'visi_misi', label: 'Visi & Misi Gubernur NTT', type: 'textarea', required: true },
            { name: 'uraian_sasaran', label: 'Uraian Sasaran Daerah', type: 'textarea', required: true },
          ],
        };
      case 'rpjmd_iku_daerah':
        return {
          title: modalMode === 'edit' ? 'Edit IKU Daerah' : 'Tambah IKU Daerah',
          fields: [
            { name: 'id_iku_daerah', label: 'ID IKU Daerah (PK)', type: 'text', required: true, readOnlyOnEdit: true },
            {
              name: 'id_sasaran_daerah',
              label: 'Sasaran Daerah Induk (FK)',
              type: 'select',
              required: true,
              options: db.rpjmd_sasaran_daerah.map((s) => ({
                value: s.id_sasaran_daerah,
                label: `${s.id_sasaran_daerah} — ${s.uraian_sasaran}`,
              })),
            },
            { name: 'indikator_iku', label: 'Indikator Kinerja Utama Daerah', type: 'textarea', required: true },
            { name: 'formula', label: 'Formula Perhitungan', type: 'textarea', required: true },
            { name: 'target_5_tahun', label: 'Target 5 Tahun', type: 'number', required: true },
            { name: 'satuan', label: 'Satuan', type: 'text', required: true },
          ],
        };
      case 'renstra_sasaran_opd':
        return {
          title: modalMode === 'edit' ? 'Edit Sasaran OPD BPSDM' : 'Tambah Sasaran OPD BPSDM',
          fields: [
            { name: 'id_sasaran_opd', label: 'ID Sasaran OPD (PK)', type: 'text', required: true, readOnlyOnEdit: true },
            {
              name: 'id_sasaran_daerah',
              label: 'Sasaran Daerah RPJMD (FK)',
              type: 'select',
              required: true,
              options: db.rpjmd_sasaran_daerah.map((s) => ({
                value: s.id_sasaran_daerah,
                label: `${s.id_sasaran_daerah} — ${s.uraian_sasaran}`,
              })),
            },
            { name: 'uraian_tujuan', label: 'Uraian Tujuan BPSDM', type: 'textarea', required: true },
            { name: 'uraian_sasaran_bpsdm', label: 'Uraian Sasaran Strategis BPSDM', type: 'textarea', required: true },
          ],
        };
      case 'renstra_iku_opd':
        return {
          title: modalMode === 'edit' ? 'Edit IKU Kepala BPSDM' : 'Tambah IKU Kepala BPSDM',
          fields: [
            { name: 'id_iku_opd', label: 'ID IKU OPD (PK)', type: 'text', required: true, readOnlyOnEdit: true },
            {
              name: 'id_sasaran_opd',
              label: 'Sasaran OPD Renstra (FK)',
              type: 'select',
              required: true,
              options: db.renstra_sasaran_opd.map((s) => ({
                value: s.id_sasaran_opd,
                label: `${s.id_sasaran_opd} — ${s.uraian_sasaran_bpsdm}`,
              })),
            },
            { name: 'nama_iku_kaban', label: 'Nama IKU Kepala BPSDM', type: 'textarea', required: true },
            { name: 'formula', label: 'Formula Pengukuran', type: 'textarea', required: true },
            { name: 'target_5_tahun', label: 'Target 5 Tahun', type: 'number', required: true },
            { name: 'satuan', label: 'Satuan', type: 'text', required: true },
          ],
        };
      case 'renstra_program_subkeg':
        return {
          title: modalMode === 'edit' ? 'Edit Sub-Kegiatan Renstra' : 'Tambah Sub-Kegiatan Renstra',
          fields: [
            { name: 'id_subkeg_renstra', label: 'ID Sub-Kegiatan Renstra (PK)', type: 'text', required: true, readOnlyOnEdit: true },
            {
              name: 'id_sasaran_opd',
              label: 'Sasaran OPD (FK)',
              type: 'select',
              required: true,
              options: db.renstra_sasaran_opd.map((s) => ({
                value: s.id_sasaran_opd,
                label: `${s.id_sasaran_opd} — ${s.uraian_sasaran_bpsdm}`,
              })),
            },
            {
              name: 'kode_rekening',
              label: 'Kode Rekening Kepmendagri (FK)',
              type: 'select',
              required: true,
              options: db.ref_kode_rekening.map((k) => ({
                value: k.kode_rekening,
                label: `${k.kode_rekening} (${k.jenis}) — ${k.nomenklatur_kepmendagri}`,
              })),
            },
            { name: 'pagu_indikatif_5th', label: 'Pagu Indikatif 5 Tahun (Rp)', type: 'number', required: true },
            { name: 'target_indikatif_5th', label: 'Target Indikatif 5 Tahun', type: 'number', required: true },
          ],
        };
      case 'renja_dpa_tahunan':
        return {
          title: modalMode === 'edit' ? 'Edit Dokumen DPA Tahunan' : 'Tambah Dokumen DPA Tahunan',
          fields: [
            { name: 'id_dpa', label: 'ID DPA (PK)', type: 'text', required: true, readOnlyOnEdit: true },
            { name: 'tahun_anggaran', label: 'Tahun Anggaran', type: 'number', required: true },
            {
              name: 'id_subkeg_renstra',
              label: 'Sub-Kegiatan Renstra Induk (FK)',
              type: 'select',
              required: true,
              options: db.renstra_program_subkeg.map((s) => {
                const rek = db.ref_kode_rekening.find((k) => k.kode_rekening === s.kode_rekening);
                return {
                  value: s.id_subkeg_renstra,
                  label: `${s.id_subkeg_renstra} (${s.kode_rekening}) — ${rek?.nomenklatur_kepmendagri ?? ''}`,
                };
              }),
            },
            { name: 'target_tahunan', label: 'Target Tahunan DPA', type: 'number', required: true },
            { name: 'satuan', label: 'Satuan', type: 'text', required: true },
            { name: 'pagu_definitif_rp', label: 'Pagu Definitif (Rp)', type: 'number', required: true },
            { name: 'lokasi', label: 'Lokasi Pelaksanaan', type: 'text', required: true },
          ],
        };
      case 'pk_perjanjian_kinerja':
        return {
          title: modalMode === 'edit' ? 'Edit Perjanjian Kinerja (PK)' : 'Tambah Perjanjian Kinerja (PK)',
          fields: [
            { name: 'id_pk', label: 'ID Perjanjian Kinerja (PK)', type: 'text', required: true, readOnlyOnEdit: true },
            { name: 'tahun', label: 'Tahun', type: 'number', required: true },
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
              name: 'id_dpa',
              label: 'Dokumen DPA Tahunan (FK)',
              type: 'select',
              required: true,
              options: db.renja_dpa_tahunan.map((d) => ({
                value: d.id_dpa,
                label: `${d.id_dpa} (Target DPA: ${d.target_tahunan} ${d.satuan} · ${formatRupiah(d.pagu_definitif_rp)})`,
              })),
            },
            {
              name: 'nip_pihak_1',
              label: 'Pihak Pertama — Pengampu (FK)',
              type: 'select',
              required: true,
              options: db.ref_pegawai.map((p) => ({
                value: p.nip,
                label: `${p.nama} — ${p.nama_jabatan}`,
              })),
            },
            {
              name: 'nip_pihak_2',
              label: 'Pihak Kedua — Atasan (FK)',
              type: 'select',
              required: true,
              options: db.ref_pegawai.map((p) => ({
                value: p.nip,
                label: `${p.nama} — ${p.nama_jabatan}`,
              })),
            },
            { name: 'target_pk_tahunan', label: 'Target PK Tahunan (Harus sinkron dengan DPA)', type: 'number', required: true },
            { name: 'pagu_anggaran_pk', label: 'Pagu Anggaran PK (Rp)', type: 'number', required: true },
            {
              name: 'status_dokumen',
              label: 'Status Dokumen',
              type: 'select',
              required: true,
              options: [
                { value: 'DRAFT', label: 'DRAFT' },
                { value: 'DISETUJUI', label: 'DISETUJUI' },
                { value: 'REVISI', label: 'REVISI' },
              ],
            },
          ],
        };
      case 'pk_rencana_aksi':
        return {
          title: modalMode === 'edit' ? 'Edit Rencana Aksi Triwulan' : 'Tambah Rencana Aksi Triwulan',
          fields: [
            { name: 'id_renaksi', label: 'ID Rencana Aksi (PK)', type: 'text', required: true, readOnlyOnEdit: true },
            {
              name: 'id_pk',
              label: 'Perjanjian Kinerja Induk (FK)',
              type: 'select',
              required: true,
              options: db.pk_perjanjian_kinerja.map((pk) => ({
                value: pk.id_pk,
                label: `${pk.id_pk} (DPA ${pk.id_dpa} · Target ${pk.target_pk_tahunan})`,
              })),
            },
            { name: 'uraian_renaksi', label: 'Uraian Rencana Aksi', type: 'textarea', required: true },
            { name: 'target_tw1', label: 'Target Triwulan I', type: 'number', required: true },
            { name: 'target_tw2', label: 'Target Triwulan II', type: 'number', required: true },
            { name: 'target_tw3', label: 'Target Triwulan III', type: 'number', required: true },
            { name: 'target_tw4', label: 'Target Triwulan IV', type: 'number', required: true },
          ],
        };
      default:
        return { title: '', fields: [] };
    }
  };

  const handleModalSubmit = (values: Record<string, string | number | null>) => {
    if (modalEntity === 'rpjmd_sasaran_daerah') {
      const payload: RpjmdSasaranDaerah = {
        id_sasaran_daerah: String(values.id_sasaran_daerah ?? ''),
        periode_tahun: String(values.periode_tahun ?? ''),
        visi_misi: String(values.visi_misi ?? ''),
        uraian_sasaran: String(values.uraian_sasaran ?? ''),
      };
      return modalMode === 'edit'
        ? updateRecord('rpjmd_sasaran_daerah', String(editingRow.id_sasaran_daerah), payload)
        : addRecord('rpjmd_sasaran_daerah', payload);
    }
    if (modalEntity === 'rpjmd_iku_daerah') {
      const payload: RpjmdIkuDaerah = {
        id_iku_daerah: String(values.id_iku_daerah ?? ''),
        id_sasaran_daerah: String(values.id_sasaran_daerah ?? ''),
        indikator_iku: String(values.indikator_iku ?? ''),
        formula: String(values.formula ?? ''),
        target_5_tahun: Number(values.target_5_tahun ?? 0),
        satuan: String(values.satuan ?? ''),
      };
      return modalMode === 'edit'
        ? updateRecord('rpjmd_iku_daerah', String(editingRow.id_iku_daerah), payload)
        : addRecord('rpjmd_iku_daerah', payload);
    }
    if (modalEntity === 'renstra_sasaran_opd') {
      const payload: RenstraSasaranOpd = {
        id_sasaran_opd: String(values.id_sasaran_opd ?? ''),
        id_sasaran_daerah: String(values.id_sasaran_daerah ?? ''),
        uraian_tujuan: String(values.uraian_tujuan ?? ''),
        uraian_sasaran_bpsdm: String(values.uraian_sasaran_bpsdm ?? ''),
      };
      return modalMode === 'edit'
        ? updateRecord('renstra_sasaran_opd', String(editingRow.id_sasaran_opd), payload)
        : addRecord('renstra_sasaran_opd', payload);
    }
    if (modalEntity === 'renstra_iku_opd') {
      const payload: RenstraIkuOpd = {
        id_iku_opd: String(values.id_iku_opd ?? ''),
        id_sasaran_opd: String(values.id_sasaran_opd ?? ''),
        nama_iku_kaban: String(values.nama_iku_kaban ?? ''),
        formula: String(values.formula ?? ''),
        target_5_tahun: Number(values.target_5_tahun ?? 0),
        satuan: String(values.satuan ?? ''),
      };
      return modalMode === 'edit'
        ? updateRecord('renstra_iku_opd', String(editingRow.id_iku_opd), payload)
        : addRecord('renstra_iku_opd', payload);
    }
    if (modalEntity === 'renstra_program_subkeg') {
      const payload: RenstraProgramSubkeg = {
        id_subkeg_renstra: String(values.id_subkeg_renstra ?? ''),
        id_sasaran_opd: String(values.id_sasaran_opd ?? ''),
        kode_rekening: String(values.kode_rekening ?? ''),
        pagu_indikatif_5th: Number(values.pagu_indikatif_5th ?? 0),
        target_indikatif_5th: Number(values.target_indikatif_5th ?? 0),
      };
      return modalMode === 'edit'
        ? updateRecord('renstra_program_subkeg', String(editingRow.id_subkeg_renstra), payload)
        : addRecord('renstra_program_subkeg', payload);
    }
    if (modalEntity === 'renja_dpa_tahunan') {
      const payload: RenjaDpaTahunan = {
        id_dpa: String(values.id_dpa ?? ''),
        id_subkeg_renstra: String(values.id_subkeg_renstra ?? ''),
        tahun_anggaran: Number(values.tahun_anggaran ?? 2026),
        target_tahunan: Number(values.target_tahunan ?? 0),
        satuan: String(values.satuan ?? ''),
        lokasi: String(values.lokasi ?? ''),
        pagu_definitif_rp: Number(values.pagu_definitif_rp ?? 0),
      };
      return modalMode === 'edit'
        ? updateRecord('renja_dpa_tahunan', String(editingRow.id_dpa), payload)
        : addRecord('renja_dpa_tahunan', payload);
    }
    if (modalEntity === 'pk_perjanjian_kinerja') {
      const payload: PkPerjanjianKinerja = {
        id_pk: String(values.id_pk ?? ''),
        id_iku_opd: String(values.id_iku_opd ?? ''),
        id_dpa: String(values.id_dpa ?? ''),
        nip_pihak_1: String(values.nip_pihak_1 ?? ''),
        nip_pihak_2: String(values.nip_pihak_2 ?? ''),
        tahun: Number(values.tahun ?? 2026),
        target_pk_tahunan: Number(values.target_pk_tahunan ?? 0),
        pagu_anggaran_pk: Number(values.pagu_anggaran_pk ?? 0),
        status_dokumen: (values.status_dokumen as PkPerjanjianKinerja['status_dokumen']) || 'DRAFT',
      };
      return modalMode === 'edit'
        ? updateRecord('pk_perjanjian_kinerja', String(editingRow.id_pk), payload)
        : addRecord('pk_perjanjian_kinerja', payload);
    }
    if (modalEntity === 'pk_rencana_aksi') {
      const payload: PkRencanaAksi = {
        id_renaksi: String(values.id_renaksi ?? ''),
        id_pk: String(values.id_pk ?? ''),
        uraian_renaksi: String(values.uraian_renaksi ?? ''),
        target_tw1: Number(values.target_tw1 ?? 0),
        target_tw2: Number(values.target_tw2 ?? 0),
        target_tw3: Number(values.target_tw3 ?? 0),
        target_tw4: Number(values.target_tw4 ?? 0),
      };
      return modalMode === 'edit'
        ? updateRecord('pk_rencana_aksi', String(editingRow.id_renaksi), payload)
        : addRecord('pk_rencana_aksi', payload);
    }
    return { ok: false, errors: ['Entitas tidak dikenal.'] };
  };

  const modalCfg = getModalConfig();

  return (
    <div className="space-y-6">
      {/* MODUL 1: RPJMD */}
      {section === 'modul1_rpjmd' && (
        <>
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium text-emerald-700">Modul 1 · Hulu Perencanaan Daerah</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                RPJMD Provinsi Nusa Tenggara Timur
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Sasaran Daerah dan Indikator Kinerja Utama (IKU) Pemerintah Provinsi NTT 2025–2029.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setSubTab('sasaran')}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold ${
                    activeTab === 'sasaran' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Sasaran Daerah ({db.rpjmd_sasaran_daerah.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('iku')}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold ${
                    activeTab === 'iku' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  IKU Daerah ({db.rpjmd_iku_daerah.length})
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  activeTab === 'sasaran'
                    ? openCreate('rpjmd_sasaran_daerah', {
                        id_sasaran_daerah: generateNextId(
                          db.rpjmd_sasaran_daerah.map((r) => r.id_sasaran_daerah),
                          'RPJMD-SD-',
                          2,
                        ),
                        periode_tahun: '2025-2029',
                        visi_misi: '',
                        uraian_sasaran: '',
                      })
                    : openCreate('rpjmd_iku_daerah', {
                        id_iku_daerah: generateNextId(
                          db.rpjmd_iku_daerah.map((r) => r.id_iku_daerah),
                          'RPJMD-IKU-',
                          2,
                        ),
                        id_sasaran_daerah: db.rpjmd_sasaran_daerah[0]?.id_sasaran_daerah ?? '',
                        indikator_iku: '',
                        formula: '',
                        target_5_tahun: 80,
                        satuan: 'Poin',
                      })
                }
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <Plus className="h-4 w-4" />
                Tambah Data
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              {activeTab === 'sasaran' ? (
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">ID & Periode</th>
                      <th className="px-4 py-3">Visi & Misi Daerah</th>
                      <th className="px-4 py-3">Uraian Sasaran Daerah</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {db.rpjmd_sasaran_daerah.map((row) => (
                      <tr key={row.id_sasaran_daerah} className="align-top hover:bg-slate-50/70">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-mono text-xs font-semibold text-slate-900">
                            {row.id_sasaran_daerah}
                          </div>
                          <div className="text-xs text-slate-500">{row.periode_tahun}</div>
                        </td>
                        <td className="px-4 py-3.5 text-xs leading-relaxed text-slate-600">
                          {row.visi_misi}
                        </td>
                        <td className="px-4 py-3.5 text-sm font-medium text-slate-900">
                          {row.uraian_sasaran}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            aria-label={`Edit ${row.id_sasaran_daerah}`}
                            onClick={() => openEdit('rpjmd_sasaran_daerah', row as unknown as Record<string, unknown>)}
                            className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${row.id_sasaran_daerah}`}
                            onClick={() =>
                              requestDelete(
                                'rpjmd_sasaran_daerah',
                                row.id_sasaran_daerah,
                                'Sasaran Daerah RPJMD',
                              )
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
              ) : (
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">ID IKU</th>
                      <th className="px-4 py-3">Indikator IKU & Formula</th>
                      <th className="px-4 py-3 text-right">Target 5 Th</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {db.rpjmd_iku_daerah.map((row) => (
                      <tr key={row.id_iku_daerah} className="align-top hover:bg-slate-50/70">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-mono text-xs font-semibold text-slate-900">
                            {row.id_iku_daerah}
                          </div>
                          <div className="font-mono text-xs text-slate-500">{row.id_sasaran_daerah}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-slate-900">{row.indikator_iku}</div>
                          <div className="mt-1 text-xs text-slate-500">Formula: {row.formula}</div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-emerald-700 whitespace-nowrap">
                          {formatNumberId(row.target_5_tahun)} {row.satuan}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            aria-label={`Edit ${row.id_iku_daerah}`}
                            onClick={() => openEdit('rpjmd_iku_daerah', row as unknown as Record<string, unknown>)}
                            className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${row.id_iku_daerah}`}
                            onClick={() =>
                              requestDelete('rpjmd_iku_daerah', row.id_iku_daerah, 'IKU Daerah RPJMD')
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

      {/* MODUL 2: RENSTRA BPSDM */}
      {section === 'modul2_renstra' && (
        <>
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium text-emerald-700">Modul 2 · Perencanaan Strategis OPD</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Renstra BPSDM Provinsi NTT
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Penjabaran Sasaran Strategis OPD, IKU Kepala BPSDM, dan Program/Sub-Kegiatan Indikatif 5 Tahun.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
                {[
                  ['sasaran', `Sasaran OPD (${db.renstra_sasaran_opd.length})`],
                  ['iku', `IKU Kaban (${db.renstra_iku_opd.length})`],
                  ['subkeg', `Program/Subkeg (${db.renstra_program_subkeg.length})`],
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
                  if (activeTab === 'sasaran') {
                    openCreate('renstra_sasaran_opd', {
                      id_sasaran_opd: generateNextId(
                        db.renstra_sasaran_opd.map((r) => r.id_sasaran_opd),
                        'RENSTRA-SO-',
                        2,
                      ),
                      id_sasaran_daerah: db.rpjmd_sasaran_daerah[0]?.id_sasaran_daerah ?? '',
                      uraian_tujuan: '',
                      uraian_sasaran_bpsdm: '',
                    });
                  } else if (activeTab === 'iku') {
                    openCreate('renstra_iku_opd', {
                      id_iku_opd: generateNextId(
                        db.renstra_iku_opd.map((r) => r.id_iku_opd),
                        'IKU-OPD-',
                        2,
                      ),
                      id_sasaran_opd: db.renstra_sasaran_opd[0]?.id_sasaran_opd ?? '',
                      nama_iku_kaban: '',
                      formula: '',
                      target_5_tahun: 85,
                      satuan: 'Persen',
                    });
                  } else {
                    openCreate('renstra_program_subkeg', {
                      id_subkeg_renstra: generateNextId(
                        db.renstra_program_subkeg.map((r) => r.id_subkeg_renstra),
                        'SUBKEG-',
                        2,
                      ),
                      id_sasaran_opd: db.renstra_sasaran_opd[0]?.id_sasaran_opd ?? '',
                      kode_rekening: db.ref_kode_rekening.find((r) => r.jenis === 'SUBKEGIATAN')?.kode_rekening ?? '',
                      pagu_indikatif_5th: 1000000000,
                      target_indikatif_5th: 100,
                    });
                  }
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <Plus className="h-4 w-4" />
                Tambah Data
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              {activeTab === 'sasaran' && (
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">ID & Induk RPJMD</th>
                      <th className="px-4 py-3">Tujuan BPSDM</th>
                      <th className="px-4 py-3">Sasaran Strategis BPSDM</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {db.renstra_sasaran_opd.map((row) => (
                      <tr key={row.id_sasaran_opd} className="align-top hover:bg-slate-50/70">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-mono text-xs font-semibold text-slate-900">{row.id_sasaran_opd}</div>
                          <div className="font-mono text-xs text-slate-500">FK: {row.id_sasaran_daerah}</div>
                        </td>
                        <td className="px-4 py-3.5 text-xs leading-relaxed text-slate-600">{row.uraian_tujuan}</td>
                        <td className="px-4 py-3.5 font-medium text-slate-900">{row.uraian_sasaran_bpsdm}</td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            aria-label={`Edit ${row.id_sasaran_opd}`}
                            onClick={() => openEdit('renstra_sasaran_opd', row as unknown as Record<string, unknown>)}
                            className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${row.id_sasaran_opd}`}
                            onClick={() =>
                              requestDelete(
                                'renstra_sasaran_opd',
                                row.id_sasaran_opd,
                                'Sasaran OPD Renstra',
                              )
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

              {activeTab === 'iku' && (
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">ID IKU OPD</th>
                      <th className="px-4 py-3">Indikator Kinerja Utama Kepala BPSDM</th>
                      <th className="px-4 py-3 text-right">Target 5 Th</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {db.renstra_iku_opd.map((row) => (
                      <tr key={row.id_iku_opd} className="align-top hover:bg-slate-50/70">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-mono text-xs font-semibold text-slate-900">{row.id_iku_opd}</div>
                          <div className="font-mono text-xs text-slate-500">FK: {row.id_sasaran_opd}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-slate-900">{row.nama_iku_kaban}</div>
                          <div className="mt-1 text-xs text-slate-500">Formula: {row.formula}</div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-emerald-700 whitespace-nowrap">
                          {formatNumberId(row.target_5_tahun)} {row.satuan}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            aria-label={`Edit ${row.id_iku_opd}`}
                            onClick={() => openEdit('renstra_iku_opd', row as unknown as Record<string, unknown>)}
                            className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${row.id_iku_opd}`}
                            onClick={() =>
                              requestDelete('renstra_iku_opd', row.id_iku_opd, 'IKU Kepala BPSDM')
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

              {activeTab === 'subkeg' && (
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">ID & Rekening</th>
                      <th className="px-4 py-3">Nomenklatur Sub-Kegiatan</th>
                      <th className="px-4 py-3 text-right">Target 5 Th</th>
                      <th className="px-4 py-3 text-right">Pagu Indikatif 5 Th</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {db.renstra_program_subkeg.map((row) => {
                      const rek = db.ref_kode_rekening.find((k) => k.kode_rekening === row.kode_rekening);
                      return (
                        <tr key={row.id_subkeg_renstra} className="align-top hover:bg-slate-50/70">
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <div className="font-mono text-xs font-semibold text-slate-900">{row.id_subkeg_renstra}</div>
                            <div className="font-mono text-xs text-slate-500">{row.kode_rekening}</div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-medium text-slate-900">
                              {rek?.nomenklatur_kepmendagri ?? '-'}
                            </div>
                            <div className="text-xs text-slate-500">Sasaran: {row.id_sasaran_opd}</div>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                            {formatNumberId(row.target_indikatif_5th)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                            {formatRupiah(row.pagu_indikatif_5th)}
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              aria-label={`Edit ${row.id_subkeg_renstra}`}
                              onClick={() => openEdit('renstra_program_subkeg', row as unknown as Record<string, unknown>)}
                              className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Hapus ${row.id_subkeg_renstra}`}
                              onClick={() =>
                              requestDelete(
                                'renstra_program_subkeg',
                                row.id_subkeg_renstra,
                                'Sub-Kegiatan Renstra',
                              )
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
            </div>
          </div>
        </>
      )}

      {/* MODUL 4: RENJA & DPA TAHUNAN */}
      {section === 'modul4_renja' && (
        <>
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium text-emerald-700">Modul 4 · Penganggaran Tahunan (APBD)</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Renja & Dokumen Pelaksanaan Anggaran (DPA)
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Target definitif dan pagu anggaran tahunan per sub-kegiatan yang menjadi dasar Perjanjian Kinerja.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                openCreate('renja_dpa_tahunan', {
                  id_dpa: generateNextId(
                    db.renja_dpa_tahunan.map((d) => d.id_dpa),
                    'DPA-2026-',
                    2,
                  ),
                  id_subkeg_renstra: db.renstra_program_subkeg[0]?.id_subkeg_renstra ?? '',
                  tahun_anggaran: 2026,
                  target_tahunan: 100,
                  satuan: 'Orang',
                  lokasi: 'Kampus BPSDM Prov. NTT, Kota Kupang',
                  pagu_definitif_rp: 500000000,
                })
              }
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Plus className="h-4 w-4" />
              Tambah DPA Tahunan
            </button>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3">ID DPA & TA</th>
                    <th className="px-4 py-3">Sub-Kegiatan & Lokasi</th>
                    <th className="px-4 py-3 text-right">Target Tahunan</th>
                    <th className="px-4 py-3 text-right">Pagu Definitif</th>
                    <th className="px-4 py-3">Status Relasi</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {db.renja_dpa_tahunan.map((dpa) => {
                    const sub = db.renstra_program_subkeg.find((s) => s.id_subkeg_renstra === dpa.id_subkeg_renstra);
                    const rek = sub
                      ? db.ref_kode_rekening.find((k) => k.kode_rekening === sub.kode_rekening)
                      : null;
                    const hasTag = db.pokin_tagging_subkeg.some((t) => t.id_subkeg_renstra === dpa.id_subkeg_renstra);
                    const hasPk = db.pk_perjanjian_kinerja.some((pk) => pk.id_dpa === dpa.id_dpa);
                    const isOrphan = dpa.pagu_definitif_rp > 0 && (!hasTag || !hasPk);

                    return (
                      <tr key={dpa.id_dpa} className="align-top hover:bg-slate-50/70">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-mono text-xs font-semibold text-slate-900">{dpa.id_dpa}</div>
                          <div className="text-xs text-slate-500">TA {dpa.tahun_anggaran}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-slate-900">
                            {rek?.nomenklatur_kepmendagri ?? dpa.id_subkeg_renstra}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {sub?.kode_rekening} · {dpa.lokasi}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                          {formatNumberId(dpa.target_tahunan)} {dpa.satuan}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                          {formatRupiah(dpa.pagu_definitif_rp)}
                        </td>
                        <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                          {isOrphan ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Anggaran Tanpa Tuan
                            </span>
                          ) : (
                            <span className="font-semibold text-emerald-700">Terkait Pokin & PK</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            aria-label={`Edit ${dpa.id_dpa}`}
                            onClick={() => openEdit('renja_dpa_tahunan', dpa as unknown as Record<string, unknown>)}
                            className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${dpa.id_dpa}`}
                            onClick={() =>
                              requestDelete('renja_dpa_tahunan', dpa.id_dpa, 'Dokumen DPA Tahunan')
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

      {/* MODUL 5: PK & RENAKSI */}
      {section === 'modul5_pk' && (
        <>
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium text-emerald-700">Modul 5 · Kontrak Kinerja & Target Triwulan</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                Perjanjian Kinerja (PK) & Rencana Aksi
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Komitmen kinerja pimpinan yang mengikat IKU Renstra dengan pagu DPA serta pembagian target Triwulan I–IV.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setSubTab('pk')}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold ${
                    activeTab === 'pk' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Perjanjian Kinerja ({db.pk_perjanjian_kinerja.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('renaksi')}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold ${
                    activeTab === 'renaksi' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Rencana Aksi ({db.pk_rencana_aksi.length})
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  activeTab === 'pk'
                    ? openCreate('pk_perjanjian_kinerja', {
                        id_pk: generateNextId(
                          db.pk_perjanjian_kinerja.map((pk) => pk.id_pk),
                          'PK-2026-',
                          2,
                        ),
                        id_iku_opd: db.renstra_iku_opd[0]?.id_iku_opd ?? '',
                        id_dpa: db.renja_dpa_tahunan[0]?.id_dpa ?? '',
                        nip_pihak_1: db.ref_pegawai[2]?.nip ?? '',
                        nip_pihak_2: db.ref_pegawai[0]?.nip ?? '',
                        tahun: 2026,
                        target_pk_tahunan: 100,
                        pagu_anggaran_pk: 500000000,
                        status_dokumen: 'DRAFT',
                      })
                    : openCreate('pk_rencana_aksi', {
                        id_renaksi: generateNextId(
                          db.pk_rencana_aksi.map((ra) => ra.id_renaksi),
                          'RA-2026-',
                          2,
                        ),
                        id_pk: db.pk_perjanjian_kinerja[0]?.id_pk ?? '',
                        uraian_renaksi: '',
                        target_tw1: 25,
                        target_tw2: 25,
                        target_tw3: 25,
                        target_tw4: 25,
                      })
                }
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <Plus className="h-4 w-4" />
                Tambah Data
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              {activeTab === 'pk' ? (
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">ID PK & Status</th>
                      <th className="px-4 py-3">IKU & Pihak Penandatangan</th>
                      <th className="px-4 py-3 text-right">Target PK vs DPA</th>
                      <th className="px-4 py-3 text-right">Pagu PK</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {db.pk_perjanjian_kinerja.map((pk) => {
                      const dpa = db.renja_dpa_tahunan.find((d) => d.id_dpa === pk.id_dpa);
                      const p1 = db.ref_pegawai.find((p) => p.nip === pk.nip_pihak_1);
                      const p2 = db.ref_pegawai.find((p) => p.nip === pk.nip_pihak_2);
                      const isDrift = dpa && dpa.target_tahunan !== pk.target_pk_tahunan;

                      return (
                        <tr key={pk.id_pk} className="align-top hover:bg-slate-50/70">
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <div className="font-mono text-xs font-semibold text-slate-900">{pk.id_pk}</div>
                            <div className="text-xs font-medium text-emerald-700">
                              {pk.status_dokumen} · {pk.tahun}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <div className="font-mono text-slate-700">
                              {pk.id_iku_opd} · DPA {pk.id_dpa}
                            </div>
                            <div className="mt-1 text-slate-800">
                              Pihak I: <span className="font-medium">{p1?.nama ?? pk.nip_pihak_1}</span>
                            </div>
                            <div className="text-slate-500">
                              Pihak II: {p2?.nama ?? pk.nip_pihak_2}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <div className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                              PK: {pk.target_pk_tahunan} {dpa?.satuan ?? ''}
                            </div>
                            <div
                              className={`font-mono text-xs tabular-nums ${
                                isDrift ? 'font-semibold text-amber-700' : 'text-slate-500'
                              }`}
                            >
                              DPA: {dpa?.target_tahunan ?? '-'} {isDrift ? '(Target Drift!)' : '(Sinkron)'}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                            {formatRupiah(pk.pagu_anggaran_pk)}
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              aria-label={`Edit ${pk.id_pk}`}
                              onClick={() => openEdit('pk_perjanjian_kinerja', pk as unknown as Record<string, unknown>)}
                              className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Hapus ${pk.id_pk}`}
                              onClick={() =>
                              requestDelete('pk_perjanjian_kinerja', pk.id_pk, 'Perjanjian Kinerja (PK)')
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
              ) : (
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">ID & PK</th>
                      <th className="px-4 py-3">Uraian Rencana Aksi</th>
                      <th className="px-4 py-3 text-right">TW I</th>
                      <th className="px-4 py-3 text-right">TW II</th>
                      <th className="px-4 py-3 text-right">TW III</th>
                      <th className="px-4 py-3 text-right">TW IV</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {db.pk_rencana_aksi.map((ra) => (
                      <tr key={ra.id_renaksi} className="align-top hover:bg-slate-50/70">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-mono text-xs font-semibold text-slate-900">{ra.id_renaksi}</div>
                          <div className="font-mono text-xs text-slate-500">FK: {ra.id_pk}</div>
                        </td>
                        <td className="px-4 py-3.5 text-sm text-slate-800">{ra.uraian_renaksi}</td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums">{ra.target_tw1}</td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums">{ra.target_tw2}</td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums">{ra.target_tw3}</td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums">{ra.target_tw4}</td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            aria-label={`Edit ${ra.id_renaksi}`}
                            onClick={() => openEdit('pk_rencana_aksi', ra as unknown as Record<string, unknown>)}
                            className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${ra.id_renaksi}`}
                            onClick={() =>
                              requestDelete('pk_rencana_aksi', ra.id_renaksi, 'Rencana Aksi PK')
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

      <EntityModal
        isOpen={modalEntity !== null}
        mode={modalMode}
        title={modalCfg.title}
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
