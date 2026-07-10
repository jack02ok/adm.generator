import React, { useState } from "react";
import { DocumentType, GeneratedDocument } from "../types";
import { 
  createGoogleDoc, 
  createGoogleSheet, 
  createCalendarEvents, 
  saveFileToDrive,
  exportDocxToGoogleDrive
} from "../lib/workspace";
import { convertDocumentToHtml } from "../lib/htmlConverter";
import { 
  Printer, 
  FileText, 
  FileSpreadsheet, 
  Calendar as CalendarIcon, 
  Cloud, 
  Edit3, 
  Eye, 
  Sparkles, 
  ExternalLink, 
  Check, 
  Save, 
  Trash2,
  Lock,
  ArrowRight,
  Download,
  Brain,
  Bookmark,
  HelpCircle,
  TrendingUp,
  ThumbsUp,
  AlertTriangle,
  Activity,
  History
} from "lucide-react";
import { updateGeneratedDocument } from "../lib/firebase";
import { jsPDF } from "jspdf";
import { motion } from "motion/react";
import VisualisasiPerbandingan from "./VisualisasiPerbandingan";

interface DocumentViewerProps {
  document: GeneratedDocument | null;
  accessToken: string | null;
  onGoogleSignIn: () => void;
  onUpdateDocument: (docId: string, updatedContent: any) => void;
  onDeleteDocument: (docId: string) => void;
  isFocusMode?: boolean;
  onToggleFocusMode?: () => void;
  onSaveAsTemplate?: (docId: string, templateTitle: string) => Promise<void>;
}

export default function DocumentViewer({ 
  document, 
  accessToken, 
  onGoogleSignIn,
  onUpdateDocument,
  onDeleteDocument,
  isFocusMode = false,
  onToggleFocusMode,
  onSaveAsTemplate
}: DocumentViewerProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState("");
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);
  const [exportUrl, setExportUrl] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [savingTemplate, setSavingTemplate] = useState(false);

  // Smart Summary State
  const [summary, setSummary] = useState<string | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [showSummary, setShowSummary] = useState(false);

  // Sentiment Analysis State for Jurnal Harian
  const [sentimentResult, setSentimentResult] = useState<any>(null);
  const [loadingSentiment, setLoadingSentiment] = useState(false);
  const [showSentiment, setShowSentiment] = useState(false);

  // Version History State
  const [showVersionHistory, setShowVersionHistory] = useState(false);

  // Generate Sentiment Analysis with Gemini
  const handleAnalyzeSentiment = async () => {
    if (!document) return;
    setShowSentiment(true);
    if (sentimentResult) return; // already generated

    setLoadingSentiment(true);
    try {
      const response = await fetch("/api/sentiment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentContent: document.content,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to analyze sentiment");
      }

      const data = await response.json();
      const parsed = JSON.parse(data.text);
      setSentimentResult(parsed);
    } catch (err) {
      console.error(err);
      alert("Gagal melakukan analisis sentimen refleksi guru.");
    } finally {
      setLoadingSentiment(false);
    }
  };

  // Generate Smart Summary with Gemini
  const handleGenerateSummary = async () => {
    if (!document) return;
    setShowSummary(true);
    if (summary) return; // already generated

    setLoadingSummary(true);
    try {
      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentTitle: document.title,
          documentType: document.type,
          documentContent: document.content,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate summary");
      }

      const data = await response.json();
      setSummary(data.text || "Gagal membuat ringkasan.");
    } catch (err) {
      console.error(err);
      alert("Gagal menghubungi asisten AI untuk membuat ringkasan.");
    } finally {
      setLoadingSummary(false);
    }
  };

  // Simple and highly effective Markdown parser for Smart Summary
  const formatMarkdown = (text: string) => {
    if (!text) return null;
    
    const lines = text.split("\n");
    return lines.map((line, idx) => {
      let trimmed = line.trim();
      
      // Headers
      if (trimmed.startsWith("###")) {
        return <h5 key={idx} className="font-extrabold text-xs text-slate-900 mt-3 mb-1 uppercase tracking-wide">{trimmed.replace("###", "").trim()}</h5>;
      }
      if (trimmed.startsWith("##")) {
        return <h4 key={idx} className="font-extrabold text-sm text-slate-900 mt-4 mb-2 uppercase tracking-wide border-b border-slate-100 pb-1">{trimmed.replace("##", "").trim()}</h4>;
      }
      if (trimmed.startsWith("#")) {
        return <h3 key={idx} className="font-extrabold text-base text-indigo-700 mt-5 mb-3">{trimmed.replace("#", "").trim()}</h3>;
      }
      
      // Lists
      if (trimmed.startsWith("*") || trimmed.startsWith("-")) {
        const content = trimmed.substring(1).trim();
        return (
          <li key={idx} className="list-disc pl-2 ml-4 text-xs text-slate-600 mb-1 leading-relaxed">
            {parseBoldText(content)}
          </li>
        );
      }
      
      // Numbered lists
      if (/^\d+\./.test(trimmed)) {
        const match = trimmed.match(/^(\d+\.)(.*)/);
        if (match) {
          return (
            <li key={idx} className="list-decimal pl-2 ml-4 text-xs text-slate-600 mb-1 leading-relaxed">
              {parseBoldText(match[2].trim())}
            </li>
          );
        }
      }

      // Empty line
      if (trimmed === "") {
        return <div key={idx} className="h-2" />;
      }

      // Normal paragraph
      return <p key={idx} className="text-xs text-slate-600 mb-2 leading-relaxed">{parseBoldText(trimmed)}</p>;
    });
  };

  const parseBoldText = (text: string) => {
    const parts = text.split(/\*\*(.*?)\*\*/g);
    return parts.map((part, i) => {
      if (i % 2 === 1) {
        return <strong key={i} className="font-bold text-slate-900">{part}</strong>;
      }
      return part;
    });
  };

  // Download PDF using jsPDF with high fidelity paging
  const handleDownloadPDF = () => {
    if (!document) return;

    const doc = new jsPDF();
    const docType = document.type;
    const title = document.title;
    const ctx = document.context;

    // Set document properties
    doc.setProperties({
      title: title,
      subject: `Administrasi Guru - ${docType}`,
      author: ctx.guru?.nama || "Guru",
      creator: "Guru Admin Generator"
    });

    let y = 15;
    const margin = 15;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const contentWidth = pageWidth - 2 * margin;

    // Helper to write line and add page if full
    const writeLine = (text: string, size = 10, style = "normal", color = [0, 0, 0], spacing = 6) => {
      doc.setFont("helvetica", style);
      doc.setFontSize(size);
      doc.setTextColor(color[0], color[1], color[2]);
      
      const lines = doc.splitTextToSize(text, contentWidth);
      for (const line of lines) {
        if (y + spacing > pageHeight - 15) {
          doc.addPage();
          y = 15;
        }
        doc.text(line, margin, y);
        y += spacing;
      }
    };

    // Helper for table-like key-value presentation
    const writeRow = (label: string, value: string, labelWidth = 50, size = 10, spacing = 6) => {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(size);
      doc.setTextColor(71, 85, 105);
      
      if (y + spacing > pageHeight - 15) {
        doc.addPage();
        y = 15;
      }

      doc.text(label, margin, y);

      doc.setFont("helvetica", "normal");
      doc.setTextColor(15, 23, 42);
      const valueLines = doc.splitTextToSize(value, contentWidth - labelWidth);
      
      let currentY = y;
      for (let i = 0; i < valueLines.length; i++) {
        if (currentY + spacing > pageHeight - 15) {
          doc.addPage();
          currentY = 15;
        }
        doc.text(valueLines[i], margin + labelWidth, currentY);
        if (i < valueLines.length - 1) {
          currentY += spacing;
        }
      }
      y = currentY + spacing + 2;
    };

    // Helper for horizontal separators
    const drawSeparator = () => {
      if (y + 10 > pageHeight - 15) {
        doc.addPage();
        y = 15;
      }
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y, pageWidth - margin, y);
      y += 8;
    };

    // 1. Header Block
    doc.setFillColor(248, 250, 252);
    doc.rect(margin, y, contentWidth, 30, "F");
    doc.setDrawColor(79, 70, 229);
    doc.setLineWidth(1);
    doc.line(margin, y, margin, y + 30);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(79, 70, 229);
    doc.text(title.toUpperCase(), margin + 5, y + 10);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Tipe Dokumen: ${docType} | Di-generate oleh AI Assistant Guru`, margin + 5, y + 18);
    doc.text(`Sekolah: ${ctx.sekolah?.nama || "-"} | Guru: ${ctx.guru?.nama || "-"}`, margin + 5, y + 24);

    y += 38;

    // 2. Body based on DocumentType
    if (docType === DocumentType.ANALISIS_CP) {
      const c = document.content;
      writeLine("IDENTITAS PEMBELAJARAN:", 11, "bold", [79, 70, 229], 8);
      writeRow("Mata Pelajaran", c.mapel || ctx.cp.mapel, 40);
      writeRow("Fase Pembelajaran", c.fase || ctx.cp.fase, 40);
      drawSeparator();

      writeLine("DAFTAR TUJUAN PEMBELAJARAN (TP):", 11, "bold", [79, 70, 229], 8);
      const list = c.daftarTP || [];
      list.forEach((tp: any) => {
        writeLine(`${tp.kode} - [${tp.elemen}]`, 10, "bold", [15, 23, 42], 6);
        writeLine(`Rumusan: ${tp.rumusan}`, 9, "normal", [71, 85, 105], 5);
        writeLine(`Alokasi Waktu: ${tp.jp} JP`, 9, "italic", [79, 70, 229], 8);
      });

    } else if (docType === DocumentType.MODUL_AJAR) {
      const c = document.content;
      writeLine("I. INFORMASI UMUM (IDENTITAS):", 11, "bold", [79, 70, 229], 8);
      writeRow("Sekolah", c.identitas?.sekolah || ctx.sekolah.nama, 40);
      writeRow("Penyusun", c.identitas?.guru || ctx.guru.nama, 40);
      writeRow("Kelas / Semester", c.identitas?.kelas || `${ctx.guru.kelas} / ${ctx.tahunAjaran.semester}`, 40);
      writeRow("Mata Pelajaran", c.identitas?.mapel || ctx.cp.mapel, 40);
      writeRow("Alokasi Waktu", c.identitas?.alokasiWaktu || "2 x 35 Menit", 40);
      drawSeparator();

      writeLine("II. KOMPONEN INTI:", 11, "bold", [79, 70, 229], 8);
      writeLine("Tujuan Pembelajaran:", 10, "bold", [15, 23, 42], 6);
      (c.tujuanPembelajaran || []).forEach((tp: string) => {
        writeLine(`- ${tp}`, 9, "normal", [71, 85, 105], 5);
      });
      y += 3;

      writeLine("Pemahaman Bermakna:", 10, "bold", [15, 23, 42], 6);
      (c.pemahamanBermakna || []).forEach((p: string) => {
        writeLine(`- ${p}`, 9, "normal", [71, 85, 105], 5);
      });
      y += 3;

      writeLine("Pertanyaan Pemantik:", 10, "bold", [15, 23, 42], 6);
      (c.pertanyaanPemantik || []).forEach((q: string) => {
        writeLine(`- "${q}"`, 9, "italic", [71, 85, 105], 5);
      });
      drawSeparator();

      writeLine("III. LANGKAH PEMBELAJARAN (DEEP LEARNING):", 11, "bold", [79, 70, 229], 8);
      writeLine("1. Kegiatan Pendahuluan (Pembuka):", 10, "bold", [15, 23, 42], 6);
      (c.langkahKegiatan?.pembuka || []).forEach((x: string) => {
        writeLine(`* ${x}`, 9, "normal", [71, 85, 105], 5);
      });
      y += 3;

      writeLine("2. Kegiatan Inti:", 10, "bold", [15, 23, 42], 6);
      writeLine("[Fase Memahami]", 9, "bold", [15, 23, 42], 5);
      (c.langkahKegiatan?.inti?.memahami || []).forEach((x: string) => {
        writeLine(`- ${x}`, 9, "normal", [71, 85, 105], 5);
      });
      writeLine("[Fase Mengaplikasi]", 9, "bold", [15, 23, 42], 5);
      (c.langkahKegiatan?.inti?.mengaplikasi || []).forEach((x: string) => {
        writeLine(`- ${x}`, 9, "normal", [71, 85, 105], 5);
      });
      writeLine("[Fase Merefleksi]", 9, "bold", [15, 23, 42], 5);
      (c.langkahKegiatan?.inti?.merefleksi || []).forEach((x: string) => {
        writeLine(`- ${x}`, 9, "normal", [71, 85, 105], 5);
      });
      y += 3;

      writeLine("3. Kegiatan Penutup:", 10, "bold", [15, 23, 42], 6);
      (c.langkahKegiatan?.penutup || []).forEach((x: string) => {
        writeLine(`* ${x}`, 9, "normal", [71, 85, 105], 5);
      });
      drawSeparator();

      writeLine("IV. ASESMEN FORMATIF:", 11, "bold", [79, 70, 229], 8);
      writeRow("Metode", c.asesmenFormatif?.metode || "-", 30);
      writeRow("Instrumen", c.asesmenFormatif?.instrumen || "-", 30);
      writeRow("Rubrik Singkat", c.asesmenFormatif?.rubrikSingkat || "-", 30);

    } else if (docType === DocumentType.PROTA) {
      const c = document.content;
      writeRow("Tahun Ajaran", c.tahunAjaran || ctx.tahunAjaran.tahun, 40);
      drawSeparator();

      writeLine("DAFTAR PROGRAM TAHUNAN (PROTA):", 11, "bold", [79, 70, 229], 8);
      const list = c.daftarProta || [];
      list.forEach((item: any) => {
        writeLine(`Semester ${item.semester} - [${item.elemen}] - TP: ${item.tpCode}`, 10, "bold", [15, 23, 42], 6);
        writeLine(`Deskripsi: ${item.tpDescription}`, 9, "normal", [71, 85, 105], 5);
        writeLine(`Alokasi: ${item.jp} JP | Keterangan: ${item.keterangan || "-"}`, 9, "italic", [79, 70, 229], 8);
      });

    } else if (docType === DocumentType.PROSEM) {
      const c = document.content;
      writeRow("Semester", c.semester || ctx.tahunAjaran.semester, 40);
      drawSeparator();

      writeLine("DAFTAR PROGRAM SEMESTER (PROSEM):", 11, "bold", [79, 70, 229], 8);
      const list = c.daftarProsem || [];
      list.forEach((item: any) => {
        writeLine(`TP: ${item.tpCode} - ${item.tpDescription}`, 10, "bold", [15, 23, 42], 6);
        writeLine(`Alokasi: ${item.jp} JP | Pelaksanaan Minggu: ${(item.mingguKe || []).join(", ")}`, 9, "normal", [71, 85, 105], 5);
        writeLine(`Jenis Penilaian: ${item.penilaian}`, 9, "italic", [79, 70, 229], 8);
      });

    } else if (docType === DocumentType.KKTP) {
      const c = document.content;
      writeRow("Kode TP", c.tpCode, 40);
      writeRow("Deskripsi TP", c.tpDescription, 40);
      drawSeparator();

      writeLine("INDIKATOR KETERCAPAIAN:", 11, "bold", [79, 70, 229], 8);
      (c.indikator || []).forEach((ind: string, idx: number) => {
        writeLine(`${idx + 1}. ${ind}`, 9, "normal", [71, 85, 105], 5);
      });
      y += 4;

      writeLine("RUBRIK KETERCAPAIAN:", 11, "bold", [79, 70, 229], 8);
      (c.rubrik || []).forEach((rub: any) => {
        writeLine(`Kriteria: ${rub.kriteria}`, 10, "bold", [15, 23, 42], 6);
        writeLine(`- Belum Berkembang: ${rub.belumBerkembang}`, 9, "normal", [220, 38, 38], 5);
        writeLine(`- Berkembang: ${rub.berkembang}`, 9, "normal", [217, 119, 6], 5);
        writeLine(`- Mahir: ${rub.mahir}`, 9, "normal", [5, 150, 105], 7);
      });

    } else if (docType === DocumentType.JADWAL_AJAR) {
      const c = document.content;
      writeLine("JADWAL MENGAJAR MINGGUAN GURU:", 11, "bold", [79, 70, 229], 8);
      const list = c.daftarJadwal || [];
      list.forEach((item: any) => {
        writeLine(`${item.hari} - Jam Ke-${item.jamKe} (${item.waktu})`, 10, "bold", [15, 23, 42], 6);
        writeLine(`Kelas: ${item.kelas} | Mapel: ${item.mapel}`, 9, "normal", [71, 85, 105], 5);
        writeLine(`Keterangan: ${item.keterangan || "-"}`, 9, "italic", [79, 70, 229], 8);
      });

    } else if (docType === DocumentType.BUKU_NILAI) {
      const c = document.content;
      writeLine("BUKU NILAI SISWA (KURIKULUM MERDEKA):", 11, "bold", [79, 70, 229], 8);
      const list = c.daftarNilai || [];
      list.forEach((item: any, idx: number) => {
        writeLine(`${idx + 1}. ${item.nama}`, 10, "bold", [15, 23, 42], 6);
        let scoresText = "Skor TP: ";
        Object.keys(item.tpScores || {}).forEach((tpCode) => {
          scoresText += `${tpCode}=${item.tpScores[tpCode]}  `;
        });
        writeLine(scoresText, 9, "normal", [71, 85, 105], 5);
        writeLine(`Rata-rata: ${item.rerata} | Keterangan: ${item.deskripsi}`, 9, "italic", [79, 70, 229], 8);
      });

    } else if (docType === DocumentType.PRESENSI) {
      const c = document.content;
      writeLine("FORMAT PRESENSI & REKAP KEHADIRAN:", 11, "bold", [79, 70, 229], 8);
      const list = c.daftarSiswa || [];
      list.forEach((item: any, idx: number) => {
        const total = (item.h || 0) + (item.s || 0) + (item.i || 0) + (item.a || 0);
        const percent = total > 0 ? Math.round(((item.h || 0) / total) * 100) : 100;
        writeLine(`${idx + 1}. ${item.nama} (NIS: ${item.nis || "-"})`, 10, "bold", [15, 23, 42], 6);
        writeLine(`Hadir: ${item.h || 0} | Sakit: ${item.s || 0} | Izin: ${item.i || 0} | Alpa: ${item.a || 0} | Persentase: ${percent}%`, 9, "normal", [71, 85, 105], 7);
      });

    } else if (docType === DocumentType.JURNAL_HARIAN) {
      const c = document.content;
      writeLine("JURNAL HARIAN MENGAJAR GURU:", 11, "bold", [79, 70, 229], 8);
      const list = c.daftarJurnal || [];
      list.forEach((item: any) => {
        writeLine(`${item.hariTanggal} - [${item.elemen}] - TP: ${item.tpCode}`, 10, "bold", [15, 23, 42], 6);
        writeLine(`Kegiatan: ${item.kegiatanAktual}`, 9, "normal", [71, 85, 105], 5);
        writeLine(`Pencapaian: ${item.pencapaian} | Hambatan & Solusi: ${item.hambatanSolusi || "-"}`, 9, "italic", [79, 70, 229], 8);
      });
    } else {
      writeLine("KONTEN DRAF:", 11, "bold", [79, 70, 229], 8);
      writeLine(JSON.stringify(document.content, null, 2), 9, "normal", [15, 23, 42], 6);
    }

    y += 10;
    writeLine(`--- Akhir Dokumen Administrasi Guru ---`, 9, "italic", [148, 163, 184], 6);
    writeLine(`Di-generate secara otomatis menggunakan AI Administrator Guru pada ${new Date().toLocaleString("id-ID")}`, 8, "normal", [148, 163, 184], 4);

    const filename = `${title.replace(/\s+/g, "_")}.pdf`;
    doc.save(filename);
    triggerNotification(`Dokumen PDF berhasil diunduh dengan nama "${filename}"!`);
  };

  // Download as Word (Docx / Doc compatible)
  const handleDownloadWord = () => {
    if (!document) return;

    try {
      const htmlContent = convertDocumentToHtml(document);
      
      // Standard Word HTML wrap for compatibility
      const wordHtml = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head>
          <title>${document.title}</title>
          <!--[if gte mso 9]>
          <xml>
            <w:WordDocument>
              <w:View>Print</w:View>
              <w:Zoom>100</w:Zoom>
              <w:DoNotOptimizeForBrowser/>
            </w:WordDocument>
          </xml>
          <![endif]-->
          <style>
            body { font-family: 'Calibri', 'Arial', sans-serif; line-height: 1.5; padding: 20px; }
            h1 { font-size: 20pt; color: #1e3a8a; font-weight: bold; }
            h2 { font-size: 16pt; color: #1e40af; font-weight: bold; margin-top: 15px; }
            h3 { font-size: 13pt; color: #2563eb; font-weight: bold; margin-top: 12px; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; margin-bottom: 15px; }
            th { background-color: #f1f5f9; border: 1px solid #cbd5e1; padding: 8px; font-weight: bold; text-align: left; }
            td { border: 1px solid #cbd5e1; padding: 8px; vertical-align: top; }
            p { margin: 6px 0; }
            ul, ol { margin: 6px 0; padding-left: 20px; }
          </style>
        </head>
        <body>
          ${htmlContent}
        </body>
        </html>
      `;

      const blob = new Blob([wordHtml], { type: "application/msword;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = window.document.createElement("a");
      link.href = url;
      link.download = `${document.title.replace(/\s+/g, "_")}.doc`;
      link.click();
      URL.revokeObjectURL(url);
      triggerNotification(`Dokumen Word (.doc) berhasil diunduh dengan nama "${link.download}"!`);
    } catch (err) {
      console.error("Gagal mendownload Word:", err);
      alert("Gagal mengonversi dokumen ke Word.");
    }
  };

  if (!document) {
    return (
      <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center h-[500px] flex flex-col justify-center items-center shadow-sm" id="document-viewer-empty">
        <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 mb-4 shadow-sm border border-slate-100">
          <FileText className="w-8 h-8 animate-pulse" />
        </div>
        <h3 className="font-extrabold text-base text-slate-900 tracking-tight">Belum Ada Dokumen Aktif</h3>
        <p className="text-xs text-slate-500 max-w-sm mt-1.5 leading-relaxed">
          Silakan buat draf dokumen administrasi baru dengan memilih menu di sebelah kiri atau pilih dokumen yang telah disimpan di daftar riwayat.
        </p>
      </div>
    );
  }

  const startEditing = () => {
    setIsEditing(true);
    setEditText(JSON.stringify(document.content, null, 2));
  };

  const saveEdits = async () => {
    setSaving(true);
    try {
      let parsedContent = document.content;
      try {
        parsedContent = JSON.parse(editText);
      } catch (e) {
        // If not valid JSON, save as string/raw content
        parsedContent = editText;
      }
      
      const newVersion = {
        id: `v-${Date.now()}`,
        timestamp: new Date().toISOString(),
        content: parsedContent,
        note: `Revisi manual oleh Guru pada ${new Date().toLocaleTimeString("id-ID")}`
      };
      const updatedVersions = document.versions ? [newVersion, ...document.versions] : [newVersion];

      if (document.id && !document.id.startsWith("template-") && !document.id.startsWith("offline-") && document.userId !== "offline") {
        try {
          await updateGeneratedDocument(document.id, { 
            content: parsedContent,
            versions: updatedVersions
          });
        } catch (dbErr) {
          console.warn("Failed to update Firestore version:", dbErr);
        }
      } else {
        const offlineDocs = localStorage.getItem("offline_documents");
        if (offlineDocs) {
          const parsed = JSON.parse(offlineDocs);
          const updated = parsed.map((d: any) => d.id === document.id ? { ...d, content: parsedContent, versions: updatedVersions } : d);
          localStorage.setItem("offline_documents", JSON.stringify(updated));
        }
      }

      onUpdateDocument(document.id, { 
        content: parsedContent,
        versions: updatedVersions
      });
      setIsEditing(false);
      triggerNotification("Perubahan draf & Riwayat Versi berhasil disimpan!");
    } catch (err) {
      console.error("Gagal menyimpan perubahan draf:", err);
      alert("Gagal menyimpan perubahan. Pastikan format JSON valid.");
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreVersion = async (version: any) => {
    if (!confirm(`Apakah Anda yakin ingin memulihkan draf dokumen ke versi pada tanggal ${new Date(version.timestamp).toLocaleString("id-ID")}?`)) {
      return;
    }

    setSaving(true);
    try {
      if (document.id && !document.id.startsWith("template-") && !document.id.startsWith("offline-") && document.userId !== "offline") {
        try {
          await updateGeneratedDocument(document.id, { 
            content: version.content 
          });
        } catch (dbErr) {
          console.warn("Failed to restore Firestore version, proceeding locally:", dbErr);
        }
      } else {
        const offlineDocs = localStorage.getItem("offline_documents");
        if (offlineDocs) {
          const parsed = JSON.parse(offlineDocs);
          const updated = parsed.map((d: any) => d.id === document.id ? { ...d, content: version.content } : d);
          localStorage.setItem("offline_documents", JSON.stringify(updated));
        }
      }
      
      onUpdateDocument(document.id, { content: version.content });
      setEditText(JSON.stringify(version.content, null, 2));
      triggerNotification("Berhasil memulihkan dokumen ke versi sebelumnya!");
    } catch (err) {
      console.error("Failed to restore version:", err);
      alert("Gagal memulihkan versi.");
    } finally {
      setSaving(false);
    }
  };

  const triggerNotification = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 5000);
  };

  const handleSaveTemplateClick = async () => {
    if (!document) return;
    const templateName = prompt(
      "Masukkan nama template pribadi untuk disimpan:",
      `${document.title} (Template)`
    );
    if (!templateName) return;
    
    setSavingTemplate(true);
    try {
      if (onSaveAsTemplate) {
        await onSaveAsTemplate(document.id, templateName);
        triggerNotification(`Draf kustomisasi berhasil disimpan sebagai template "${templateName}"!`);
      }
    } catch (err) {
      console.error(err);
      alert("Gagal menyimpan draf sebagai template.");
    } finally {
      setSavingTemplate(false);
    }
  };

  // Google Workspace Exports
  const handleExportToDocs = async () => {
    if (!accessToken) {
      onGoogleSignIn();
      return;
    }
    setExporting("docs");
    setExportUrl(null);
    try {
      // Create readable plain text/HTML representation for Google Doc
      let textRepresentation = "";
      if (document.type === DocumentType.MODUL_AJAR) {
        const c = document.content;
        textRepresentation = `
==============================================
MODUL AJAR: ${document.title}
==============================================
IDENTITAS:
- Sekolah: ${c.identitas?.sekolah || ""}
- Guru: ${c.identitas?.guru || ""}
- Kelas: ${c.identitas?.kelas || ""}
- Mapel: ${c.identitas?.mapel || ""}
- Alokasi Waktu: ${c.identitas?.alokasiWaktu || ""}

TUJUAN PEMBELAJARAN:
${(c.tujuanPembelajaran || []).map((tp: string) => `- ${tp}`).join("\n")}

PEMAHAMAN BERMAKNA:
${(c.pemahamanBermakna || []).map((p: string) => `- ${p}`).join("\n")}

PERTANYAAN PEMANTIK:
${(c.pertanyaanPemantik || []).map((q: string) => `- ${q}`).join("\n")}

LANGKAH KEGIATAN:
1. Pembuka:
${(c.langkahKegiatan?.pembuka || []).map((x: string) => `   * ${x}`).join("\n")}

2. Inti (Pembelajaran Mendalam):
- Memahami:
${(c.langkahKegiatan?.inti?.memahami || []).map((x: string) => `   * ${x}`).join("\n")}
- Mengaplikasi:
${(c.langkahKegiatan?.inti?.mengaplikasi || []).map((x: string) => `   * ${x}`).join("\n")}
- Merefleksi:
${(c.langkahKegiatan?.inti?.merefleksi || []).map((x: string) => `   * ${x}`).join("\n")}

3. Penutup:
${(c.langkahKegiatan?.penutup || []).map((x: string) => `   * ${x}`).join("\n")}

ASESMEN FORMATIF:
- Metode: ${c.asesmenFormatif?.metode || ""}
- Instrumen: ${c.asesmenFormatif?.instrumen || ""}
- Rubrik Singkat: ${c.asesmenFormatif?.rubrikSingkat || ""}
        `;
      } else {
        textRepresentation = JSON.stringify(document.content, null, 2);
      }

      const res = await createGoogleDoc(accessToken, document.title, textRepresentation);
      setExportUrl(res.documentUrl);

      const now = new Date().toISOString();
      if (document.id && !document.id.startsWith("template-") && !document.id.startsWith("offline-") && document.userId !== "offline") {
        try {
          await updateGeneratedDocument(document.id, { 
            driveUrl: res.documentUrl, 
            driveSyncedAt: now 
          });
        } catch (dbErr) {
          console.warn("Failed to update Firestore:", dbErr);
        }
      } else {
        const offlineDocs = localStorage.getItem("offline_documents");
        if (offlineDocs) {
          const parsed = JSON.parse(offlineDocs);
          const updated = parsed.map((d: any) => d.id === document.id ? { ...d, driveUrl: res.documentUrl, driveSyncedAt: now } : d);
          localStorage.setItem("offline_documents", JSON.stringify(updated));
        }
      }
      onUpdateDocument(document.id, { 
        driveUrl: res.documentUrl, 
        driveSyncedAt: now 
      });

      triggerNotification("Berhasil diekspor ke Google Docs!");
    } catch (err: any) {
      console.error(err);
      alert("Gagal ekspor ke Google Docs: " + err.message);
    } finally {
      setExporting(null);
    }
  };

  const handleExportToSheets = async () => {
    if (!accessToken) {
      onGoogleSignIn();
      return;
    }
    setExporting("sheets");
    setExportUrl(null);
    try {
      let headers: string[] = [];
      let rows: any[][] = [];

      if (document.type === DocumentType.ANALISIS_CP) {
        headers = ["Kode TP", "Elemen CP", "Rumusan Tujuan Pembelajaran (TP)", "Alokasi JP"];
        const list = document.content.daftarTP || [];
        rows = list.map((tp: any) => [tp.kode, tp.elemen, tp.rumusan, tp.jp]);
      } else if (document.type === DocumentType.PROTA) {
        headers = ["Semester", "Elemen CP", "Kode TP", "Deskripsi TP", "Alokasi JP", "Keterangan"];
        const list = document.content.daftarProta || [];
        rows = list.map((item: any) => [item.semester, item.elemen, item.tpCode, item.tpDescription, item.jp, item.keterangan || ""]);
      } else if (document.type === DocumentType.PROSEM) {
        headers = ["Kode TP", "Deskripsi TP", "Alokasi JP", "Minggu Ke", "Jenis Penilaian"];
        const list = document.content.daftarProsem || [];
        rows = list.map((item: any) => [item.tpCode, item.tpDescription, item.jp, (item.mingguKe || []).join(", "), item.penilaian]);
      } else {
        // generic table conversion
        headers = ["Konten Administrasi"];
        rows = [[JSON.stringify(document.content)]];
      }

      const res = await createGoogleSheet(accessToken, document.title, headers, rows);
      setExportUrl(res.spreadsheetUrl);

      const now = new Date().toISOString();
      if (document.id && !document.id.startsWith("template-") && !document.id.startsWith("offline-") && document.userId !== "offline") {
        try {
          await updateGeneratedDocument(document.id, { 
            driveUrl: res.spreadsheetUrl, 
            driveSyncedAt: now 
          });
        } catch (dbErr) {
          console.warn("Failed to update Firestore:", dbErr);
        }
      } else {
        const offlineDocs = localStorage.getItem("offline_documents");
        if (offlineDocs) {
          const parsed = JSON.parse(offlineDocs);
          const updated = parsed.map((d: any) => d.id === document.id ? { ...d, driveUrl: res.spreadsheetUrl, driveSyncedAt: now } : d);
          localStorage.setItem("offline_documents", JSON.stringify(updated));
        }
      }
      onUpdateDocument(document.id, { 
        driveUrl: res.spreadsheetUrl, 
        driveSyncedAt: now 
      });

      triggerNotification("Berhasil diekspor ke Google Sheets!");
    } catch (err: any) {
      console.error(err);
      alert("Gagal ekspor ke Google Sheets: " + err.message);
    } finally {
      setExporting(null);
    }
  };

  const handleExportToCalendar = async () => {
    if (!accessToken) {
      onGoogleSignIn();
      return;
    }
    setExporting("calendar");
    setExportUrl(null);
    try {
      // Simulated weekly lessons to put in calendar
      const payload = [
        {
          summary: `Mengajar ${document.context.guru.mapel} di ${document.context.guru.kelas}`,
          description: `Agenda rutin mengajar. Sekolah: ${document.context.sekolah.nama}. Guru: ${document.context.guru.nama}`,
          dayOfWeek: 1, // Senin
          startTime: "07:30",
          endTime: "09:00",
        },
        {
          summary: `Asistensi CP & Modul: ${document.title}`,
          description: `Fokus pembelajaran mendalam di kelas ${document.context.guru.kelas}`,
          dayOfWeek: 3, // Rabu
          startTime: "09:30",
          endTime: "11:00",
        },
      ];

      const res = await createCalendarEvents(accessToken, payload);
      triggerNotification(`Berhasil menjadwalkan ${res.count} acara rutin mingguan di Google Calendar!`);
    } catch (err: any) {
      console.error(err);
      alert("Gagal ekspor ke Google Calendar: " + err.message);
    } finally {
      setExporting(null);
    }
  };

  const handleBackupToDrive = async () => {
    if (!accessToken) {
      onGoogleSignIn();
      return;
    }
    setExporting("drive");
    setExportUrl(null);
    try {
      const stringified = JSON.stringify(document, null, 2);
      const res = await saveFileToDrive(
        accessToken, 
        `${document.title.replace(/\s+/g, "_")}_Backup.json`, 
        "application/json", 
        stringified
      );
      setExportUrl(res.fileUrl);

      const now = new Date().toISOString();
      if (document.id && !document.id.startsWith("template-") && !document.id.startsWith("offline-") && document.userId !== "offline") {
        try {
          await updateGeneratedDocument(document.id, { 
            driveUrl: res.fileUrl, 
            driveSyncedAt: now 
          });
        } catch (dbErr) {
          console.warn("Failed to update Firestore:", dbErr);
        }
      } else {
        const offlineDocs = localStorage.getItem("offline_documents");
        if (offlineDocs) {
          const parsed = JSON.parse(offlineDocs);
          const updated = parsed.map((d: any) => d.id === document.id ? { ...d, driveUrl: res.fileUrl, driveSyncedAt: now } : d);
          localStorage.setItem("offline_documents", JSON.stringify(updated));
        }
      }
      onUpdateDocument(document.id, { 
        driveUrl: res.fileUrl, 
        driveSyncedAt: now 
      });

      triggerNotification("Draf dicadangkan ke Google Drive!");
    } catch (err: any) {
      console.error(err);
      alert("Gagal menyimpan ke Google Drive: " + err.message);
    } finally {
      setExporting(null);
    }
  };

  const handleExportDocxToDrive = async () => {
    if (!document) return;
    if (!accessToken) {
      onGoogleSignIn();
      return;
    }
    setExporting("docx");
    setExportUrl(null);
    try {
      const htmlContent = convertDocumentToHtml(document);
      const res = await exportDocxToGoogleDrive(
        accessToken, 
        document.title, 
        htmlContent
      );
      setExportUrl(res.fileUrl);

      const now = new Date().toISOString();
      if (document.id && !document.id.startsWith("template-") && !document.id.startsWith("offline-") && document.userId !== "offline") {
        try {
          await updateGeneratedDocument(document.id, { 
            driveUrl: res.fileUrl, 
            driveSyncedAt: now 
          });
        } catch (dbErr) {
          console.warn("Failed to update Firestore:", dbErr);
        }
      } else {
        const offlineDocs = localStorage.getItem("offline_documents");
        if (offlineDocs) {
          const parsed = JSON.parse(offlineDocs);
          const updated = parsed.map((d: any) => d.id === document.id ? { ...d, driveUrl: res.fileUrl, driveSyncedAt: now } : d);
          localStorage.setItem("offline_documents", JSON.stringify(updated));
        }
      }
      onUpdateDocument(document.id, { 
        driveUrl: res.fileUrl, 
        driveSyncedAt: now 
      });

      triggerNotification("Berhasil mengekspor dokumen ke Google Drive sebagai file .docx!");
    } catch (err: any) {
      console.error(err);
      alert("Gagal mengekspor .docx ke Google Drive: " + err.message);
    } finally {
      setExporting(null);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Document Renders based on type
  const renderDocumentContent = () => {
    switch (document.type) {
      case DocumentType.ANALISIS_CP:
        return renderAnalisisCP(document.content);
      case DocumentType.MODUL_AJAR:
        return renderModulAjar(document.content);
      case DocumentType.PROTA:
        return renderProta(document.content);
      case DocumentType.PROSEM:
        return renderProsem(document.content);
      case DocumentType.KKTP:
        return renderKKTP(document.content);
      case DocumentType.JADWAL_AJAR:
        return renderJadwalAjar(document.content);
      case DocumentType.BUKU_NILAI:
        return renderBukuNilai(document.content);
      case DocumentType.PRESENSI:
        return renderPresensi(document.content);
      case DocumentType.JURNAL_HARIAN:
        return renderJurnalHarian(document.content);
      case DocumentType.SURAT_EDARAN:
        return renderSuratEdaran(document.content);
      case DocumentType.UNDANGAN_RAPAT:
        return renderUndanganRapat(document.content);
      case DocumentType.SOAL_LATIHAN:
        return renderSoalLatihan(document.content);
      case DocumentType.MATERI_AJAR:
        return renderMateriAjar(document.content);
      default:
        return <pre className="bg-slate-50 p-4 rounded-xl text-xs font-mono overflow-auto">{JSON.stringify(document.content, null, 2)}</pre>;
    }
  };

  const renderSoalLatihan = (c: any) => {
    return (
      <div className="space-y-6">
        <div className="bg-slate-50 p-4 rounded-xl border border-gray-100 text-sm space-y-1.5 text-slate-700">
          <div><strong>Fokus Pembelajaran:</strong> {c.materi || "Materi Umum"}</div>
          <div><strong>Level Kognitif:</strong> {c.levelKognitif || "Campuran"}</div>
        </div>

        <div className="space-y-4">
          {(c.soalList || []).map((item: any, idx: number) => (
            <div key={idx} className="bg-white border border-gray-200 rounded-2xl p-4 space-y-3">
              <div className="flex justify-between items-start gap-3">
                <div className="flex gap-2">
                  <span className="w-6 h-6 bg-slate-100 rounded-lg flex items-center justify-center text-xs font-black shrink-0">{item.nomor || idx + 1}</span>
                  <p className="text-xs font-bold text-slate-800 leading-relaxed pt-0.5">{item.pertanyaan}</p>
                </div>
                <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded text-[9px] font-bold uppercase shrink-0">{item.tipe || "Asesmen"}</span>
              </div>

              {item.pilihan && item.pilihan.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-8">
                  {item.pilihan.map((p: string, pIdx: number) => {
                    const letter = String.fromCharCode(65 + pIdx);
                    return (
                      <div key={pIdx} className="bg-slate-50 border border-slate-100 p-2 rounded-xl text-[11px] font-medium text-slate-600 flex items-center gap-2">
                        <span className="w-4 h-4 bg-indigo-50 text-indigo-700 rounded-full flex items-center justify-center text-[9px] font-black shrink-0">{letter}</span>
                        <span>{p}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="pl-8 bg-emerald-50/40 border border-emerald-100/50 p-3 rounded-xl space-y-1 mt-2">
                <p className="text-[11px] font-extrabold text-emerald-800">✓ Kunci Jawaban: {item.kunciJawaban}</p>
                <p className="text-[11px] text-slate-500 leading-relaxed"><strong className="text-slate-700">Pembahasan:</strong> {item.pembahasan}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderMateriAjar = (c: any) => {
    return (
      <div className="space-y-6 text-slate-800 leading-relaxed max-w-4xl mx-auto">
        <div className="space-y-1">
          <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider">I. Pengantar Belajar</span>
          <p className="text-xs text-slate-700 font-semibold">{c.pengantar}</p>
        </div>

        {c.analogiKontekstual && (
          <div className="bg-amber-50/50 border border-amber-100/50 p-4 rounded-2xl">
            <span className="text-[10px] font-black uppercase text-amber-600 block mb-1">Cerita Analogi Kontekstual</span>
            <p className="text-xs text-slate-600 italic">"{c.analogiKontekstual}"</p>
          </div>
        )}

        <div className="space-y-4 pt-2">
          <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider">II. Pendalaman Konsep</span>
          <div className="space-y-3">
            {(c.subBab || []).map((sub: any, subIdx: number) => (
              <div key={subIdx} className="space-y-1.5 border-l-2 border-indigo-100 pl-3">
                <h5 className="font-extrabold text-xs text-slate-900 uppercase tracking-wide">{sub.judulSub}</h5>
                <p className="text-[11px] text-slate-600">{sub.konten}</p>
              </div>
            ))}
          </div>
        </div>

        {c.ringkasan && (
          <div className="space-y-1 pt-2 border-t border-slate-100">
            <span className="text-[10px] font-black uppercase text-emerald-600 tracking-wider">Ringkasan Inti</span>
            <p className="text-[11px] text-slate-600 bg-slate-50 p-3 rounded-xl">{c.ringkasan}</p>
          </div>
        )}

        {c.glosarium && c.glosarium.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Kamus Istilah (Glosarium)</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {c.glosarium.map((g: any, gIdx: number) => (
                <div key={gIdx} className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <strong className="text-xs text-slate-800 block">{g.kata}</strong>
                  <span className="text-[10px] text-slate-500 mt-0.5 block leading-normal">{g.arti}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {c.aktivitasPembelajaran && (
          <div className="space-y-1.5 pt-3 border-t border-slate-100">
            <span className="text-[10px] font-black uppercase text-purple-600 tracking-wider">III. Lembar Aktivitas Murid</span>
            <div className="bg-purple-50/40 border border-purple-100/50 p-3.5 rounded-xl text-[11px] text-slate-600 leading-relaxed font-medium">
              {c.aktivitasPembelajaran}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Sub-renders
  const renderAnalisisCP = (c: any) => {
    const list = c.daftarTP || [];
    return (
      <div className="space-y-6">
        <div className="bg-slate-50 p-4 rounded-xl border border-gray-100 flex justify-between text-sm text-slate-700">
          <div><strong>Mata Pelajaran:</strong> {c.mapel || document.context.cp.mapel}</div>
          <div><strong>Fase:</strong> {c.fase || document.context.cp.fase}</div>
        </div>
        <VisualisasiPerbandingan data={list} />
        <div className="overflow-x-auto border border-gray-200 rounded-xl">
          <table className="w-full text-sm text-left text-gray-500">
            <thead className="text-xs text-slate-700 uppercase bg-slate-100 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 w-20 text-center">Kode TP</th>
                <th className="px-4 py-3 w-40">Elemen</th>
                <th className="px-6 py-3">Rumusan Tujuan Pembelajaran (TP)</th>
                <th className="px-4 py-3 w-24 text-center">Alokasi (JP)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {list.map((tp: any, idx: number) => (
                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 text-center font-mono font-medium text-slate-800 bg-slate-50">{tp.kode}</td>
                  <td className="px-4 py-3 text-slate-700 font-medium">{tp.elemen}</td>
                  <td className="px-6 py-3 text-slate-600 leading-relaxed">{tp.rumusan}</td>
                  <td className="px-4 py-3 text-center font-semibold text-slate-900">{tp.jp} JP</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderModulAjar = (c: any) => {
    return (
      <div className="space-y-8 text-slate-800 leading-relaxed max-w-4xl mx-auto">
        {/* Formal Header Block */}
        <div className="border-4 double border-slate-900 p-6 text-center space-y-2 bg-slate-50">
          <h1 className="text-2xl font-bold uppercase tracking-wide">MODUL AJAR KURIKULUM MERDEKA</h1>
          <h2 className="text-lg font-semibold uppercase text-slate-600">PENDEKATAN PEMBELAJARAN MENDALAM (DEEP LEARNING)</h2>
          <div className="w-32 h-1 bg-slate-900 mx-auto mt-2"></div>
        </div>

        {/* Identitas Table */}
        <div className="space-y-3">
          <h3 className="text-md font-bold text-slate-900 border-b border-slate-900 pb-1">I. INFORMASI UMUM</h3>
          <table className="w-full text-sm border-collapse border border-gray-200">
            <tbody>
              <tr className="border-b border-gray-100">
                <td className="p-3 bg-slate-50 font-semibold w-1/3">Nama Sekolah</td>
                <td className="p-3">{c.identitas?.sekolah || document.context.sekolah.nama}</td>
              </tr>
              <tr className="border-b border-gray-100">
                <td className="p-3 bg-slate-50 font-semibold">Nama Penyusun (Guru)</td>
                <td className="p-3">{c.identitas?.guru || document.context.guru.nama}</td>
              </tr>
              <tr className="border-b border-gray-100">
                <td className="p-3 bg-slate-50 font-semibold">Kelas / Semester</td>
                <td className="p-3">{c.identitas?.kelas || `${document.context.guru.kelas} / ${document.context.tahunAjaran.semester}`}</td>
              </tr>
              <tr className="border-b border-gray-100">
                <td className="p-3 bg-slate-50 font-semibold">Mata Pelajaran</td>
                <td className="p-3">{c.identitas?.mapel || document.context.cp.mapel}</td>
              </tr>
              <tr>
                <td className="p-3 bg-slate-50 font-semibold">Alokasi Waktu</td>
                <td className="p-3">{c.identitas?.alokasiWaktu || "2 x 35 Menit (1 Pertemuan)"}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Tujuan & Kompetensi */}
        <div className="space-y-4">
          <h3 className="text-md font-bold text-slate-900 border-b border-slate-900 pb-1">II. KOMPONEN INTI</h3>
          
          <div className="space-y-2">
            <h4 className="font-semibold text-slate-800 flex items-center gap-2">
              <span className="w-2 h-2 bg-slate-900 rounded-full"></span>
              Tujuan Pembelajaran (TP)
            </h4>
            <ul className="list-disc pl-6 text-sm space-y-1">
              {(c.tujuanPembelajaran || []).map((tp: string, idx: number) => (
                <li key={idx} className="text-slate-700">{tp}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-2 pt-2">
            <h4 className="font-semibold text-slate-800 flex items-center gap-2">
              <span className="w-2 h-2 bg-slate-900 rounded-full"></span>
              Pemahaman Bermakna
            </h4>
            <ul className="list-disc pl-6 text-sm space-y-1">
              {(c.pemahamanBermakna || []).map((p: string, idx: number) => (
                <li key={idx} className="text-slate-700">{p}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-2 pt-2">
            <h4 className="font-semibold text-slate-800 flex items-center gap-2">
              <span className="w-2 h-2 bg-slate-900 rounded-full"></span>
              Pertanyaan Pemantik
            </h4>
            <ul className="list-disc pl-6 text-sm space-y-1">
              {(c.pertanyaanPemantik || []).map((q: string, idx: number) => (
                <li key={idx} className="text-slate-700 italic">"{q}"</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Langkah Pembelajaran Mendalam */}
        <div className="space-y-4">
          <h3 className="text-md font-bold text-slate-900 border-b border-slate-900 pb-1">III. KEGIATAN PEMBELAJARAN (DEEP LEARNING APPROACH)</h3>
          
          <div className="border border-gray-200 rounded-xl overflow-hidden divide-y divide-gray-100">
            {/* Pembuka */}
            <div className="p-4 bg-slate-50">
              <h4 className="font-bold text-sm text-slate-800 mb-2 uppercase tracking-wide">1. Kegiatan Pendahuluan (Pembuka)</h4>
              <ul className="list-decimal pl-5 text-sm space-y-1.5 text-slate-700">
                {(c.langkahKegiatan?.pembuka || []).map((x: string, idx: number) => (
                  <li key={idx}>{x}</li>
                ))}
              </ul>
            </div>

            {/* Inti (Deep Learning) */}
            <div className="p-4 space-y-4">
              <h4 className="font-bold text-sm text-slate-950 uppercase tracking-wide border-b border-slate-100 pb-1">2. Kegiatan Inti</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Memahami */}
                <div className="bg-amber-50/50 border border-amber-100 p-4 rounded-xl space-y-2">
                  <span className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                    Fase Memahami
                  </span>
                  <ul className="list-disc pl-4 text-xs space-y-1 text-slate-700 leading-relaxed">
                    {(c.langkahKegiatan?.inti?.memahami || []).map((x: string, idx: number) => (
                      <li key={idx}>{x}</li>
                    ))}
                  </ul>
                </div>

                {/* Mengaplikasikan */}
                <div className="bg-emerald-50/50 border border-emerald-100 p-4 rounded-xl space-y-2">
                  <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                    Fase Mengaplikasi
                  </span>
                  <ul className="list-disc pl-4 text-xs space-y-1 text-slate-700 leading-relaxed">
                    {(c.langkahKegiatan?.inti?.mengaplikasi || []).map((x: string, idx: number) => (
                      <li key={idx}>{x}</li>
                    ))}
                  </ul>
                </div>

                {/* Merefleksikan */}
                <div className="bg-indigo-50/50 border border-indigo-100 p-4 rounded-xl space-y-2">
                  <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                    Fase Merefleksi
                  </span>
                  <ul className="list-disc pl-4 text-xs space-y-1 text-slate-700 leading-relaxed">
                    {(c.langkahKegiatan?.inti?.merefleksi || []).map((x: string, idx: number) => (
                      <li key={idx}>{x}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Penutup */}
            <div className="p-4 bg-slate-50">
              <h4 className="font-bold text-sm text-slate-800 mb-2 uppercase tracking-wide">3. Kegiatan Penutup</h4>
              <ul className="list-decimal pl-5 text-sm space-y-1.5 text-slate-700">
                {(c.langkahKegiatan?.penutup || []).map((x: string, idx: number) => (
                  <li key={idx}>{x}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Asesmen */}
        <div className="space-y-3">
          <h3 className="text-md font-bold text-slate-900 border-b border-slate-900 pb-1">IV. ASESMEN FORMATIF</h3>
          <div className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-slate-700">
            <div>
              <strong className="text-slate-900 block mb-1">Metode Asesmen</strong>
              {c.asesmenFormatif?.metode || "-"}
            </div>
            <div>
              <strong className="text-slate-900 block mb-1">Instrumen</strong>
              {c.asesmenFormatif?.instrumen || "-"}
            </div>
            <div>
              <strong className="text-slate-900 block mb-1">Rubrik Ringkat</strong>
              {c.asesmenFormatif?.rubrikSingkat || "-"}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderProta = (c: any) => {
    const list = c.daftarProta || [];
    const mappedTPData = list.map((item: any) => ({
      kode: item.tpCode,
      rumusan: item.tpDescription,
      jp: item.jp
    }));
    return (
      <div className="space-y-6">
        <div className="bg-slate-50 p-4 rounded-xl border border-gray-100 text-sm text-slate-700 flex justify-between">
          <div><strong>Tahun Ajaran:</strong> {c.tahunAjaran || document.context.tahunAjaran.tahun}</div>
          <div><strong>Fase / Mapel:</strong> {document.context.cp.fase} / {document.context.cp.mapel}</div>
        </div>
        <VisualisasiPerbandingan data={mappedTPData} />
        <div className="overflow-x-auto border border-gray-200 rounded-xl">
          <table className="w-full text-sm text-left text-gray-500">
            <thead className="text-xs text-slate-700 uppercase bg-slate-100 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-center">Smtr</th>
                <th className="px-4 py-3">Elemen CP</th>
                <th className="px-4 py-3 w-20 text-center">Kode TP</th>
                <th className="px-6 py-3">Keterangan Tujuan Pembelajaran</th>
                <th className="px-4 py-3 w-24 text-center">Alokasi (JP)</th>
                <th className="px-4 py-3">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {list.map((item: any, idx: number) => (
                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 text-center font-bold text-slate-700 bg-slate-50">Semester {item.semester}</td>
                  <td className="px-4 py-3 text-slate-600 font-medium">{item.elemen}</td>
                  <td className="px-4 py-3 text-center font-mono font-bold text-slate-800 bg-slate-50">{item.tpCode}</td>
                  <td className="px-6 py-3 text-slate-600 leading-relaxed">{item.tpDescription}</td>
                  <td className="px-4 py-3 text-center font-semibold text-slate-900">{item.jp} JP</td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{item.keterangan || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderProsem = (c: any) => {
    const list = c.daftarProsem || [];
    const totalWeeks = document.context.tahunAjaran.mingguEfektif || 18;
    const weekHeaders = Array.from({ length: totalWeeks }, (_, i) => i + 1);
    const mappedTPData = list.map((item: any) => ({
      kode: item.tpCode,
      rumusan: item.tpDescription,
      jp: item.jp
    }));

    return (
      <div className="space-y-6">
        <div className="bg-slate-50 p-4 rounded-xl border border-gray-100 text-sm text-slate-700 flex justify-between">
          <div><strong>Semester:</strong> {c.semester || document.context.tahunAjaran.semester}</div>
          <div><strong>Minggu Efektif:</strong> {totalWeeks} Minggu</div>
        </div>
        <VisualisasiPerbandingan data={mappedTPData} />
        <div className="overflow-x-auto border border-gray-200 rounded-xl">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="text-[10px] text-slate-700 uppercase bg-slate-100 border-b border-gray-200">
              <tr>
                <th className="px-3 py-3 border-r border-gray-200 text-center w-16" rowSpan={2}>Kode</th>
                <th className="px-3 py-3 border-r border-gray-200" rowSpan={2}>Tujuan Pembelajaran (TP)</th>
                <th className="px-2 py-3 border-r border-gray-200 text-center w-14" rowSpan={2}>JP</th>
                <th className="px-2 py-2 border-b border-gray-200 text-center" colSpan={totalWeeks}>Minggu Efektif Pelaksanaan</th>
                <th className="px-3 py-3 text-center w-28" rowSpan={2}>Penilaian</th>
              </tr>
              <tr className="bg-slate-50">
                {weekHeaders.map((w) => (
                  <th key={w} className="px-1 py-1 border-r border-gray-200 text-center text-[9px] w-5">{w}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white text-xs">
              {list.map((item: any, idx: number) => (
                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                  <td className="px-3 py-3 border-r border-gray-100 text-center font-mono font-bold bg-slate-50 text-slate-800">{item.tpCode}</td>
                  <td className="px-3 py-3 border-r border-gray-100 text-slate-600 leading-normal font-medium">{item.tpDescription}</td>
                  <td className="px-2 py-3 border-r border-gray-100 text-center font-semibold text-slate-900">{item.jp}</td>
                  
                  {/* Calendar Matrix checkmarks */}
                  {weekHeaders.map((w) => {
                    const isAllocated = (item.mingguKe || []).includes(w);
                    return (
                      <td key={w} className={`border-r border-gray-100 text-center text-white ${isAllocated ? "bg-emerald-500 font-bold" : ""}`}>
                        {isAllocated ? "✓" : ""}
                      </td>
                    );
                  })}

                  <td className="px-3 py-3 text-slate-500 font-medium text-center">{item.penilaian}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderKKTP = (c: any) => {
    const rubriks = c.rubrik || [];
    return (
      <div className="space-y-6">
        <div className="bg-slate-50 p-4 rounded-xl border border-gray-100 text-sm space-y-1.5 text-slate-700">
          <div><strong>Kode TP:</strong> <span className="font-mono font-bold">{c.tpCode}</span></div>
          <div><strong>Keterangan TP:</strong> {c.tpDescription}</div>
        </div>

        <div className="space-y-2">
          <h4 className="font-bold text-sm text-slate-800 uppercase tracking-wide">Indikator Ketercapaian:</h4>
          <ul className="list-disc pl-5 text-sm space-y-1 text-slate-600">
            {(c.indikator || []).map((ind: string, idx: number) => (
              <li key={idx}>{ind}</li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="font-bold text-sm text-slate-800 uppercase tracking-wide">Rubrik Ketercapaian (Minimal 3 Tingkat):</h4>
          <div className="overflow-x-auto border border-gray-200 rounded-xl">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="text-xs text-slate-700 uppercase bg-slate-100 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 border-r border-gray-200 w-1/4">Aspek / Kriteria</th>
                  <th className="px-4 py-3 border-r border-gray-200 w-1/4 bg-red-50 text-red-900">Belum Berkembang</th>
                  <th className="px-4 py-3 border-r border-gray-200 w-1/4 bg-amber-50 text-amber-900">Berkembang</th>
                  <th className="px-4 py-3 w-1/4 bg-emerald-50 text-emerald-900">Mahir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {rubriks.map((rub: any, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-4 border-r border-gray-100 font-semibold text-slate-800 bg-slate-50">{rub.kriteria}</td>
                    <td className="px-4 py-4 border-r border-gray-100 text-slate-600 text-xs bg-red-50/20">{rub.belumBerkembang}</td>
                    <td className="px-4 py-4 border-r border-gray-100 text-slate-600 text-xs bg-amber-50/20">{rub.berkembang}</td>
                    <td className="px-4 py-4 text-slate-600 text-xs bg-emerald-50/20">{rub.mahir}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderJadwalAjar = (c: any) => {
    const list = c.daftarJadwal || [];
    return (
      <div className="space-y-6">
        <h4 className="font-bold text-sm text-slate-800 uppercase tracking-wide">Jadwal Mengajar Mingguan</h4>
        <div className="overflow-x-auto border border-gray-200 rounded-xl">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="text-xs text-slate-700 uppercase bg-slate-100 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 border-r border-gray-200">Hari</th>
                <th className="px-4 py-3 border-r border-gray-200 text-center">Jam Ke</th>
                <th className="px-4 py-3 border-r border-gray-200">Waktu</th>
                <th className="px-4 py-3 border-r border-gray-200">Kelas</th>
                <th className="px-4 py-3 border-r border-gray-200">Mapel</th>
                <th className="px-4 py-3">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {list.map((item: any, idx: number) => (
                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 border-r border-gray-100 font-bold text-slate-800 bg-slate-50">{item.hari}</td>
                  <td className="px-4 py-3 border-r border-gray-100 text-center font-semibold text-slate-600">{item.jamKe}</td>
                  <td className="px-4 py-3 border-r border-gray-100 font-mono text-xs">{item.waktu}</td>
                  <td className="px-4 py-3 border-r border-gray-100 font-medium text-slate-700">{item.kelas}</td>
                  <td className="px-4 py-3 border-r border-gray-100 font-medium text-slate-900">{item.mapel}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{item.keterangan || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderBukuNilai = (c: any) => {
    const list = c.daftarNilai || [];
    const tps = c.daftarTP || ["TP01", "TP02", "TP03"]; // Default columns if none provided
    return (
      <div className="space-y-6">
        <h4 className="font-bold text-sm text-slate-800 uppercase tracking-wide">Buku Nilai Sederhana (Kurikulum Merdeka)</h4>
        <div className="overflow-x-auto border border-gray-200 rounded-xl">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="text-xs text-slate-700 uppercase bg-slate-100 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 border-r border-gray-200 text-center w-12" rowSpan={2}>No</th>
                <th className="px-4 py-3 border-r border-gray-200" rowSpan={2}>Nama Siswa</th>
                <th className="px-4 py-2 border-b border-gray-200 text-center" colSpan={tps.length}>Nilai Sumatif per Tujuan Pembelajaran (TP)</th>
                <th className="px-4 py-3 border-l border-gray-200 text-center w-20" rowSpan={2}>Rerata</th>
                <th className="px-4 py-3 w-56" rowSpan={2}>Deskripsi Pencapaian (Raport)</th>
              </tr>
              <tr className="bg-slate-50 text-[10px]">
                {tps.map((tpCode: string) => (
                  <th key={tpCode} className="px-2 py-2 border-r border-gray-200 text-center">{tpCode}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white text-xs">
              {list.map((item: any, idx: number) => (
                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 border-r border-gray-100 text-center text-slate-500 bg-slate-50">{item.no || idx + 1}</td>
                  <td className="px-4 py-3 border-r border-gray-100 font-semibold text-slate-800">{item.nama}</td>
                  
                  {tps.map((tpCode: string) => (
                    <td key={tpCode} className="px-2 py-3 border-r border-gray-100 text-center font-medium text-slate-700">
                      {item.tpScores?.[tpCode] !== undefined ? item.tpScores[tpCode] : "-"}
                    </td>
                  ))}

                  <td className="px-4 py-3 border-l border-gray-100 text-center font-bold text-slate-900 bg-slate-50">{item.rerata}</td>
                  <td className="px-4 py-3 text-slate-600 leading-relaxed text-xs">{item.deskripsi}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderPresensi = (c: any) => {
    const list = c.daftarSiswa || [];
    return (
      <div className="space-y-6">
        <h4 className="font-bold text-sm text-slate-800 uppercase tracking-wide">Format Presensi & Rekap Kehadiran</h4>
        <div className="overflow-x-auto border border-gray-200 rounded-xl">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="text-xs text-slate-700 uppercase bg-slate-100 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 border-r border-gray-200 text-center w-12" rowSpan={2}>No</th>
                <th className="px-4 py-3 border-r border-gray-200 text-center w-24" rowSpan={2}>NIS</th>
                <th className="px-4 py-3 border-r border-gray-200" rowSpan={2}>Nama Siswa</th>
                <th className="px-4 py-2 border-b border-gray-200 text-center" colSpan={4}>Kehadiran</th>
                <th className="px-4 py-3 text-center w-24" rowSpan={2}>Persentase</th>
              </tr>
              <tr className="bg-slate-50 text-center font-bold text-[10px]">
                <th className="px-2 py-2 border-r border-gray-200 bg-emerald-50 text-emerald-800">Hadir (H)</th>
                <th className="px-2 py-2 border-r border-gray-200 bg-amber-50 text-amber-800">Sakit (S)</th>
                <th className="px-2 py-2 border-r border-gray-200 bg-blue-50 text-blue-800">Izin (I)</th>
                <th className="px-2 py-2 border-r border-gray-200 bg-red-50 text-red-800">Alpa (A)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white text-xs">
              {list.map((item: any, idx: number) => {
                const total = (item.h || 0) + (item.s || 0) + (item.i || 0) + (item.a || 0);
                const percent = total > 0 ? Math.round(((item.h || 0) / total) * 100) : 100;
                return (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 border-r border-gray-100 text-center text-slate-500 bg-slate-50">{item.no || idx + 1}</td>
                    <td className="px-4 py-3 border-r border-gray-100 text-center font-mono text-slate-600">{item.nis || "-"}</td>
                    <td className="px-4 py-3 border-r border-gray-100 font-semibold text-slate-800">{item.nama}</td>
                    <td className="px-2 py-3 border-r border-gray-100 text-center font-bold text-emerald-600 bg-emerald-50/10">{item.h || 0}</td>
                    <td className="px-2 py-3 border-r border-gray-100 text-center font-bold text-amber-600 bg-amber-50/10">{item.s || 0}</td>
                    <td className="px-2 py-3 border-r border-gray-100 text-center font-bold text-blue-600 bg-blue-50/10">{item.i || 0}</td>
                    <td className="px-2 py-3 border-r border-gray-100 text-center font-bold text-red-600 bg-red-50/10">{item.a || 0}</td>
                    <td className="px-4 py-3 text-center font-bold text-slate-900 bg-slate-50">{percent}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderJurnalHarian = (c: any) => {
    const list = c.daftarJurnal || [];
    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-indigo-50 to-slate-50 p-5 rounded-2xl border border-indigo-100 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shrink-0 shadow-md">
              <Activity className="w-5 h-5 text-indigo-100" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm text-indigo-950">Analisis Sentimen & Tren Refleksi Guru</h4>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                Gunakan AI untuk menilai tren emosi/sentimen mengajar Anda, mengidentifikasi kekuatan utama, dan mendeteksi aspek pedagogis yang perlu perhatian lebih lanjut.
              </p>
            </div>
          </div>
          <button
            onClick={handleAnalyzeSentiment}
            disabled={loadingSentiment}
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center justify-center gap-1.5 shrink-0 transition shadow-sm hover:shadow cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0 animate-pulse" />
            {loadingSentiment ? "Menganalisis..." : sentimentResult ? "Analisis Selesai" : "Mulai Analisis Sentimen"}
          </button>
        </div>

        {/* Sentiment Analysis Dashboard */}
        {showSentiment && (
          <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden p-5 space-y-5">
            {loadingSentiment ? (
              <div className="flex flex-col items-center justify-center py-10 space-y-3">
                <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                <p className="text-xs font-semibold text-indigo-600 animate-pulse">Mengevaluasi aspek pedagogis & sentimen refleksi mengajar Anda...</p>
              </div>
            ) : sentimentResult ? (
              <div className="space-y-6 animate-fade-in">
                {/* Score & General Sentiment Banner */}
                <div className="flex flex-col md:flex-row gap-5 items-center justify-between bg-slate-50 border border-slate-100 p-4 rounded-xl">
                  <div className="flex items-center gap-4">
                    {/* Ring score or gauge */}
                    <div className="relative w-16 h-16 flex items-center justify-center rounded-full bg-white border border-slate-100 shadow-sm shrink-0">
                      <span className="text-base font-extrabold text-indigo-950">{sentimentResult.skorSentimen}</span>
                      <span className="text-[9px] absolute -bottom-1 font-bold text-slate-400">INDEX</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Status Refleksi</span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                          sentimentResult.sentimenKeseluruhan === "Positif"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                            : sentimentResult.sentimenKeseluruhan === "Butuh Perhatian"
                            ? "bg-rose-50 text-rose-700 border-rose-100"
                            : "bg-amber-50 text-amber-700 border-amber-100"
                        }`}>
                          {sentimentResult.sentimenKeseluruhan}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed font-medium">
                        {sentimentResult.penjelasanSingkat}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Grid of Strength & Area of Attention */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="bg-emerald-50/20 border border-emerald-100/60 p-4 rounded-xl space-y-3">
                    <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs uppercase tracking-wide">
                      <ThumbsUp className="w-4 h-4 text-emerald-600" />
                      <span>Kekuatan Utama (Kekuatan Pedagogi)</span>
                    </div>
                    <ul className="space-y-2">
                      {sentimentResult.kekuatanUtama?.map((s: string, idx: number) => (
                        <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-rose-50/20 border border-rose-100/60 p-4 rounded-xl space-y-3">
                    <div className="flex items-center gap-2 text-rose-800 font-bold text-xs uppercase tracking-wide">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      <span>Aspek Perlu Perhatian & Hambatan</span>
                    </div>
                    <ul className="space-y-2">
                      {sentimentResult.aspekButuhPerhatian?.map((s: string, idx: number) => (
                        <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                          <div className="w-1.5 h-1.5 bg-rose-500 rounded-full shrink-0 mt-1.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Recommendations */}
                <div className="bg-indigo-50/30 border border-indigo-100/60 p-4 rounded-xl space-y-3">
                  <div className="flex items-center gap-2 text-indigo-950 font-extrabold text-xs uppercase tracking-wide">
                    <Brain className="w-4 h-4 text-indigo-600" />
                    <span>Rekomendasi Tindakan Pedagogis Solutif</span>
                  </div>
                  <ul className="space-y-2">
                    {sentimentResult.rekomendasiPedagogi?.map((rec: string, idx: number) => (
                      <li key={idx} className="text-xs text-indigo-900 leading-relaxed flex items-start gap-2">
                        <ArrowRight className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}
          </div>
        )}

        <h4 className="font-bold text-sm text-slate-800 uppercase tracking-wide">Daftar Log Jurnal Harian</h4>
        <div className="overflow-x-auto border border-gray-200 rounded-xl">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="text-xs text-slate-700 uppercase bg-slate-100 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 border-r border-gray-200 w-36">Hari & Tanggal</th>
                <th className="px-4 py-3 border-r border-gray-200 w-32">Elemen CP</th>
                <th className="px-4 py-3 border-r border-gray-200 w-20 text-center">Kode TP</th>
                <th className="px-6 py-3 border-r border-gray-200">Kegiatan Aktual Pembelajaran</th>
                <th className="px-4 py-3 border-r border-gray-200 w-36">Pencapaian Siswa</th>
                <th className="px-4 py-3">Hambatan & Solusi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white text-xs">
              {list.map((item: any, idx: number) => {
                const itemAnalysis = sentimentResult?.analisisPerItem?.find(
                  (a: any) => a.hariTanggal === item.hariTanggal
                );
                return (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 border-r border-gray-100 font-bold text-slate-700 bg-slate-50">
                      <div>{item.hariTanggal}</div>
                      {itemAnalysis && (
                        <div className="mt-1.5 relative group/item-sentiment inline-block">
                          <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold uppercase border cursor-help ${
                            itemAnalysis.sentimen === "Positif"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                              : itemAnalysis.sentimen === "Butuh Perhatian"
                              ? "bg-rose-50 text-rose-700 border-rose-100"
                              : "bg-slate-50 text-slate-600 border-slate-100"
                          }`}>
                            {itemAnalysis.sentimen}
                          </span>
                          <span className="absolute left-0 bottom-full mb-1 w-48 bg-slate-900 text-slate-100 font-normal normal-case text-[10px] p-2 rounded-lg shadow-xl z-50 hidden group-hover/item-sentiment:block pointer-events-none border border-slate-800 leading-normal">
                            {itemAnalysis.catatan}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 border-r border-gray-100 text-slate-600 font-medium">{item.elemen}</td>
                    <td className="px-4 py-3 border-r border-gray-100 text-center font-mono font-bold bg-slate-50 text-slate-800">{item.tpCode}</td>
                    <td className="px-6 py-3 border-r border-gray-100 text-slate-600 leading-relaxed">{item.kegiatanAktual}</td>
                    <td className="px-4 py-3 border-r border-gray-100 text-slate-600 font-medium">{item.pencapaian}</td>
                    <td className="px-4 py-3 text-slate-500">{item.hambatanSolusi || "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderSuratEdaran = (c: any) => {
    return (
      <div className="bg-white p-8 max-w-3xl mx-auto border border-slate-200 shadow-lg rounded-2xl font-sans text-slate-800 leading-relaxed text-sm">
        {/* Kop Surat */}
        <div className="text-center border-b-4 border-double border-slate-800 pb-4 mb-6">
          <h3 className="font-extrabold text-lg uppercase tracking-wider">{c.namaSekolah || "SEKOLAH DASAR NEGERI INDONESIA"}</h3>
          <p className="text-xs text-slate-500 italic mt-1">{c.alamatSekolah || "Jl. Pendidikan No. 45, Jakarta Barat, DKI Jakarta"}</p>
          <p className="text-[10px] text-slate-400 font-medium">Telp: (021) 555-0123 | Email: sdn.indonesia@sch.id</p>
        </div>

        {/* Nomor & Tanggal */}
        <div className="flex justify-between items-start mb-6 text-left">
          <div className="space-y-1 flex-1">
            <p><strong>Nomor:</strong> {c.nomorSurat || "012/SE/SDN/VII/2026"}</p>
            <p><strong>Lampiran:</strong> {c.lampiran || "-"}</p>
            <p><strong>Perihal:</strong> <span className="underline font-bold">{c.perihal || "Pemberitahuan Kegiatan Akademik"}</span></p>
          </div>
          <div className="text-right shrink-0">
            <p>{c.tempatTanggalSurat || "Jakarta, 9 Juli 2026"}</p>
          </div>
        </div>

        {/* Alamat Penerima */}
        <div className="text-left mb-6 space-y-1">
          <p>Yth. Bapak/Ibu Orang Tua / Wali Murid</p>
          <p>Kelas {c.kelas || "IV-A"}</p>
          <p>di Tempat</p>
        </div>

        {/* Salam Pembuka */}
        <p className="text-left mb-4">Dengan hormat,</p>

        {/* Pembuka Surat */}
        <p className="text-left text-justify mb-4 leading-relaxed">
          {c.pembukaSurat || "Sehubungan dengan pelaksanaan kalender akademik tahun ajaran berjalan, kami pihak sekolah ingin menyampaikan pemberitahuan mengenai agenda penting sekolah yang akan berlangsung dalam waktu dekat."}
        </p>

        {/* Agenda / Event List (The automated calendar details!) */}
        {c.daftarAgenda && c.daftarAgenda.length > 0 && (
          <div className="my-6 bg-slate-50 border border-slate-100 p-5 rounded-xl text-left">
            <h5 className="font-bold text-xs uppercase tracking-wide text-slate-700 mb-3 border-b border-slate-200 pb-1.5">Jadwal & Detail Agenda Terkait:</h5>
            <div className="space-y-3">
              {c.daftarAgenda.map((agenda: any, idx: number) => (
                <div key={idx} className="flex gap-4 items-start text-xs">
                  <div className="bg-indigo-100 text-indigo-800 font-extrabold px-3 py-1.5 rounded-lg text-center shrink-0 min-w-[100px]">
                    {agenda.tanggal}
                  </div>
                  <div>
                    <strong className="text-slate-800 block text-xs">{agenda.namaAgenda}</strong>
                    <span className="text-[11px] text-slate-500 block mt-0.5">{agenda.keterangan || "-"}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Isi Tambahan */}
        <p className="text-left text-justify mb-6 leading-relaxed">
          {c.isiSurat || "Kami menghimbau kepada seluruh orang tua untuk mendampingi putra-putrinya belajar di rumah dan mempersiapkan diri dengan baik agar seluruh kegiatan akademik dapat berjalan dengan lancar."}
        </p>

        {/* Salam Penutup */}
        <p className="text-left mb-8">
          {c.penutupSurat || "Demikian surat pemberitahuan ini kami sampaikan. Atas perhatian, dukungan, dan kerja sama Bapak/Ibu, kami ucapkan terima kasih."}
        </p>

        {/* Tanda Tangan */}
        <div className="flex justify-end pt-4">
          <div className="text-center w-56 space-y-16">
            <div>
              <p>Hormat kami,</p>
              <p className="font-bold">Kepala Sekolah</p>
            </div>
            <div className="border-t border-slate-800 pt-1.5 text-center">
              <p className="font-bold underline">{c.namaKepalaSekolah || "Dr. H. Ahmad Fauzi, M.Pd."}</p>
              <p className="text-xs text-slate-500 font-mono">NIP. {c.nipKepalaSekolah || "19750812 200212 1 002"}</p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderUndanganRapat = (c: any) => {
    return (
      <div className="bg-white p-8 max-w-3xl mx-auto border border-slate-200 shadow-lg rounded-2xl font-sans text-slate-800 leading-relaxed text-sm">
        {/* Kop Surat */}
        <div className="text-center border-b-4 border-double border-slate-800 pb-4 mb-6">
          <h3 className="font-extrabold text-lg uppercase tracking-wider">{c.namaSekolah || "SEKOLAH DASAR NEGERI INDONESIA"}</h3>
          <p className="text-xs text-slate-500 italic mt-1">{c.alamatSekolah || "Jl. Pendidikan No. 45, Jakarta Barat, DKI Jakarta"}</p>
          <p className="text-[10px] text-slate-400 font-medium">Telp: (021) 555-0123 | Email: sdn.indonesia@sch.id</p>
        </div>

        {/* Nomor & Tanggal */}
        <div className="flex justify-between items-start mb-6 text-left">
          <div className="space-y-1 flex-1">
            <p><strong>Nomor:</strong> {c.nomorSurat || "043/UND/SDN/VII/2026"}</p>
            <p><strong>Lampiran:</strong> {c.lampiran || "-"}</p>
            <p><strong>Perihal:</strong> <span className="underline font-bold">{c.perihal || "Undangan Rapat Koordinasi Dewan Guru"}</span></p>
          </div>
          <div className="text-right shrink-0">
            <p>{c.tempatTanggalSurat || "Jakarta, 9 Juli 2026"}</p>
          </div>
        </div>

        {/* Alamat Penerima */}
        <div className="text-left mb-6 space-y-1">
          <p>Yth. Bapak/Ibu Guru & Staf Tata Usaha</p>
          <p>{c.namaSekolah || "SDN Indonesia"}</p>
          <p>di Tempat</p>
        </div>

        {/* Salam Pembuka */}
        <p className="text-left mb-4">Dengan hormat,</p>

        {/* Pembuka Surat */}
        <p className="text-left text-justify mb-4 leading-relaxed">
          {c.pembukaSurat || "Dalam rangka meningkatkan koordinasi pelaksanaan kurikulum dan mempersiapkan evaluasi agenda sekolah mendatang, kami mengundang Bapak/Ibu Guru serta Staf TU untuk menghadiri rapat koordinasi yang akan dilaksanakan pada:"}
        </p>

        {/* Rencana Waktu & Tempat (Formated list or table) */}
        <div className="my-6 bg-slate-50 border border-slate-100 p-5 rounded-xl text-left space-y-3.5 text-xs max-w-md mx-auto">
          <div className="flex justify-between border-b border-slate-200 pb-2">
            <span className="font-semibold text-slate-500 w-24">Hari, Tanggal</span>
            <span className="text-slate-800 font-extrabold flex-1 text-right">{c.tanggalRapat || "Senin, 13 Juli 2026"}</span>
          </div>
          <div className="flex justify-between border-b border-slate-200 pb-2">
            <span className="font-semibold text-slate-500 w-24">Waktu</span>
            <span className="text-slate-800 font-extrabold flex-1 text-right">{c.waktuRapat || "09.00 - 12.00 WIB"}</span>
          </div>
          <div className="flex justify-between border-b border-slate-200 pb-2">
            <span className="font-semibold text-slate-500 w-24">Tempat</span>
            <span className="text-slate-800 font-extrabold flex-1 text-right">{c.tempatRapat || "Ruang Guru / Aula Sekolah"}</span>
          </div>
          <div className="flex justify-between border-b border-slate-200 pb-2">
            <span className="font-semibold text-slate-500 w-24">Agenda Utama</span>
            <span className="text-slate-800 font-extrabold flex-1 text-right">{c.agendaRapat || "Persiapan Pelaksanaan Ujian Akhir Semester"}</span>
          </div>
        </div>

        {/* Pembahasan Rapat Detail */}
        {c.detailPembahasan && c.detailPembahasan.length > 0 && (
          <div className="my-4 text-left">
            <p className="font-bold text-xs uppercase tracking-wide text-slate-600 mb-2">Pokok Pembahasan:</p>
            <ul className="list-decimal pl-5 space-y-1.5 text-xs text-slate-700">
              {c.detailPembahasan.map((pembahasan: string, idx: number) => (
                <li key={idx} className="leading-relaxed">{pembahasan}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Isi Tambahan */}
        <p className="text-left text-justify mb-6 leading-relaxed">
          {c.isiSurat || "Meningat pentingnya koordinasi perihal agenda tersebut demi kelancaran kegiatan belajar mengajar kita bersama, kami mengharapkan kehadiran Bapak/Ibu tepat pada waktu yang telah ditentukan."}
        </p>

        {/* Salam Penutup */}
        <p className="text-left mb-8">
          {c.penutupSurat || "Demikian undangan ini kami sampaikan. Atas perhatian, komitmen, dan kehadiran Bapak/Ibu, kami ucapkan terima kasih."}
        </p>

        {/* Tanda Tangan */}
        <div className="flex justify-end pt-4">
          <div className="text-center w-56 space-y-16">
            <div>
              <p>Hormat kami,</p>
              <p className="font-bold">Kepala Sekolah</p>
            </div>
            <div className="border-t border-slate-800 pt-1.5 text-center">
              <p className="font-bold underline">{c.namaKepalaSekolah || "Dr. H. Ahmad Fauzi, M.Pd."}</p>
              <p className="text-xs text-slate-500 font-mono">NIP. {c.nipKepalaSekolah || "19750812 200212 1 002"}</p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden" id="document-viewer">
      {/* Header and Actions Bar */}
      <div className="bg-slate-50 border-b border-slate-200 px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[9px] uppercase font-bold tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-xl">
            Draf Administrasi: {document.type}
          </span>
          <h2 className="font-extrabold text-lg text-slate-900 mt-2 tracking-tight">{document.title}</h2>
          <p className="text-[11px] text-slate-400">Dibuat: {new Date(document.createdAt).toLocaleString("id-ID")}</p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Smart AI Summary Button */}
          <button
            onClick={handleGenerateSummary}
            className="flex items-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3.5 py-2 rounded-xl text-xs font-bold text-indigo-700 shadow-sm transition cursor-pointer"
            title="Dapatkan ringkasan eksekutif dari asisten AI"
          >
            <Brain className="w-3.5 h-3.5 text-indigo-600" />
            Ringkasan Pintar
          </button>

          {/* High fidelity jsPDF Download */}
          <button
            onClick={handleDownloadPDF}
            className="flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3.5 py-2 rounded-xl text-xs font-bold text-emerald-700 shadow-sm transition cursor-pointer"
            title="Unduh dokumen langsung sebagai PDF berkualitas"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            Unduh PDF
          </button>

          {/* Local Word (.doc) Download */}
          <button
            onClick={handleDownloadWord}
            className="flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3.5 py-2 rounded-xl text-xs font-bold text-blue-700 shadow-sm transition cursor-pointer"
            title="Unduh dokumen langsung sebagai file Word (.doc)"
          >
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            Unduh Word
          </button>

          {/* Direct browser Printing */}
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 shadow-sm transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-indigo-600" />
            Cetak
          </button>

          {/* Edit State Toggle */}
          {isEditing ? (
            <button
              onClick={saveEdits}
              disabled={saving}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow-sm shadow-indigo-100 transition cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? "Menyimpan..." : "Simpan Draf"}
            </button>
          ) : (
            <button
              onClick={startEditing}
              className="flex items-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 shadow-sm transition cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
              Edit JSON
            </button>
          )}

          {/* Simpan sebagai Template Button */}
          {onSaveAsTemplate && (
            <button
              type="button"
              onClick={handleSaveTemplateClick}
              disabled={savingTemplate}
              className="flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3.5 py-2 rounded-xl text-xs font-bold text-amber-700 shadow-sm transition cursor-pointer"
              title="Simpan draf kustomisasi sebagai template pribadi"
            >
              <Bookmark className="w-3.5 h-3.5 text-amber-600" />
              <span>{savingTemplate ? "Menyimpan..." : "Simpan sebagai Template"}</span>
            </button>
          )}

          {/* Mode Fokus Toggle Button */}
          {onToggleFocusMode && (
            <button
              type="button"
              onClick={onToggleFocusMode}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shadow-sm transition cursor-pointer border ${
                isFocusMode 
                  ? "bg-amber-500 hover:bg-amber-600 border-amber-600 text-white" 
                  : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700"
              }`}
              title={isFocusMode ? "Keluar dari Mode Fokus (Tampilkan Sidebar)" : "Masuk ke Mode Fokus (Sembunyikan Sidebar & Header)"}
            >
              <Eye className={`w-3.5 h-3.5 ${isFocusMode ? "text-white" : "text-indigo-600"}`} />
              <span>{isFocusMode ? "Keluar Fokus" : "Mode Fokus"}</span>
            </button>
          )}

          {/* Riwayat Versi Toggle Button */}
          <button
            type="button"
            onClick={() => setShowVersionHistory(!showVersionHistory)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shadow-sm transition cursor-pointer border ${
              showVersionHistory 
                ? "bg-indigo-600 hover:bg-indigo-700 border-indigo-700 text-white" 
                : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700"
            }`}
            title="Tampilkan Riwayat Versi & Pulihkan revisi sebelumnya"
          >
            <History className="w-3.5 h-3.5" />
            <span>Riwayat Versi</span>
          </button>

          {/* Delete Option */}
          <button
            onClick={() => {
              if (confirm("Apakah Anda yakin ingin menghapus draf ini dari Cloud?")) {
                onDeleteDocument(document.id);
              }
            }}
            className="flex items-center justify-center p-2.5 bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 rounded-xl transition cursor-pointer shadow-sm"
            title="Hapus draf dari Cloud"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Google Workspace Integration Bar */}
      <div className="bg-slate-900 px-6 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 text-white border-b border-slate-800">
        <div className="flex items-center gap-2 flex-wrap">
          <Cloud className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-medium">Google Workspace Integration:</span>
          {!accessToken && (
            <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded flex items-center gap-1 font-semibold">
              <Lock className="w-2.5 h-2.5" /> Terkunci
            </span>
          )}
          {accessToken && (
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] text-slate-300">Terhubung</span>
            </div>
          )}

          {/* Drive Sync Status Indicator */}
          {document.driveUrl ? (
            <div className="flex items-center gap-1.5 bg-emerald-950/80 border border-emerald-800/80 px-2.5 py-0.5 rounded-full text-[10px] text-emerald-300 font-semibold shadow-inner">
              <span className="h-1 w-1 rounded-full bg-emerald-400 animate-pulse" />
              <span>Tersinkron ({document.driveSyncedAt ? new Date(document.driveSyncedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : "Baru saja"})</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 px-2.5 py-0.5 rounded-full text-[10px] text-slate-400 font-medium">
              <span className="h-1 w-1 rounded-full bg-slate-500" />
              <span>Belum disinkronkan</span>
            </div>
          )}

          {/* Direct Button to open in Google Docs */}
          {document.driveUrl && (
            <a
              href={document.driveUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-0.5 rounded-full text-[10px] font-bold transition cursor-pointer shadow-sm ml-1"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Buka di Google Docs</span>
            </a>
          )}
        </div>

        {accessToken ? (
          <div className="flex flex-wrap items-center gap-2">
            {/* Contextual export selectors */}
            {(document.type === DocumentType.MODUL_AJAR || document.type === DocumentType.KKTP) && (
              <button
                onClick={handleExportToDocs}
                disabled={exporting !== null}
                className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 px-2.5 py-1 rounded text-xs font-semibold transition cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-blue-400" />
                {exporting === "docs" ? "Mengekspor..." : "Ke Google Docs"}
              </button>
            )}

            {(document.type === DocumentType.ANALISIS_CP || 
              document.type === DocumentType.PROTA || 
              document.type === DocumentType.PROSEM ||
              document.type === DocumentType.BUKU_NILAI ||
              document.type === DocumentType.PRESENSI) && (
              <button
                onClick={handleExportToSheets}
                disabled={exporting !== null}
                className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 px-2.5 py-1 rounded text-xs font-semibold transition cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                {exporting === "sheets" ? "Mengekspor..." : "Ke Google Sheets"}
              </button>
            )}

            {document.type === DocumentType.JADWAL_AJAR && (
              <>
                <button
                  onClick={handleExportToSheets}
                  disabled={exporting !== null}
                  className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 px-2.5 py-1 rounded text-xs font-semibold transition cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                  Ke Sheets
                </button>
                <button
                  onClick={handleExportToCalendar}
                  disabled={exporting !== null}
                  className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 px-2.5 py-1 rounded text-xs font-semibold transition cursor-pointer"
                >
                  <CalendarIcon className="w-3.5 h-3.5 text-amber-400" />
                  {exporting === "calendar" ? "Menjadwalkan..." : "Jadwalkan di Kalender"}
                </button>
              </>
            )}

            {/* High-fidelity Docx Export directly to Google Drive */}
            <button
              onClick={handleExportDocxToDrive}
              disabled={exporting !== null}
              className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 px-2.5 py-1 rounded text-xs font-semibold transition cursor-pointer"
              title="Ekspor draf ini ke Google Drive sebagai file .docx agar dapat diedit sinkron di Google Docs"
            >
              <FileText className="w-3.5 h-3.5 text-blue-400" />
              <span>{exporting === "docx" ? "Mengekspor..." : "Ekspor DOCX ke Drive"}</span>
            </button>

            {/* Always available Drive backup */}
            <button
              onClick={handleBackupToDrive}
              disabled={exporting !== null}
              className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 px-2.5 py-1 rounded text-xs font-semibold transition cursor-pointer"
            >
              <Cloud className="w-3.5 h-3.5 text-indigo-400" />
              {exporting === "drive" ? "Mengunggah..." : "Backup ke Drive"}
            </button>
          </div>
        ) : (
          <button
            onClick={onGoogleSignIn}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            Hubungkan ke Google Workspace
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Success Notifications & Export Links */}
      {successMsg && (
        <div className="bg-emerald-50 border-b border-emerald-100 px-6 py-2.5 flex items-center justify-between text-xs text-emerald-800 animate-fadeIn">
          <span className="font-medium flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            {successMsg}
          </span>
          {exportUrl && (
            <a
              href={exportUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-emerald-700 hover:text-emerald-950 font-bold hover:underline"
            >
              Buka File Sekarang
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )}

      {/* Version History Collapsible Section */}
      {showVersionHistory && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="bg-slate-50 border-b border-slate-200 px-6 py-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200/60 pb-3">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-indigo-600" />
              <div>
                <h3 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">Riwayat Versi Dokumen</h3>
                <p className="text-[10px] text-slate-500">Lihat perubahan dan pulihkan draf sebelumnya jika diperlukan.</p>
              </div>
            </div>
            <button
              onClick={() => setShowVersionHistory(false)}
              className="text-slate-400 hover:text-slate-600 text-xs font-bold"
            >
              Tutup
            </button>
          </div>

          {(!document.versions || document.versions.length === 0) ? (
            <div className="text-center py-6 text-slate-400 text-xs italic">
              Belum ada riwayat versi tersimpan. Riwayat versi akan otomatis tercatat setiap kali Anda mengedit dan menyimpan perubahan draf.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-60 overflow-y-auto pr-1">
              {document.versions.map((ver, index) => (
                <div 
                  key={ver.id} 
                  className="bg-white border border-slate-200/80 p-4 rounded-2xl shadow-sm hover:shadow transition-all duration-200 flex flex-col justify-between gap-3 relative overflow-hidden"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-indigo-700">
                      <History className="w-3.5 h-3.5 shrink-0" />
                      <span className="text-[10px] bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-full font-bold">
                        Versi #{document.versions!.length - index}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-800 pt-1">
                      {new Date(ver.timestamp).toLocaleString("id-ID", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit"
                      })}
                    </p>
                    <p className="text-[10px] text-slate-500 italic leading-snug">
                      {ver.note || "Perubahan draf manual"}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100 mt-1">
                    <button
                      onClick={() => handleRestoreVersion(ver)}
                      className="w-full text-center py-1.5 bg-slate-50 hover:bg-indigo-600 hover:text-white border border-slate-200 hover:border-indigo-600 rounded-lg text-[10px] font-bold text-slate-700 transition cursor-pointer"
                    >
                      Pulihkan Versi Ini
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* Main Screen Draft Content */}
      <div className="p-6 overflow-auto max-h-[700px] print:max-h-none print:p-0">
        {/* Smart Summary Expanded View */}
        {showSummary && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="mb-6 bg-gradient-to-br from-indigo-50 via-slate-50 to-emerald-50 border border-indigo-100 rounded-3xl p-5 shadow-sm space-y-4 no-print"
            id="smart-summary-box"
          >
            <div className="flex items-center justify-between border-b border-indigo-100/50 pb-3">
              <div className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-indigo-600 animate-pulse" />
                <div>
                  <h3 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider">Ringkasan Pintar (AI Executive Summary)</h3>
                  <p className="text-[10px] text-slate-500">Poin penting & rekomendasi praktis implementasi kurikulum.</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {summary && (
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(summary);
                      triggerNotification("Ringkasan disalin ke papan klip!");
                    }}
                    className="text-[10px] bg-white hover:bg-slate-50 border border-slate-200 text-indigo-600 px-2.5 py-1.5 rounded-xl font-bold shadow-sm transition cursor-pointer"
                  >
                    Salin
                  </button>
                )}
                <button
                  onClick={() => setShowSummary(false)}
                  className="text-slate-400 hover:text-slate-600 text-xs font-bold px-2 py-1"
                >
                  Tutup
                </button>
              </div>
            </div>

            {loadingSummary ? (
              <div className="py-6 flex flex-col items-center justify-center space-y-2">
                <Sparkles className="w-5 h-5 text-indigo-600 animate-spin" />
                <span className="text-xs text-slate-500 font-semibold animate-pulse">Asisten AI sedang memetakan kurikulum...</span>
              </div>
            ) : (
              <div className="space-y-2 text-slate-700">
                {formatMarkdown(summary || "")}
              </div>
            )}
          </motion.div>
        )}

        {isEditing ? (
          <div className="space-y-3">
            <span className="text-xs text-slate-400 font-mono">Format JSON Draft:</span>
            <textarea
              className="w-full h-96 border border-slate-200 rounded-2xl p-4 font-mono text-xs leading-relaxed focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none bg-slate-50/50"
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 text-xs font-bold border border-slate-200 text-slate-500 rounded-xl hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={saveEdits}
                disabled={saving}
                className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm cursor-pointer"
              >
                {saving ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </div>
        ) : (
          <div className="print:block">
            {renderDocumentContent()}
          </div>
        )}
      </div>

      {/* Standard Bottom Disclaimer mandated by specifications */}
      <div className="bg-slate-50 border-t border-gray-100 px-6 py-3 flex items-center gap-2 text-slate-500 text-[11px]">
        <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
        <p className="italic">
          <strong>Catatan Asisten AI:</strong> Draf hasil AI — mohon direview guru terlebih dahulu sebelum digunakan untuk kebutuhan resmi sekolah.
        </p>
      </div>
    </div>
  );
}
