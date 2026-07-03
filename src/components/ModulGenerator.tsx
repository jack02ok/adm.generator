import React, { useState } from "react";
import { LearningObjective, SessionContext } from "../types";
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
  Users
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
  onNavigateTab: (tab: string) => void;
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
  onNavigateTab
}: ModulGeneratorProps) {
  const [selectedTPCode, setSelectedTPCode] = useState(analyzedTPs[0]?.kode || "");
  const [selectedTemplateId, setSelectedTemplateId] = useState("standar");
  const [customCharacteristics, setCustomCharacteristics] = useState(
    context.karakteristikSiswa || "Siswa aktif, menyukai visual dan kerja kelompok."
  );
  const [alokasiWaktu, setAlokasiWaktu] = useState("2 x 35 Menit (1 Pertemuan)");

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
          
          {/* Sesi Konfigurasi Parameters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-800/20 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/40">
            {/* TP Selector */}
            <div className="space-y-1.5 text-left">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                Pilih Target Tujuan Pembelajaran (TP):
              </label>
              <select
                className="text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 w-full outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700 dark:text-slate-200 font-medium"
                value={selectedTPCode}
                onChange={(e) => setSelectedTPCode(e.target.value)}
              >
                {analyzedTPs.map(t => (
                  <option key={t.kode} value={t.kode}>
                    [{t.kode}] {t.rumusan.substring(0, 64)}{t.rumusan.length > 64 ? "..." : ""}
                  </option>
                ))}
              </select>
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
            <button
              onClick={handleGenerateClick}
              disabled={generating}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-6 py-3.5 rounded-2xl shadow-md shadow-indigo-100 dark:shadow-none transition cursor-pointer flex items-center gap-2 animate-shimmer"
            >
              <Sparkles className="w-4 h-4 text-amber-300 animate-pulse shrink-0" />
              <span>Susun Modul Ajar Menggunakan AI ({selectedTemplate.title})</span>
            </button>
          </div>

        </div>
      )}
    </div>
  );
}
