import React, { useState } from "react";
import { motion } from "motion/react";
import { 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Trash2, 
  AlertCircle, 
  Clock, 
  Flag, 
  BookOpen, 
  Users, 
  Info,
  CheckCircle2
} from "lucide-react";
import { syncAcademicEventsToGoogleCalendar } from "../lib/workspace";

interface AcademicEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  category: "holiday" | "exam" | "meeting" | "event";
  description: string;
}

const CATEGORIES = {
  holiday: { label: "Libur Sekolah", color: "bg-red-500", text: "text-red-700 bg-red-50 border-red-200" },
  exam: { label: "Periode Ujian", color: "bg-amber-500", text: "text-amber-700 bg-amber-50 border-amber-200" },
  meeting: { label: "Rapat Guru/Komite", color: "bg-purple-500", text: "text-purple-700 bg-purple-50 border-purple-200" },
  event: { label: "Acara Sekolah", color: "bg-emerald-500", text: "text-emerald-700 bg-emerald-50 border-emerald-200" }
};

const DEFAULT_EVENTS: AcademicEvent[] = [
  { id: "ev-1", title: "Mulai Tahun Ajaran Baru 2026/2027", date: "2026-07-13", category: "event", description: "Hari pertama masuk sekolah semester ganjil." },
  { id: "ev-2", title: "Rapat Koordinasi Kurikulum Merdeka", date: "2026-07-08", category: "meeting", description: "Rapat dewan guru mempersiapkan modul ajar." },
  { id: "ev-3", title: "Libur Tahun Baru Islam 1448 H", date: "2026-07-16", category: "holiday", description: "Hari libur keagamaan nasional." },
  { id: "ev-4", title: "Asesmen Diagnostik Awal Kelas IV", date: "2026-07-14", category: "exam", description: "Pemetaan kompetensi awal kognitif siswa." }
];

interface AcademicCalendarProps {
  accessToken?: string | null;
  onGoogleSignIn?: () => void;
}

export default function AcademicCalendar({ accessToken, onGoogleSignIn }: AcademicCalendarProps) {
  const [events, setEvents] = useState<AcademicEvent[]>(() => {
    const saved = localStorage.getItem("guru_academic_events");
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { return []; }
    }
    return DEFAULT_EVENTS;
  });

  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Current calendar navigation (Defaulting to July 2026)
  const [currentYear, setCurrentYear] = useState(2026);
  const [currentMonth, setCurrentMonth] = useState(6); // 0-indexed, so 6 is July

  // Form states
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("2026-07-13");
  const [category, setCategory] = useState<"holiday" | "exam" | "meeting" | "event">("event");
  const [description, setDescription] = useState("");
  const [selectedDay, setSelectedDay] = useState<string>("2026-07-13");

  const saveEvents = (updated: AcademicEvent[]) => {
    setEvents(updated);
    localStorage.setItem("guru_academic_events", JSON.stringify(updated));
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !date) return;

    const newEv: AcademicEvent = {
      id: `ev-${Date.now()}`,
      title,
      date,
      category,
      description
    };

    const updated = [...events, newEv];
    saveEvents(updated);
    setTitle("");
    setDescription("");
  };

  const handleDeleteEvent = (id: string) => {
    const updated = events.filter(e => e.id !== id);
    saveEvents(updated);
  };

  // Helper date functions
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  // Generate days for standard calendar view
  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    // 0: Sunday, 1: Monday, ...
    let day = new Date(year, month, 1).getDay();
    // Adjust so week starts on Monday
    return day === 0 ? 6 : day - 1;
  };

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDayIndex = getFirstDayOfMonth(currentYear, currentMonth);
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const emptyPrefixSlots = Array.from({ length: firstDayIndex }, (_, i) => i);

  const getFormattedDateString = (day: number) => {
    const m = String(currentMonth + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    return `${currentYear}-${m}-${d}`;
  };

  const handleSelectDay = (dayNum: number) => {
    const formatted = getFormattedDateString(dayNum);
    setSelectedDay(formatted);
    setDate(formatted);
  };

  const handleSyncToGoogleCalendar = async () => {
    if (!accessToken) return;
    setSyncing(true);
    setSyncStatus(null);
    try {
      const result = await syncAcademicEventsToGoogleCalendar(accessToken, events);
      setSyncStatus({
        type: "success",
        message: `Berhasil sinkronisasi ${result.successCount} dari ${result.totalCount} agenda ke Google Calendar Anda!`,
      });
      setTimeout(() => setSyncStatus(null), 6000);
    } catch (err) {
      console.error(err);
      setSyncStatus({
        type: "error",
        message: "Gagal menyinkronkan agenda ke Google Calendar.",
      });
    } finally {
      setSyncing(false);
    }
  };

  // Filter events for selected day
  const selectedDayEvents = events.filter(e => e.date === selectedDay);

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-50 rounded-xl text-purple-600 shadow-sm">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-base tracking-tight text-slate-900">Kalender Akademik Guru</h2>
              <p className="text-xs text-slate-500">Petakan periode libur sekolah, koordinasi rapat, pelaksanaan ujian, serta agenda sekolah penting lainnya secara visual.</p>
            </div>
          </div>

          {/* Sync Button */}
          <div className="shrink-0 flex items-center gap-2">
            {!accessToken ? (
              <button
                type="button"
                onClick={onGoogleSignIn}
                className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold px-4 py-2.5 rounded-2xl border border-indigo-100 shadow-sm flex items-center gap-2 transition cursor-pointer"
                title="Hubungkan akun Google Anda untuk melakukan sinkronisasi kalender"
              >
                <Calendar className="w-4 h-4 text-indigo-600" />
                Hubungkan Google Calendar
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSyncToGoogleCalendar}
                disabled={syncing}
                className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-4 py-2.5 rounded-2xl shadow-sm shadow-purple-100 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                {syncing ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <Calendar className="w-4 h-4" />
                )}
                Sinkronisasi ke Kalender
              </button>
            )}
          </div>
        </div>

        {syncStatus && (
          <div className={`mb-6 p-4 rounded-2xl border text-xs font-semibold flex items-center gap-2.5 ${
            syncStatus.type === "success" 
              ? "bg-emerald-50 text-emerald-800 border-emerald-200" 
              : "bg-red-50 text-red-800 border-red-200"
          }`}>
            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
            <span>{syncStatus.message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          
          {/* Calendar Grid - 7 Columns */}
          <div className="lg:col-span-7 space-y-4">
            
            {/* Nav Header */}
            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-2xl p-3 shadow-sm">
              <button 
                onClick={handlePrevMonth}
                className="p-1.5 hover:bg-white rounded-lg transition text-slate-600 border border-transparent hover:border-slate-200 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              
              <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-tight">
                {months[currentMonth]} {currentYear}
              </h3>

              <button 
                onClick={handleNextMonth}
                className="p-1.5 hover:bg-white rounded-lg transition text-slate-600 border border-transparent hover:border-slate-200 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Calendar Table */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              
              {/* Day Headers */}
              <div className="grid grid-cols-7 bg-slate-100 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500 py-2 border-b border-slate-200">
                <span>Sen</span><span>Sel</span><span>Rab</span><span>Kam</span><span>Jum</span><span className="text-red-500">Sab</span><span className="text-red-500">Ahd</span>
              </div>

              {/* Grid Days */}
              <div className="grid grid-cols-7 bg-white divide-y divide-slate-100 border-collapse">
                
                {/* Prefix blanks */}
                {emptyPrefixSlots.map((_, idx) => (
                  <div key={`blank-${idx}`} className="h-16 md:h-20 bg-slate-50/50 border-r border-slate-100" />
                ))}

                {/* Real Days */}
                {daysArray.map((day) => {
                  const formattedStr = getFormattedDateString(day);
                  const isSelected = selectedDay === formattedStr;
                  const dayEvents = events.filter(e => e.date === formattedStr);
                  
                  return (
                    <div 
                      key={day}
                      onClick={() => handleSelectDay(day)}
                      className={`h-16 md:h-20 p-1.5 border-r border-slate-100 flex flex-col justify-between cursor-pointer transition relative group ${
                        isSelected 
                          ? "bg-indigo-50/70 ring-2 ring-indigo-500 ring-inset z-10" 
                          : "hover:bg-slate-50/50"
                      }`}
                    >
                      <span className={`text-[11px] font-extrabold px-1.5 py-0.5 rounded-md inline-block w-fit text-slate-700 ${
                        isSelected ? "bg-indigo-600 text-white" : ""
                      }`}>
                        {day}
                      </span>

                      {/* Display Event Dots / Tiny Indicator Labels */}
                      <div className="flex flex-col gap-0.5 overflow-hidden">
                        {dayEvents.slice(0, 2).map(e => (
                          <div 
                            key={e.id}
                            className={`text-[8px] px-1 py-0.5 rounded-md font-bold truncate ${CATEGORIES[e.category].text}`}
                            title={e.title}
                          >
                            {e.title}
                          </div>
                        ))}
                        {dayEvents.length > 2 && (
                          <div className="text-[8px] text-indigo-600 font-bold px-1">
                            +{dayEvents.length - 2} Acara lain
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Helper */}
            <div className="flex gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-600 text-[11px] leading-relaxed">
              <Info className="w-5 h-5 text-indigo-600 shrink-0" />
              <div>
                <span className="font-extrabold text-slate-900 block mb-0.5">Informasi Kategori Kalender</span>
                <div className="flex flex-wrap gap-3 mt-1">
                  {Object.entries(CATEGORIES).map(([cat, cfg]) => (
                    <div key={cat} className="flex items-center gap-1">
                      <span className={`w-2.5 h-2.5 rounded-full ${cfg.color}`} />
                      <span className="font-semibold text-[10px] text-slate-500">{cfg.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

          </div>

          {/* Form & Day Detail Panel - 5 Columns */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Selected Day Agenda */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 shadow-sm">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-950 mb-3 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-indigo-600" />
                Agenda Tanggal: {selectedDay ? new Date(selectedDay).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : ""}
              </h3>

              {selectedDayEvents.length === 0 ? (
                <div className="text-center py-6 bg-white border border-slate-100 rounded-xl">
                  <p className="text-xs text-slate-400">Tidak ada agenda akademis terdaftar di tanggal ini.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedDayEvents.map((e) => (
                    <div key={e.id} className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm relative group">
                      <div className="flex justify-between items-start gap-2 mb-1">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold ${CATEGORIES[e.category].text}`}>
                          {CATEGORIES[e.category].label}
                        </span>
                        <button
                          onClick={() => handleDeleteEvent(e.id)}
                          className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"
                          title="Hapus Agenda"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <h4 className="font-extrabold text-xs text-slate-900 leading-snug">{e.title}</h4>
                      {e.description && (
                        <p className="text-[10px] text-slate-500 leading-relaxed mt-1">{e.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add Agenda Form */}
            <form onSubmit={handleAddEvent} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 pb-2 border-b border-slate-100">
                Tambah Agenda Akademik Baru
              </h3>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Judul Agenda *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pembagian Raport Semester 1"
                  className="w-full text-xs border border-slate-200 rounded-xl p-2.5 bg-slate-50/50 outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tanggal *</label>
                  <input
                    type="date"
                    required
                    className="w-full text-xs border border-slate-200 rounded-xl p-2.5 bg-slate-50/50 outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Kategori *</label>
                  <select
                    className="w-full text-xs border border-slate-200 rounded-xl p-2.5 bg-slate-50/50 outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white text-slate-700"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                  >
                    {Object.entries(CATEGORIES).map(([val, cfg]) => (
                      <option key={val} value={val}>{cfg.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Deskripsi Tambahan</label>
                <textarea
                  placeholder="e.g. Dimohon semua guru mempersiapkan draf nilai sumatif sebelum rapat."
                  className="w-full h-16 text-xs border border-slate-200 rounded-xl p-2.5 bg-slate-50/50 outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white leading-relaxed resize-none"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2.5 rounded-xl shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Simpan ke Kalender
              </button>
            </form>

          </div>

        </div>
      </div>
    </motion.div>
  );
}
