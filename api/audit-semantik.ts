import { GoogleGenAI } from '@google/genai';

interface SemanticAuditChainInput {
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

const AUDIT_SCHEMA = {
  type: 'object',
  properties: {
    ringkasan_eksekutif: {
      type: 'string',
      description:
        'Ringkasan eksekutif hasil audit semantik keselarasan kinerja BPSDM Provinsi NTT dalam Bahasa Indonesia formal.',
    },
    skor_keselarasan: {
      type: 'integer',
      description: 'Skor keseluruhan kualitas keselarasan substansi dari 0 sampai 100.',
    },
    temuan: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id_iki: { type: 'string' },
          pegawai_nama: { type: 'string' },
          jabatan: { type: 'string' },
          kategori_temuan: {
            type: 'string',
            enum: ['SALAH_JENIS_INDIKATOR', 'PUTUS_KAUSALITAS', 'SELARAS'],
          },
          tingkat_keparahan: {
            type: 'string',
            enum: ['KRITIS', 'PERINGATAN', 'SESUAI'],
          },
          analisis: {
            type: 'string',
            description:
              'Penjelasan substansial mengapa indikator salah jenis (output vs outcome), putus kausalitas, atau sudah selaras.',
          },
          rekomendasi_perbaikan_iki: {
            type: 'string',
            description:
              'Saran redaksi kalimat IKI perbaikan yang terukur sesuai PermenPANRB No. 6 Tahun 2022. Jika sudah selaras, beri catatan penguatan.',
          },
          dasar_regulasi: {
            type: 'string',
            description: 'Rujukan pasal atau prinsip pada PermenPANRB No. 6 Tahun 2022 atau SAKIP.',
          },
        },
        required: [
          'id_iki',
          'pegawai_nama',
          'jabatan',
          'kategori_temuan',
          'tingkat_keparahan',
          'analisis',
          'rekomendasi_perbaikan_iki',
          'dasar_regulasi',
        ],
      },
    },
  },
  required: ['ringkasan_eksekutif', 'skor_keselarasan', 'temuan'],
};

export async function POST(request: Request): Promise<Response> {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return Response.json(
        {
          error:
            'Kunci API Gemini (GEMINI_API_KEY) belum dikonfigurasi pada Environment Variables Vercel.',
        },
        { status: 503 },
      );
    }

    const body = (await request.json().catch(() => null)) as {
      chains?: SemanticAuditChainInput[];
    } | null;
    const chains = body?.chains;

    if (!Array.isArray(chains) || chains.length === 0) {
      return Response.json(
        {
          error: 'Data rantai kinerja (Sasaran -> Pokin -> RHK -> IKI) tidak boleh kosong.',
        },
        { status: 400 },
      );
    }
    if (chains.length > 200) {
      return Response.json(
        {
          error: 'Jumlah rantai kinerja melebihi batas maksimum 200 item per permintaan audit.',
        },
        { status: 400 },
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const systemInstruction = [
      'Anda adalah Auditor Senior Manajemen Kinerja ASN dan SAKIP yang menguasai PermenPANRB No. 6 Tahun 2022 dan PermenPANRB No. 89 Tahun 2021.',
      'Audit rantai benang merah kinerja BPSDM Provinsi NTT (Sasaran RPJMD -> Sasaran Renstra OPD -> Pohon Kinerja -> RHK MPH -> IKI SKP).',
      'Klasifikasikan setiap item secara ketat:',
      '1. SALAH_JENIS_INDIKATOR: Pejabat pimpinan (Kepala Badan, Sekretaris, Kepala Bidang) masih memakai indikator administratif/output mentah (misal jumlah surat undangan, rapat, SPJ) bukan outcome/kualitas.',
      '2. PUTUS_KAUSALITAS: RHK dan IKI staf tidak memiliki hubungan sebab-akibat logis dengan Pohon Kinerja dan Sasaran BPSDM (misal kebersihan/pengecatan pagar ditempel ke Pokin kompetensi teknis ASN).',
      '3. SELARAS: Hubungan kausalitas logis kuat dan jenjang indikator tepat.',
      'Jaga respons tetap padat dan tajam dalam Bahasa Indonesia formal: ringkasan_eksekutif maks 3 kalimat, analisis maks 2 kalimat per item, rekomendasi_perbaikan_iki 1 kalimat indikator terukur.',
    ].join('\n');

    const prompt = `Audit seluruh ${chains.length} item rantai kinerja BPSDM Provinsi NTT berikut berdasarkan id_iki:\n\n${JSON.stringify(
      chains,
    )}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: {
        thinking_level: 'minimal',
      },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: AUDIT_SCHEMA,
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return Response.json(
        {
          error: 'Model Gemini tidak mengembalikan respons teks audit. Silakan coba kembali.',
        },
        { status: 502 },
      );
    }

    const cleanedJson = rawText
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const parsed = JSON.parse(cleanedJson) as {
      ringkasan_eksekutif?: unknown;
      skor_keselarasan?: unknown;
      temuan?: unknown;
    };

    if (
      typeof parsed.ringkasan_eksekutif !== 'string' ||
      typeof parsed.skor_keselarasan !== 'number' ||
      !Array.isArray(parsed.temuan)
    ) {
      return Response.json(
        {
          error: 'Respons JSON dari model Gemini tidak sesuai skema audit yang diharapkan.',
        },
        { status: 502 },
      );
    }

    const clampedScore = Math.max(0, Math.min(100, Math.round(parsed.skor_keselarasan)));

    return Response.json({
      ...parsed,
      skor_keselarasan: clampedScore,
      audited_at: new Date().toISOString(),
      model_used: 'Gemini 3.5 Flash Lite',
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Terjadi kesalahan saat memanggil Gemini API.';
    console.error('[api/audit-semantik] Error:', err);
    return Response.json(
      { error: `Gagal menjalankan Audit AI Semantik: ${message}` },
      { status: 500 },
    );
  }
}
