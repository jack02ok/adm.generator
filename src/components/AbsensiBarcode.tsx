import React, { useState, useEffect, useRef } from "react";
import { 
  UserCheck, 
  Users, 
  Upload, 
  Download, 
  Plus, 
  Trash2, 
  QrCode, 
  Search, 
  AlertCircle, 
  FileText, 
  Send, 
  Check, 
  Printer, 
  FileDown, 
  ClipboardCheck, 
  HelpCircle,
  Copy,
  ChevronRight,
  Clock,
  MessageSquare
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { SessionContext } from "../types";

interface Student {
  nis: string;
  nama: string;
  noHpOrangTua: string;
}

interface AttendanceRecord {
  studentNis: string;
  status: "H" | "S" | "I" | "A"; // Hadir, Sakit, Izin, Alpa
  lateness: number; // in minutes
  timestamp?: string;
}

interface AttendanceSession {
  id: string;
  tanggal: string;
  namaSesi: string;
  records: { [nis: string]: AttendanceRecord };
}

interface ParentReport {
  studentNis: string;
  tugasStatus: "Selesai" | "Belum Selesai" | "Perlu Perbaikan";
  tugasKeterangan: string;
  prStatus: "Selesai" | "Belum Selesai" | "Perlu Perbaikan";
  prKeterangan: string;
  catatanGuru: string;
}

interface AbsensiBarcodeProps {
  context: SessionContext;
}

// 1D Barcode SVG component using a simple 1D binary mapping for digits 0-9
function Barcode1D({ value }: { value: string }) {
  const code39Map: { [key: string]: string } = {
    "0": "101001101101",
    "1": "110100101011",
    "2": "101100101011",
    "3": "110110010101",
    "4": "101001101011",
    "5": "110100110101",
    "6": "101100110101",
    "7": "101001011011",
    "8": "110100101101",
    "9": "101100101101"
  };

  const cleanValue = value.replace(/[^0-9]/g, "");
  let pattern = "10110110101"; // Start character marker
  for (let i = 0; i < cleanValue.length; i++) {
    const char = cleanValue[i];
    if (code39Map[char]) {
      pattern += code39Map[char] + "0";
    }
  }
  pattern += "10110110101"; // Stop character marker

  return (
    <svg viewBox={`0 0 ${pattern.length * 3} 60`} className="w-full h-14 bg-white" preserveAspectRatio="none">
      {pattern.split("").map((bit, idx) => {
        if (bit === "1") {
          return (
            <rect
              key={idx}
              x={idx * 3}
              y={2}
              width={2.2}
              height={56}
              fill="black"
            />
          );
        }
        return null;
      })}
    </svg>
  );
}

export default function AbsensiBarcode({ context }: AbsensiBarcodeProps) {
  // --- STATES ---
  const [students, setStudents] = useState<Student[]>([]);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  
  // Forms & Inputs
  const [manualNis, setManualNis] = useState("");
  const [manualNama, setManualNama] = useState("");
  const [manualHp, setManualHp] = useState("");
  const [bulkInput, setBulkInput] = useState("");
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [scanInput, setScanInput] = useState("");
  const [selectedStudentForReport, setSelectedStudentForReport] = useState<Student | null>(null);

  // Parent Report inputs
  const [tugasStatus, setTugasStatus] = useState<"Selesai" | "Belum Selesai" | "Perlu Perbaikan">("Selesai");
  const [tugasKeterangan, setTugasKeterangan] = useState("");
  const [prStatus, setPrStatus] = useState<"Selesai" | "Belum Selesai" | "Perlu Perbaikan">("Selesai");
  const [prKeterangan, setPrKeterangan] = useState("");
  const [catatanGuru, setCatatanGuru] = useState("");
  const [customLateness, setCustomLateness] = useState<number>(0);
  const [reportSuccessMessage, setReportSuccessMessage] = useState("");

  // Scan simulation and alerts
  const [scanAlert, setScanAlert] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);
  const [isScanningSimulated, setIsScanningSimulated] = useState(false);
  const [showPrintCards, setShowPrintCards] = useState(false);

  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // --- INITIAL DATA SEEDING ---
  useEffect(() => {
    // Load students
    const savedStudents = localStorage.getItem("guru_absensi_students");
    if (savedStudents) {
      try {
        setStudents(JSON.parse(savedStudents));
      } catch (e) {
        console.error(e);
      }
    } else {
      // Default pre-seed data Indonesian pupils
      const defaultStudents: Student[] = [
        { nis: "240101", nama: "Ahmad Bagus Pradana", noHpOrangTua: "081234567890" },
        { nis: "240102", nama: "Bunga Citra Lestari", noHpOrangTua: "085799887766" },
        { nis: "240103", nama: "Dedi Setiawan", noHpOrangTua: "081344556677" },
        { nis: "240104", nama: "Eka Putri Rahayu", noHpOrangTua: "089822334455" },
        { nis: "240105", nama: "Fajar Nugraha", noHpOrangTua: "081277665544" },
        { nis: "240106", nama: "Gita Swaraswati", noHpOrangTua: "082155443322" },
        { nis: "240107", nama: "Hendra Wijaya", noHpOrangTua: "087711223344" }
      ];
      setStudents(defaultStudents);
      localStorage.setItem("guru_absensi_students", JSON.stringify(defaultStudents));
    }

    // Load attendance sessions
    const savedSessions = localStorage.getItem("guru_absensi_sessions");
    if (savedSessions) {
      try {
        const parsed = JSON.parse(savedSessions);
        setSessions(parsed);
        if (parsed.length > 0) {
          setActiveSessionId(parsed[0].id);
        }
      } catch (e) {
        console.error(e);
      }
    } else {
      // Create a default today's session
      const todayStr = new Date().toLocaleDateString("id-ID", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
      const defaultSession: AttendanceSession = {
        id: "session_1",
        tanggal: new Date().toISOString().split("T")[0],
        namaSesi: `Presensi Tematik - ${todayStr}`,
        records: {
          "240101": { studentNis: "240101", status: "H", lateness: 0 },
          "240102": { studentNis: "240102", status: "H", lateness: 0 }
        }
      };
      setSessions([defaultSession]);
      setActiveSessionId("session_1");
      localStorage.setItem("guru_absensi_sessions", JSON.stringify([defaultSession]));
    }
  }, []);

  // Sync to localStorage on state changes
  const saveStudentsToStorage = (updatedList: Student[]) => {
    setStudents(updatedList);
    localStorage.setItem("guru_absensi_students", JSON.stringify(updatedList));
  };

  const saveSessionsToStorage = (updatedSessions: AttendanceSession[]) => {
    setSessions(updatedSessions);
    localStorage.setItem("guru_absensi_sessions", JSON.stringify(updatedSessions));
  };

  // --- AUDIO BEEP GENERATOR ---
  const playScanBeep = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(1350, ctx.currentTime); // Realistic high pitch scanner beep
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.005, ctx.currentTime + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.16);
    } catch (e) {
      console.warn("Audio Context beep failed", e);
    }
  };

  // --- STUDENT CRUD & IMPORT ---
  const handleAddStudentManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualNis.trim() || !manualNama.trim()) {
      alert("NIS dan Nama Siswa tidak boleh kosong.");
      return;
    }

    if (students.some(s => s.nis === manualNis.trim())) {
      alert("Siswa dengan NIS tersebut sudah terdaftar.");
      return;
    }

    const newStudent: Student = {
      nis: manualNis.trim(),
      nama: manualNama.trim(),
      noHpOrangTua: manualHp.trim() || "0812" + Math.floor(10000000 + Math.random() * 90000000)
    };

    const updated = [...students, newStudent];
    saveStudentsToStorage(updated);
    
    setManualNis("");
    setManualNama("");
    setManualHp("");
    
    triggerAlert(`Siswa ${newStudent.nama} berhasil ditambahkan!`, "success");
  };

  const handleDeleteStudent = (nis: string, name: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus data siswa ${name} (${nis})?`)) {
      const updated = students.filter(s => s.nis !== nis);
      saveStudentsToStorage(updated);
      triggerAlert(`Siswa ${name} dihapus dari draf`, "info");
    }
  };

  const handleBulkImport = () => {
    if (!bulkInput.trim()) {
      alert("Masukkan data CSV/Teks terlebih dahulu.");
      return;
    }

    const lines = bulkInput.split("\n");
    const importedList: Student[] = [];
    let dupeCount = 0;

    lines.forEach(line => {
      if (!line.trim()) return;
      // Split by comma, semicolon, or tab
      const parts = line.split(/[,;\t]/);
      if (parts.length >= 2) {
        const nis = parts[0].trim();
        const nama = parts[1].trim();
        const rawHp = parts[2] ? parts[2].trim() : "";
        
        // Clean hp
        const hp = rawHp || "0812" + Math.floor(10000000 + Math.random() * 90000000);

        if (students.some(s => s.nis === nis) || importedList.some(s => s.nis === nis)) {
          dupeCount++;
        } else if (nis && nama) {
          importedList.push({ nis, nama, noHpOrangTua: hp });
        }
      }
    });

    if (importedList.length === 0) {
      alert("Tidak ada baris data valid yang berhasil diproses. Pastikan format: NIS, Nama, No HP");
      return;
    }

    const updated = [...students, ...importedList];
    saveStudentsToStorage(updated);
    setBulkInput("");
    setShowBulkModal(false);
    
    let msg = `Berhasil mengimpor ${importedList.length} siswa baru!`;
    if (dupeCount > 0) {
      msg += ` (${dupeCount} NIS duplikat diabaikan)`;
    }
    alert(msg);
  };

  // --- ATTENDANCE ACTIONS ---
  const handleCreateSession = () => {
    const sessionName = prompt("Nama Sesi Presensi Baru:", `Sesi Matematika - ${new Date().toLocaleDateString("id-ID")}`);
    if (!sessionName) return;

    const newSession: AttendanceSession = {
      id: "session_" + Date.now(),
      tanggal: new Date().toISOString().split("T")[0],
      namaSesi: sessionName,
      records: {}
    };

    const updated = [newSession, ...sessions];
    saveSessionsToStorage(updated);
    setActiveSessionId(newSession.id);
    triggerAlert(`Sesi "${sessionName}" berhasil dibuat!`, "success");
  };

  const handleDeleteSession = (id: string, name: string) => {
    if (sessions.length <= 1) {
      alert("Anda harus mempertahankan minimal satu sesi presensi.");
      return;
    }
    if (confirm(`Apakah Anda yakin ingin menghapus seluruh rekaman presensi "${name}"?`)) {
      const updated = sessions.filter(s => s.id !== id);
      saveSessionsToStorage(updated);
      if (activeSessionId === id) {
        setActiveSessionId(updated[0].id);
      }
      triggerAlert(`Sesi presensi telah dihapus.`, "info");
    }
  };

  const handleUpdateRecordStatus = (studentNis: string, status: "H" | "S" | "I" | "A") => {
    const updatedSessions = sessions.map(sess => {
      if (sess.id === activeSessionId) {
        const existing = sess.records[studentNis] || { studentNis, status: "A", lateness: 0 };
        return {
          ...sess,
          records: {
            ...sess.records,
            [studentNis]: {
              ...existing,
              status
            }
          }
        };
      }
      return sess;
    });

    saveSessionsToStorage(updatedSessions);
  };

  const handleUpdateLateness = (studentNis: string, latenessMinutes: number) => {
    const updatedSessions = sessions.map(sess => {
      if (sess.id === activeSessionId) {
        const existing = sess.records[studentNis] || { studentNis, status: "H", lateness: 0 };
        return {
          ...sess,
          records: {
            ...sess.records,
            [studentNis]: {
              ...existing,
              lateness: Math.max(0, latenessMinutes)
            }
          }
        };
      }
      return sess;
    });

    saveSessionsToStorage(updatedSessions);
  };

  // --- BARCODE SCAN PROCESSING ---
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    processScannedCode(scanInput.trim());
    setScanInput("");
  };

  const processScannedCode = (code: string) => {
    if (!code) return;
    
    const matchedStudent = students.find(s => s.nis === code);
    if (!matchedStudent) {
      playScanBeep();
      triggerAlert(`Gagal: NIS "${code}" tidak terdaftar dalam sistem.`, "error");
      return;
    }

    // Mark as Hadir
    const activeSession = sessions.find(s => s.id === activeSessionId);
    if (!activeSession) {
      triggerAlert("Sesi presensi tidak aktif.", "error");
      return;
    }

    playScanBeep();
    
    // Update state
    const updatedSessions = sessions.map(sess => {
      if (sess.id === activeSessionId) {
        const existing = sess.records[matchedStudent.nis] || { studentNis: matchedStudent.nis, status: "H", lateness: 0 };
        return {
          ...sess,
          records: {
            ...sess.records,
            [matchedStudent.nis]: {
              ...existing,
              status: "H" as const,
              timestamp: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
            }
          }
        };
      }
      return sess;
    });

    saveSessionsToStorage(updatedSessions);
    triggerAlert(`BERHASIL: ${matchedStudent.nama} hadir tepat waktu!`, "success");
  };

  const simulateRandomScan = () => {
    if (students.length === 0) return;
    setIsScanningSimulated(true);
    
    // Pick a random student
    const randIdx = Math.floor(Math.random() * students.length);
    const chosen = students[randIdx];
    
    setTimeout(() => {
      processScannedCode(chosen.nis);
      setIsScanningSimulated(false);
    }, 900);
  };

  const triggerAlert = (message: string, type: "success" | "error" | "info") => {
    setScanAlert({ message, type });
    setTimeout(() => setScanAlert(null), 4000);
  };

  // --- PARENT REPORTING WORKFLOW ---
  const handleOpenReportModal = (student: Student) => {
    setSelectedStudentForReport(student);
    setReportSuccessMessage("");

    // Read active session's record for this student
    const activeSession = sessions.find(s => s.id === activeSessionId);
    const rec = activeSession?.records[student.nis];
    
    // Autofill values based on record
    setCustomLateness(rec?.lateness || 0);
    setTugasStatus("Selesai");
    setTugasKeterangan("");
    setPrStatus("Selesai");
    setPrKeterangan("");
    setCatatanGuru("");
  };

  const generateReportText = (student: Student) => {
    const activeSession = sessions.find(s => s.id === activeSessionId);
    const rec = activeSession?.records[student.nis];
    
    const attendanceMap: { [key: string]: string } = {
      "H": "HADIR",
      "S": "SAKIT (Izin Sakit)",
      "I": "IZIN (Keperluan Keluarga)",
      "A": "ALPA (Tanpa Keterangan)"
    };
    
    const statusKehadiran = attendanceMap[rec?.status || "A"];
    const keterlambatanText = rec && rec.lateness > 0 
      ? `Terlambat ${rec.lateness} Menit` 
      : "Tepat Waktu / Tidak Terlambat";

    return `*LAPORAN PERKEMBANGAN & KEHADIRAN HARIAN SISWA*
Tanggal: ${new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
Sekolah: ${context.sekolah.nama || "Sekolah Dasar"}

Yth. Orang Tua/Wali dari:
*Nama:* ${student.nama}
*NIS:* ${student.nis}

----------------------------------------
📋 *1. PRESENSI & KEDISIPLINAN:*
- Status Kehadiran: *${statusKehadiran}*
- Keterlambatan: *${keterlambatanText}*

📚 *2. TUGAS & PR KELAS:*
- Tugas Mandiri: *${tugasStatus}* ${tugasKeterangan ? `(${tugasKeterangan})` : ""}
- Pekerjaan Rumah (PR): *${prStatus}* ${prKeterangan ? `(${prKeterangan})` : ""}

💡 *3. CATATAN WALI KELAS:*
"${catatanGuru || "Siswa mengikuti pembelajaran hari ini dengan baik dan tertib."}"
----------------------------------------

Terima kasih atas bimbingan dan kerja samanya di rumah demi kemajuan belajar putra/putri kita.

Hormat Kami,
*Wali Kelas:* ${context.guru.nama || "Bapak/Ibu Guru"}
*NIP/NUPTK:* ${context.guru.nip || "-"}`;
  };

  const handleShareWhatsApp = (student: Student) => {
    const text = generateReportText(student);
    const cleanPhone = student.noHpOrangTua.replace(/[^0-9]/g, "");
    // Standardize 08 to 62 for Indonesian country code
    let formattedPhone = cleanPhone;
    if (cleanPhone.startsWith("0")) {
      formattedPhone = "62" + cleanPhone.substring(1);
    }
    
    const waUrl = `https://api.whatsapp.com/send?phone=${formattedPhone}&text=${encodeURIComponent(text)}`;
    window.open(waUrl, "_blank");
    setReportSuccessMessage(`Laporan WhatsApp untuk ${student.nama} berhasil dibuka!`);
  };

  const handleCopyReportText = (student: Student) => {
    const text = generateReportText(student);
    navigator.clipboard.writeText(text);
    setReportSuccessMessage("Teks laporan berhasil disalin ke clipboard!");
  };

  // Filter students based on search
  const filteredStudents = students.filter(s => 
    s.nama.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.nis.includes(searchQuery)
  );

  const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0];

  // Stats calculation
  const totalStudents = students.length;
  let hadirCount = 0;
  let sakitCount = 0;
  let izinCount = 0;
  let alpaCount = 0;
  let terlambatCount = 0;

  if (activeSession) {
    students.forEach(st => {
      const rec = activeSession.records[st.nis];
      if (rec) {
        if (rec.status === "H") hadirCount++;
        if (rec.status === "S") sakitCount++;
        if (rec.status === "I") izinCount++;
        if (rec.status === "A") alpaCount++;
        if (rec.lateness > 0) terlambatCount++;
      } else {
        alpaCount++; // Default if no record recorded is alpa
      }
    });
  }

  return (
    <div className="space-y-6">
      
      {/* Header Panel */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-md shadow-indigo-100 dark:shadow-none shrink-0">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Presensi Kehadiran Berbasis Barcode</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Kelola kehadiran siswa cerdas menggunakan scanner barcode, cetak ID kartu, dan kirim perkembangan akademis ke orang tua.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setShowPrintCards(!showPrintCards)}
              className="bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm transition flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-indigo-500" />
              <span>{showPrintCards ? "Tutup Mode Cetak" : "Cetak Kartu Barcode"}</span>
            </button>
            <button
              onClick={() => setShowBulkModal(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm transition flex items-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Impor Data Siswa</span>
            </button>
          </div>
        </div>
      </div>

      {showPrintCards ? (
        /* PRINT MODE SECTION */
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-slate-900 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-6"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-4">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">ID Card & Barcode Siswa Siap Cetak</h3>
              <p className="text-[11px] text-slate-500">Gunakan pintasan browser <kbd className="bg-slate-100 p-1 rounded font-mono">Ctrl + P</kbd> untuk mencetak kartu barcode ini ke kertas karton/ID Card.</p>
            </div>
            <button
              onClick={() => window.print()}
              className="bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs px-4 py-2 rounded-xl transition flex items-center gap-2"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak Sekarang
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 print-grid" id="printable-area">
            {students.map(s => (
              <div 
                key={s.nis} 
                className="bg-white border-2 border-slate-200 p-4 rounded-2xl shadow-sm space-y-3 relative overflow-hidden break-inside-avoid flex flex-col justify-between text-slate-900"
                style={{ height: "185px", width: "100%" }}
              >
                {/* Header Card */}
                <div className="border-b border-slate-100 pb-1.5 text-center">
                  <p className="text-[8px] font-extrabold uppercase tracking-widest text-indigo-600 truncate">
                    {context.sekolah.nama || "KARTU PELAJAR ELEKTRONIK"}
                  </p>
                  <p className="text-[7px] text-slate-400 font-bold">TAHUN AJARAN {context.tahunAjaran.tahun}</p>
                </div>

                {/* Body Student Info */}
                <div className="text-center space-y-0.5">
                  <p className="text-xs font-black truncate text-slate-950 px-1">{s.nama}</p>
                  <p className="text-[9px] font-mono text-slate-500 font-bold">NIS: {s.nis}</p>
                </div>

                {/* 1D Barcode render */}
                <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100 flex items-center justify-center">
                  <Barcode1D value={s.nis} />
                </div>

                {/* Bottom Card Footer */}
                <div className="text-center text-[7px] font-bold text-slate-400 border-t border-slate-50 pt-1">
                  PRESENSI BERBASIS BARCODE - KURIKULUM MERDEKA
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      ) : (
        /* REGULAR LAYOUT */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* LEFT COLUMN: ACTIVE ATTENDANCE SCANNER & STATS */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* SESSION SELECTOR & STATS CARDS */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/80 pb-4">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-black text-indigo-500 block tracking-widest">
                    Sesi Presensi Aktif
                  </label>
                  <select
                    value={activeSessionId}
                    onChange={(e) => setActiveSessionId(e.target.value)}
                    className="text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 w-64 outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100"
                  >
                    {sessions.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.namaSesi}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2 self-end">
                  <button
                    onClick={handleCreateSession}
                    className="bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-extrabold text-xs px-3.5 py-2.5 rounded-xl transition flex items-center gap-1.5"
                    title="Tambah sesi mengajar baru"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Sesi Baru</span>
                  </button>
                  <button
                    onClick={() => {
                      const active = sessions.find(s => s.id === activeSessionId);
                      if (active) handleDeleteSession(active.id, active.namaSesi);
                    }}
                    className="bg-red-50 hover:bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 font-extrabold text-xs p-2.5 rounded-xl transition"
                    title="Hapus sesi aktif"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="bg-indigo-50/50 dark:bg-slate-800/50 p-4 rounded-2xl border border-indigo-100/30 dark:border-slate-800 text-center space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Siswa</span>
                  <p className="text-2xl font-black text-slate-800 dark:text-slate-100 leading-none">{totalStudents}</p>
                </div>
                <div className="bg-emerald-50/50 dark:bg-emerald-950/10 p-4 rounded-2xl border border-emerald-100/30 dark:border-emerald-900/10 text-center space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block text-emerald-600">Hadir</span>
                  <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400 leading-none">{hadirCount}</p>
                </div>
                <div className="bg-amber-50/50 dark:bg-amber-950/10 p-4 rounded-2xl border border-amber-100/30 dark:border-amber-900/10 text-center space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block text-amber-600">Terlambat</span>
                  <p className="text-2xl font-black text-amber-700 dark:text-amber-400 leading-none">{terlambatCount}</p>
                </div>
                <div className="bg-blue-50/50 dark:bg-blue-950/10 p-4 rounded-2xl border border-blue-100/30 dark:border-blue-900/10 text-center space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block text-blue-600">Sakit / Izin</span>
                  <p className="text-2xl font-black text-blue-700 dark:text-blue-400 leading-none">{sakitCount + izinCount}</p>
                </div>
                <div className="bg-red-50/50 dark:bg-red-950/10 p-4 rounded-2xl border border-red-100/30 dark:border-red-900/10 text-center space-y-1 col-span-2 sm:col-span-1">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block text-red-600">Alpa</span>
                  <p className="text-2xl font-black text-red-700 dark:text-red-400 leading-none">{alpaCount}</p>
                </div>
              </div>
            </div>

            {/* BARCODE SCANNER INTERACTION HUB */}
            <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-xl border border-slate-800 space-y-6 relative overflow-hidden" id="scanner-interaction-hub">
              
              {/* Background ambient light */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

              <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-100">Hardware / Laser Scan Wedge Simulator</h3>
                    <p className="text-[10px] text-slate-400">Hubungkan barcode gun Anda atau simulasikan pemindaian laser di bawah ini.</p>
                  </div>
                </div>
                <span className="bg-indigo-950 border border-indigo-900/40 px-2.5 py-1 rounded-full text-[9px] font-bold text-indigo-400 uppercase tracking-wider">
                  Live Scanner
                </span>
              </div>

              {/* Simulated Camera Scanner Feed or Gun Laser Wedge Area */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 flex flex-col items-center justify-center relative min-h-48 overflow-hidden group">
                
                {/* Laser Sweep line overlay */}
                <div className="absolute inset-x-0 top-1/2 h-0.5 bg-red-500/80 shadow-md shadow-red-500/50 animate-sweep pointer-events-none z-10" />

                {isScanningSimulated ? (
                  <div className="text-center space-y-3 z-20">
                    <div className="w-10 h-10 border-4 border-red-500 border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="text-xs font-mono text-red-400 font-bold uppercase tracking-widest animate-pulse">Scanning Laser Active...</p>
                  </div>
                ) : (
                  <div className="text-center space-y-4 z-20">
                    <QrCode className="w-14 h-14 text-slate-700 mx-auto animate-pulse-slow" />
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-300">Siap Menerima Input Barcode</p>
                      <p className="text-[10px] text-slate-500 max-w-xs leading-relaxed">Letakkan kursor pada kolom input atau tekan tombol simulasi cepat untuk memindai siswa acak.</p>
                    </div>
                  </div>
                )}

                {/* Sound Indicator Indicator */}
                <div className="absolute bottom-3 left-3 text-[9px] text-slate-500 font-bold font-mono">
                  🔊 BEEP SOUND: DIGITAL INDONESIA
                </div>
              </div>

              {/* Form Input for physical keyboard-wedge or manual typing */}
              <form onSubmit={handleBarcodeSubmit} className="flex gap-2.5">
                <div className="relative flex-1">
                  <QrCode className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <input
                    ref={barcodeInputRef}
                    type="text"
                    placeholder="Masukkan atau tempel NIS Siswa (e.g., 240103) lalu enter..."
                    value={scanInput}
                    onChange={(e) => setScanInput(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-xs font-mono font-bold text-white focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-5 rounded-xl transition cursor-pointer"
                >
                  Kirim
                </button>
              </form>

              {/* Quick simulation helper triggers */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="text-[10px] font-bold text-slate-400">Simulasi Tanpa Alat Scan:</span>
                <button
                  type="button"
                  onClick={simulateRandomScan}
                  disabled={isScanningSimulated}
                  className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-indigo-300 hover:text-indigo-200 font-extrabold text-[10px] px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5"
                >
                  <QrCode className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Scan Siswa Acak (Simulasi Laser)</span>
                </button>
              </div>

              {/* Toast/Alert inside Scanner block */}
              <AnimatePresence>
                {scanAlert && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className={`p-3 rounded-xl text-xs flex items-center gap-2.5 font-semibold ${
                      scanAlert.type === "success" 
                        ? "bg-emerald-950 border border-emerald-800 text-emerald-400" 
                        : scanAlert.type === "error"
                        ? "bg-red-950 border border-red-800 text-red-400"
                        : "bg-slate-800 border border-slate-700 text-slate-300"
                    }`}
                  >
                    {scanAlert.type === "success" && <Check className="w-4 h-4 shrink-0" />}
                    {scanAlert.type === "error" && <AlertCircle className="w-4 h-4 shrink-0" />}
                    <span className="flex-1">{scanAlert.message}</span>
                  </motion.div>
                )}
              </AnimatePresence>

            </div>

            {/* ATTENDANCE REKAP TABLE */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">Daftar Kehadiran Sesi</h3>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Cari siswa..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-1.5 pl-8 pr-3 outline-none focus:ring-1 focus:ring-indigo-500 w-48 text-slate-700 dark:text-slate-200"
                  />
                </div>
              </div>

              {filteredStudents.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-xs">
                  Tidak ada data siswa ditemukan.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-extrabold uppercase tracking-wider text-[10px]">
                        <th className="py-3 px-2">Siswa</th>
                        <th className="py-3 px-2 text-center">Status Presensi</th>
                        <th className="py-3 px-2 text-center">Keterlambatan</th>
                        <th className="py-3 px-2 text-center">Orang Tua</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-slate-800/60 font-medium">
                      {filteredStudents.map(student => {
                        const rec = activeSession?.records[student.nis] || { studentNis: student.nis, status: "A", lateness: 0 };
                        return (
                          <tr key={student.nis} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/35 transition">
                            <td className="py-3 px-2">
                              <div>
                                <p className="font-black text-slate-800 dark:text-slate-100">{student.nama}</p>
                                <p className="text-[10px] font-mono text-slate-400">NIS: {student.nis}</p>
                              </div>
                            </td>
                            <td className="py-3 px-2 text-center">
                              <div className="flex justify-center gap-1">
                                {([
                                  { label: "H", value: "H", color: "bg-emerald-500 text-white", inactiveColor: "bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-slate-200" },
                                  { label: "S", value: "S", color: "bg-blue-500 text-white", inactiveColor: "bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-slate-200" },
                                  { label: "I", value: "I", color: "bg-amber-500 text-white", inactiveColor: "bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-slate-200" },
                                  { label: "A", value: "A", color: "bg-red-500 text-white", inactiveColor: "bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-slate-200" }
                                ] as const).map(btn => {
                                  const isSelected = rec.status === btn.value;
                                  return (
                                    <button
                                      key={btn.value}
                                      type="button"
                                      onClick={() => handleUpdateRecordStatus(student.nis, btn.value)}
                                      className={`w-7 h-7 rounded-lg text-[10px] font-extrabold transition cursor-pointer ${
                                        isSelected ? btn.color : btn.inactiveColor
                                      }`}
                                    >
                                      {btn.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </td>
                            <td className="py-3 px-2 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-slate-400" />
                                <input
                                  type="number"
                                  min="0"
                                  placeholder="0"
                                  value={rec.lateness || ""}
                                  onChange={(e) => handleUpdateLateness(student.nis, parseInt(e.target.value) || 0)}
                                  className="w-12 text-center bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1 text-[10px] font-bold text-slate-800 dark:text-slate-100 outline-none"
                                />
                                <span className="text-[10px] text-slate-400">Mnt</span>
                              </div>
                            </td>
                            <td className="py-3 px-2 text-center">
                              <button
                                onClick={() => handleOpenReportModal(student)}
                                className="bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-extrabold text-[10px] px-2.5 py-1.5 rounded-lg transition inline-flex items-center gap-1 cursor-pointer"
                              >
                                <MessageSquare className="w-3 h-3" />
                                <span>Kirim Lapor</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

          </div>

          {/* RIGHT COLUMN: STUDENT LIST DIRECTORY & MANAGE */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* ADD STUDENT MANUAL FORM */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-500" />
                Daftar & Registrasi Siswa
              </h3>
              
              <form onSubmit={handleAddStudentManual} className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide">Nomor Induk Siswa (NIS):</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 240108"
                    value={manualNis}
                    onChange={(e) => setManualNis(e.target.value)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-200 font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide">Nama Lengkap Siswa:</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Ahmad Jaelani"
                    value={manualNama}
                    onChange={(e) => setManualNama(e.target.value)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-200 font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide">No. WhatsApp Orang Tua:</label>
                  <input
                    type="text"
                    placeholder="Contoh: 081234567890"
                    value={manualHp}
                    onChange={(e) => setManualHp(e.target.value)}
                    className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-200 font-bold"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-extrabold py-2.5 rounded-xl transition cursor-pointer"
                >
                  Daftarkan Siswa Baru
                </button>
              </form>
            </div>

            {/* DIRECTORY LIST FOR QUICK REMOVAL / CARD GENERATION */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800/80">
                <span className="text-xs font-black text-slate-900 dark:text-white">Semua Siswa Terdaftar ({students.length})</span>
              </div>

              <div className="space-y-2 max-h-80 overflow-y-auto custom-scrollbar pr-1">
                {students.map(s => (
                  <div 
                    key={s.nis}
                    className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60 rounded-xl text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-800 dark:text-slate-200 truncate">{s.nama}</p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400">
                        <span className="font-mono">{s.nis}</span>
                        <span>•</span>
                        <span>{s.noHpOrangTua}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteStudent(s.nis, s.nama)}
                      className="text-slate-400 hover:text-red-500 p-1.5 transition ml-2"
                      title="Hapus data siswa"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* --- BULK IMPORT MODAL --- */}
      {showBulkModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4"
          >
            <div>
              <h3 className="font-extrabold text-slate-900 dark:text-white">Impor Massal Siswa Baru</h3>
              <p className="text-xs text-slate-500">Salin daftar siswa Anda dari Excel atau ketik dengan pemisah koma/titik-koma/Tab.</p>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Format input:</label>
              <div className="bg-slate-50 dark:bg-slate-800 p-2.5 rounded-xl text-[10px] font-mono text-slate-500 leading-normal border border-slate-200/50 dark:border-slate-700/50">
                NIS, Nama Lengkap, Nomor HP Orang Tua<br />
                NIS; Nama Lengkap; Nomor HP Orang Tua<br />
                <span className="text-indigo-600 font-bold">Contoh:</span><br />
                240108, Ahmad Jaelani, 081234567890<br />
                240109, Maria Angelina, 085712345678
              </div>
            </div>

            <textarea
              rows={8}
              placeholder="Sematkan daftar siswa di sini..."
              value={bulkInput}
              onChange={(e) => setBulkInput(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs font-mono outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100"
            />

            <div className="flex justify-end gap-2 text-xs font-bold">
              <button
                onClick={() => {
                  setBulkInput("");
                  setShowBulkModal(false);
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl transition"
              >
                Batal
              </button>
              <button
                onClick={handleBulkImport}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition"
              >
                Proses & Impor Siswa
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* --- DETAIL REPORTS MODAL & PROGRESS SUITE --- */}
      {selectedStudentForReport && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-xl w-full shadow-2xl space-y-5"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2 text-sm">
                  <FileText className="w-4 h-4 text-indigo-500" />
                  Rapor Akademik & Presensi Harian Siswa
                </h3>
                <p className="text-[11px] text-slate-500">Draft laporan untuk orang tua wali dari {selectedStudentForReport.nama}</p>
              </div>
              <button
                onClick={() => setSelectedStudentForReport(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold text-xs"
              >
                Tutup
              </button>
            </div>

            {/* Modal Content - Edit report options */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              
              {/* Left Form Inputs */}
              <div className="space-y-4">
                <div className="bg-indigo-50/50 dark:bg-slate-800/40 border border-indigo-100/30 p-3.5 rounded-2xl space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Presensi Terdeteksi</span>
                  <div className="flex items-center gap-2 font-black text-indigo-700 dark:text-indigo-400">
                    <ClipboardCheck className="w-4 h-4" />
                    <span>
                      {(() => {
                        const rec = activeSession?.records[selectedStudentForReport.nis];
                        if (!rec) return "ALPA (Belum di-scan)";
                        if (rec.status === "H") return rec.lateness > 0 ? `HADIR (Terlambat ${rec.lateness} menit)` : "HADIR TEPAT WAKTU";
                        if (rec.status === "S") return "SAKIT";
                        if (rec.status === "I") return "IZIN";
                        return "ALPA";
                      })()}
                    </span>
                  </div>
                </div>

                {/* Tugas Mandiri Status */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Tugas Mandiri Kelas:</label>
                  <div className="grid grid-cols-3 gap-1">
                    {(["Selesai", "Belum Selesai", "Perlu Perbaikan"] as const).map(st => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setTugasStatus(st)}
                        className={`py-1.5 rounded-lg text-[10px] font-extrabold border transition ${
                          tugasStatus === st 
                            ? "bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/40 dark:border-indigo-900/60 dark:text-indigo-400" 
                            : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="Keterangan tugas (e.g. Matematika Perkalian)"
                    value={tugasKeterangan}
                    onChange={(e) => setTugasKeterangan(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 mt-1 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>

                {/* Pekerjaan Rumah PR */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Pekerjaan Rumah (PR):</label>
                  <div className="grid grid-cols-3 gap-1">
                    {(["Selesai", "Belum Selesai", "Perlu Perbaikan"] as const).map(st => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setPrStatus(st)}
                        className={`py-1.5 rounded-lg text-[10px] font-extrabold border transition ${
                          prStatus === st 
                            ? "bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/40 dark:border-indigo-900/60 dark:text-indigo-400" 
                            : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="Keterangan PR (e.g. Gambar Siklus Air)"
                    value={prKeterangan}
                    onChange={(e) => setPrKeterangan(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 mt-1 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>

                {/* Catatan Khusus */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Catatan Guru:</label>
                  <textarea
                    rows={2}
                    placeholder="Catatan bimbingan atau semangat tambahan..."
                    value={catatanGuru}
                    onChange={(e) => setCatatanGuru(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              {/* Right Output Text Preview Panel */}
              <div className="flex flex-col h-full space-y-3 justify-between">
                <div className="space-y-1 flex-1 flex flex-col">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wide">Pratinjau Pesan Rapor:</span>
                  <div className="bg-slate-950 text-emerald-400 font-mono text-[10px] p-4 rounded-2xl flex-1 border border-slate-800 overflow-y-auto whitespace-pre-wrap leading-normal">
                    {generateReportText(selectedStudentForReport)}
                  </div>
                </div>

                {/* Action Row */}
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleCopyReportText(selectedStudentForReport)}
                      className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-extrabold py-2.5 rounded-xl transition flex items-center justify-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Teks</span>
                    </button>
                    <button
                      onClick={() => handleShareWhatsApp(selectedStudentForReport)}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-2.5 rounded-xl transition flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>WhatsApp Ibu/Ayah</span>
                    </button>
                  </div>
                </div>
              </div>

            </div>

            {/* Alert within report modal */}
            {reportSuccessMessage && (
              <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/60 p-3 rounded-xl text-[10px] font-extrabold text-emerald-800 dark:text-emerald-400 text-center animate-pulse">
                {reportSuccessMessage}
              </div>
            )}
          </motion.div>
        </div>
      )}

    </div>
  );
}
