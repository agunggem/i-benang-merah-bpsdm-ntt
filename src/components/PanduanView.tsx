import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  ChevronDown,
  ChevronUp,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Film,
  GitBranch,
  Layers,
  Play,
  Printer,
  Volume2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { computeDashboardMetrics } from '../domain/analytics';
import { formatRupiah } from '../domain/formatters';
import {
  MANUAL_SECTIONS,
  SOP_STEPS,
  SPBE_ARCHITECTURE_ROWS,
  VOICE_OVER_SEGMENTS,
  downloadTextFile,
  generateAuditCsv,
  generateExecutiveBriefHtml,
  generateOfficialManualHtml,
  generateOfficialManualMarkdown,
  generateValueForMoneyCsv,
  generateVoiceOverScriptMarkdown,
} from '../domain/panduanData';
import {
  exportCompletePackagePdf,
  exportDiagramsPdf,
  exportExecutiveBriefSpbePdf,
  exportOfficialManualPdf,
  exportVoiceOverPdf,
} from '../domain/panduanPdf';
import { PanduanDiagrams } from './PanduanDiagrams';

type PanduanTab = '1' | '2' | '3' | '4' | 'semua';

const TABS: {
  id: PanduanTab;
  step: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: '1',
    step: 'No. 1',
    label: '1. Panduan & Dokumen Resmi',
    shortLabel: '1. Panduan Resmi',
    icon: BookOpen,
  },
  {
    id: '2',
    step: 'No. 2',
    label: '2. Flowchart & Diagram Visual',
    shortLabel: '2. Flowchart & Diagram',
    icon: GitBranch,
  },
  {
    id: '3',
    step: 'No. 3',
    label: '3. Video Demo + Voice-Over',
    shortLabel: '3. Video & Voice-Over',
    icon: Film,
  },
  {
    id: '4',
    step: 'No. 4',
    label: '4. Dokumen SPBE & Pimpinan',
    shortLabel: '4. SPBE & Pimpinan',
    icon: Building2,
  },
  {
    id: 'semua',
    step: '1–4',
    label: 'Tampilkan Semua (1–4)',
    shortLabel: 'Semua (1–4)',
    icon: Layers,
  },
];

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const PanduanView: React.FC = () => {
  const { db, showToast } = useStore();
  const [activeTab, setActiveTab] = useState<PanduanTab>('1');
  const [exportingPdf, setExportingPdf] = useState(false);
  const [downloadingVideo, setDownloadingVideo] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [videoTime, setVideoTime] = useState(0);
  const [showFullTranscript, setShowFullTranscript] = useState(false);
  const diagramsContainerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const metrics = useMemo(() => computeDashboardMetrics(db), [db]);

  const activeSegmentIndex = useMemo(() => {
    const idx = VOICE_OVER_SEGMENTS.findIndex(
      (seg) => videoTime >= seg.startSec && videoTime < seg.endSec,
    );
    if (idx !== -1) return idx;
    return videoTime >= VOICE_OVER_SEGMENTS[VOICE_OVER_SEGMENTS.length - 1].startSec
      ? VOICE_OVER_SEGMENTS.length - 1
      : 0;
  }, [videoTime]);

  const activeSegment = VOICE_OVER_SEGMENTS[activeSegmentIndex];

  const handleJumpToSegment = (startSec: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = startSec;
    setVideoTime(startSec);
    void v.play().catch(() => {
      // Ignore autoplay restriction if triggered programmatically
    });
  };

  const showSection = (num: '1' | '2' | '3' | '4') =>
    activeTab === 'semua' || activeTab === num;

  const todayFormatted = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const handleExportManualPdf = () => {
    try {
      const file = exportOfficialManualPdf();
      showToast('success', `Berhasil mengunduh PDF: ${file}`);
    } catch {
      showToast('error', 'Gagal membuat dokumen PDF Buku Panduan.');
    }
  };

  const handleExportVoiceOverPdf = () => {
    try {
      const file = exportVoiceOverPdf();
      showToast('success', `Berhasil mengunduh PDF Naskah Voice-Over: ${file}`);
    } catch {
      showToast('error', 'Gagal membuat dokumen PDF Naskah Voice-Over.');
    }
  };

  const handleDownloadVideo = async () => {
    if (downloadingVideo) return;
    setDownloadingVideo(true);
    setDownloadProgress(0);
    try {
      const res = await fetch('/assets/demo-si-benang-merah.webm?v=3', {
        credentials: 'include',
        cache: 'no-store',
      });
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok || contentType.includes('text/html')) {
        throw new Error('Berkas video tidak dapat diakses melalui sesi saat ini.');
      }

      const totalBytes = Number(res.headers.get('content-length') || '0');
      let blob: Blob;

      if (res.body && totalBytes > 0) {
        const reader = res.body.getReader();
        const chunks: BlobPart[] = [];
        let received = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            received += value.byteLength;
            setDownloadProgress(Math.min(99, Math.round((received / totalBytes) * 100)));
          }
        }
        blob = new Blob(chunks, { type: 'video/webm' });
      } else {
        blob = await res.blob();
      }

      if (blob.size < 10000) {
        throw new Error('Ukuran berkas video tidak valid.');
      }

      setDownloadProgress(100);
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'demo-si-benang-merah-bpsdm-ntt-audio.webm';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
      showToast(
        'success',
        'Video demo bersuara (demo-si-benang-merah-bpsdm-ntt-audio.webm) berhasil diunduh.',
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error
          ? `Gagal mengunduh video: ${err.message}`
          : 'Gagal mengunduh berkas video demo.',
      );
    } finally {
      setDownloadingVideo(false);
      setDownloadProgress(null);
    }
  };

  const handleExportExecutiveBriefPdf = () => {
    try {
      const file = exportExecutiveBriefSpbePdf(db);
      showToast('success', `Berhasil mengunduh PDF: ${file}`);
    } catch {
      showToast('error', 'Gagal membuat dokumen PDF Nota Dinas & SPBE.');
    }
  };

  const collectRenderedDiagrams = () => {
    const nodeList = diagramsContainerRef.current?.querySelectorAll<HTMLElement>('[id^="diagram-"]');
    const cards: HTMLElement[] = nodeList ? Array.from(nodeList) : [];
    return cards
      .map((card) => {
        const svg = card.querySelector('svg');
        const title = card.querySelector('h3')?.textContent ?? 'Diagram SI-BENANG MERAH';
        const subtitle = card.querySelector('p')?.textContent ?? '';
        return svg ? { title, subtitle, svg } : null;
      })
      .filter((x): x is { title: string; subtitle: string; svg: SVGSVGElement } => x !== null);
  };

  const handleExportActivePdf = async () => {
    setExportingPdf(true);
    try {
      if (activeTab === '1') {
        const file = exportOfficialManualPdf();
        showToast('success', `Berhasil mengunduh PDF: ${file}`);
      } else if (activeTab === '2') {
        const items = collectRenderedDiagrams();
        if (items.length > 0) {
          const file = await exportDiagramsPdf(items);
          showToast('success', `Berhasil mengunduh PDF Diagram: ${file}`);
        } else {
          const file = await exportCompletePackagePdf(db);
          showToast('success', `Berhasil mengunduh PDF: ${file}`);
        }
      } else if (activeTab === '3') {
        const file = exportVoiceOverPdf();
        showToast('success', `Berhasil mengunduh PDF Naskah Voice-Over: ${file}`);
      } else if (activeTab === '4') {
        const file = exportExecutiveBriefSpbePdf(db);
        showToast('success', `Berhasil mengunduh PDF: ${file}`);
      } else {
        const items = collectRenderedDiagrams();
        const file = await exportCompletePackagePdf(db, items);
        showToast('success', `Berhasil mengunduh Paket Lengkap PDF: ${file}`);
      }
    } catch {
      showToast('error', 'Gagal membuat berkas PDF. Silakan coba lagi.');
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header & Sequential Tab Switcher */}
      <div className="rounded-lg border border-slate-200 bg-white p-5 print:hidden">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Pusat Panduan, Diagram, Video Demo &amp; Dokumen SPBE
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Paket dokumentasi resmi SI-BENANG MERAH BPSDM Provinsi NTT disusun berurutan dari
              Bagian 1 hingga Bagian 4, siap cetak PDF maupun unduh berkas.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={exportingPdf}
              onClick={handleExportActivePdf}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
            >
              <Printer className="h-4 w-4" />
              {exportingPdf ? 'Menyiapkan PDF...' : 'Cetak / Simpan PDF'}
            </button>
          </div>
        </div>

        {/* Sequential Step Tabs */}
        <div
          role="tablist"
          aria-label="Urutan Bagian Panduan"
          className="mt-5 grid grid-cols-1 gap-2 border-t border-slate-200 pt-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2.5 rounded-md border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                  isActive
                    ? 'border-emerald-700 bg-emerald-700 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          BAGIAN 1: PANDUAN & DOKUMEN RESMI (PDF / HTML / MARKDOWN)
         ===================================================================== */}
      {showSection('1') && (
        <section
          aria-labelledby="heading-bagian-1"
          className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 print:border-0 print:p-0"
        >
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 lg:flex-row lg:items-start">
            <div className="min-w-0 flex-1">
              <div className="font-mono text-xs font-semibold text-emerald-700">
                BAGIAN 1 DARI 4 · DOKUMEN RESMI
              </div>
              <h2 id="heading-bagian-1" className="mt-1 text-lg font-bold text-slate-900">
                Panduan Penggunaan &amp; Tata Kelola SI-BENANG MERAH
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Format dokumen resmi BPSDM Provinsi NTT siap cetak ke PDF atau diunduh dalam HTML &amp; Markdown.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={handleExportManualPdf}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                Cetak PDF
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    'buku-panduan-resmi-si-benang-merah-bpsdm-ntt.html',
                    generateOfficialManualHtml(),
                    'text/html;charset=utf-8',
                  )
                }
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <FileCode2 className="h-3.5 w-3.5" />
                Unduh HTML Siap Cetak
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    'buku-panduan-resmi-si-benang-merah-bpsdm-ntt.md',
                    generateOfficialManualMarkdown(),
                    'text/markdown;charset=utf-8',
                  )
                }
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <FileText className="h-3.5 w-3.5" />
                Unduh Markdown (.md)
              </button>
            </div>
          </div>

          {/* Official Letterhead Preview */}
          <div className="rounded-md border border-slate-200 bg-slate-50 px-5 py-4 text-center print:bg-white">
            <div className="text-xs font-semibold tracking-wide text-slate-700">
              PEMERINTAH PROVINSI NUSA TENGGARA TIMUR
            </div>
            <div className="mt-0.5 text-base font-bold tracking-tight text-slate-900">
              BADAN PENGEMBANGAN SUMBER DAYA MANUSIA DAERAH
            </div>
            <div className="mt-0.5 text-xs text-slate-500">
              Buku Panduan Operasional SI-BENANG MERAH · Berbasis PermenPANRB Nomor 6 Tahun 2022 · TA 2026
            </div>
          </div>

          {/* Chapters BAB I - V */}
          <div className="divide-y divide-slate-200">
            {MANUAL_SECTIONS.map((sec) => (
              <article key={sec.nomor} className="py-5 first:pt-2 last:pb-1">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-mono text-xs font-bold text-emerald-700">{sec.nomor}</span>
                  <h3 className="text-base font-semibold text-slate-900">{sec.judul}</h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">{sec.ringkasan}</p>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
                  {sec.poin.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* =====================================================================
          BAGIAN 2: FLOWCHART, DIAGRAM & ASET VISUAL (SVG / PNG / HTML)
         ===================================================================== */}
      {showSection('2') && (
        <section
          aria-labelledby="heading-bagian-2"
          className="space-y-4 print:break-before-page"
        >
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="font-mono text-xs font-semibold text-emerald-700">
              BAGIAN 2 DARI 4 · FLOWCHART, DIAGRAM &amp; ASET VISUAL
            </div>
            <h2 id="heading-bagian-2" className="mt-1 text-lg font-bold text-slate-900">
              Diagram Alur Bisnis, 3 Kunci Benang Merah &amp; Arsitektur Audit
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Seluruh diagram vektor ditampilkan beresolusi tajam dan dapat diunduh langsung dalam
              format <strong>SVG</strong> (vektor bahan paparan), <strong>PNG HD (2×)</strong> (untuk
              PowerPoint/Word), maupun <strong>HTML mandiri</strong>.
            </p>
          </div>

          <div ref={diagramsContainerRef}>
            <PanduanDiagrams />
          </div>
        </section>
      )}

      {/* =====================================================================
          BAGIAN 3: VIDEO DEMO TERSINKRONISASI + AUDIO VOICE-OVER (TERPADU)
         ===================================================================== */}
      {showSection('3') && (
        <section
          aria-labelledby="heading-bagian-3"
          className="rounded-lg border border-slate-200 bg-white print:break-before-page"
        >
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center sm:px-6">
            <div className="min-w-0 flex-1">
              <div className="font-mono text-xs font-semibold text-emerald-700">
                BAGIAN 3 DARI 4 · VIDEO DEMO &amp; VOICE-OVER TERSINKRONISASI
              </div>
              <h2 id="heading-bagian-3" className="mt-1 text-lg font-bold text-slate-900">
                Rekaman Layar Langsung SI-BENANG MERAH + Audio Voice-Over (7 Langkah · 04:08)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Video rekaman layar HD 1280×720 telah diperpanjang, digabung langsung dengan audio narasi Bahasa Indonesia, dan disinkronkan dengan naskah presentasi di tiap detik pemutaran.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2 print:hidden">
              <button
                type="button"
                disabled={downloadingVideo}
                onClick={handleDownloadVideo}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-70"
              >
                <Download className="h-3.5 w-3.5" />
                {downloadingVideo
                  ? `Mengunduh Video${downloadProgress !== null ? ` (${downloadProgress}%)` : '...'}`
                  : 'Unduh Video + Audio (.webm)'}
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    'naskah-voice-over-si-benang-merah-bpsdm-ntt.md',
                    generateVoiceOverScriptMarkdown(),
                    'text/markdown;charset=utf-8',
                  )
                }
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <FileText className="h-3.5 w-3.5" />
                Unduh Naskah (.md)
              </button>
              <button
                type="button"
                onClick={handleExportVoiceOverPdf}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                Naskah PDF
              </button>
            </div>
          </div>

          {/* Unified Player + Synced Live Subtitle + Interactive 7-Step Chapter Jump */}
          <div className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <div className="overflow-hidden rounded-md border border-slate-200 bg-slate-950">
                <video
                  ref={videoRef}
                  controls
                  playsInline
                  preload="metadata"
                  onTimeUpdate={(e) => setVideoTime(e.currentTarget.currentTime)}
                  onSeeked={(e) => setVideoTime(e.currentTarget.currentTime)}
                  className="aspect-video w-full"
                  src="/assets/demo-si-benang-merah.webm?v=3"
                  aria-label="Video Demo Penggunaan SI-BENANG MERAH dengan Audio Voice-Over Tersinkronisasi"
                >
                  Peramban Anda tidak mendukung pemutar video HTML5. Silakan unduh berkas video .webm.
                </video>
              </div>

              {/* Active Synchronized Voice-Over Caption Panel */}
              <div className="rounded-md border border-emerald-200 bg-emerald-50/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                    <Volume2 className="h-4 w-4 shrink-0" />
                    <span>Narasi Voice-Over Aktif · {activeSegment.langkah}</span>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-emerald-700">
                    {formatClock(videoTime)} · Segmen {activeSegment.waktu}
                  </span>
                </div>
                <h3 className="mt-1.5 text-sm font-bold text-slate-900">{activeSegment.judul}</h3>
                <p className="mt-1 text-xs text-slate-600">
                  <span className="font-semibold text-slate-700">Adegan Layar:</span>{' '}
                  {activeSegment.visual}
                </p>
                <blockquote className="mt-2.5 rounded border border-emerald-200/80 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800">
                  &ldquo;{activeSegment.narasi}&rdquo;
                </blockquote>
              </div>
            </div>

            {/* Interactive 7-Step Synced Chapter List */}
            <div className="lg:col-span-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Daftar 7 Langkah Tersinkronisasi
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Klik langkah mana saja untuk langsung melompat ke adegan dan narasi suaranya pada video (total 04:08):
              </p>
              <div className="mt-3 space-y-1.5">
                {VOICE_OVER_SEGMENTS.map((seg, idx) => {
                  const isCurrent = idx === activeSegmentIndex;
                  return (
                    <button
                      key={seg.id}
                      type="button"
                      onClick={() => handleJumpToSegment(seg.startSec)}
                      className={`w-full rounded-md border px-3 py-2.5 text-left transition-colors ${
                        isCurrent
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-1.5 text-xs font-semibold">
                          <Play className="h-3 w-3 shrink-0" />
                          <span className="truncate">{seg.langkah}</span>
                        </span>
                        <span
                          className={`shrink-0 font-mono text-[11px] tabular-nums ${
                            isCurrent ? 'text-emerald-100' : 'text-emerald-700'
                          }`}
                        >
                          {seg.waktu}
                        </span>
                      </div>
                      <p
                        className={`mt-1 line-clamp-2 text-[11px] leading-snug ${
                          isCurrent ? 'text-emerald-50' : 'text-slate-600'
                        }`}
                      >
                        {seg.judul}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Integrated Collapsible Complete Synced Script inside the same Bagian 3 */}
          <div className="border-t border-slate-200 px-5 py-4 sm:px-6">
            <button
              type="button"
              onClick={() => setShowFullTranscript((prev) => !prev)}
              aria-expanded={showFullTranscript}
              className="flex w-full items-center justify-between gap-3 text-left text-xs font-semibold text-slate-800 hover:text-emerald-700"
            >
              <span>
                Lihat Naskah Voice-Over Lengkap 7 Langkah Tersinkronisasi (00:00 – 04:08)
              </span>
              {showFullTranscript ? (
                <ChevronUp className="h-4 w-4 shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0" />
              )}
            </button>

            {showFullTranscript && (
              <div className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
                {VOICE_OVER_SEGMENTS.map((seg) => (
                  <div key={seg.id} className="py-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-emerald-700">
                          {seg.waktu}
                        </span>
                        <span className="text-xs font-semibold text-slate-900">{seg.langkah}</span>
                        <span className="text-xs text-slate-500">— {seg.judul}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleJumpToSegment(seg.startSec)}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 print:hidden"
                      >
                        <Play className="h-3 w-3" />
                        Putar Adegan
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                      &ldquo;{seg.narasi}&rdquo;
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* =====================================================================
          BAGIAN 4: FILE TAMBAHAN PEMERINTAHAN (SPBE / PIMPINAN)
         ===================================================================== */}
      {showSection('4') && (
        <section
          aria-labelledby="heading-bagian-4"
          className="space-y-6 print:break-before-page"
        >
          {/* 4A. Executive Brief / Nota Dinas Pimpinan (Live Data) */}
          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center">
              <div>
                <div className="font-mono text-xs font-semibold text-emerald-700">
                  BAGIAN 4A · NOTA DINAS / EXECUTIVE BRIEF PIMPINAN (DATA AKTUAL)
                </div>
                <h2 id="heading-bagian-4" className="mt-1 text-lg font-bold text-slate-900">
                  Ringkasan Eksekutif Keselarasan Kinerja &amp; Anggaran TA 2026
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Dihitung otomatis dari kondisi 19 tabel relasional saat ini ({todayFormatted}) untuk bahan rapat pimpinan.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={handleExportExecutiveBriefPdf}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Cetak Nota Dinas (PDF)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      'nota-dinas-executive-brief-bpsdm-ntt.html',
                      generateExecutiveBriefHtml(db),
                      'text/html;charset=utf-8',
                    )
                  }
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Unduh Nota Dinas (.html)
                </button>
              </div>
            </div>

            <div className="space-y-5 p-6">
              {/* Live Executive KPIs */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
                  <div className="text-xs font-medium text-slate-500">Total Pagu Definitif DPA</div>
                  <div className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900">
                    {formatRupiah(metrics.totalPaguDpa)}
                  </div>
                </div>
                <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
                  <div className="text-xs font-medium text-slate-500">Pagu Terikat PK (VfM)</div>
                  <div className="mt-1 font-mono text-lg font-bold tabular-nums text-emerald-700">
                    {metrics.persenPaguTerkaitPk}%
                  </div>
                </div>
                <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
                  <div className="text-xs font-medium text-slate-500">Rata-rata SKP vs IKU LKjIP</div>
                  <div className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900">
                    {metrics.avgSkpCapaian}% / {metrics.avgIkuLkjip}%
                  </div>
                </div>
                <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
                  <div className="text-xs font-medium text-slate-500">Temuan Audit Struktural</div>
                  <div className="mt-1 font-mono text-lg font-bold tabular-nums text-red-700">
                    {metrics.audit.total_anomali} Anomali
                  </div>
                </div>
              </div>

              {/* Priority Findings Table */}
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Daftar Temuan Prioritas Tindak Lanjut Pimpinan
                </h3>
                <div className="mt-2 overflow-x-auto rounded-md border border-slate-200">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold">Referensi</th>
                        <th className="px-3.5 py-2.5 font-semibold">Kategori &amp; Uraian Temuan</th>
                        <th className="px-3.5 py-2.5 font-semibold">Tingkat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {metrics.audit.semua.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="px-4 py-6 text-center text-slate-500">
                            Seluruh rantai kinerja dan anggaran bersih tanpa anomali struktural.
                          </td>
                        </tr>
                      ) : (
                        metrics.audit.semua.map((a) => (
                          <tr key={a.id} className="align-top">
                            <td className="whitespace-nowrap px-3.5 py-2.5 font-mono font-semibold text-slate-800">
                              {a.entitas_ref}
                            </td>
                            <td className="px-3.5 py-2.5">
                              <div className="font-semibold text-slate-900">{a.judul}</div>
                              <div className="mt-0.5 text-slate-600">{a.deskripsi}</div>
                            </td>
                            <td className="whitespace-nowrap px-3.5 py-2.5">
                              <span
                                className={`font-mono text-xs font-bold ${
                                  a.tingkat === 'KRITIS' ? 'text-red-700' : 'text-amber-700'
                                }`}
                              >
                                {a.tingkat}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* CSV Exports for Leadership & Inspectorate */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-slate-50 px-4 py-3.5 print:hidden">
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    Ekspor Data Spreadsheet (.CSV) untuk Rapat Pimpinan &amp; Inspektorat
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Siap dibuka langsung di Microsoft Excel / LibreOffice Calc untuk pengolahan kertas kerja SAKIP.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        'rekap-audit-struktural-si-benang-merah.csv',
                        generateAuditCsv(db),
                        'text/csv;charset=utf-8',
                      )
                    }
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                    Unduh Audit Struktural (.csv)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        'rekap-value-for-money-dpa-bpsdm-ntt.csv',
                        generateValueForMoneyCsv(db),
                        'text/csv;charset=utf-8',
                      )
                    }
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                    Unduh Value for Money (.csv)
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 4B. Matriks Arsitektur SPBE (Perpres 95/2018) */}
          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-6 py-4">
              <div className="font-mono text-xs font-semibold text-emerald-700">
                BAGIAN 4B · MATRIKS ARSITEKTUR SPBE (PERPRES NO. 95/2018)
              </div>
              <h3 className="mt-1 text-base font-bold text-slate-900">
                Pemetaan 6 Domain SPBE &amp; Kesiapan Interoperabilitas SIASN / SIPD-RI
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Domain SPBE</th>
                    <th className="px-4 py-3 font-semibold">Komponen Arsitektur</th>
                    <th className="px-4 py-3 font-semibold">Implementasi pada SI-BENANG MERAH</th>
                    <th className="px-4 py-3 font-semibold">Referensi Regulasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {SPBE_ARCHITECTURE_ROWS.map((row) => (
                    <tr key={row.domain} className="align-top">
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900">
                        {row.domain}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">{row.komponen}</td>
                      <td className="px-4 py-3 leading-relaxed text-slate-600">
                        {row.implementasi_si_benang_merah}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-emerald-800">
                        {row.referensi_regulasi}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 4C. Draft SOP Administrasi Pemerintahan (SOP AP) */}
          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-6 py-4">
              <div className="font-mono text-xs font-semibold text-emerald-700">
                BAGIAN 4C · DRAF SOP ADMINISTRASI PEMERINTAHAN (SOP AP)
              </div>
              <h3 className="mt-1 text-base font-bold text-slate-900">
                Standar Operasional Prosedur Pengelolaan Kinerja &amp; Audit Benang Merah
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">No</th>
                    <th className="px-4 py-3 font-semibold">Uraian Aktivitas</th>
                    <th className="px-4 py-3 font-semibold">Pelaksana</th>
                    <th className="px-4 py-3 font-semibold">Kelengkapan</th>
                    <th className="px-4 py-3 font-semibold">Waktu</th>
                    <th className="px-4 py-3 font-semibold">Output</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {SOP_STEPS.map((step) => (
                    <tr key={step.no} className="align-top">
                      <td className="whitespace-nowrap px-4 py-3 font-mono font-bold tabular-nums text-emerald-700">
                        {step.no}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{step.aktivitas}</td>
                      <td className="px-4 py-3 text-slate-700">{step.pelaksana}</td>
                      <td className="px-4 py-3 text-slate-600">{step.kelengkapan}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{step.waktu}</td>
                      <td className="px-4 py-3 text-slate-700">{step.output}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Sequential Footer Navigation (No. 1 -> 2 -> 3 -> 4) */}
      {activeTab !== 'semua' && (
        <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-5 py-3.5 print:hidden">
          <button
            type="button"
            disabled={activeTab === '1'}
            onClick={() => {
              const prev = String(Number(activeTab) - 1) as PanduanTab;
              setActiveTab(prev);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Bagian Sebelumnya
          </button>

          <span className="font-mono text-xs font-semibold tabular-nums text-slate-500">
            Bagian {activeTab} dari 4
          </span>

          <button
            type="button"
            disabled={activeTab === '4'}
            onClick={() => {
              const next = String(Number(activeTab) + 1) as PanduanTab;
              setActiveTab(next);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Bagian Berikutnya
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
