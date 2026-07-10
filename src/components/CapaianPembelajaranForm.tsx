import React, { useState, useEffect } from "react";
import { CapaianPembelajaran, SessionContext } from "../types";
import { BookOpen, AlertCircle, Copy, Check } from "lucide-react";
import { motion } from "motion/react";

interface CapaianPembelajaranFormProps {
  context: SessionContext;
  onContextChange: (newContext: SessionContext) => void;
}

export default function CapaianPembelajaranForm({ context, onContextChange }: CapaianPembelajaranFormProps) {
  const [fase, setFase] = useState(context.cp.fase || "Fase B (Kelas 3-4)");
  const [mapel, setMapel] = useState(context.cp.mapel || "");
  const [teksCP, setTeksCP] = useState(context.cp.teksCP || "");
  const [copiedSample, setCopiedSample] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);

  // Sync with context if updated from parent
  useEffect(() => {
    const isDifferent = 
      context.cp.fase !== fase ||
      context.cp.mapel !== mapel ||
      context.cp.teksCP !== teksCP;

    if (isDifferent) {
      setFase(context.cp.fase || "Fase B (Kelas 3-4)");
      setMapel(context.cp.mapel || context.guru.mapel || "");
      setTeksCP(context.cp.teksCP || "");
    }
  }, [context]);

  // Load draft on mount
  useEffect(() => {
    const savedDraft = localStorage.getItem("autodraft_cp_form");
    if (savedDraft) {
      try {
        const parsed = JSON.parse(savedDraft);
        setFase(parsed.fase);
        setMapel(parsed.mapel);
        setTeksCP(parsed.teksCP);

        const updatedCP: CapaianPembelajaran = {
          fase: parsed.fase,
          mapel: parsed.mapel,
          teksCP: parsed.teksCP,
          elemen: context.cp.elemen || ["Umum"],
        };

        onContextChange({
          ...context,
          cp: updatedCP,
        });

        setDraftRestored(true);
        setTimeout(() => setDraftRestored(false), 6000);
      } catch (e) {
        console.error("Gagal memulihkan draf CP:", e);
      }
    }
  }, []);

  // Save auto-draft every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (teksCP || mapel) {
        const draftData = { fase, mapel, teksCP };
        localStorage.setItem("autodraft_cp_form", JSON.stringify(draftData));

        window.dispatchEvent(new CustomEvent("autodraft-saved", {
          detail: { 
            type: "Capaian Pembelajaran (CP)", 
            timestamp: new Date().toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit', second: '2-digit' }) 
          }
        }));
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [fase, mapel, teksCP]);

  // When teacher's mapel in profile changes, default the CP mapel too
  useEffect(() => {
    if (context.guru.mapel && !mapel) {
      setMapel(context.guru.mapel);
    }
  }, [context.guru.mapel]);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();

    // Auto-detect elements or simple split (clean elements list by checking lines starting with capital letters or subheadings)
    const elementsList: string[] = [];
    const lines = teksCP.split("\n");
    lines.forEach(line => {
      const trimmed = line.trim();
      if (trimmed.length > 5 && trimmed.length < 50 && (trimmed.startsWith("Elemen") || trimmed.includes(":") || /^[A-Z]/.test(trimmed))) {
        elementsList.push(trimmed);
      }
    });

    const updatedCP: CapaianPembelajaran = {
      fase,
      mapel,
      teksCP,
      elemen: elementsList.length > 0 ? elementsList : ["Umum"],
    };

    onContextChange({
      ...context,
      cp: updatedCP,
    });

    // Save offline backup
    localStorage.setItem("offline_cp", JSON.stringify(updatedCP));
  };

  const loadSampleCP = () => {
    const sample = `Membaca dan Memirsa:
Peserta didik mampu memahami instruksi lisan dan teks tertulis sederhana tentang topik lingkungan kelas. Mereka dapat mengekstrak informasi detail dari deskripsi cerita pendek bergambar.

Berbicara dan Mempresentasikan:
Peserta didik mampu memperkenalkan diri secara formal, menjawab pertanyaan tentang hobi mereka dengan kalimat lengkap, serta melakukan presentasi lisan singkat tentang benda kesayangan di depan kelas dengan artikulasi yang jelas.

Menulis dan Mempresentasikan:
Peserta didik mampu menyusun draf cerita fiksi mini sebanyak 3-5 kalimat runtut menggunakan tanda baca titik dan huruf kapital secara tepat.`;

    setTeksCP(sample);
    setFase("Fase B (Kelas 3-4)");
    setMapel("Bahasa Indonesia");
    setCopiedSample(true);
    setTimeout(() => setCopiedSample(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
      className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden"
      id="cp-form-card"
    >
      <div className="bg-slate-50 border-b border-slate-200 px-6 py-5 flex items-center justify-between text-slate-900">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-50 rounded-xl text-emerald-600 shadow-sm">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-extrabold text-base tracking-tight text-slate-900">Capaian Pembelajaran (CP)</h2>
            <p className="text-xs text-slate-500">Tempel teks Capaian Pembelajaran resmi di sini</p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadSampleCP}
          className="text-xs bg-white hover:bg-slate-50 text-indigo-600 border border-slate-200 px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition cursor-pointer font-semibold shadow-sm"
        >
          {copiedSample ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          Contoh Teks CP
        </button>
      </div>

      <form onSubmit={handleApply} className="p-6 space-y-4">
        {draftRestored && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-emerald-50 border border-emerald-100 p-4 rounded-2xl flex items-center gap-3 text-emerald-800 text-xs font-semibold"
          >
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Sistem Auto-Drafting: Draf Capaian Pembelajaran Anda telah dipulihkan secara otomatis dari penyimpanan lokal.</span>
          </motion.div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Fase Pembelajaran *</label>
            <select
              className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white outline-none transition"
              value={fase}
              onChange={(e) => setFase(e.target.value)}
            >
              <option value="Fase A (Kelas 1-2)">Fase A (Kelas 1-2)</option>
              <option value="Fase B (Kelas 3-4)">Fase B (Kelas 3-4)</option>
              <option value="Fase C (Kelas 5-6)">Fase C (Kelas 5-6)</option>
              <option value="Fase D (Kelas 7-9)">Fase D (Kelas 7-9)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Mata Pelajaran CP *</label>
            <input
              type="text"
              required
              className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
              placeholder="e.g. Bahasa Indonesia"
              value={mapel}
              onChange={(e) => setMapel(e.target.value)}
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="block text-xs font-medium text-slate-500">Teks Capaian Pembelajaran (CP) *</label>
            <span className="text-[10px] text-slate-400">Tempel utuh dari dokumen resmi</span>
          </div>
          <textarea
            required
            className="w-full text-sm border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition h-44 font-mono leading-relaxed"
            placeholder="Membaca dan Memirsa:
Peserta didik mampu memahami..."
            value={teksCP}
            onChange={(e) => setTeksCP(e.target.value)}
          />
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3 text-amber-800">
          <AlertCircle className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
          <p className="text-xs leading-relaxed">
            <strong>Rekomendasi:</strong> Tempel teks CP secara terperinci, termasuk per elemen jika ada. AI akan menganalisis teks ini untuk memecahnya menjadi daftar Tujuan Pembelajaran (TP) yang terstruktur dan terukur di tab <strong>Analisis CP</strong>.
          </p>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-bold transition cursor-pointer shadow-sm"
          >
            <Check className="w-4 h-4" />
            Terapkan & Update CP Sesi
          </button>
        </div>
      </form>
    </motion.div>
  );
}
