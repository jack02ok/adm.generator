import React, { useState, useEffect } from "react";
import { SessionContext, LearningObjective, GeneratedDocument, DocumentType } from "../types";
import { 
  Sparkles, 
  Brain, 
  HelpCircle, 
  BookOpen, 
  FileText, 
  AlertCircle, 
  RefreshCw, 
  Check, 
  Copy, 
  Download, 
  Save, 
  Eye, 
  EyeOff, 
  Scale, 
  ChevronDown, 
  ChevronUp, 
  CheckCircle2, 
  GraduationCap, 
  Bookmark,
  Printer
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { jsPDF } from "jspdf";

interface GeneratorSoalMateriProps {
  context: SessionContext;
  analyzedTPs: LearningObjective[];
  historyDocs: GeneratedDocument[];
  onSaveGeneratedDocument: (type: DocumentType, title: string, content: any) => Promise<void>;
  onNavigateTab: (tab: string) => void;
}

type ModeType = "SOAL" | "MATERI";
type ReferenceType = "TP" | "MODUL" | "KUSTOM";

export default function GeneratorSoalMateri({
  context,
  analyzedTPs,
  historyDocs,
  onSaveGeneratedDocument,
  onNavigateTab
}: GeneratorSoalMateriProps) {
  // Current mode
  const [activeMode, setActiveMode] = useState<ModeType>("SOAL");
  const [referenceType, setReferenceType] = useState<ReferenceType>("TP");

  // Selection states
  const [selectedTPCode, setSelectedTPCode] = useState("");
  const [selectedModulId, setSelectedModulId] = useState("");
  
  // Custom topic states (when ReferenceType is KUSTOM)
  const [customSubject, setCustomSubject] = useState(context.cp.mapel || "Pancasila");
  const [customGrade, setCustomGrade] = useState(context.guru.kelas || "Kelas 4");
  const [customTopic, setCustomTopic] = useState("");

  // Question Options
  const [questionType, setQuestionType] = useState<string>("pilihan-ganda");
  const [cognitiveLevel, setCognitiveLevel] = useState<string>("campuran");
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [difficultyStyle, setDifficultyStyle] = useState<string>("ramah-sd");

  // Teaching Material Options
  const [materialStyle, setMaterialStyle] = useState<string>("ringkasan");
  const [explanationType, setExplanationType] = useState<string>("visual-analogi");

  // Generation status
  const [generating, setGenerating] = useState(false);
  const [generationTipIndex, setGenerationTipIndex] = useState(0);

  // Result States
  const [generatedSoal, setGeneratedSoal] = useState<any>(null);
  const [generatedMateri, setGeneratedMateri] = useState<any>(null);

  const [draftRestored, setDraftRestored] = useState(false);

  // Load draft on mount
  useEffect(() => {
    const savedDraft = localStorage.getItem("autodraft_soal_materi");
    if (savedDraft) {
      try {
        const parsed = JSON.parse(savedDraft);
        if (parsed.activeMode) setActiveMode(parsed.activeMode);
        if (parsed.referenceType) setReferenceType(parsed.referenceType);
        if (parsed.selectedTPCode) setSelectedTPCode(parsed.selectedTPCode);
        if (parsed.selectedModulId) setSelectedModulId(parsed.selectedModulId);
        if (parsed.customSubject) setCustomSubject(parsed.customSubject);
        if (parsed.customGrade) setCustomGrade(parsed.customGrade);
        if (parsed.customTopic) setCustomTopic(parsed.customTopic);
        if (parsed.questionType) setQuestionType(parsed.questionType);
        if (parsed.cognitiveLevel) setCognitiveLevel(parsed.cognitiveLevel);
        if (parsed.questionCount) setQuestionCount(parsed.questionCount);
        if (parsed.difficultyStyle) setDifficultyStyle(parsed.difficultyStyle);
        if (parsed.materialStyle) setMaterialStyle(parsed.materialStyle);
        if (parsed.explanationType) setExplanationType(parsed.explanationType);
        if (parsed.generatedSoal) setGeneratedSoal(parsed.generatedSoal);
        if (parsed.generatedMateri) setGeneratedMateri(parsed.generatedMateri);

        setDraftRestored(true);
        setTimeout(() => setDraftRestored(false), 6000);
      } catch (e) {
        console.error("Gagal memulihkan draf generator soal & materi:", e);
      }
    }
  }, []);

  // Save auto-draft every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (customTopic || generatedSoal || generatedMateri || selectedTPCode) {
        const draftData = {
          activeMode,
          referenceType,
          selectedTPCode,
          selectedModulId,
          customSubject,
          customGrade,
          customTopic,
          questionType,
          cognitiveLevel,
          questionCount,
          difficultyStyle,
          materialStyle,
          explanationType,
          generatedSoal,
          generatedMateri,
        };
        localStorage.setItem("autodraft_soal_materi", JSON.stringify(draftData));

        window.dispatchEvent(new CustomEvent("autodraft-saved", {
          detail: { 
            type: activeMode === "SOAL" ? "Generator Soal Latihan" : "Generator Bahan Ajar", 
            timestamp: new Date().toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit', second: '2-digit' }) 
          }
        }));
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [
    activeMode, referenceType, selectedTPCode, selectedModulId,
    customSubject, customGrade, customTopic, questionType, cognitiveLevel,
    questionCount, difficultyStyle, materialStyle, explanationType,
    generatedSoal, generatedMateri
  ]);

  // Interactivity states
  const [visibleAnswers, setVisibleAnswers] = useState<{ [key: number]: boolean }>({});
  const [showAllAnswers, setShowAllAnswers] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Filter Modul Ajar from history
  const modulAjarList = historyDocs.filter(doc => doc.type === DocumentType.MODUL_AJAR);

  // Sync default selection
  useEffect(() => {
    if (analyzedTPs.length > 0 && !selectedTPCode) {
      setSelectedTPCode(analyzedTPs[0].kode);
    }
  }, [analyzedTPs, selectedTPCode]);

  useEffect(() => {
    if (modulAjarList.length > 0 && !selectedModulId) {
      setSelectedModulId(modulAjarList[0].id);
    }
  }, [modulAjarList, selectedModulId]);

  // Loading Screen Tips Cycle
  const generationTips = [
    "Prinsip Deep Learning: Memahami mendalam lebih bernilai daripada menghafal fakta di permukaan.",
    "Taksonomi Bloom Terkini: Level kognitif HOTS (C4-C6) melatih murid menganalisis, mengevaluasi, dan mencipta.",
    "Gunakan cerita kontekstual dan analogi sehari-hari murid agar konsep abstrak terasa dekat dan nyata.",
    "Pilihan ganda berkualitas harus memiliki pengecoh (distractor) yang logis dan mencerminkan miskonsepsi umum murid.",
    "Memberikan rubrik singkat di akhir pengerjaan soal esai membantu murid merefleksikan kualitas jawaban mereka secara mandiri."
  ];

  useEffect(() => {
    let interval: any;
    if (generating) {
      interval = setInterval(() => {
        setGenerationTipIndex(prev => (prev + 1) % generationTips.length);
      }, 4000);
    }
    return () => clearInterval(interval);
  }, [generating]);

  // Handle Question Generation
  const handleGenerateQuestions = async () => {
    setGenerating(true);
    setGeneratedSoal(null);
    setShowAllAnswers(false);
    setVisibleAnswers({});

    try {
      // Build references details
      let referenceDetails = "";
      let topicTitle = "";

      if (referenceType === "TP") {
        const tp = analyzedTPs.find(t => t.kode === selectedTPCode);
        if (!tp) {
          alert("Silakan pilih Tujuan Pembelajaran terlebih dahulu.");
          setGenerating(false);
          return;
        }
        topicTitle = `TP ${tp.kode}: ${tp.rumusan}`;
        referenceDetails = `Materi mengacu pada Tujuan Pembelajaran berikut:\n- Kode: ${tp.kode}\n- Elemen: ${tp.elemen}\n- Rumusan: ${tp.rumusan}`;
      } else if (referenceType === "MODUL") {
        const modul = modulAjarList.find(m => m.id === selectedModulId);
        if (!modul) {
          alert("Silakan pilih atau buat Modul Ajar di tab 'Modul Ajar (RPP)' terlebih dahulu.");
          setGenerating(false);
          return;
        }
        topicTitle = modul.title;
        referenceDetails = `Materi didasarkan sepenuhnya pada Modul Ajar berikut:\n${JSON.stringify(modul.content, null, 2)}`;
      } else {
        if (!customTopic.trim()) {
          alert("Silakan masukkan tema atau materi pelajaran kustom.");
          setGenerating(false);
          return;
        }
        topicTitle = customTopic;
        referenceDetails = `Mata Pelajaran: ${customSubject}\nKelas: ${customGrade}\nTopik: ${customTopic}`;
      }

      const systemInstruction = `Anda adalah seorang pakar penyusun asesmen formatif Kurikulum Merdeka di Indonesia. 
Tugas Anda adalah menyusun lembar soal latihan yang berkualitas tinggi, adaptif, kreatif, dan menyenangkan untuk murid SD kelas ${context.guru.kelas || "IV"}.
Gaya soal harus relevan dengan tingkat kesulitan yang dipilih: "${difficultyStyle}".
Level Kognitif harus mencerminkan pilihan: "${cognitiveLevel}".
Format output harus HANYA berupa JSON valid sesuai skema berikut tanpa tambahan markdown \`\`\`json atau tulisan penjelas lainnya:
{
  "judul": "Lembar Soal Latihan: ...",
  "materi": "...",
  "levelKognitif": "...",
  "soalList": [
    {
      "nomor": 1,
      "pertanyaan": "Pertanyaan soal...",
      "tipe": "Pilihan Ganda", // atau Isian Singkat, Esai, Menjodohkan, Benar / Salah
      "pilihan": ["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D"], // Berikan HANYA jika tipenya 'Pilihan Ganda' atau 'Menjodohkan'/'Benar / Salah'
      "kunciJawaban": "Kunci jawaban / jawaban benar...",
      "pembahasan": "Penjelasan pedagogis dan pembahasan mengapa jawaban tersebut benar dengan bahasa ramah anak..."
    }
  ]
}`;

      const prompt = `Buatlah daftar soal latihan berkualitas dengan rincian berikut:
- Tipe Soal: ${questionType} (jika Pilihan Ganda berikan 4 opsi A, B, C, D)
- Level Kognitif: ${cognitiveLevel}
- Jumlah Soal: ${questionCount} soal
- Gaya Bahasa: ${difficultyStyle === "ramah-sd" ? "Bahasa ramah anak SD, hangat, kontekstual" : "Formal, analitis, logis"}

Detail Materi Referensi:
${referenceDetails}

Mata Pelajaran: ${context.cp.mapel || customSubject}
Fase/Kelas: ${context.cp.fase || "Fase B"} / ${context.guru.kelas || customGrade}
Karakteristik Siswa: ${context.karakteristikSiswa || "Siswa menyukai cerita, aktivitas kontekstual, dan belajar visual."}
`;

      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          systemInstruction,
          responseMimeType: "application/json"
        })
      });

      if (!response.ok) {
        throw new Error("Gagal memperoleh respon AI.");
      }

      const resData = await response.json();
      const parsedText = resData.text;
      const parsedJSON = JSON.parse(parsedText);

      setGeneratedSoal({
        ...parsedJSON,
        referenceSource: { type: referenceType, name: topicTitle }
      });
      setActiveMode("SOAL");
    } catch (error: any) {
      console.error(error);
      alert(`Gagal membuat soal latihan: ${error.message || "Pastikan format input sesuai."}`);
    } finally {
      setGenerating(false);
    }
  };

  // Handle Teaching Material Generation
  const handleGenerateMaterial = async () => {
    setGenerating(true);
    setGeneratedMateri(null);

    try {
      // Build references details
      let referenceDetails = "";
      let topicTitle = "";

      if (referenceType === "TP") {
        const tp = analyzedTPs.find(t => t.kode === selectedTPCode);
        if (!tp) {
          alert("Silakan pilih Tujuan Pembelajaran terlebih dahulu.");
          setGenerating(false);
          return;
        }
        topicTitle = `TP ${tp.kode}: ${tp.rumusan}`;
        referenceDetails = `Materi mengacu pada Tujuan Pembelajaran berikut:\n- Kode: ${tp.kode}\n- Elemen: ${tp.elemen}\n- Rumusan: ${tp.rumusan}`;
      } else if (referenceType === "MODUL") {
        const modul = modulAjarList.find(m => m.id === selectedModulId);
        if (!modul) {
          alert("Silakan pilih atau buat Modul Ajar di tab 'Modul Ajar (RPP)' terlebih dahulu.");
          setGenerating(false);
          return;
        }
        topicTitle = modul.title;
        referenceDetails = `Materi didasarkan sepenuhnya pada Modul Ajar berikut:\n${JSON.stringify(modul.content, null, 2)}`;
      } else {
        if (!customTopic.trim()) {
          alert("Silakan masukkan tema atau materi pelajaran kustom.");
          setGenerating(false);
          return;
        }
        topicTitle = customTopic;
        referenceDetails = `Mata Pelajaran: ${customSubject}\nKelas: ${customGrade}\nTopik: ${customTopic}`;
      }

      const systemInstruction = `Anda adalah asisten kurikulum ahli dan penulis materi ajar Kurikulum Merdeka yang inspiratif.
Tugas Anda adalah menulis draf Materi Ajar (Bahan Bacaan Guru dan Siswa) yang interaktif, mendalam, dan menarik.
Materi ajar harus mencakup pemahaman bermakna, analogi kontekstual sehari-hari, dan glosarium kosakata penting.
Format output harus HANYA berupa JSON valid sesuai skema berikut tanpa tambahan markdown \`\`\`json atau tulisan lainnya:
{
  "judul": "Bahan Ajar: ...",
  "pengantar": "Pengantar materi yang menyenangkan untuk murid...",
  "analogiKontekstual": "Sebuah analogi atau cerita pendek sehari-hari yang memudahkan pemahaman konsep...",
  "subBab": [
    {
      "judulSub": "Sub Topik 1...",
      "konten": "Penjelasan terperinci yang mudah dipahami..."
    },
    {
      "judulSub": "Sub Topik 2...",
      "konten": "Penjelasan terperinci selanjutnya..."
    }
  ],
  "ringkasan": "Poin-poin kesimpulan penting dari materi ini...",
  "glosarium": [
    { "kata": "Kosakata 1", "arti": "Artinya dalam istilah sederhana anak..." }
  ],
  "aktivitasPembelajaran": "Instruksi aktivitas interaktif mandiri kelas/rumah (misal eksperimen kecil, refleksi)..."
}`;

      const prompt = `Buatlah draf Bahan Materi Ajar pembelajaran dengan format:
- Format Penyajian: ${materialStyle} (misalnya ringkasan interaktif, cerita kontekstual, dsb)
- Gaya Penjelasan: ${explanationType} (misalnya visual & analogi)

Detail Materi Referensi:
${referenceDetails}

Mata Pelajaran: ${context.cp.mapel || customSubject}
Fase/Kelas: ${context.cp.fase || "Fase B"} / ${context.guru.kelas || customGrade}
Karakteristik Siswa: ${context.karakteristikSiswa || "Siswa menyukai cerita, aktivitas kontekstual, dan belajar visual."}
`;

      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          systemInstruction,
          responseMimeType: "application/json"
        })
      });

      if (!response.ok) {
        throw new Error("Gagal memperoleh respon AI.");
      }

      const resData = await response.json();
      const parsedText = resData.text;
      const parsedJSON = JSON.parse(parsedText);

      setGeneratedMateri({
        ...parsedJSON,
        referenceSource: { type: referenceType, name: topicTitle }
      });
      setActiveMode("MATERI");
    } catch (error: any) {
      console.error(error);
      alert(`Gagal membuat materi ajar: ${error.message || "Pastikan format input sesuai."}`);
    } finally {
      setGenerating(false);
    }
  };

  // Helper copy to clipboard
  const handleCopyToClipboard = (text: string, indexKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(indexKey);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Save document to history Docs
  const handleSaveDocToHistory = async () => {
    if (isSaving) return;
    setIsSaving(true);

    try {
      if (activeMode === "SOAL" && generatedSoal) {
        const title = generatedSoal.judul || `Lembar Soal: ${generatedSoal.materi || "Latihan"}`;
        await onSaveGeneratedDocument(DocumentType.SOAL_LATIHAN, title, generatedSoal);
      } else if (activeMode === "MATERI" && generatedMateri) {
        const title = generatedMateri.judul || `Materi Ajar: ${generatedMateri.judul || "Topik"}`;
        await onSaveGeneratedDocument(DocumentType.MATERI_AJAR, title, generatedMateri);
      }
    } catch (err) {
      console.error(err);
      alert("Gagal mengarsipkan dokumen.");
    } finally {
      setIsSaving(false);
    }
  };

  // High fidelity PDF Download
  const downloadAsPDF = () => {
    const doc = new jsPDF();
    const isSoal = activeMode === "SOAL";
    const data = isSoal ? generatedSoal : generatedMateri;
    if (!data) return;

    doc.setProperties({
      title: data.judul,
      subject: isSoal ? "Soal Latihan Kurikulum Merdeka" : "Bahan Ajar Pembelajaran",
      author: context.guru.nama || "Guru SD",
      creator: "Guru Admin AI"
    });

    let y = 15;
    const margin = 15;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const contentWidth = pageWidth - 2 * margin;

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

    const drawLineSeparator = () => {
      if (y + 10 > pageHeight - 15) {
        doc.addPage();
        y = 15;
      }
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y, pageWidth - margin, y);
      y += 8;
    };

    // Header kop
    doc.setFillColor(248, 250, 252);
    doc.rect(margin, y, contentWidth, 30, "F");
    doc.setDrawColor(79, 70, 229);
    doc.setLineWidth(1);
    doc.line(margin, y, margin, y + 30);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(79, 70, 229);
    doc.text((data.judul || "").toUpperCase(), margin + 5, y + 10);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Tipe Dokumen: ${isSoal ? "Asesmen Formatif" : "Materi Ajar"} | SD Kurikulum Merdeka`, margin + 5, y + 18);
    doc.text(`Sekolah: ${context.sekolah.nama || "-"} | Guru: ${context.guru.nama || "-"} | Kelas: ${context.guru.kelas || "-"}`, margin + 5, y + 24);

    y += 38;

    if (isSoal) {
      writeLine(`Fokus Pembelajaran: ${data.materi || "-"}`, 11, "bold", [15, 23, 42], 7);
      writeLine(`Level Asesmen: ${data.levelKognitif || "Campuran"}`, 10, "italic", [100, 116, 139], 8);
      drawLineSeparator();

      (data.soalList || []).forEach((item: any, idx: number) => {
        writeLine(`${item.nomor || idx + 1}. [${item.tipe || "Asesmen"}] ${item.pertanyaan}`, 10, "bold", [15, 23, 42], 6);
        
        if (item.pilihan && item.pilihan.length > 0) {
          item.pilihan.forEach((p: string, pIdx: number) => {
            const letter = String.fromCharCode(65 + pIdx); // A, B, C, D
            writeLine(`   ${letter}. ${p}`, 9.5, "normal", [51, 65, 85], 5);
          });
        }
        
        y += 3;
        writeLine(`   * Kunci Jawaban: ${item.kunciJawaban}`, 9, "bold", [16, 185, 129], 5);
        writeLine(`   * Pembahasan: ${item.pembahasan}`, 8.5, "normal", [100, 116, 139], 5);
        y += 5;
      });
    } else {
      writeLine(`Bahan Pengantar:`, 11, "bold", [79, 70, 229], 7);
      writeLine(data.pengantar || "", 10, "normal", [15, 23, 42], 6);
      y += 3;

      if (data.analogiKontekstual) {
        writeLine(`Cerita Kontekstual & Analogi:`, 11, "bold", [245, 158, 11], 7);
        writeLine(data.analogiKontekstual, 9.5, "italic", [71, 85, 105], 6);
        y += 4;
      }

      drawLineSeparator();

      (data.subBab || []).forEach((sub: any) => {
        writeLine(sub.judulSub || "", 11, "bold", [15, 23, 42], 7);
        writeLine(sub.konten || "", 9.5, "normal", [51, 65, 85], 5.5);
        y += 4;
      });

      drawLineSeparator();

      if (data.ringkasan) {
        writeLine(`Ringkasan Kunci Pembelajaran:`, 11, "bold", [16, 185, 129], 7);
        writeLine(data.ringkasan, 9.5, "normal", [51, 65, 85], 5.5);
        y += 4;
      }

      if (data.glosarium && data.glosarium.length > 0) {
        writeLine(`Glosarium Istilah:`, 11, "bold", [15, 23, 42], 7);
        data.glosarium.forEach((g: any) => {
          writeLine(`- ${g.kata}: ${g.arti}`, 9, "normal", [71, 85, 105], 5);
        });
        y += 4;
      }

      if (data.aktivitasPembelajaran) {
        drawLineSeparator();
        writeLine(`Aktivitas Eksperimen / Pembelajaran Mandiri:`, 11, "bold", [79, 70, 229], 7);
        writeLine(data.aktivitasPembelajaran, 9.5, "normal", [51, 65, 85], 5.5);
      }
    }

    doc.save(`${data.judul || "dokumen_generator"}.pdf`);
  };

  // Convert Soal List to plain text string for copy
  const getSoalPlainText = () => {
    if (!generatedSoal) return "";
    let str = `${generatedSoal.judul}\n`;
    str += `Materi: ${generatedSoal.materi}\n`;
    str += `Level Kognitif: ${generatedSoal.levelKognitif}\n`;
    str += `==========================================\n\n`;

    (generatedSoal.soalList || []).forEach((item: any) => {
      str += `${item.nomor}. ${item.pertanyaan}\n`;
      if (item.pilihan && item.pilihan.length > 0) {
        item.pilihan.forEach((p: string, pIdx: number) => {
          str += `   ${String.fromCharCode(65 + pIdx)}. ${p}\n`;
        });
      }
      str += `Kunci Jawaban: ${item.kunciJawaban}\n`;
      str += `Pembahasan: ${item.pembahasan}\n\n`;
    });
    return str;
  };

  // Convert Materi to plain text string for copy
  const getMateriPlainText = () => {
    if (!generatedMateri) return "";
    let str = `${generatedMateri.judul}\n`;
    str += `==========================================\n\n`;
    str += `Pengantar:\n${generatedMateri.pengantar}\n\n`;
    if (generatedMateri.analogiKontekstual) {
      str += `Cerita Analogi:\n${generatedMateri.analogiKontekstual}\n\n`;
    }
    (generatedMateri.subBab || []).forEach((sub: any) => {
      str += `### ${sub.judulSub}\n${sub.konten}\n\n`;
    });
    if (generatedMateri.ringkasan) {
      str += `### Ringkasan:\n${generatedMateri.ringkasan}\n\n`;
    }
    if (generatedMateri.glosarium && generatedMateri.glosarium.length > 0) {
      str += `Glosarium:\n`;
      generatedMateri.glosarium.forEach((g: any) => {
        str += `- ${g.kata}: ${g.arti}\n`;
      });
      str += `\n`;
    }
    if (generatedMateri.aktivitasPembelajaran) {
      str += `Aktivitas Pembelajaran:\n${generatedMateri.aktivitasPembelajaran}\n`;
    }
    return str;
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6" id="generator-soal-materi-root">
      
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-2xl shadow-sm">
            <Brain className="w-5.5 h-5.5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              Generator Soal & Materi Pembelajaran
              <span className="bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-400 text-[10px] font-black uppercase px-2 py-0.5 rounded-md">AI POWERED</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Buat draf asesmen latihan soal kognitif dan bahan ajar terstruktur yang menyesuaikan dengan Modul Ajar kurikulum Anda secara otomatis.
            </p>
          </div>
        </div>
      </div>

      {draftRestored && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 p-4 rounded-2xl flex items-center gap-3 text-emerald-800 dark:text-emerald-300 text-xs font-semibold"
        >
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Sistem Auto-Drafting: Draf serta hasil generator soal dan materi ajar Anda telah dipulihkan otomatis dari penyimpanan lokal.</span>
        </motion.div>
      )}

      {/* Main Container Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Side: Setup Parameters */}
        <div className="lg:col-span-5 space-y-5 bg-slate-50/50 dark:bg-slate-800/20 border border-slate-100 dark:border-slate-800/60 p-5 rounded-2xl">
          
          <div className="space-y-1.5">
            <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 block">1. Pilih Sumber Rujukan Pembelajaran</label>
            
            {/* Source selector buttons */}
            <div className="grid grid-cols-3 gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              <button
                onClick={() => setReferenceType("TP")}
                className={`py-2 px-1 text-center rounded-lg text-[10px] font-bold transition cursor-pointer ${
                  referenceType === "TP" 
                    ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-xs" 
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                Tujuan Pembelajaran (TP)
              </button>
              <button
                onClick={() => setReferenceType("MODUL")}
                className={`py-2 px-1 text-center rounded-lg text-[10px] font-bold transition cursor-pointer ${
                  referenceType === "MODUL" 
                    ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-xs" 
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                Modul Ajar (RPP)
              </button>
              <button
                onClick={() => setReferenceType("KUSTOM")}
                className={`py-2 px-1 text-center rounded-lg text-[10px] font-bold transition cursor-pointer ${
                  referenceType === "KUSTOM" 
                    ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-xs" 
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                Topik Kustom
              </button>
            </div>

            {/* Reference dropdown / input list */}
            <div className="pt-2">
              {referenceType === "TP" && (
                <div className="space-y-1.5">
                  {analyzedTPs.length === 0 ? (
                    <div className="bg-amber-50/50 dark:bg-amber-950/10 border border-amber-200/50 p-3 rounded-xl text-center space-y-1">
                      <AlertCircle className="w-5 h-5 text-amber-500 mx-auto" />
                      <p className="text-[11px] text-amber-800 font-bold">Belum Ada TP Teranalisis</p>
                      <p className="text-[10px] text-slate-500">Mata Pelajaran harus dianalisis terlebih dahulu di tab 'Analisis CP & TP'.</p>
                    </div>
                  ) : (
                    <select
                      value={selectedTPCode}
                      onChange={(e) => setSelectedTPCode(e.target.value)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
                    >
                      {analyzedTPs.map((tp) => (
                        <option key={tp.kode} value={tp.kode}>
                          [{tp.kode}] {tp.rumusan.substring(0, 60)}...
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {referenceType === "MODUL" && (
                <div className="space-y-1.5">
                  {modulAjarList.length === 0 ? (
                    <div className="bg-indigo-50/50 dark:bg-indigo-950/10 border border-indigo-200/50 p-4 rounded-xl text-center space-y-2">
                      <BookOpen className="w-6 h-6 text-indigo-500 mx-auto" />
                      <p className="text-[11px] text-indigo-900 font-bold dark:text-indigo-400">Belum Ada Modul Ajar Tersimpan</p>
                      <p className="text-[10px] text-slate-500 leading-relaxed">
                        Anda harus membuat Modul Ajar terlebih dahulu di tab "Modul Ajar" agar AI dapat mensinkronisasikan soal/bahan ajar secara spesifik dan presisi.
                      </p>
                    </div>
                  ) : (
                    <select
                      value={selectedModulId}
                      onChange={(e) => setSelectedModulId(e.target.value)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
                    >
                      {modulAjarList.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {referenceType === "KUSTOM" && (
                <div className="space-y-3 p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700/60">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 block mb-1">Mata Pelajaran</label>
                      <input
                        type="text"
                        value={customSubject}
                        onChange={(e) => setCustomSubject(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Misal: IPA"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 block mb-1">Fase / Kelas</label>
                      <input
                        type="text"
                        value={customGrade}
                        onChange={(e) => setCustomGrade(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Misal: Kelas 4"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">Nama Topik Pembelajaran / Materi</label>
                    <textarea
                      value={customTopic}
                      onChange={(e) => setCustomTopic(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500 h-16 resize-none"
                      placeholder="Contoh: Siklus Air dan proses pembentukan awan di atmosfer..."
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 my-2"></div>

          {/* Selector Type Generator */}
          <div className="space-y-4">
            <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 block">2. Konfigurasi Konten Generator</label>
            
            {/* Mode selection slider */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setActiveMode("SOAL")}
                className={`py-2 px-3 rounded-xl border text-xs font-black flex items-center justify-center gap-2 transition cursor-pointer ${
                  activeMode === "SOAL"
                    ? "bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-100"
                    : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50"
                }`}
              >
                <HelpCircle className="w-4 h-4" />
                <span>Format Soal Latihan</span>
              </button>
              <button
                onClick={() => setActiveMode("MATERI")}
                className={`py-2 px-3 rounded-xl border text-xs font-black flex items-center justify-center gap-2 transition cursor-pointer ${
                  activeMode === "MATERI"
                    ? "bg-emerald-600 border-emerald-600 text-white shadow-md shadow-emerald-100"
                    : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50"
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>Format Materi Ajar</span>
              </button>
            </div>

            {/* Sub-form based on active mode */}
            <AnimatePresence mode="wait">
              {activeMode === "SOAL" ? (
                <motion.div
                  key="soal-setup"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-3.5"
                >
                  {/* Jenis Soal */}
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">Jenis Asesmen / Soal</label>
                    <select
                      value={questionType}
                      onChange={(e) => setQuestionType(e.target.value)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                    >
                      <option value="pilihan-ganda">Pilihan Ganda (Multiple Choice)</option>
                      <option value="isian-singkat">Isian Singkat (Short Answer)</option>
                      <option value="esai">Esai / Uraian Bebas</option>
                      <option value="menjodohkan">Menjodohkan (Matching)</option>
                      <option value="benar-salah">Benar atau Salah (True or False)</option>
                      <option value="campuran">Campuran / Kombinasi Asesmen</option>
                    </select>
                  </div>

                  {/* Level Kognitif */}
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">Level Kognitif (Taksonomi Bloom)</label>
                    <select
                      value={cognitiveLevel}
                      onChange={(e) => setCognitiveLevel(e.target.value)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                    >
                      <option value="C1-C2 (Mengingat / Memahami)">C1-C2 (Pemahaman Dasar / Menghafal Fakta)</option>
                      <option value="C3 (Mengaplikasikan)">C3 (Aplikasi / Penerapan Konseptual)</option>
                      <option value="C4-C6 (HOTS / Menganalisis & Mengevaluasi)">C4-C6 (HOTS - Kemampuan Berpikir Kritis Tingkat Tinggi)</option>
                      <option value="campuran">Campuran (Seimbang untuk Kesiapan Kelas)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {/* Jumlah Soal */}
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 block mb-1">Jumlah Soal</label>
                      <select
                        value={questionCount}
                        onChange={(e) => setQuestionCount(Number(e.target.value))}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                      >
                        <option value="5">5 Butir Soal</option>
                        <option value="10">10 Butir Soal</option>
                        <option value="15">15 Butir Soal</option>
                        <option value="20">20 Butir Soal</option>
                      </select>
                    </div>

                    {/* Gaya Kesulitan */}
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 block mb-1">Karakter Pengantar</label>
                      <select
                        value={difficultyStyle}
                        onChange={(e) => setDifficultyStyle(e.target.value)}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                      >
                        <option value="ramah-sd">Kontekstual Ramah Anak SD</option>
                        <option value="menantang-olimpiade">Menantang & Analitis (Olimpiade)</option>
                        <option value="sederhana-inklusif">Inklusif Sederhana (Remedial)</option>
                      </select>
                    </div>
                  </div>

                  {/* Trigger Button */}
                  <button
                    onClick={handleGenerateQuestions}
                    disabled={generating || (referenceType === "TP" && analyzedTPs.length === 0) || (referenceType === "MODUL" && modulAjarList.length === 0)}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-800 text-white font-black py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-indigo-100 dark:shadow-none transition-all mt-4"
                  >
                    <Sparkles className="w-4.5 h-4.5 text-indigo-200 shrink-0" />
                    <span>Generate Soal Latihan Formatif</span>
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="materi-setup"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-3.5"
                >
                  {/* Format Penyajian */}
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">Format Bahan Ajar</label>
                    <select
                      value={materialStyle}
                      onChange={(e) => setMaterialStyle(e.target.value)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                    >
                      <option value="ringkasan">Buku Saku Ringkasan Interaktif</option>
                      <option value="cerita-kontekstual">Cerita Naratif Pembelajaran Mendalam</option>
                      <option value="lembar-fakta">Lembar Fakta Utama & Glosarium</option>
                      <option value="aktivitas-eksperimen">Aktivitas Eksperimen / Praktikum Mandiri</option>
                    </select>
                  </div>

                  {/* Penjelasan Style */}
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">Model Pendekatan Penjelasan</label>
                    <select
                      value={explanationType}
                      onChange={(e) => setExplanationType(e.target.value)}
                      className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                    >
                      <option value="visual-analogi">Melalui Analogi Sehari-hari & Ilustrasi Teks</option>
                      <option value="tanya-jawab">Format Tanya-Jawab Sokratik</option>
                      <option value="konseptual-runtut">Akademis Konseptual Runtut</option>
                      <option value="dongeng-dongeng">Narasi Fiksi Menyenangkan (Storytelling)</option>
                    </select>
                  </div>

                  {/* Trigger Button */}
                  <button
                    onClick={handleGenerateMaterial}
                    disabled={generating || (referenceType === "TP" && analyzedTPs.length === 0) || (referenceType === "MODUL" && modulAjarList.length === 0)}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-800 text-white font-black py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-emerald-100 dark:shadow-none transition-all mt-4"
                  >
                    <Sparkles className="w-4.5 h-4.5 text-emerald-200 shrink-0" />
                    <span>Generate Materi Pembelajaran</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>

        {/* Right Side: Generated Output & Interactive Interface */}
        <div className="lg:col-span-7 h-full">
          
          {/* Loading Screen */}
          {generating && (
            <div className="bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center h-[520px] flex flex-col justify-center items-center space-y-6">
              <div className="relative flex items-center justify-center">
                <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                <Brain className="w-7 h-7 text-indigo-600 absolute animate-pulse" />
              </div>
              <div className="space-y-2 max-w-sm">
                <h4 className="font-extrabold text-base text-slate-900 dark:text-white">Gemini AI sedang berproses...</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Menyusun konten pembelajaran mendalam terarah sesuai Kurikulum Merdeka. Harap tunggu beberapa detik.
                </p>
              </div>
              
              {/* Cycling Pedagogical Tips */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={generationTipIndex}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                  className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 p-4.5 rounded-2xl max-w-md shadow-xs flex gap-3 text-left"
                >
                  <GraduationCap className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-black uppercase text-indigo-600 tracking-wider">Tips Pedagogis AI</span>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                      {generationTips[generationTipIndex]}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          )}

          {/* Empty State */}
          {!generating && !generatedSoal && !generatedMateri && (
            <div className="bg-slate-50 dark:bg-slate-800/20 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-12 text-center h-[520px] flex flex-col justify-center items-center shadow-xs">
              <div className="w-14 h-14 bg-white dark:bg-slate-800 rounded-2xl flex items-center justify-center text-slate-400 mb-4 shadow-sm border border-slate-100 dark:border-slate-700">
                <Sparkles className="w-6 h-6 text-slate-300 animate-pulse" />
              </div>
              <h4 className="font-extrabold text-sm text-slate-900 dark:text-slate-200">Menunggu Input Parameter</h4>
              <p className="text-xs text-slate-400 max-w-sm mt-1 leading-relaxed">
                Pilih topik rujukan di panel sebelah kiri, sesuaikan opsi materi atau soal, lalu klik tombol Generate untuk memulai penyusunan instan oleh asisten AI.
              </p>
            </div>
          )}

          {/* Generated Question Result view */}
          {!generating && activeMode === "SOAL" && generatedSoal && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4"
              id="generated-soal-view"
            >
              {/* Title kop and Export Row */}
              <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-400 px-2 py-0.5 rounded font-black uppercase">ASESMEN</span>
                    <span className="text-[10px] text-slate-400 font-bold">Rujukan: {generatedSoal.referenceSource?.name?.substring(0, 30)}...</span>
                  </div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white truncate max-w-[320px]">{generatedSoal.judul}</h4>
                </div>
                
                {/* Actions group */}
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => handleCopyToClipboard(getSoalPlainText(), "soal_all")}
                    className="p-2 bg-white dark:bg-slate-800 hover:bg-slate-50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer flex items-center gap-1.5"
                    title="Salin Lembar Soal ke Clipboard"
                  >
                    {copiedIndex === "soal_all" ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                    <span className="hidden sm:inline">Salin</span>
                  </button>
                  <button
                    onClick={downloadAsPDF}
                    className="p-2 bg-white dark:bg-slate-800 hover:bg-slate-50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer flex items-center gap-1.5"
                    title="Unduh Lembar Soal PDF"
                  >
                    <Download className="w-4 h-4 text-indigo-500" />
                    <span className="hidden sm:inline">PDF</span>
                  </button>
                  <button
                    onClick={handleSaveDocToHistory}
                    disabled={isSaving}
                    className="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                    title="Simpan Dokumen ke Riwayat"
                  >
                    {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>Simpan</span>
                  </button>
                </div>
              </div>

              {/* Toggle show all answers */}
              <div className="flex justify-between items-center px-1">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Total: {generatedSoal.soalList?.length || 0} Soal</span>
                <button
                  onClick={() => {
                    const nextVal = !showAllAnswers;
                    setShowAllAnswers(nextVal);
                    const updated: any = {};
                    (generatedSoal.soalList || []).forEach((_: any, idx: number) => {
                      updated[idx] = nextVal;
                    });
                    setVisibleAnswers(updated);
                  }}
                  className="text-xs font-extrabold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                >
                  {showAllAnswers ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  <span>{showAllAnswers ? "Sembunyikan Semua Kunci" : "Tampilkan Semua Kunci"}</span>
                </button>
              </div>

              {/* Soal List Accordion */}
              <div className="space-y-3 max-h-[420px] overflow-y-auto custom-scrollbar pr-1">
                {(generatedSoal.soalList || []).map((item: any, idx: number) => (
                  <div 
                    key={idx}
                    className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3 shadow-xs"
                  >
                    {/* Header bar item */}
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex gap-2 items-start">
                        <span className="w-6 h-6 bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg flex items-center justify-center text-xs font-black shrink-0">
                          {item.nomor || idx + 1}
                        </span>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-relaxed pt-0.5">
                          {item.pertanyaan}
                        </p>
                      </div>
                      <span className="bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded text-[9px] font-bold uppercase shrink-0">
                        {item.tipe || "Asesmen"}
                      </span>
                    </div>

                    {/* Options (if multiple choice) */}
                    {item.pilihan && item.pilihan.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-8">
                        {item.pilihan.map((p: string, pIdx: number) => {
                          const letter = String.fromCharCode(65 + pIdx); // A, B, C, D
                          return (
                            <div 
                              key={pIdx}
                              className="bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-850 p-2.5 rounded-xl text-[11px] font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2"
                            >
                              <span className="w-4.5 h-4.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 rounded-full flex items-center justify-center text-[10px] font-black shrink-0">
                                {letter}
                              </span>
                              <span>{p}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Answer & Explanation Collapse panel */}
                    <div className="pl-8 pt-1">
                      <button
                        onClick={() => setVisibleAnswers(prev => ({ ...prev, [idx]: !prev[idx] }))}
                        className="text-[11px] font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 flex items-center gap-1 cursor-pointer"
                      >
                        {visibleAnswers[idx] ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        <span>Kunci Jawaban & Pembahasan</span>
                      </button>

                      <AnimatePresence>
                        {visibleAnswers[idx] && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden mt-2.5 bg-emerald-50/40 dark:bg-emerald-950/10 border border-emerald-100/50 dark:border-emerald-900/20 p-3 rounded-xl space-y-1.5"
                          >
                            <p className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-400 flex items-center gap-1">
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                              <span>Kunci Jawaban: <span className="text-slate-900 dark:text-white font-black">{item.kunciJawaban}</span></span>
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                              <strong className="text-slate-700 dark:text-slate-300">Pembahasan Pedagogis:</strong> {item.pembahasan}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Generated Teaching Material view */}
          {!generating && activeMode === "MATERI" && generatedMateri && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4"
              id="generated-materi-view"
            >
              {/* Title kop and Export Row */}
              <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 px-2 py-0.5 rounded font-black uppercase">BAHAN AJAR</span>
                    <span className="text-[10px] text-slate-400 font-bold">Rujukan: {generatedMateri.referenceSource?.name?.substring(0, 30)}...</span>
                  </div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white truncate max-w-[320px]">{generatedMateri.judul}</h4>
                </div>
                
                {/* Actions group */}
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => handleCopyToClipboard(getMateriPlainText(), "materi_all")}
                    className="p-2 bg-white dark:bg-slate-800 hover:bg-slate-50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer flex items-center gap-1.5"
                    title="Salin Bahan Ajar ke Clipboard"
                  >
                    {copiedIndex === "materi_all" ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                    <span className="hidden sm:inline">Salin</span>
                  </button>
                  <button
                    onClick={downloadAsPDF}
                    className="p-2 bg-white dark:bg-slate-800 hover:bg-slate-50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer flex items-center gap-1.5"
                    title="Unduh Bahan Ajar PDF"
                  >
                    <Download className="w-4 h-4 text-emerald-500" />
                    <span className="hidden sm:inline">PDF</span>
                  </button>
                  <button
                    onClick={handleSaveDocToHistory}
                    disabled={isSaving}
                    className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                    title="Simpan Dokumen ke Riwayat"
                  >
                    {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>Simpan</span>
                  </button>
                </div>
              </div>

              {/* Handbook content wrapper */}
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 space-y-4 max-h-[460px] overflow-y-auto custom-scrollbar">
                
                {/* Pengantar */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider">I. Pengantar Belajar</span>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-semibold">
                    {generatedMateri.pengantar}
                  </p>
                </div>

                {/* Analogi / Cerita */}
                {generatedMateri.analogiKontekstual && (
                  <div className="bg-amber-50/50 dark:bg-amber-950/10 border border-amber-100/50 dark:border-amber-900/20 p-4 rounded-2xl space-y-1.5">
                    <span className="text-[10px] font-black uppercase text-amber-600 dark:text-amber-400 flex items-center gap-1">
                      <Bookmark className="w-3.5 h-3.5" />
                      Cerita Analogi & Kontekstual Pembelajaran
                    </span>
                    <p className="text-xs text-slate-600 dark:text-slate-400 italic leading-relaxed">
                      "{generatedMateri.analogiKontekstual}"
                    </p>
                  </div>
                )}

                {/* Subbab-subbab materi */}
                <div className="space-y-4 pt-2">
                  <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider">II. Pendalaman Konsep</span>
                  <div className="space-y-3">
                    {(generatedMateri.subBab || []).map((sub: any, subIdx: number) => (
                      <div key={subIdx} className="space-y-1.5 border-l-2 border-indigo-100 dark:border-indigo-900/50 pl-3">
                        <h5 className="font-extrabold text-xs text-slate-900 dark:text-white uppercase tracking-wide">
                          {sub.judulSub}
                        </h5>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                          {sub.konten}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Ringkasan */}
                {generatedMateri.ringkasan && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-700/60">
                    <span className="text-[10px] font-black uppercase text-emerald-600 tracking-wider">Ringkasan Inti</span>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed bg-slate-50 dark:bg-slate-900 p-3 rounded-xl font-medium">
                      {generatedMateri.ringkasan}
                    </p>
                  </div>
                )}

                {/* Glosarium */}
                {generatedMateri.glosarium && generatedMateri.glosarium.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-700/60">
                    <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Kamus Istilah (Glosarium)</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {generatedMateri.glosarium.map((g: any, gIdx: number) => (
                        <div key={gIdx} className="bg-slate-50 dark:bg-slate-900 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                          <strong className="text-xs text-slate-800 dark:text-slate-200 block">{g.kata}</strong>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block leading-normal">{g.arti}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Aktivitas mandiri */}
                {generatedMateri.aktivitasPembelajaran && (
                  <div className="space-y-1.5 pt-3 border-t border-slate-100 dark:border-slate-700/60">
                    <span className="text-[10px] font-black uppercase text-purple-600 tracking-wider">III. Lembar Aktivitas Murid</span>
                    <div className="bg-purple-50/40 dark:bg-purple-950/10 border border-purple-100/50 dark:border-purple-900/20 p-3.5 rounded-xl text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                      {generatedMateri.aktivitasPembelajaran}
                    </div>
                  </div>
                )}

              </div>
            </motion.div>
          )}

        </div>

      </div>
    </div>
  );
}
