import type { DatabaseState, EntityKey, ValidationResult } from './types';

export const PRIMARY_KEY_FIELD: Record<EntityKey, string> = {
  ref_pegawai: 'nip',
  ref_kode_rekening: 'kode_rekening',
  rpjmd_sasaran_daerah: 'id_sasaran_daerah',
  rpjmd_iku_daerah: 'id_iku_daerah',
  renstra_sasaran_opd: 'id_sasaran_opd',
  renstra_iku_opd: 'id_iku_opd',
  renstra_program_subkeg: 'id_subkeg_renstra',
  pokin_node: 'id_pokin',
  pokin_tagging_subkeg: 'id_tagging',
  renja_dpa_tahunan: 'id_dpa',
  pk_perjanjian_kinerja: 'id_pk',
  pk_rencana_aksi: 'id_renaksi',
  mph_matriks_peran: 'id_rhk_mph',
  skp_tahunan: 'id_skp',
  skp_rhk_indikator: 'id_iki',
  skp_perilaku_kerja: 'id_perilaku',
  realisasi_dialog_tw: 'id_realisasi',
  evaluasi_pegawai: 'id_evaluasi',
  lkjip_capaian_opd: 'id_lkjip',
};

export function generateNextId(
  existingIds: string[],
  prefix: string,
  padLength: number,
): string {
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`^${escaped}(\\d+)$`);
  let maxNum = 0;
  for (const id of existingIds) {
    const match = pattern.exec(String(id).trim());
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isFinite(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  const existingSet = new Set(existingIds);
  let nextNum = maxNum + 1;
  let candidate = `${prefix}${String(nextNum).padStart(padLength, '0')}`;
  while (existingSet.has(candidate)) {
    nextNum += 1;
    candidate = `${prefix}${String(nextNum).padStart(padLength, '0')}`;
  }
  return candidate;
}

interface FkRule {
  field: string;
  targetTable: EntityKey;
  targetField: string;
  required: boolean;
  label: string;
}

export const FOREIGN_KEY_RULES: Record<EntityKey, FkRule[]> = {
  ref_pegawai: [
    {
      field: 'atasan_langsung_nip',
      targetTable: 'ref_pegawai',
      targetField: 'nip',
      required: false,
      label: 'NIP Atasan Langsung',
    },
  ],
  ref_kode_rekening: [],
  rpjmd_sasaran_daerah: [],
  rpjmd_iku_daerah: [
    {
      field: 'id_sasaran_daerah',
      targetTable: 'rpjmd_sasaran_daerah',
      targetField: 'id_sasaran_daerah',
      required: true,
      label: 'Sasaran Daerah (RPJMD)',
    },
  ],
  renstra_sasaran_opd: [
    {
      field: 'id_sasaran_daerah',
      targetTable: 'rpjmd_sasaran_daerah',
      targetField: 'id_sasaran_daerah',
      required: true,
      label: 'Sasaran Daerah (RPJMD)',
    },
  ],
  renstra_iku_opd: [
    {
      field: 'id_sasaran_opd',
      targetTable: 'renstra_sasaran_opd',
      targetField: 'id_sasaran_opd',
      required: true,
      label: 'Sasaran OPD (Renstra)',
    },
  ],
  renstra_program_subkeg: [
    {
      field: 'id_sasaran_opd',
      targetTable: 'renstra_sasaran_opd',
      targetField: 'id_sasaran_opd',
      required: true,
      label: 'Sasaran OPD (Renstra)',
    },
    {
      field: 'kode_rekening',
      targetTable: 'ref_kode_rekening',
      targetField: 'kode_rekening',
      required: true,
      label: 'Kode Rekening Kepmendagri',
    },
  ],
  pokin_node: [
    {
      field: 'id_sasaran_opd',
      targetTable: 'renstra_sasaran_opd',
      targetField: 'id_sasaran_opd',
      required: true,
      label: 'Sasaran OPD (Renstra)',
    },
    {
      field: 'parent_pokin_id',
      targetTable: 'pokin_node',
      targetField: 'id_pokin',
      required: false,
      label: 'Induk Pohon Kinerja',
    },
  ],
  pokin_tagging_subkeg: [
    {
      field: 'id_pokin',
      targetTable: 'pokin_node',
      targetField: 'id_pokin',
      required: true,
      label: 'Node Pohon Kinerja',
    },
    {
      field: 'id_subkeg_renstra',
      targetTable: 'renstra_program_subkeg',
      targetField: 'id_subkeg_renstra',
      required: true,
      label: 'Sub-Kegiatan Renstra',
    },
  ],
  renja_dpa_tahunan: [
    {
      field: 'id_subkeg_renstra',
      targetTable: 'renstra_program_subkeg',
      targetField: 'id_subkeg_renstra',
      required: true,
      label: 'Sub-Kegiatan Renstra',
    },
  ],
  pk_perjanjian_kinerja: [
    {
      field: 'id_iku_opd',
      targetTable: 'renstra_iku_opd',
      targetField: 'id_iku_opd',
      required: true,
      label: 'IKU Kepala BPSDM (Renstra)',
    },
    {
      field: 'id_dpa',
      targetTable: 'renja_dpa_tahunan',
      targetField: 'id_dpa',
      required: true,
      label: 'Dokumen DPA Tahunan',
    },
    {
      field: 'nip_pihak_1',
      targetTable: 'ref_pegawai',
      targetField: 'nip',
      required: true,
      label: 'Pihak Pertama (Pengampu)',
    },
    {
      field: 'nip_pihak_2',
      targetTable: 'ref_pegawai',
      targetField: 'nip',
      required: true,
      label: 'Pihak Kedua (Atasan)',
    },
  ],
  pk_rencana_aksi: [
    {
      field: 'id_pk',
      targetTable: 'pk_perjanjian_kinerja',
      targetField: 'id_pk',
      required: true,
      label: 'Perjanjian Kinerja (PK)',
    },
  ],
  mph_matriks_peran: [
    {
      field: 'id_pokin',
      targetTable: 'pokin_node',
      targetField: 'id_pokin',
      required: true,
      label: 'Node Pohon Kinerja (Kunci 1 Wajib)',
    },
    {
      field: 'id_pk',
      targetTable: 'pk_perjanjian_kinerja',
      targetField: 'id_pk',
      required: true,
      label: 'Perjanjian Kinerja (Kunci 1 Wajib)',
    },
    {
      field: 'nip',
      targetTable: 'ref_pegawai',
      targetField: 'nip',
      required: true,
      label: 'Pegawai Pengampu',
    },
    {
      field: 'parent_rhk_id',
      targetTable: 'mph_matriks_peran',
      targetField: 'id_rhk_mph',
      required: false,
      label: 'RHK Induk (Atasan)',
    },
  ],
  skp_tahunan: [
    {
      field: 'nip',
      targetTable: 'ref_pegawai',
      targetField: 'nip',
      required: true,
      label: 'Pegawai Yang Dinilai',
    },
    {
      field: 'nip_penilai',
      targetTable: 'ref_pegawai',
      targetField: 'nip',
      required: true,
      label: 'Pejabat Penilai Kinerja',
    },
  ],
  skp_rhk_indikator: [
    {
      field: 'id_skp',
      targetTable: 'skp_tahunan',
      targetField: 'id_skp',
      required: true,
      label: 'Dokumen SKP Tahunan',
    },
    {
      field: 'id_rhk_mph',
      targetTable: 'mph_matriks_peran',
      targetField: 'id_rhk_mph',
      required: true,
      label: 'RHK Matriks Peran Hasil (Kunci 1 Wajib)',
    },
  ],
  skp_perilaku_kerja: [
    {
      field: 'id_skp',
      targetTable: 'skp_tahunan',
      targetField: 'id_skp',
      required: true,
      label: 'Dokumen SKP Tahunan',
    },
  ],
  realisasi_dialog_tw: [
    {
      field: 'id_iki',
      targetTable: 'skp_rhk_indikator',
      targetField: 'id_iki',
      required: true,
      label: 'Indikator Kinerja Individu (IKI)',
    },
    {
      field: 'id_renaksi',
      targetTable: 'pk_rencana_aksi',
      targetField: 'id_renaksi',
      required: true,
      label: 'Rencana Aksi PK',
    },
    {
      field: 'nip',
      targetTable: 'ref_pegawai',
      targetField: 'nip',
      required: true,
      label: 'Pegawai Pelapor',
    },
  ],
  evaluasi_pegawai: [
    {
      field: 'id_skp',
      targetTable: 'skp_tahunan',
      targetField: 'id_skp',
      required: true,
      label: 'Dokumen SKP Tahunan',
    },
  ],
  lkjip_capaian_opd: [
    {
      field: 'id_iku_opd',
      targetTable: 'renstra_iku_opd',
      targetField: 'id_iku_opd',
      required: true,
      label: 'IKU Kepala BPSDM',
    },
    {
      field: 'id_pk',
      targetTable: 'pk_perjanjian_kinerja',
      targetField: 'id_pk',
      required: true,
      label: 'Perjanjian Kinerja (PK)',
    },
  ],
};

interface FieldValidationSpec {
  requiredStrings?: Array<[string, string]>;
  optionalStrings?: Array<[string, string]>;
  numbers?: Array<{ field: string; label: string; min?: number; max?: number; integer?: boolean; exclusiveMin?: boolean }>;
  enums?: Array<{ field: string; label: string; values: readonly string[] }>;
}

const FIELD_SPECS: Record<EntityKey, FieldValidationSpec> = {
  ref_pegawai: {
    requiredStrings: [
      ['nama', 'Nama Lengkap'],
      ['id_jabatan', 'ID Jabatan'],
      ['nama_jabatan', 'Nama Jabatan'],
      ['unit_kerja', 'Unit Kerja'],
    ],
  },
  ref_kode_rekening: {
    requiredStrings: [['nomenklatur_kepmendagri', 'Nomenklatur Kepmendagri']],
    enums: [{ field: 'jenis', label: 'Jenis Rekening', values: ['PROGRAM', 'KEGIATAN', 'SUBKEGIATAN'] }],
  },
  rpjmd_sasaran_daerah: {
    requiredStrings: [
      ['periode_tahun', 'Periode Tahun'],
      ['visi_misi', 'Visi & Misi'],
      ['uraian_sasaran', 'Uraian Sasaran Daerah'],
    ],
  },
  rpjmd_iku_daerah: {
    requiredStrings: [
      ['indikator_iku', 'Indikator IKU Daerah'],
      ['formula', 'Formula Perhitungan'],
      ['satuan', 'Satuan'],
    ],
    numbers: [{ field: 'target_5_tahun', label: 'Target 5 Tahun', min: 0, exclusiveMin: true }],
  },
  renstra_sasaran_opd: {
    requiredStrings: [
      ['uraian_tujuan', 'Uraian Tujuan BPSDM'],
      ['uraian_sasaran_bpsdm', 'Uraian Sasaran BPSDM'],
    ],
  },
  renstra_iku_opd: {
    requiredStrings: [
      ['nama_iku_kaban', 'Nama IKU Kepala BPSDM'],
      ['formula', 'Formula Pengukuran'],
      ['satuan', 'Satuan'],
    ],
    numbers: [{ field: 'target_5_tahun', label: 'Target 5 Tahun', min: 0, exclusiveMin: true }],
  },
  renstra_program_subkeg: {
    numbers: [
      { field: 'pagu_indikatif_5th', label: 'Pagu Indikatif 5 Tahun', min: 0 },
      { field: 'target_indikatif_5th', label: 'Target Indikatif 5 Tahun', min: 0 },
    ],
  },
  pokin_node: {
    requiredStrings: [['narasi_kondisi_csf', 'Narasi Kondisi / CSF']],
    numbers: [{ field: 'level', label: 'Level Hirarki', min: 1, integer: true }],
    enums: [{ field: 'jenis_cascading', label: 'Jenis Cascading', values: ['DIRECT', 'NON_DIRECT'] }],
  },
  pokin_tagging_subkeg: {
    requiredStrings: [['keterangan_dukungan', 'Keterangan Dukungan']],
  },
  renja_dpa_tahunan: {
    requiredStrings: [
      ['satuan', 'Satuan'],
      ['lokasi', 'Lokasi Pelaksanaan'],
    ],
    numbers: [
      { field: 'tahun_anggaran', label: 'Tahun Anggaran', min: 2000, max: 2100, integer: true },
      { field: 'target_tahunan', label: 'Target Tahunan DPA', min: 0 },
      { field: 'pagu_definitif_rp', label: 'Pagu Definitif (Rp)', min: 0 },
    ],
  },
  pk_perjanjian_kinerja: {
    numbers: [
      { field: 'tahun', label: 'Tahun', min: 2000, max: 2100, integer: true },
      { field: 'target_pk_tahunan', label: 'Target PK Tahunan', min: 0 },
      { field: 'pagu_anggaran_pk', label: 'Pagu Anggaran PK', min: 0 },
    ],
    enums: [{ field: 'status_dokumen', label: 'Status Dokumen', values: ['DRAFT', 'DISETUJUI', 'REVISI'] }],
  },
  pk_rencana_aksi: {
    requiredStrings: [['uraian_renaksi', 'Uraian Rencana Aksi']],
    numbers: [
      { field: 'target_tw1', label: 'Target TW I', min: 0 },
      { field: 'target_tw2', label: 'Target TW II', min: 0 },
      { field: 'target_tw3', label: 'Target TW III', min: 0 },
      { field: 'target_tw4', label: 'Target TW IV', min: 0 },
    ],
  },
  mph_matriks_peran: {
    requiredStrings: [
      ['peran_tim', 'Peran Tim'],
      ['narasi_rhk_intermediasi', 'Narasi RHK Intermediasi'],
    ],
  },
  skp_tahunan: {
    requiredStrings: [
      ['periode_awal', 'Periode Awal'],
      ['periode_akhir', 'Periode Akhir'],
    ],
    numbers: [{ field: 'tahun', label: 'Tahun', min: 2000, max: 2100, integer: true }],
    enums: [
      { field: 'status_persetujuan', label: 'Status Persetujuan', values: ['DRAFT', 'DIAJUKAN', 'DISETUJUI'] },
    ],
  },
  skp_rhk_indikator: {
    requiredStrings: [
      ['narasi_iki', 'Narasi IKI'],
      ['satuan', 'Satuan'],
      ['ekspektasi_perilaku', 'Ekspektasi Perilaku'],
    ],
    numbers: [{ field: 'target_individu', label: 'Target Individu', min: 0, exclusiveMin: true }],
    enums: [
      { field: 'jenis_rhk', label: 'Jenis RHK', values: ['UTAMA', 'TAMBAHAN'] },
      { field: 'aspek', label: 'Aspek Indikator', values: ['KUANTITAS', 'KUALITAS', 'WAKTU'] },
    ],
  },
  skp_perilaku_kerja: {
    requiredStrings: [
      ['nilai_berakhlak', 'Core Value BerAKHLAK'],
      ['ekspektasi_khusus', 'Ekspektasi Khusus'],
    ],
  },
  realisasi_dialog_tw: {
    requiredStrings: [['tanggal_dialog', 'Tanggal Dialog']],
    optionalStrings: [
      ['url_bukti_dukung', 'URL Bukti Dukung'],
      ['umpan_balik_atasan', 'Umpan Balik Atasan'],
    ],
    numbers: [
      { field: 'triwulan', label: 'Triwulan', min: 1, max: 4, integer: true },
      { field: 'angka_realisasi', label: 'Angka Realisasi', min: 0 },
    ],
  },
  evaluasi_pegawai: {
    numbers: [{ field: 'persen_capaian', label: 'Persen Capaian', min: 0 }],
    enums: [
      {
        field: 'rating_hasil_kerja',
        label: 'Rating Hasil Kerja',
        values: ['DI_ATAS_EKSPEKTASI', 'SESUAI_EKSPEKTASI', 'DI_BAWAH_EKSPEKTASI'],
      },
      {
        field: 'rating_perilaku',
        label: 'Rating Perilaku',
        values: ['DI_ATAS_EKSPEKTASI', 'SESUAI_EKSPEKTASI', 'DI_BAWAH_EKSPEKTASI'],
      },
      {
        field: 'predikat_kinerja',
        label: 'Predikat Kinerja',
        values: ['SANGAT_BAIK', 'BAIK', 'BUTUH_PERBAIKAN', 'KURANG', 'SANGAT_KURANG'],
      },
    ],
  },
  lkjip_capaian_opd: {
    requiredStrings: [['analisis_faktor', 'Analisis Faktor']],
    numbers: [
      { field: 'tahun', label: 'Tahun', min: 2000, max: 2100, integer: true },
      { field: 'realisasi_iku_opd', label: 'Realisasi IKU OPD', min: 0 },
      { field: 'persen_capaian_iku', label: 'Persen Capaian IKU', min: 0 },
    ],
  },
};

function hasHierarchyCycle(
  rows: Array<Record<string, unknown>>,
  pkField: string,
  parentField: string,
  nodePk: string,
  proposedParentPk: string,
): boolean {
  if (!proposedParentPk) return false;
  if (proposedParentPk === nodePk) return true;

  const parentMap = new Map<string, string | null>();
  for (const row of rows) {
    const id = String(row[pkField] ?? '').trim();
    const p = row[parentField];
    parentMap.set(id, p === null || p === undefined || String(p).trim() === '' ? null : String(p).trim());
  }
  parentMap.set(nodePk, proposedParentPk);

  const visited = new Set<string>([nodePk]);
  let cursor: string | null = proposedParentPk;
  while (cursor) {
    if (visited.has(cursor)) return true;
    visited.add(cursor);
    cursor = parentMap.get(cursor) ?? null;
  }
  return false;
}

export function validateRecord(
  db: DatabaseState,
  entity: EntityKey,
  record: Record<string, unknown>,
  mode: 'create' | 'update',
): ValidationResult {
  const errors: string[] = [];
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return { valid: false, errors: [`Data baris pada tabel ${entity} tidak valid.`] };
  }

  const pkField = PRIMARY_KEY_FIELD[entity];
  const rawPk = record[pkField];
  const pkVal = typeof rawPk === 'string' ? rawPk.trim() : '';

  if (!pkVal) {
    errors.push(`Primary Key (${pkField}) wajib diisi dan tidak boleh kosong.`);
  }

  const existingList = (db[entity] ?? []) as unknown as Array<Record<string, unknown>>;
  if (mode === 'create' && pkVal) {
    const duplicate = existingList.some((item) => String(item[pkField]) === pkVal);
    if (duplicate) {
      errors.push(`Primary Key "${pkVal}" sudah terdaftar pada tabel ${entity}.`);
    }
  }

  // Required string, optional string type, numeric bounds, and enum checks
  const spec = FIELD_SPECS[entity];
  for (const [field, label] of spec.requiredStrings ?? []) {
    const val = record[field];
    if (typeof val !== 'string' || val.trim() === '') {
      errors.push(`Kolom wajib "${label}" (${field}) harus diisi.`);
    }
  }
  for (const [field, label] of spec.optionalStrings ?? []) {
    const val = record[field];
    if (typeof val !== 'string') {
      errors.push(`Kolom "${label}" (${field}) harus berupa teks (string).`);
    }
  }
  for (const numRule of spec.numbers ?? []) {
    const val = record[numRule.field];
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      errors.push(`Kolom "${numRule.label}" (${numRule.field}) harus berupa angka valid.`);
      continue;
    }
    if (numRule.integer && !Number.isInteger(val)) {
      errors.push(`Kolom "${numRule.label}" (${numRule.field}) harus berupa bilangan bulat.`);
    }
    if (numRule.min !== undefined) {
      if (numRule.exclusiveMin ? val <= numRule.min : val < numRule.min) {
        errors.push(
          `Kolom "${numRule.label}" (${numRule.field}) harus ${numRule.exclusiveMin ? 'lebih besar dari' : 'minimal'} ${numRule.min}.`,
        );
      }
    }
    if (numRule.max !== undefined && val > numRule.max) {
      errors.push(`Kolom "${numRule.label}" (${numRule.field}) maksimal ${numRule.max}.`);
    }
  }
  for (const enumRule of spec.enums ?? []) {
    const val = record[enumRule.field];
    if (typeof val !== 'string' || !enumRule.values.includes(val)) {
      errors.push(
        `Nilai "${String(val ?? '')}" pada "${enumRule.label}" (${enumRule.field}) tidak valid.`,
      );
    }
  }

  // Kunci 1 Benang Merah Kinerja — pesan khusus yang sangat eksplisit
  if (entity === 'mph_matriks_peran') {
    const idPokin = String(record.id_pokin ?? '').trim();
    const idPk = String(record.id_pk ?? '').trim();
    if (!idPokin) {
      errors.push(
        'BLOKIR KUNCI 1 BENANG MERAH: Node Pohon Kinerja (id_pokin) wajib dipilih sebelum menyimpan Matriks Peran Hasil (MPH).',
      );
    }
    if (!idPk) {
      errors.push(
        'BLOKIR KUNCI 1 BENANG MERAH: Perjanjian Kinerja (id_pk) wajib dipilih sebelum menyimpan Matriks Peran Hasil (MPH).',
      );
    }
  }

  if (entity === 'skp_rhk_indikator') {
    const idRhkMph = String(record.id_rhk_mph ?? '').trim();
    if (!idRhkMph) {
      errors.push(
        'BLOKIR KUNCI 1 BENANG MERAH: RHK Induk dari Matriks Peran Hasil (id_rhk_mph) wajib dipilih sebelum menyimpan indikator SKP.',
      );
    }
  }

  // Anti-siklus (direct & indirect circular reference guard) for hierarchical entities
  if (entity === 'pokin_node' && record.parent_pokin_id) {
    const parentId = String(record.parent_pokin_id).trim();
    if (parentId === pkVal) {
      errors.push('Node Pohon Kinerja tidak boleh merujuk dirinya sendiri sebagai induk.');
    } else if (hasHierarchyCycle(existingList, 'id_pokin', 'parent_pokin_id', pkVal, parentId)) {
      errors.push(
        `Siklus Hirarki Ditolak: Menjadikan "${parentId}" sebagai induk "${pkVal}" membentuk relasi melingkar (circular reference).`,
      );
    }
  }
  if (entity === 'mph_matriks_peran' && record.parent_rhk_id) {
    const parentId = String(record.parent_rhk_id).trim();
    if (parentId === pkVal) {
      errors.push('RHK MPH tidak boleh merujuk dirinya sendiri sebagai parent_rhk_id.');
    } else if (hasHierarchyCycle(existingList, 'id_rhk_mph', 'parent_rhk_id', pkVal, parentId)) {
      errors.push(
        `Siklus Hirarki Ditolak: Menjadikan "${parentId}" sebagai induk "${pkVal}" membentuk relasi melingkar (circular reference).`,
      );
    }
  }
  if (entity === 'ref_pegawai' && record.atasan_langsung_nip) {
    const parentId = String(record.atasan_langsung_nip).trim();
    if (parentId === pkVal) {
      errors.push('Pegawai tidak boleh merujuk NIP dirinya sendiri sebagai atasan langsung.');
    } else if (hasHierarchyCycle(existingList, 'nip', 'atasan_langsung_nip', pkVal, parentId)) {
      errors.push(
        `Siklus Atasan Ditolak: Menjadikan NIP "${parentId}" sebagai atasan "${pkVal}" membentuk rantai atasan melingkar.`,
      );
    }
  }

  // Check all Foreign Key constraints
  const fkRules = FOREIGN_KEY_RULES[entity];
  for (const rule of fkRules) {
    const rawVal = record[rule.field];
    const fkVal = rawVal === null || rawVal === undefined ? '' : String(rawVal).trim();

    if (rule.required && !fkVal) {
      const alreadyMentioned = errors.some((e) => e.includes(rule.field));
      if (!alreadyMentioned) {
        errors.push(`Foreign Key wajib "${rule.label}" (${rule.field}) belum dipilih.`);
      }
      continue;
    }

    if (fkVal) {
      const targetList = (db[rule.targetTable] ?? []) as unknown as Array<Record<string, unknown>>;
      const exists = targetList.some((row) => String(row[rule.targetField]) === fkVal);
      if (!exists) {
        errors.push(
          `Integritas Referensial Gagal: Nilai "${fkVal}" pada ${rule.label} (${rule.field}) tidak ditemukan di tabel ${rule.targetTable}.`,
        );
      }
    }
  }

  // Cross-entity domain consistency rules
  if (entity === 'pokin_node') {
    const parentId = record.parent_pokin_id ? String(record.parent_pokin_id).trim() : '';
    const level = typeof record.level === 'number' ? record.level : NaN;
    if (Number.isInteger(level)) {
      if (!parentId && level !== 1) {
        errors.push('Node Pohon Kinerja tanpa induk (Root) harus berada pada Level 1.');
      } else if (parentId) {
        const parentNode = db.pokin_node.find((p) => p.id_pokin === parentId);
        if (parentNode && level !== parentNode.level + 1) {
          errors.push(
            `Level node (${level}) harus satu tingkat di bawah induk ${parentId} (Level ${parentNode.level + 1}).`,
          );
        }
      }
    }
  }

  if (entity === 'skp_tahunan') {
    const awal = typeof record.periode_awal === 'string' ? record.periode_awal.trim() : '';
    const akhir = typeof record.periode_akhir === 'string' ? record.periode_akhir.trim() : '';
    if (awal && akhir && akhir < awal) {
      errors.push('Periode akhir SKP tidak boleh lebih awal daripada periode awal.');
    }
  }

  if (entity === 'skp_rhk_indikator') {
    const idSkp = String(record.id_skp ?? '').trim();
    const idRhkMph = String(record.id_rhk_mph ?? '').trim();
    const skp = db.skp_tahunan.find((s) => s.id_skp === idSkp);
    const mph = db.mph_matriks_peran.find((m) => m.id_rhk_mph === idRhkMph);
    if (skp && mph && skp.nip !== mph.nip) {
      errors.push(
        `Ketidakcocokan Pengampu: SKP ${idSkp} milik NIP ${skp.nip}, sedangkan RHK MPH ${idRhkMph} milik NIP ${mph.nip}. Pilih RHK MPH milik pegawai yang sama.`,
      );
    }
  }

  if (entity === 'realisasi_dialog_tw') {
    const idIki = String(record.id_iki ?? '').trim();
    const idRenaksi = String(record.id_renaksi ?? '').trim();
    const nip = String(record.nip ?? '').trim();
    const tw = record.triwulan;

    const iki = db.skp_rhk_indikator.find((i) => i.id_iki === idIki);
    const skp = iki ? db.skp_tahunan.find((s) => s.id_skp === iki.id_skp) : undefined;
    const mph = iki ? db.mph_matriks_peran.find((m) => m.id_rhk_mph === iki.id_rhk_mph) : undefined;
    const renaksi = db.pk_rencana_aksi.find((r) => r.id_renaksi === idRenaksi);

    if (skp && nip && skp.nip !== nip) {
      errors.push(
        `Ketidakcocokan Pegawai Pelapor: IKI ${idIki} terdaftar pada SKP NIP ${skp.nip}, bukan NIP ${nip}.`,
      );
    }
    if (mph && renaksi && mph.id_pk !== renaksi.id_pk) {
      errors.push(
        `Ketidakcocokan Rencana Aksi: IKI ${idIki} terkait ${mph.id_pk}, sedangkan Rencana Aksi ${idRenaksi} milik ${renaksi.id_pk}.`,
      );
    }
    if (idIki && typeof tw === 'number') {
      const duplicateTw = db.realisasi_dialog_tw.some(
        (r) => r.id_iki === idIki && r.triwulan === tw && r.id_realisasi !== pkVal,
      );
      if (duplicateTw) {
        errors.push(`Laporan realisasi untuk IKI ${idIki} pada Triwulan ${tw} sudah tercatat.`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function validateDelete(
  db: DatabaseState,
  entity: EntityKey,
  pkValue: string,
): ValidationResult {
  const errors: string[] = [];
  const allEntities = Object.keys(FOREIGN_KEY_RULES) as EntityKey[];

  for (const childEntity of allEntities) {
    const rules = FOREIGN_KEY_RULES[childEntity];
    const rows = (db[childEntity] ?? []) as unknown as Array<Record<string, unknown>>;

    for (const rule of rules) {
      if (rule.targetTable === entity) {
        const dependentCount = rows.filter((row) => {
          const matchesFk = String(row[rule.field] ?? '') === pkValue;
          if (!matchesFk) return false;
          if (childEntity === entity) {
            return String(row[PRIMARY_KEY_FIELD[childEntity]]) !== pkValue;
          }
          return true;
        }).length;
        if (dependentCount > 0) {
          errors.push(
            `Data "${pkValue}" tidak dapat dihapus karena masih dirujuk oleh ${dependentCount} data di tabel ${childEntity} (${rule.field}).`,
          );
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function validateEntireDatabase(db: DatabaseState): ValidationResult {
  if (!db || typeof db !== 'object' || Array.isArray(db)) {
    return { valid: false, errors: ['Struktur root basis data JSON harus berupa objek 19 entitas.'] };
  }

  const errors: string[] = [];
  const allEntities = Object.keys(PRIMARY_KEY_FIELD) as EntityKey[];

  for (const entity of allEntities) {
    if (!Array.isArray(db[entity])) {
      errors.push(`Tabel "${entity}" hilang atau tidak berbentuk array.`);
      continue;
    }
    const pkField = PRIMARY_KEY_FIELD[entity];
    const rows = db[entity] as unknown as Array<Record<string, unknown>>;
    const seen = new Set<string>();

    for (const row of rows) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) {
        errors.push(`Tabel "${entity}" memuat baris yang bukan objek valid.`);
        continue;
      }
      const pkVal = typeof row[pkField] === 'string' ? row[pkField].trim() : '';
      if (!pkVal) {
        errors.push(`Entitas ${entity} memiliki baris dengan Primary Key kosong.`);
      } else if (seen.has(pkVal)) {
        errors.push(`Duplikasi Primary Key "${pkVal}" di tabel ${entity}.`);
      } else {
        seen.add(pkVal);
      }

      const res = validateRecord(db, entity, row, 'update');
      if (!res.valid) {
        for (const err of res.errors) {
          errors.push(`[${entity}:${pkVal || '?'}] ${err}`);
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
