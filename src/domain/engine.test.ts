import test from 'node:test';
import assert from 'node:assert/strict';
import { anonymizeLegacySeedData, createSeedData, LEGACY_SEED_NAME_MAP } from './seedData';
import {
  generateNextId,
  validateDelete,
  validateEntireDatabase,
  validateRecord,
} from './validators';
import {
  buildSemanticAuditChains,
  calculateIkiRealization,
  computeDashboardMetrics,
  computeRollupEvaluasiPegawai,
  computeRollupLkjipDraft,
  determinePredikatKinerja,
  determineRatingFromCapaian,
  runStructuralAudit,
  traceValueForMoney,
} from './analytics';
import {
  escapeHtml,
  generateAuditCsv,
  generateExecutiveBriefHtml,
  generateValueForMoneyCsv,
  sanitizeCsvCell,
} from './panduanData';
import {
  ENTITY_INSERT_ORDER,
  SBM_TABLE_MAP,
  sortRowsBySelfParent,
} from '../lib/supabaseClient';

test('Seed data memuat seluruh 19 entitas ERD, lolos validasi PK/FK 100%, dan selaras Kuadran PermenPANRB 6/2022', () => {
  const db = createSeedData();
  const keys = Object.keys(db);
  assert.equal(keys.length, 19);

  for (const key of keys) {
    const arr = db[key as keyof typeof db];
    assert.ok(Array.isArray(arr) && arr.length > 0, `Tabel ${key} harus terisi data simulasi`);
  }

  const check = validateEntireDatabase(db);
  assert.equal(check.valid, true, `Validasi PK/FK gagal: ${check.errors.join('; ')}`);

  // Pastikan setiap baris evaluasi_pegawai pada seed data konsisten dengan rumus Kuadran PermenPANRB 6/2022
  for (const ev of db.evaluasi_pegawai) {
    const expectedRating = determineRatingFromCapaian(ev.persen_capaian);
    const expectedPredikat = determinePredikatKinerja(ev.rating_hasil_kerja, ev.rating_perilaku);
    assert.equal(ev.rating_hasil_kerja, expectedRating, `Rating hasil ${ev.id_evaluasi} harus konsisten`);
    assert.equal(ev.predikat_kinerja, expectedPredikat, `Predikat ${ev.id_evaluasi} harus konsisten`);
  }
});

test('Kunci 1 Benang Merah memblokir MPH tanpa id_pokin atau id_pk, serta SKP IKI tanpa id_rhk_mph', () => {
  const db = createSeedData();

  const badMph = validateRecord(
    db,
    'mph_matriks_peran',
    {
      id_rhk_mph: 'RHK-TEST-01',
      id_pokin: '',
      id_pk: 'PK-2026-01',
      nip: '198509102010011008',
      parent_rhk_id: null,
      peran_tim: 'Anggota',
      narasi_rhk_intermediasi: 'Uji coba',
    },
    'create',
  );
  assert.equal(badMph.valid, false);
  assert.ok(badMph.errors.some((e) => e.includes('KUNCI 1')));

  const badIki = validateRecord(
    db,
    'skp_rhk_indikator',
    {
      id_iki: 'IKI-TEST-01',
      id_skp: 'SKP-2026-05',
      id_rhk_mph: '',
      jenis_rhk: 'UTAMA',
      aspek: 'KUANTITAS',
      narasi_iki: 'Uji coba',
      target_individu: 10,
      satuan: 'Dokumen',
      ekspektasi_perilaku: 'Tepat waktu',
    },
    'create',
  );
  assert.equal(badIki.valid, false);
  assert.ok(badIki.errors.some((e) => e.includes('KUNCI 1')));
});

test('Validasi kolom wajib, tipe data, dan batas angka menolak input kosong/negatif', () => {
  const db = createSeedData();

  const emptyPegawai = validateRecord(
    db,
    'ref_pegawai',
    {
      nip: '199901012025011001',
      nama: '   ',
      id_jabatan: 'JBT-099',
      nama_jabatan: '',
      unit_kerja: 'Sekretariat',
      atasan_langsung_nip: null,
    },
    'create',
  );
  assert.equal(emptyPegawai.valid, false);
  assert.ok(emptyPegawai.errors.some((e) => e.includes('nama')));
  assert.ok(emptyPegawai.errors.some((e) => e.includes('nama_jabatan')));

  const negativeDpa = validateRecord(
    db,
    'renja_dpa_tahunan',
    {
      id_dpa: 'DPA-2026-99',
      id_subkeg_renstra: 'SUBKEG-01',
      tahun_anggaran: 2026,
      target_tahunan: -5,
      satuan: 'Orang',
      lokasi: 'Kupang',
      pagu_definitif_rp: -1000,
    },
    'create',
  );
  assert.equal(negativeDpa.valid, false);
  assert.ok(negativeDpa.errors.some((e) => e.includes('target_tahunan')));
  assert.ok(negativeDpa.errors.some((e) => e.includes('pagu_definitif_rp')));

  const zeroTargetIki = validateRecord(
    db,
    'skp_rhk_indikator',
    {
      id_iki: 'IKI-099',
      id_skp: 'SKP-2026-05',
      id_rhk_mph: 'RHK-005',
      jenis_rhk: 'UTAMA',
      aspek: 'KUALITAS',
      narasi_iki: 'Persentase ketepatan laporan',
      target_individu: 0,
      satuan: 'Persen',
      ekspektasi_perilaku: 'Akuntabel',
    },
    'create',
  );
  assert.equal(zeroTargetIki.valid, false);
  assert.ok(zeroTargetIki.errors.some((e) => e.includes('target_individu')));
});

test('Anti-siklus memblokir circular reference tak langsung pada Pokin, MPH, dan Pegawai', () => {
  const db = createSeedData();

  // PKN-001 -> PKN-002 -> PKN-001 (mengubah PKN-001 agar induknya PKN-002)
  const pokinCycle = validateRecord(
    db,
    'pokin_node',
    {
      ...db.pokin_node[0],
      parent_pokin_id: 'PKN-002',
      level: 3,
    },
    'update',
  );
  assert.equal(pokinCycle.valid, false);
  assert.ok(pokinCycle.errors.some((e) => e.includes('Siklus Hirarki')));

  // RHK-001 -> RHK-002 -> RHK-005 -> RHK-001
  const mphCycle = validateRecord(
    db,
    'mph_matriks_peran',
    {
      ...db.mph_matriks_peran[0],
      parent_rhk_id: 'RHK-005',
    },
    'update',
  );
  assert.equal(mphCycle.valid, false);
  assert.ok(mphCycle.errors.some((e) => e.includes('Siklus Hirarki')));

  // Kepala BPSDM (1970..004) menjadikan stafnya (1985..008) sebagai atasan langsung
  const pegCycle = validateRecord(
    db,
    'ref_pegawai',
    {
      ...db.ref_pegawai[0],
      atasan_langsung_nip: '198509102010011008',
    },
    'update',
  );
  assert.equal(pegCycle.valid, false);
  assert.ok(pegCycle.errors.some((e) => e.includes('Siklus Atasan')));
});

test('Validasi konsistensi lintas entitas: level Pokin, periode SKP, pengampu IKI, dan realisasi TW', () => {
  const db = createSeedData();

  // Pokin anak level tidak sesuai (induk PKN-001 level 1 -> anak harus level 2, bukan 4)
  const badLevel = validateRecord(
    db,
    'pokin_node',
    {
      id_pokin: 'PKN-099',
      id_sasaran_opd: 'RENSTRA-SO-01',
      parent_pokin_id: 'PKN-001',
      level: 4,
      narasi_kondisi_csf: 'Uji level',
      jenis_cascading: 'DIRECT',
    },
    'create',
  );
  assert.equal(badLevel.valid, false);
  assert.ok(badLevel.errors.some((e) => e.includes('Level node')));

  // SKP periode_akhir < periode_awal
  const badPeriod = validateRecord(
    db,
    'skp_tahunan',
    {
      id_skp: 'SKP-2026-99',
      nip: '198902182014032004',
      nip_penilai: '197408191999031002',
      tahun: 2026,
      periode_awal: '2026-12-31',
      periode_akhir: '2026-01-01',
      status_persetujuan: 'DRAFT',
    },
    'create',
  );
  assert.equal(badPeriod.valid, false);
  assert.ok(badPeriod.errors.some((e) => e.includes('Periode akhir')));

  // IKI memasangkan SKP milik Pegawai A dengan RHK MPH milik Pegawai B
  const mismatchOwner = validateRecord(
    db,
    'skp_rhk_indikator',
    {
      id_iki: 'IKI-098',
      id_skp: 'SKP-2026-01', // Kepala BPSDM
      id_rhk_mph: 'RHK-005', // Analis Muda
      jenis_rhk: 'UTAMA',
      aspek: 'KUALITAS',
      narasi_iki: 'Uji ketidakcocokan',
      target_individu: 90,
      satuan: 'Persen',
      ekspektasi_perilaku: 'Akuntabel',
    },
    'create',
  );
  assert.equal(mismatchOwner.valid, false);
  assert.ok(mismatchOwner.errors.some((e) => e.includes('Ketidakcocokan Pengampu')));

  // Realisasi TW: nip salah, renaksi PK salah, dan duplikat (id_iki, triwulan)
  const badRealisasi = validateRecord(
    db,
    'realisasi_dialog_tw',
    {
      id_realisasi: 'REAL-099',
      id_iki: 'IKI-005', // SKP-2026-05 (198509102010011008), PK-2026-01
      id_renaksi: 'RA-2026-04', // PK-2026-04 (tidak cocok!)
      nip: '197004121996031004', // bukan pemilik IKI-005!
      triwulan: 2, // IKI-005 TW 2 sudah ada di REAL-006!
      angka_realisasi: 50,
      url_bukti_dukung: 'https://contoh.go.id/bukti.pdf',
      tanggal_dialog: '2026-07-15',
      umpan_balik_atasan: 'Sudah baik',
    },
    'create',
  );
  assert.equal(badRealisasi.valid, false);
  assert.ok(badRealisasi.errors.some((e) => e.includes('Ketidakcocokan Pegawai Pelapor')));
  assert.ok(badRealisasi.errors.some((e) => e.includes('Ketidakcocokan Rencana Aksi')));
  assert.ok(badRealisasi.errors.some((e) => e.includes('sudah tercatat')));
});

test('Integritas Referensial memblokir penghapusan induk yang masih dirujuk anak & generateNextId bebas bentrok', () => {
  const db = createSeedData();
  const delCheck = validateDelete(db, 'pokin_node', 'PKN-002');
  assert.equal(delCheck.valid, false);
  assert.ok(delCheck.errors.length > 0);

  // Hapus baris tengah TAG-002 dari [TAG-001, TAG-002, TAG-003, TAG-004] -> berikutnya harus TAG-005, bukan TAG-004
  const nextTag = generateNextId(['TAG-001', 'TAG-003', 'TAG-004'], 'TAG-', 3);
  assert.equal(nextTag, 'TAG-005');

  // validateEntireDatabase menolak struktur JSON rusak atau field bertipe salah
  const badRoot = validateEntireDatabase(null as unknown as typeof db);
  assert.equal(badRoot.valid, false);

  const corruptedFieldDb = {
    ...db,
    realisasi_dialog_tw: db.realisasi_dialog_tw.map((r, i) =>
      i === 0 ? ({ ...r, url_bukti_dukung: undefined } as unknown as typeof r) : r,
    ),
  };
  const badFieldCheck = validateEntireDatabase(corruptedFieldDb);
  assert.equal(badFieldCheck.valid, false);
});

test('Kunci 2 Value for Money melacak rantai lengkap, mendeteksi Anggaran Tanpa Tuan, Pagu Drift & Renaksi Drift', () => {
  const db = createSeedData();

  const fundedChain = traceValueForMoney(db, 'DPA-2026-01');
  assert.ok(fundedChain);
  assert.equal(fundedChain.is_anggaran_tanpa_tuan, false);
  assert.equal(fundedChain.kode_rekening?.kode_rekening, '5.04.02.1.01.0001');
  assert.ok(fundedChain.pokin_nodes.length >= 1);
  assert.ok(fundedChain.pks.length >= 1);
  assert.ok(fundedChain.renaksis.length >= 1);
  assert.ok(fundedChain.mph_items.length >= 1);

  const orphanChain = traceValueForMoney(db, 'DPA-2026-05');
  assert.ok(orphanChain);
  assert.equal(orphanChain.is_anggaran_tanpa_tuan, true);
  assert.equal(orphanChain.pks.length, 0);
  assert.equal(orphanChain.pokin_nodes.length, 0);

  // Uji Pagu Drift & Renaksi Target Drift serta batas persenPaguTerkaitPk <= 100%
  const driftDb = {
    ...db,
    pk_perjanjian_kinerja: [
      ...db.pk_perjanjian_kinerja.map((pk) =>
        pk.id_pk === 'PK-2026-01' ? { ...pk, pagu_anggaran_pk: 2000000000 } : pk,
      ),
      {
        id_pk: 'PK-2026-05',
        id_iku_opd: 'IKU-OPD-01',
        id_dpa: 'DPA-2026-01', // Duplikasi DPA untuk menguji cap 100%
        nip_pihak_1: '197611052001122001',
        nip_pihak_2: '197004121996031004',
        tahun: 2026,
        target_pk_tahunan: 120,
        pagu_anggaran_pk: 2450000000,
        status_dokumen: 'DISETUJUI' as const,
      },
    ],
    pk_rencana_aksi: db.pk_rencana_aksi.map((ra) =>
      ra.id_renaksi === 'RA-2026-01' ? { ...ra, target_tw4: 10 } : ra, // sum 110 != 120
    ),
  };

  const driftAudit = runStructuralAudit(driftDb);
  assert.ok(driftAudit.target_drift.some((a) => a.id === 'AUD-PAGU-DRIFT-PK-2026-01'));
  assert.ok(driftAudit.target_drift.some((a) => a.id === 'AUD-RENAKSI-DRIFT-PK-2026-01'));

  const metrics = computeDashboardMetrics(driftDb);
  assert.ok(metrics.persenPaguTerkaitPk <= 100, 'Persen pagu terkait PK tidak boleh melebihi 100%');
});

test('Kunci 3 Roll-up: perhitungan WAKTU, pembagi seluruh IKI, skip IKU tanpa PK (database tetap valid 100%), dan pembaruan narasi LKjIP', () => {
  const db = createSeedData();
  const evals = computeRollupEvaluasiPegawai(db);
  assert.equal(evals.length, db.skp_tahunan.length);

  // SKP-2026-02 memiliki IKI-002 target 12, realisasi TW1 (6) + TW2 (6) = 12 -> 100%
  const evalSkp02 = evals.find((e) => e.id_skp === 'SKP-2026-02');
  assert.ok(evalSkp02);
  assert.equal(evalSkp02.persen_capaian, 100);

  const lkjipDraft = computeRollupLkjipDraft(db, evals);
  assert.equal(lkjipDraft.length, db.renstra_iku_opd.length);
  assert.ok(lkjipDraft.every((l) => l.persen_capaian_iku > 0));
  // Pastikan narasi LKjIP-2026-01 diperbarui sehingga tidak kontradiktif dengan angka hasil roll-up
  const lkjip01 = lkjipDraft.find((l) => l.id_lkjip === 'LKJIP-2026-01');
  assert.ok(lkjip01);
  assert.ok(!lkjip01.analisis_faktor.includes('74,5%'), 'Narasi lama yang kontradiktif harus diganti saat nilai berubah');

  // Uji aspek WAKTU (satuan durasi Hari: lebih cepat lebih baik, terlambat lebih rendah)
  const waktuDb = {
    ...db,
    skp_rhk_indikator: [
      ...db.skp_rhk_indikator,
      {
        id_iki: 'IKI-WAKTU-FAST',
        id_skp: 'SKP-2026-05',
        id_rhk_mph: 'RHK-005',
        jenis_rhk: 'UTAMA' as const,
        aspek: 'WAKTU' as const,
        narasi_iki: 'Kecepatan verifikasi laporan alumni',
        target_individu: 5,
        satuan: 'Hari Kerja',
        ekspektasi_perilaku: 'Cepat dan akurat',
      },
      {
        id_iki: 'IKI-WAKTU-LATE',
        id_skp: 'SKP-2026-05',
        id_rhk_mph: 'RHK-005',
        jenis_rhk: 'UTAMA' as const,
        aspek: 'WAKTU' as const,
        narasi_iki: 'Waktu penyelesaian rekap evaluasi',
        target_individu: 5,
        satuan: 'Hari Kerja',
        ekspektasi_perilaku: 'Tepat waktu',
      },
      {
        id_iki: 'IKI-UNREPORTED',
        id_skp: 'SKP-2026-02', // SKP-2026-02 kini punya 2 IKI: IKI-002 (100%) + IKI-UNREPORTED (0%) -> rata-rata 50%
        id_rhk_mph: 'RHK-002',
        jenis_rhk: 'TAMBAHAN' as const,
        aspek: 'KUANTITAS' as const,
        narasi_iki: 'Jumlah laporan tindak lanjut belum terealisasi',
        target_individu: 4,
        satuan: 'Laporan',
        ekspektasi_perilaku: 'Tepat waktu',
      },
    ],
    realisasi_dialog_tw: [
      ...db.realisasi_dialog_tw,
      {
        id_realisasi: 'REAL-W1',
        id_iki: 'IKI-WAKTU-FAST',
        id_renaksi: 'RA-2026-01',
        nip: '198509102010011008',
        triwulan: 1 as const,
        angka_realisasi: 4, // Lebih cepat dari 5 hari -> 120% (cap)
        url_bukti_dukung: 'https://e-kinerja.bpsdm.nttprov.go.id/bukti/w1.pdf',
        tanggal_dialog: '2026-04-05',
        umpan_balik_atasan: 'Sangat cepat',
      },
      {
        id_realisasi: 'REAL-W2',
        id_iki: 'IKI-WAKTU-LATE',
        id_renaksi: 'RA-2026-01',
        nip: '198509102010011008',
        triwulan: 1 as const,
        angka_realisasi: 10, // 2x lebih lambat dari 5 hari -> 50%
        url_bukti_dukung: 'https://e-kinerja.bpsdm.nttprov.go.id/bukti/w2.pdf',
        tanggal_dialog: '2026-04-05',
        umpan_balik_atasan: 'Perlu percepatan',
      },
    ],
  };

  const fastStat = calculateIkiRealization(waktuDb, 'IKI-WAKTU-FAST');
  const lateStat = calculateIkiRealization(waktuDb, 'IKI-WAKTU-LATE');
  assert.equal(fastStat.persen, 120);
  assert.equal(lateStat.persen, 50);

  // IKI yang belum dilaporkan harus masuk pembagi rata-rata (100% + 0%) / 2 = 50%
  const rollupWithUnreported = computeRollupEvaluasiPegawai(waktuDb);
  const skp02WithUnreported = rollupWithUnreported.find((e) => e.id_skp === 'SKP-2026-02');
  assert.equal(skp02WithUnreported?.persen_capaian, 50);

  // Menambahkan IKU baru TANPA PK, lalu menjalankan roll-up tidak boleh menghasilkan id_pk kosong / merusak database
  const dbWithUnboundIku = {
    ...db,
    renstra_iku_opd: [
      ...db.renstra_iku_opd,
      {
        id_iku_opd: 'IKU-OPD-04',
        id_sasaran_opd: 'RENSTRA-SO-02',
        nama_iku_kaban: 'Indeks Digitalisasi Layanan Pembelajaran NTT Corpu',
        formula: 'Skor kematangan LMS',
        target_5_tahun: 90,
        satuan: 'Poin',
      },
    ],
  };
  const nextEval = computeRollupEvaluasiPegawai(dbWithUnboundIku);
  const nextLkjip = computeRollupLkjipDraft(dbWithUnboundIku, nextEval);
  assert.equal(nextLkjip.length, 3, 'IKU-OPD-04 tanpa PK harus dilewati agar FK id_pk tidak kosong');
  const postRollupCheck = validateEntireDatabase({
    ...dbWithUnboundIku,
    evaluasi_pegawai: nextEval,
    lkjip_capaian_opd: nextLkjip,
  });
  assert.equal(postRollupCheck.valid, true, `Database harus tetap valid pasca roll-up: ${postRollupCheck.errors.join('; ')}`);
});

test('Audit Struktural mendeteksi minimal 1 anomali di setiap 5 kategori pada seed data awal', () => {
  const db = createSeedData();
  const audit = runStructuralAudit(db);

  assert.ok(audit.pokin_tanpa_pengawal.length >= 1, 'Harus mendeteksi Pokin Tanpa Pengawal');
  assert.ok(audit.anggaran_tanpa_tuan.length >= 1, 'Harus mendeteksi Anggaran Tanpa Tuan');
  assert.ok(audit.target_drift.length >= 1, 'Harus mendeteksi Target Drift');
  assert.ok(audit.paradoks_capaian.length >= 1, 'Harus mendeteksi Paradoks Capaian');
  assert.ok(audit.realisasi_tanpa_bukti.length >= 1, 'Harus mendeteksi Realisasi Tanpa Bukti/Dialog');

  // Pastikan rantai semantik siap dikirim ke Gemini API
  const chains = buildSemanticAuditChains(db);
  assert.equal(chains.length, db.skp_rhk_indikator.length);
  assert.ok(chains.some((c) => c.narasi_iki.toLowerCase().includes('undangan rapat')));
  assert.ok(chains.some((c) => c.narasi_iki.toLowerCase().includes('pengecatan pagar')));
});

test('Keamanan Ekspor: HTML escaping mencegah XSS pada Nota Dinas & CSV menyertakan BOM serta anti formula-injection', () => {
  assert.equal(escapeHtml('<script>alert("x")</script> & 80%'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; 80%');
  assert.equal(sanitizeCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
  assert.equal(sanitizeCsvCell('+1234'), `"'${'+1234'}"`);

  const db = createSeedData();
  const xssDb = {
    ...db,
    pokin_node: db.pokin_node.map((p) =>
      p.id_pokin === 'PKN-006'
        ? { ...p, narasi_kondisi_csf: '<script>alert(1)</script> =SUM(A1:A5)' }
        : p,
    ),
  };

  const html = generateExecutiveBriefHtml(xssDb);
  assert.ok(!html.includes('<script>alert(1)</script>'), 'Tag script mentah harus di-escape pada HTML');
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('&lt; 80%'), 'Simbol < 80% juga harus ter-escape valid HTML');

  const auditCsv = generateAuditCsv(xssDb);
  assert.ok(auditCsv.startsWith('\uFEFF'), 'Audit CSV wajib memiliki UTF-8 BOM');

  const vfmCsv = generateValueForMoneyCsv(xssDb);
  assert.ok(vfmCsv.startsWith('\uFEFF'), 'Value for Money CSV wajib memiliki UTF-8 BOM');
});

test('Seluruh nama pegawai data simulasi menggunakan nama anonim dan migrasi data lama berjalan otomatis', () => {
  const db = createSeedData();
  const legacyNames = Object.keys(LEGACY_SEED_NAME_MAP);

  for (const peg of db.ref_pegawai) {
    assert.ok(!legacyNames.includes(peg.nama), `Nama lama masih ditemukan: ${peg.nama}`);
    assert.match(peg.nama, /^(Mr\.|Mrs\.) X-\d+ \(Simulasi\)$/);
  }

  // Simulasikan data localStorage lama dengan nama asli
  const legacyDb = {
    ...db,
    ref_pegawai: db.ref_pegawai.map((p, idx) =>
      idx === 0 ? { ...p, nama: legacyNames[0] } : p,
    ),
  };
  const migrated = anonymizeLegacySeedData(legacyDb);
  assert.equal(migrated.ref_pegawai[0].nama, LEGACY_SEED_NAME_MAP[legacyNames[0]]);
});

test('Pemetaan Supabase sbm_* mencakup seluruh 19 entitas dan sortRowsBySelfParent selalu menempatkan induk sebelum anak', () => {
  assert.equal(Object.keys(SBM_TABLE_MAP).length, 19);
  assert.equal(ENTITY_INSERT_ORDER.length, 19);
  for (const entity of ENTITY_INSERT_ORDER) {
    assert.ok(SBM_TABLE_MAP[entity].startsWith('sbm_'), `Tabel ${entity} harus berawalan sbm_`);
  }

  const scrambled = [
    { id_pokin: 'PKN-004', parent_pokin_id: 'PKN-003' },
    { id_pokin: 'PKN-003', parent_pokin_id: 'PKN-001' },
    { id_pokin: 'PKN-001', parent_pokin_id: null },
  ];
  const sorted = sortRowsBySelfParent(scrambled, 'id_pokin', 'parent_pokin_id');
  const idxOf = (id: string) => sorted.findIndex((r) => r.id_pokin === id);
  assert.ok(idxOf('PKN-001') < idxOf('PKN-003'));
  assert.ok(idxOf('PKN-003') < idxOf('PKN-004'));
});
