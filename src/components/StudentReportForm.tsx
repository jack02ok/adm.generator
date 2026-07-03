import React, { useState } from "react";
import { motion } from "motion/react";
import { 
  FileText, 
  User, 
  Plus, 
  Trash2, 
  Award, 
  Activity, 
  Check, 
  Printer, 
  Sparkles, 
  PlusCircle, 
  FileCheck2,
  AlertCircle
} from "lucide-react";

interface SubjectGrade {
  mapel: string;
  nilai: number;
  keterangan: string;
}

interface StudentReport {
  id: string;
  nama: string;
  nis: string;
  kelas: string;
  templateType: string; // "Academic", "Social", "Comprehensive", "Talent"
  grades: SubjectGrade[];
  kehadiran: {
    hadir: number;
    sakit: number;
    izin: number;
    alpa: number;
  };
  catatanPerilaku: string;
  rekomendasi: string;
  tanggalRapor: string;
}

interface StudentReportFormProps {
  context: any;
}

const TEMPLATE_PRESETS = [
  {
    id: "comprehensive",
    name: "Rapor Komprehensif (Kurikulum Merdeka)",
    description: "Template standar lengkap mencakup nilai akademik, kehadiran, karakter, dan saran pengembangan.",
    defaultGrades: [
      { mapel: "Bahasa Indonesia", nilai: 85, keterangan: "Menunjukkan penguasaan sangat baik dalam menulis cerita pendek." },
      { mapel: "Matematika", nilai: 78, keterangan: "Cukup menguasai materi pecahan desimal, perlu latihan soal cerita." },
      { mapel: "Ilmu Pengetahuan Alam (IPA)", nilai: 88, keterangan: "Sangat baik dalam memahami siklus hidup makhluk hidup." },
      { mapel: "Pancasila (PPKn)", nilai: 92, keterangan: "Sangat baik dalam menerapkan nilai gotong royong di sekolah." }
    ],
    defaultBehavior: "Menunjukkan perilaku santun, sangat kooperatif dalam diskusi kelompok, dan memiliki empati tinggi terhadap teman sekelas.",
    defaultRekomendasi: "Pertahankan ketekunan belajarnya. Disarankan untuk meluangkan waktu 15 menit setiap hari untuk membaca buku non-pelajaran guna memperluas kosakata."
  },
  {
    id: "academic",
    name: "Fokus Prestasi Akademik",
    description: "Template ringkas yang memprioritaskan pencapaian nilai mata pelajaran dan evaluasi kognitif.",
    defaultGrades: [
      { mapel: "Bahasa Indonesia", nilai: 90, keterangan: "Luar biasa dalam mengonstruksi gagasan utama teks eksplanasi." },
      { mapel: "Matematika", nilai: 95, keterangan: "Istimewa. Menyelesaikan soal logika dan geometri dengan sangat cepat." },
      { mapel: "Sains & Teknologi", nilai: 89, keterangan: "Memiliki pemahaman mendalam tentang konsep gaya dan gerak." }
    ],
    defaultBehavior: "Fokus selama jam pelajaran, memiliki rasa ingin tahu yang tinggi, serta rajin mengumpulkan tugas tepat waktu.",
    defaultRekomendasi: "Terus asah bakat akademiknya dengan mengikuti kompetisi sains sekolah atau klub matematika untuk menyalurkan potensi besarnya."
  },
  {
    id: "social",
    name: "Karakter & Sosial-Perilaku",
    description: "Template evaluasi perkembangan sosial, kemandirian, kepemimpinan, dan nilai Pancasila.",
    defaultGrades: [
      { mapel: "Sikap Spiritual", nilai: 90, keterangan: "Selalu memulai aktivitas dengan doa, taat beribadah." },
      { mapel: "Sikap Sosial / Karakter", nilai: 88, keterangan: "Sangat aktif membantu teman, menjadi mediator konflik yang baik." },
      { mapel: "Kreativitas & Seni", nilai: 85, keterangan: "Kreatif menuangkan ide dalam proyek seni visual kelompok." }
    ],
    defaultBehavior: "Menjadi pemimpin alami di kelas. Menghargai keberagaman, aktif memelihara kebersihan kelas, serta memiliki sopan santun yang luar biasa kepada guru.",
    defaultRekomendasi: "Karakter kepemimpinannya sangat baik. Disarankan untuk aktif dalam kegiatan kepramukaan atau dokter kecil sekolah untuk memperluas jiwa kepemimpinannya."
  }
];

export default function StudentReportForm({ context }: StudentReportFormProps) {
  const [reports, setReports] = useState<StudentReport[]>(() => {
    const saved = localStorage.getItem("guru_student_reports");
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { return []; }
    }
    return [
      {
        id: "rep-1",
        nama: "Alamsyah Nugraha",
        nis: "20260012",
        kelas: context.guru.kelas || "Fase B - Kelas IV",
        templateType: "comprehensive",
        grades: [
          { mapel: "Bahasa Indonesia", nilai: 88, keterangan: "Sangat baik dalam menceritakan kembali cerita rumpang." },
          { mapel: "Matematika", nilai: 82, keterangan: "Sangat baik dalam operasi hitung perkalian bersusun." },
          { mapel: "IPA", nilai: 85, keterangan: "Memahami bagian tubuh tumbuhan dan fungsinya dengan sangat baik." }
        ],
        kehadiran: { hadir: 18, sakit: 1, izin: 1, alpa: 0 },
        catatanPerilaku: "Alamsyah adalah anak yang periang dan suka menolong teman. Ia menunjukkan sikap sopan yang konsisten selama pembelajaran.",
        rekomendasi: "Pertahankan antusiasme belajar yang tinggi. Latih terus kemampuan berhitung cepat secara mandiri di rumah.",
        tanggalRapor: "2026-06-20"
      },
      {
        id: "rep-2",
        nama: "Siti Khalisah",
        nis: "20260034",
        kelas: context.guru.kelas || "Fase B - Kelas IV",
        templateType: "academic",
        grades: [
          { mapel: "Bahasa Indonesia", nilai: 94, keterangan: "Luar biasa dalam menyusun kalimat efektif dan membaca nyaring." },
          { mapel: "Matematika", nilai: 96, keterangan: "Sempurna dalam mengerjakan soal penalaran logika matematika." },
          { mapel: "IPA", nilai: 90, keterangan: "Memahami konsep pelestarian lingkungan dengan sangat komprehensif." }
        ],
        kehadiran: { hadir: 20, sakit: 0, izin: 0, alpa: 0 },
        catatanPerilaku: "Siti memiliki konsentrasi belajar yang sangat tinggi. Ia selalu aktif menjawab pertanyaan pemantik dan rajin mencatat.",
        rekomendasi: "Pertahankan prestasi luar biasa ini. Teruslah membaca buku fiksi maupun non-fiksi untuk menambah pengetahuan luar sekolah.",
        tanggalRapor: "2026-06-20"
      }
    ];
  });

  const [activeReportId, setActiveReportId] = useState<string>(reports[0]?.id || "");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("comprehensive");

  // New report form state
  const [newNama, setNewNama] = useState("");
  const [newNis, setNewNis] = useState("");
  const [newKelas, setNewKelas] = useState(context.guru.kelas || "Kelas IV-A");
  const [showAddForm, setShowAddForm] = useState(false);

  const activeReport = reports.find(r => r.id === activeReportId) || reports[0];

  const saveToStorage = (updated: StudentReport[]) => {
    setReports(updated);
    localStorage.setItem("guru_student_reports", JSON.stringify(updated));
  };

  const handleSelectTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    if (!activeReport) return;
    const template = TEMPLATE_PRESETS.find(t => t.id === templateId);
    if (!template) return;

    const updated = reports.map(r => {
      if (r.id === activeReport.id) {
        return {
          ...r,
          templateType: templateId,
          grades: [...template.defaultGrades],
          catatanPerilaku: template.defaultBehavior,
          rekomendasi: template.defaultRekomendasi
        };
      }
      return r;
    });
    saveToStorage(updated);
  };

  const handleAddReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNama) return;
    const template = TEMPLATE_PRESETS.find(t => t.id === selectedTemplateId) || TEMPLATE_PRESETS[0];

    const newRep: StudentReport = {
      id: `rep-${Date.now()}`,
      nama: newNama,
      nis: newNis || `202600${Math.floor(Math.random() * 90) + 10}`,
      kelas: newKelas || context.guru.kelas || "Kelas IV",
      templateType: selectedTemplateId,
      grades: [...template.defaultGrades],
      kehadiran: { hadir: 18, sakit: 0, izin: 0, alpa: 0 },
      catatanPerilaku: template.defaultBehavior,
      rekomendasi: template.defaultRekomendasi,
      tanggalRapor: new Date().toISOString().split("T")[0]
    };

    const updated = [...reports, newRep];
    saveToStorage(updated);
    setActiveReportId(newRep.id);
    setNewNama("");
    setNewNis("");
    setShowAddForm(false);
  };

  const handleDeleteReport = (id: string) => {
    const updated = reports.filter(r => r.id !== id);
    saveToStorage(updated);
    if (activeReportId === id && updated.length > 0) {
      setActiveReportId(updated[0].id);
    }
  };

  const handleUpdateGrade = (index: number, field: keyof SubjectGrade, value: any) => {
    if (!activeReport) return;
    const updatedGrades = [...activeReport.grades];
    updatedGrades[index] = {
      ...updatedGrades[index],
      [field]: field === "nilai" ? Math.min(100, Math.max(0, parseInt(value) || 0)) : value
    };

    const updated = reports.map(r => {
      if (r.id === activeReport.id) {
        return { ...r, grades: updatedGrades };
      }
      return r;
    });
    saveToStorage(updated);
  };

  const handleAddSubjectRow = () => {
    if (!activeReport) return;
    const updatedGrades = [...activeReport.grades, { mapel: "Mata Pelajaran Baru", nilai: 80, keterangan: "Menunjukkan pemahaman yang baik." }];
    const updated = reports.map(r => {
      if (r.id === activeReport.id) {
        return { ...r, grades: updatedGrades };
      }
      return r;
    });
    saveToStorage(updated);
  };

  const handleDeleteSubjectRow = (index: number) => {
    if (!activeReport) return;
    const updatedGrades = activeReport.grades.filter((_, i) => i !== index);
    const updated = reports.map(r => {
      if (r.id === activeReport.id) {
        return { ...r, grades: updatedGrades };
      }
      return r;
    });
    saveToStorage(updated);
  };

  const handleUpdateKehadiran = (field: "hadir" | "sakit" | "izin" | "alpa", value: number) => {
    if (!activeReport) return;
    const updatedKehadiran = { ...activeReport.kehadiran, [field]: Math.max(0, value) };
    const updated = reports.map(r => {
      if (r.id === activeReport.id) {
        return { ...r, kehadiran: updatedKehadiran };
      }
      return r;
    });
    saveToStorage(updated);
  };

  const handleUpdateText = (field: "catatanPerilaku" | "rekomendasi" | "nama" | "nis" | "kelas" | "tanggalRapor", value: string) => {
    if (!activeReport) return;
    const updated = reports.map(r => {
      if (r.id === activeReport.id) {
        return { ...r, [field]: value };
      }
      return r;
    });
    saveToStorage(updated);
  };

  const handlePrint = () => {
    window.print();
  };

  // Helper for predicate
  const getPredikat = (nilai: number) => {
    if (nilai >= 90) return { label: "Sangat Baik (A)", color: "text-indigo-600 bg-indigo-50" };
    if (nilai >= 80) return { label: "Baik (B)", color: "text-emerald-600 bg-emerald-50" };
    if (nilai >= 70) return { label: "Cukup (C)", color: "text-amber-600 bg-amber-50" };
    return { label: "Perlu Bimbingan (D)", color: "text-red-600 bg-red-50" };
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
            <div className="p-2.5 bg-indigo-50 rounded-xl text-indigo-600 shadow-sm">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-base tracking-tight text-slate-900">Asisten Template & Rapor Siswa</h2>
              <p className="text-xs text-slate-500">Sesuaikan draf laporan capaian belajar, sikap, dan saran guru secara instan.</p>
            </div>
          </div>

          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow-sm transition cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              Siswa Baru
            </button>
            {activeReport && (
              <button
                onClick={handlePrint}
                className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow-sm transition cursor-pointer"
              >
                <Printer className="w-4 h-4 text-indigo-600" />
                Cetak Rapor
              </button>
            )}
          </div>
        </div>

        {/* Add Report Modal-style card inline */}
        {showAddForm && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            onSubmit={handleAddReport}
            className="bg-slate-50 rounded-2xl p-5 border border-slate-200 mb-6 space-y-4"
          >
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">Tambah Draf Rapor Siswa</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nama Siswa *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Alamsyah Nugraha"
                  className="w-full text-xs border border-slate-200 rounded-xl p-2.5 bg-white outline-none focus:ring-1 focus:ring-indigo-500"
                  value={newNama}
                  onChange={(e) => setNewNama(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">NISN / NIS</label>
                <input
                  type="text"
                  placeholder="e.g. 20260113"
                  className="w-full text-xs border border-slate-200 rounded-xl p-2.5 bg-white outline-none focus:ring-1 focus:ring-indigo-500"
                  value={newNis}
                  onChange={(e) => setNewNis(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Kelas *</label>
                <input
                  type="text"
                  placeholder="e.g. IV-A"
                  className="w-full text-xs border border-slate-200 rounded-xl p-2.5 bg-white outline-none focus:ring-1 focus:ring-indigo-500"
                  value={newKelas}
                  onChange={(e) => setNewKelas(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Gunakan Model Preset Laporan</label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {TEMPLATE_PRESETS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTemplateId(t.id)}
                    className={`p-3 text-left rounded-xl border text-xs transition cursor-pointer ${
                      selectedTemplateId === t.id 
                        ? "bg-indigo-50/50 border-indigo-500 text-indigo-950" 
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <div className="font-bold mb-0.5">{t.name}</div>
                    <div className="text-[10px] opacity-80 leading-snug">{t.description.substring(0, 50)}...</div>
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 text-xs font-semibold border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-bold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 cursor-pointer shadow-sm"
              >
                Buat Draf Rapor
              </button>
            </div>
          </motion.form>
        )}

        {/* Student Selector Row */}
        {reports.length > 0 && (
          <div className="mb-6">
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Pilih Draf Siswa Aktif:</label>
            <div className="flex flex-wrap gap-1.5">
              {reports.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setActiveReportId(r.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer border ${
                    activeReport?.id === r.id
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-100"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{r.nama}</span>
                  {reports.length > 1 && (
                    <span 
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Hapus draf rapor untuk ${r.nama}?`)) {
                          handleDeleteReport(r.id);
                        }
                      }}
                      className="ml-1 opacity-60 hover:opacity-100 hover:text-red-300 transition text-[10px]"
                      title="Hapus draf"
                    >
                      ✕
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {reports.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-slate-200 rounded-2xl">
            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-700">Belum ada draf rapor siswa</p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">Klik tombol "Siswa Baru" untuk memicu draf rapor pertama anda berdasarkan template terstruktur.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Editor Panel - 5 Columns */}
            <div className="lg:col-span-5 space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-950 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  Pengaturan & Penyesuaian
                </h3>
                <p className="text-[10px] text-slate-400">Sesuaikan isian di bawah ini untuk melihat langsung perubahannya di rapor.</p>
              </div>

              {/* Template Switcher */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-500 uppercase">Model Laporan / Template</label>
                <div className="flex flex-col gap-1.5">
                  {TEMPLATE_PRESETS.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => handleSelectTemplate(t.id)}
                      className={`w-full text-left p-3 rounded-2xl border text-xs transition flex items-start gap-2.5 cursor-pointer ${
                        activeReport.templateType === t.id 
                          ? "bg-indigo-50/50 border-indigo-200 text-indigo-950 ring-1 ring-indigo-500" 
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${activeReport.templateType === t.id ? "border-indigo-600" : "border-slate-300"}`}>
                        {activeReport.templateType === t.id && <div className="w-2 h-2 rounded-full bg-indigo-600" />}
                      </div>
                      <div>
                        <div className="font-bold">{t.name}</div>
                        <div className="text-[9px] opacity-75 leading-tight mt-0.5">{t.description}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Identity Edits */}
              <div className="space-y-3 bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider">Biodata Siswa</span>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nama</label>
                    <input
                      type="text"
                      className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white outline-none focus:ring-1 focus:ring-indigo-500"
                      value={activeReport.nama}
                      onChange={(e) => handleUpdateText("nama", e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">NISN</label>
                    <input
                      type="text"
                      className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white outline-none focus:ring-1 focus:ring-indigo-500"
                      value={activeReport.nis}
                      onChange={(e) => handleUpdateText("nis", e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Kelas</label>
                    <input
                      type="text"
                      className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white outline-none focus:ring-1 focus:ring-indigo-500"
                      value={activeReport.kelas}
                      onChange={(e) => handleUpdateText("kelas", e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tgl Rapor</label>
                    <input
                      type="date"
                      className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white outline-none focus:ring-1 focus:ring-indigo-500"
                      value={activeReport.tanggalRapor}
                      onChange={(e) => handleUpdateText("tanggalRapor", e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Presence Edits */}
              <div className="space-y-2 bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider">Rekap Kehadiran (Hari)</span>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-1 font-semibold">Hadir</label>
                    <input
                      type="number"
                      className="w-full text-center text-xs border border-slate-200 rounded-lg p-1.5 bg-white outline-none"
                      value={activeReport.kehadiran.hadir}
                      onChange={(e) => handleUpdateKehadiran("hadir", parseInt(e.target.value) || 0)}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-1 font-semibold">Sakit</label>
                    <input
                      type="number"
                      className="w-full text-center text-xs border border-slate-200 rounded-lg p-1.5 bg-white outline-none"
                      value={activeReport.kehadiran.sakit}
                      onChange={(e) => handleUpdateKehadiran("sakit", parseInt(e.target.value) || 0)}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-1 font-semibold">Izin</label>
                    <input
                      type="number"
                      className="w-full text-center text-xs border border-slate-200 rounded-lg p-1.5 bg-white outline-none"
                      value={activeReport.kehadiran.izin}
                      onChange={(e) => handleUpdateKehadiran("izin", parseInt(e.target.value) || 0)}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-1 font-semibold">Alpa</label>
                    <input
                      type="number"
                      className="w-full text-center text-xs border border-slate-200 rounded-lg p-1.5 bg-white outline-none"
                      value={activeReport.kehadiran.alpa}
                      onChange={(e) => handleUpdateKehadiran("alpa", parseInt(e.target.value) || 0)}
                    />
                  </div>
                </div>
              </div>

              {/* Behavior & Recs */}
              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Catatan Perkembangan Perilaku & Karakter</label>
                  <textarea
                    className="w-full h-20 text-xs border border-slate-200 rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-indigo-500 leading-relaxed resize-none bg-white"
                    value={activeReport.catatanPerilaku}
                    onChange={(e) => handleUpdateText("catatanPerilaku", e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Rekomendasi / Saran Guru</label>
                  <textarea
                    className="w-full h-20 text-xs border border-slate-200 rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-indigo-500 leading-relaxed resize-none bg-white"
                    value={activeReport.rekomendasi}
                    onChange={(e) => handleUpdateText("rekomendasi", e.target.value)}
                  />
                </div>
              </div>

            </div>

            {/* Preview Sheet Panel - 7 Columns */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm relative overflow-hidden print:border-none print:shadow-none print:p-0" id="print-section">
              {/* Report Header */}
              <div className="text-center border-b-2 border-slate-900 pb-5 mb-5">
                <h2 className="font-extrabold text-base uppercase text-slate-900 tracking-tight leading-snug">
                  {context.sekolah.nama ? context.sekolah.nama : "SD NEGERI CONTOH PROV. INDONESIA"}
                </h2>
                <p className="text-[10px] text-slate-500 uppercase font-semibold">
                  {context.sekolah.alamat ? context.sekolah.alamat : "Jl. Merdeka Nusantara No. 42"} | NPSN: {context.sekolah.npsn || "-"}
                </p>
                <div className="mt-3 inline-block bg-slate-950 text-white px-3 py-1 rounded text-[10px] font-bold tracking-wider uppercase">
                  Laporan Hasil Capaian Pembelajaran Siswa (DRAF)
                </div>
              </div>

              {/* Rapor Metadata Grid */}
              <div className="grid grid-cols-2 gap-4 text-xs mb-6 text-slate-800">
                <div className="space-y-1">
                  <div className="flex"><span className="w-24 font-bold">Nama Peserta</span><span className="mr-1">:</span><span className="font-semibold">{activeReport.nama || "-"}</span></div>
                  <div className="flex"><span className="w-24 font-bold">NISN / NIS</span><span className="mr-1">:</span><span>{activeReport.nis || "-"}</span></div>
                </div>
                <div className="space-y-1">
                  <div className="flex"><span className="w-24 font-bold">Kelas</span><span className="mr-1">:</span><span>{activeReport.kelas || "-"}</span></div>
                  <div className="flex"><span className="w-24 font-bold">Tahun Ajaran</span><span className="mr-1">:</span><span>{context.tahunAjaran.tahun} ({context.tahunAjaran.semester})</span></div>
                </div>
              </div>

              {/* Table of Grades */}
              <div className="mb-6">
                <div className="flex justify-between items-center mb-2">
                  <h4 className="text-xs font-bold uppercase text-slate-900 tracking-wider flex items-center gap-1">
                    <Award className="w-4 h-4 text-indigo-600" />
                    A. Capaian Nilai Akademik
                  </h4>
                  <button
                    onClick={handleAddSubjectRow}
                    className="text-[10px] text-indigo-600 font-bold hover:underline flex items-center gap-1 cursor-pointer print:hidden"
                  >
                    <Plus className="w-3 h-3" /> Tambah Baris Mapel
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-300 rounded-xl">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-700 border-b border-slate-300">
                        <th className="p-2.5 font-bold border-r border-slate-300 w-8 text-center">No</th>
                        <th className="p-2.5 font-bold border-r border-slate-300 w-44">Mata Pelajaran</th>
                        <th className="p-2.5 font-bold border-r border-slate-300 w-16 text-center">Nilai</th>
                        <th className="p-2.5 font-bold border-r border-slate-300 w-28 text-center">Predikat</th>
                        <th className="p-2.5 font-bold">Deskripsi Capaian Kompetensi</th>
                        <th className="p-2.5 w-8 print:hidden"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300">
                      {activeReport.grades.map((g, idx) => {
                        const pred = getPredikat(g.nilai);
                        return (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="p-2.5 border-r border-slate-300 text-center">{idx + 1}</td>
                            <td className="p-2.5 border-r border-slate-300 font-semibold text-slate-900">
                              <input
                                type="text"
                                className="w-full bg-transparent border-none p-0 outline-none focus:ring-1 focus:ring-indigo-500 font-semibold"
                                value={g.mapel}
                                onChange={(e) => handleUpdateGrade(idx, "mapel", e.target.value)}
                              />
                            </td>
                            <td className="p-2.5 border-r border-slate-300 text-center font-bold">
                              <input
                                type="number"
                                className="w-12 bg-transparent border-none p-0 outline-none text-center focus:ring-1 focus:ring-indigo-500 font-bold"
                                value={g.nilai}
                                onChange={(e) => handleUpdateGrade(idx, "nilai", e.target.value)}
                              />
                            </td>
                            <td className="p-2 border-r border-slate-300 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${pred.color}`}>
                                {pred.label}
                              </span>
                            </td>
                            <td className="p-2.5 text-slate-600 leading-relaxed text-[11px]">
                              <textarea
                                className="w-full bg-transparent border-none p-0 outline-none focus:ring-1 focus:ring-indigo-500 leading-relaxed resize-none h-12"
                                value={g.keterangan}
                                onChange={(e) => handleUpdateGrade(idx, "keterangan", e.target.value)}
                              />
                            </td>
                            <td className="p-1 text-center print:hidden">
                              <button
                                onClick={() => handleDeleteSubjectRow(idx)}
                                className="text-slate-400 hover:text-red-600 transition"
                                title="Hapus Mapel"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Behavior and Presence section in grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                
                {/* Behavior block */}
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                  <h4 className="text-xs font-bold uppercase text-slate-900 tracking-wider mb-2 flex items-center gap-1">
                    <Activity className="w-4 h-4 text-indigo-600" />
                    B. Karakter & Perilaku
                  </h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed italic">
                    "{activeReport.catatanPerilaku || "Sikap dan karakter siswa dinilai sangat baik dan kooperatif selama pembelajaran."}"
                  </p>
                </div>

                {/* Attendance table */}
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold uppercase text-slate-900 tracking-wider mb-2 flex items-center gap-1">
                      <FileCheck2 className="w-4 h-4 text-indigo-600" />
                      C. Rekap Absensi
                    </h4>
                    <div className="grid grid-cols-4 gap-2 text-center text-xs text-slate-700 bg-white p-2 rounded-xl border border-slate-100">
                      <div><span className="block font-bold">Hadir</span><span className="text-[11px]">{activeReport.kehadiran.hadir} Hari</span></div>
                      <div><span className="block font-bold text-amber-600">Sakit</span><span className="text-[11px]">{activeReport.kehadiran.sakit} Hari</span></div>
                      <div><span className="block font-bold text-blue-600">Izin</span><span className="text-[11px]">{activeReport.kehadiran.izin} Hari</span></div>
                      <div><span className="block font-bold text-red-600">Alpa</span><span className="text-[11px]">{activeReport.kehadiran.alpa} Hari</span></div>
                    </div>
                  </div>
                  <div className="text-[9px] text-slate-400 text-right mt-2">
                    Kehadiran Efektif: {activeReport.kehadiran.hadir + activeReport.kehadiran.sakit + activeReport.kehadiran.izin + activeReport.kehadiran.alpa} hari
                  </div>
                </div>

              </div>

              {/* Recommendation block */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 mb-6">
                <h4 className="text-xs font-bold uppercase text-slate-900 tracking-wider mb-2 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-indigo-600" />
                  D. Rekomendasi & Saran Pembimbing
                </h4>
                <p className="text-[11px] text-slate-700 leading-relaxed">
                  {activeReport.rekomendasi || "Tingkatkan partisipasi aktif dalam forum kelas."}
                </p>
              </div>

              {/* Signatures Row */}
              <div className="grid grid-cols-2 gap-4 text-xs text-center pt-8 border-t border-slate-200 text-slate-800">
                <div>
                  <p>Mengetahui,</p>
                  <p className="font-bold">Orang Tua / Wali Murid</p>
                  <div className="h-16"></div>
                  <p className="font-bold underline">............................................</p>
                </div>
                <div>
                  <p>Jakarta, {activeReport.tanggalRapor ? new Date(activeReport.tanggalRapor).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "20 Juni 2026"}</p>
                  <p className="font-bold">Wali Kelas {context.guru.kelas || "Kelas IV"}</p>
                  <div className="h-16 flex items-center justify-center">
                    <span className="text-[10px] text-slate-300 italic border border-slate-100 p-1 font-mono">Paraf Digital</span>
                  </div>
                  <p className="font-bold underline">{context.guru.nama || "Siti Rahmawati, S.Pd."}</p>
                  <p className="text-[10px] text-slate-500">NIP: {context.guru.nip || "-"}</p>
                </div>
              </div>

            </div>

          </div>
        )}
      </div>
    </motion.div>
  );
}
