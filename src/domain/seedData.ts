import type { DatabaseState } from './types';

export const LEGACY_SEED_NAME_MAP: Record<string, string> = {
  'Dr. Henderina Laiskodat, M.Si': 'Mr. X-1 (Simulasi)',
  'Drs. Yoseph Bria, M.M': 'Mr. X-2 (Simulasi)',
  'Maria Goreti Tefa, S.Sos., M.AP': 'Mrs. X-3 (Simulasi)',
  'Ir. Agustinus Ndoen, M.T': 'Mr. X-4 (Simulasi)',
  'Selfiana Kase, S.IP., M.Si': 'Mrs. X-5 (Simulasi)',
  'Melkianus Fanggidae, S.Kom': 'Mr. X-6 (Simulasi)',
  'Fransiska M. Neno, S.E': 'Mrs. X-7 (Simulasi)',
  'Yohanes Baptista Koten, S.Pd': 'Mr. X-8 (Simulasi)',
  'Elisabeth Ratu Djami, A.Md': 'Mrs. X-9 (Simulasi)',
};

export function anonymizeLegacySeedData(state: DatabaseState): DatabaseState {
  if (!Array.isArray(state.ref_pegawai)) return state;
  let changed = false;
  const nextPegawai = state.ref_pegawai.map((p) => {
    const mapped = LEGACY_SEED_NAME_MAP[p.nama];
    if (mapped) {
      changed = true;
      return { ...p, nama: mapped };
    }
    return p;
  });
  return changed ? { ...state, ref_pegawai: nextPegawai } : state;
}

export function createSeedData(): DatabaseState {
  return {
    // 1. ref_pegawai (Struktur BPSDM Provinsi NTT — Nama Pegawai Dianonimkan untuk Simulasi)
    ref_pegawai: [
      {
        nip: '197004121996031004',
        nama: 'Mr. X-1 (Simulasi)',
        id_jabatan: 'JBT-001',
        nama_jabatan: 'Kepala BPSDM Provinsi NTT',
        unit_kerja: 'Pimpinan Tinggi Pratama BPSDM Prov. NTT',
        atasan_langsung_nip: null,
      },
      {
        nip: '197408191999031002',
        nama: 'Mr. X-2 (Simulasi)',
        id_jabatan: 'JBT-002',
        nama_jabatan: 'Sekretaris BPSDM Provinsi NTT',
        unit_kerja: 'Sekretariat BPSDM Prov. NTT',
        atasan_langsung_nip: '197004121996031004',
      },
      {
        nip: '197611052001122001',
        nama: 'Mrs. X-3 (Simulasi)',
        id_jabatan: 'JBT-003',
        nama_jabatan: 'Kepala Bidang Pengembangan Kompetensi Manajerial',
        unit_kerja: 'Bidang Pengembangan Kompetensi Manajerial',
        atasan_langsung_nip: '197004121996031004',
      },
      {
        nip: '197803222003121003',
        nama: 'Mr. X-4 (Simulasi)',
        id_jabatan: 'JBT-004',
        nama_jabatan: 'Kepala Bidang Pengembangan Kompetensi Teknis & Fungsional',
        unit_kerja: 'Bidang Pengembangan Kompetensi Teknis & Fungsional',
        atasan_langsung_nip: '197004121996031004',
      },
      {
        nip: '198106142006042005',
        nama: 'Mrs. X-5 (Simulasi)',
        id_jabatan: 'JBT-005',
        nama_jabatan: 'Kepala Bidang Sertifikasi Kompetensi & Pengelolaan Kelembagaan',
        unit_kerja: 'Bidang Sertifikasi & Pengelolaan Kelembagaan',
        atasan_langsung_nip: '197004121996031004',
      },
      {
        nip: '198509102010011008',
        nama: 'Mr. X-6 (Simulasi)',
        id_jabatan: 'JBT-006',
        nama_jabatan: 'Analis Pengembangan Kompetensi ASN Ahli Muda',
        unit_kerja: 'Bidang Pengembangan Kompetensi Manajerial',
        atasan_langsung_nip: '197611052001122001',
      },
      {
        nip: '198902182014032004',
        nama: 'Mrs. X-7 (Simulasi)',
        id_jabatan: 'JBT-007',
        nama_jabatan: 'Perencana Ahli Muda',
        unit_kerja: 'Sekretariat BPSDM Prov. NTT',
        atasan_langsung_nip: '197408191999031002',
      },
      {
        nip: '199207252019031006',
        nama: 'Mr. X-8 (Simulasi)',
        id_jabatan: 'JBT-008',
        nama_jabatan: 'Pengolah Data & Kurikulum Diklat (Pelaksana)',
        unit_kerja: 'Bidang Pengembangan Kompetensi Teknis & Fungsional',
        atasan_langsung_nip: '197803222003121003',
      },
      {
        nip: '199512032020122009',
        nama: 'Mrs. X-9 (Simulasi)',
        id_jabatan: 'JBT-009',
        nama_jabatan: 'Pengadministrasi Umum & Sarana Diklat (Pelaksana)',
        unit_kerja: 'Bidang Pengembangan Kompetensi Teknis & Fungsional',
        atasan_langsung_nip: '197803222003121003',
      },
    ],

    // 2. ref_kode_rekening (Nomenklatur Kepmendagri 050-5889 Urusan Penunjang Kepegawaian & Diklat)
    ref_kode_rekening: [
      {
        kode_rekening: '5.04.01',
        jenis: 'PROGRAM',
        nomenklatur_kepmendagri: 'Program Penunjang Urusan Pemerintahan Daerah Provinsi',
      },
      {
        kode_rekening: '5.04.02',
        jenis: 'PROGRAM',
        nomenklatur_kepmendagri: 'Program Pengembangan Sumber Daya Manusia',
      },
      {
        kode_rekening: '5.04.02.1.01',
        jenis: 'KEGIATAN',
        nomenklatur_kepmendagri: 'Pengembangan Kompetensi Manajerial dan Fungsional ASN Daerah Provinsi',
      },
      {
        kode_rekening: '5.04.02.1.02',
        jenis: 'KEGIATAN',
        nomenklatur_kepmendagri: 'Sertifikasi, Kelembagaan, Pengembangan Kompetensi Teknis dan Dasar ASN',
      },
      {
        kode_rekening: '5.04.02.1.01.0001',
        jenis: 'SUBKEGIATAN',
        nomenklatur_kepmendagri:
          'Penyelenggaraan Pelatihan Kepemimpinan Administrator (PKA) & Pengawas (PKP)',
      },
      {
        kode_rekening: '5.04.02.1.02.0002',
        jenis: 'SUBKEGIATAN',
        nomenklatur_kepmendagri:
          'Penyelenggaraan Pelatihan Dasar (Latsar) CPNS & Orientasi PPPK Provinsi NTT',
      },
      {
        kode_rekening: '5.04.02.1.02.0004',
        jenis: 'SUBKEGIATAN',
        nomenklatur_kepmendagri:
          'Penyelenggaraan Pengembangan Kompetensi Teknis Inti & Fungsional Perangkat Daerah',
      },
      {
        kode_rekening: '5.04.02.1.02.0007',
        jenis: 'SUBKEGIATAN',
        nomenklatur_kepmendagri:
          'Fasilitasi Sertifikasi Kompetensi & Akreditasi Lembaga Pelatihan Daerah',
      },
      {
        kode_rekening: '5.04.01.1.07.0006',
        jenis: 'SUBKEGIATAN',
        nomenklatur_kepmendagri:
          'Pengadaan Perlengkapan Mess & Asrama Diklat Kampus Oebufu Kupang',
      },
    ],

    // 3. rpjmd_sasaran_daerah
    rpjmd_sasaran_daerah: [
      {
        id_sasaran_daerah: 'RPJMD-SD-01',
        periode_tahun: '2025-2029',
        visi_misi:
          'NTT Maju, Sehat, Cerdas, Sejahtera, dan Berkelanjutan — Misi 5: Mewujudkan Tata Kelola Pemerintahan yang Bersih, Profesional, dan Melayani',
        uraian_sasaran:
          'Meningkatnya Profesionalitas, Integritas, dan Kapabilitas Birokrasi Pemerintah Provinsi Nusa Tenggara Timur',
      },
    ],

    // 4. rpjmd_iku_daerah
    rpjmd_iku_daerah: [
      {
        id_iku_daerah: 'RPJMD-IKU-01',
        id_sasaran_daerah: 'RPJMD-SD-01',
        indikator_iku: 'Indeks Reformasi Birokrasi & Indeks Profesionalitas ASN Provinsi NTT',
        formula: '(Skor Indeks RB x 50%) + (Skor IP-ASN Rata-rata OPD x 50%)',
        target_5_tahun: 82.5,
        satuan: 'Poin',
      },
    ],

    // 5. renstra_sasaran_opd
    renstra_sasaran_opd: [
      {
        id_sasaran_opd: 'RENSTRA-SO-01',
        id_sasaran_daerah: 'RPJMD-SD-01',
        uraian_tujuan:
          'Meningkatkan kualitas sumber daya aparatur yang kompeten, adaptif, dan berdaya saing di lingkungan Pemerintah Provinsi NTT',
        uraian_sasaran_bpsdm:
          'Meningkatnya Indeks Profesionalitas dan Pemenuhan Jam Pelajaran (20 JP/Tahun) ASN Pemerintah Provinsi NTT',
      },
      {
        id_sasaran_opd: 'RENSTRA-SO-02',
        id_sasaran_daerah: 'RPJMD-SD-01',
        uraian_tujuan:
          'Mewujudkan lembaga pelatihan ASN daerah yang terakreditasi unggul dan berbasis digital (NTT Corporate University)',
        uraian_sasaran_bpsdm:
          'Meningkatnya Mutu Kelembagaan, Sertifikasi Kompetensi, dan Tata Kelola Pelatihan ASN Berbasis Digital',
      },
    ],

    // 6. renstra_iku_opd
    renstra_iku_opd: [
      {
        id_iku_opd: 'IKU-OPD-01',
        id_sasaran_opd: 'RENSTRA-SO-01',
        nama_iku_kaban: 'Indeks Profesionalitas ASN (IP-ASN) Pemerintah Provinsi NTT',
        formula:
          'Rata-rata bobot Kualifikasi (25%) + Kompetensi (40%) + Kinerja (30%) + Disiplin (5%) seluruh ASN Prov. NTT',
        target_5_tahun: 85,
        satuan: 'Poin',
      },
      {
        id_iku_opd: 'IKU-OPD-02',
        id_sasaran_opd: 'RENSTRA-SO-01',
        nama_iku_kaban:
          'Persentase ASN Pemprov NTT yang Memenuhi Hak Pengembangan Kompetensi Minimal 20 JP/Tahun',
        formula: '(Jumlah ASN memenuhi >= 20 JP / Total ASN Pemprov NTT) x 100%',
        target_5_tahun: 80,
        satuan: 'Persen',
      },
      {
        id_iku_opd: 'IKU-OPD-03',
        id_sasaran_opd: 'RENSTRA-SO-02',
        nama_iku_kaban: 'Persentase Program Pelatihan Terakreditasi LAN-RI & ASN Tersertifikasi',
        formula: '(Jumlah Program Terakreditasi A/B / Total Program Diklat BPSDM) x 100%',
        target_5_tahun: 90,
        satuan: 'Persen',
      },
    ],

    // 7. renstra_program_subkeg
    renstra_program_subkeg: [
      {
        id_subkeg_renstra: 'SUBKEG-01',
        id_sasaran_opd: 'RENSTRA-SO-01',
        kode_rekening: '5.04.02.1.01.0001',
        pagu_indikatif_5th: 12500000000,
        target_indikatif_5th: 600,
      },
      {
        id_subkeg_renstra: 'SUBKEG-02',
        id_sasaran_opd: 'RENSTRA-SO-01',
        kode_rekening: '5.04.02.1.02.0002',
        pagu_indikatif_5th: 16200000000,
        target_indikatif_5th: 2250,
      },
      {
        id_subkeg_renstra: 'SUBKEG-03',
        id_sasaran_opd: 'RENSTRA-SO-01',
        kode_rekening: '5.04.02.1.02.0004',
        pagu_indikatif_5th: 9800000000,
        target_indikatif_5th: 1800,
      },
      {
        id_subkeg_renstra: 'SUBKEG-04',
        id_sasaran_opd: 'RENSTRA-SO-02',
        kode_rekening: '5.04.02.1.02.0007',
        pagu_indikatif_5th: 4500000000,
        target_indikatif_5th: 500,
      },
      {
        id_subkeg_renstra: 'SUBKEG-05',
        id_sasaran_opd: 'RENSTRA-SO-02',
        kode_rekening: '5.04.01.1.07.0006',
        pagu_indikatif_5th: 2100000000,
        target_indikatif_5th: 5,
      },
    ],

    // 8. pokin_node (Pohon Kinerja BPSDM NTT)
    // ANOMALI 1: PKN-006 sengaja tidak memiliki pengawal di mph_matriks_peran!
    pokin_node: [
      {
        id_pokin: 'PKN-001',
        id_sasaran_opd: 'RENSTRA-SO-01',
        parent_pokin_id: null,
        level: 1,
        narasi_kondisi_csf:
          'Terwujudnya ASN Provinsi NTT yang Profesional, Berkompeten Minimal 20 JP/Tahun, dan Berkinerja Tinggi',
        jenis_cascading: 'DIRECT',
      },
      {
        id_pokin: 'PKN-002',
        id_sasaran_opd: 'RENSTRA-SO-01',
        parent_pokin_id: 'PKN-001',
        level: 2,
        narasi_kondisi_csf:
          'Meningkatnya Kapasitas Kepemimpinan & Manajerial Pejabat Administrator (PKA) dan Pengawas (PKP) Pemprov NTT',
        jenis_cascading: 'DIRECT',
      },
      {
        id_pokin: 'PKN-003',
        id_sasaran_opd: 'RENSTRA-SO-01',
        parent_pokin_id: 'PKN-001',
        level: 2,
        narasi_kondisi_csf:
          'Meningkatnya Kelulusan, Karakter BerAKHLAK, dan Kompetensi Teknis Dasar CPNS/PPPK serta ASN Perangkat Daerah',
        jenis_cascading: 'DIRECT',
      },
      {
        id_pokin: 'PKN-004',
        id_sasaran_opd: 'RENSTRA-SO-01',
        parent_pokin_id: 'PKN-003',
        level: 3,
        narasi_kondisi_csf:
          'Tersedianya Kurikulum, Bahan Ajar Digital, dan Evaluasi Pasca-Pelatihan Berbasis Kesenjangan Kompetensi OPD NTT',
        jenis_cascading: 'NON_DIRECT',
      },
      {
        id_pokin: 'PKN-005',
        id_sasaran_opd: 'RENSTRA-SO-02',
        parent_pokin_id: null,
        level: 1,
        narasi_kondisi_csf:
          'Terwujudnya Penjaminan Mutu Akreditasi Lembaga Pelatihan dan Sertifikasi Kompetensi ASN Terstandar Nasional',
        jenis_cascading: 'DIRECT',
      },
      {
        id_pokin: 'PKN-006',
        id_sasaran_opd: 'RENSTRA-SO-02',
        parent_pokin_id: 'PKN-005',
        level: 2,
        narasi_kondisi_csf:
          'Terwujudnya Ekosistem NTT Corporate University & Learning Management System (LMS) Terintegrasi Seluruh Kabupaten/Kota',
        jenis_cascading: 'NON_DIRECT',
      },
    ],

    // 9. pokin_tagging_subkeg
    // Catatan: SUBKEG-05 (Pengadaan Perlengkapan Mess) sengaja TIDAK di-tagging ke Pokin manapun!
    pokin_tagging_subkeg: [
      {
        id_tagging: 'TAG-001',
        id_pokin: 'PKN-002',
        id_subkeg_renstra: 'SUBKEG-01',
        keterangan_dukungan:
          'Mendukung langsung penguatan kepemimpinan pejabat struktural melalui kurikulum PKA dan PKP berbasis proyek perubahan.',
      },
      {
        id_tagging: 'TAG-002',
        id_pokin: 'PKN-003',
        id_subkeg_renstra: 'SUBKEG-02',
        keterangan_dukungan:
          'Membentuk nilai dasar ASN BerAKHLAK bagi CPNS dan PPPK baru Pemprov NTT.',
      },
      {
        id_tagging: 'TAG-003',
        id_pokin: 'PKN-004',
        id_subkeg_renstra: 'SUBKEG-03',
        keterangan_dukungan:
          'Menutup gap kompetensi teknis spesifik OPD (kesehatan, pendidikan, perencanaan, keuangan daerah).',
      },
      {
        id_tagging: 'TAG-004',
        id_pokin: 'PKN-005',
        id_subkeg_renstra: 'SUBKEG-04',
        keterangan_dukungan:
          'Menjamin kualitas akreditasi lembaga pelatihan LAN-RI dan uji sertifikasi kompetensi aparatur.',
      },
    ],

    // 10. renja_dpa_tahunan (Tahun Anggaran 2026)
    // ANOMALI 2: DPA-2026-05 (Pagu Rp 485.000.000) adalah ANGGARAN TANPA TUAN (tidak ada di tagging Pokin & tidak ada di PK)
    // ANOMALI 3: DPA-2026-02 target_tahunan = 450, tetapi di PK-2026-02 target_pk_tahunan = 380 (TARGET DRIFT)
    renja_dpa_tahunan: [
      {
        id_dpa: 'DPA-2026-01',
        id_subkeg_renstra: 'SUBKEG-01',
        tahun_anggaran: 2026,
        target_tahunan: 120,
        satuan: 'Orang',
        lokasi: 'Kampus BPSDM Prov. NTT, Oebufu — Kota Kupang',
        pagu_definitif_rp: 2450000000,
      },
      {
        id_dpa: 'DPA-2026-02',
        id_subkeg_renstra: 'SUBKEG-02',
        tahun_anggaran: 2026,
        target_tahunan: 450,
        satuan: 'Orang',
        lokasi: 'Kampus BPSDM Prov. NTT & Blended Learning 22 Kab/Kota',
        pagu_definitif_rp: 3180000000,
      },
      {
        id_dpa: 'DPA-2026-03',
        id_subkeg_renstra: 'SUBKEG-03',
        tahun_anggaran: 2026,
        target_tahunan: 360,
        satuan: 'Orang',
        lokasi: 'Provinsi Nusa Tenggara Timur (Kupang, Flores, Sumba)',
        pagu_definitif_rp: 1890000000,
      },
      {
        id_dpa: 'DPA-2026-04',
        id_subkeg_renstra: 'SUBKEG-04',
        tahun_anggaran: 2026,
        target_tahunan: 100,
        satuan: 'Orang',
        lokasi: 'Kota Kupang — BPSDM Provinsi NTT',
        pagu_definitif_rp: 920000000,
      },
      {
        id_dpa: 'DPA-2026-05',
        id_subkeg_renstra: 'SUBKEG-05',
        tahun_anggaran: 2026,
        target_tahunan: 1,
        satuan: 'Paket',
        lokasi: 'Asrama Diklat Oebufu, Kota Kupang',
        pagu_definitif_rp: 485000000,
      },
    ],

    // 11. pk_perjanjian_kinerja
    pk_perjanjian_kinerja: [
      {
        id_pk: 'PK-2026-01',
        id_iku_opd: 'IKU-OPD-01',
        id_dpa: 'DPA-2026-01',
        nip_pihak_1: '197611052001122001',
        nip_pihak_2: '197004121996031004',
        tahun: 2026,
        target_pk_tahunan: 120,
        pagu_anggaran_pk: 2450000000,
        status_dokumen: 'DISETUJUI',
      },
      {
        id_pk: 'PK-2026-02',
        id_iku_opd: 'IKU-OPD-02',
        id_dpa: 'DPA-2026-02',
        nip_pihak_1: '197803222003121003',
        nip_pihak_2: '197004121996031004',
        tahun: 2026,
        target_pk_tahunan: 380, // TARGET DRIFT: DPA = 450, PK = 380!
        pagu_anggaran_pk: 3180000000,
        status_dokumen: 'DISETUJUI',
      },
      {
        id_pk: 'PK-2026-03',
        id_iku_opd: 'IKU-OPD-02',
        id_dpa: 'DPA-2026-03',
        nip_pihak_1: '197803222003121003',
        nip_pihak_2: '197004121996031004',
        tahun: 2026,
        target_pk_tahunan: 360,
        pagu_anggaran_pk: 1890000000,
        status_dokumen: 'DISETUJUI',
      },
      {
        id_pk: 'PK-2026-04',
        id_iku_opd: 'IKU-OPD-03',
        id_dpa: 'DPA-2026-04',
        nip_pihak_1: '198106142006042005',
        nip_pihak_2: '197004121996031004',
        tahun: 2026,
        target_pk_tahunan: 100,
        pagu_anggaran_pk: 920000000,
        status_dokumen: 'DISETUJUI',
      },
    ],

    // 12. pk_rencana_aksi
    pk_rencana_aksi: [
      {
        id_renaksi: 'RA-2026-01',
        id_pk: 'PK-2026-01',
        uraian_renaksi: 'Pelaksanaan PKA Angkatan I-II & PKP Angkatan I-II beserta Implementasi Aksi Perubahan',
        target_tw1: 20,
        target_tw2: 40,
        target_tw3: 40,
        target_tw4: 20,
      },
      {
        id_renaksi: 'RA-2026-02',
        id_pk: 'PK-2026-02',
        uraian_renaksi: 'Penyelenggaraan Latsar CPNS Blended Learning & Orientasi PPPK Pemprov NTT',
        target_tw1: 80,
        target_tw2: 120,
        target_tw3: 100,
        target_tw4: 80,
      },
      {
        id_renaksi: 'RA-2026-03',
        id_pk: 'PK-2026-03',
        uraian_renaksi: 'Diklat Teknis Inti Perencanaan, Keuangan Daerah, dan Digitalisasi Layanan Publik',
        target_tw1: 90,
        target_tw2: 90,
        target_tw3: 100,
        target_tw4: 80,
      },
      {
        id_renaksi: 'RA-2026-04',
        id_pk: 'PK-2026-04',
        uraian_renaksi: 'Uji Sertifikasi Kompetensi PBJ/Pemerintahan Dalam Negeri & Re-Akreditasi Program LAN-RI',
        target_tw1: 20,
        target_tw2: 30,
        target_tw3: 30,
        target_tw4: 20,
      },
    ],

    // 13. mph_matriks_peran (Semua wajib punya id_pokin & id_pk)
    mph_matriks_peran: [
      {
        id_rhk_mph: 'RHK-001',
        id_pokin: 'PKN-001',
        id_pk: 'PK-2026-01',
        nip: '197004121996031004',
        parent_rhk_id: null,
        peran_tim: 'Pengarah & Penanggung Jawab Utama (Kepala BPSDM)',
        narasi_rhk_intermediasi:
          'Meningkatnya Indeks Profesionalitas ASN dan Pemenuhan Kompetensi Manajerial serta Teknis Pemprov NTT',
      },
      {
        id_rhk_mph: 'RHK-002',
        id_pokin: 'PKN-002',
        id_pk: 'PK-2026-01',
        nip: '197611052001122001',
        parent_rhk_id: 'RHK-001',
        peran_tim: 'Ketua Tim Kerja Pengembangan Kompetensi Manajerial',
        narasi_rhk_intermediasi:
          'Terselenggaranya administrasi surat-menyurat undangan rapat koordinasi persiapan diklat kepemimpinan', // ANOMALI SEMANTIK 1: Pimpinan memakai output administratif!
      },
      {
        id_rhk_mph: 'RHK-003',
        id_pokin: 'PKN-003',
        id_pk: 'PK-2026-02',
        nip: '197803222003121003',
        parent_rhk_id: 'RHK-001',
        peran_tim: 'Ketua Tim Kerja Pengembangan Kompetensi Teknis & Dasar',
        narasi_rhk_intermediasi:
          'Meningkatnya kelulusan dan penguasaan kompetensi inti peserta Latsar CPNS, PPPK, dan Diklat Teknis OPD NTT',
      },
      {
        id_rhk_mph: 'RHK-004',
        id_pokin: 'PKN-005',
        id_pk: 'PK-2026-04',
        nip: '198106142006042005',
        parent_rhk_id: 'RHK-001',
        peran_tim: 'Ketua Tim Kerja Sertifikasi & Penjaminan Mutu Kelembagaan',
        narasi_rhk_intermediasi:
          'Terwujudnya program pelatihan terakreditasi kategori A/B oleh LAN-RI serta meningkatnya ASN tersertifikasi kompetensi',
      },
      {
        id_rhk_mph: 'RHK-005',
        id_pokin: 'PKN-002',
        id_pk: 'PK-2026-01',
        nip: '198509102010011008',
        parent_rhk_id: 'RHK-002',
        peran_tim: 'Anggota Tim — Analis Kurikulum & Evaluasi Aksi Perubahan',
        narasi_rhk_intermediasi:
          'Tersedianya hasil evaluasi implementasi aksi perubahan alumni PKA/PKP yang berdampak pada kinerja OPD asal',
      },
      {
        id_rhk_mph: 'RHK-006',
        id_pokin: 'PKN-004',
        id_pk: 'PK-2026-03',
        nip: '199207252019031006',
        parent_rhk_id: 'RHK-003',
        peran_tim: 'Anggota Tim — Pengolah Data & Modul Pelatihan Teknis',
        narasi_rhk_intermediasi:
          'Tersusunnya peta analisis kebutuhan diklat (AKD) dan modul digital pelatihan teknis sesuai kesenjangan kompetensi OPD NTT',
      },
      {
        id_rhk_mph: 'RHK-007',
        id_pokin: 'PKN-003',
        id_pk: 'PK-2026-02',
        nip: '199512032020122009',
        parent_rhk_id: 'RHK-003',
        peran_tim: 'Anggota Tim — Dukungan Umum Bidang Teknis',
        narasi_rhk_intermediasi:
          'Terselenggaranya kebersihan taman halaman depan dan pengecatan pagar aula kantor BPSDM setiap triwulan', // ANOMALI SEMANTIK 2: Putus kausalitas dengan PKN-003 (Kompetensi Teknis ASN)!
      },
    ],

    // 14. skp_tahunan
    skp_tahunan: [
      {
        id_skp: 'SKP-2026-01',
        nip: '197004121996031004',
        nip_penilai: '197004121996031004',
        tahun: 2026,
        periode_awal: '2026-01-01',
        periode_akhir: '2026-12-31',
        status_persetujuan: 'DISETUJUI',
      },
      {
        id_skp: 'SKP-2026-02',
        nip: '197611052001122001',
        nip_penilai: '197004121996031004',
        tahun: 2026,
        periode_awal: '2026-01-01',
        periode_akhir: '2026-12-31',
        status_persetujuan: 'DISETUJUI',
      },
      {
        id_skp: 'SKP-2026-03',
        nip: '197803222003121003',
        nip_penilai: '197004121996031004',
        tahun: 2026,
        periode_awal: '2026-01-01',
        periode_akhir: '2026-12-31',
        status_persetujuan: 'DISETUJUI',
      },
      {
        id_skp: 'SKP-2026-04',
        nip: '198106142006042005',
        nip_penilai: '197004121996031004',
        tahun: 2026,
        periode_awal: '2026-01-01',
        periode_akhir: '2026-12-31',
        status_persetujuan: 'DISETUJUI',
      },
      {
        id_skp: 'SKP-2026-05',
        nip: '198509102010011008',
        nip_penilai: '197611052001122001',
        tahun: 2026,
        periode_awal: '2026-01-01',
        periode_akhir: '2026-12-31',
        status_persetujuan: 'DISETUJUI',
      },
      {
        id_skp: 'SKP-2026-06',
        nip: '199207252019031006',
        nip_penilai: '197803222003121003',
        tahun: 2026,
        periode_awal: '2026-01-01',
        periode_akhir: '2026-12-31',
        status_persetujuan: 'DISETUJUI',
      },
      {
        id_skp: 'SKP-2026-07',
        nip: '199512032020122009',
        nip_penilai: '197803222003121003',
        tahun: 2026,
        periode_awal: '2026-01-01',
        periode_akhir: '2026-12-31',
        status_persetujuan: 'DISETUJUI',
      },
    ],

    // 15. skp_rhk_indikator (Semua wajib punya id_rhk_mph)
    skp_rhk_indikator: [
      {
        id_iki: 'IKI-001',
        id_skp: 'SKP-2026-01',
        id_rhk_mph: 'RHK-001',
        jenis_rhk: 'UTAMA',
        aspek: 'KUALITAS',
        narasi_iki: 'Capaian Skor Indeks Profesionalitas ASN Pemerintah Provinsi NTT',
        target_individu: 82,
        satuan: 'Poin',
        ekspektasi_perilaku: 'Menjadi teladan integritas dan kolaborasi lintas perangkat daerah NTT',
      },
      {
        id_iki: 'IKI-002',
        id_skp: 'SKP-2026-02',
        id_rhk_mph: 'RHK-002',
        jenis_rhk: 'UTAMA',
        aspek: 'KUANTITAS',
        narasi_iki:
          'Jumlah surat undangan rapat koordinasi persiapan diklat kepemimpinan yang ditandatangani dan didistribusikan',
        target_individu: 12,
        satuan: 'Dokumen',
        ekspektasi_perilaku: 'Memastikan surat selesai tepat waktu',
      },
      {
        id_iki: 'IKI-003',
        id_skp: 'SKP-2026-03',
        id_rhk_mph: 'RHK-003',
        jenis_rhk: 'UTAMA',
        aspek: 'KUALITAS',
        narasi_iki:
          'Persentase peserta Latsar CPNS & Diklat Teknis yang lulus dengan predikat minimal Memuaskan dan peningkatan nilai post-test >= 25%',
        target_individu: 95,
        satuan: 'Persen',
        ekspektasi_perilaku: 'Responsif dalam membimbing widyaiswara dan panitia penyelenggara',
      },
      {
        id_iki: 'IKI-004',
        id_skp: 'SKP-2026-04',
        id_rhk_mph: 'RHK-004',
        jenis_rhk: 'UTAMA',
        aspek: 'KUANTITAS',
        narasi_iki:
          'Jumlah ASN Provinsi NTT yang memperoleh sertifikat kompetensi profesi terakreditasi nasional',
        target_individu: 100,
        satuan: 'Orang',
        ekspektasi_perilaku: 'Menjaga objektivitas asesmen dan standar mutu LAN-RI',
      },
      {
        id_iki: 'IKI-005',
        id_skp: 'SKP-2026-05',
        id_rhk_mph: 'RHK-005',
        jenis_rhk: 'UTAMA',
        aspek: 'KUALITAS',
        narasi_iki:
          'Persentase proyek aksi perubahan alumni PKA/PKP yang terimplementasi nyata pada OPD Provinsi NTT',
        target_individu: 90,
        satuan: 'Persen',
        ekspektasi_perilaku: 'Proaktif melakukan monitoring lapangan dan pendampingan teknis',
      },
      {
        id_iki: 'IKI-006',
        id_skp: 'SKP-2026-06',
        id_rhk_mph: 'RHK-006',
        jenis_rhk: 'UTAMA',
        aspek: 'KUANTITAS',
        narasi_iki:
          'Jumlah modul kurikulum pelatihan teknis digital yang divalidasi berdasarkan dokumen Analisis Kebutuhan Diklat (AKD)',
        target_individu: 12,
        satuan: 'Modul',
        ekspektasi_perilaku: 'Adaptif mengadopsi metode pembelajaran micro-learning digital',
      },
      {
        id_iki: 'IKI-007',
        id_skp: 'SKP-2026-07',
        id_rhk_mph: 'RHK-007',
        jenis_rhk: 'UTAMA',
        aspek: 'KUANTITAS',
        narasi_iki:
          'Jumlah kegiatan pembersihan taman halaman depan dan pengecatan pagar aula kantor BPSDM Provinsi NTT',
        target_individu: 4,
        satuan: 'Kegiatan',
        ekspektasi_perilaku: 'Menjaga kerapihan lingkungan kerja kantor',
      },
    ],

    // 16. skp_perilaku_kerja (Core Values ASN BerAKHLAK)
    skp_perilaku_kerja: [
      {
        id_perilaku: 'PRL-001',
        id_skp: 'SKP-2026-01',
        nilai_berakhlak: 'Berorientasi Pelayanan',
        ekspektasi_khusus: 'Memastikan seluruh layanan pengembangan kompetensi ASN NTT cepat, transparan, dan bebas pungli.',
      },
      {
        id_perilaku: 'PRL-002',
        id_skp: 'SKP-2026-02',
        nilai_berakhlak: 'Akuntabel',
        ekspektasi_khusus: 'Mempertanggungjawabkan penggunaan anggaran PKA/PKP berbasis output dan outcome nyata.',
      },
      {
        id_perilaku: 'PRL-003',
        id_skp: 'SKP-2026-03',
        nilai_berakhlak: 'Kompeten',
        ekspektasi_khusus: 'Terus memperbarui kurikulum pelatihan teknis sesuai dinamika regulasi pemerintahan daerah.',
      },
      {
        id_perilaku: 'PRL-004',
        id_skp: 'SKP-2026-04',
        nilai_berakhlak: 'Harmonis',
        ekspektasi_khusus: 'Membangun sinergi konstruktif dengan asesor LAN-RI dan BKD Kabupaten/Kota se-NTT.',
      },
      {
        id_perilaku: 'PRL-005',
        id_skp: 'SKP-2026-05',
        nilai_berakhlak: 'Adaptif',
        ekspektasi_khusus: 'Mengoptimalkan platform digital untuk pelacakan pasca-diklat alumni di wilayah kepulauan NTT.',
      },
      {
        id_perilaku: 'PRL-006',
        id_skp: 'SKP-2026-06',
        nilai_berakhlak: 'Kolaboratif',
        ekspektasi_khusus: 'Berkoordinasi aktif dengan widyaiswara dan perangkat daerah dalam penyusunan AKD.',
      },
      {
        id_perilaku: 'PRL-007',
        id_skp: 'SKP-2026-07',
        nilai_berakhlak: 'Loyal',
        ekspektasi_khusus: 'Menjaga kerahasiaan data administrasi peserta dan disiplin jam kerja ASN.',
      },
    ],

    // 17. realisasi_dialog_tw
    // ANOMALI 5: REAL-005 memiliki angka_realisasi > 0 tetapi url_bukti_dukung & umpan_balik_atasan KOSONG!
    // REAL-006 juga memiliki angka_realisasi > 0 dengan url_bukti_dukung KOSONG!
    realisasi_dialog_tw: [
      {
        id_realisasi: 'REAL-001',
        id_iki: 'IKI-001',
        id_renaksi: 'RA-2026-01',
        nip: '197004121996031004',
        triwulan: 1,
        angka_realisasi: 79,
        url_bukti_dukung: 'https://e-kinerja.bpsdm.nttprov.go.id/bukti/2026/ip-asn-tw1.pdf',
        tanggal_dialog: '2026-04-06',
        umpan_balik_atasan: 'Progres koordinasi IP-ASN dengan BKD berjalan baik, perlu percepatan pemenuhan 20 JP di OPD teknis.',
      },
      {
        id_realisasi: 'REAL-002',
        id_iki: 'IKI-002',
        id_renaksi: 'RA-2026-01',
        nip: '197611052001122001',
        triwulan: 1,
        angka_realisasi: 6,
        url_bukti_dukung: 'https://e-kinerja.bpsdm.nttprov.go.id/bukti/2026/undangan-rakor-tw1.pdf',
        tanggal_dialog: '2026-04-07',
        umpan_balik_atasan: 'Distribusi undangan lancar, namun agar mulai merumuskan indikator kualitas hasil diklat pada revisi SKP.',
      },
      {
        id_realisasi: 'REAL-003',
        id_iki: 'IKI-002',
        id_renaksi: 'RA-2026-01',
        nip: '197611052001122001',
        triwulan: 2,
        angka_realisasi: 6,
        url_bukti_dukung: 'https://e-kinerja.bpsdm.nttprov.go.id/bukti/2026/undangan-rakor-tw2.pdf',
        tanggal_dialog: '2026-07-08',
        umpan_balik_atasan: 'Target dokumen surat tercapai 100%.',
      },
      {
        id_realisasi: 'REAL-004',
        id_iki: 'IKI-003',
        id_renaksi: 'RA-2026-02',
        nip: '197803222003121003',
        triwulan: 1,
        angka_realisasi: 94,
        url_bukti_dukung: 'https://e-kinerja.bpsdm.nttprov.go.id/bukti/2026/kelulusan-latsar-tw1.pdf',
        tanggal_dialog: '2026-04-08',
        umpan_balik_atasan: 'Tingkat kelulusan peserta blended learning sangat memuaskan, pertahankan pendampingan mentor.',
      },
      {
        id_realisasi: 'REAL-005',
        id_iki: 'IKI-004',
        id_renaksi: 'RA-2026-04',
        nip: '198106142006042005',
        triwulan: 2,
        angka_realisasi: 98,
        url_bukti_dukung: '', // ANOMALI: Realisasi tanpa bukti dukung & tanpa umpan balik!
        tanggal_dialog: '2026-07-09',
        umpan_balik_atasan: '',
      },
      {
        id_realisasi: 'REAL-006',
        id_iki: 'IKI-005',
        id_renaksi: 'RA-2026-01',
        nip: '198509102010011008',
        triwulan: 2,
        angka_realisasi: 88,
        url_bukti_dukung: '', // ANOMALI: Realisasi tanpa URL bukti dukung!
        tanggal_dialog: '2026-07-10',
        umpan_balik_atasan: 'Laporan monitoring alumni PKA cukup komprehensif, segera unggah tautan eviden resmi.',
      },
      {
        id_realisasi: 'REAL-007',
        id_iki: 'IKI-006',
        id_renaksi: 'RA-2026-03',
        nip: '199207252019031006',
        triwulan: 1,
        angka_realisasi: 6,
        url_bukti_dukung: 'https://e-kinerja.bpsdm.nttprov.go.id/bukti/2026/modul-akd-tw1.pdf',
        tanggal_dialog: '2026-04-09',
        umpan_balik_atasan: 'Enam modul digital selesai tervalidasi widyaiswara utama.',
      },
      {
        id_realisasi: 'REAL-008',
        id_iki: 'IKI-006',
        id_renaksi: 'RA-2026-03',
        nip: '199207252019031006',
        triwulan: 2,
        angka_realisasi: 6,
        url_bukti_dukung: 'https://e-kinerja.bpsdm.nttprov.go.id/bukti/2026/modul-akd-tw2.pdf',
        tanggal_dialog: '2026-07-10',
        umpan_balik_atasan: 'Seluruh 12 modul digital telah terunggah ke portal pembelajaran.',
      },
      {
        id_realisasi: 'REAL-009',
        id_iki: 'IKI-007',
        id_renaksi: 'RA-2026-02',
        nip: '199512032020122009',
        triwulan: 2,
        angka_realisasi: 4,
        url_bukti_dukung: 'https://e-kinerja.bpsdm.nttprov.go.id/bukti/2026/dokumentasi-taman.pdf',
        tanggal_dialog: '2026-07-11',
        umpan_balik_atasan: 'Taman dan pagar aula sudah dicat rapi.',
      },
    ],

    // 18. evaluasi_pegawai
    // ANOMALI 4 (PARADOKS CAPAIAN): Rata-rata persen_capaian SKP pegawai >= 95% (97.9%),
    // namun capaian IKU Kepala BPSDM di LKjIP (LKJIP-2026-01) hanya 74.5% (< 80%)!
    evaluasi_pegawai: [
      {
        id_evaluasi: 'EVAL-001',
        id_skp: 'SKP-2026-01',
        persen_capaian: 96.3,
        rating_hasil_kerja: 'SESUAI_EKSPEKTASI',
        rating_perilaku: 'DI_ATAS_EKSPEKTASI',
        predikat_kinerja: 'BAIK',
      },
      {
        id_evaluasi: 'EVAL-002',
        id_skp: 'SKP-2026-02',
        persen_capaian: 100.0,
        rating_hasil_kerja: 'DI_ATAS_EKSPEKTASI',
        rating_perilaku: 'SESUAI_EKSPEKTASI',
        predikat_kinerja: 'BAIK',
      },
      {
        id_evaluasi: 'EVAL-003',
        id_skp: 'SKP-2026-03',
        persen_capaian: 98.9,
        rating_hasil_kerja: 'DI_ATAS_EKSPEKTASI',
        rating_perilaku: 'DI_ATAS_EKSPEKTASI',
        predikat_kinerja: 'SANGAT_BAIK',
      },
      {
        id_evaluasi: 'EVAL-004',
        id_skp: 'SKP-2026-04',
        persen_capaian: 98.0,
        rating_hasil_kerja: 'DI_ATAS_EKSPEKTASI',
        rating_perilaku: 'SESUAI_EKSPEKTASI',
        predikat_kinerja: 'BAIK',
      },
      {
        id_evaluasi: 'EVAL-005',
        id_skp: 'SKP-2026-05',
        persen_capaian: 97.8,
        rating_hasil_kerja: 'SESUAI_EKSPEKTASI',
        rating_perilaku: 'DI_ATAS_EKSPEKTASI',
        predikat_kinerja: 'BAIK',
      },
      {
        id_evaluasi: 'EVAL-006',
        id_skp: 'SKP-2026-06',
        persen_capaian: 100.0,
        rating_hasil_kerja: 'DI_ATAS_EKSPEKTASI',
        rating_perilaku: 'DI_ATAS_EKSPEKTASI',
        predikat_kinerja: 'SANGAT_BAIK',
      },
      {
        id_evaluasi: 'EVAL-007',
        id_skp: 'SKP-2026-07',
        persen_capaian: 100.0,
        rating_hasil_kerja: 'DI_ATAS_EKSPEKTASI',
        rating_perilaku: 'SESUAI_EKSPEKTASI',
        predikat_kinerja: 'BAIK',
      },
    ],

    // 19. lkjip_capaian_opd
    lkjip_capaian_opd: [
      {
        id_lkjip: 'LKJIP-2026-01',
        id_iku_opd: 'IKU-OPD-01',
        id_pk: 'PK-2026-01',
        tahun: 2026,
        realisasi_iku_opd: 63.3,
        persen_capaian_iku: 74.5, // < 80% -> Memicu Paradoks Capaian!
        analisis_faktor:
          'Capaian Indeks Profesionalitas ASN Pemprov NTT baru mencapai 63,3 poin (74,5% dari target Renstra 85 poin) karena sebagian indikator SKP di tingkat bidang masih berorientasi output administratif dan belum mengukur dampak pasca-pelatihan terhadap dimensi kompetensi IP-ASN.',
      },
      {
        id_lkjip: 'LKJIP-2026-02',
        id_iku_opd: 'IKU-OPD-02',
        id_pk: 'PK-2026-02',
        tahun: 2026,
        realisasi_iku_opd: 66.4,
        persen_capaian_iku: 83.0,
        analisis_faktor:
          'Pemenuhan minimal 20 JP/tahun bagi ASN di wilayah kepulauan NTT terkendala perbedaan target antara DPA (450 peserta) dan PK (380 peserta) serta keterbatasan konektivitas blended learning.',
      },
      {
        id_lkjip: 'LKJIP-2026-03',
        id_iku_opd: 'IKU-OPD-03',
        id_pk: 'PK-2026-04',
        tahun: 2026,
        realisasi_iku_opd: 82.0,
        persen_capaian_iku: 91.1,
        analisis_faktor:
          'Sebagian besar program pelatihan inti telah memenuhi standar akreditasi LAN-RI kategori B/A, namun pengunggahan bukti dukung sertifikasi triwulanan perlu ditertibkan.',
      },
    ],
  };
}
