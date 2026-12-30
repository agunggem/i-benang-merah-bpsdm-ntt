import type {
  DatabaseState,
  EvaluasiPegawai,
  LkjipCapaianOpd,
  PredikatKinerja,
  RatingKinerja,
  SemanticAuditChainPayload,
  StructuralAnomaly,
  StructuralAuditSummary,
  ValueForMoneyChain,
} from './types';
import { generateNextId } from './validators';

// ============================================================================
// KUNCI 2: BENANG MERAH ANGGARAN — PENELUSURAN VALUE FOR MONEY
// kode_rekening -> id_subkeg_renstra -> id_dpa -> id_pk -> id_rhk_mph -> pegawai & IKI
// ============================================================================
export function traceValueForMoney(db: DatabaseState, idDpa: string): ValueForMoneyChain | null {
  const dpa = db.renja_dpa_tahunan.find((d) => d.id_dpa === idDpa);
  if (!dpa) return null;

  const subkeg_renstra =
    db.renstra_program_subkeg.find((s) => s.id_subkeg_renstra === dpa.id_subkeg_renstra) ?? null;

  const kode_rekening = subkeg_renstra
    ? db.ref_kode_rekening.find((k) => k.kode_rekening === subkeg_renstra.kode_rekening) ?? null
    : null;

  const sasaran_opd = subkeg_renstra
    ? db.renstra_sasaran_opd.find((so) => so.id_sasaran_opd === subkeg_renstra.id_sasaran_opd) ?? null
    : null;

  const sasaran_daerah = sasaran_opd
    ? db.rpjmd_sasaran_daerah.find((sd) => sd.id_sasaran_daerah === sasaran_opd.id_sasaran_daerah) ?? null
    : null;

  const taggings = subkeg_renstra
    ? db.pokin_tagging_subkeg.filter((t) => t.id_subkeg_renstra === subkeg_renstra.id_subkeg_renstra)
    : [];

  const pokinIdSet = new Set(taggings.map((t) => t.id_pokin));
  const pokin_nodes = db.pokin_node.filter((p) => pokinIdSet.has(p.id_pokin));

  const pks = db.pk_perjanjian_kinerja.filter((pk) => pk.id_dpa === dpa.id_dpa);
  const pkIdSet = new Set(pks.map((pk) => pk.id_pk));
  const renaksis = db.pk_rencana_aksi.filter((ra) => pkIdSet.has(ra.id_pk));

  const relatedMphs = db.mph_matriks_peran.filter((m) => pkIdSet.has(m.id_pk));
  const mph_items = relatedMphs.map((mph) => {
    const pegawai = db.ref_pegawai.find((p) => p.nip === mph.nip) ?? null;
    const ikis = db.skp_rhk_indikator.filter((iki) => iki.id_rhk_mph === mph.id_rhk_mph);
    return { mph, pegawai, ikis };
  });

  const is_anggaran_tanpa_tuan =
    dpa.pagu_definitif_rp > 0 && (taggings.length === 0 || pks.length === 0);

  const has_target_drift = pks.some(
    (pk) =>
      pk.target_pk_tahunan !== dpa.target_tahunan ||
      pk.pagu_anggaran_pk !== dpa.pagu_definitif_rp,
  );

  return {
    dpa,
    subkeg_renstra,
    kode_rekening,
    sasaran_opd,
    sasaran_daerah,
    taggings,
    pokin_nodes,
    pks,
    renaksis,
    mph_items,
    is_anggaran_tanpa_tuan,
    has_target_drift,
  };
}

export function traceAllValueForMoney(db: DatabaseState): ValueForMoneyChain[] {
  return db.renja_dpa_tahunan
    .map((d) => traceValueForMoney(db, d.id_dpa))
    .filter((item): item is ValueForMoneyChain => item !== null);
}

// ============================================================================
// KUNCI 3: BENANG MERAH TARGET & REALISASI
// realisasi_dialog_tw -> evaluasi_pegawai -> roll-up draf lkjip_capaian_opd
// ============================================================================
export function determineRatingFromCapaian(persen: number): RatingKinerja {
  if (persen >= 98) return 'DI_ATAS_EKSPEKTASI';
  if (persen >= 80) return 'SESUAI_EKSPEKTASI';
  return 'DI_BAWAH_EKSPEKTASI';
}

export function determinePredikatKinerja(
  hasil: RatingKinerja,
  perilaku: RatingKinerja,
): PredikatKinerja {
  // Kuadran Predikat Kinerja PermenPANRB No. 6 Tahun 2022
  if (hasil === 'DI_ATAS_EKSPEKTASI' && perilaku === 'DI_ATAS_EKSPEKTASI') return 'SANGAT_BAIK';
  if (hasil === 'DI_ATAS_EKSPEKTASI' && perilaku === 'SESUAI_EKSPEKTASI') return 'BAIK';
  if (hasil === 'SESUAI_EKSPEKTASI' && perilaku === 'DI_ATAS_EKSPEKTASI') return 'BAIK';
  if (hasil === 'SESUAI_EKSPEKTASI' && perilaku === 'SESUAI_EKSPEKTASI') return 'BAIK';
  if (hasil === 'DI_BAWAH_EKSPEKTASI' && perilaku === 'DI_BAWAH_EKSPEKTASI') return 'SANGAT_KURANG';
  if (hasil === 'DI_BAWAH_EKSPEKTASI') return 'KURANG';
  return 'BUTUH_PERBAIKAN';
}

export function calculateIkiRealization(
  db: DatabaseState,
  idIki: string,
): { totalRealisasi: number; target: number; persen: number; jumlahLaporan: number } {
  const iki = db.skp_rhk_indikator.find((i) => i.id_iki === idIki);
  if (!iki) {
    return { totalRealisasi: 0, target: 0, persen: 0, jumlahLaporan: 0 };
  }
  const logs = db.realisasi_dialog_tw.filter((r) => r.id_iki === idIki);
  if (logs.length === 0) {
    return { totalRealisasi: 0, target: iki.target_individu, persen: 0, jumlahLaporan: 0 };
  }

  // KUANTITAS dijumlahkan kumulatif; KUALITAS & WAKTU dirata-rata per periode pelaporan
  const totalRealisasi =
    iki.aspek === 'KUANTITAS'
      ? logs.reduce((acc, r) => acc + r.angka_realisasi, 0)
      : logs.reduce((acc, r) => acc + r.angka_realisasi, 0) / logs.length;

  let rawPersen = 0;
  if (iki.target_individu > 0) {
    if (iki.aspek === 'WAKTU') {
      // Satuan persentase ketepatan waktu (lebih tinggi lebih baik), sedangkan satuan durasi (Hari/Bulan/Jam) lebih kecil/cepat lebih baik
      const satuanLower = (iki.satuan ?? '').toLowerCase();
      const isPercentUnit = satuanLower.includes('persen') || satuanLower.includes('%');
      if (isPercentUnit) {
        rawPersen = (totalRealisasi / iki.target_individu) * 100;
      } else {
        rawPersen = totalRealisasi > 0 ? (iki.target_individu / totalRealisasi) * 100 : 0;
      }
    } else {
      rawPersen = (totalRealisasi / iki.target_individu) * 100;
    }
  }

  const persen = Math.min(120, Math.max(0, Number(rawPersen.toFixed(1))));

  return {
    totalRealisasi: Number(totalRealisasi.toFixed(1)),
    target: iki.target_individu,
    persen,
    jumlahLaporan: logs.length,
  };
}

export function computeRollupEvaluasiPegawai(db: DatabaseState): EvaluasiPegawai[] {
  const usedIds = db.evaluasi_pegawai.map((e) => e.id_evaluasi);
  const allocatedIds: string[] = [...usedIds];

  return db.skp_tahunan.map((skp) => {
    const existing = db.evaluasi_pegawai.find((e) => e.id_skp === skp.id_skp);
    const ikis = db.skp_rhk_indikator.filter((i) => i.id_skp === skp.id_skp);

    // Seluruh IKI pada SKP masuk dalam pembagi rata-rata (IKI yang belum dilaporkan bernilai 0%)
    let persenCapaian = 0;
    if (ikis.length > 0) {
      const stats = ikis.map((iki) => calculateIkiRealization(db, iki.id_iki));
      const avg = stats.reduce((sum, s) => sum + s.persen, 0) / stats.length;
      persenCapaian = Number(avg.toFixed(1));
    }

    const ratingHasil = determineRatingFromCapaian(persenCapaian);
    const ratingPerilaku = existing?.rating_perilaku ?? 'SESUAI_EKSPEKTASI';
    const predikat = determinePredikatKinerja(ratingHasil, ratingPerilaku);

    let idEvaluasi = existing?.id_evaluasi;
    if (!idEvaluasi) {
      idEvaluasi = generateNextId(allocatedIds, 'EVAL-', 3);
      allocatedIds.push(idEvaluasi);
    }

    return {
      id_evaluasi: idEvaluasi,
      id_skp: skp.id_skp,
      persen_capaian: persenCapaian,
      rating_hasil_kerja: ratingHasil,
      rating_perilaku: ratingPerilaku,
      predikat_kinerja: predikat,
    };
  });
}

export function computeRollupLkjipDraft(
  db: DatabaseState,
  evaluatedList?: EvaluasiPegawai[],
): LkjipCapaianOpd[] {
  const evals = evaluatedList ?? computeRollupEvaluasiPegawai(db);
  const validPkIds = new Set(db.pk_perjanjian_kinerja.map((pk) => pk.id_pk));
  const allocatedIds = db.lkjip_capaian_opd.map((l) => l.id_lkjip);

  const avgSkpAll =
    evals.length > 0
      ? Number((evals.reduce((s, e) => s + e.persen_capaian, 0) / evals.length).toFixed(1))
      : 0;

  const result: LkjipCapaianOpd[] = [];

  for (const iku of db.renstra_iku_opd) {
    const matchingPks = db.pk_perjanjian_kinerja.filter((pk) => pk.id_iku_opd === iku.id_iku_opd);
    const primaryPk = matchingPks[0];
    const existing = db.lkjip_capaian_opd.find((l) => l.id_iku_opd === iku.id_iku_opd);

    const resolvedPkId =
      primaryPk?.id_pk ??
      (existing?.id_pk && validPkIds.has(existing.id_pk) ? existing.id_pk : '');

    // Jangan buat baris LKjIP tanpa FK id_pk yang valid agar integritas database & localStorage tetap terjaga
    if (!resolvedPkId) {
      continue;
    }

    const pkIds = new Set(matchingPks.map((p) => p.id_pk));
    const relatedMphs = db.mph_matriks_peran.filter((m) => pkIds.has(m.id_pk));
    const mphIds = new Set(relatedMphs.map((m) => m.id_rhk_mph));
    const relatedIkis = db.skp_rhk_indikator.filter((i) => mphIds.has(i.id_rhk_mph));

    const ikiStats = relatedIkis.map((iki) => calculateIkiRealization(db, iki.id_iki));
    const reportedCount = ikiStats.filter((s) => s.jumlahLaporan > 0).length;

    const avgRollupPct =
      ikiStats.length > 0
        ? Number((ikiStats.reduce((sum, s) => sum + s.persen, 0) / ikiStats.length).toFixed(1))
        : existing?.persen_capaian_iku ?? 0;

    const realisasiCalculated = Number(((avgRollupPct / 100) * iku.target_5_tahun).toFixed(1));

    const relatedIkiIds = new Set(relatedIkis.map((i) => i.id_iki));
    const unverifiedCount = db.realisasi_dialog_tw.filter(
      (r) =>
        relatedIkiIds.has(r.id_iki) &&
        r.angka_realisasi > 0 &&
        ((r.url_bukti_dukung ?? '').trim() === '' || (r.umpan_balik_atasan ?? '').trim() === ''),
    ).length;

    const valueChanged =
      !existing ||
      existing.persen_capaian_iku !== avgRollupPct ||
      existing.realisasi_iku_opd !== realisasiCalculated;

    const generatedNote =
      `Agregasi otomatis (roll-up) dari ${reportedCount}/${ikiStats.length} IKI terkait PK (${avgRollupPct}% = ${realisasiCalculated} ${iku.satuan} dari target Renstra ${iku.target_5_tahun} ${iku.satuan}; rata-rata SKP instansi ${avgSkpAll}%).` +
      (unverifiedCount > 0
        ? ` Catatan audit: ${unverifiedCount} laporan realisasi pendukung belum melengkapi bukti dukung/umpan balik atasan.`
        : '');

    let idLkjip = existing?.id_lkjip;
    if (!idLkjip) {
      const year = primaryPk?.tahun ?? existing?.tahun ?? 2026;
      idLkjip = generateNextId(allocatedIds, `LKJIP-${year}-`, 2);
      allocatedIds.push(idLkjip);
    }

    result.push({
      id_lkjip: idLkjip,
      id_iku_opd: iku.id_iku_opd,
      id_pk: resolvedPkId,
      tahun: primaryPk?.tahun ?? existing?.tahun ?? 2026,
      realisasi_iku_opd: realisasiCalculated,
      persen_capaian_iku: avgRollupPct,
      analisis_faktor: valueChanged ? generatedNote : existing.analisis_faktor || generatedNote,
    });
  }

  return result;
}

// ============================================================================
// TAB 1: AUDIT STRUKTURAL OTOMATIS (REAL-TIME TYPESCRIPT)
// ============================================================================
export function runStructuralAudit(db: DatabaseState): StructuralAuditSummary {
  // 1. Sasaran/Pokin Tanpa Pengawal (pokin_node belum dipakai di mph_matriks_peran)
  const usedPokinIds = new Set(db.mph_matriks_peran.map((m) => m.id_pokin));
  const pokin_tanpa_pengawal: StructuralAnomaly[] = db.pokin_node
    .filter((node) => !usedPokinIds.has(node.id_pokin))
    .map((node) => ({
      id: `AUD-POKIN-${node.id_pokin}`,
      kategori: 'POKIN_TANPA_PENGAWAL',
      judul: `Pokin Level ${node.level} Belum Memiliki Pengawal di MPH`,
      entitas_ref: node.id_pokin,
      deskripsi: `Node Pohon Kinerja "${node.narasi_kondisi_csf}" (${node.id_pokin}) belum diturunkan ke satu pun pegawai pada Matriks Peran Hasil (mph_matriks_peran).`,
      dampak: 'Sasaran kinerja di Pohon Kinerja berisiko tidak terealisasi karena tidak ada penanggung jawab individu.',
      tingkat: 'KRITIS',
      target_modul: 'modul6_mph',
    }));

  // 2. Anggaran Tanpa Tuan (renja_dpa_tahunan pagu > 0 tanpa pokin_tagging_subkeg ATAU tanpa pk_perjanjian_kinerja)
  const taggedSubkegIds = new Set(db.pokin_tagging_subkeg.map((t) => t.id_subkeg_renstra));
  const pkDpaIds = new Set(db.pk_perjanjian_kinerja.map((pk) => pk.id_dpa));
  const anggaran_tanpa_tuan: StructuralAnomaly[] = db.renja_dpa_tahunan
    .filter((dpa) => {
      if (dpa.pagu_definitif_rp <= 0) return false;
      const hasTagging = taggedSubkegIds.has(dpa.id_subkeg_renstra);
      const hasPk = pkDpaIds.has(dpa.id_dpa);
      return !hasTagging || !hasPk;
    })
    .map((dpa) => {
      const subkeg = db.renstra_program_subkeg.find((s) => s.id_subkeg_renstra === dpa.id_subkeg_renstra);
      const rek = subkeg
        ? db.ref_kode_rekening.find((k) => k.kode_rekening === subkeg.kode_rekening)
        : null;
      const missingParts: string[] = [];
      if (!taggedSubkegIds.has(dpa.id_subkeg_renstra)) missingParts.push('Tagging Pohon Kinerja');
      if (!pkDpaIds.has(dpa.id_dpa)) missingParts.push('Perjanjian Kinerja (PK)');
      return {
        id: `AUD-DPA-${dpa.id_dpa}`,
        kategori: 'ANGGARAN_TANPA_TUAN',
        judul: `Anggaran Tanpa Tuan: ${dpa.id_dpa}`,
        entitas_ref: dpa.id_dpa,
        deskripsi: `DPA "${rek?.nomenklatur_kepmendagri ?? dpa.id_subkeg_renstra}" dengan pagu Rp ${dpa.pagu_definitif_rp.toLocaleString('id-ID')} tidak memiliki relasi ke ${missingParts.join(' dan ')}.`,
        dampak: 'Belanja APBD tidak mendukung sasaran Pohon Kinerja secara terukur (pelanggaran prinsip Value for Money / SAKIP).',
        tingkat: 'KRITIS',
        target_modul: 'vfm',
      };
    });

  // 3. Target & Pagu Drift (DPA vs PK, serta akumulasi Target TW Renaksi vs Target PK)
  const target_drift: StructuralAnomaly[] = [];
  for (const pk of db.pk_perjanjian_kinerja) {
    const dpa = db.renja_dpa_tahunan.find((d) => d.id_dpa === pk.id_dpa);
    if (dpa && dpa.target_tahunan !== pk.target_pk_tahunan) {
      const selisih = Math.abs(dpa.target_tahunan - pk.target_pk_tahunan);
      target_drift.push({
        id: `AUD-DRIFT-${pk.id_pk}`,
        kategori: 'TARGET_DRIFT',
        judul: `Target Drift antara ${dpa.id_dpa} dan ${pk.id_pk}`,
        entitas_ref: `${dpa.id_dpa} ↔ ${pk.id_pk}`,
        deskripsi: `Target pada DPA Tahunan (${dpa.id_dpa}) tercatat ${dpa.target_tahunan} ${dpa.satuan}, sedangkan pada Perjanjian Kinerja (${pk.id_pk}) tercatat ${pk.target_pk_tahunan} ${dpa.satuan} (selisih ${selisih} ${dpa.satuan}).`,
        dampak: 'Ketidakkonsistenan dokumen perencanaan anggaran dan kontrak kinerja pimpinan menurunkan nilai evaluasi SAKIP.',
        tingkat: 'PERINGATAN',
        target_modul: 'modul5_pk',
      });
    }
    if (dpa && dpa.pagu_definitif_rp !== pk.pagu_anggaran_pk) {
      const selisihRp = Math.abs(dpa.pagu_definitif_rp - pk.pagu_anggaran_pk);
      target_drift.push({
        id: `AUD-PAGU-DRIFT-${pk.id_pk}`,
        kategori: 'TARGET_DRIFT',
        judul: `Pagu Drift antara ${dpa.id_dpa} dan ${pk.id_pk}`,
        entitas_ref: `${dpa.id_dpa} ↔ ${pk.id_pk}`,
        deskripsi: `Pagu definitif DPA (${dpa.id_dpa}) tercatat Rp ${dpa.pagu_definitif_rp.toLocaleString('id-ID')}, sedangkan pagu pada Perjanjian Kinerja (${pk.id_pk}) tercatat Rp ${pk.pagu_anggaran_pk.toLocaleString('id-ID')} (selisih Rp ${selisihRp.toLocaleString('id-ID')}).`,
        dampak: 'Perbedaan angka pagu APBD antara DPA dan Perjanjian Kinerja mengganggu akurasi pelaporan Value for Money.',
        tingkat: 'PERINGATAN',
        target_modul: 'modul5_pk',
      });
    }

    const pkRenaksis = db.pk_rencana_aksi.filter((ra) => ra.id_pk === pk.id_pk);
    if (pkRenaksis.length > 0) {
      const totalRenaksiTw = pkRenaksis.reduce(
        (sum, ra) => sum + ra.target_tw1 + ra.target_tw2 + ra.target_tw3 + ra.target_tw4,
        0,
      );
      if (totalRenaksiTw !== pk.target_pk_tahunan) {
        target_drift.push({
          id: `AUD-RENAKSI-DRIFT-${pk.id_pk}`,
          kategori: 'TARGET_DRIFT',
          judul: `Selisih Target Renaksi TW I–IV terhadap ${pk.id_pk}`,
          entitas_ref: `${pk.id_pk} ↔ Renaksi`,
          deskripsi: `Akumulasi target Rencana Aksi TW I–IV untuk ${pk.id_pk} berjumlah ${totalRenaksiTw}, tidak sinkron dengan target tahunan PK sebesar ${pk.target_pk_tahunan}.`,
          dampak: 'Pemantauan progres triwulanan tidak akan tepat sasaran terhadap kontrak kinerja tahunan.',
          tingkat: 'PERINGATAN',
          target_modul: 'modul5_pk',
        });
      }
    }
  }

  // 4. Paradoks Capaian (rata-rata capaian SKP pegawai >= 95%, tetapi capaian IKU di LKjIP < 80%)
  const paradoks_capaian: StructuralAnomaly[] = [];
  const avgSkp =
    db.evaluasi_pegawai.length > 0
      ? Number(
          (
            db.evaluasi_pegawai.reduce((sum, e) => sum + e.persen_capaian, 0) /
            db.evaluasi_pegawai.length
          ).toFixed(1),
        )
      : 0;

  if (avgSkp >= 95) {
    for (const lkjip of db.lkjip_capaian_opd) {
      if (lkjip.persen_capaian_iku < 80) {
        const iku = db.renstra_iku_opd.find((i) => i.id_iku_opd === lkjip.id_iku_opd);
        paradoks_capaian.push({
          id: `AUD-PARADOKS-${lkjip.id_lkjip}`,
          kategori: 'PARADOKS_CAPAIAN',
          judul: `Paradoks Capaian: SKP ${avgSkp}% vs IKU LKjIP ${lkjip.persen_capaian_iku}%`,
          entitas_ref: lkjip.id_lkjip,
          deskripsi: `Rata-rata capaian SKP pegawai BPSDM mencapai ${avgSkp}% (>= 95%), namun capaian IKU OPD "${iku?.nama_iku_kaban ?? lkjip.id_iku_opd}" pada LKjIP hanya ${lkjip.persen_capaian_iku}% (< 80%).`,
          dampak: 'Mengindikasikan target/indikator SKP individu terlalu mudah (output administratif) sehingga tidak mendongkrak outcome organisasi.',
          tingkat: 'KRITIS',
          target_modul: 'modul9_evaluasi',
        });
      }
    }
  }

  // 5. Realisasi Tanpa Bukti/Dialog (angka_realisasi > 0 tetapi url_bukti_dukung atau umpan_balik_atasan kosong)
  const realisasi_tanpa_bukti: StructuralAnomaly[] = db.realisasi_dialog_tw
    .filter(
      (r) =>
        r.angka_realisasi > 0 &&
        ((r.url_bukti_dukung ?? '').trim() === '' || (r.umpan_balik_atasan ?? '').trim() === ''),
    )
    .map((r) => {
      const peg = db.ref_pegawai.find((p) => p.nip === r.nip);
      const missing: string[] = [];
      if ((r.url_bukti_dukung ?? '').trim() === '') missing.push('Tautan Bukti Dukung');
      if ((r.umpan_balik_atasan ?? '').trim() === '') missing.push('Umpan Balik Dialog Atasan');
      return {
        id: `AUD-BUKTI-${r.id_realisasi}`,
        kategori: 'REALISASI_TANPA_BUKTI',
        judul: `Realisasi TW ${r.triwulan} Tanpa ${missing.join(' & ')}`,
        entitas_ref: r.id_realisasi,
        deskripsi: `Pelaporan ${r.id_realisasi} (${peg?.nama ?? r.nip}, IKI ${r.id_iki}) mengklaim realisasi ${r.angka_realisasi}, tetapi ${missing.join(' dan ')} masih kosong.`,
        dampak: 'Klaim capaian kinerja tidak akuntabel dan melanggar ketentuan dialog kinerja berkelanjutan PermenPANRB 6/2022.',
        tingkat: 'PERINGATAN',
        target_modul: 'modul8_dialog',
      };
    });

  const semua = [
    ...pokin_tanpa_pengawal,
    ...anggaran_tanpa_tuan,
    ...target_drift,
    ...paradoks_capaian,
    ...realisasi_tanpa_bukti,
  ];

  return {
    total_anomali: semua.length,
    pokin_tanpa_pengawal,
    anggaran_tanpa_tuan,
    target_drift,
    paradoks_capaian,
    realisasi_tanpa_bukti,
    semua,
  };
}

// ============================================================================
// TAB 2 HELPER: RANTAI NARASI UNTUK AUDIT SEMANTIK GEMINI API
// ============================================================================
export function buildSemanticAuditChains(db: DatabaseState): SemanticAuditChainPayload[] {
  return db.skp_rhk_indikator.map((iki) => {
    const skp = db.skp_tahunan.find((s) => s.id_skp === iki.id_skp);
    const pegawai = skp ? db.ref_pegawai.find((p) => p.nip === skp.nip) : undefined;
    const mph = db.mph_matriks_peran.find((m) => m.id_rhk_mph === iki.id_rhk_mph);
    const pokin = mph ? db.pokin_node.find((p) => p.id_pokin === mph.id_pokin) : undefined;
    const sasaranOpd = pokin
      ? db.renstra_sasaran_opd.find((so) => so.id_sasaran_opd === pokin.id_sasaran_opd)
      : undefined;
    const sasaranDaerah = sasaranOpd
      ? db.rpjmd_sasaran_daerah.find((sd) => sd.id_sasaran_daerah === sasaranOpd.id_sasaran_daerah)
      : undefined;

    return {
      id_iki: iki.id_iki,
      pegawai_nama: pegawai?.nama ?? '-',
      jabatan: pegawai?.nama_jabatan ?? '-',
      unit_kerja: pegawai?.unit_kerja ?? '-',
      sasaran_daerah: sasaranDaerah?.uraian_sasaran ?? '-',
      sasaran_opd: sasaranOpd?.uraian_sasaran_bpsdm ?? '-',
      pokin_narasi: pokin?.narasi_kondisi_csf ?? '-',
      jenis_cascading: pokin?.jenis_cascading ?? '-',
      peran_tim: mph?.peran_tim ?? '-',
      rhk_narasi: mph?.narasi_rhk_intermediasi ?? '-',
      jenis_rhk: iki.jenis_rhk,
      aspek: iki.aspek,
      narasi_iki: iki.narasi_iki,
      target_individu: iki.target_individu,
      satuan: iki.satuan,
    };
  });
}

// ============================================================================
// DASHBOARD EKSEKUTIF KPI & GRAFIK
// ============================================================================
export function computeDashboardMetrics(db: DatabaseState) {
  const totalPaguDpa = db.renja_dpa_tahunan.reduce((sum, d) => sum + d.pagu_definitif_rp, 0);
  const totalPaguPk = db.pk_perjanjian_kinerja.reduce((sum, pk) => sum + pk.pagu_anggaran_pk, 0);

  // Hitung pagu DPA yang terikat PK tanpa double-counting bila beberapa PK merujuk DPA yang sama
  const totalPaguTerkaitPkCapped = db.renja_dpa_tahunan.reduce((sum, dpa) => {
    const pkSumForDpa = db.pk_perjanjian_kinerja
      .filter((pk) => pk.id_dpa === dpa.id_dpa)
      .reduce((s, pk) => s + pk.pagu_anggaran_pk, 0);
    return sum + Math.min(dpa.pagu_definitif_rp, pkSumForDpa);
  }, 0);

  const avgSkpCapaian =
    db.evaluasi_pegawai.length > 0
      ? Number(
          (
            db.evaluasi_pegawai.reduce((sum, e) => sum + e.persen_capaian, 0) /
            db.evaluasi_pegawai.length
          ).toFixed(1),
        )
      : 0;

  const avgIkuLkjip =
    db.lkjip_capaian_opd.length > 0
      ? Number(
          (
            db.lkjip_capaian_opd.reduce((sum, l) => sum + l.persen_capaian_iku, 0) /
            db.lkjip_capaian_opd.length
          ).toFixed(1),
        )
      : 0;

  const audit = runStructuralAudit(db);

  // Grafik 1: Pagu DPA vs Pagu PK per DPA
  const budgetChart = db.renja_dpa_tahunan.map((dpa) => {
    const pkPagu = db.pk_perjanjian_kinerja
      .filter((pk) => pk.id_dpa === dpa.id_dpa)
      .reduce((s, pk) => s + pk.pagu_anggaran_pk, 0);
    const subkeg = db.renstra_program_subkeg.find((s) => s.id_subkeg_renstra === dpa.id_subkeg_renstra);
    const rek = subkeg
      ? db.ref_kode_rekening.find((k) => k.kode_rekening === subkeg.kode_rekening)
      : null;
    const shortLabel = rek
      ? rek.nomenklatur_kepmendagri.replace(/^Penyelenggaraan\s+/i, '').slice(0, 26)
      : dpa.id_dpa;

    return {
      id_dpa: dpa.id_dpa,
      nama: shortLabel,
      pagu_dpa_juta: Number((dpa.pagu_definitif_rp / 1_000_000).toFixed(0)),
      pagu_pk_juta: Number((pkPagu / 1_000_000).toFixed(0)),
    };
  });

  // Grafik 2: Perbandingan Capaian SKP vs IKU LKjIP (Visualisasi Paradoks)
  const skpVsIkuChart = db.lkjip_capaian_opd.map((l) => {
    const iku = db.renstra_iku_opd.find((i) => i.id_iku_opd === l.id_iku_opd);
    return {
      kode: l.id_iku_opd,
      nama: iku?.nama_iku_kaban.slice(0, 28) ?? l.id_iku_opd,
      capaian_iku: l.persen_capaian_iku,
      rata_skp: avgSkpCapaian,
    };
  });

  return {
    totalPaguDpa,
    totalPaguPk,
    persenPaguTerkaitPk:
      totalPaguDpa > 0
        ? Math.min(100, Number(((totalPaguTerkaitPkCapped / totalPaguDpa) * 100).toFixed(1)))
        : 0,
    totalPegawai: db.ref_pegawai.length,
    totalPokin: db.pokin_node.length,
    avgSkpCapaian,
    avgIkuLkjip,
    audit,
    budgetChart,
    skpVsIkuChart,
  };
}
