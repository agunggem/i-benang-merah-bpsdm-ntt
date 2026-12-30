import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { GET as handleAdminUsersGet, POST as handleAdminUsersPost } from './api/admin-users';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Muat .env.local lebih dulu (prioritas lokal sesuai README & Vite), lalu fallback ke .env
const envLocalPath = path.resolve(__dirname, '.env.local');
if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
}
dotenv.config({ path: path.resolve(__dirname, '.env') });

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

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
      description: 'Ringkasan eksekutif hasil audit semantik keselarasan kinerja BPSDM Provinsi NTT dalam Bahasa Indonesia formal.',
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
            description: 'Penjelasan substansial mengapa indikator salah jenis (output vs outcome), putus kausalitas, atau sudah selaras.',
          },
          rekomendasi_perbaikan_iki: {
            type: 'string',
            description: 'Saran redaksi kalimat IKI perbaikan yang terukur sesuai PermenPANRB No. 6 Tahun 2022. Jika sudah selaras, beri catatan penguatan.',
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.post('/api/audit-semantik', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(503).json({
          error:
            'Kunci API Gemini belum dikonfigurasi di server. Silakan periksa panel Settings > Secrets.',
        });
        return;
      }

      const chains = req.body?.chains as SemanticAuditChainInput[] | undefined;
      if (!Array.isArray(chains) || chains.length === 0) {
        res.status(400).json({
          error: 'Data rantai kinerja (Sasaran -> Pokin -> RHK -> IKI) tidak boleh kosong.',
        });
        return;
      }
      if (chains.length > 200) {
        res.status(400).json({
          error: 'Jumlah rantai kinerja melebihi batas maksimum 200 item per permintaan audit.',
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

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
        res.status(502).json({
          error: 'Model Gemini tidak mengembalikan respons teks audit. Silakan coba kembali.',
        });
        return;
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
        res.status(502).json({
          error: 'Respons JSON dari model Gemini tidak sesuai skema audit yang diharapkan.',
        });
        return;
      }
      const clampedScore = Math.max(0, Math.min(100, Math.round(parsed.skor_keselarasan)));
      res.json({
        ...parsed,
        skor_keselarasan: clampedScore,
        audited_at: new Date().toISOString(),
        model_used: 'Gemini 3.5 Flash Lite',
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Terjadi kesalahan saat memanggil Gemini API.';
      console.error('[api/audit-semantik] Error:', err);
      res.status(500).json({
        error: `Gagal menjalankan Audit AI Semantik: ${message}`,
      });
    }
  });

  app.get('/api/admin-users', async (req, res) => {
    try {
      const headers = new Headers();
      if (req.headers.authorization) headers.set('authorization', req.headers.authorization);
      const webReq = new Request(`http://localhost:${PORT}/api/admin-users`, {
        method: 'GET',
        headers,
      });
      const webRes = await handleAdminUsersGet(webReq);
      const text = await webRes.text();
      res.status(webRes.status).type('application/json').send(text);
    } catch (err: unknown) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Internal server error' });
    }
  });

  app.post('/api/admin-users', async (req, res) => {
    try {
      const headers = new Headers({ 'content-type': 'application/json' });
      if (req.headers.authorization) headers.set('authorization', req.headers.authorization);
      const webReq = new Request(`http://localhost:${PORT}/api/admin-users`, {
        method: 'POST',
        headers,
        body: JSON.stringify(req.body ?? {}),
      });
      const webRes = await handleAdminUsersPost(webReq);
      const text = await webRes.text();
      res.status(webRes.status).type('application/json').send(text);
    } catch (err: unknown) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Internal server error' });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SI-BENANG MERAH server berjalan di http://0.0.0.0:${PORT}`);
  });
}

startServer();
