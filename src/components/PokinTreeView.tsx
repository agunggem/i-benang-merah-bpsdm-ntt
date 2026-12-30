import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Link2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { EntityKey, PokinNode, PokinTaggingSubkeg } from '../domain/types';
import { generateNextId } from '../domain/validators';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { EntityModal, type ModalField } from './EntityModal';

export const PokinTreeView: React.FC = () => {
  const { db, addRecord, updateRecord, deleteRecord } = useStore();
  const [selectedPokinId, setSelectedPokinId] = useState<string>(db.pokin_node[0]?.id_pokin ?? '');
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [modalEntity, setModalEntity] = useState<'pokin' | 'tagging'>('pokin');
  const [editingPokin, setEditingPokin] = useState<PokinNode | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    entity: EntityKey;
    pkValue: string;
    label: string;
    itemName: string;
  } | null>(null);

  const rootNodes = useMemo(() => {
    const idSet = new Set(db.pokin_node.map((n) => n.id_pokin));
    return db.pokin_node.filter((n) => !n.parent_pokin_id || !idSet.has(n.parent_pokin_id));
  }, [db.pokin_node]);

  const reachableIds = useMemo(() => {
    const visited = new Set<string>();
    const queue = [...rootNodes];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (visited.has(curr.id_pokin)) continue;
      visited.add(curr.id_pokin);
      for (const child of db.pokin_node) {
        if (child.parent_pokin_id === curr.id_pokin && !visited.has(child.id_pokin)) {
          queue.push(child);
        }
      }
    }
    return visited;
  }, [db.pokin_node, rootNodes]);

  const detachedNodes = useMemo(
    () => db.pokin_node.filter((n) => !reachableIds.has(n.id_pokin)),
    [db.pokin_node, reachableIds],
  );

  const selectedNode = useMemo(
    () => db.pokin_node.find((n) => n.id_pokin === selectedPokinId) ?? db.pokin_node[0] ?? null,
    [db.pokin_node, selectedPokinId],
  );

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const getChildren = (parentId: string) =>
    db.pokin_node.filter((n) => n.parent_pokin_id === parentId);

  const getMphOwners = (pokinId: string) =>
    db.mph_matriks_peran.filter((m) => m.id_pokin === pokinId);

  const getTaggings = (pokinId: string) =>
    db.pokin_tagging_subkeg.filter((t) => t.id_pokin === pokinId);

  const pokinFields: ModalField[] = [
    {
      name: 'id_pokin',
      label: 'ID Pohon Kinerja (PK)',
      type: 'text',
      required: true,
      readOnlyOnEdit: true,
      placeholder: 'Contoh: PKN-007',
    },
    {
      name: 'level',
      label: 'Level Hirarki (1..N)',
      type: 'number',
      required: true,
    },
    {
      name: 'id_sasaran_opd',
      label: 'Sasaran OPD (Renstra BPSDM)',
      type: 'select',
      required: true,
      options: db.renstra_sasaran_opd.map((s) => ({
        value: s.id_sasaran_opd,
        label: `${s.id_sasaran_opd} — ${s.uraian_sasaran_bpsdm}`,
      })),
    },
    {
      name: 'parent_pokin_id',
      label: 'Induk Pohon Kinerja (Opsional untuk Level 1)',
      type: 'select',
      allowEmptyOption: true,
      emptyOptionLabel: '-- Root Level 1 (Tanpa Induk) --',
      options: db.pokin_node.map((p) => ({
        value: p.id_pokin,
        label: `${p.id_pokin} (Lv.${p.level}) — ${p.narasi_kondisi_csf.slice(0, 65)}`,
      })),
    },
    {
      name: 'jenis_cascading',
      label: 'Jenis Cascading (PermenPANRB 6/2022)',
      type: 'select',
      required: true,
      options: [
        { value: 'DIRECT', label: 'DIRECT (Penurunan Langsung)' },
        { value: 'NON_DIRECT', label: 'NON_DIRECT (Penurunan Tidak Langsung / Pendukung)' },
      ],
    },
    {
      name: 'narasi_kondisi_csf',
      label: 'Narasi Kondisi / Critical Success Factor (CSF)',
      type: 'textarea',
      required: true,
      placeholder: 'Uraikan kondisi kinerja ideal / outcome strategis yang ingin dicapai...',
    },
  ];

  const taggingFields: ModalField[] = [
    {
      name: 'id_tagging',
      label: 'ID Tagging (PK)',
      type: 'text',
      required: true,
      readOnlyOnEdit: true,
      placeholder: 'Contoh: TAG-005',
    },
    {
      name: 'id_pokin',
      label: 'Node Pohon Kinerja',
      type: 'select',
      required: true,
      options: db.pokin_node.map((p) => ({
        value: p.id_pokin,
        label: `${p.id_pokin} (Lv.${p.level}) — ${p.narasi_kondisi_csf.slice(0, 65)}`,
      })),
    },
    {
      name: 'id_subkeg_renstra',
      label: 'Sub-Kegiatan Renstra',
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
    {
      name: 'keterangan_dukungan',
      label: 'Keterangan Dukungan Anggaran terhadap CSF',
      type: 'textarea',
      required: true,
      placeholder: 'Jelaskan bagaimana sub-kegiatan ini mendukung pencapaian node Pokin...',
    },
  ];

  const renderTreeNode = (node: PokinNode, depth: number, trail = new Set<string>()) => {
    if (trail.has(node.id_pokin)) return null;
    const nextTrail = new Set(trail);
    nextTrail.add(node.id_pokin);
    const children = getChildren(node.id_pokin).filter((c) => !nextTrail.has(c.id_pokin));
    const isCollapsed = Boolean(collapsedIds[node.id_pokin]);
    const owners = getMphOwners(node.id_pokin);
    const taggings = getTaggings(node.id_pokin);
    const isSelected = selectedNode?.id_pokin === node.id_pokin;
    const isOrphan = owners.length === 0;

    return (
      <div key={node.id_pokin} className={depth > 0 ? 'pokin-tree-branch' : 'mt-4 first:mt-0'}>
        <div
          className={`rounded-lg border p-3.5 transition-colors ${
            isSelected
              ? 'border-emerald-700 bg-emerald-50/50'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {children.length > 0 ? (
              <button
                type="button"
                onClick={() => toggleCollapse(node.id_pokin)}
                aria-label={isCollapsed ? `Buka cabang ${node.id_pokin}` : `Tutup cabang ${node.id_pokin}`}
                className="mt-0.5 rounded p-0.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
              >
                {isCollapsed ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>
            ) : (
              <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300 ml-1.5" />
            )}

            <button
              type="button"
              onClick={() => setSelectedPokinId(node.id_pokin)}
              className="min-w-0 flex-1 text-left"
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                <span className="font-mono font-semibold text-slate-900">{node.id_pokin}</span>
                <span aria-hidden="true">·</span>
                <span>Level {node.level}</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-emerald-700">{node.jenis_cascading}</span>
                <span aria-hidden="true">·</span>
                <span>{taggings.length} Sub-Keg</span>
                <span aria-hidden="true">·</span>
                <span className={isOrphan ? 'font-semibold text-red-700' : 'text-slate-600'}>
                  {isOrphan ? 'Tanpa Pengawal MPH' : `${owners.length} Pengawal MPH`}
                </span>
              </div>
              <p className="mt-1 text-sm font-medium leading-snug text-slate-900">
                {node.narasi_kondisi_csf}
              </p>
            </button>
          </div>
        </div>

        {children.length > 0 && !isCollapsed && (
          <div className="ml-6 pl-5">
            {children.map((child) => renderTreeNode(child, depth + 1, nextTrail))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            Modul 3 · Cascading Pohon Kinerja & Tagging Sub-Kegiatan
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Pohon Kinerja (Pokin) BPSDM Provinsi NTT
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Visualisasi hierarkis Critical Success Factor (CSF) lintas level serta keterkaitannya
            dengan Sub-Kegiatan Renstra dan pengampu Matriks Peran Hasil (MPH).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setModalEntity('tagging');
              setEditingPokin(null);
              setModalMode('create');
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Link2 className="h-4 w-4" />
            Tambah Tagging Sub-Keg
          </button>
          <button
            type="button"
            onClick={() => {
              setModalEntity('pokin');
              setEditingPokin(null);
              setModalMode('create');
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" />
            Tambah Node Pokin
          </button>
        </div>
      </div>

      {/* Interactive Tree + Inspector Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Hierarchical Tree */}
        <div className="rounded-lg border border-slate-200 bg-white p-5 xl:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Struktur Hierarkis Pohon Kinerja ({db.pokin_node.length} Node)
            </h2>
            <span className="text-xs text-slate-500">Klik node untuk inspeksi & edit</span>
          </div>

          {rootNodes.length === 0 && detachedNodes.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Belum ada node Pohon Kinerja. Klik &ldquo;Tambah Node Pokin&rdquo; untuk memulai.
            </p>
          ) : (
            <div>
              {rootNodes.map((root) => renderTreeNode(root, 0))}
              {detachedNodes.map((node) => renderTreeNode(node, 0))}
            </div>
          )}
        </div>

        {/* Right: Node Detail & Tagging Inspector */}
        <div className="xl:col-span-5">
          {selectedNode ? (
            <div className="space-y-5 rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <div className="font-mono text-xs font-semibold text-emerald-700">
                    {selectedNode.id_pokin} · Level {selectedNode.level} ·{' '}
                    {selectedNode.jenis_cascading}
                  </div>
                  <h2 className="mt-1 text-base font-bold text-slate-900">
                    {selectedNode.narasi_kondisi_csf}
                  </h2>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setModalEntity('pokin');
                      setEditingPokin(selectedNode);
                      setModalMode('edit');
                    }}
                    aria-label={`Edit ${selectedNode.id_pokin}`}
                    className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingDelete({
                        entity: 'pokin_node',
                        pkValue: selectedNode.id_pokin,
                        label: 'Node Pohon Kinerja (pokin_node)',
                        itemName: selectedNode.id_pokin,
                      })
                    }
                    aria-label={`Hapus ${selectedNode.id_pokin}`}
                    className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Orphan Warning */}
              {getMphOwners(selectedNode.id_pokin).length === 0 && (
                <div className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3.5 text-xs text-red-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  <div>
                    <p className="font-semibold">Peringatan Audit: Pokin Tanpa Pengawal</p>
                    <p className="mt-0.5 text-red-800">
                      Node ini belum diturunkan ke pegawai manapun di Modul 6 (Matriks Peran Hasil).
                    </p>
                  </div>
                </div>
              )}

              {/* Pengawal di MPH */}
              <div>
                <h3 className="text-xs font-semibold text-slate-700">
                  Pengawal di Matriks Peran Hasil ({getMphOwners(selectedNode.id_pokin).length})
                </h3>
                {getMphOwners(selectedNode.id_pokin).length === 0 ? (
                  <p className="mt-1.5 text-xs text-slate-500">Belum ada pengampu MPH.</p>
                ) : (
                  <ul className="mt-2 space-y-2 text-xs">
                    {getMphOwners(selectedNode.id_pokin).map((m) => {
                      const peg = db.ref_pegawai.find((p) => p.nip === m.nip);
                      return (
                        <li key={m.id_rhk_mph} className="rounded border border-slate-200 p-2.5">
                          <div className="font-semibold text-slate-900">
                            {peg?.nama ?? m.nip} · <span className="font-mono">{m.id_rhk_mph}</span>
                          </div>
                          <div className="mt-0.5 text-slate-600">{m.narasi_rhk_intermediasi}</div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Tagging Sub-Kegiatan */}
              <div className="border-t border-slate-200 pt-4">
                <h3 className="text-xs font-semibold text-slate-700">
                  Tagging Sub-Kegiatan Renstra ({getTaggings(selectedNode.id_pokin).length})
                </h3>
                {getTaggings(selectedNode.id_pokin).length === 0 ? (
                  <p className="mt-1.5 text-xs text-slate-500">
                    Belum ada sub-kegiatan anggaran yang di-tagging ke node ini.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2 text-xs">
                    {getTaggings(selectedNode.id_pokin).map((tag) => {
                      const sub = db.renstra_program_subkeg.find(
                        (s) => s.id_subkeg_renstra === tag.id_subkeg_renstra,
                      );
                      const rek = sub
                        ? db.ref_kode_rekening.find((k) => k.kode_rekening === sub.kode_rekening)
                        : null;
                      return (
                        <li
                          key={tag.id_tagging}
                          className="flex items-start justify-between gap-2 rounded border border-slate-200 p-2.5"
                        >
                          <div>
                            <div className="font-mono font-semibold text-slate-800">
                              {tag.id_tagging} · {sub?.kode_rekening ?? tag.id_subkeg_renstra}
                            </div>
                            <div className="mt-0.5 font-medium text-slate-900">
                              {rek?.nomenklatur_kepmendagri ?? tag.id_subkeg_renstra}
                            </div>
                            <div className="mt-0.5 text-slate-500">{tag.keterangan_dukungan}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingDelete({
                                entity: 'pokin_tagging_subkeg',
                                pkValue: tag.id_tagging,
                                label: 'Tagging Sub-Kegiatan (pokin_tagging_subkeg)',
                                itemName: tag.id_tagging,
                              })
                            }
                            aria-label={`Hapus tagging ${tag.id_tagging}`}
                            className="shrink-0 rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Modal Create / Edit */}
      <EntityModal
        isOpen={modalMode !== null}
        mode={modalMode === 'edit' ? 'edit' : 'create'}
        title={
          modalEntity === 'pokin'
            ? modalMode === 'edit'
              ? `Edit Node Pohon Kinerja (${editingPokin?.id_pokin})`
              : 'Tambah Node Pohon Kinerja Baru'
            : 'Tambah Tagging Sub-Kegiatan ke Pohon Kinerja'
        }
        subtitle="Validasi Primary Key dan Foreign Key diterapkan otomatis."
        fields={modalEntity === 'pokin' ? pokinFields : taggingFields}
        initialValues={
          modalEntity === 'pokin'
            ? editingPokin
              ? { ...editingPokin }
              : {
                  id_pokin: generateNextId(
                    db.pokin_node.map((p) => p.id_pokin),
                    'PKN-',
                    3,
                  ),
                  id_sasaran_opd: db.renstra_sasaran_opd[0]?.id_sasaran_opd ?? '',
                  parent_pokin_id: selectedNode?.id_pokin ?? '',
                  level: selectedNode ? selectedNode.level + 1 : 1,
                  jenis_cascading: 'DIRECT',
                  narasi_kondisi_csf: '',
                }
            : {
                id_tagging: generateNextId(
                  db.pokin_tagging_subkeg.map((t) => t.id_tagging),
                  'TAG-',
                  3,
                ),
                id_pokin: selectedNode?.id_pokin ?? '',
                id_subkeg_renstra: '',
                keterangan_dukungan: '',
              }
        }
        onClose={() => setModalMode(null)}
        onSubmit={(values) => {
          if (modalEntity === 'pokin') {
            const payload: PokinNode = {
              id_pokin: String(values.id_pokin ?? ''),
              id_sasaran_opd: String(values.id_sasaran_opd ?? ''),
              parent_pokin_id: values.parent_pokin_id ? String(values.parent_pokin_id) : null,
              level: Number(values.level ?? 1),
              narasi_kondisi_csf: String(values.narasi_kondisi_csf ?? ''),
              jenis_cascading: (values.jenis_cascading as PokinNode['jenis_cascading']) || 'DIRECT',
            };
            return modalMode === 'edit' && editingPokin
              ? updateRecord('pokin_node', editingPokin.id_pokin, payload)
              : addRecord('pokin_node', payload);
          } else {
            const payload: PokinTaggingSubkeg = {
              id_tagging: String(values.id_tagging ?? ''),
              id_pokin: String(values.id_pokin ?? ''),
              id_subkeg_renstra: String(values.id_subkeg_renstra ?? ''),
              keterangan_dukungan: String(values.keterangan_dukungan ?? ''),
            };
            return addRecord('pokin_tagging_subkeg', payload);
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
