import { jsPDF } from 'jspdf';
import { computeDashboardMetrics } from './analytics';
import { formatRupiah } from './formatters';
import {
  MANUAL_SECTIONS,
  SOP_STEPS,
  SPBE_ARCHITECTURE_ROWS,
  VOICE_OVER_SEGMENTS,
} from './panduanData';
import type { DatabaseState } from './types';

function pdfSafeText(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u2194/g, '<->')
    .replace(/\u00B7/g, '|')
    .replace(/\u00B1/g, '+/-')
    .replace(/\u00D7/g, 'x')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/\u2022/g, '-');
}

function triggerPdfDownload(doc: jsPDF, filename: string): string {
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return filename;
}

class PdfDocBuilder {
  public readonly doc: jsPDF;
  public y: number;
  public readonly marginX = 16;
  public readonly pageWidth: number;
  public readonly pageHeight: number;
  public readonly contentWidth: number;

  constructor(orientation: 'portrait' | 'landscape' = 'portrait') {
    this.doc = new jsPDF({
      orientation,
      unit: 'mm',
      format: 'a4',
    });
    this.pageWidth = this.doc.internal.pageSize.getWidth();
    this.pageHeight = this.doc.internal.pageSize.getHeight();
    this.contentWidth = this.pageWidth - this.marginX * 2;
    this.y = 16;
  }

  public ensureSpace(requiredMm: number) {
    if (this.y + requiredMm > this.pageHeight - 18) {
      this.doc.addPage();
      this.y = 16;
    }
  }

  public drawKopSurat(subtitle: string) {
    const cx = this.pageWidth / 2;
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(10);
    this.doc.setTextColor(51, 65, 85);
    this.doc.text('PEMERINTAH PROVINSI NUSA TENGGARA TIMUR', cx, this.y, { align: 'center' });
    this.y += 5.5;

    this.doc.setFontSize(13);
    this.doc.setTextColor(15, 23, 42);
    this.doc.text('BADAN PENGEMBANGAN SUMBER DAYA MANUSIA DAERAH', cx, this.y, {
      align: 'center',
    });
    this.y += 5;

    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(8.5);
    this.doc.setTextColor(71, 85, 105);
    this.doc.text(pdfSafeText(subtitle), cx, this.y, { align: 'center' });
    this.y += 3.5;

    // Double rule kop surat
    this.doc.setDrawColor(15, 23, 42);
    this.doc.setLineWidth(0.7);
    this.doc.line(this.marginX, this.y, this.pageWidth - this.marginX, this.y);
    this.doc.setLineWidth(0.25);
    this.doc.line(this.marginX, this.y + 1.1, this.pageWidth - this.marginX, this.y + 1.1);
    this.y += 7;
  }

  public drawTitleBanner(title: string, metaLine: string) {
    const safeTitle = pdfSafeText(title);
    const safeMeta = pdfSafeText(metaLine);
    const titleLines = this.doc.splitTextToSize(safeTitle, this.contentWidth - 8) as string[];
    const boxHeight = 10 + titleLines.length * 5.2;

    this.ensureSpace(boxHeight + 4);
    this.doc.setFillColor(248, 250, 252);
    this.doc.setDrawColor(203, 213, 225);
    this.doc.setLineWidth(0.3);
    this.doc.roundedRect(this.marginX, this.y, this.contentWidth, boxHeight, 2, 2, 'FD');

    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(11.5);
    this.doc.setTextColor(15, 23, 42);
    this.doc.text(titleLines, this.marginX + 4, this.y + 6);

    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(8.5);
    this.doc.setTextColor(71, 85, 105);
    this.doc.text(safeMeta, this.marginX + 4, this.y + boxHeight - 3.2);

    this.y += boxHeight + 6;
  }

  public drawSectionHeading(kicker: string, title: string) {
    this.ensureSpace(16);
    if (kicker) {
      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(8);
      this.doc.setTextColor(4, 120, 87);
      this.doc.text(pdfSafeText(kicker), this.marginX, this.y);
      this.y += 4.2;
    }

    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(11);
    this.doc.setTextColor(15, 23, 42);
    const lines = this.doc.splitTextToSize(pdfSafeText(title), this.contentWidth) as string[];
    this.doc.text(lines, this.marginX, this.y);
    this.y += lines.length * 5 + 1;

    this.doc.setDrawColor(203, 213, 225);
    this.doc.setLineWidth(0.25);
    this.doc.line(this.marginX, this.y, this.pageWidth - this.marginX, this.y);
    this.y += 4.5;
  }

  public drawParagraph(text: string, fontSize = 9.5, color: [number, number, number] = [30, 41, 59]) {
    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(fontSize);
    this.doc.setTextColor(color[0], color[1], color[2]);
    const lines = this.doc.splitTextToSize(pdfSafeText(text), this.contentWidth) as string[];
    const lineH = fontSize * 0.46;

    for (const line of lines) {
      this.ensureSpace(lineH + 1);
      this.doc.text(line, this.marginX, this.y);
      this.y += lineH;
    }
    this.y += 2;
  }

  public drawBulletList(items: string[]) {
    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(9.2);
    this.doc.setTextColor(51, 65, 85);
    const lineH = 4.3;

    for (const item of items) {
      const lines = this.doc.splitTextToSize(
        pdfSafeText(item),
        this.contentWidth - 6,
      ) as string[];
      this.ensureSpace(lines.length * lineH + 2);
      this.doc.setFillColor(4, 120, 87);
      this.doc.circle(this.marginX + 1.8, this.y - 1.2, 0.7, 'F');
      for (let i = 0; i < lines.length; i++) {
        this.doc.text(lines[i], this.marginX + 5.5, this.y);
        this.y += lineH;
      }
      this.y += 1.2;
    }
    this.y += 2;
  }

  public drawTable(headers: string[], colWidths: number[], rows: string[][]) {
    const padX = 2.2;
    const padY = 2.4;
    const lineH = 3.9;

    const renderHeader = () => {
      this.ensureSpace(10);
      this.doc.setFillColor(241, 245, 249);
      this.doc.setDrawColor(203, 213, 225);
      this.doc.setLineWidth(0.25);
      this.doc.rect(this.marginX, this.y, this.contentWidth, 7.5, 'FD');

      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(8.2);
      this.doc.setTextColor(15, 23, 42);
      let x = this.marginX;
      headers.forEach((h, idx) => {
        this.doc.text(pdfSafeText(h), x + padX, this.y + 5);
        x += colWidths[idx];
      });
      this.y += 7.5;
    };

    renderHeader();

    for (const row of rows) {
      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(8.1);
      const cellLines = row.map(
        (cell, idx) =>
          this.doc.splitTextToSize(pdfSafeText(cell), Math.max(10, colWidths[idx] - padX * 2)) as string[],
      );
      const maxLines = Math.max(1, ...cellLines.map((l) => l.length));
      const rowH = maxLines * lineH + padY * 2;

      if (this.y + rowH > this.pageHeight - 18) {
        this.doc.addPage();
        this.y = 16;
        renderHeader();
      }

      this.doc.setDrawColor(226, 232, 240);
      this.doc.setLineWidth(0.2);
      let x = this.marginX;
      cellLines.forEach((lines, idx) => {
        this.doc.rect(x, this.y, colWidths[idx], rowH, 'S');
        this.doc.setTextColor(30, 41, 59);
        this.doc.text(lines, x + padX, this.y + padY + 2.8);
        x += colWidths[idx];
      });
      this.y += rowH;
    }
    this.y += 5;
  }

  public addFooters(footerLabel: string) {
    const total = this.doc.getNumberOfPages();
    const dateText = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    for (let i = 1; i <= total; i++) {
      this.doc.setPage(i);
      const footerY = this.pageHeight - 10;
      this.doc.setDrawColor(203, 213, 225);
      this.doc.setLineWidth(0.2);
      this.doc.line(this.marginX, footerY - 3.5, this.pageWidth - this.marginX, footerY - 3.5);

      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(7.8);
      this.doc.setTextColor(100, 116, 139);
      this.doc.text(pdfSafeText(`${footerLabel} | Dicetak: ${dateText}`), this.marginX, footerY);
      this.doc.text(`Halaman ${i} dari ${total}`, this.pageWidth - this.marginX, footerY, {
        align: 'right',
      });
    }
  }
}

function appendManualChapters(builder: PdfDocBuilder) {
  for (const sec of MANUAL_SECTIONS) {
    builder.drawSectionHeading(sec.nomor, sec.judul);
    builder.drawParagraph(sec.ringkasan);
    builder.drawBulletList(sec.poin);
  }
}

function appendVoiceOverContent(builder: PdfDocBuilder) {
  builder.drawParagraph(
    'Seluruh 7 langkah narasi di bawah ini telah direkam dalam suara Bahasa Indonesia dan digabung secara sinkron ke dalam video demo SI-BENANG MERAH (durasi 04:08, resolusi HD 1280x720).',
    9,
    [71, 85, 105],
  );
  for (const seg of VOICE_OVER_SEGMENTS) {
    builder.drawSectionHeading(`${seg.langkah} (${seg.waktu})`, seg.judul);
    builder.drawParagraph(`Arahan Visual: ${seg.visual}`, 8.6, [71, 85, 105]);
    builder.drawParagraph(`"${seg.narasi}"`, 9.3, [15, 23, 42]);
  }
}

function appendExecutiveBriefAndSpbe(builder: PdfDocBuilder, db: DatabaseState) {
  const metrics = computeDashboardMetrics(db);
  const dateText = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  builder.drawSectionHeading(
    'BAGIAN 4A - NOTA DINAS / EXECUTIVE BRIEF PIMPINAN',
    'Ringkasan Eksekutif Keselarasan Kinerja & Anggaran TA 2026',
  );
  builder.drawParagraph(
    `Kepada Yth. Kepala BPSDM Provinsi Nusa Tenggara Timur / Sekretaris Daerah Prov. NTT | Tanggal: ${dateText}`,
    8.8,
    [71, 85, 105],
  );

  // 4 KPI Cards in 1 row
  builder.ensureSpace(22);
  const kpis = [
    { label: 'Total Pagu DPA 2026', value: formatRupiah(metrics.totalPaguDpa) },
    { label: 'Pagu Terikat PK (VfM)', value: `${metrics.persenPaguTerkaitPk}%` },
    { label: 'Rata-rata SKP / IKU', value: `${metrics.avgSkpCapaian}% / ${metrics.avgIkuLkjip}%` },
    { label: 'Temuan Audit Struktural', value: `${metrics.audit.total_anomali} Anomali` },
  ];
  const gap = 3;
  const cardW = (builder.contentWidth - gap * 3) / 4;
  kpis.forEach((k, idx) => {
    const x = builder.marginX + idx * (cardW + gap);
    builder.doc.setFillColor(248, 250, 252);
    builder.doc.setDrawColor(203, 213, 225);
    builder.doc.roundedRect(x, builder.y, cardW, 16, 1.5, 1.5, 'FD');

    builder.doc.setFont('helvetica', 'normal');
    builder.doc.setFontSize(7.5);
    builder.doc.setTextColor(100, 116, 139);
    builder.doc.text(pdfSafeText(k.label), x + 2.5, builder.y + 5.2);

    builder.doc.setFont('helvetica', 'bold');
    builder.doc.setFontSize(9.5);
    builder.doc.setTextColor(idx === 3 ? 185 : 15, idx === 3 ? 28 : 23, idx === 3 ? 28 : 42);
    builder.doc.text(pdfSafeText(k.value), x + 2.5, builder.y + 12);
  });
  builder.y += 21;

  // Priority Findings Table
  const anomaliRows =
    metrics.audit.semua.length > 0
      ? metrics.audit.semua.map((a) => [
          a.entitas_ref,
          `${a.judul}\n${a.deskripsi}`,
          a.tingkat,
        ])
      : [['-', 'Tidak ada anomali struktural aktif pada 19 entitas relasional.', 'BERSIH']];

  builder.drawTable(
    ['Referensi', 'Uraian Temuan Prioritas', 'Tingkat'],
    [34, builder.contentWidth - 56, 22],
    anomaliRows,
  );

  builder.drawParagraph('Rekomendasi Keputusan Pimpinan:', 9.5, [4, 120, 87]);
  builder.drawBulletList([
    'Menugaskan Kepala Bidang terkait untuk menautkan node Pohon Kinerja tanpa pengawal ke dalam Matriks Peran Hasil (MPH).',
    'Menyelaraskan target tahunan DPA dengan Perjanjian Kinerja (PK) dan melakukan tagging Pohon Kinerja terhadap seluruh DPA aktif agar tercapai 100% Value for Money.',
    'Mewajibkan pejabat penilai melakukan dialog kinerja dan verifikasi URL bukti dukung sebelum penetapan predikat kinerja triwulanan.',
  ]);

  // SPBE Architecture Matrix
  builder.drawSectionHeading(
    'BAGIAN 4B - MATRIKS ARSITEKTUR SPBE (PERPRES 95/2018)',
    'Pemetaan 6 Domain SPBE & Kesiapan Interoperabilitas SIASN / SIPD-RI',
  );
  builder.drawTable(
    ['Domain SPBE', 'Komponen', 'Implementasi SI-BENANG MERAH', 'Regulasi'],
    [28, 36, builder.contentWidth - 96, 32],
    SPBE_ARCHITECTURE_ROWS.map((r) => [
      r.domain,
      r.komponen,
      r.implementasi_si_benang_merah,
      r.referensi_regulasi,
    ]),
  );

  // SOP AP
  builder.drawSectionHeading(
    'BAGIAN 4C - DRAF SOP ADMINISTRASI PEMERINTAHAN (SOP AP)',
    'Standar Operasional Prosedur Pengelolaan Kinerja & Audit Benang Merah',
  );
  builder.drawTable(
    ['No', 'Aktivitas', 'Pelaksana', 'Waktu', 'Output'],
    [9, 58, 36, 27, builder.contentWidth - 130],
    SOP_STEPS.map((s) => [String(s.no), s.aktivitas, s.pelaksana, s.waktu, s.output]),
  );
}

export function exportOfficialManualPdf(): string {
  const builder = new PdfDocBuilder('portrait');
  builder.drawKopSurat(
    'Jl. Fetor Foenay, Kolhua / Oebufu, Kota Kupang - Nusa Tenggara Timur',
  );
  builder.drawTitleBanner(
    'BUKU PANDUAN PENGGUNAAN & TATA KELOLA SI-BENANG MERAH',
    'Sistem Perencanaan & Kinerja ASN Terintegrasi Berbasis PermenPANRB No. 6 Tahun 2022 | TA 2026',
  );
  appendManualChapters(builder);
  builder.addFooters('Buku Panduan Resmi SI-BENANG MERAH - BPSDM Prov. NTT');
  return triggerPdfDownload(builder.doc, 'buku-panduan-resmi-si-benang-merah-bpsdm-ntt.pdf');
}

export function exportVoiceOverPdf(): string {
  const builder = new PdfDocBuilder('portrait');
  builder.drawKopSurat(
    'Transkrip Resmi Video Demo Tersinkronisasi SI-BENANG MERAH | BPSDM Provinsi NTT',
  );
  builder.drawTitleBanner(
    'NASKAH VOICE-OVER TERSINKRONISASI - VIDEO DEMO SI-BENANG MERAH',
    'Durasi Video & Audio: 04:08 | 7 Langkah Berurutan (HD 1280x720 + Audio Bahasa Indonesia)',
  );
  appendVoiceOverContent(builder);
  builder.addFooters('Naskah Voice-Over Tersinkronisasi SI-BENANG MERAH - BPSDM Prov. NTT');
  return triggerPdfDownload(builder.doc, 'naskah-voice-over-si-benang-merah-bpsdm-ntt.pdf');
}

export function exportExecutiveBriefSpbePdf(db: DatabaseState): string {
  const builder = new PdfDocBuilder('portrait');
  builder.drawKopSurat(
    'NOTA DINAS PIMPINAN, MATRIKS ARSITEKTUR SPBE & DRAF SOP AP | TA 2026',
  );
  builder.drawTitleBanner(
    'PAKET DOKUMEN PIMPINAN & SPBE SI-BENANG MERAH BPSDM PROVINSI NTT',
    'Ringkasan Eksekutif Data Aktual 19 Entitas ERD, Arsitektur Perpres 95/2018 & SOP AP',
  );
  appendExecutiveBriefAndSpbe(builder, db);
  builder.addFooters('Nota Dinas & Dokumen SPBE SI-BENANG MERAH - BPSDM Prov. NTT');
  return triggerPdfDownload(builder.doc, 'nota-dinas-executive-brief-spbe-bpsdm-ntt.pdf');
}

export async function exportCompletePackagePdf(
  db: DatabaseState,
  diagrams: Array<{ title: string; subtitle: string; svg: SVGSVGElement }> = [],
): Promise<string> {
  const builder = new PdfDocBuilder('portrait');
  builder.drawKopSurat(
    'Jl. Fetor Foenay, Kolhua / Oebufu, Kota Kupang - Nusa Tenggara Timur',
  );
  builder.drawTitleBanner(
    'PAKET LENGKAP DOKUMENTASI RESMI SI-BENANG MERAH (BAGIAN 1 - 4)',
    'Buku Panduan Resmi, Diagram Arsitektur, Naskah Video Demo, Nota Dinas Pimpinan, SPBE & SOP AP',
  );
  appendManualChapters(builder);

  if (diagrams.length > 0) {
    builder.doc.addPage();
    builder.y = 16;
    builder.drawSectionHeading(
      'BAGIAN 2 - FLOWCHART, DIAGRAM & ASET VISUAL ARSITEKTUR',
      'Diagram Alur Bisnis 9 Modul, 3 Kunci Benang Merah & Audit Dual-Layer',
    );
    for (let i = 0; i < diagrams.length; i++) {
      const item = diagrams[i];
      const rendered = await svgToPngDataUrl(item.svg);
      const maxW = builder.contentWidth;
      const ratio = Math.min(maxW / rendered.width, 95 / rendered.height);
      const drawW = rendered.width * ratio;
      const drawH = rendered.height * ratio;
      builder.ensureSpace(drawH + 22);
      builder.drawParagraph(`${item.title} - ${item.subtitle}`, 8.6, [51, 65, 85]);
      const offsetX = builder.marginX + (maxW - drawW) / 2;
      builder.doc.setDrawColor(226, 232, 240);
      builder.doc.rect(offsetX - 1, builder.y - 1, drawW + 2, drawH + 2, 'S');
      builder.doc.addImage(rendered.dataUrl, 'PNG', offsetX, builder.y, drawW, drawH);
      builder.y += drawH + 7;
    }
  }

  builder.doc.addPage();
  builder.y = 16;
  builder.drawSectionHeading(
    'BAGIAN 3 - NASKAH VIDEO DEMO TERSINKRONISASI (7 LANGKAH · 04:08)',
    'Transkrip Audio Voice-Over Presentasi SI-BENANG MERAH',
  );
  appendVoiceOverContent(builder);

  builder.doc.addPage();
  builder.y = 16;
  appendExecutiveBriefAndSpbe(builder, db);

  builder.addFooters('Paket Lengkap Dokumentasi SI-BENANG MERAH - BPSDM Prov. NTT');
  return triggerPdfDownload(builder.doc, 'paket-lengkap-panduan-spbe-si-benang-merah-bpsdm-ntt.pdf');
}

function svgToPngDataUrl(svgEl: SVGSVGElement): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const viewBox = clone.getAttribute('viewBox')?.split(/\s+/).map(Number) ?? [0, 0, 1080, 400];
    const width = viewBox[2] || 1080;
    const height = viewBox[3] || 400;
    clone.setAttribute('width', String(width));
    clone.setAttribute('height', String(height));

    const serializer = new XMLSerializer();
    const svgText = serializer.serializeToString(clone);
    const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new window.Image();

    img.onload = () => {
      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('Canvas context tidak tersedia.'));
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/png');
      URL.revokeObjectURL(url);
      resolve({ dataUrl, width, height });
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Gagal merender SVG diagram ke gambar PNG.'));
    };

    img.src = url;
  });
}

export async function exportDiagramsPdf(
  diagrams: Array<{ title: string; subtitle: string; svg: SVGSVGElement }>,
): Promise<string> {
  const builder = new PdfDocBuilder('landscape');

  for (let i = 0; i < diagrams.length; i++) {
    if (i > 0) {
      builder.doc.addPage();
      builder.y = 16;
    }
    const item = diagrams[i];
    builder.drawKopSurat('LAMPIRAN VISUAL FLOWCHART & DIAGRAM ARSITEKTUR SI-BENANG MERAH | BPSDM PROV. NTT');
    builder.drawSectionHeading(`LAMPIRAN DIAGRAM ${i + 1} DARI ${diagrams.length}`, item.title);
    builder.drawParagraph(item.subtitle, 8.8, [71, 85, 105]);

    const rendered = await svgToPngDataUrl(item.svg);
    const maxW = builder.contentWidth;
    const maxH = builder.pageHeight - builder.y - 18;
    const ratio = Math.min(maxW / rendered.width, maxH / rendered.height);
    const drawW = rendered.width * ratio;
    const drawH = rendered.height * ratio;
    const offsetX = builder.marginX + (maxW - drawW) / 2;

    builder.doc.setDrawColor(226, 232, 240);
    builder.doc.rect(offsetX - 1, builder.y - 1, drawW + 2, drawH + 2, 'S');
    builder.doc.addImage(rendered.dataUrl, 'PNG', offsetX, builder.y, drawW, drawH);
  }

  builder.addFooters('Lampiran Diagram Visual SI-BENANG MERAH - BPSDM Prov. NTT');
  return triggerPdfDownload(builder.doc, 'diagram-arsitektur-si-benang-merah-bpsdm-ntt.pdf');
}
