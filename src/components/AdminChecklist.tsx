import React, { useState, useEffect } from "react";
import { DocumentType, GeneratedDocument } from "../types";
import { 
  ClipboardList, 
  FileSpreadsheet, 
  FileText, 
  CheckSquare, 
  Calendar, 
  TrendingUp, 
  Check, 
  Plus, 
  ChevronRight, 
  Sparkles,
  Search,
  BookOpen,
  Eye,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

interface AdminChecklistProps {
  documents: GeneratedDocument[];
  analyzedTPsLength: number;
  onNavigateTab: (tab: string) => void;
  onSelectDocument: (doc: GeneratedDocument) => void;
}

interface ChecklistItem {
  id: string;
  title: string;
  description: string;
  type: DocumentType | "REPORTS";
  category: "Perencanaan" | "Pelaksanaan" | "Evaluasi";
}

const CHECKLIST_ITEMS: ChecklistItem[] = [
  {
    id: "analisis_cp",
    title: "Analisis CP & Tujuan Pembelajaran (TP)",
    description: "Menganalisis teks Capaian Pembelajaran resmi menjadi TP yang spesifik dan terukur.",
    type: DocumentType.ANALISIS_CP,
    category: "Perencanaan"
  },
  {
    id: "prota",
    title: "Program Tahunan (Prota)",
    description: "Memetakan alokasi JP untuk seluruh TP secara merata sepanjang dua semester.",
    type: DocumentType.PROTA,
    category: "Perencanaan"
  },
  {
    id: "prosem",
    title: "Program Semester (Prosem)",
    description: "Mendistribusikan alokasi JP per TP ke pekan-pekan efektif per semester.",
    type: DocumentType.PROSEM,
    category: "Perencanaan"
  },
  {
    id: "modul_ajar",
    title: "Modul Ajar Pembelajaran Mendalam (RPP+)",
    description: "Menyusun draf rencana mengajar lengkap (Pembuka, Inti: Memahami-Mengaplikasi-Merefleksi, Penutup).",
    type: DocumentType.MODUL_AJAR,
    category: "Perencanaan"
  },
  {
    id: "kktp",
    title: "Kriteria Ketercapaian Tujuan Pembelajaran (KKTP)",
    description: "Menyusun rubrik bertingkat kualitatif untuk mengukur ketuntasan belajar.",
    type: DocumentType.KKTP,
    category: "Perencanaan"
  },
  {
    id: "jadwal_ajar",
    title: "Jadwal Ajar Mingguan",
    description: "Menyusun jadwal mengajar mingguan yang seimbang dari Senin sampai Jumat.",
    type: DocumentType.JADWAL_AJAR,
    category: "Pelaksanaan"
  },
  {
    id: "jurnal_harian",
    title: "Jurnal Harian Mengajar",
    description: "Mencatat aktivitas pembelajaran harian kelas, tingkat pencapaian, serta refleksi hambatan.",
    type: DocumentType.JURNAL_HARIAN,
    category: "Pelaksanaan"
  },
  {
    id: "presensi",
    title: "Presensi Kehadiran Siswa",
    description: "Merekam data kehadiran bulanan kelas secara administratif (Sakit, Izin, Alpa).",
    type: DocumentType.PRESENSI,
    category: "Pelaksanaan"
  },
  {
    id: "buku_nilai",
    title: "Buku Nilai Siswa",
    description: "Mengelola rekapan nilai sumatif per TP lengkap dengan rata-rata & deskripsi capaian rapor.",
    type: DocumentType.BUKU_NILAI,
    category: "Evaluasi"
  },
  {
    id: "laporan_rapor",
    title: "Laporan Hasil Belajar (Rapor)",
    description: "Menyusun catatan perkembangan belajar & deskripsi capaian kompetensi siswa.",
    type: "REPORTS",
    category: "Evaluasi"
  }
];

export default function AdminChecklist({ 
  documents, 
  analyzedTPsLength, 
  onNavigateTab, 
  onSelectDocument 
}: AdminChecklistProps) {
  const [manualChecked, setManualChecked] = useState<{ [key: string]: boolean }>({});
  const [activeCategory, setActiveCategory] = useState<"Semua" | "Perencanaan" | "Pelaksanaan" | "Evaluasi">("Semua");
  const [searchQuery, setSearchQuery] = useState("");

  // Load manual checked items from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("guru_admin_checklist");
    if (saved) {
      try {
        setManualChecked(JSON.parse(saved));
      } catch (e) {
        setManualChecked({});
      }
    }
  }, []);

  const toggleManualCheck = (id: string) => {
    const updated = {
      ...manualChecked,
      [id]: !manualChecked[id]
    };
    setManualChecked(updated);
    localStorage.setItem("guru_admin_checklist", JSON.stringify(updated));
  };

  // Check if document exists in history docs
  const hasDocument = (type: DocumentType | "REPORTS") => {
    if (type === "REPORTS") {
      // Look for reports in localStorage or check if documents has any reports (non-DocumentType offline)
      const savedReports = localStorage.getItem("guru_student_reports");
      if (savedReports) {
        try {
          const parsed = JSON.parse(savedReports);
          return parsed && parsed.length > 0;
        } catch (e) {
          return false;
        }
      }
      return false;
    }
    return documents.some(doc => doc.type === type);
  };

  // Get matching document
  const getDocument = (type: DocumentType | "REPORTS") => {
    if (type === "REPORTS") return null;
    return documents.find(doc => doc.type === type) || null;
  };

  // Determine if item is completed (either manually checked or auto-detected)
  const isCompleted = (item: ChecklistItem) => {
    return hasDocument(item.type) || !!manualChecked[item.id];
  };

  // Calculate stats
  const totalItems = CHECKLIST_ITEMS.length;
  const completedItems = CHECKLIST_ITEMS.filter(isCompleted).length;
  const percentCompleted = Math.round((completedItems / totalItems) * 100);

  // Filtered items
  const filteredItems = CHECKLIST_ITEMS.filter(item => {
    const matchesCategory = activeCategory === "Semua" || item.category === activeCategory;
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.description.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "Perencanaan": return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/60";
      case "Pelaksanaan": return "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border-blue-100 dark:border-blue-900/60";
      case "Evaluasi": return "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400 border-purple-100 dark:border-purple-900/60";
      default: return "bg-slate-50 text-slate-700 dark:bg-slate-900 dark:text-slate-400 border-slate-100 dark:border-slate-800";
    }
  };

  const getItemIcon = (type: DocumentType | "REPORTS") => {
    switch (type) {
      case DocumentType.ANALISIS_CP: return <ClipboardList className="w-5 h-5 text-emerald-500" />;
      case DocumentType.PROTA: return <FileSpreadsheet className="w-5 h-5 text-indigo-500" />;
      case DocumentType.PROSEM: return <FileSpreadsheet className="w-5 h-5 text-emerald-500" />;
      case DocumentType.MODUL_AJAR: return <Sparkles className="w-5 h-5 text-indigo-500" />;
      case DocumentType.KKTP: return <CheckSquare className="w-5 h-5 text-teal-500" />;
      case DocumentType.JADWAL_AJAR: return <Calendar className="w-5 h-5 text-amber-500" />;
      case DocumentType.JURNAL_HARIAN: return <FileText className="w-5 h-5 text-blue-500" />;
      case DocumentType.PRESENSI: return <ClipboardList className="w-5 h-5 text-violet-500" />;
      case DocumentType.BUKU_NILAI: return <FileSpreadsheet className="w-5 h-5 text-pink-500" />;
      case "REPORTS": return <FileText className="w-5 h-5 text-indigo-600" />;
      default: return <FileText className="w-5 h-5 text-slate-500" />;
    }
  };

  const handleActionClick = (item: ChecklistItem) => {
    const doc = getDocument(item.type);
    if (doc) {
      onSelectDocument(doc);
      return;
    }

    // Route to proper creation area
    switch (item.type) {
      case DocumentType.ANALISIS_CP:
        onNavigateTab("CP_TEXT");
        break;
      case DocumentType.MODUL_AJAR:
        onNavigateTab("MODUL_GENERATOR");
        break;
      case DocumentType.KKTP:
        onNavigateTab("MODUL_GENERATOR");
        break;
      case DocumentType.PROTA:
      case DocumentType.PROSEM:
      case DocumentType.JURNAL_HARIAN:
        onNavigateTab("MODUL_GENERATOR");
        break;
      case DocumentType.JADWAL_AJAR:
        onNavigateTab("AUTO_SCHEDULE");
        break;
      case "REPORTS":
        onNavigateTab("REPORTS");
        break;
      default:
        // For others, point to Modul Generator or CP text to analyze
        if (analyzedTPsLength === 0) {
          onNavigateTab("CP_TEXT");
        } else {
          onNavigateTab("MODUL_GENERATOR");
        }
        break;
    }
  };

  // Get progress feedback message
  const getProgressFeedback = () => {
    if (percentCompleted === 100) return "Sempurna! Semua berkas administrasi mengajar Anda telah lengkap.";
    if (percentCompleted >= 80) return "Luar biasa! Sedikit lagi kelengkapan berkas mengajar Anda tuntas.";
    if (percentCompleted >= 50) return "Kemajuan bagus! Setengah berkas administrasi telah selesai dirancang.";
    if (percentCompleted > 0) return "Awal yang baik! Mari terus melengkapi kelengkapan berkas mengajar Anda.";
    return "Belum ada berkas terisi. Mari lengkapi administrasi Kurikulum Merdeka Anda!";
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6" id="admin-checklist-section">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/80 pb-4">
        <div>
          <h3 className="text-md font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Checklist Tugas Administrasi Mengajar
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Pantau dan penuhi semua kelengkapan dokumen administrasi Kurikulum Merdeka Anda di satu tempat.
          </p>
        </div>

        {/* Progress Display */}
        <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80 px-4 py-2.5 rounded-2xl shrink-0 self-start md:self-auto">
          <div className="relative w-12 h-12 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="24"
                cy="24"
                r="18"
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeWidth="4"
                fill="transparent"
              />
              <circle
                cx="24"
                cy="24"
                r="18"
                className="stroke-indigo-600 dark:stroke-indigo-400 transition-all duration-500"
                strokeWidth="4"
                fill="transparent"
                strokeDasharray={2 * Math.PI * 18}
                strokeDashoffset={2 * Math.PI * 18 * (1 - percentCompleted / 100)}
              />
            </svg>
            <span className="absolute text-xs font-extrabold text-slate-900 dark:text-white">{percentCompleted}%</span>
          </div>
          <div>
            <div className="text-xs font-extrabold text-slate-800 dark:text-slate-200">{completedItems} dari {totalItems} Selesai</div>
            <div className="text-[10px] text-slate-400 dark:text-slate-500 font-medium mt-0.5 max-w-[160px] leading-tight truncate" title={getProgressFeedback()}>
              {getProgressFeedback()}
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Search Block */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/20 p-2.5 rounded-2xl border border-slate-100 dark:border-slate-800/40">
        <div className="flex flex-wrap gap-1">
          {(["Semua", "Perencanaan", "Pelaksanaan", "Evaluasi"] as const).map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeCategory === cat
                  ? "bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-400 shadow-sm border border-slate-100 dark:border-slate-700"
                  : "text-slate-500 dark:text-slate-400 hover:bg-white/50 dark:hover:bg-slate-800/40"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari tugas..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8.5 pr-4 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs w-full sm:w-48 outline-none focus:border-indigo-500 transition"
          />
        </div>
      </div>

      {/* Checklist Items Grid/List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredItems.length === 0 ? (
          <div className="col-span-1 md:col-span-2 text-center py-12 text-slate-400 dark:text-slate-500 text-xs italic">
            Tidak ada tugas administrasi yang cocok dengan pencarian Anda.
          </div>
        ) : (
          filteredItems.map(item => {
            const autoDetected = hasDocument(item.type);
            const manual = !!manualChecked[item.id];
            const completed = autoDetected || manual;

            return (
              <div 
                key={item.id}
                className={`p-4 rounded-2xl border transition-all flex items-start gap-3.5 relative overflow-hidden group ${
                  completed 
                    ? "bg-slate-50/50 dark:bg-slate-800/10 border-indigo-100 dark:border-indigo-900/30" 
                    : "bg-white dark:bg-slate-800/30 border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700"
                }`}
              >
                {/* Manual checkbox */}
                <button
                  onClick={() => toggleManualCheck(item.id)}
                  disabled={autoDetected} // if auto-detected, it's permanently checked
                  className={`mt-0.5 w-5.5 h-5.5 rounded-lg border flex items-center justify-center transition-all shrink-0 cursor-pointer ${
                    autoDetected
                      ? "bg-emerald-100 dark:bg-emerald-950 border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 cursor-not-allowed"
                      : manual
                        ? "bg-indigo-600 border-indigo-600 text-white"
                        : "border-slate-300 dark:border-slate-700 hover:border-indigo-500"
                  }`}
                  title={autoDetected ? "Otomatis dicentang karena dokumen tersedia di aplikasi" : "Tandai tugas selesai secara manual"}
                >
                  {completed && <Check className="w-3.5 h-3.5 stroke-[3px]" />}
                </button>

                <div className="flex-1 min-w-0 space-y-1.5 text-left">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {/* Icon */}
                    {getItemIcon(item.type)}
                    <h4 className={`text-xs font-extrabold truncate ${completed ? "text-slate-500 dark:text-slate-400 line-through font-bold" : "text-slate-800 dark:text-slate-200"}`}>
                      {item.title}
                    </h4>
                    {/* Category tag */}
                    <span className={`text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded border shrink-0 ${getCategoryColor(item.category)}`}>
                      {item.category}
                    </span>
                  </div>

                  <p className="text-[10px] text-slate-400 dark:text-slate-500 leading-normal line-clamp-2">
                    {item.description}
                  </p>

                  <div className="flex items-center gap-2 pt-1.5">
                    {autoDetected ? (
                      <span className="text-[9px] bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/40 px-2 py-0.5 rounded-lg font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        Otomatis Terdeteksi
                      </span>
                    ) : (
                      <span className="text-[9px] bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-100 dark:border-slate-800 px-2 py-0.5 rounded-lg font-semibold flex items-center gap-1">
                        <AlertCircle className="w-2.5 h-2.5" />
                        Belum Terbuat
                      </span>
                    )}

                    <button
                      onClick={() => handleActionClick(item)}
                      className={`ml-auto text-[10px] font-bold px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                        autoDetected 
                          ? "bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/60 text-indigo-600 dark:text-indigo-400"
                          : "bg-slate-100 hover:bg-indigo-600 hover:text-white dark:bg-slate-800 dark:hover:bg-indigo-600 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {autoDetected ? (
                        <>
                          <Eye className="w-3 h-3" />
                          Lihat Dokumen
                        </>
                      ) : (
                        <>
                          <Plus className="w-3 h-3" />
                          Buat Sekarang
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
