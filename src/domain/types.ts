// Skema 19 Entitas ERD Wajib — SI-BENANG MERAH (BPSDM Provinsi NTT)

export type JenisRekening = 'PROGRAM' | 'KEGIATAN' | 'SUBKEGIATAN';
export type JenisCascading = 'DIRECT' | 'NON_DIRECT';
export type StatusDokumenPK = 'DRAFT' | 'DISETUJUI' | 'REVISI';
export type StatusPersetujuanSKP = 'DRAFT' | 'DIAJUKAN' | 'DISETUJUI';
export type JenisRHK = 'UTAMA' | 'TAMBAHAN';
export type AspekIKI = 'KUANTITAS' | 'KUALITAS' | 'WAKTU';
export type RatingKinerja = 'DI_ATAS_EKSPEKTASI' | 'SESUAI_EKSPEKTASI' | 'DI_BAWAH_EKSPEKTASI';
export type PredikatKinerja =
  | 'SANGAT_BAIK'
  | 'BAIK'
  | 'BUTUH_PERBAIKAN'
  | 'KURANG'
  | 'SANGAT_KURANG';

// 1. ref_pegawai
export interface RefPegawai {
  nip: string; // PK
  nama: string;
  id_jabatan: string;
  nama_jabatan: string;
  unit_kerja: string;
  atasan_langsung_nip: string | null; // FK -> ref_pegawai.nip (nullable untuk pimpinan tertinggi)
}

// 2. ref_kode_rekening
export interface RefKodeRekening {
  kode_rekening: string; // PK
  jenis: JenisRekening;
  nomenklatur_kepmendagri: string;
}

// 3. rpjmd_sasaran_daerah
export interface RpjmdSasaranDaerah {
  id_sasaran_daerah: string; // PK
  periode_tahun: string;
  visi_misi: string;
  uraian_sasaran: string;
}

// 4. rpjmd_iku_daerah
export interface RpjmdIkuDaerah {
  id_iku_daerah: string; // PK
  id_sasaran_daerah: string; // FK -> rpjmd_sasaran_daerah
  indikator_iku: string;
  formula: string;
  target_5_tahun: number;
  satuan: string;
}

// 5. renstra_sasaran_opd
export interface RenstraSasaranOpd {
  id_sasaran_opd: string; // PK
  id_sasaran_daerah: string; // FK -> rpjmd_sasaran_daerah
  uraian_tujuan: string;
  uraian_sasaran_bpsdm: string;
}

// 6. renstra_iku_opd
export interface RenstraIkuOpd {
  id_iku_opd: string; // PK
  id_sasaran_opd: string; // FK -> renstra_sasaran_opd
  nama_iku_kaban: string;
  formula: string;
  target_5_tahun: number;
  satuan: string;
}

// 7. renstra_program_subkeg
export interface RenstraProgramSubkeg {
  id_subkeg_renstra: string; // PK
  id_sasaran_opd: string; // FK -> renstra_sasaran_opd
  kode_rekening: string; // FK -> ref_kode_rekening
  pagu_indikatif_5th: number;
  target_indikatif_5th: number;
}

// 8. pokin_node
export interface PokinNode {
  id_pokin: string; // PK
  id_sasaran_opd: string; // FK -> renstra_sasaran_opd
  parent_pokin_id: string | null; // FK -> pokin_node (nullable)
  level: number;
  narasi_kondisi_csf: string;
  jenis_cascading: JenisCascading;
}

// 9. pokin_tagging_subkeg
export interface PokinTaggingSubkeg {
  id_tagging: string; // PK
  id_pokin: string; // FK -> pokin_node
  id_subkeg_renstra: string; // FK -> renstra_program_subkeg
  keterangan_dukungan: string;
}

// 10. renja_dpa_tahunan
export interface RenjaDpaTahunan {
  id_dpa: string; // PK
  id_subkeg_renstra: string; // FK -> renstra_program_subkeg
  tahun_anggaran: number;
  target_tahunan: number;
  satuan: string;
  lokasi: string;
  pagu_definitif_rp: number;
}

// 11. pk_perjanjian_kinerja
export interface PkPerjanjianKinerja {
  id_pk: string; // PK
  id_iku_opd: string; // FK -> renstra_iku_opd
  id_dpa: string; // FK -> renja_dpa_tahunan
  nip_pihak_1: string; // FK -> ref_pegawai
  nip_pihak_2: string; // FK -> ref_pegawai
  tahun: number;
  target_pk_tahunan: number;
  pagu_anggaran_pk: number;
  status_dokumen: StatusDokumenPK;
}

// 12. pk_rencana_aksi
export interface PkRencanaAksi {
  id_renaksi: string; // PK
  id_pk: string; // FK -> pk_perjanjian_kinerja
  uraian_renaksi: string;
  target_tw1: number;
  target_tw2: number;
  target_tw3: number;
  target_tw4: number;
}

// 13. mph_matriks_peran
export interface MphMatriksPeran {
  id_rhk_mph: string; // PK
  id_pokin: string; // FK wajib -> pokin_node
  id_pk: string; // FK wajib -> pk_perjanjian_kinerja
  nip: string; // FK -> ref_pegawai
  parent_rhk_id: string | null; // FK -> mph_matriks_peran (nullable)
  peran_tim: string;
  narasi_rhk_intermediasi: string;
}

// 14. skp_tahunan
export interface SkpTahunan {
  id_skp: string; // PK
  nip: string; // FK -> ref_pegawai
  nip_penilai: string; // FK -> ref_pegawai
  tahun: number;
  periode_awal: string;
  periode_akhir: string;
  status_persetujuan: StatusPersetujuanSKP;
}

// 15. skp_rhk_indikator
export interface SkpRhkIndikator {
  id_iki: string; // PK
  id_skp: string; // FK -> skp_tahunan
  id_rhk_mph: string; // FK wajib -> mph_matriks_peran
  jenis_rhk: JenisRHK;
  aspek: AspekIKI;
  narasi_iki: string;
  target_individu: number;
  satuan: string;
  ekspektasi_perilaku: string;
}

// 16. skp_perilaku_kerja
export interface SkpPerilakuKerja {
  id_perilaku: string; // PK
  id_skp: string; // FK -> skp_tahunan
  nilai_berakhlak: string;
  ekspektasi_khusus: string;
}

// 17. realisasi_dialog_tw
export interface RealisasiDialogTw {
  id_realisasi: string; // PK
  id_iki: string; // FK -> skp_rhk_indikator
  id_renaksi: string; // FK -> pk_rencana_aksi
  nip: string; // FK -> ref_pegawai
  triwulan: 1 | 2 | 3 | 4;
  angka_realisasi: number;
  url_bukti_dukung: string;
  tanggal_dialog: string;
  umpan_balik_atasan: string;
}

// 18. evaluasi_pegawai
export interface EvaluasiPegawai {
  id_evaluasi: string; // PK
  id_skp: string; // FK -> skp_tahunan
  persen_capaian: number;
  rating_hasil_kerja: RatingKinerja;
  rating_perilaku: RatingKinerja;
  predikat_kinerja: PredikatKinerja;
}

// 19. lkjip_capaian_opd
export interface LkjipCapaianOpd {
  id_lkjip: string; // PK
  id_iku_opd: string; // FK -> renstra_iku_opd
  id_pk: string; // FK -> pk_perjanjian_kinerja
  tahun: number;
  realisasi_iku_opd: number;
  persen_capaian_iku: number;
  analisis_faktor: string;
}

export interface DatabaseState {
  ref_pegawai: RefPegawai[];
  ref_kode_rekening: RefKodeRekening[];
  rpjmd_sasaran_daerah: RpjmdSasaranDaerah[];
  rpjmd_iku_daerah: RpjmdIkuDaerah[];
  renstra_sasaran_opd: RenstraSasaranOpd[];
  renstra_iku_opd: RenstraIkuOpd[];
  renstra_program_subkeg: RenstraProgramSubkeg[];
  pokin_node: PokinNode[];
  pokin_tagging_subkeg: PokinTaggingSubkeg[];
  renja_dpa_tahunan: RenjaDpaTahunan[];
  pk_perjanjian_kinerja: PkPerjanjianKinerja[];
  pk_rencana_aksi: PkRencanaAksi[];
  mph_matriks_peran: MphMatriksPeran[];
  skp_tahunan: SkpTahunan[];
  skp_rhk_indikator: SkpRhkIndikator[];
  skp_perilaku_kerja: SkpPerilakuKerja[];
  realisasi_dialog_tw: RealisasiDialogTw[];
  evaluasi_pegawai: EvaluasiPegawai[];
  lkjip_capaian_opd: LkjipCapaianOpd[];
}

export type EntityKey = keyof DatabaseState;

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export type AuditAnomalyCategory =
  | 'POKIN_TANPA_PENGAWAL'
  | 'ANGGARAN_TANPA_TUAN'
  | 'TARGET_DRIFT'
  | 'PARADOKS_CAPAIAN'
  | 'REALISASI_TANPA_BUKTI';

export interface StructuralAnomaly {
  id: string;
  kategori: AuditAnomalyCategory;
  judul: string;
  entitas_ref: string;
  deskripsi: string;
  dampak: string;
  tingkat: 'KRITIS' | 'PERINGATAN';
  target_modul: NavRoute;
}

export interface StructuralAuditSummary {
  total_anomali: number;
  pokin_tanpa_pengawal: StructuralAnomaly[];
  anggaran_tanpa_tuan: StructuralAnomaly[];
  target_drift: StructuralAnomaly[];
  paradoks_capaian: StructuralAnomaly[];
  realisasi_tanpa_bukti: StructuralAnomaly[];
  semua: StructuralAnomaly[];
}

export interface ValueForMoneyChain {
  dpa: RenjaDpaTahunan;
  subkeg_renstra: RenstraProgramSubkeg | null;
  kode_rekening: RefKodeRekening | null;
  sasaran_opd: RenstraSasaranOpd | null;
  sasaran_daerah: RpjmdSasaranDaerah | null;
  taggings: PokinTaggingSubkeg[];
  pokin_nodes: PokinNode[];
  pks: PkPerjanjianKinerja[];
  renaksis: PkRencanaAksi[];
  mph_items: Array<{
    mph: MphMatriksPeran;
    pegawai: RefPegawai | null;
    ikis: SkpRhkIndikator[];
  }>;
  is_anggaran_tanpa_tuan: boolean;
  has_target_drift: boolean;
}

export interface SemanticAuditChainPayload {
  id_iki: string;
  pegawai_nama: string;
  jabatan: string;
  unit_kerja: string;
  sasaran_daerah: string;
  sasaran_opd: string;
  pokin_narasi: string;
  jenis_cascading: string;
  peran_tim: string;
  rhk_narasi: string;
  jenis_rhk: string;
  aspek: string;
  narasi_iki: string;
  target_individu: number;
  satuan: string;
}

export interface SemanticAuditFinding {
  id_iki: string;
  pegawai_nama: string;
  jabatan: string;
  kategori_temuan: 'SALAH_JENIS_INDIKATOR' | 'PUTUS_KAUSALITAS' | 'SELARAS';
  tingkat_keparahan: 'KRITIS' | 'PERINGATAN' | 'SESUAI';
  analisis: string;
  rekomendasi_perbaikan_iki: string;
  dasar_regulasi: string;
}

export interface SemanticAuditResponse {
  ringkasan_eksekutif: string;
  skor_keselarasan: number;
  temuan: SemanticAuditFinding[];
  audited_at: string;
  model_used: string;
}

export type NavRoute =
  | 'dashboard'
  | 'audit'
  | 'vfm'
  | 'master'
  | 'akun'
  | 'panduan'
  | 'modul1_rpjmd'
  | 'modul2_renstra'
  | 'modul3_pokin'
  | 'modul4_renja'
  | 'modul5_pk'
  | 'modul6_mph'
  | 'modul7_skp'
  | 'modul8_dialog'
  | 'modul9_evaluasi';
