import React, { useState } from "react";
import { motion } from "motion/react";
import { 
  ClipboardList, 
  FileSpreadsheet, 
  FileText, 
  CheckSquare, 
  Calendar, 
  PlusCircle, 
  Sparkles, 
  Check, 
  ChevronRight, 
  Info,
  CalendarCheck,
  Mail,
  Users,
  AlertCircle,
  Clock
} from "lucide-react";
import { DocumentType } from "../types";

interface AcademicEvent {
  id: string;
  title: string;
  date: string;
  category: "holiday" | "exam" | "meeting" | "event";
  description: string;
}

interface AdminCategoriesProps {
  events: AcademicEvent[];
  analyzedTPsLength: number;
  onGenerateDocument: (type: DocumentType) => void;
  onNavigateTab: (tab: string) => void;
  generating: boolean;
}

interface AdminDocDetails {
  title: string;
  shortDesc: string;
  importance: string;
  frequency: string;
  docType?: DocumentType;
  relatedCalendarCategory?: "holiday" | "exam" | "meeting" | "event";
  autoFillLogic: string;
}

interface AdminGroup {
  id: string;
  name: string;
  description: string;
  color: string;
  borderColor: string;
  icon: React.ReactNode;
  items: AdminDocDetails[];
}

export default function AdminCategories({ 
  events, 
  analyzedTPsLength, 
  onGenerateDocument, 
  onNavigateTab,
  generating 
}: AdminCategoriesProps) {
  const [activeGroup, setActiveGroup] = useState<string>("all");

  const GROUPS: AdminGroup[] = [
    {
      id: "perencanaan",
      name: "I. Perencanaan Pembelajaran",
      description: "Berkas administratif penyusunan program belajar-mengajar sebelum tahun ajaran dimulai.",
      color: "bg-indigo-50/70 text-indigo-900",
      borderColor: "border-indigo-100",
      icon: <ClipboardList className="w-5 h-5 text-indigo-600" />,
      items: [
        {
          title: "Silabus / Alur Tujuan Pembelajaran (ATP)",
          shortDesc: "Peta besar kompetensi dasar dan urutan materi ajar sepanjang satu fase pembelajaran.",
          importance: "Kompas utama guru untuk mengajar secara sistematis tanpa keluar jalur kurikulum.",
          frequency: "Disusun sekali di awal tahun ajaran.",
          docType: DocumentType.ANALISIS_CP,
          autoFillLogic: "Mengambil data Capaian Pembelajaran (CP) dan membaginya ke dalam semester."
        },
        {
          title: "Modul Ajar / Rencana Pelaksanaan Pembelajaran (RPP+)",
          shortDesc: "Rencana detail skenario pembelajaran di kelas untuk satu atau beberapa pertemuan.",
          importance: "Menjabarkan aktivitas konkret siswa secara logis (Pembuka, Inti: Memahami-Mengaplikasi-Merefleksi, Penutup) dan asesmennya.",
          frequency: "Disusun setiap kali akan mengajarkan satu sub-materi baru.",
          docType: DocumentType.MODUL_AJAR,
          autoFillLogic: "Membaca preferensi metode (Klasik, Diferensiasi, Inkuiri, Praktik) serta karakteristik siswa."
        },
        {
          title: "Program Tahunan (Prota)",
          shortDesc: "Rencana distribusi alokasi jam pelajaran (JP) untuk mencapai semua TP dalam satu tahun ajaran.",
          importance: "Membantu memastikan seluruh materi kurikulum selesai diajarkan dalam waktu satu tahun.",
          frequency: "Dibuat di awal tahun ajaran.",
          docType: DocumentType.PROTA,
          relatedCalendarCategory: "holiday",
          autoFillLogic: "Secara otomatis mengurangi JP pada minggu-minggu libur sekolah yang diinput di Kalender Pendidikan."
        },
        {
          title: "Program Semester (Prosem)",
          shortDesc: "Pemetaan detail rencana penyampaian materi (TP) ke kolom minggu-minggu aktif dalam satu semester.",
          importance: "Instrumen taktis mingguan guru untuk mengontrol progres pembelajaran nyata.",
          frequency: "Dibuat setiap awal semester.",
          docType: DocumentType.PROSEM,
          relatedCalendarCategory: "exam",
          autoFillLogic: "Otomatis memblokir minggu ujian (UTS/UAS) dan libur nasional di tabel pemetaan mingguan."
        }
      ]
    },
    {
      id: "pelaksanaan",
      name: "II. Pelaksanaan Pembelajaran",
      description: "Dokumen operasional harian guru saat melakukan KBM (Kegiatan Belajar Mengajar) di sekolah.",
      color: "bg-emerald-50/70 text-emerald-950",
      borderColor: "border-emerald-100",
      icon: <Calendar className="w-5 h-5 text-emerald-600" />,
      items: [
        {
          title: "Jadwal Pelajaran Mingguan",
          shortDesc: "Struktur pembagian waktu mengajar harian yang seimbang dari hari Senin hingga Jumat.",
          importance: "Menata koordinasi penggunaan ruang kelas, lab, serta jadwal istirahat siswa agar tertib.",
          frequency: "Diperbarui setiap semester atau awal tahun.",
          docType: DocumentType.JADWAL_AJAR,
          autoFillLogic: "Menghitung durasi jam pelajaran SD (35 menit per jam) secara runtut."
        },
        {
          title: "Jurnal Harian Mengajar Guru",
          shortDesc: "Buku catatan harian pelaksanaan KBM, tingkat pencapaian siswa, serta kendala nyata di kelas.",
          importance: "Media refleksi pedagogis mandiri guru untuk merancang perbaikan kualitas mengajar.",
          frequency: "Diisi setiap hari setelah sesi KBM selesai.",
          docType: DocumentType.JURNAL_HARIAN,
          relatedCalendarCategory: "holiday",
          autoFillLogic: "Jika tanggal pengisian bertepatan dengan libur atau ujian nasional di kalender, isi jurnal akan terisi otomatis dengan hari non-efektif tersebut."
        },
        {
          title: "Presensi Kehadiran Siswa",
          shortDesc: "Format rekapitulasi kehadiran siswa (Hadir, Sakit, Izin, Alpa) secara rutin bulanan.",
          importance: "Sebagai dasar penegakan disiplin siswa dan kelayakan pemberian evaluasi.",
          frequency: "Dicatat harian, direkap secara bulanan.",
          docType: DocumentType.PRESENSI,
          autoFillLogic: "Menyediakan persentase kehadiran aktual dari nama-nama siswa secara otomatis."
        }
      ]
    },
    {
      id: "evaluasi",
      name: "III. Penilaian & Evaluasi",
      description: "Rangkaian berkas perekaman, pengukuran, dan pelaporan pencapaian kompetensi siswa.",
      color: "bg-purple-50/70 text-purple-950",
      borderColor: "border-purple-100",
      icon: <CheckSquare className="w-5 h-5 text-purple-600" />,
      items: [
        {
          title: "Kriteria Ketercapaian Tujuan Pembelajaran (KKTP)",
          shortDesc: "Rumusan kriteria penilaian kualitatif untuk mengukur apakah siswa telah mencapai ketuntasan TP.",
          importance: "Menggantikan model KKM dengan rubrik bertingkat (Belum Berkembang, Berkembang, Mahir).",
          frequency: "Disusun per kompetensi/TP.",
          docType: DocumentType.KKTP,
          autoFillLogic: "Menganalisis kompetensi esensial dari TP aktif untuk menyusun indikator kelulusan."
        },
        {
          title: "Buku Nilai Siswa",
          shortDesc: "Rekapitulasi nilai sumatif dan deskriptif pencapaian nilai per TP sepanjang semester.",
          importance: "Data otentik penyusunan deskripsi capaian kompetensi pada rapor akhir.",
          frequency: "Diperbarui secara berkala setelah penilaian unit.",
          docType: DocumentType.BUKU_NILAI,
          autoFillLogic: "Menghitung rata-rata nilai sumatif dan menyusun kalimat deskripsi rapor otomatis menggunakan AI."
        },
        {
          title: "Laporan Hasil Belajar (Rapor)",
          shortDesc: "Laporan resmi pencapaian kurikuler, afektif, dan ekstrakurikuler siswa untuk dilaporkan ke wali murid.",
          importance: "Dokumen akuntabilitas profesional sekolah kepada masyarakat dan orang tua siswa.",
          frequency: "Diserahkan setiap akhir semester.",
          autoFillLogic: "Memanfaatkan prapemetaan kalender untuk menjadwalkan tanggal penyerahan raport.",
          relatedCalendarCategory: "exam"
        }
      ]
    },
    {
      id: "kelembagaan",
      name: "IV. Kelembagaan & Persuratan",
      description: "Surat menyurat dan dokumen formal sekolah pendukung kegiatan kesiswaan serta kedinasan guru.",
      color: "bg-amber-50/70 text-amber-950",
      borderColor: "border-amber-100",
      icon: <Mail className="w-5 h-5 text-amber-600" />,
      items: [
        {
          title: "Surat Edaran Wali Murid",
          shortDesc: "Surat resmi sekolah kepada orang tua murid menginformasikan agenda sekolah penting terdekat.",
          importance: "Menghubungkan komunikasi aktif sekolah dan wali murid terkait pengumuman libur atau ujian.",
          frequency: "Dibuat setiap ada agenda besar sekolah.",
          docType: DocumentType.SURAT_EDARAN,
          relatedCalendarCategory: "holiday",
          autoFillLogic: "Otomatis memindai Kalender Pendidikan untuk menarik tanggal libur semester atau jadwal ujian terdekat dan menyusun draf surat resmi."
        },
        {
          title: "Surat Undangan Rapat Sekolah",
          shortDesc: "Undangan formal pelaksanaan rapat koordinasi guru, dewan sekolah, maupun komite orang tua.",
          importance: "Sarana legal mengumpulkan dewan rapat demi menyepakati kebijakan akademis sekolah.",
          frequency: "Sesuai kebutuhan rapat dewan sekolah.",
          docType: DocumentType.UNDANGAN_RAPAT,
          relatedCalendarCategory: "meeting",
          autoFillLogic: "Secara cerdas memindai tanggal rapat guru yang terdaftar di Kalender Akademik untuk memformulasikan waktu, tempat, dan bahasan agenda rapat."
        }
      ]
    }
  ];

  const filteredGroups = activeGroup === "all" 
    ? GROUPS 
    : GROUPS.filter(g => g.id === activeGroup);

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-8"
    >
      {/* Educational Calendar Integration Status Widget */}
      <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        {/* Background glow decorator */}
        <div className="absolute right-0 top-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 bottom-0 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3.5 max-w-2xl text-left">
            <span className="bg-indigo-500/30 text-indigo-300 border border-indigo-500/20 px-3.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5">
              <CalendarCheck className="w-3.5 h-3.5 animate-pulse" />
              Status Sinkronisasi & Otomatisasi Kalender
            </span>
            <h2 className="text-xl md:text-2xl font-extrabold tracking-tight">
              Integrasi Kalender Pendidikan Aktif
            </h2>
            <p className="text-xs text-indigo-100 leading-relaxed">
              Semua tanggal penting (hari libur, jadwal ujian, rapat guru) yang Anda daftarkan di menu <strong>Kalender Akademik</strong> akan <strong>otomatis tersaring dan mengisi</strong> berkas administrasi yang Anda generate.
            </p>

            {/* Event pill indicators */}
            <div className="flex flex-wrap gap-2.5 pt-2">
              <span className="bg-slate-800/80 border border-slate-700/50 px-2.5 py-1 rounded-xl text-[10px] font-bold text-slate-300 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                {events.filter(e => e.category === "holiday").length} Hari Libur
              </span>
              <span className="bg-slate-800/80 border border-slate-700/50 px-2.5 py-1 rounded-xl text-[10px] font-bold text-slate-300 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                {events.filter(e => e.category === "exam").length} Periode Ujian
              </span>
              <span className="bg-slate-800/80 border border-slate-700/50 px-2.5 py-1 rounded-xl text-[10px] font-bold text-slate-300 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                {events.filter(e => e.category === "meeting").length} Rapat Guru/Komite
              </span>
              <span className="bg-slate-800/80 border border-slate-700/50 px-2.5 py-1 rounded-xl text-[10px] font-bold text-slate-300 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {events.filter(e => e.category === "event").length} Acara Sekolah
              </span>
            </div>
          </div>

          <div className="shrink-0 flex flex-col gap-2.5 w-full lg:w-auto">
            {events.length === 0 ? (
              <button
                onClick={() => onNavigateTab("CALENDAR")}
                className="bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold px-5 py-3 rounded-2xl shadow-lg shadow-amber-500/15 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Calendar className="w-4.5 h-4.5" />
                Input Agenda Penting Pertama
              </button>
            ) : (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-2 text-center text-xs text-indigo-200">
                <div className="font-extrabold text-white text-base">{events.length} Agenda Penting</div>
                <div className="text-[10px] text-slate-300">Siap diintegrasikan ke Dokumen Guru</div>
                <button
                  onClick={() => onNavigateTab("CALENDAR")}
                  className="w-full bg-white/10 hover:bg-white/20 border border-white/10 text-white text-[10px] font-bold py-1.5 px-3 rounded-lg mt-2 transition cursor-pointer"
                >
                  Kelola Kalender
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main categories listing view */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="text-left">
            <h3 className="font-extrabold text-slate-900 text-lg tracking-tight">Katalog Kategori Administrasi Guru</h3>
            <p className="text-xs text-slate-500">Materi lengkap klasifikasi dokumen administrasi guru sekolah dasar di Indonesia berdasarkan fungsionalitas.</p>
          </div>

          {/* Group Filter bar */}
          <div className="flex flex-wrap gap-1 bg-slate-50 p-1.5 rounded-2xl border border-slate-100 shrink-0">
            <button
              onClick={() => setActiveGroup("all")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeGroup === "all"
                  ? "bg-white text-indigo-700 shadow-sm border border-slate-100"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Semua Kelompok
            </button>
            {GROUPS.map(g => (
              <button
                key={g.id}
                onClick={() => setActiveGroup(g.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeGroup === g.id
                    ? "bg-white text-indigo-700 shadow-sm border border-slate-100"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {g.name.split(". ")[1]}
              </button>
            ))}
          </div>
        </div>

        {/* Group Cards */}
        <div className="space-y-8">
          {filteredGroups.map(group => (
            <div key={group.id} className="space-y-4">
              <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100/50">
                {group.icon}
                <div className="text-left">
                  <h4 className="font-extrabold text-sm text-slate-900 uppercase tracking-tight">{group.name}</h4>
                  <p className="text-[10.5px] text-slate-400">{group.description}</p>
                </div>
              </div>

              {/* Items Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {group.items.map((item, index) => {
                  const hasEventsInCalendar = item.relatedCalendarCategory 
                    ? events.some(e => e.category === item.relatedCalendarCategory)
                    : true;

                  return (
                    <div 
                      key={index} 
                      className="bg-white border border-slate-100 rounded-2xl p-5 hover:shadow-md transition-all duration-300 flex flex-col justify-between gap-4 text-left group"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h5 className="font-extrabold text-xs text-slate-900 tracking-tight group-hover:text-indigo-600 transition leading-snug">
                            {item.title}
                          </h5>
                          <span className="text-[9px] font-bold text-slate-400 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-md shrink-0">
                            {item.frequency}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                          {item.shortDesc}
                        </p>

                        <div className="pt-2 text-[10px] text-slate-600 bg-slate-50 border border-slate-100 p-3 rounded-xl space-y-1">
                          <strong className="text-slate-700 block text-[9px] uppercase tracking-wider">Peran Penting (Pedagogis):</strong>
                          <p className="leading-normal">{item.importance}</p>
                        </div>
                      </div>

                      {/* Calendar auto fill logic notation */}
                      <div className="border-t border-slate-100 pt-3 space-y-2">
                        <div className="flex items-start gap-2 text-[10px] text-indigo-950/80 font-semibold bg-indigo-50/50 border border-indigo-100/30 p-2.5 rounded-xl">
                          <Sparkles className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                          <div className="space-y-0.5 leading-normal">
                            <span className="font-extrabold text-indigo-900 text-[9px] uppercase tracking-wide block">Otomatisasi Kalender Pendidikan:</span>
                            <p>{item.autoFillLogic}</p>
                            
                            {item.relatedCalendarCategory && (
                              <div className="mt-1 flex items-center gap-1.5">
                                <span className={`w-1.5 h-1.5 rounded-full ${
                                  hasEventsInCalendar ? "bg-emerald-500" : "bg-amber-500"
                                }`} />
                                <span className="text-[8.5px] font-extrabold text-slate-500">
                                  {hasEventsInCalendar 
                                    ? `Aktif: Membaca agenda ${item.relatedCalendarCategory} dari Kalender Anda.`
                                    : `Peringatan: Belum ada agenda ${item.relatedCalendarCategory} di Kalender.`}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Generate triggers if document type is mapable */}
                        {item.docType && (
                          <button
                            onClick={() => {
                              if (item.docType === DocumentType.PROTA || item.docType === DocumentType.PROSEM || item.docType === DocumentType.JURNAL_HARIAN || item.docType === DocumentType.SURAT_EDARAN || item.docType === DocumentType.UNDANGAN_RAPAT) {
                                if (analyzedTPsLength === 0 && item.docType !== DocumentType.SURAT_EDARAN && item.docType !== DocumentType.UNDANGAN_RAPAT) {
                                  alert("Lakukan Analisis CP terlebih dahulu untuk mengaktifkan data Tujuan Pembelajaran (TP).");
                                  onNavigateTab("CP_TEXT");
                                  return;
                                }
                              }
                              onGenerateDocument(item.docType);
                            }}
                            disabled={generating}
                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-extrabold py-2 rounded-xl text-center flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shadow-indigo-100 transition duration-200"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                            <span>Generasikan {item.title.split(" / ")[0]}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
