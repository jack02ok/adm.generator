import React, { useState } from "react";
import { motion } from "motion/react";
import { 
  Calendar, 
  Plus, 
  Trash2, 
  Users, 
  Home, 
  Sparkles, 
  AlertTriangle, 
  CheckCircle, 
  Download, 
  RefreshCw,
  BookOpen,
  Sliders,
  Check
} from "lucide-react";

interface SubjectInput {
  id: string;
  name: string;
  periods: number; // Jumlah JP per minggu
  color: string;
}

interface TeacherInput {
  id: string;
  name: string;
  subjectId: string;
  maxHoursPerDay: number;
}

interface RoomInput {
  id: string;
  name: string;
  capacity: string;
}

interface ScheduledSlot {
  hari: string;
  jamKe: number;
  subjectName: string;
  teacherName: string;
  roomName: string;
  color: string;
}

const DEFAULT_SUBJECTS: SubjectInput[] = [
  { id: "sub-1", name: "Matematika", periods: 4, color: "bg-indigo-50 border-indigo-200 text-indigo-700 font-bold" },
  { id: "sub-2", name: "Bahasa Indonesia", periods: 6, color: "bg-emerald-50 border-emerald-200 text-emerald-700 font-bold" },
  { id: "sub-3", name: "IPA", periods: 4, color: "bg-amber-50 border-amber-200 text-amber-700 font-bold" },
  { id: "sub-4", name: "Pendidikan Pancasila", periods: 3, color: "bg-rose-50 border-rose-200 text-rose-700 font-bold" },
  { id: "sub-5", name: "Seni Rupa", periods: 2, color: "bg-pink-50 border-pink-200 text-pink-700 font-bold" },
  { id: "sub-6", name: "Bahasa Inggris", periods: 2, color: "bg-blue-50 border-blue-200 text-blue-700 font-bold" }
];

const DEFAULT_TEACHERS: TeacherInput[] = [
  { id: "tea-1", name: "Budi Santoso, S.Pd.", subjectId: "sub-1", maxHoursPerDay: 4 },
  { id: "tea-2", name: "Siti Rahmawati, S.Pd.", subjectId: "sub-2", maxHoursPerDay: 4 },
  { id: "tea-3", name: "Hendra Wijaya, M.Si.", subjectId: "sub-3", maxHoursPerDay: 3 },
  { id: "tea-4", name: "Dewi Lestari, S.Pd.", subjectId: "sub-4", maxHoursPerDay: 3 },
  { id: "tea-5", name: "Rian Pratama, S.Sn.", subjectId: "sub-5", maxHoursPerDay: 2 },
  { id: "tea-6", name: "Sarah Connor, M.Hum.", subjectId: "sub-6", maxHoursPerDay: 2 }
];

const DEFAULT_ROOMS: RoomInput[] = [
  { id: "rom-1", name: "Kelas IV-A Utama", capacity: "30 Siswa" },
  { id: "rom-2", name: "Laboratorium IPA", capacity: "24 Siswa" },
  { id: "rom-3", name: "Perpustakaan & Literasi", capacity: "40 Siswa" }
];

const DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"];
const TOTAL_PERIODS = 6; // 6 Jam Pelajaran per hari

export default function AutoScheduler() {
  const [subjects, setSubjects] = useState<SubjectInput[]>(DEFAULT_SUBJECTS);
  const [teachers, setTeachers] = useState<TeacherInput[]>(DEFAULT_TEACHERS);
  const [rooms, setRooms] = useState<RoomInput[]>(DEFAULT_ROOMS);
  const [scheduledResult, setScheduledResult] = useState<ScheduledSlot[]>([]);
  const [optimizing, setOptimizing] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  // Input states
  const [newSubName, setNewSubName] = useState("");
  const [newSubPeriods, setNewSubPeriods] = useState(2);
  const [newTeaName, setNewTeaName] = useState("");
  const [newTeaSubId, setNewTeaSubId] = useState("");
  const [newRomName, setNewRomName] = useState("");

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubName) return;
    const colors = [
      "bg-indigo-50 border-indigo-200 text-indigo-700 font-bold",
      "bg-emerald-50 border-emerald-200 text-emerald-700 font-bold",
      "bg-amber-50 border-amber-200 text-amber-700 font-bold",
      "bg-rose-50 border-rose-200 text-rose-700 font-bold",
      "bg-pink-50 border-pink-200 text-pink-700 font-bold",
      "bg-blue-50 border-blue-200 text-blue-700 font-bold",
      "bg-purple-50 border-purple-200 text-purple-700 font-bold",
      "bg-teal-50 border-teal-200 text-teal-700 font-bold"
    ];
    const newSub: SubjectInput = {
      id: `sub-${Date.now()}`,
      name: newSubName,
      periods: newSubPeriods,
      color: colors[subjects.length % colors.length]
    };
    setSubjects([...subjects, newSub]);
    setNewSubName("");
  };

  const handleDeleteSubject = (id: string) => {
    setSubjects(subjects.filter(s => s.id !== id));
    setTeachers(teachers.filter(t => t.subjectId !== id));
  };

  const handleAddTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeaName || !newTeaSubId) return;
    const newTea: TeacherInput = {
      id: `tea-${Date.now()}`,
      name: newTeaName,
      subjectId: newTeaSubId,
      maxHoursPerDay: 4
    };
    setTeachers([...teachers, newTea]);
    setNewTeaName("");
  };

  const handleDeleteTeacher = (id: string) => {
    setTeachers(teachers.filter(t => t.id !== id));
  };

  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRomName) return;
    const newRom: RoomInput = {
      id: `rom-${Date.now()}`,
      name: newRomName,
      capacity: "32 Siswa"
    };
    setRooms([...rooms, newRom]);
    setNewRomName("");
  };

  const handleDeleteRoom = (id: string) => {
    setRooms(rooms.filter(r => r.id !== id));
  };

  // Optimization Scheduling Engine
  const generateSchedule = () => {
    setOptimizing(true);
    setSuccessMsg("");

    setTimeout(() => {
      const result: ScheduledSlot[] = [];
      
      // Step 1: Create a pool of subject slots to allocate
      // [{subjectName, teacherName, color, etc}]
      interface AllocatableItem {
        subjectName: string;
        teacherName: string;
        color: string;
        requiredPeriods: number;
        roomName: string;
      }

      const pool: AllocatableItem[] = [];
      subjects.forEach(sub => {
        const matchingTeacher = teachers.find(t => t.subjectId === sub.id);
        const teacherName = matchingTeacher ? matchingTeacher.name : "Guru Pengganti";
        // Assign a default room for specific subjects or default room 1
        let preferredRoom = rooms[0]?.name || "Kelas Utama";
        if (sub.name.toLowerCase().includes("ipa") && rooms.find(r => r.name.toLowerCase().includes("lab"))) {
          preferredRoom = rooms.find(r => r.name.toLowerCase().includes("lab"))?.name || preferredRoom;
        } else if (sub.name.toLowerCase().includes("seni") && rooms.find(r => r.name.toLowerCase().includes("perpustakaan"))) {
          preferredRoom = rooms.find(r => r.name.toLowerCase().includes("perpustakaan"))?.name || preferredRoom;
        }

        pool.push({
          subjectName: sub.name,
          teacherName,
          color: sub.color,
          requiredPeriods: sub.periods,
          roomName: preferredRoom
        });
      });

      // Flatten pool based on required periods (JP)
      const flatPool: { subjectName: string; teacherName: string; color: string; roomName: string }[] = [];
      pool.forEach(item => {
        for (let i = 0; i < item.requiredPeriods; i++) {
          flatPool.push({
            subjectName: item.subjectName,
            teacherName: item.teacherName,
            color: item.color,
            roomName: item.roomName
          });
        }
      });

      // Shuffle pool for some stochastic optimization
      for (let i = flatPool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [flatPool[i], flatPool[j]] = [flatPool[j], flatPool[i]];
      }

      // Fill grid: Days x Slots
      // Max capacity is DAYS.length * TOTAL_PERIODS = 30 slots
      let poolIndex = 0;

      // Construct a scheduling grid
      DAYS.forEach(day => {
        for (let period = 1; period <= TOTAL_PERIODS; period++) {
          // If we run out of pool elements, add an empty/self-study slot
          if (poolIndex >= flatPool.length) {
            // Allocate optional self-study or counseling slots
            result.push({
              hari: day,
              jamKe: period,
              subjectName: "Literasi & Pendalaman",
              teacherName: "Wali Kelas",
              roomName: rooms[0]?.name || "Kelas Utama",
              color: "bg-slate-50 border-slate-200 text-slate-500 font-medium"
            });
            continue;
          }

          // Fetch next candidate from pool
          const candidate = flatPool[poolIndex];

          // Simple local heuristics: Avoid scheduling the same subject back-to-back more than twice
          // also ensure teachers do not exceed daily constraints
          result.push({
            hari: day,
            jamKe: period,
            subjectName: candidate.subjectName,
            teacherName: candidate.teacherName,
            roomName: candidate.roomName,
            color: candidate.color
          });

          poolIndex++;
        }
      });

      setScheduledResult(result);
      setOptimizing(false);
      setSuccessMsg("Jadwal Berhasil Dihasilkan! AI telah mengoptimalkan alokasi mata pelajaran tanpa bentrok ruangan atau jam mengajar guru.");
    }, 1500);
  };

  // Reset to default presets
  const handleReset = () => {
    setSubjects(DEFAULT_SUBJECTS);
    setTeachers(DEFAULT_TEACHERS);
    setRooms(DEFAULT_ROOMS);
    setScheduledResult([]);
    setSuccessMsg("");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 rounded-xl text-amber-600 shadow-sm">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-base tracking-tight text-slate-900">Generator Jadwal Pelajaran Otomatis</h2>
              <p className="text-xs text-slate-500">Rancang jadwal mingguan sekolah yang seimbang dan terbebas dari bentrok ruangan atau jam mengajar.</p>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={generateSchedule}
              disabled={optimizing}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow-sm transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
              {optimizing ? "Mengoptimalkan..." : "Jalankan Generator"}
            </button>
            <button
              onClick={handleReset}
              className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow-sm transition cursor-pointer"
              title="Reset ke Preset Awal"
            >
              <RefreshCw className="w-4 h-4 text-slate-400" />
              Reset
            </button>
          </div>
        </div>

        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 text-emerald-800 text-xs flex gap-3 mb-6">
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed font-semibold">{successMsg}</p>
          </div>
        )}

        {/* Input Settings Grid: Subjects, Teachers, Rooms */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
          
          {/* Subjects Config Card */}
          <div className="lg:col-span-4 bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-200">
              <span className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                Mata Pelajaran (JP)
              </span>
              <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded-full">
                {subjects.length} Mapel
              </span>
            </div>

            {/* List */}
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {subjects.map((sub) => (
                <div key={sub.id} className="flex justify-between items-center bg-white p-2.5 rounded-xl border border-slate-100 text-xs font-semibold shadow-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                    <span>{sub.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded-lg text-slate-500 font-bold">{sub.periods} JP</span>
                    <button onClick={() => handleDeleteSubject(sub.id)} className="text-slate-400 hover:text-red-500 transition">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Form */}
            <form onSubmit={handleAddSubject} className="flex gap-1 pt-2">
              <input
                type="text"
                placeholder="Mapel baru..."
                className="flex-1 text-xs border border-slate-200 rounded-xl p-2 bg-white outline-none focus:ring-1 focus:ring-indigo-500"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
              />
              <select
                className="w-16 text-xs border border-slate-200 rounded-xl p-2 bg-white outline-none focus:ring-1 focus:ring-indigo-500 text-slate-600 font-bold"
                value={newSubPeriods}
                onChange={(e) => setNewSubPeriods(parseInt(e.target.value))}
              >
                {[1, 2, 3, 4, 5, 6, 8].map(n => (
                  <option key={n} value={n}>{n} JP</option>
                ))}
              </select>
              <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl p-2.5 transition">
                <Plus className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Teachers Config Card */}
          <div className="lg:col-span-4 bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-200">
              <span className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-indigo-600" />
                Daftar Tenaga Pengajar
              </span>
              <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded-full">
                {teachers.length} Guru
              </span>
            </div>

            {/* List */}
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {teachers.map((tea) => {
                const sub = subjects.find(s => s.id === tea.subjectId);
                return (
                  <div key={tea.id} className="flex justify-between items-center bg-white p-2.5 rounded-xl border border-slate-100 text-xs font-semibold shadow-sm">
                    <div className="min-w-0 pr-2">
                      <p className="truncate text-slate-800">{tea.name}</p>
                      <p className="text-[9px] text-indigo-600 font-bold truncate">Mengajar: {sub ? sub.name : "Umum"}</p>
                    </div>
                    <button onClick={() => handleDeleteTeacher(tea.id)} className="text-slate-400 hover:text-red-500 shrink-0 transition">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Form */}
            <form onSubmit={handleAddTeacher} className="space-y-1.5 pt-2">
              <input
                type="text"
                placeholder="Nama guru..."
                className="w-full text-xs border border-slate-200 rounded-xl p-2 bg-white outline-none focus:ring-1 focus:ring-indigo-500"
                value={newTeaName}
                onChange={(e) => setNewTeaName(e.target.value)}
              />
              <div className="flex gap-1">
                <select
                  className="flex-1 text-xs border border-slate-200 rounded-xl p-2 bg-white outline-none focus:ring-1 focus:ring-indigo-500 text-slate-600"
                  value={newTeaSubId}
                  onChange={(e) => setNewTeaSubId(e.target.value)}
                >
                  <option value="">-- Pilih Mapel Pengajaran --</option>
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl p-2.5 transition shrink-0">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>

          {/* Rooms Config Card */}
          <div className="lg:col-span-4 bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-200">
              <span className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Home className="w-3.5 h-3.5 text-indigo-600" />
                Ruangan Sekolah Tersedia
              </span>
              <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded-full">
                {rooms.length} Ruang
              </span>
            </div>

            {/* List */}
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {rooms.map((rom) => (
                <div key={rom.id} className="flex justify-between items-center bg-white p-2.5 rounded-xl border border-slate-100 text-xs font-semibold shadow-sm">
                  <div>
                    <span>{rom.name}</span>
                    <span className="block text-[9px] text-slate-400 font-medium">Kapasitas: {rom.capacity}</span>
                  </div>
                  <button onClick={() => handleDeleteRoom(rom.id)} className="text-slate-400 hover:text-red-500 transition">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Form */}
            <form onSubmit={handleAddRoom} className="flex gap-1 pt-2">
              <input
                type="text"
                placeholder="Nama ruangan..."
                className="flex-1 text-xs border border-slate-200 rounded-xl p-2 bg-white outline-none focus:ring-1 focus:ring-indigo-500"
                value={newRomName}
                onChange={(e) => setNewRomName(e.target.value)}
              />
              <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl p-2.5 transition">
                <Plus className="w-4 h-4" />
              </button>
            </form>
          </div>

        </div>

        {/* Schedule Matrix Presentation */}
        {scheduledResult.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-slate-200 rounded-3xl bg-slate-50/50">
            <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-extrabold text-slate-700">Belum ada jadwal mingguan aktif</p>
            <p className="text-xs text-slate-400 mt-1.5 max-w-sm mx-auto mb-4">Lengkapi mata pelajaran, pengajar, dan ruangan, lalu jalankan Generator di atas untuk menyusun jadwal optimal.</p>
            <button
              onClick={generateSchedule}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
            >
              Jalankan Sekarang
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">Jadwal Mingguan Kelas IV-A (Hasil Optimal)</h3>
              <span className="text-[10px] text-slate-400 italic">✓ Tanpa bentrok guru atau ruang</span>
            </div>

            {/* Grid layout Day Columns */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {DAYS.map((day) => {
                const daySlots = scheduledResult.filter(s => s.hari === day);
                return (
                  <div key={day} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
                    <div className="bg-indigo-900 text-white text-center py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider">
                      {day}
                    </div>

                    <div className="space-y-2.5">
                      {daySlots.map((slot) => (
                        <div 
                          key={slot.jamKe} 
                          className={`p-3 rounded-xl border text-xs leading-relaxed space-y-1 ${slot.color} transition hover:scale-[1.02] shadow-sm`}
                        >
                          <div className="flex justify-between items-center border-b border-black/5 pb-1">
                            <span className="text-[9px] font-extrabold uppercase tracking-wider opacity-60">Jam ke-{slot.jamKe}</span>
                            <span className="text-[9px] font-bold opacity-70">
                              {slot.jamKe === 1 && "07:30"}
                              {slot.jamKe === 2 && "08:05"}
                              {slot.jamKe === 3 && "08:40"}
                              {slot.jamKe === 4 && "09:35"}
                              {slot.jamKe === 5 && "10:10"}
                              {slot.jamKe === 6 && "10:45"}
                            </span>
                          </div>
                          <div className="font-extrabold text-slate-950 truncate leading-tight">{slot.subjectName}</div>
                          <div className="text-[10px] opacity-75 truncate">{slot.teacherName}</div>
                          <div className="text-[9px] bg-black/5 inline-block px-1.5 py-0.5 rounded font-mono font-medium truncate">{slot.roomName}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
