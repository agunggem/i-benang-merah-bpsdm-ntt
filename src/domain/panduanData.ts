import { computeDashboardMetrics, traceAllValueForMoney } from './analytics';
import { formatRupiah } from './formatters';
import type { DatabaseState } from './types';

export interface ManualSection {
  nomor: string;
  judul: string;
  ringkasan: string;
  poin: string[];
}

export interface VoiceOverSegment {
  id: string;
  langkah: string;
  waktu: string;
  startSec: number;
  endSec: number;
  judul: string;
  visual: string;
  narasi: string;
}

export interface SpbeDomainRow {
  domain: string;
  komponen: string;
  implementasi_si_benang_merah: string;
  referensi_regulasi: string;
}

export interface SopStepRow {
  no: number;
  aktivitas: string;
  pelaksana: string;
  kelengkapan: string;
  waktu: string;
  output: string;
}

export const MANUAL_SECTIONS: ManualSection[] = [
  {
    nomor: 'BAB I',
    judul: 'Pendahuluan & Dasar Hukum',
    ringkasan:
      'SI-BENANG MERAH adalah Sistem Perencanaan dan Kinerja ASN Terintegrasi milik Badan Pengembangan Sumber Daya Manusia (BPSDM) Provinsi Nusa Tenggara Timur yang menjamin keterkaitan utuh dari dokumen perencanaan daerah hingga laporan akuntabilitas kinerja.',
    poin: [
      'PermenPANRB Nomor 6 Tahun 2022 tentang Pengelolaan Kinerja Pegawai Aparatur Sipil Negara.',
      'PermenPANRB Nomor 89 Tahun 2021 tentang Penjenjangan Kinerja Instansi Pemerintah (Pohon Kinerja).',
      'Peraturan Presiden Nomor 29 Tahun 2014 tentang Sistem Akuntabilitas Kinerja Instansi Pemerintah (SAKIP).',
      'Peraturan Presiden Nomor 95 Tahun 2018 tentang Sistem Pemerintahan Berbasis Elektronik (SPBE).',
      'Kepmendagri Nomor 050-5889 Tahun 2021 tentang Klasifikasi, Kodefikasi, dan Nomenklatur Perencanaan Pembangunan dan Keuangan Daerah.',
    ],
  },
  {
    nomor: 'BAB II',
    judul: 'Arsitektur 3 Kunci Utama Benang Merah & 19 Entitas ERD',
    ringkasan:
      'Seluruh data aplikasi terikat dalam 19 entitas relasional dengan validasi Primary Key (PK) dan Foreign Key (FK) ketat yang menegakkan 3 kunci akuntabilitas kinerja:',
    poin: [
      'Kunci 1 — Benang Merah Kinerja (Relasi Wajib): Setiap Matriks Peran Hasil (MPH) wajib merujuk Node Pohon Kinerja (id_pokin) dan Perjanjian Kinerja (id_pk). Setiap Indikator Kinerja Individu (IKI) pada SKP wajib merujuk RHK Induk dari MPH (id_rhk_mph). Sistem memblokir penyimpanan apabila relasi kosong.',
      'Kunci 2 — Benang Merah Anggaran (Value for Money): Menelusuri alur Kode Rekening Kepmendagri -> Sub-Kegiatan Renstra -> DPA Tahunan -> Tagging Pohon Kinerja -> Perjanjian Kinerja -> Pegawai & RHK yang dibiayai APBD.',
      'Kunci 3 — Benang Merah Target & Realisasi (Roll-Up Otomatis): Angka realisasi triwulanan pada Dialog Kinerja (realisasi_dialog_tw) dihitung otomatis menjadi capaian SKP, predikat kinerja pegawai, dan agregasi (roll-up) draf LKjIP OPD.',
    ],
  },
  {
    nomor: 'BAB III',
    judul: 'Panduan Operasional Modul 1 s.d. Modul 9',
    ringkasan:
      'Pengelolaan kinerja dilaksanakan berurutan mengikuti siklus tahunan SAKIP dan PermenPANRB No. 6 Tahun 2022:',
    poin: [
      'Master Data: Kelola daftar ASN BPSDM Prov. NTT (NIP, jabatan, atasan langsung) dan Kode Rekening Kepmendagri sebagai rujukan utama.',
      'Modul 1 (RPJMD) & Modul 2 (Renstra BPSDM): Tetapkan Sasaran Daerah, IKU Daerah, Sasaran Strategis BPSDM, IKU Kepala BPSDM, dan Program/Sub-Kegiatan Indikatif 5 tahun.',
      'Modul 3 (Pohon Kinerja): Susun hierarki Critical Success Factor (CSF) Direct/Non-Direct Cascading dan lakukan Tagging Sub-Kegiatan anggaran pada setiap node.',
      'Modul 4 (Renja/DPA) & Modul 5 (PK & Renaksi): Input pagu definitif dan target DPA tahunan, ikat ke Perjanjian Kinerja (PK), lalu bagi target ke Rencana Aksi Triwulan I–IV.',
      'Modul 6 (MPH) & Modul 7 (SKP, IKI & BerAKHLAK): Distribusikan peran tim kerja melalui MPH yang wajib terikat Pokin & PK, lalu turunkan ke IKI SKP dan ekspektasi perilaku BerAKHLAK.',
      'Modul 8 (Dialog & Realisasi TW) & Modul 9 (Evaluasi & LKjIP): Catat realisasi triwulan beserta URL bukti dukung dan umpan balik atasan, lalu klik "Hitung Ulang Roll-Up (Kunci 3)" untuk menyusun Evaluasi Pegawai dan Auto-Draft LKjIP.',
    ],
  },
  {
    nomor: 'BAB IV',
    judul: 'Pengoperasian Audit Benang Merah (Struktural & AI Gemini)',
    ringkasan:
      'Menu Audit Benang Merah berfungsi sebagai sistem peringatan dini (early warning system) sebelum evaluasi SAKIP Inspektorat/KemenPANRB:',
    poin: [
      'Tab 1 — Audit Struktural Otomatis (Real-Time): Mendeteksi 5 anomali yakni (1) Pokin Tanpa Pengawal, (2) Anggaran Tanpa Tuan, (3) Target Drift DPA vs PK, (4) Paradoks Capaian SKP vs LKjIP, dan (5) Realisasi Tanpa Bukti/Dialog.',
      'Tab 2 — Audit Substansi Semantik (Gemini AI): Mengirim rantai Sasaran -> Pokin -> RHK -> IKI ke Gemini API untuk mendeteksi Salah Jenis Indikator (pejabat pimpinan memakai output administratif) dan Putusnya Kausalitas, lengkap dengan tombol "Terapkan Rekomendasi ke IKI".',
    ],
  },
  {
    nomor: 'BAB V',
    judul: 'Manajemen Data, Pencadangan (Backup JSON) & Keamanan',
    ringkasan:
      'Seluruh data tersimpan langsung di penyimpanan lokal peramban (localStorage) agar siap dipakai cepat serta dapat diarsipkan lintas perangkat:',
    poin: [
      'Export JSON: Unduh salinan utuh 19 tabel relasional dalam format berkas .json berkala setiap akhir triwulan.',
      'Import JSON: Unggah berkas cadangan .json; sistem memvalidasi ulang integritas seluruh Primary Key dan Foreign Key sebelum menerapkan data.',
      'Reset Simulasi: Mengembalikan seluruh tabel ke data simulasi resmi BPSDM Provinsi NTT untuk keperluan demo, sosialisasi, atau pelatihan operator.',
    ],
  },
];

export const VOICE_OVER_SEGMENTS: VoiceOverSegment[] = [
  {
    id: 'VO-01',
    langkah: 'Langkah 1 · Dashboard Eksekutif',
    waktu: '00:00 – 00:38',
    startSec: 0,
    endSec: 38,
    judul: 'Pemantauan KPI Pagu DPA 2026, SKP, LKjIP & Anomali',
    visual:
      'Menampilkan Dashboard Eksekutif, 4 kartu KPI utama (Pagu Rp 8,925 M, SKP 98,7%, IKU 82,9%, 6 Anomali), grafik Pagu DPA vs PK, dan grafik IKU LKjIP vs SKP.',
    narasi:
      'Selamat datang pada demonstrasi SI-BENANG MERAH, Sistem Perencanaan dan Kinerja ASN Terintegrasi Badan Pengembangan Sumber Daya Manusia Provinsi Nusa Tenggara Timur berbasis PermenPANRB Nomor 6 Tahun 2022. Pada halaman Dashboard Eksekutif, pimpinan dapat memantau secara langsung total pagu definitif DPA tahun 2026 sebesar delapan koma sembilan dua lima miliar rupiah, rata-rata capaian SKP pegawai, capaian IKU pada LKjIP, grafik perbandingan pagu DPA terhadap Perjanjian Kinerja, serta jumlah temuan anomali struktural yang memerlukan tindak lanjut segera.',
  },
  {
    id: 'VO-02',
    langkah: 'Langkah 2 · Audit Struktural (Tab 1)',
    waktu: '00:38 – 01:14',
    startSec: 38,
    endSec: 74,
    judul: 'Deteksi Otomatis Lima Kategori Anomali SAKIP',
    visual:
      'Membuka menu Audit Benang Merah Tab 1, menampilkan 5 kartu kategori anomali struktural dan daftar rincian 6 temuan beserta dampak SAKIP.',
    narasi:
      'Keunggulan utama aplikasi ini terletak pada menu Audit Benang Merah. Pada Tab pertama, mesin audit struktural secara otomatis dan real-time mendeteksi lima jenis pelanggaran tata kelola kinerja, yaitu Pohon Kinerja tanpa pengawal di Matriks Peran Hasil, Anggaran tanpa tuan yang tidak terikat Pohon Kinerja maupun Perjanjian Kinerja, Target Drift atau selisih target antara DPA dan PK, Paradoks Capaian saat nilai SKP pegawai sangat tinggi namun IKU instansi rendah, serta laporan realisasi triwulanan tanpa bukti dukung atau umpan balik atasan.',
  },
  {
    id: 'VO-03',
    langkah: 'Langkah 3 · Audit AI Semantik (Tab 2)',
    waktu: '01:14 – 01:51',
    startSec: 74,
    endSec: 111,
    judul: 'Telaah Kausalitas & Level Indikator Berbasis Gemini AI',
    visual:
      'Berpindah ke Tab 2 Audit Substansi AI, menjalankan Audit AI Gemini secara langsung, menampilkan skor keselarasan, diagnosis anomali, dan saran redaksi perbaikan IKI.',
    narasi:
      'Selanjutnya pada Tab kedua, fitur Audit Substansi berbasis kecerdasan artifisial Gemini memeriksa kualitas kalimat dan logika sebab-akibat dari Sasaran Renstra, Pohon Kinerja, hingga Indikator Kinerja Individu pegawai. Sistem secara cerdas menangkap kesalahan level indikator, misalnya pejabat struktural yang masih menggunakan jumlah surat undangan sebagai target utama, serta memutus anomali staf yang menempelkan tugas kebersihan pada Pohon Kinerja kompetensi teknis. Operator bahkan dapat langsung menerapkan saran redaksi perbaikan indikator hanya dengan satu klik.',
  },
  {
    id: 'VO-04',
    langkah: 'Langkah 4 · Peta Value for Money',
    waktu: '01:51 – 02:27',
    startSec: 111,
    endSec: 147,
    judul: 'Penelusuran APBD & Deteksi Anggaran Tanpa Tuan (Kunci 2)',
    visual:
      'Membuka Peta Value for Money, menelusuri DPA-2026-01 yang tersambung utuh lalu memilih DPA-2026-05 (Rp 485 Juta) berstatus Anggaran Tanpa Tuan.',
    narasi:
      'Melalui menu Peta Value for Money, setiap rupiah anggaran pada DPA dapat ditelusuri ujung ke ujung, mulai dari Kode Rekening Kepmendagri, Sub-Kegiatan Renstra, dukungan Pohon Kinerja, Perjanjian Kinerja, hingga nama pegawai dan RHK yang dibiayai. Pada DPA pertama pelatihan kepemimpinan, seluruh rantai tersambung utuh. Sebaliknya, ketika ditemukan DPA pengadaan perlengkapan asrama senilai empat ratus delapan puluh lima juta rupiah yang belum ditautkan ke Pohon Kinerja maupun PK, sistem langsung menandainya sebagai Anggaran Tanpa Tuan.',
  },
  {
    id: 'VO-05',
    langkah: 'Langkah 5 · Modul 3 Pohon Kinerja',
    waktu: '02:27 – 02:57',
    startSec: 147,
    endSec: 177,
    judul: 'Visualisasi Hierarki Cascading & Sorotan PKN-006',
    visual:
      'Menampilkan Modul 3 Pohon Kinerja hierarkis (Direct & Non-Direct Cascading), menyorot node PKN-006 merah Tanpa Pengawal MPH, dan tabel Tagging Sub-Kegiatan.',
    narasi:
      'Pada Modul 3, Pohon Kinerja ditampilkan dalam bentuk struktur pohon hierarkis yang memperlihatkan alur Direct dan Non-Direct Cascading dari sasaran strategis Kepala BPSDM hingga level pelaksana, lengkap dengan status pengawal dan tagging sub-kegiatannya. Node PKN-006 mengenai ekosistem NTT Corporate University yang belum memiliki pengampu di Matriks Peran Hasil langsung disorot berwarna merah agar segera ditindaklanjuti pimpinan.',
  },
  {
    id: 'VO-06',
    langkah: 'Langkah 6 · Modul 6 MPH & Modul 7 SKP',
    waktu: '02:57 – 03:30',
    startSec: 177,
    endSec: 210,
    judul: 'Penguncian Relasi Wajib Kunci 1 & Perilaku BerAKHLAK',
    visual:
      'Membuka Modul 6 MPH, memperagakan pemblokiran validasi Kunci 1 saat FK Pokin/PK kosong, lalu beralih ke Modul 7 SKP, IKI & Ekspektasi Perilaku BerAKHLAK.',
    narasi:
      'Kemudian pada Modul 6 Matriks Peran Hasil dan Modul 7 SKP, sistem menerapkan Kunci Pertama Benang Merah. Ketika operator mencoba menyimpan RHK baru tanpa memilih Node Pohon Kinerja atau Perjanjian Kinerja induknya, formulir secara ketat memblokir penyimpanan dengan pesan validasi relasional. Begitu pula pada SKP pegawai, setiap Indikator Kinerja Individu wajib merujuk RHK MPH serta dilengkapi ekspektasi perilaku kerja BerAKHLAK, sehingga mustahil tercipta SKP yang lepas dari arah strategis organisasi.',
  },
  {
    id: 'VO-07',
    langkah: 'Langkah 7 · Modul 8 Dialog & Modul 9 LKjIP',
    waktu: '03:30 – 04:08',
    startSec: 210,
    endSec: 248,
    judul: 'Roll-Up Evaluasi Pegawai, Auto-Draft LKjIP & Backup JSON',
    visual:
      'Menampilkan Modul 8 Dialog & Realisasi TW, beralih ke Modul 9 Evaluasi & LKjIP, menekan Hitung Ulang Roll-Up (Kunci 3), menampilkan Auto-Draft LKjIP & tombol Export JSON.',
    narasi:
      'Pada tahap akhir di Modul 8 dan Modul 9, seluruh realisasi triwulanan beserta tautan bukti dukung dan dialog umpan balik atasan diakumulasi otomatis melalui Kunci Ketiga Benang Merah. Dengan menekan tombol Hitung Ulang Roll-Up, sistem menyusun persentase capaian SKP, predikat kinerja pegawai, hingga draf awal Laporan Kinerja Instansi Pemerintah atau LKjIP Kepala BPSDM Provinsi NTT. Seluruh sembilan belas tabel relasional juga dapat dicadangkan sewaktu-waktu melalui fitur Export JSON untuk mendukung tata kelola SPBE yang akuntabel, transparan, dan berkelanjutan. Terima kasih.',
  },
];

export const SPBE_ARCHITECTURE_ROWS: SpbeDomainRow[] = [
  {
    domain: '1. Proses Bisnis',
    komponen: 'Siklus Perencanaan, Penganggaran, Pelaksanaan & Pelaporan Kinerja OPD',
    implementasi_si_benang_merah:
      'Digitalisasi utuh 9 tahapan SAKIP & PermenPANRB 6/2022 (RPJMD, Renstra, Pokin, Renja/DPA, PK/Renaksi, MPH, SKP/IKI, Dialog TW, Evaluasi/LKjIP) dengan pengawasan Audit Benang Merah.',
    referensi_regulasi: 'PermenPANRB 6/2022, PermenPANRB 89/2021, Perpres 29/2014',
  },
  {
    domain: '2. Data & Informasi',
    komponen: '19 Entitas Relasional Berstandar Satu Data',
    implementasi_si_benang_merah:
      'Skema 19 tabel terhubung PK/FK ketat mencakup referensi ASN (NIP 18 digit), Kode Rekening Kepmendagri 050-5889, Pohon Kinerja, DPA, PK, MPH, SKP, hingga LKjIP dengan ekspor JSON & CSV.',
    referensi_regulasi: 'Perpres 39/2019 (Satu Data Indonesia), Kepmendagri 050-5889/2021',
  },
  {
    domain: '3. Layanan SPBE',
    komponen: 'Layanan Administrasi Pemerintahan — Manajemen Kinerja ASN',
    implementasi_si_benang_merah:
      'Mendukung layanan penyusunan kontrak kinerja pimpinan, dialog kinerja berkelanjutan atasan-bawahan, penelusuran Value for Money, serta draf otomatis LKjIP.',
    referensi_regulasi: 'Perpres 95/2018 Pasal 40 tentang Layanan Administrasi Pemerintahan',
  },
  {
    domain: '4. Aplikasi SPBE',
    komponen: 'Aplikasi Khusus OPD (Web SPA + API Proxy AI)',
    implementasi_si_benang_merah:
      'Arsitektur modern berbasis web responsif (desktop & mobile) dengan pemisahan logic domain, validasi relasional real-time, dan layanan server-side AI Audit Semantik.',
    referensi_regulasi: 'Perpres 95/2018 & Permenkominfo 16/2022',
  },
  {
    domain: '5. Keamanan & Privasi',
    komponen: 'Proteksi Kunci API & Integritas Data',
    implementasi_si_benang_merah:
      'Kunci Gemini API disimpan ketat di sisi server (server-side proxy), validasi impor berkas mencegah kerusakan relasi data, serta tidak mengekspos kredensial di browser.',
    referensi_regulasi: 'Peraturan BSSN No. 4/2021 tentang Pedoman Manajemen Keamanan Informasi SPBE',
  },
  {
    domain: '6. Peta Integrasi Antar-Sistem',
    komponen: 'Kesiapan Interoperabilitas Nasional & Daerah',
    implementasi_si_benang_merah:
      'Struktur field NIP (ref_pegawai) siap disinkronkan dengan SIASN / e-Kinerja BKN; Kode Rekening (ref_kode_rekening) dan DPA siap diintegrasikan dengan SIPD-RI Kemendagri melalui API/JSON.',
    referensi_regulasi: 'Arsitektur SPBE Nasional — Perpres 132/2022',
  },
];

export const SOP_STEPS: SopStepRow[] = [
  {
    no: 1,
    aktivitas: 'Pemutakhiran Master Data Pegawai (NIP, Jabatan, Atasan) & Kode Rekening Kepmendagri',
    pelaksana: 'Subbagian Umum & Kepegawaian / Perencana',
    kelengkapan: 'SK Jabatan Terbaru & Dokumen Kepmendagri 050-5889',
    waktu: '2 Hari Kerja (Awal Tahun)',
    output: 'Data ref_pegawai & ref_kode_rekening tervalidasi',
  },
  {
    no: 2,
    aktivitas: 'Penyelarasan Sasaran RPJMD, Renstra BPSDM, Pohon Kinerja (CSF) & Tagging Sub-Kegiatan',
    pelaksana: 'Perencana Ahli Muda & Kepala Bidang',
    kelengkapan: 'Dokumen RPJMD Prov. NTT & Renstra BPSDM',
    waktu: '5 Hari Kerja',
    output: 'Pohon Kinerja & Tagging Sub-Kegiatan tanpa node yatim',
  },
  {
    no: 3,
    aktivitas: 'Input DPA Definitif, Penyusunan Perjanjian Kinerja (PK) & Pembagian Target Rencana Aksi TW I–IV',
    pelaksana: 'Sekretaris BPSDM & Kepala BPSDM',
    kelengkapan: 'DPA APBD TA Berjalan yang Disahkan TAPD',
    waktu: '3 Hari Kerja',
    output: 'Dokumen PK & Renaksi bebas Target Drift dan Anggaran Tanpa Tuan',
  },
  {
    no: 4,
    aktivitas: 'Penyusunan Matriks Peran Hasil (MPH) & Penetapan SKP / IKI + Ekspektasi BerAKHLAK',
    pelaksana: 'Seluruh Pejabat & Staf ASN BPSDM',
    kelengkapan: 'Pohon Kinerja & PK yang Disetujui',
    waktu: '5 Hari Kerja',
    output: 'MPH & SKP tervalidasi Kunci 1 Benang Merah',
  },
  {
    no: 5,
    aktivitas: 'Pelaksanaan Audit Benang Merah (Struktural & AI Semantik Gemini) dan Perbaikan Redaksi IKI',
    pelaksana: 'Tim Evaluasi Kinerja / Sekretaris BPSDM',
    kelengkapan: 'Seluruh Data Modul 1 s.d. 7 di SI-BENANG MERAH',
    waktu: '2 Hari Kerja',
    output: 'Laporan Audit Benang Merah (0 Anomali Kritis & Skor AI >= 85)',
  },
  {
    no: 6,
    aktivitas: 'Pelaporan Realisasi Triwulanan, Unggah URL Bukti Dukung & Dialog Umpan Balik Atasan',
    pelaksana: 'Seluruh ASN & Pejabat Penilai',
    kelengkapan: 'Dokumen Eviden Pelaksanaan Diklat / Kegiatan',
    waktu: 'Maks. Tanggal 10 Setiap Awal Triwulan Berikutnya',
    output: 'Catatan realisasi_dialog_tw lengkap bukti & umpan balik',
  },
  {
    no: 7,
    aktivitas: 'Sinkronisasi Roll-Up Kunci 3, Penetapan Predikat Kinerja Pegawai & Finalisasi Auto-Draft LKjIP',
    pelaksana: 'Kepala BPSDM & Tim Penyusun LKjIP',
    kelengkapan: 'Rekap Realisasi TW I–IV & Backup JSON Tahunan',
    waktu: '5 Hari Kerja (Akhir Tahun)',
    output: 'Evaluasi Kinerja ASN, Draf LKjIP OPD & Arsip Cadangan JSON',
  },
];

export function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeCsvCell(v: string | number): string {
  const str = String(v);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function generateOfficialManualMarkdown(): string {
  const lines: string[] = [
    '# BUKU PANDUAN PENGGUNAAN & TATA KELOLA SI-BENANG MERAH',
    '## Sistem Perencanaan & Kinerja ASN Terintegrasi — BPSDM Provinsi Nusa Tenggara Timur',
    '',
    '- **Instansi:** Badan Pengembangan Sumber Daya Manusia (BPSDM) Provinsi Nusa Tenggara Timur',
    '- **Dasar Hukum:** PermenPANRB No. 6 Tahun 2022, PermenPANRB No. 89 Tahun 2021, Perpres No. 29 Tahun 2014, Perpres No. 95 Tahun 2018',
    '- **Cakupan Data:** 19 Entitas ERD Relasional (RPJMD hingga LKjIP)',
    '',
    '---',
    '',
  ];

  for (const sec of MANUAL_SECTIONS) {
    lines.push(`## ${sec.nomor}: ${sec.judul}`);
    lines.push('');
    lines.push(sec.ringkasan);
    lines.push('');
    for (const p of sec.poin) {
      lines.push(`- ${p}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

export function generateOfficialManualHtml(): string {
  const sectionsHtml = MANUAL_SECTIONS.map(
    (s) => `
      <section style="margin-bottom:24px;page-break-inside:avoid;">
        <h2 style="font-size:16px;color:#047857;border-bottom:1px solid #cbd5e1;padding-bottom:6px;margin-bottom:10px;">
          ${escapeHtml(s.nomor)} — ${escapeHtml(s.judul)}
        </h2>
        <p style="font-size:13px;line-height:1.65;color:#1e293b;margin-bottom:10px;">${escapeHtml(s.ringkasan)}</p>
        <ul style="font-size:13px;line-height:1.65;color:#334155;padding-left:20px;margin:0;">
          ${s.poin.map((p) => `<li style="margin-bottom:6px;">${escapeHtml(p)}</li>`).join('')}
        </ul>
      </section>
    `,
  ).join('');

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Buku Panduan Resmi SI-BENANG MERAH — BPSDM Provinsi NTT</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 36px 44px; background: #ffffff; }
    .kop { border-bottom: 3px double #0f172a; padding-bottom: 14px; margin-bottom: 24px; text-align: center; }
    .kop h1 { font-size: 18px; margin: 4px 0; text-transform: uppercase; letter-spacing: 0.4px; }
    .kop p { font-size: 12px; color: #475569; margin: 2px 0; }
    .title-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 16px 20px; margin-bottom: 24px; }
    .title-box h2 { margin: 0 0 6px; font-size: 18px; color: #0f172a; }
    .title-box p { margin: 0; font-size: 12px; color: #475569; }
    @media print { body { padding: 16mm 18mm; } }
  </style>
</head>
<body>
  <div class="kop">
    <p style="font-weight:600;font-size:13px;color:#0f172a;">PEMERINTAH PROVINSI NUSA TENGGARA TIMUR</p>
    <h1>BADAN PENGEMBANGAN SUMBER DAYA MANUSIA DAERAH</h1>
    <p>Jl. Fetor Foenay, Kolhua / Oebufu, Kota Kupang — Nusa Tenggara Timur</p>
  </div>
  <div class="title-box">
    <h2>BUKU PANDUAN PENGGUNAAN &amp; TATA KELOLA SI-BENANG MERAH</h2>
    <p>Sistem Perencanaan &amp; Kinerja ASN Terintegrasi Berbasis PermenPANRB No. 6 Tahun 2022 · Tahun Anggaran 2026</p>
  </div>
  ${sectionsHtml}
  <footer style="margin-top:32px;border-top:1px solid #cbd5e1;padding-top:10px;font-size:11px;color:#64748b;display:flex;justify-content:space-between;">
    <span>Dokumen Resmi SI-BENANG MERAH — BPSDM Provinsi NTT</span>
    <span>Dicetak pada: ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}</span>
  </footer>
</body>
</html>`;
}

export function generateVoiceOverScriptMarkdown(): string {
  const lines: string[] = [
    '# NASKAH VOICE-OVER TERSINKRONISASI — VIDEO DEMO SI-BENANG MERAH',
    '## BPSDM Provinsi Nusa Tenggara Timur (Durasi Video & Audio: 04:08 · 7 Langkah Berurutan)',
    '',
    'Keterangan: Seluruh 7 segmen narasi di bawah ini telah direkam dengan suara Bahasa Indonesia dan digabung secara sinkron ke dalam berkas video demo (.webm).',
    '',
    '---',
    '',
  ];
  for (const seg of VOICE_OVER_SEGMENTS) {
    lines.push(`### ${seg.langkah} (${seg.waktu}) — ${seg.judul}`);
    lines.push(`- **Arahan Visual Layar:** ${seg.visual}`);
    lines.push(`- **Naskah Narasi:**`);
    lines.push(`  > "${seg.narasi}"`);
    lines.push('');
  }
  return lines.join('\n');
}

export function generateExecutiveBriefHtml(db: DatabaseState): string {
  const metrics = computeDashboardMetrics(db);
  const anomaliList = metrics.audit.semua
    .map(
      (a) =>
        `<tr><td style="padding:6px 8px;border:1px solid #cbd5e1;font-family:monospace;font-size:11px;">${escapeHtml(a.entitas_ref)}</td><td style="padding:6px 8px;border:1px solid #cbd5e1;font-size:12px;"><strong>${escapeHtml(a.judul)}</strong><br/><span style="color:#475569;">${escapeHtml(a.deskripsi)}</span></td><td style="padding:6px 8px;border:1px solid #cbd5e1;font-size:11px;font-weight:700;color:${a.tingkat === 'KRITIS' ? '#b91c1c' : '#b45309'};">${escapeHtml(a.tingkat)}</td></tr>`,
    )
    .join('');

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Nota Dinas & Executive Brief Pimpinan — SI-BENANG MERAH BPSDM NTT</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; padding: 32px 42px; line-height: 1.55; }
    .kop { border-bottom: 3px double #0f172a; padding-bottom: 10px; margin-bottom: 18px; text-align: center; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 16px 0 20px; }
    .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; background: #f8fafc; }
    .kpi small { display: block; color: #64748b; font-size: 11px; }
    .kpi strong { font-size: 16px; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th { background: #f1f5f9; text-align: left; padding: 7px 8px; border: 1px solid #cbd5e1; font-size: 11px; }
    @media print { body { padding: 14mm 16mm; } }
  </style>
</head>
<body>
  <div class="kop">
    <div style="font-size:12px;font-weight:600;">PEMERINTAH PROVINSI NUSA TENGGARA TIMUR</div>
    <div style="font-size:16px;font-weight:700;">BADAN PENGEMBANGAN SUMBER DAYA MANUSIA DAERAH</div>
    <div style="font-size:11px;color:#475569;">NOTA DINAS / RINGKASAN EKSEKUTIF PIMPINAN (EXECUTIVE BRIEF SAKIP)</div>
  </div>
  <table style="margin-bottom:14px;font-size:12px;">
    <tr><td style="width:120px;padding:3px 0;"><strong>Kepada Yth.</strong></td><td>: Kepala BPSDM Provinsi Nusa Tenggara Timur / Sekretaris Daerah Prov. NTT</td></tr>
    <tr><td style="padding:3px 0;"><strong>Perihal</strong></td><td>: Laporan Status Keselarasan Kinerja, Anggaran (Value for Money), dan Temuan Audit Benang Merah TA 2026</td></tr>
    <tr><td style="padding:3px 0;"><strong>Tanggal</strong></td><td>: ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}</td></tr>
  </table>
  <div class="grid">
    <div class="kpi"><small>Total Pagu DPA 2026</small><strong>${formatRupiah(metrics.totalPaguDpa)}</strong></div>
    <div class="kpi"><small>Pagu Terikat PK</small><strong>${metrics.persenPaguTerkaitPk}%</strong></div>
    <div class="kpi"><small>Rata-rata SKP vs IKU</small><strong>${metrics.avgSkpCapaian}% / ${metrics.avgIkuLkjip}%</strong></div>
    <div class="kpi"><small>Temuan Audit Struktural</small><strong style="color:#b91c1c;">${metrics.audit.total_anomali} Anomali</strong></div>
  </div>
  <h3 style="font-size:14px;color:#047857;margin-bottom:6px;">Ringkasan Temuan Prioritas Tindak Lanjut Pimpinan</h3>
  <table>
    <thead><tr><th>Referensi</th><th>Uraian Anomali</th><th>Tingkat</th></tr></thead>
    <tbody>${anomaliList || '<tr><td colspan="3" style="padding:8px;border:1px solid #cbd5e1;text-align:center;">Tidak ada anomali struktural aktif.</td></tr>'}</tbody>
  </table>
  <h3 style="font-size:14px;color:#047857;margin:18px 0 6px;">Rekomendasi Keputusan Pimpinan</h3>
  <ol style="font-size:12px;margin:0;padding-left:18px;">
    <li>Menugaskan Kepala Bidang terkait untuk menautkan node Pohon Kinerja tanpa pengawal ke dalam Matriks Peran Hasil (MPH).</li>
    <li>Menyelaraskan target tahunan DPA dengan Perjanjian Kinerja (PK) dan melakukan tagging Pohon Kinerja terhadap seluruh DPA aktif agar tercapai 100% Value for Money.</li>
    <li>Mewajibkan pejabat penilai melakukan dialog kinerja dan verifikasi URL bukti dukung sebelum penetapan predikat kinerja triwulanan.</li>
  </ol>
</body>
</html>`;
}

export function generateAuditCsv(db: DatabaseState): string {
  const { audit } = computeDashboardMetrics(db);
  const header = ['ID_Temuan', 'Kategori', 'Tingkat', 'Referensi_Entitas', 'Judul', 'Deskripsi', 'Dampak_SAKIP'];
  const rows = audit.semua.map((a) =>
    [a.id, a.kategori, a.tingkat, a.entitas_ref, a.judul, a.deskripsi, a.dampak]
      .map(sanitizeCsvCell)
      .join(','),
  );
  return `\uFEFF${[header.join(','), ...rows].join('\n')}`;
}

export function generateValueForMoneyCsv(db: DatabaseState): string {
  const chains = traceAllValueForMoney(db);
  const header = [
    'ID_DPA',
    'Kode_Rekening',
    'Nomenklatur_Subkegiatan',
    'Pagu_Definitif_Rp',
    'Target_DPA',
    'Satuan',
    'Jumlah_Node_Pokin',
    'Jumlah_PK',
    'Jumlah_RHK_Pegawai',
    'Status_Benang_Merah',
  ];
  const rows = chains.map((c) =>
    [
      c.dpa.id_dpa,
      c.kode_rekening?.kode_rekening ?? '-',
      c.kode_rekening?.nomenklatur_kepmendagri ?? c.dpa.id_subkeg_renstra,
      c.dpa.pagu_definitif_rp,
      c.dpa.target_tahunan,
      c.dpa.satuan,
      c.pokin_nodes.length,
      c.pks.length,
      c.mph_items.length,
      c.is_anggaran_tanpa_tuan
        ? 'ANGGARAN_TANPA_TUAN'
        : c.has_target_drift
          ? 'TARGET_DRIFT'
          : 'TERSAMBUNG_UTUH',
    ]
      .map(sanitizeCsvCell)
      .join(','),
  );
  return `\uFEFF${[header.join(','), ...rows].join('\n')}`;
}
