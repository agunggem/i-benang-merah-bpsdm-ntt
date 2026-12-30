import React, { useRef } from 'react';
import { Code2, Download, Image as ImageIcon } from 'lucide-react';
import { downloadTextFile, escapeHtml } from '../domain/panduanData';

interface DiagramCardProps {
  id: string;
  title: string;
  subtitle: string;
  filenameBase: string;
  children: React.ReactNode;
}

const DiagramCard: React.FC<DiagramCardProps> = ({
  id,
  title,
  subtitle,
  filenameBase,
  children,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const getSerializedSvg = (): { svgText: string; width: number; height: number } | null => {
    const svgEl = containerRef.current?.querySelector('svg');
    if (!svgEl) return null;
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const viewBox = clone.getAttribute('viewBox')?.split(/\s+/).map(Number) ?? [0, 0, 1080, 420];
    const width = viewBox[2] || 1080;
    const height = viewBox[3] || 420;
    clone.setAttribute('width', String(width));
    clone.setAttribute('height', String(height));
    const serializer = new XMLSerializer();
    return { svgText: serializer.serializeToString(clone), width, height };
  };

  const handleDownloadSvg = () => {
    const data = getSerializedSvg();
    if (!data) return;
    downloadTextFile(`${filenameBase}.svg`, data.svgText, 'image/svg+xml;charset=utf-8');
  };

  const handleDownloadPng = () => {
    const data = getSerializedSvg();
    if (!data) return;
    const img = new window.Image();
    const svgBlob = new Blob([data.svgText], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = data.width * scale;
      canvas.height = data.height * scale;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0, data.width, data.height);
        canvas.toBlob((blob) => {
          if (!blob) return;
          const pngUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = `${filenameBase}.png`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.setTimeout(() => URL.revokeObjectURL(pngUrl), 4000);
        }, 'image/png');
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const handleDownloadHtml = () => {
    const data = getSerializedSvg();
    if (!data) return;
    const safeTitle = escapeHtml(title);
    const safeSubtitle = escapeHtml(subtitle);
    const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${safeTitle} — SI-BENANG MERAH BPSDM Prov. NTT</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 32px; }
    .card { max-width: 1140px; margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 24px; }
    h1 { font-size: 18px; margin: 0 0 6px; }
    p { font-size: 13px; color: #475569; margin: 0 0 20px; }
    svg { width: 100%; height: auto; display: block; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${safeTitle}</h1>
    <p>${safeSubtitle} — BPSDM Provinsi Nusa Tenggara Timur</p>
    ${data.svgText}
  </div>
</body>
</html>`;
    downloadTextFile(`${filenameBase}.html`, html, 'text/html;charset=utf-8');
  };

  return (
    <div id={id} className="rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-5 py-4 md:flex-row md:items-center">
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Unduh SVG
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Unduh PNG
          </button>
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Code2 className="h-3.5 w-3.5" />
            Unduh HTML
          </button>
        </div>
      </div>

      <div ref={containerRef} className="overflow-x-auto p-5">
        {children}
      </div>
    </div>
  );
};

export const PanduanDiagrams: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* DIAGRAM 1: FLOWCHART ALUR BISNIS 9 MODUL */}
      <DiagramCard
        id="diagram-flowchart"
        title="Diagram 2A — Flowchart Alur Bisnis SI-BENANG MERAH (Modul 1 s.d. 9)"
        subtitle="Siklus perencanaan, penganggaran, cascading kinerja, dialog triwulanan, hingga evaluasi & LKjIP sesuai PermenPANRB No. 6 Tahun 2022"
        filenameBase="flowchart-alur-bisnis-si-benang-merah"
      >
        <svg
          viewBox="0 0 1080 400"
          className="min-w-[780px] w-full h-auto"
          role="img"
          aria-label="Flowchart Alur Bisnis 9 Modul SI-BENANG MERAH"
        >
          <defs>
            <marker id="arrow-slate" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
            </marker>
            <marker id="arrow-emerald" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#047857" />
            </marker>
            <marker id="arrow-crimson" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#b91c1c" />
            </marker>
          </defs>

          <rect x="0" y="0" width="1080" height="400" fill="#ffffff" rx="8" />

          {/* Header Band */}
          <text x="36" y="30" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="13" fontWeight="700" fill="#047857">
            HULU PERENCANAAN &amp; PENGANGGARAN (MODUL 1–5)
          </text>

          {/* Row 1 Boxes (Modules 1 to 5) */}
          {[
            { x: 36, num: 'MODUL 1', title: 'RPJMD Daerah', sub: 'Sasaran & IKU Prov. NTT', bg: '#f8fafc', stroke: '#94a3b8' },
            { x: 242, num: 'MODUL 2', title: 'Renstra BPSDM', sub: 'Sasaran, IKU & Subkeg 5 Th', bg: '#f8fafc', stroke: '#94a3b8' },
            { x: 448, num: 'MODUL 3', title: 'Pohon Kinerja', sub: 'CSF Direct/Non-Direct + Tagging', bg: '#ecfdf5', stroke: '#047857' },
            { x: 654, num: 'MODUL 4', title: 'Renja & DPA', sub: 'Target & Pagu APBD 2026', bg: '#f8fafc', stroke: '#94a3b8' },
            { x: 860, num: 'MODUL 5', title: 'PK & Renaksi', sub: 'Kontrak Pimpinan & TW I–IV', bg: '#ecfdf5', stroke: '#047857' },
          ].map((b, idx) => (
            <g key={b.num}>
              <rect x={b.x} y={46} width="184" height="78" rx="6" fill={b.bg} stroke={b.stroke} strokeWidth="1.5" />
              <text x={b.x + 12} y={66} fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="700" fill="#047857">
                {b.num}
              </text>
              <text x={b.x + 12} y={86} fontFamily="Plus Jakarta Sans, sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">
                {b.title}
              </text>
              <text x={b.x + 12} y={106} fontFamily="Public Sans, sans-serif" fontSize="10.5" fill="#475569">
                {b.sub}
              </text>
              {idx < 4 && (
                <line
                  x1={b.x + 184}
                  y1={85}
                  x2={b.x + 204}
                  y2={85}
                  stroke="#475569"
                  strokeWidth="1.5"
                  markerEnd="url(#arrow-slate)"
                />
              )}
            </g>
          ))}

          {/* Connector from Row 1 (Modul 5) routed cleanly around left gutter into Row 2 (Modul 6) */}
          <path
            d="M 952 124 L 952 152 L 14 152 L 14 236 L 34 236"
            fill="none"
            stroke="#047857"
            strokeWidth="1.8"
            markerEnd="url(#arrow-emerald)"
          />
          <rect x="405" y="140" width="270" height="24" rx="4" fill="#ecfdf5" stroke="#047857" strokeWidth="1" />
          <text x="540" y="156" textAnchor="middle" fontFamily="Public Sans, sans-serif" fontSize="10.5" fontWeight="700" fill="#065f46">
            KUNCI 1: Wajib Relasi id_pokin + id_pk
          </text>

          {/* Row 2 Heading */}
          <text x="36" y="184" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="13" fontWeight="700" fill="#0f172a">
            HILIR KINERJA INDIVIDU, DIALOG &amp; AKUNTABILITAS (MODUL 6–9)
          </text>

          {/* Row 2 Boxes (Modules 6 to 9) */}
          {[
            { x: 36, num: 'MODUL 6', title: 'Matriks Peran (MPH)', sub: 'Peran Tim & RHK Intermediasi', bg: '#ecfdf5', stroke: '#047857' },
            { x: 296, num: 'MODUL 7', title: 'SKP, IKI & BerAKHLAK', sub: 'Wajib FK id_rhk_mph + Target', bg: '#ecfdf5', stroke: '#047857' },
            { x: 556, num: 'MODUL 8', title: 'Dialog & Realisasi TW', sub: 'Realisasi + Bukti + Umpan Balik', bg: '#f8fafc', stroke: '#94a3b8' },
            { x: 816, num: 'MODUL 9', title: 'Evaluasi & LKjIP', sub: 'Roll-Up Predikat & Auto-LKjIP', bg: '#0f172a', stroke: '#0f172a', dark: true },
          ].map((b, idx) => (
            <g key={b.num}>
              <rect x={b.x} y={195} width="228" height="82" rx="6" fill={b.bg} stroke={b.stroke} strokeWidth="1.5" />
              <text
                x={b.x + 14}
                y={216}
                fontFamily="JetBrains Mono, monospace"
                fontSize="10"
                fontWeight="700"
                fill={b.dark ? '#34d399' : '#047857'}
              >
                {b.num}
              </text>
              <text
                x={b.x + 14}
                y={237}
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontSize="13.5"
                fontWeight="700"
                fill={b.dark ? '#ffffff' : '#0f172a'}
              >
                {b.title}
              </text>
              <text
                x={b.x + 14}
                y={258}
                fontFamily="Public Sans, sans-serif"
                fontSize="11"
                fill={b.dark ? '#cbd5e1' : '#475569'}
              >
                {b.sub}
              </text>
              {idx < 3 && (
                <line
                  x1={b.x + 228}
                  y1={236}
                  x2={b.x + 258}
                  y2={236}
                  stroke="#047857"
                  strokeWidth="1.8"
                  markerEnd="url(#arrow-emerald)"
                />
              )}
            </g>
          ))}

          {/* Bottom Supervisory Loop: Audit Benang Merah */}
          <rect x="36" y="310" width="1008" height="66" rx="6" fill="#fef2f2" stroke="#fca5a5" strokeWidth="1.5" />
          <text x="54" y="334" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="13" fontWeight="700" fill="#991b1b">
            MESIN PENGAWASAN: AUDIT BENANG MERAH (REAL-TIME STRUKTURAL + GEMINI AI SEMANTIK)
          </text>
          <text x="54" y="356" fontFamily="Public Sans, sans-serif" fontSize="11.5" fill="#7f1d1d">
            Memindai 5 Anomali Struktural (Pokin Tanpa Pengawal · Anggaran Tanpa Tuan · Target Drift · Paradoks Capaian · Realisasi Tanpa Bukti) + Audit Kausalitas AI
          </text>
          <line x1="540" y1="310" x2="540" y2="281" stroke="#b91c1c" strokeWidth="1.5" strokeDasharray="4 3" markerEnd="url(#arrow-crimson)" />
        </svg>
      </DiagramCard>

      {/* DIAGRAM 2: ARSITEKTUR 3 KUNCI UTAMA & 19 ENTITAS ERD */}
      <DiagramCard
        id="diagram-3-kunci"
        title="Diagram 2B — Peta Relasi 3 Kunci Utama Benang Merah & 19 Entitas ERD"
        subtitle="Integritas Primary Key & Foreign Key yang mengikat kinerja, anggaran APBD (Value for Money), dan agregasi capaian"
        filenameBase="diagram-3-kunci-19-entitas-erd"
      >
        <svg
          viewBox="0 0 1080 370"
          className="min-w-[780px] w-full h-auto"
          role="img"
          aria-label="Diagram 3 Kunci Utama Benang Merah dan 19 Entitas ERD"
        >
          <rect x="0" y="0" width="1080" height="370" fill="#ffffff" rx="8" />

          {/* Master Data Top Strip */}
          <rect x="24" y="20" width="1032" height="58" rx="6" fill="#0f172a" />
          <text x="42" y="43" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700" fill="#34d399">
            MASTER REFERENSI INDUK (2 ENTITAS)
          </text>
          <text x="42" y="63" fontFamily="Public Sans, sans-serif" fontSize="12" fill="#e2e8f0">
            1. ref_pegawai (PK: nip, FK: atasan_langsung_nip)   |   2. ref_kode_rekening (PK: kode_rekening, Kepmendagri 050-5889)
          </text>

          {/* 3 Columns for 3 Kunci */}
          {/* KUNCI 1 */}
          <rect x="24" y="96" width="330" height="252" rx="6" fill="#ecfdf5" stroke="#047857" strokeWidth="1.5" />
          <text x="40" y="122" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700" fill="#047857">
            KUNCI 1 · BENANG MERAH KINERJA
          </text>
          <text x="40" y="142" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="14" fontWeight="700" fill="#0f172a">
            Relasi Wajib Cascading (8 Entitas)
          </text>
          {[
            '3. rpjmd_sasaran_daerah (PK)',
            '4. rpjmd_iku_daerah → id_sasaran_daerah',
            '5. renstra_sasaran_opd → id_sasaran_daerah',
            '6. renstra_iku_opd → id_sasaran_opd',
            '8. pokin_node → id_sasaran_opd, parent',
            '13. mph_matriks_peran → WAJIB id_pokin & id_pk',
            '14. skp_tahunan → nip, nip_penilai',
            '15. skp_rhk_indikator → WAJIB id_rhk_mph',
          ].map((line, i) => (
            <text
              key={line}
              x="40"
              y={170 + i * 21}
              fontFamily="JetBrains Mono, monospace"
              fontSize="10.5"
              fill={line.includes('WAJIB') ? '#065f46' : '#334155'}
              fontWeight={line.includes('WAJIB') ? '700' : '400'}
            >
              {line}
            </text>
          ))}

          {/* KUNCI 2 */}
          <rect x="375" y="96" width="330" height="252" rx="6" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
          <text x="391" y="122" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700" fill="#0f172a">
            KUNCI 2 · BENANG MERAH ANGGARAN
          </text>
          <text x="391" y="142" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="14" fontWeight="700" fill="#0f172a">
            Value for Money Trace (5 Entitas)
          </text>
          {[
            '7. renstra_program_subkeg → kode_rekening',
            '9. pokin_tagging_subkeg → id_pokin, subkeg',
            '10. renja_dpa_tahunan → id_subkeg_renstra',
            '11. pk_perjanjian_kinerja → id_iku, id_dpa',
            '12. pk_rencana_aksi → id_pk (TW I–IV)',
          ].map((line, i) => (
            <text
              key={line}
              x="391"
              y={172 + i * 23}
              fontFamily="JetBrains Mono, monospace"
              fontSize="10.5"
              fill="#334155"
            >
              {line}
            </text>
          ))}
          <rect x="391" y="290" width="298" height="42" rx="4" fill="#fffbeb" stroke="#f59e0b" />
          <text x="401" y="308" fontFamily="Public Sans, sans-serif" fontSize="10.5" fontWeight="700" fill="#92400e">
            Deteksi Otomatis Value for Money:
          </text>
          <text x="401" y="324" fontFamily="Public Sans, sans-serif" fontSize="10" fill="#92400e">
            Anggaran Tanpa Tuan &amp; Target Drift DPA vs PK
          </text>

          {/* KUNCI 3 */}
          <rect x="726" y="96" width="330" height="252" rx="6" fill="#f8fafc" stroke="#047857" strokeWidth="1.5" />
          <text x="742" y="122" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700" fill="#047857">
            KUNCI 3 · TARGET &amp; REALISASI
          </text>
          <text x="742" y="142" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="14" fontWeight="700" fill="#0f172a">
            Roll-Up &amp; Evaluasi (4 Entitas)
          </text>
          {[
            '16. skp_perilaku_kerja → BerAKHLAK (id_skp)',
            '17. realisasi_dialog_tw → id_iki, id_renaksi',
            '18. evaluasi_pegawai → Roll-Up % & Predikat',
            '19. lkjip_capaian_opd → Auto-Draft IKU OPD',
          ].map((line, i) => (
            <text
              key={line}
              x="742"
              y={172 + i * 24}
              fontFamily="JetBrains Mono, monospace"
              fontSize="10.5"
              fill="#334155"
            >
              {line}
            </text>
          ))}
          <rect x="742" y="274" width="298" height="58" rx="4" fill="#fef2f2" stroke="#f87171" />
          <text x="752" y="294" fontFamily="Public Sans, sans-serif" fontSize="10.5" fontWeight="700" fill="#991b1b">
            Deteksi Otomatis Evaluasi:
          </text>
          <text x="752" y="310" fontFamily="Public Sans, sans-serif" fontSize="10" fill="#991b1b">
            1. Realisasi Tanpa URL Bukti / Umpan Balik
          </text>
          <text x="752" y="324" fontFamily="Public Sans, sans-serif" fontSize="10" fill="#991b1b">
            2. Paradoks Capaian (SKP &gt;= 95% vs IKU &lt; 80%)
          </text>
        </svg>
      </DiagramCard>

      {/* DIAGRAM 3: MEKANISME AUDIT BENANG MERAH DUAL-LAYER */}
      <DiagramCard
        id="diagram-audit-dual"
        title="Diagram 2C — Arsitektur Pengawasan Ganda: Audit Struktural & Audit AI Semantik"
        subtitle="Kombinasi validasi deterministik berbasis aturan relasional dengan penalaran bahasa alami Gemini API di sisi server"
        filenameBase="diagram-mekanisme-audit-benang-merah"
      >
        <svg
          viewBox="0 0 1080 280"
          className="min-w-[760px] w-full h-auto"
          role="img"
          aria-label="Diagram Mekanisme Audit Struktural dan AI Semantik"
        >
          <rect x="0" y="0" width="1080" height="280" fill="#ffffff" rx="8" />

          {/* Input Source */}
          <rect x="24" y="65" width="210" height="146" rx="6" fill="#0f172a" />
          <text x="42" y="96" fontFamily="JetBrains Mono, monospace" fontSize="10.5" fontWeight="700" fill="#34d399">
            SUMBER DATA AKTIF
          </text>
          <text x="42" y="120" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="14" fontWeight="700" fill="#ffffff">
            19 Tabel Relasional
          </text>
          <text x="42" y="144" fontFamily="Public Sans, sans-serif" fontSize="11" fill="#cbd5e1">
            Client-Side Store (localStorage)
          </text>
          <text x="42" y="164" fontFamily="Public Sans, sans-serif" fontSize="11" fill="#cbd5e1">
            Backup/Restore JSON Tervalidasi
          </text>
          <text x="42" y="184" fontFamily="Public Sans, sans-serif" fontSize="11" fill="#cbd5e1">
            BPSDM Provinsi NTT TA 2026
          </text>

          {/* Layer 1 */}
          <rect x="294" y="24" width="350" height="106" rx="6" fill="#fffbeb" stroke="#d97706" strokeWidth="1.5" />
          <text x="312" y="48" fontFamily="JetBrains Mono, monospace" fontSize="10.5" fontWeight="700" fill="#b45309">
            LAPIS 1 · AUDIT STRUKTURAL (REAL-TIME CLIENT)
          </text>
          <text x="312" y="70" fontFamily="Public Sans, sans-serif" fontSize="11.5" fill="#78350f">
            • Pokin Tanpa Pengawal &amp; Anggaran Tanpa Tuan
          </text>
          <text x="312" y="90" fontFamily="Public Sans, sans-serif" fontSize="11.5" fill="#78350f">
            • Target Drift (DPA vs PK) &amp; Paradoks Capaian
          </text>
          <text x="312" y="110" fontFamily="Public Sans, sans-serif" fontSize="11.5" fill="#78350f">
            • Realisasi Triwulan Tanpa Bukti / Dialog Atasan
          </text>

          {/* Layer 2 */}
          <rect x="294" y="148" width="350" height="106" rx="6" fill="#ecfdf5" stroke="#047857" strokeWidth="1.5" />
          <text x="312" y="172" fontFamily="JetBrains Mono, monospace" fontSize="10.5" fontWeight="700" fill="#047857">
            LAPIS 2 · AUDIT SEMANTIK AI (SERVER GEMINI API)
          </text>
          <text x="312" y="194" fontFamily="Public Sans, sans-serif" fontSize="11.5" fill="#064e3b">
            • Rute Aman: POST /api/audit-semantik
          </text>
          <text x="312" y="214" fontFamily="Public Sans, sans-serif" fontSize="11.5" fill="#064e3b">
            • Deteksi Salah Jenis Indikator (Output vs Outcome)
          </text>
          <text x="312" y="234" fontFamily="Public Sans, sans-serif" fontSize="11.5" fill="#064e3b">
            • Deteksi Putusnya Kausalitas &amp; Saran Redaksi IKI
          </text>

          {/* Output Action */}
          <rect x="704" y="54" width="352" height="168" rx="6" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
          <text x="722" y="82" fontFamily="JetBrains Mono, monospace" fontSize="10.5" fontWeight="700" fill="#047857">
            TINDAK LANJUT &amp; OUTPUT PIMPINAN
          </text>
          <text x="722" y="106" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="14" fontWeight="700" fill="#0f172a">
            Perbaikan Langsung &amp; Pelaporan SAKIP
          </text>
          <text x="722" y="132" fontFamily="Public Sans, sans-serif" fontSize="11.5" fill="#334155">
            1. Navigasi 1-klik ke Modul Perbaikan Anomali
          </text>
          <text x="722" y="154" fontFamily="Public Sans, sans-serif" fontSize="11.5" fill="#334155">
            2. Terapkan Rekomendasi Redaksi IKI dari AI
          </text>
          <text x="722" y="176" fontFamily="Public Sans, sans-serif" fontSize="11.5" fill="#334155">
            3. Ekspor Nota Dinas Pimpinan, CSV &amp; Auto-LKjIP
          </text>
          <text x="722" y="198" fontFamily="Public Sans, sans-serif" fontSize="11.5" fill="#334155">
            4. Kesiapan Evaluasi SAKIP &amp; Indeks SPBE
          </text>

          {/* Connecting Arrows */}
          <path d="M 234 115 L 292 77" fill="none" stroke="#d97706" strokeWidth="1.8" />
          <path d="M 234 160 L 292 200" fill="none" stroke="#047857" strokeWidth="1.8" />
          <path d="M 644 77 L 702 115" fill="none" stroke="#d97706" strokeWidth="1.8" />
          <path d="M 644 200 L 702 162" fill="none" stroke="#047857" strokeWidth="1.8" />
        </svg>
      </DiagramCard>
    </div>
  );
};
