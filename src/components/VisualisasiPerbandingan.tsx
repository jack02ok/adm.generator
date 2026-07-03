import React from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Scale, AlertCircle } from "lucide-react";
import { motion } from "motion/react";

interface TPData {
  kode: string;
  rumusan: string;
  jp: number;
}

interface VisualisasiPerbandinganProps {
  data: TPData[];
}

export default function VisualisasiPerbandingan({ data }: VisualisasiPerbandinganProps) {
  if (!data || data.length === 0) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-center text-slate-500 text-xs no-print">
        Tidak ada data Tujuan Pembelajaran (TP) untuk divisualisasikan.
      </div>
    );
  }

  // Calculate stats
  const totalJP = data.reduce((sum, item) => sum + (item.jp || 0), 0);
  const avgJP = data.length > 0 ? (totalJP / data.length).toFixed(1) : "0";
  const jps = data.map(item => item.jp || 0);
  const maxJP = Math.max(...jps);
  const minJP = Math.min(...jps);

  const highestTPs = data.filter(item => (item.jp || 0) === maxJP).map(item => item.kode);
  const lowestTPs = data.filter(item => (item.jp || 0) === minJP).map(item => item.kode);

  // Analyze balance
  const imbalance = maxJP - minJP;
  let balanceStatus = "Seimbang";
  let balanceColor = "text-emerald-700 bg-emerald-50 border-emerald-200";
  let balanceDesc = "Beban mengajar terdistribusi dengan sangat baik di semua Tujuan Pembelajaran (TP). Hal ini memudahkan penyusunan modul ajar secara berkala.";

  if (imbalance >= 6) {
    balanceStatus = "Perlu Penyesuaian (Sangat Timpang)";
    balanceColor = "text-rose-700 bg-rose-50 border-rose-200";
    balanceDesc = "Terdapat ketimpangan beban JP yang sangat tinggi antar TP. Disarankan memecah TP dengan JP besar menjadi sub-TP agar durasi pembelajaran lebih proporsional.";
  } else if (imbalance >= 4) {
    balanceStatus = "Cukup Seimbang (Ketimpangan Sedang)";
    balanceColor = "text-amber-700 bg-amber-50 border-amber-200";
    balanceDesc = "Beban mengajar cukup bervariasi. Pastikan TP dengan JP tinggi didukung oleh rancangan asesmen formatif yang lebih mendalam.";
  }

  // Colors for bars
  const colors = [
    "#4f46e5", "#06b6d4", "#10b981", "#f59e0b", "#ec4899", 
    "#8b5cf6", "#3b82f6", "#14b8a6", "#f43f5e", "#10b981"
  ];

  const chartData = data.map((item, index) => ({
    name: item.kode,
    "Alokasi JP": item.jp,
    rumusan: item.rumusan,
    color: colors[index % colors.length]
  }));

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const dataPoint = payload[0].payload;
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl border border-slate-800 shadow-xl max-w-xs text-xs space-y-1">
          <p className="font-extrabold text-indigo-400">{dataPoint.name}</p>
          <p className="font-semibold text-[11px] leading-relaxed">{dataPoint.rumusan}</p>
          <p className="text-[10px] font-bold text-emerald-400">Alokasi: {dataPoint["Alokasi JP"]} JP</p>
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6 no-print"
      id="tp-workload-visualizer"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl shadow-sm">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-slate-900">Visualisasi Perbandingan Beban JP</h3>
            <p className="text-[11px] text-slate-500">Perbandingan alokasi Jam Pelajaran (JP) antar Tujuan Pembelajaran (TP) untuk menyeimbangkan beban mengajar di setiap fase.</p>
          </div>
        </div>
        <div className="text-[10px] bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full font-bold self-start sm:self-center">
          {data.length} Total TP
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Recharts Bar Chart */}
        <div className="lg:col-span-8 h-64 md:h-72 bg-slate-50/50 p-4 rounded-xl border border-slate-100 flex flex-col justify-center">
          <div className="w-full h-full min-h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  tick={{ fontSize: 10, fontWeight: "bold", fill: "#475569" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis 
                  tick={{ fontSize: 10, fontWeight: "bold", fill: "#475569" }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: "#f8fafc" }} />
                <Bar dataKey="Alokasi JP" radius={[6, 6, 0, 0]} maxBarSize={45}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Analytics Summary */}
        <div className="lg:col-span-4 space-y-4 flex flex-col justify-between">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-center shadow-sm">
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Beban</span>
              <span className="text-xl font-extrabold text-indigo-700">{totalJP} JP</span>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-center shadow-sm">
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Rata-Rata</span>
              <span className="text-xl font-extrabold text-slate-900">{avgJP} JP</span>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-100 rounded-xl p-3.5 space-y-2 text-xs shadow-sm">
            <div className="flex justify-between items-center pb-1.5 border-b border-slate-200/50">
              <span className="text-slate-400 font-bold">Beban Tertinggi ({maxJP} JP):</span>
              <span className="font-extrabold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">{highestTPs.join(", ")}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400 font-bold">Beban Terendah ({minJP} JP):</span>
              <span className="font-extrabold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md">{lowestTPs.join(", ")}</span>
            </div>
          </div>

          {/* Advisor Card */}
          <div className={`border rounded-xl p-4 space-y-1.5 ${balanceColor} shadow-sm`}>
            <div className="flex items-center gap-1.5 font-extrabold text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Status: {balanceStatus}</span>
            </div>
            <p className="text-[10px] leading-relaxed font-semibold opacity-90">{balanceDesc}</p>
          </div>
        </div>

      </div>
    </motion.div>
  );
}
