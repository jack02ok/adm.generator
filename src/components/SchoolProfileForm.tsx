import React, { useState, useEffect } from "react";
import { SchoolProfile, TeacherProfile, AcademicYear, SessionContext } from "../types";
import { saveUserContext, loadUserContext } from "../lib/firebase";
import { User } from "firebase/auth";
import { Save, Check, School, User as UserIcon, Calendar, Sparkles, Sun, Moon, Contrast, Eye, Trash2 } from "lucide-react";
import { motion } from "motion/react";

interface SchoolProfileFormProps {
  user: User | null;
  context: SessionContext;
  onContextChange: (newContext: SessionContext) => void;
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
  activeTheme?: "light" | "dark" | "high-contrast" | "minimal";
  onChangeTheme?: (theme: "light" | "dark" | "high-contrast" | "minimal") => void;
}

export default function SchoolProfileForm({ 
  user, 
  context, 
  onContextChange,
  isDarkMode = false,
  onToggleDarkMode,
  activeTheme = "light",
  onChangeTheme
}: SchoolProfileFormProps) {
  const [sekolah, setSekolah] = useState<SchoolProfile>(context.sekolah);
  const [guru, setGuru] = useState<TeacherProfile>(context.guru);
  const [tahunAjaran, setTahunAjaran] = useState<AcademicYear>(context.tahunAjaran);
  const [karakteristikSiswa, setKarakteristikSiswa] = useState<string>(context.karakteristikSiswa || "");
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);

  // Load from firestore if user is logged in
  useEffect(() => {
    if (user) {
      loadUserContext(user.uid).then((savedContext) => {
        if (savedContext) {
          setSekolah(savedContext.sekolah);
          setGuru(savedContext.guru);
          setTahunAjaran(savedContext.tahunAjaran);
          setKarakteristikSiswa(savedContext.karakteristikSiswa || "");
          onContextChange(savedContext);
        }
      });
    }
  }, [user]);

  // Load local draft if exists on mount
  useEffect(() => {
    const savedDraft = localStorage.getItem("autodraft_school_profile");
    if (savedDraft) {
      try {
        const parsed = JSON.parse(savedDraft);
        setSekolah(parsed.sekolah);
        setGuru(parsed.guru);
        setTahunAjaran(parsed.tahunAjaran);
        setKarakteristikSiswa(parsed.karakteristikSiswa || "");
        
        const mergedContext = {
          ...context,
          sekolah: parsed.sekolah,
          guru: parsed.guru,
          tahunAjaran: parsed.tahunAjaran,
          karakteristikSiswa: parsed.karakteristikSiswa,
        };
        onContextChange(mergedContext);
        setDraftRestored(true);
        setTimeout(() => setDraftRestored(false), 6000);
      } catch (e) {
        console.error("Gagal memulihkan draf profil:", e);
      }
    }
  }, []);

  // Sync state if parent context changes
  useEffect(() => {
    const isDifferent = 
      JSON.stringify(context.sekolah) !== JSON.stringify(sekolah) ||
      JSON.stringify(context.guru) !== JSON.stringify(guru) ||
      JSON.stringify(context.tahunAjaran) !== JSON.stringify(tahunAjaran) ||
      (context.karakteristikSiswa || "") !== karakteristikSiswa;

    if (isDifferent) {
      setSekolah(context.sekolah);
      setGuru(context.guru);
      setTahunAjaran(context.tahunAjaran);
      setKarakteristikSiswa(context.karakteristikSiswa || "");
    }
  }, [context]);

  // Auto-draft saving every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (sekolah.nama || guru.nama || karakteristikSiswa) {
        const draftData = { sekolah, guru, tahunAjaran, karakteristikSiswa };
        localStorage.setItem("autodraft_school_profile", JSON.stringify(draftData));
        
        window.dispatchEvent(new CustomEvent("autodraft-saved", {
          detail: { 
            type: "Konteks Sesi & Profil", 
            timestamp: new Date().toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit', second: '2-digit' }) 
          }
        }));
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [sekolah, guru, tahunAjaran, karakteristikSiswa]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);

    const updatedContext: SessionContext = {
      sekolah,
      guru,
      cp: context.cp, // Keep current CP
      tahunAjaran,
      karakteristikSiswa,
    };

    onContextChange(updatedContext);

    if (user) {
      try {
        await saveUserContext(user.uid, updatedContext);
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 3000);
      } catch (err) {
        console.error("Gagal menyimpan profil:", err);
        alert("Gagal menyimpan profil ke Firestore.");
      }
    } else {
      // Offline local save
      localStorage.setItem("offline_teacher_context", JSON.stringify(updatedContext));
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    }
    setSaving(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden transition-colors duration-300"
      id="school-profile-form-card"
    >
      <div className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800 px-6 py-5 flex items-center justify-between text-slate-900 dark:text-slate-100">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/50 rounded-xl text-indigo-600 dark:text-indigo-400 shadow-sm">
            <School className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white">Konteks Sesi & Profil</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Isi sekali, gunakan di semua modul administrasi</p>
          </div>
        </div>
        {user && (
          <span className="text-[10px] bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900 px-3 py-1 rounded-full text-indigo-700 dark:text-indigo-300 font-bold">
            Sinkron Cloud
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        {draftRestored && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 p-4 rounded-2xl flex items-center gap-3 text-emerald-800 dark:text-emerald-300 text-xs font-semibold"
          >
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Sistem Auto-Drafting: Draf profil sesi Anda telah dipulihkan secara otomatis dari penyimpanan lokal.</span>
          </motion.div>
        )}

        {/* Sekolah Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
            <School className="w-4 h-4 text-slate-400 dark:text-slate-500" />
            <h3 className="font-bold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider">Identitas Sekolah</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Nama Sekolah *</label>
              <input
                type="text"
                required
                className="w-full text-sm border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                placeholder="SD Negeri Suka Maju"
                value={sekolah.nama}
                onChange={(e) => setSekolah({ ...sekolah, nama: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">NPSN</label>
              <input
                type="text"
                className="w-full text-sm border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                placeholder="10293847"
                value={sekolah.npsn}
                onChange={(e) => setSekolah({ ...sekolah, npsn: e.target.value })}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Alamat Sekolah</label>
              <input
                type="text"
                className="w-full text-sm border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                placeholder="Jl. Merdeka No. 10, Jakarta Pusat"
                value={sekolah.alamat}
                onChange={(e) => setSekolah({ ...sekolah, alamat: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Kepala Sekolah *</label>
              <input
                type="text"
                required
                className="w-full text-sm border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                placeholder="Drs. H. Ahmad Fauzi, M.Pd."
                value={sekolah.kepalaSekolah}
                onChange={(e) => setSekolah({ ...sekolah, kepalaSekolah: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Guru Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
            <UserIcon className="w-4 h-4 text-slate-400 dark:text-slate-500" />
            <h3 className="font-bold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider">Identitas Guru & Kelas</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Nama Guru *</label>
              <input
                type="text"
                required
                className="w-full text-sm border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                placeholder="Siti Rahmawati, S.Pd."
                value={guru.nama}
                onChange={(e) => setGuru({ ...guru, nama: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">NIP / NUPTK</label>
              <input
                type="text"
                className="w-full text-sm border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                placeholder="198704122015032001"
                value={guru.nip}
                onChange={(e) => setGuru({ ...guru, nip: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Kelas yang Diampu *</label>
              <input
                type="text"
                required
                className="w-full text-sm border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                placeholder="Fase B - Kelas IV-A"
                value={guru.kelas}
                onChange={(e) => setGuru({ ...guru, kelas: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Mata Pelajaran (Mapel) *</label>
              <input
                type="text"
                required
                className="w-full text-sm border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                placeholder="Bahasa Indonesia"
                value={guru.mapel}
                onChange={(e) => setGuru({ ...guru, mapel: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Kalender & Tahun Ajaran Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
            <Calendar className="w-4 h-4 text-slate-400 dark:text-slate-500" />
            <h3 className="font-bold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider">Tahun Akademik & Minggu Efektif</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Tahun Ajaran *</label>
              <input
                type="text"
                required
                className="w-full text-sm border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                placeholder="2026/2027"
                value={tahunAjaran.tahun}
                onChange={(e) => setTahunAjaran({ ...tahunAjaran, tahun: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Semester *</label>
              <select
                className="w-full text-sm border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                value={tahunAjaran.semester}
                onChange={(e) => setTahunAjaran({ ...tahunAjaran, semester: e.target.value })}
              >
                <option value="Semester 1 (Ganjil)">Semester 1 (Ganjil)</option>
                <option value="Semester 2 (Genap)">Semester 2 (Genap)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Minggu Efektif per Semester *</label>
              <input
                type="number"
                required
                min="1"
                max="26"
                className="w-full text-sm border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
                placeholder="18"
                value={tahunAjaran.mingguEfektif || ""}
                onChange={(e) => setTahunAjaran({ ...tahunAjaran, mingguEfektif: parseInt(e.target.value) || 0 })}
              />
            </div>
          </div>
        </div>

        {/* Karakteristik Siswa (Optional) */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-slate-400 dark:text-slate-500" />
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Karakteristik Siswa / Lingkungan (Opsional - memperkaya Modul Ajar)</span>
          </div>
          <textarea
            className="w-full text-sm border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition h-20 resize-none"
            placeholder="Contoh: Mayoritas siswa aktif menyukai visual, gaya belajar auditori melengkapi. Terdapat 2 siswa yang membutuhkan pendampingan khusus membaca lambat."
            value={karakteristikSiswa}
            onChange={(e) => setKarakteristikSiswa(e.target.value)}
          />
        </div>

        {/* Tampilan Section (Multi-theme Settings) */}
        {(onChangeTheme || onToggleDarkMode) && (
          <div className="space-y-4 border-t border-slate-100 dark:border-slate-800 pt-6">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
              <Sparkles className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
              <h3 className="font-bold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider">Aksesibilitas & Pengaturan Tema</h3>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 col-span-1 md:col-span-2">
              {/* Light Theme */}
              <button
                type="button"
                onClick={() => onChangeTheme?.("light")}
                className={`p-4 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between h-24 ${
                  activeTheme === "light"
                    ? "bg-indigo-50/50 border-indigo-600 dark:border-indigo-400 ring-2 ring-indigo-600/20"
                    : "bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/80"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-amber-500">
                    <Sun className="w-4 h-4" />
                  </span>
                  {activeTheme === "light" && <span className="w-2 h-2 rounded-full bg-indigo-600" />}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Tema Terang</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Tampilan bersih & standar</p>
                </div>
              </button>

              {/* Dark Theme */}
              <button
                type="button"
                onClick={() => onChangeTheme?.("dark")}
                className={`p-4 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between h-24 ${
                  activeTheme === "dark"
                    ? "bg-indigo-50/50 border-indigo-600 dark:border-indigo-400 ring-2 ring-indigo-600/20"
                    : "bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/80"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="w-8 h-8 rounded-full bg-slate-900 flex items-center justify-center text-indigo-400">
                    <Moon className="w-4 h-4" />
                  </span>
                  {activeTheme === "dark" && <span className="w-2 h-2 rounded-full bg-indigo-600" />}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Tema Gelap</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Nyaman untuk malam hari</p>
                </div>
              </button>

              {/* High Contrast Theme */}
              <button
                type="button"
                onClick={() => onChangeTheme?.("high-contrast")}
                className={`p-4 rounded-2xl border-2 text-left transition cursor-pointer flex flex-col justify-between h-24 ${
                  activeTheme === "high-contrast"
                    ? "bg-slate-100 border-black ring-2 ring-black/20"
                    : "bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/80"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="w-8 h-8 rounded-full bg-black flex items-center justify-center text-white">
                    <Contrast className="w-4 h-4" />
                  </span>
                  {activeTheme === "high-contrast" && <span className="w-2 h-2 rounded-full bg-black" />}
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-slate-950 dark:text-white">Kontras Tinggi</h4>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 font-bold">Keterbacaan ekstra guru</p>
                </div>
              </button>

              {/* Minimalist Theme */}
              <button
                type="button"
                onClick={() => onChangeTheme?.("minimal")}
                className={`p-4 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between h-24 ${
                  activeTheme === "minimal"
                    ? "bg-indigo-50/50 border-indigo-600 dark:border-indigo-400 ring-2 ring-indigo-600/20"
                    : "bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/80"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-600">
                    <Eye className="w-4 h-4" />
                  </span>
                  {activeTheme === "minimal" && <span className="w-2 h-2 rounded-full bg-indigo-600" />}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Fokus Minimalis</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Sederhana & bebas gangguan</p>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* Reset & Cleanup Section */}
        <div className="space-y-4 border-t border-slate-100 dark:border-slate-800 pt-6">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
            <Trash2 className="w-4 h-4 text-red-500" />
            <h3 className="font-bold text-xs text-slate-800 dark:text-slate-200 uppercase tracking-wider">Atur Ulang Aplikasi & Bersihkan Data</h3>
          </div>
          
          <div className="bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="md:col-span-2 space-y-1.5">
              <h4 className="text-xs font-extrabold text-amber-800 dark:text-amber-400 uppercase tracking-wider">Pembersihan Sesi & Data Simulasi</h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-semibold">
                Anda dapat menghapus data simulasi (dummy calendar, dummy rapor, dan absensi pre-seed) serta dokumen riwayat lokal untuk memulai dengan data Anda sendiri yang sepenuhnya bersih dari awal.
              </p>
            </div>
            <div className="flex flex-col justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (confirm("Apakah Anda yakin ingin menghapus semua data dummy/simulasi (Kalender, Rapor, Siswa)? Data ini akan diganti dengan lembaran kosong bersih.")) {
                    localStorage.setItem("guru_academic_events", "[]");
                    localStorage.setItem("guru_student_reports", "[]");
                    localStorage.setItem("guru_absensi_students", "[]");
                    // Clear barcode attendances
                    localStorage.setItem("guru_absensi_sessions", "[]");
                    alert("Berhasil menghapus data dummy & simulasi. Halaman akan dimuat ulang.");
                    window.location.reload();
                  }
                }}
                className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-2 rounded-xl text-[10px] text-center transition cursor-pointer shadow-sm"
              >
                🗑️ Hapus Data Dummy & Simulasi
              </button>
              
              <button
                type="button"
                onClick={() => {
                  if (confirm("⚠️ PERINGATAN: Ini akan menghapus seluruh dokumen buatan lokal Anda (Modul Ajar, Prota, Prosem, dll) di browser ini secara permanen. Lanjutkan?")) {
                    localStorage.removeItem("offline_documents");
                    localStorage.removeItem("autodraft_modul_generator");
                    localStorage.removeItem("autodraft_soal_materi");
                    alert("Berhasil menghapus riwayat dokumen lokal. Halaman akan dimuat ulang.");
                    window.location.reload();
                  }
                }}
                className="w-full bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-bold py-2 rounded-xl text-[10px] text-center transition cursor-pointer"
              >
                ⚠️ Kosongkan Riwayat Dokumen
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={saving}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-bold transition cursor-pointer shadow-sm ${
              savedSuccess
                ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                : "bg-indigo-600 hover:bg-indigo-700 text-white"
            }`}
          >
            {savedSuccess ? (
              <>
                <Check className="w-4 h-4" />
                Profil Tersimpan!
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                {saving ? "Menyimpan..." : "Simpan Profil Sesi"}
              </>
            )}
          </button>
        </div>
      </form>
    </motion.div>
  );
}
