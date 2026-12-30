import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type { DatabaseState, EntityKey } from '../domain/types';
import { PRIMARY_KEY_FIELD } from '../domain/validators';

const envObj =
  typeof import.meta !== 'undefined' && (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ? (import.meta as unknown as { env: Record<string, string | undefined> }).env
    : {};
const supabaseUrl = (envObj.VITE_SUPABASE_URL ?? '').trim();
const supabasePublishableKey = (envObj.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

// Pemetaan 19 entitas ERD aplikasi -> tabel terisolasi sbm_* pada database PostgreSQL Supabase
export const SBM_TABLE_MAP: Record<EntityKey, string> = {
  ref_pegawai: 'sbm_ref_pegawai',
  ref_kode_rekening: 'sbm_ref_kode_rekening',
  rpjmd_sasaran_daerah: 'sbm_rpjmd_sasaran_daerah',
  rpjmd_iku_daerah: 'sbm_rpjmd_iku_daerah',
  renstra_sasaran_opd: 'sbm_renstra_sasaran_opd',
  renstra_iku_opd: 'sbm_renstra_iku_opd',
  renstra_program_subkeg: 'sbm_renstra_program_subkeg',
  pokin_node: 'sbm_pokin_node',
  pokin_tagging_subkeg: 'sbm_pokin_tagging_subkeg',
  renja_dpa_tahunan: 'sbm_renja_dpa_tahunan',
  pk_perjanjian_kinerja: 'sbm_pk_perjanjian_kinerja',
  pk_rencana_aksi: 'sbm_pk_rencana_aksi',
  mph_matriks_peran: 'sbm_mph_matriks_peran',
  skp_tahunan: 'sbm_skp_tahunan',
  skp_rhk_indikator: 'sbm_skp_rhk_indikator',
  skp_perilaku_kerja: 'sbm_skp_perilaku_kerja',
  realisasi_dialog_tw: 'sbm_realisasi_dialog_tw',
  evaluasi_pegawai: 'sbm_evaluasi_pegawai',
  lkjip_capaian_opd: 'sbm_lkjip_capaian_opd',
};

// Urutan topologis induk -> anak untuk impor/reset massal agar constraint FK Postgres selalu terpenuhi
export const ENTITY_INSERT_ORDER: EntityKey[] = [
  'ref_pegawai',
  'ref_kode_rekening',
  'rpjmd_sasaran_daerah',
  'rpjmd_iku_daerah',
  'renstra_sasaran_opd',
  'renstra_iku_opd',
  'renstra_program_subkeg',
  'pokin_node',
  'pokin_tagging_subkeg',
  'renja_dpa_tahunan',
  'pk_perjanjian_kinerja',
  'pk_rencana_aksi',
  'mph_matriks_peran',
  'skp_tahunan',
  'skp_rhk_indikator',
  'skp_perilaku_kerja',
  'realisasi_dialog_tw',
  'evaluasi_pegawai',
  'lkjip_capaian_opd',
];

const SELF_REF_PARENT_FIELD: Partial<Record<EntityKey, string>> = {
  ref_pegawai: 'atasan_langsung_nip',
  pokin_node: 'parent_pokin_id',
  mph_matriks_peran: 'parent_rhk_id',
};

export interface SbmMembership {
  user_id: string;
  email: string;
  full_name: string;
  nip: string | null;
  role: 'ADMIN' | 'PIMPINAN' | 'OPERATOR' | 'PEGAWAI';
  is_active: boolean;
}

export function sortRowsBySelfParent<T extends Record<string, unknown>>(
  rows: T[],
  pkField: string,
  parentField: string,
): T[] {
  const remaining = [...rows];
  const inserted = new Set<string>();
  const ordered: T[] = [];

  while (remaining.length > 0) {
    let progressed = false;
    for (let i = remaining.length - 1; i >= 0; i -= 1) {
      const row = remaining[i];
      const pk = String(row[pkField] ?? '');
      const parent = row[parentField] ? String(row[parentField]) : null;
      if (!parent || inserted.has(parent)) {
        ordered.push(row);
        inserted.add(pk);
        remaining.splice(i, 1);
        progressed = true;
      }
    }
    if (!progressed) {
      // Fallback bila ada relasi yang tidak berurutan
      ordered.push(...remaining);
      break;
    }
  }
  return ordered;
}

function coerceDatabaseRows(raw: Record<EntityKey, Array<Record<string, unknown>>>): DatabaseState {
  return {
    ref_pegawai: raw.ref_pegawai.map((r) => ({
      nip: String(r.nip),
      nama: String(r.nama),
      id_jabatan: String(r.id_jabatan),
      nama_jabatan: String(r.nama_jabatan),
      unit_kerja: String(r.unit_kerja),
      atasan_langsung_nip: r.atasan_langsung_nip ? String(r.atasan_langsung_nip) : null,
    })),
    ref_kode_rekening: raw.ref_kode_rekening.map((r) => ({
      kode_rekening: String(r.kode_rekening),
      jenis: r.jenis as DatabaseState['ref_kode_rekening'][number]['jenis'],
      nomenklatur_kepmendagri: String(r.nomenklatur_kepmendagri),
    })),
    rpjmd_sasaran_daerah: raw.rpjmd_sasaran_daerah.map((r) => ({
      id_sasaran_daerah: String(r.id_sasaran_daerah),
      periode_tahun: String(r.periode_tahun),
      visi_misi: String(r.visi_misi),
      uraian_sasaran: String(r.uraian_sasaran),
    })),
    rpjmd_iku_daerah: raw.rpjmd_iku_daerah.map((r) => ({
      id_iku_daerah: String(r.id_iku_daerah),
      id_sasaran_daerah: String(r.id_sasaran_daerah),
      indikator_iku: String(r.indikator_iku),
      formula: String(r.formula),
      target_5_tahun: Number(r.target_5_tahun),
      satuan: String(r.satuan),
    })),
    renstra_sasaran_opd: raw.renstra_sasaran_opd.map((r) => ({
      id_sasaran_opd: String(r.id_sasaran_opd),
      id_sasaran_daerah: String(r.id_sasaran_daerah),
      uraian_tujuan: String(r.uraian_tujuan),
      uraian_sasaran_bpsdm: String(r.uraian_sasaran_bpsdm),
    })),
    renstra_iku_opd: raw.renstra_iku_opd.map((r) => ({
      id_iku_opd: String(r.id_iku_opd),
      id_sasaran_opd: String(r.id_sasaran_opd),
      nama_iku_kaban: String(r.nama_iku_kaban),
      formula: String(r.formula),
      target_5_tahun: Number(r.target_5_tahun),
      satuan: String(r.satuan),
    })),
    renstra_program_subkeg: raw.renstra_program_subkeg.map((r) => ({
      id_subkeg_renstra: String(r.id_subkeg_renstra),
      id_sasaran_opd: String(r.id_sasaran_opd),
      kode_rekening: String(r.kode_rekening),
      pagu_indikatif_5th: Number(r.pagu_indikatif_5th),
      target_indikatif_5th: Number(r.target_indikatif_5th),
    })),
    pokin_node: raw.pokin_node.map((r) => ({
      id_pokin: String(r.id_pokin),
      id_sasaran_opd: String(r.id_sasaran_opd),
      parent_pokin_id: r.parent_pokin_id ? String(r.parent_pokin_id) : null,
      level: Number(r.level),
      narasi_kondisi_csf: String(r.narasi_kondisi_csf),
      jenis_cascading: r.jenis_cascading as DatabaseState['pokin_node'][number]['jenis_cascading'],
    })),
    pokin_tagging_subkeg: raw.pokin_tagging_subkeg.map((r) => ({
      id_tagging: String(r.id_tagging),
      id_pokin: String(r.id_pokin),
      id_subkeg_renstra: String(r.id_subkeg_renstra),
      keterangan_dukungan: String(r.keterangan_dukungan),
    })),
    renja_dpa_tahunan: raw.renja_dpa_tahunan.map((r) => ({
      id_dpa: String(r.id_dpa),
      id_subkeg_renstra: String(r.id_subkeg_renstra),
      tahun_anggaran: Number(r.tahun_anggaran),
      target_tahunan: Number(r.target_tahunan),
      satuan: String(r.satuan),
      lokasi: String(r.lokasi),
      pagu_definitif_rp: Number(r.pagu_definitif_rp),
    })),
    pk_perjanjian_kinerja: raw.pk_perjanjian_kinerja.map((r) => ({
      id_pk: String(r.id_pk),
      id_iku_opd: String(r.id_iku_opd),
      id_dpa: String(r.id_dpa),
      nip_pihak_1: String(r.nip_pihak_1),
      nip_pihak_2: String(r.nip_pihak_2),
      tahun: Number(r.tahun),
      target_pk_tahunan: Number(r.target_pk_tahunan),
      pagu_anggaran_pk: Number(r.pagu_anggaran_pk),
      status_dokumen: r.status_dokumen as DatabaseState['pk_perjanjian_kinerja'][number]['status_dokumen'],
    })),
    pk_rencana_aksi: raw.pk_rencana_aksi.map((r) => ({
      id_renaksi: String(r.id_renaksi),
      id_pk: String(r.id_pk),
      uraian_renaksi: String(r.uraian_renaksi),
      target_tw1: Number(r.target_tw1),
      target_tw2: Number(r.target_tw2),
      target_tw3: Number(r.target_tw3),
      target_tw4: Number(r.target_tw4),
    })),
    mph_matriks_peran: raw.mph_matriks_peran.map((r) => ({
      id_rhk_mph: String(r.id_rhk_mph),
      id_pokin: String(r.id_pokin),
      id_pk: String(r.id_pk),
      nip: String(r.nip),
      parent_rhk_id: r.parent_rhk_id ? String(r.parent_rhk_id) : null,
      peran_tim: String(r.peran_tim),
      narasi_rhk_intermediasi: String(r.narasi_rhk_intermediasi),
    })),
    skp_tahunan: raw.skp_tahunan.map((r) => ({
      id_skp: String(r.id_skp),
      nip: String(r.nip),
      nip_penilai: String(r.nip_penilai),
      tahun: Number(r.tahun),
      periode_awal: String(r.periode_awal),
      periode_akhir: String(r.periode_akhir),
      status_persetujuan: r.status_persetujuan as DatabaseState['skp_tahunan'][number]['status_persetujuan'],
    })),
    skp_rhk_indikator: raw.skp_rhk_indikator.map((r) => ({
      id_iki: String(r.id_iki),
      id_skp: String(r.id_skp),
      id_rhk_mph: String(r.id_rhk_mph),
      jenis_rhk: r.jenis_rhk as DatabaseState['skp_rhk_indikator'][number]['jenis_rhk'],
      aspek: r.aspek as DatabaseState['skp_rhk_indikator'][number]['aspek'],
      narasi_iki: String(r.narasi_iki),
      target_individu: Number(r.target_individu),
      satuan: String(r.satuan),
      ekspektasi_perilaku: String(r.ekspektasi_perilaku),
    })),
    skp_perilaku_kerja: raw.skp_perilaku_kerja.map((r) => ({
      id_perilaku: String(r.id_perilaku),
      id_skp: String(r.id_skp),
      nilai_berakhlak: String(r.nilai_berakhlak),
      ekspektasi_khusus: String(r.ekspektasi_khusus),
    })),
    realisasi_dialog_tw: raw.realisasi_dialog_tw.map((r) => ({
      id_realisasi: String(r.id_realisasi),
      id_iki: String(r.id_iki),
      id_renaksi: String(r.id_renaksi),
      nip: String(r.nip),
      triwulan: Number(r.triwulan) as 1 | 2 | 3 | 4,
      angka_realisasi: Number(r.angka_realisasi),
      url_bukti_dukung: String(r.url_bukti_dukung ?? ''),
      tanggal_dialog: String(r.tanggal_dialog),
      umpan_balik_atasan: String(r.umpan_balik_atasan ?? ''),
    })),
    evaluasi_pegawai: raw.evaluasi_pegawai.map((r) => ({
      id_evaluasi: String(r.id_evaluasi),
      id_skp: String(r.id_skp),
      persen_capaian: Number(r.persen_capaian),
      rating_hasil_kerja: r.rating_hasil_kerja as DatabaseState['evaluasi_pegawai'][number]['rating_hasil_kerja'],
      rating_perilaku: r.rating_perilaku as DatabaseState['evaluasi_pegawai'][number]['rating_perilaku'],
      predikat_kinerja: r.predikat_kinerja as DatabaseState['evaluasi_pegawai'][number]['predikat_kinerja'],
    })),
    lkjip_capaian_opd: raw.lkjip_capaian_opd.map((r) => ({
      id_lkjip: String(r.id_lkjip),
      id_iku_opd: String(r.id_iku_opd),
      id_pk: String(r.id_pk),
      tahun: Number(r.tahun),
      realisasi_iku_opd: Number(r.realisasi_iku_opd),
      persen_capaian_iku: Number(r.persen_capaian_iku),
      analisis_faktor: String(r.analisis_faktor),
    })),
  };
}

export async function ensureSbmMembership(user: User): Promise<SbmMembership> {
  if (!supabase) {
    throw new Error('Klien Supabase belum dikonfigurasi.');
  }

  const { data: existing, error: selectErr } = await supabase
    .from('sbm_memberships')
    .select('user_id, email, full_name, nip, role, is_active')
    .eq('user_id', user.id)
    .maybeSingle();

  if (selectErr) {
    throw new Error(`Gagal memeriksa keanggotaan SI-BENANG MERAH: ${selectErr.message}`);
  }
  if (existing) {
    return existing as SbmMembership;
  }

  const metaName =
    typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name.trim() : '';
  const { data: inserted, error: insertErr } = await supabase
    .from('sbm_memberships')
    .insert({
      user_id: user.id,
      email: user.email ?? `${user.id}@bpsdm.nttprov.go.id`,
      full_name: metaName || (user.email?.split('@')[0] ?? 'Operator ASN'),
      role: 'OPERATOR',
      is_active: true,
    })
    .select('user_id, email, full_name, nip, role, is_active')
    .single();

  if (insertErr) {
    throw new Error(`Gagal mendaftarkan keanggotaan ASN pada SI-BENANG MERAH: ${insertErr.message}`);
  }
  return inserted as SbmMembership;
}

export async function fetchFullDatabaseFromSupabase(): Promise<DatabaseState> {
  if (!supabase) {
    throw new Error('Klien Supabase belum dikonfigurasi.');
  }

  const entries = await Promise.all(
    ENTITY_INSERT_ORDER.map(async (entity) => {
      const tableName = SBM_TABLE_MAP[entity];
      const pkField = PRIMARY_KEY_FIELD[entity];
      const { data, error } = await supabase.from(tableName).select('*').order(pkField, { ascending: true });
      if (error) {
        throw new Error(`Gagal memuat tabel ${tableName}: ${error.message}`);
      }
      return [entity, (data ?? []) as Array<Record<string, unknown>>] as const;
    }),
  );

  const map = Object.fromEntries(entries) as Record<EntityKey, Array<Record<string, unknown>>>;
  return coerceDatabaseRows(map);
}

export async function insertRecordToSupabase<K extends EntityKey>(
  entity: K,
  record: DatabaseState[K][number],
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from(SBM_TABLE_MAP[entity]).insert(record as unknown as Record<string, unknown>);
  if (error) {
    throw new Error(`Gagal menyimpan ke Supabase (${SBM_TABLE_MAP[entity]}): ${error.message}`);
  }
}

export async function updateRecordInSupabase<K extends EntityKey>(
  entity: K,
  pkValue: string,
  record: DatabaseState[K][number],
): Promise<void> {
  if (!supabase) return;
  const pkField: string = PRIMARY_KEY_FIELD[entity];
  const { error } = await supabase
    .from(SBM_TABLE_MAP[entity])
    .update(record as unknown as Record<string, unknown>)
    .eq(pkField, pkValue);
  if (error) {
    throw new Error(`Gagal memperbarui di Supabase (${SBM_TABLE_MAP[entity]}): ${error.message}`);
  }
}

export async function deleteRecordFromSupabase(entity: EntityKey, pkValue: string): Promise<void> {
  if (!supabase) return;
  const pkField = PRIMARY_KEY_FIELD[entity];
  const { error } = await supabase.from(SBM_TABLE_MAP[entity]).delete().eq(pkField, pkValue);
  if (error) {
    throw new Error(`Gagal menghapus dari Supabase (${SBM_TABLE_MAP[entity]}): ${error.message}`);
  }
}

export async function syncRollupToSupabase(
  nextEvaluasi: DatabaseState['evaluasi_pegawai'],
  nextLkjip: DatabaseState['lkjip_capaian_opd'],
): Promise<void> {
  if (!supabase) return;

  const { data: existingEvals } = await supabase
    .from(SBM_TABLE_MAP.evaluasi_pegawai)
    .select('id_evaluasi');
  const nextEvalIds = new Set(nextEvaluasi.map((e) => e.id_evaluasi));
  const staleEvalIds = (existingEvals ?? [])
    .map((r) => String((r as { id_evaluasi: string }).id_evaluasi))
    .filter((id) => !nextEvalIds.has(id));
  if (staleEvalIds.length > 0) {
    const { error } = await supabase
      .from(SBM_TABLE_MAP.evaluasi_pegawai)
      .delete()
      .in('id_evaluasi', staleEvalIds);
    if (error) {
      throw new Error(`Gagal membersihkan evaluasi lama di Supabase: ${error.message}`);
    }
  }

  if (nextEvaluasi.length > 0) {
    const { error } = await supabase
      .from(SBM_TABLE_MAP.evaluasi_pegawai)
      .upsert(nextEvaluasi as unknown as Array<Record<string, unknown>>, { onConflict: 'id_evaluasi' });
    if (error) {
      throw new Error(`Gagal menyinkronkan sbm_evaluasi_pegawai: ${error.message}`);
    }
  }

  const { data: existingLkjips } = await supabase
    .from(SBM_TABLE_MAP.lkjip_capaian_opd)
    .select('id_lkjip');
  const nextLkjipIds = new Set(nextLkjip.map((l) => l.id_lkjip));
  const staleLkjipIds = (existingLkjips ?? [])
    .map((r) => String((r as { id_lkjip: string }).id_lkjip))
    .filter((id) => !nextLkjipIds.has(id));
  if (staleLkjipIds.length > 0) {
    const { error } = await supabase
      .from(SBM_TABLE_MAP.lkjip_capaian_opd)
      .delete()
      .in('id_lkjip', staleLkjipIds);
    if (error) {
      throw new Error(`Gagal membersihkan draf LKjIP lama di Supabase: ${error.message}`);
    }
  }

  if (nextLkjip.length > 0) {
    const { error } = await supabase
      .from(SBM_TABLE_MAP.lkjip_capaian_opd)
      .upsert(nextLkjip as unknown as Array<Record<string, unknown>>, { onConflict: 'id_lkjip' });
    if (error) {
      throw new Error(`Gagal menyinkronkan sbm_lkjip_capaian_opd: ${error.message}`);
    }
  }
}

export async function replaceDatabaseInSupabase(nextDb: DatabaseState): Promise<void> {
  if (!supabase) return;

  // 1. Hapus dari anak ke induk (urutan terbalik) agar FK ON DELETE RESTRICT terpenuhi
  const reverseOrder = [...ENTITY_INSERT_ORDER].reverse();
  for (const entity of reverseOrder) {
    const tableName = SBM_TABLE_MAP[entity];
    const pkField = PRIMARY_KEY_FIELD[entity];
    const selfParent = SELF_REF_PARENT_FIELD[entity];

    // Putuskan self-FK terlebih dahulu sebelum menghapus seluruh baris tabel hierarkis
    if (selfParent) {
      const { error: nullErr } = await supabase
        .from(tableName)
        .update({ [selfParent]: null })
        .not(selfParent, 'is', null);
      if (nullErr) {
        throw new Error(`Gagal mereset relasi induk ${tableName}: ${nullErr.message}`);
      }
    }

    const { error: delErr } = await supabase.from(tableName).delete().neq(pkField, '__never__');
    if (delErr) {
      throw new Error(`Gagal membersihkan tabel ${tableName}: ${delErr.message}`);
    }
  }

  // 2. Masukkan dari induk ke anak (urutan topologis)
  for (const entity of ENTITY_INSERT_ORDER) {
    const tableName = SBM_TABLE_MAP[entity];
    const pkField = PRIMARY_KEY_FIELD[entity];
    const rawRows = nextDb[entity] as unknown as Array<Record<string, unknown>>;
    if (rawRows.length === 0) continue;

    const selfParent = SELF_REF_PARENT_FIELD[entity];
    if (selfParent) {
      // Masukkan bertahap sesuai kedalaman hierarki agar setiap parent sudah ada di Postgres
      const sorted = sortRowsBySelfParent(rawRows, pkField, selfParent);
      for (const row of sorted) {
        const { error: insErr } = await supabase.from(tableName).insert(row);
        if (insErr) {
          throw new Error(`Gagal mengimpor baris ke ${tableName}: ${insErr.message}`);
        }
      }
    } else {
      const { error: insErr } = await supabase.from(tableName).insert(rawRows);
      if (insErr) {
        throw new Error(`Gagal mengimpor ke ${tableName}: ${insErr.message}`);
      }
    }
  }
}
