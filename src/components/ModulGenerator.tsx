import React, { useState, useEffect } from "react";
import { LearningObjective, SessionContext } from "../types";
import TPDropdown from "./TPDropdown";
import { motion } from "motion/react";
import { 
  Sparkles, 
  BookOpen, 
  Compass, 
  FolderGit2, 
  Layers, 
  HelpCircle, 
  ArrowRight, 
  Check, 
  AlertCircle,
  Clock,
  Users,
  ClipboardList,
  X
} from "lucide-react";

interface ModulGeneratorProps {
  context: SessionContext;
  analyzedTPs: LearningObjective[];
  generating: boolean;
  onGenerateModulAjar: (options: {
    tpCode: string;
    templateId: string;
    customCharacteristics: string;
    alokasiWaktu: string;
  }) => void;
  onGenerateBatchModulAjar?: (options: {
    tpCodes: string[];
    templateId: string;
    customCharacteristics: string;
    alokasiWaktu: string;
    onProgress: (tpCode: string, status: "waiting" | "processing" | "success" | "error") => void;
  }) => Promise<void>;
  onNavigateTab: (tab: string) => void;
  onUpdateTP: (code: string, updatedFields: Partial<LearningObjective>) => void;
  onAddTP: (tp: LearningObjective) => void;
  onDeleteTP: (code: string) => void;
}

interface ModulTemplate {
  id: string;
  title: string;
  tagline: string;
  description: string;
  highlight: string;
  icon: React.ReactNode;
  colorClass: string;
  borderColor: string;
  badgeColor: string;
}

export default function ModulGenerator({
  context,
  analyzedTPs,
  generating,
  onGenerateModulAjar,
  onGenerateBatchModulAjar,
  onNavigateTab,
  onUpdateTP,
  onAddTP,
  onDeleteTP
}: ModulGeneratorProps) {
  const [selectedTPCode, setSelectedTPCode] = useState(analyzedTPs[0]?.kode || "");
  const [selectedTemplateId, setSelectedTemplateId] = useState("standar");
  const [customCharacteristics, setCustomCharacteristics] = useState(
    context.karakteristikSiswa || "Siswa aktif, menyukai visual dan kerja kelompok."
  );
  const [alokasiWaktu, setAlokasiWaktu] = useState("2 x 35 Menit (1 Pertemuan)");
  const [draftRestored, setDraftRestored] = useState(false);

  // Multi-select & Batch States
  const [isBatchMode, setIsBatchMode] = useState(false);
  const [selectedTPCodes, setSelectedTPCodes] = useState<string[]>([]);
  const [queueStatus, setQueueStatus] = useState<Record<string, "waiting" | "processing" | "success" | "error">>({});
  const [batchGenerating, setBatchGenerating] = useState(false);

  // Load draft on mount
  useEffect(() => {
    const savedDraft = localStorage.getItem("autodraft_modul_generator");
    if (savedDraft) {
      try {
        const parsed = JSON.parse(savedDraft);
        if (parsed.selectedTPCode) setSelectedTPCode(parsed.selectedTPCode);
        if (parsed.selectedTemplateId) setSelectedTemplateId(parsed.selectedTemplateId);
        if (parsed.customCharacteristics) setCustomCharacteristics(parsed.customCharacteristics);
        if (parsed.alokasiWaktu) setAlokasiWaktu(parsed.alokasiWaktu);
        if (parsed.isBatchMode !== undefined) setIsBatchMode(parsed.isBatchMode);
        if (parsed.selectedTPCodes) setSelectedTPCodes(parsed.selectedTPCodes);
        
        setDraftRestored(true);
        setTimeout(() => setDraftRestored(false), 6000);
      } catch (e) {
        console.error("Gagal memulihkan draf generator modul:", e);
      }
    }
  }, []);

  // Save auto-draft every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (selectedTPCode || customCharacteristics || selectedTPCodes.length > 0) {
        const draftData = { 
          selectedTPCode, 
          selectedTemplateId, 
          customCharacteristics, 
          alokasiWaktu,
          isBatchMode,
          selectedTPCodes
        };
        localStorage.setItem("autodraft_modul_generator", JSON.stringify(draftData));

        window.dispatchEvent(new CustomEvent("autodraft-saved", {
          detail: { 
            type: "Generator Modul Ajar (RPP)", 
            timestamp: new Date().toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit', second: '2-digit' }) 
          }
        }));
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [selectedTPCode, selectedTemplateId, customCharacteristics, alokasiWaktu, isBatchMode, selectedTPCodes]);

  // Sync selectedTPCode when analyzedTPs list updates or active item gets deleted
  useEffect(() => {
    if (analyzedTPs.length > 0 && (!selectedTPCode || !analyzedTPs.some(t => t.kode === selectedTPCode))) {
      setSelectedTPCode(analyzedTPs[0].kode);
    }
  }, [analyzedTPs, selectedTPCode]);

  const templates: ModulTemplate[] = [
    {
      id: "standar",
      title: "Pembelajaran Klasik / Ekspositori",
      tagline: "Terstruktur, Runtut & Terarah",
      description: "Format pembelajaran konvensional yang terstruktur secara sistematis dengan ceramah interaktif, demonstrasi guru, latihan terbimbing, dan latihan mandiri.",
      highlight: "Cocok untuk konsep teoretis, rumus, pemahaman fakta, atau materi dasar baru.",
      icon: <Layers className="w-5 h-5 text-indigo-600" />,
      colorClass: "bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400",
      borderColor: "border-indigo-100 dark:border-indigo-900/40",
      badgeColor: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-400"
    },
    {
      id: "praktik",
      title: "Praktik Lapangan / Eksperiensial",
      tagline: "Pembelajaran Berbasis Pengalaman Nyata",
      description: "Format pembelajaran di luar kelas (outdoor) atau praktik fisik yang berfokus pada observasi lingkungan, eksperimen ilmiah langsung, dan pengumpulan data riil.",
      highlight: "Sangat baik untuk IPA (Sains), geografi, seni, olahraga, dan kecakapan motorik.",
      icon: <Compass className="w-5 h-5 text-emerald-600" />,
      colorClass: "bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400",
      borderColor: "border-emerald-100 dark:border-emerald-900/40",
      badgeColor: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400"
    },
    {
      id: "inkuiri",
      title: "Proyek Berbasis Inkuiri (Inquiry-Based)",
      tagline: "Riset, Eksplorasi & Pemecahan Masalah",
      description: "Format pembelajaran kolaboratif di mana siswa merumuskan pertanyaan penyelidikan, melakukan riset mandiri kelompok, membuat karya nyata, dan mempresentasikannya.",
      highlight: "Mengembangkan berpikir kritis, keterampilan komunikasi, kemandirian siswa, serta Projek P5.",
      icon: <FolderGit2 className="w-5 h-5 text-amber-600" />,
      colorClass: "bg-amber-50/50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400",
      borderColor: "border-amber-100 dark:border-amber-900/40",
      badgeColor: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400"
    },
    {
      id: "diferensiasi",
      title: "Pembelajaran Diferensiasi (Differentiated)",
      tagline: "Inklusif, Adaptif & Berpusat pada Siswa",
      description: "Format yang membagi aktivitas inti berdasarkan profil gaya belajar (Visual, Auditori, Kinestetik) serta tingkat kesiapan belajar kognitif siswa yang berbeda.",
      highlight: "Sangat direkomendasikan untuk inklusivitas kelas majemuk dengan laju pemahaman beragam.",
      icon: <BookOpen className="w-5 h-5 text-purple-600" />,
      colorClass: "bg-purple-50/50 dark:bg-purple-950/20 text-purple-600 dark:text-purple-400",
      borderColor: "border-purple-100 dark:border-purple-900/40",
      badgeColor: "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-400"
    }
  ];

  const handleGenerateClick = () => {
    if (!selectedTPCode) {
      alert("Silakan pilih Tujuan Pembelajaran (TP) terlebih dahulu.");
      return;
    }
    onGenerateModulAjar({
      tpCode: selectedTPCode,
      templateId: selectedTemplateId,
      customCharacteristics,
      alokasiWaktu
    });
  };

  const handleBatchGenerateClick = async () => {
    if (selectedTPCodes.length === 0) {
      alert("Silakan pilih minimal satu Tujuan Pembelajaran (TP) untuk dimasukkan ke dalam antrean.");
      return;
    }
    if (!onGenerateBatchModulAjar) {
      alert("Fitur pembuatan massal belum didukung pada instansi ini.");
      return;
    }

    // Set initial waiting states
    const initialStatus: Record<string, "waiting" | "processing" | "success" | "error"> = {};
    selectedTPCodes.forEach(code => {
      initialStatus[code] = "waiting";
    });
    setQueueStatus(initialStatus);
    setBatchGenerating(true);

    try {
      await onGenerateBatchModulAjar({
        tpCodes: selectedTPCodes,
        templateId: selectedTemplateId,
        customCharacteristics,
        alokasiWaktu,
        onProgress: (code, status) => {
          setQueueStatus(prev => ({ ...prev, [code]: status }));
        }
      });
      alert(`Berhasil menyusun ${selectedTPCodes.length} Modul Ajar! Dokumen dapat dilihat di daftar riwayat.`);
    } catch (err: any) {
      console.error(err);
      alert(`Terjadi kesalahan saat memproses antrean pembuatan modul ajar: ${err.message || err}`);
    } finally {
      setBatchGenerating(false);
    }
  };

  const selectedTemplate = templates.find(t => t.id === selectedTemplateId) || templates[0];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6" id="modul-generator-section">
      <div className="border-b border-slate-100 dark:border-slate-800/80 pb-4">
        <h3 className="text-md font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400 animate-pulse" />
          Pustaka Templat & Generator Modul Ajar (RPP)
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Pilih templat format mengajar kustom di bawah ini, sesuaikan parameter, dan asisten AI akan menyusun rencana kegiatan mendalam terperinci.
        </p>
      </div>

      {draftRestored && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 p-4 rounded-2xl flex items-center gap-3 text-emerald-800 dark:text-emerald-300 text-xs font-semibold"
        >
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Sistem Auto-Drafting: Draf kustomisasi modul ajar Anda telah dipulihkan otomatis dari penyimpanan lokal.</span>
        </motion.div>
      )}

      {analyzedTPs.length === 0 ? (
        <div className="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 rounded-3xl p-6 text-center space-y-4 max-w-2xl mx-auto">
          <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
          <div className="space-y-1">
            <h4 className="font-extrabold text-sm text-amber-900 dark:text-amber-400">Hasil TP Analisis Belum Tersedia!</h4>
            <p className="text-xs text-amber-700 dark:text-amber-500 leading-relaxed max-w-md mx-auto">
              Sesuai alur administrasi Kurikulum Merdeka, Anda harus memecah Capaian Pembelajaran (CP) menjadi Tujuan Pembelajaran (TP) terlebih dahulu melalui "Analisis CP & TP".
            </p>
          </div>
          <button
            onClick={() => onNavigateTab("CP_TEXT")}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
          >
            Mulai Analisis CP Sekarang
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          
          {/* Mode Selector */}
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-1">
            <div className="text-left">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Mode Pembuatan Modul</h4>
              <p className="text-[10px] text-slate-400 dark:text-slate-500">Pilih penyusunan tunggal atau antrean pembuatan massal.</p>
            </div>
            <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setIsBatchMode(false)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  !isBatchMode 
                    ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm" 
                    : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                }`}
              >
                Satu TP (Fokus)
              </button>
              <button
                type="button"
                onClick={() => setIsBatchMode(true)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  isBatchMode 
                    ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm" 
                    : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                }`}
              >
                Pilih Banyak TP (Antrean)
              </button>
            </div>
          </div>
          
          {/* Sesi Konfigurasi Parameters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-800/20 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/40">
            {/* TP Selector */}
            <div className="space-y-1.5 text-left">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                {isBatchMode ? "Tandai Tujuan Pembelajaran (TP) untuk Antrean:" : "Pilih Target Tujuan Pembelajaran (TP):"}
              </label>
              {isBatchMode ? (
                <TPDropdown
                  analyzedTPs={analyzedTPs}
                  selectedTPCode={selectedTPCode}
                  selectedTPCodes={selectedTPCodes}
                  onSelectTPCode={setSelectedTPCode}
                  onSelectTPCodes={setSelectedTPCodes}
                  multiSelect={true}
                  onUpdateTP={onUpdateTP}
                  onAddTP={onAddTP}
                  onDeleteTP={onDeleteTP}
                />
              ) : (
                <TPDropdown
                  analyzedTPs={analyzedTPs}
                  selectedTPCode={selectedTPCode}
                  onSelectTPCode={setSelectedTPCode}
                  onUpdateTP={onUpdateTP}
                  onAddTP={onAddTP}
                  onDeleteTP={onDeleteTP}
                />
              )}
            </div>

            {/* Alokasi Waktu */}
            <div className="space-y-1.5 text-left">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-indigo-500" />
                Alokasi Waktu Pertemuan:
              </label>
              <input
                type="text"
                className="text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 w-full outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700 dark:text-slate-200 font-medium"
                placeholder="Misal: 2 x 35 Menit (1 Pertemuan)"
                value={alokasiWaktu}
                onChange={(e) => setAlokasiWaktu(e.target.value)}
              />
            </div>

            {/* Karakteristik Siswa */}
            <div className="space-y-1.5 text-left md:col-span-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-indigo-500" />
                Karakteristik & Profil Belajar Siswa di Kelas:
              </label>
              <textarea
                className="text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 w-full h-16 outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700 dark:text-slate-200 font-medium resize-none"
                placeholder="Tulis kondisi spesifik siswa kelas Anda, misal: siswa aktif kinestetik, menyukai proyek kelompok, atau butuh penguatan visual."
                value={customCharacteristics}
                onChange={(e) => setCustomCharacteristics(e.target.value)}
              />
            </div>
          </div>

          {isBatchMode && (
            <div className="bg-slate-50 dark:bg-slate-800/20 p-5 rounded-2xl border border-slate-100 dark:border-slate-800/40 space-y-4 text-left">
              <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-indigo-50 dark:bg-indigo-950/40 rounded-lg text-indigo-600 dark:text-indigo-400">
                    <ClipboardList className="w-4 h-4" />
                  </span>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Antrean Pembuatan Modul Ajar ({selectedTPCodes.length} TP)
                  </h4>
                </div>
                {selectedTPCodes.length > 0 && !batchGenerating && (
                  <button
                    type="button"
                    onClick={() => setSelectedTPCodes([])}
                    className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    Kosongkan Antrean
                  </button>
                )}
              </div>

              {selectedTPCodes.length === 0 ? (
                <div className="py-8 text-center text-slate-400 dark:text-slate-500 italic text-[11px] space-y-1">
                  <p className="font-semibold text-slate-500">Antrean Pembuatan Kosong</p>
                  <p className="font-normal text-[10px]">Pilih beberapa Tujuan Pembelajaran (TP) pada dropdown di atas untuk memasukkannya ke antrean.</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {selectedTPCodes.map((code) => {
                    const tp = analyzedTPs.find(t => t.kode === code);
                    const status = queueStatus[code] || "waiting";

                    return (
                      <div 
                        key={code} 
                        className="bg-white dark:bg-slate-900 px-3 py-2.5 rounded-xl border border-slate-150 dark:border-slate-800/60 flex items-center justify-between gap-3 text-xs shadow-sm"
                      >
                        <div className="min-w-0 flex-1 flex items-start gap-2.5">
                          {status === "waiting" && (
                            <span className="w-4 h-4 rounded-full bg-slate-50 dark:bg-slate-850 text-slate-400 dark:text-slate-500 flex items-center justify-center font-bold text-[9px] shrink-0 mt-0.5" title="Menunggu Antrean">
                              🕒
                            </span>
                          )}
                          {status === "processing" && (
                            <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin shrink-0 mt-0.5" title="Sedang Diproses" />
                          )}
                          {status === "success" && (
                            <span className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-[9px] shrink-0 mt-0.5" title="Selesai">
                              ✓
                            </span>
                          )}
                          {status === "error" && (
                            <span className="w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center font-bold text-[9px] shrink-0 mt-0.5" title="Gagal">
                              ✗
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-[10px] text-indigo-600 dark:text-indigo-400 uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/50 px-1.5 py-0.5 rounded">
                                {code}
                              </span>
                              {tp?.elemen && (
                                <span className="text-[9px] text-slate-400 dark:text-slate-500 font-semibold truncate max-w-[150px]">
                                  Elemen: {tp.elemen}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 font-medium mt-1 truncate leading-relaxed">
                              {tp?.rumusan || "Deskripsi tidak ditemukan."}
                            </p>
                          </div>
                        </div>

                        {!batchGenerating && (
                          <button
                            type="button"
                            onClick={() => setSelectedTPCodes(selectedTPCodes.filter(c => c !== code))}
                            className="text-slate-400 hover:text-rose-600 p-1 rounded-md transition shrink-0 hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="Hapus dari Antrean"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Template Pustaka Grid */}
          <div className="space-y-3 text-left">
            <h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              Pustaka Templat Format Pembelajaran
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {templates.map(tpl => {
                const isSelected = selectedTemplateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedTemplateId(tpl.id)}
                    className={`p-4 rounded-2xl border text-left transition-all relative flex flex-col justify-between h-44 cursor-pointer group ${
                      isSelected
                        ? "bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-600 dark:border-indigo-400 ring-2 ring-indigo-600/10"
                        : "bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/50"
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className={`w-9 h-9 rounded-xl flex items-center justify-center border ${tpl.borderColor} ${tpl.colorClass}`}>
                          {tpl.icon}
                        </span>
                        {isSelected ? (
                          <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs">
                            <Check className="w-3 h-3 stroke-[3px]" />
                          </span>
                        ) : (
                          <span className="text-[9px] font-extrabold uppercase bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 px-2 py-0.5 rounded-md text-slate-400 group-hover:text-slate-500">
                            Pilih
                          </span>
                        )}
                      </div>

                      <div>
                        <h4 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                          {tpl.title}
                        </h4>
                        <p className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold mt-0.5 leading-none">
                          {tpl.tagline}
                        </p>
                      </div>

                      <p className="text-[10px] text-slate-400 dark:text-slate-500 leading-relaxed line-clamp-2">
                        {tpl.description}
                      </p>
                    </div>

                    <div className="border-t border-slate-100 dark:border-slate-800 pt-2 mt-2 w-full">
                      <p className="text-[9px] font-bold text-slate-500 dark:text-slate-400 italic">
                        ⭐ {tpl.highlight}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Trigger Generate Button */}
          <div className="pt-4 flex items-center justify-end border-t border-slate-100 dark:border-slate-800/80">
            {isBatchMode ? (
              <button
                onClick={handleBatchGenerateClick}
                disabled={batchGenerating || selectedTPCodes.length === 0}
                className={`text-white font-extrabold text-xs px-6 py-3.5 rounded-2xl shadow-md transition flex items-center gap-2 border-0 ${
                  batchGenerating || selectedTPCodes.length === 0 
                    ? "bg-slate-300 dark:bg-slate-800 text-slate-500 cursor-not-allowed shadow-none" 
                    : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100 dark:shadow-none cursor-pointer animate-shimmer"
                }`}
              >
                {batchGenerating ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0" />
                ) : (
                  <Sparkles className="w-4 h-4 text-amber-300 animate-pulse shrink-0" />
                )}
                <span>
                  {batchGenerating 
                    ? `Menyusun Modul Ajar (${Object.values(queueStatus).filter(s => s === 'success').length} dari ${selectedTPCodes.length} Selesai)...`
                    : `Mulai Pembuatan Massal (${selectedTPCodes.length} Modul Ajar)`
                  }
                </span>
              </button>
            ) : (
              <button
                onClick={handleGenerateClick}
                disabled={generating}
                className={`bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-6 py-3.5 rounded-2xl shadow-md shadow-indigo-100 dark:shadow-none transition flex items-center gap-2 border-0 ${
                  generating ? "opacity-60 cursor-not-allowed" : "cursor-pointer animate-shimmer"
                }`}
              >
                {generating ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0" />
                ) : (
                  <Sparkles className="w-4 h-4 text-amber-300 animate-pulse shrink-0" />
                )}
                <span>Susun Modul Ajar Menggunakan AI ({selectedTemplate.title})</span>
              </button>
            )}
          </div>

        </div>
      )}
    </div>
  );
}
