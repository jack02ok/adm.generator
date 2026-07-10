import React, { useState, useMemo } from "react";
import { GeneratedDocument, DocumentType } from "../types";
import { 
  Calendar as CalendarIcon, 
  BookOpen, 
  FileText, 
  TrendingUp, 
  AlertCircle, 
  Activity,
  CheckCircle,
  Clock
} from "lucide-react";

interface BebanGuruHeatmapProps {
  documents: GeneratedDocument[];
}

interface WorkloadDay {
  dateStr: string; // YYYY-MM-DD
  dayNum: number;
  dayName: string;
  isWeekend: boolean;
  scheduledCount: number;
  jurnalCount: number;
  score: number; // calculated combined workload
  jadwalDetails: any[];
  jurnalDetails: any[];
}

export default function BebanGuruHeatmap({ documents }: BebanGuruHeatmapProps) {
  const [selectedDay, setSelectedDay] = useState<WorkloadDay | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>("2026-07"); // Default July 2026 (start of semester)
  const [isSimulationDisabled, setIsSimulationDisabled] = useState(() => localStorage.getItem("guru_disable_simulation") === "true");

  // 1. Find Jurnal Harian & Jadwal Ajar documents in history
  const { jadwalDocs, jurnalDocs } = useMemo(() => {
    const jadwal = documents.filter(d => d.type === DocumentType.JADWAL_AJAR);
    const jurnal = documents.filter(d => d.type === DocumentType.JURNAL_HARIAN);
    return { jadwalDocs: jadwal, jurnalDocs: jurnal };
  }, [documents]);

  // 2. Generate Calendar Days for Selected Month (July 2026)
  const calendarDays = useMemo((): WorkloadDay[] => {
    const year = 2026;
    const month = 6; // July is index 6
    const daysInMonth = 31;
    
    const days: WorkloadDay[] = [];
    
    // Map Indonesian day names
    const indonesianDays = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    
    // Extract scheduled lessons
    // Standard format for Jadwal: content: { daftarJadwal: [ { hari, jamKe, waktu, kelas, mapel, keterangan } ] }
    const scheduledLessonsByDayName: { [key: string]: any[] } = {};
    indonesianDays.forEach(day => {
      scheduledLessonsByDayName[day] = [];
    });

    if (jadwalDocs.length > 0) {
      jadwalDocs.forEach(doc => {
        const list = doc.content?.daftarJadwal || [];
        list.forEach((item: any) => {
          const hariCapitalized = item.hari ? (item.hari.charAt(0).toUpperCase() + item.hari.slice(1).toLowerCase()) : "";
          if (scheduledLessonsByDayName[hariCapitalized]) {
            scheduledLessonsByDayName[hariCapitalized].push(item);
          }
        });
      });
    } else if (!isSimulationDisabled) {
      // Fallback Schedule if none generated yet (to show interactive beauty)
      scheduledLessonsByDayName["Senin"] = [
        { jamKe: 1, kelas: "Kelas IV-A", mapel: "Bahasa Indonesia", waktu: "07:30 - 08:40" },
        { jamKe: 2, kelas: "Kelas IV-A", mapel: "Bahasa Indonesia", waktu: "08:40 - 09:50" },
        { jamKe: 5, kelas: "Kelas IV-B", mapel: "IPAS", waktu: "10:15 - 11:25" }
      ];
      scheduledLessonsByDayName["Selasa"] = [
        { jamKe: 1, kelas: "Kelas IV-B", mapel: "Matematika", waktu: "07:30 - 08:40" },
        { jamKe: 3, kelas: "Kelas IV-A", mapel: "IPAS", waktu: "08:55 - 10:05" }
      ];
      scheduledLessonsByDayName["Rabu"] = [
        { jamKe: 2, kelas: "Kelas IV-A", mapel: "Matematika", waktu: "08:40 - 09:50" },
        { jamKe: 4, kelas: "Kelas IV-B", mapel: "Bahasa Indonesia", waktu: "10:15 - 11:25" },
        { jamKe: 5, kelas: "Kelas IV-B", mapel: "Bahasa Indonesia", waktu: "11:25 - 12:35" }
      ];
      scheduledLessonsByDayName["Kamis"] = [
        { jamKe: 1, kelas: "Kelas IV-A", mapel: "Pancasila", waktu: "07:30 - 08:40" },
        { jamKe: 2, kelas: "Kelas IV-B", mapel: "Matematika", waktu: "08:40 - 09:50" }
      ];
      scheduledLessonsByDayName["Jumat"] = [
        { jamKe: 1, kelas: "Kelas IV-A", mapel: "Seni Rupa", waktu: "07:30 - 08:40" }
      ];
    }

    // Extract Jurnal logs
    // Standard format for Jurnal: content: { daftarJurnal: [ { hariTanggal, elemen, tpCode, kegiatanAktual, pencapaian, hambatanSolusi } ] }
    const jurnalEntriesByDate: { [key: string]: any[] } = {};
    if (jurnalDocs.length > 0) {
      jurnalDocs.forEach(doc => {
        const list = doc.content?.daftarJurnal || [];
        list.forEach((item: any) => {
          // Attempt to extract YYYY-MM-DD or date matches
          let matchedDate = "";
          const dateStr = item.hariTanggal || "";
          
          // Case 1: is exactly YYYY-MM-DD
          if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
            matchedDate = dateStr;
          } else {
            // Try to look for numbers in the string e.g., "Senin, 20 Juli 2026"
            const numMatch = dateStr.match(/(\d+)\s+Juli\s+(\d{4})/i);
            if (numMatch) {
              const dNum = parseInt(numMatch[1]);
              const formattedDay = dNum < 10 ? `0${dNum}` : `${dNum}`;
              matchedDate = `2026-07-${formattedDay}`;
            } else {
              // Try regex match of format d/m/y or d-m-y
              const simpleDateMatch = dateStr.match(/(\d+)[\/\- ](\d+)[\/\- ](\d+)/);
              if (simpleDateMatch) {
                const dayVal = parseInt(simpleDateMatch[1]);
                const monthVal = parseInt(simpleDateMatch[2]);
                const yearVal = parseInt(simpleDateMatch[3]);
                if (monthVal === 7 && (yearVal === 2026 || yearVal === 26)) {
                  const formattedDay = dayVal < 10 ? `0${dayVal}` : `${dayVal}`;
                  matchedDate = `2026-07-${formattedDay}`;
                }
              }
            }
          }

          if (matchedDate) {
            if (!jurnalEntriesByDate[matchedDate]) {
              jurnalEntriesByDate[matchedDate] = [];
            }
            jurnalEntriesByDate[matchedDate].push(item);
          }
        });
      });
    } else if (!isSimulationDisabled) {
      // Sample logged journals to make dashboard filled & beautiful on boot
      jurnalEntriesByDate["2026-07-13"] = [
        { tpCode: "TP01", elemen: "Menyimak", kegiatanAktual: "Pembukaan tahun ajaran baru & tes diagnostik awal", pencapaian: "95% siswa siap mengikuti instruksi dasar." }
      ];
      jurnalEntriesByDate["2026-07-14"] = [
        { tpCode: "TP01", elemen: "Membaca", kegiatanAktual: "Membaca nyaring paragraf deskripsi sederhana kelas IV", pencapaian: "80% lancar, 20% butuh bimbingan." }
      ];
      jurnalEntriesByDate["2026-07-15"] = [
        { tpCode: "TP02", elemen: "Menulis", kegiatanAktual: "Menulis kalimat efektif dengan struktur SPOK", pencapaian: "Siswa mampu menyusun 3 dari 5 kalimat dengan benar." }
      ];
      jurnalEntriesByDate["2026-07-20"] = [
        { tpCode: "TP02", elemen: "Membaca", kegiatanAktual: "Analisis teks eksplanasi tentang siklus air", pencapaian: "88% siswa memahami konsep urutan sebab-akibat." },
        { tpCode: "TP03", elemen: "Berbicara", kegiatanAktual: "Presentasi kelompok menceritakan kembali isi bacaan", pencapaian: "Siswa percaya diri menyampaikan rangkuman lisan." }
      ];
      jurnalEntriesByDate["2026-07-22"] = [
        { tpCode: "TP03", elemen: "Menulis", kegiatanAktual: "Membuat draf teks narasi petualangan pendek", pencapaian: "Siswa antusias menuangkan imajinasi kreatif." }
      ];
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const currentDate = new Date(year, month, d);
      const dayNum = d;
      const formattedDay = d < 10 ? `0${d}` : `${d}`;
      const dateStr = `2026-07-${formattedDay}`;
      
      const dayOfWeekIndex = currentDate.getDay(); // 0 = Sunday, 1 = Monday...
      const dayName = indonesianDays[dayOfWeekIndex];
      const isWeekend = dayOfWeekIndex === 0 || dayOfWeekIndex === 6;

      const daySchedule = scheduledLessonsByDayName[dayName] || [];
      const dayJurnals = jurnalEntriesByDate[dateStr] || [];

      const scheduledCount = isWeekend ? 0 : daySchedule.length;
      const jurnalCount = dayJurnals.length;

      // Combined Workload Score: Scheduled (weight 1.5 per period) + Jurnals (weight 3 per entry)
      let score = 0;
      if (!isWeekend) {
        score = (scheduledCount * 1.5) + (jurnalCount * 2.5);
      }

      days.push({
        dateStr,
        dayNum,
        dayName,
        isWeekend,
        scheduledCount,
        jurnalCount,
        score,
        jadwalDetails: daySchedule,
        jurnalDetails: dayJurnals
      });
    }

    return days;
  }, [jadwalDocs, jurnalDocs]);

  // Find the max workload score to normalize intensity classes
  const maxScore = useMemo(() => {
    const scores = calendarDays.map(d => d.score);
    return Math.max(...scores, 1);
  }, [calendarDays]);

  // Helper to determine tailwind intensity colors
  const getIntensityClass = (day: WorkloadDay) => {
    if (day.isWeekend) {
      return "bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed";
    }
    if (day.score === 0) {
      return "bg-slate-100 hover:bg-indigo-50 border-slate-200 text-slate-600 hover:scale-105";
    }

    const ratio = day.score / maxScore;
    if (ratio < 0.25) {
      return "bg-indigo-50 hover:bg-indigo-100 border-indigo-100 text-indigo-700 hover:scale-105 font-medium";
    }
    if (ratio < 0.5) {
      return "bg-indigo-200 hover:bg-indigo-300 border-indigo-300 text-indigo-900 hover:scale-105 font-bold";
    }
    if (ratio < 0.75) {
      return "bg-indigo-400 hover:bg-indigo-500 border-indigo-400 text-white hover:scale-105 font-bold shadow-sm shadow-indigo-100";
    }
    return "bg-indigo-600 hover:bg-indigo-700 border-indigo-600 text-white hover:scale-105 font-extrabold shadow-md shadow-indigo-100";
  };

  // Helper to get qualitative label
  const getWorkloadLabel = (day: WorkloadDay) => {
    if (day.isWeekend) return "Libur Akhir Pekan";
    if (day.score === 0) return "Tidak Ada Jadwal Mengajar";
    const ratio = day.score / maxScore;
    if (ratio < 0.3) return "Beban Ringan (Kondusif)";
    if (ratio < 0.6) return "Beban Sedang (Normal)";
    if (ratio < 0.85) return "Beban Padat (Perlu Persiapan)";
    return "Beban Sangat Padat (Prioritas Istirahat)";
  };

  // Pre-fill default selected day
  React.useEffect(() => {
    if (calendarDays.length > 0 && !selectedDay) {
      // default to first dense day like July 20th
      const activeDay = calendarDays.find(d => d.dayNum === 20) || calendarDays[12];
      setSelectedDay(activeDay);
    }
  }, [calendarDays, selectedDay]);

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6" id="beban-guru-heatmap-container">
      {/* Visual Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-xl">
            Visualisasi Analitik Kerja
          </span>
          <h3 className="text-base font-extrabold text-slate-900 tracking-tight">Heatmap Beban Mengajar Guru</h3>
          <p className="text-xs text-slate-500">
            Pemetaan kepadataan beban kerja harian berdasarkan agenda mingguan dan log Jurnal Mengajar Anda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const newVal = !isSimulationDisabled;
              setIsSimulationDisabled(newVal);
              localStorage.setItem("guru_disable_simulation", newVal ? "true" : "false");
              // Clear selectedDay to re-evaluate default selected day
              setSelectedDay(null);
            }}
            className={`text-[11px] px-3 py-2 rounded-xl border font-bold transition-all duration-200 cursor-pointer ${
              isSimulationDisabled
                ? "bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-300"
                : "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200"
            }`}
            title={isSimulationDisabled ? "Aktifkan data simulasi ketika kosong" : "Sembunyikan data simulasi ketika kosong"}
          >
            {isSimulationDisabled ? "🔇 Tanpa Simulasi" : "🔊 Simulasi Aktif"}
          </button>

          <select
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 font-bold outline-none"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          >
            <option value="2026-07">Juli 2026 (Semester Ganjil)</option>
          </select>
        </div>
      </div>

      {/* Heatmap Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Heatmap Grid Column */}
        <div className="lg:col-span-7 space-y-5">
          {/* Calendar Day Labels */}
          <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
            <span>Min</span>
            <span>Sen</span>
            <span>Sel</span>
            <span>Rab</span>
            <span>Kam</span>
            <span>Jum</span>
            <span>Sab</span>
          </div>

          {/* Actual Day Grid */}
          <div className="grid grid-cols-7 gap-1.5" id="heatmap-calendar-grid">
            {/* Blank offset days for July 2026 (July 1st is Wednesday, so offset is 3 days: Sun, Mon, Tue) */}
            <div className="aspect-square bg-slate-50/20 border border-transparent rounded-2xl"></div>
            <div className="aspect-square bg-slate-50/20 border border-transparent rounded-2xl"></div>
            <div className="aspect-square bg-slate-50/20 border border-transparent rounded-2xl"></div>

            {calendarDays.map((day) => {
              const isActive = selectedDay?.dateStr === day.dateStr;
              return (
                <button
                  key={day.dateStr}
                  type="button"
                  onClick={() => !day.isWeekend && setSelectedDay(day)}
                  disabled={day.isWeekend}
                  className={`aspect-square rounded-2xl flex flex-col items-center justify-center border text-xs transition relative group cursor-pointer ${getIntensityClass(day)} ${
                    isActive ? "ring-4 ring-offset-2 ring-indigo-500 border-indigo-500 scale-105 z-10" : ""
                  }`}
                  title={`${day.dayName}, ${day.dayNum} Juli: ${getWorkloadLabel(day)}`}
                >
                  <span className="font-bold">{day.dayNum}</span>
                  
                  {/* Micro Indicators for counts */}
                  {!day.isWeekend && (day.scheduledCount > 0 || day.jurnalCount > 0) && (
                    <div className="absolute bottom-1.5 flex gap-0.5">
                      {Array.from({ length: Math.min(day.scheduledCount, 3) }).map((_, i) => (
                        <span key={`s-${i}`} className={`w-1 h-1 rounded-full ${day.score / maxScore > 0.5 ? "bg-indigo-100" : "bg-indigo-500"}`}></span>
                      ))}
                      {Array.from({ length: Math.min(day.jurnalCount, 2) }).map((_, i) => (
                        <span key={`j-${i}`} className="w-1 h-1 rounded-full bg-emerald-400"></span>
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Color Legend */}
          <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-[10px] text-slate-500 font-bold">
            <span className="flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5 text-slate-400" /> Klik sel tanggal untuk detail kegiatan</span>
            <div className="flex items-center gap-1.5">
              <span>Ringan</span>
              <span className="w-3.5 h-3.5 rounded-md bg-indigo-50 border border-indigo-100"></span>
              <span className="w-3.5 h-3.5 rounded-md bg-indigo-200 border border-indigo-300"></span>
              <span className="w-3.5 h-3.5 rounded-md bg-indigo-400 border border-indigo-400"></span>
              <span className="w-3.5 h-3.5 rounded-md bg-indigo-600 border border-indigo-600"></span>
              <span>Padat</span>
            </div>
          </div>
        </div>

        {/* Selected Day Details Panel */}
        <div className="lg:col-span-5 bg-slate-50 rounded-2xl p-5 border border-slate-200/60 space-y-4 h-full" id="heatmap-details-panel">
          {selectedDay ? (
            <div className="space-y-4">
              <div className="border-b border-slate-200/80 pb-3">
                <span className="text-[9px] font-extrabold uppercase tracking-widest text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-md">
                  {selectedDay.dayName}
                </span>
                <h4 className="text-sm font-extrabold text-slate-900 tracking-tight mt-1">
                  {selectedDay.dayNum} Juli 2026
                </h4>
                
                {/* Workload Status Pill */}
                <div className="flex items-center gap-1.5 mt-2">
                  <Activity className={`w-3.5 h-3.5 ${selectedDay.score / maxScore > 0.6 ? "text-amber-500 animate-pulse" : "text-indigo-500"}`} />
                  <span className="text-xs font-bold text-slate-700">{getWorkloadLabel(selectedDay)}</span>
                </div>
              </div>

              {/* Jadwal breakdown */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <CalendarIcon className="w-3 h-3 text-slate-400" /> Jadwal Kelas ({selectedDay.scheduledCount})
                  </span>
                  {selectedDay.scheduledCount > 0 && (
                    <span className="text-[9px] text-slate-500 font-bold">{selectedDay.scheduledCount * 2} JP Mengajar</span>
                  )}
                </div>

                {selectedDay.scheduledCount === 0 ? (
                  <p className="text-[11px] text-slate-400 italic">Tidak ada jadwal pelajaran di hari ini.</p>
                ) : (
                  <div className="space-y-1.5">
                    {selectedDay.jadwalDetails.map((j: any, idx: number) => (
                      <div key={idx} className="bg-white p-2.5 rounded-xl border border-slate-200/60 shadow-sm text-xs flex items-center justify-between">
                        <div className="space-y-0.5">
                          <div className="font-bold text-slate-800">{j.mapel || "Pelajaran"}</div>
                          <div className="text-[10px] text-slate-500 font-semibold">{j.kelas || "Kelas IV"}</div>
                        </div>
                        <div className="text-right space-y-0.5">
                          <span className="text-[10px] font-mono text-slate-500 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded">
                            Jam ke-{j.jamKe || idx + 1}
                          </span>
                          <div className="text-[9px] text-indigo-600 font-bold">{j.waktu || "07:30"}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Jurnal breakdown */}
              <div className="space-y-2 pt-2 border-t border-slate-200/80">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <FileText className="w-3 h-3 text-slate-400" /> Catatan Jurnal Harian ({selectedDay.jurnalCount})
                </span>

                {selectedDay.jurnalCount === 0 ? (
                  <p className="text-[11px] text-slate-400 italic">Belum ada rekam Jurnal Harian terisi untuk hari ini.</p>
                ) : (
                  <div className="space-y-1.5">
                    {selectedDay.jurnalDetails.map((jr: any, idx: number) => (
                      <div key={idx} className="bg-white p-2.5 rounded-xl border border-slate-200/60 shadow-sm text-xs space-y-1.5">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                          <span className="bg-emerald-50 text-emerald-800 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">
                            Aktual Mengajar
                          </span>
                          <span className="font-mono font-bold text-slate-700">{jr.tpCode}</span>
                        </div>
                        <div className="space-y-1">
                          <div className="text-[10px] text-slate-500">
                            <strong>Elemen:</strong> {jr.elemen}
                          </div>
                          <div className="text-slate-700 leading-relaxed text-[11px]">
                            <strong>Kegiatan:</strong> {jr.kegiatanAktual}
                          </div>
                          <div className="text-emerald-700 font-semibold text-[10px] flex items-center gap-1 bg-emerald-50/50 p-1 rounded">
                            <CheckCircle className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span>{jr.pencapaian}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="h-48 flex flex-col items-center justify-center text-center space-y-2">
              <CalendarIcon className="w-8 h-8 text-slate-300 animate-pulse" />
              <p className="text-xs text-slate-400">Pilih salah satu tanggal untuk melihat detail jadwal & jurnal harian.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
