import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Sparkles, 
  ChevronRight, 
  ChevronLeft, 
  X, 
  HelpCircle, 
  School, 
  BookOpen, 
  ClipboardList, 
  Layers, 
  CheckCircle,
  Play
} from "lucide-react";

interface AppTourProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  analyzedTPsCount: number;
}

interface TourStep {
  title: string;
  description: string;
  targetTab?: string;
  highlightId?: string;
  icon: React.ReactNode;
  actionText?: string;
}

export default function AppTour({ activeTab, setActiveTab, analyzedTPsCount }: AppTourProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [hasSeenTour, setHasSeenTour] = useState(false);

  // Check if user has already completed the tour before
  useEffect(() => {
    const tourStatus = localStorage.getItem("guru_tour_completed");
    if (tourStatus === "true") {
      setHasSeenTour(true);
    } else {
      // Auto-open tour for new users after a small delay
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const steps: TourStep[] = [
    {
      title: "Selamat Datang di Guru AI-Pintar! 👋",
      description: "Mari kita lakukan perjalanan singkat untuk memahami cara tercepat menyusun administrasi ajar, menganalisis Capaian Pembelajaran, dan membuat Modul Ajar berbasis deep learning Kurikulum Merdeka secara otomatis.",
      icon: <Sparkles className="w-5 h-5 text-indigo-500 animate-bounce" />,
      actionText: "Mulai Panduan!"
    },
    {
      title: "Langkah 1: Identitas Sekolah & Profil Guru 🏫",
      description: "Pertama, lengkapi profil sesi Anda. Identitas seperti nama sekolah, nama guru, kelas, serta karakteristik umum siswa akan diintegrasikan secara otomatis ke dalam seluruh draf modul ajar, rubrik penilaian, dan rincian administrasi lainnya.",
      targetTab: "PROFILE",
      highlightId: "school-profile-form-card",
      icon: <School className="w-5 h-5 text-indigo-500" />,
      actionText: "Lengkapi Profil"
    },
    {
      title: "Langkah 2: Menentukan Capaian Pembelajaran (CP) 📖",
      description: "Kedua, tempel teks Capaian Pembelajaran (CP) resmi dari Kemdikdasmen untuk kelas Anda. Anda juga bisa mengklik tombol 'Contoh Teks CP' untuk mengisi contoh draf Bahasa Indonesia Kurikulum Merdeka secara instan.",
      targetTab: "CP_TEXT",
      highlightId: "cp-form-card",
      icon: <BookOpen className="w-5 h-5 text-emerald-500" />,
      actionText: "Lihat Form CP"
    },
    {
      title: "Langkah 3: Memecah CP Menjadi Tujuan Pembelajaran (TP) ⚡",
      description: "Ketiga, klik tombol 'Analisis Capaian (TP)' di sidebar kiri. AI akan secara pintar memindai paragraf kompetensi CP Anda, mengekstrak kata kerja kunci kognitif, dan merumuskan daftar Tujuan Pembelajaran (TP) yang runtut, terstruktur, serta siap diujikan.",
      highlightId: "sidebar-btn-analisis-cp",
      icon: <ClipboardList className="w-5 h-5 text-amber-500 animate-pulse" />,
      actionText: "Pahami Analisis CP"
    },
    {
      title: "Langkah 4: Menghasilkan Modul Ajar Deep Learning 🚀",
      description: "Keempat, buka 'Pustaka & Generator Modul'. Di sini, Anda bisa memilih format model pembelajaran (klasik, praktik lapangan, inkuiri, atau diferensiasi) dan menyusun modul ajar secara individual atau kolektif berbasis 3 dimensi deep learning Kemdikdasmen: memahami, mengaplikasi, dan merefleksi.",
      targetTab: "MODUL_GENERATOR",
      highlightId: "sidebar-btn-generator",
      icon: <Layers className="w-5 h-5 text-violet-500" />,
      actionText: "Mulai Buat Modul"
    },
    {
      title: "Semua Siap & Selamat Bekerja! 🎉",
      description: "Hebat! Sekarang Anda sudah memahami alur kerja dasar aplikasi. Anda juga bisa memanfaatkan fitur pelengkap seperti Presensi Siswa berbasis Barcode, Buku Rapor Siswa, Pembuat Soal Ujian, Kalender Akademik interaktif, dan Beban Jam Kerja Heatmap.",
      icon: <CheckCircle className="w-5 h-5 text-emerald-500 animate-pulse" />,
      actionText: "Selesai & Mulai Eksplorasi!"
    }
  ];

  // Handle step change
  const handleStepChange = (index: number) => {
    if (index >= 0 && index < steps.length) {
      setCurrentStep(index);
      
      // Auto-navigate user to target tab if configured
      const targetTab = steps[index].targetTab;
      if (targetTab) {
        setActiveTab(targetTab);
      }
    }
  };

  const startTour = () => {
    setIsOpen(true);
    setCurrentStep(0);
  };

  const closeTour = () => {
    setIsOpen(false);
  };

  const completeTour = () => {
    localStorage.setItem("guru_tour_completed", "true");
    setHasSeenTour(true);
    setIsOpen(false);
  };

  return (
    <>
      {/* Trigger Button - Floating in bottom-right corner of viewport */}
      <div className="fixed bottom-6 right-6 z-40 flex items-center gap-2">
        <button
          onClick={startTour}
          className="bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white font-extrabold px-4 py-3 rounded-full flex items-center gap-2 shadow-lg transition-transform hover:scale-105 active:scale-95 duration-200 cursor-pointer text-xs"
          id="btn-trigger-tour"
          title="Buka Panduan Tutorial Interaktif"
        >
          <HelpCircle className="w-4 h-4 animate-spin-slow" />
          <span>Panduan Pengguna</span>
          {!hasSeenTour && (
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-pink-500"></span>
            </span>
          )}
        </button>
      </div>

      {/* Interactive Tour Overlay Modal / Floating Widget */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            {/* Visual focus element highlighter helper if step has highlightId */}
            {steps[currentStep].highlightId && (
              <div className="absolute inset-0 pointer-events-none border-[3px] border-indigo-500 animate-pulse rounded-none opacity-20" />
            )}

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden p-6 text-slate-800 dark:text-slate-100"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-2xl shadow-sm shrink-0">
                    {steps[currentStep].icon}
                  </div>
                  <div>
                    <span className="text-[9px] font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider block">
                      Panduan Interaktif Guru • Langkah {currentStep + 1} dari {steps.length}
                    </span>
                    <h3 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight">
                      {steps[currentStep].title}
                    </h3>
                  </div>
                </div>
                <button
                  onClick={closeTour}
                  className="p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-xl transition cursor-pointer"
                  title="Tutup Panduan"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Content Body */}
              <div className="py-5 space-y-4">
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                  {steps[currentStep].description}
                </p>

                {/* Status-dependent contextual tip inside steps */}
                {currentStep === 3 && analyzedTPsCount === 0 && (
                  <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 rounded-2xl p-4.5 text-amber-800 dark:text-amber-400 text-xs flex gap-2.5">
                    <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <span className="font-semibold leading-relaxed">
                      <strong>Tip Praktis:</strong> Anda belum melakukan analisis CP apa pun saat ini. Nanti, cobalah mengklik tombol ini untuk memicu asisten AI memecah capaian Anda secara otomatis!
                    </span>
                  </div>
                )}

                {currentStep === 3 && analyzedTPsCount > 0 && (
                  <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 rounded-2xl p-4.5 text-emerald-800 dark:text-emerald-400 text-xs flex gap-2.5">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span className="font-semibold leading-relaxed">
                      <strong>Siap!</strong> Anda sudah memiliki {analyzedTPsCount} Tujuan Pembelajaran (TP) yang siap dianalisis di sistem. Luar biasa!
                    </span>
                  </div>
                )}
              </div>

              {/* Step Progress Dot Indicators */}
              <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-5">
                <div className="flex gap-1.5">
                  {steps.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleStepChange(idx)}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        idx === currentStep 
                          ? "w-6 bg-indigo-600 dark:bg-indigo-500" 
                          : "w-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700"
                      }`}
                      title={`Ke langkah ${idx + 1}`}
                    />
                  ))}
                </div>

                {/* Footer Controls */}
                <div className="flex items-center gap-2">
                  {currentStep > 0 && (
                    <button
                      onClick={() => handleStepChange(currentStep - 1)}
                      className="px-3.5 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700/80 rounded-xl flex items-center gap-1 transition cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Sebelumnya
                    </button>
                  )}

                  {currentStep < steps.length - 1 ? (
                    <button
                      onClick={() => handleStepChange(currentStep + 1)}
                      className="px-4.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 rounded-xl flex items-center gap-1 shadow-sm transition cursor-pointer"
                    >
                      <span>Lanjut</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      onClick={completeTour}
                      className="px-4.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 rounded-xl flex items-center gap-1 shadow-sm transition cursor-pointer"
                    >
                      <span>Mulai Bekerja</span>
                      <CheckCircle className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
