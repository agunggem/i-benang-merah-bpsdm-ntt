import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { EntityKey, RefKodeRekening, RefPegawai } from '../domain/types';
import { generateNextId } from '../domain/validators';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { EntityModal, type ModalField } from './EntityModal';

type MasterTab = 'pegawai' | 'rekening';

export const MasterDataView: React.FC = () => {
  const { db, addRecord, updateRecord, deleteRecord } = useStore();
  const [tab, setTab] = useState<MasterTab>('pegawai');
  const [query, setQuery] = useState('');
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingPegawai, setEditingPegawai] = useState<RefPegawai | null>(null);
  const [editingRekening, setEditingRekening] = useState<RefKodeRekening | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    entity: EntityKey;
    pkValue: string;
    label: string;
    itemName: string;
  } | null>(null);

  const filteredPegawai = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return db.ref_pegawai;
    return db.ref_pegawai.filter(
      (p) =>
        p.nip.toLowerCase().includes(q) ||
        p.nama.toLowerCase().includes(q) ||
        p.nama_jabatan.toLowerCase().includes(q) ||
        p.unit_kerja.toLowerCase().includes(q),
    );
  }, [db.ref_pegawai, query]);

  const filteredRekening = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return db.ref_kode_rekening;
    return db.ref_kode_rekening.filter(
      (r) =>
        r.kode_rekening.toLowerCase().includes(q) ||
        r.jenis.toLowerCase().includes(q) ||
        r.nomenklatur_kepmendagri.toLowerCase().includes(q),
    );
  }, [db.ref_kode_rekening, query]);

  const pegawaiFields: ModalField[] = [
    {
      name: 'nip',
      label: 'NIP (Primary Key)',
      type: 'text',
      required: true,
      readOnlyOnEdit: true,
      placeholder: '18 digit NIP ASN',
    },
    { name: 'id_jabatan', label: 'ID Jabatan', type: 'text', required: true, placeholder: 'JBT-010' },
    { name: 'nama', label: 'Nama Lengkap & Gelar', type: 'text', required: true },
    { name: 'nama_jabatan', label: 'Nama Jabatan', type: 'text', required: true },
    { name: 'unit_kerja', label: 'Unit Kerja / Bidang', type: 'text', required: true },
    {
      name: 'atasan_langsung_nip',
      label: 'Atasan Langsung (FK ref_pegawai)',
      type: 'select',
      allowEmptyOption: true,
      emptyOptionLabel: '-- Tidak Ada (Pimpinan Tertinggi OPD) --',
      options: db.ref_pegawai.map((p) => ({
        value: p.nip,
        label: `${p.nama} (${p.nama_jabatan})`,
      })),
    },
  ];

  const rekeningFields: ModalField[] = [
    {
      name: 'kode_rekening',
      label: 'Kode Rekening Kepmendagri (PK)',
      type: 'text',
      required: true,
      readOnlyOnEdit: true,
      placeholder: 'Contoh: 5.04.02.1.02.0008',
    },
    {
      name: 'jenis',
      label: 'Jenis Klasifikasi',
      type: 'select',
      required: true,
      options: [
        { value: 'PROGRAM', label: 'PROGRAM' },
        { value: 'KEGIATAN', label: 'KEGIATAN' },
        { value: 'SUBKEGIATAN', label: 'SUBKEGIATAN' },
      ],
    },
    {
      name: 'nomenklatur_kepmendagri',
      label: 'Nomenklatur Resmi Kepmendagri 050-5889',
      type: 'textarea',
      required: true,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            Referensi Induk · Entitas 1 & 2 ERD
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Master Data Pegawai & Kode Rekening
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Data referensi struktur kepegawaian BPSDM Provinsi NTT dan klasifikasi kode rekening
            belanja Kepmendagri.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setTab('pegawai');
                setQuery('');
              }}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'pegawai'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pegawai ({db.ref_pegawai.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('rekening');
                setQuery('');
              }}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'rekening'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kode Rekening ({db.ref_kode_rekening.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingPegawai(null);
              setEditingRekening(null);
              setModalMode('create');
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" />
            {tab === 'pegawai' ? 'Tambah Pegawai' : 'Tambah Kode Rekening'}
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            tab === 'pegawai'
              ? 'Cari NIP, nama, jabatan, atau bidang...'
              : 'Cari kode rekening atau nomenklatur Kepmendagri...'
          }
          aria-label="Cari data master"
          className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          {tab === 'pegawai' ? (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3">NIP</th>
                  <th className="px-4 py-3">Nama & Jabatan</th>
                  <th className="px-4 py-3">Unit Kerja</th>
                  <th className="px-4 py-3">Atasan Langsung</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPegawai.map((p) => {
                  const atasan = db.ref_pegawai.find((a) => a.nip === p.atasan_langsung_nip);
                  return (
                    <tr key={p.nip} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {p.nip}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{p.nama}</div>
                        <div className="text-xs text-slate-500">
                          {p.id_jabatan} · {p.nama_jabatan}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">{p.unit_kerja}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {atasan ? atasan.nama : 'Pimpinan Tertinggi OPD'}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          aria-label={`Edit pegawai ${p.nama}`}
                          onClick={() => {
                            setEditingPegawai(p);
                            setModalMode('edit');
                          }}
                          className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus pegawai ${p.nama}`}
                          onClick={() =>
                            setPendingDelete({
                              entity: 'ref_pegawai',
                              pkValue: p.nip,
                              label: 'Pegawai (ref_pegawai)',
                              itemName: `${p.nama} (${p.nip})`,
                            })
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
                  <th className="px-4 py-3">Kode Rekening</th>
                  <th className="px-4 py-3">Jenis</th>
                  <th className="px-4 py-3">Nomenklatur Kepmendagri</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRekening.map((r) => (
                  <tr key={r.kode_rekening} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
                      {r.kode_rekening}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-emerald-700 whitespace-nowrap">
                      {r.jenis}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-800">{r.nomenklatur_kepmendagri}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        aria-label={`Edit rekening ${r.kode_rekening}`}
                        onClick={() => {
                          setEditingRekening(r);
                          setModalMode('edit');
                        }}
                        className="mr-1 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus rekening ${r.kode_rekening}`}
                        onClick={() =>
                          setPendingDelete({
                            entity: 'ref_kode_rekening',
                            pkValue: r.kode_rekening,
                            label: 'Kode Rekening (ref_kode_rekening)',
                            itemName: r.kode_rekening,
                          })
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

      <EntityModal
        isOpen={modalMode !== null}
        mode={modalMode === 'edit' ? 'edit' : 'create'}
        title={
          tab === 'pegawai'
            ? modalMode === 'edit'
              ? 'Edit Data Pegawai'
              : 'Tambah Pegawai Baru'
            : modalMode === 'edit'
              ? 'Edit Kode Rekening'
              : 'Tambah Kode Rekening Baru'
        }
        fields={tab === 'pegawai' ? pegawaiFields : rekeningFields}
        initialValues={
          tab === 'pegawai'
            ? editingPegawai
              ? { ...editingPegawai }
              : {
                  nip: '',
                  nama: '',
                  id_jabatan: generateNextId(
                    db.ref_pegawai.map((p) => p.id_jabatan),
                    'JBT-',
                    3,
                  ),
                  nama_jabatan: '',
                  unit_kerja: 'BPSDM Provinsi NTT',
                  atasan_langsung_nip: db.ref_pegawai[0]?.nip ?? '',
                }
            : editingRekening
              ? { ...editingRekening }
              : {
                  kode_rekening: '',
                  jenis: 'SUBKEGIATAN',
                  nomenklatur_kepmendagri: '',
                }
        }
        onClose={() => setModalMode(null)}
        onSubmit={(values) => {
          if (tab === 'pegawai') {
            const payload: RefPegawai = {
              nip: String(values.nip ?? ''),
              nama: String(values.nama ?? ''),
              id_jabatan: String(values.id_jabatan ?? ''),
              nama_jabatan: String(values.nama_jabatan ?? ''),
              unit_kerja: String(values.unit_kerja ?? ''),
              atasan_langsung_nip: values.atasan_langsung_nip
                ? String(values.atasan_langsung_nip)
                : null,
            };
            return modalMode === 'edit' && editingPegawai
              ? updateRecord('ref_pegawai', editingPegawai.nip, payload)
              : addRecord('ref_pegawai', payload);
          } else {
            const payload: RefKodeRekening = {
              kode_rekening: String(values.kode_rekening ?? ''),
              jenis: (values.jenis as RefKodeRekening['jenis']) || 'SUBKEGIATAN',
              nomenklatur_kepmendagri: String(values.nomenklatur_kepmendagri ?? ''),
            };
            return modalMode === 'edit' && editingRekening
              ? updateRecord('ref_kode_rekening', editingRekening.kode_rekening, payload)
              : addRecord('ref_kode_rekening', payload);
          }
        }}
      />
      <ConfirmDeleteModal
        isOpen={pendingDelete !== null}
        entityLabel={pendingDelete?.label ?? ''}
        itemName={pendingDelete?.itemName ?? ''}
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
