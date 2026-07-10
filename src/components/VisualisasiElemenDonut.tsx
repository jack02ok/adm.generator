import React, { useState } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { Layers, Clock, Scale, BookOpen, AlertCircle } from "lucide-react";
import { motion } from "motion/react";
import { LearningObjective } from "../types";

interface VisualisasiElemenDonutProps {
  analyzedTPs: LearningObjective[];
}

type ChartMetric = "TP" | "JP";

export default function VisualisasiElemenDonut({ analyzedTPs }: VisualisasiElemenDonutProps) {
  const [chartMetric, setChartMetric] = useState<ChartMetric>("JP");

  if (!analyzedTPs || analyzedTPs.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 text-center text-slate-500 text-xs shadow-sm">
        Tidak ada data Tujuan Pembelajaran (TP) untuk ringkasan elemen.
      </div>
    );
  }

  // Group by elemen and calculate total TP and JP
  const countsByElement: { [key: string]: { tpCount: number; jpSum: number } } = {};
  let totalTP = 0;
  let totalJP = 0;

  analyzedTPs.forEach(tp => {
    const el = tp.elemen || "Umum";
    const jpVal = Number(tp.jp) || 0;
    
    if (!countsByElement[el]) {
      countsByElement[el] = { tpCount: 0, jpSum: 0 };
    }
    countsByElement[el].tpCount += 1;
    countsByElement[el].jpSum += jpVal;
    
    totalTP += 1;
    totalJP += jpVal;
  });

  const COLORS = [
    "#4f46e5", // Indigo
    "#06b6d4", // Cyan
    "#10b981", // Emerald
    "#f59e0b", // Amber
    "#ec4899", // Pink
    "#8b5cf6", // Violet
    "#3b82f6", // Blue
    "#ef4444", // Red
  ];

  // Convert to chart data array
  const elementData = Object.keys(countsByElement).map((name, index) => {
    const info = countsByElement[name];
    return {
      name,
      tpCount: info.tpCount,
      jpSum: info.jpSum,
      color: COLORS[index % COLORS.length]
    };
  });

  // Decide current active value for pie chart
  const data = elementData.map(item => ({
    name: item.name,
    value: chartMetric === "TP" ? item.tpCount : item.jpSum,
    color: item.color,
    tpCount: item.tpCount,
    jpSum: item.jpSum
  }));

  const activeTotal = chartMetric === "TP" ? totalTP : totalJP;

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const dataPoint = payload[0].payload;
      const pct = activeTotal > 0 ? ((dataPoint.value / activeTotal) * 100).toFixed(1) : "0";
      return (
        <div className="bg-slate-900 text-white p-3.5 rounded-2xl border border-slate-800 shadow-xl text-xs space-y-1.5 z-50">
          <p className="font-extrabold text-indigo-400 max-w-[200px] break-words">{dataPoint.name}</p>
          <div className="space-y-0.5 text-[11px] text-slate-300 font-semibold">
            <p>Jumlah TP: <span className="text-white font-extrabold">{dataPoint.tpCount} TP</span></p>
            <p>Alokasi Waktu: <span className="text-white font-extrabold">{dataPoint.jpSum} JP</span></p>
            <p className="pt-1 border-t border-slate-800/80 text-indigo-300">
              Proporsi ({chartMetric}): {dataPoint.value} {chartMetric} ({pct}%)
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  // Determine balance status / recommendations
  const averageJp = elementData.length > 0 ? totalJP / elementData.length : 0;
  const standardDeviationThreshold = averageJp * 0.4; // Consider imbalanced if difference is high

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6"
      id="tp-donut-visualizer"
    >
      {/* Header with Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/80 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl shadow-sm">
            <Scale className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">Analisis Keseimbangan Beban Belajar</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Pastikan distribusi alokasi Jam Pelajaran (JP) seimbang untuk setiap elemen Capaian Pembelajaran.</p>
          </div>
        </div>

        {/* Toggle metric */}
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl self-start sm:self-center">
          <button
            onClick={() => setChartMetric("JP")}
            className={`px-3.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition cursor-pointer ${
              chartMetric === "JP"
                ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-xs"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            Alokasi JP
          </button>
          <button
            onClick={() => setChartMetric("TP")}
            className={`px-3.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition cursor-pointer ${
              chartMetric === "TP"
                ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-xs"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            Jumlah TP
          </button>
        </div>
      </div>

      {/* Donut and Legends Row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Pie/Donut Chart Container */}
        <div className="md:col-span-5 flex items-center justify-center relative h-48">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={75}
                paddingAngle={3}
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          
          {/* Central Donut Text */}
          <div className="absolute flex flex-col items-center justify-center">
            <span className="text-2xl font-black text-slate-800 dark:text-slate-100 leading-none">
              {activeTotal}
            </span>
            <span className="text-[9px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">
              Total {chartMetric}
            </span>
          </div>
        </div>

        {/* Custom Legend / List of Elements with Mini Progress */}
        <div className="md:col-span-7 space-y-2 max-h-48 overflow-y-auto custom-scrollbar pr-1">
          {elementData.map((item) => {
            const currentVal = chartMetric === "TP" ? item.tpCount : item.jpSum;
            const pct = activeTotal > 0 ? ((currentVal / activeTotal) * 100).toFixed(0) : "0";
            return (
              <div 
                key={item.name} 
                className="bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60 p-2.5 rounded-xl space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span 
                      className="w-2.5 h-2.5 rounded-full shrink-0" 
                      style={{ backgroundColor: item.color }} 
                    />
                    <span className="font-bold text-slate-700 dark:text-slate-300 truncate" title={item.name}>
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 pl-2">
                    <span className="font-black text-slate-950 dark:text-white">
                      {currentVal} {chartMetric}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-extrabold">
                      ({pct}%)
                    </span>
                  </div>
                </div>
                {/* Horizontal simple progress bar */}
                <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-500" 
                    style={{ 
                      backgroundColor: item.color, 
                      width: `${pct}%` 
                    }} 
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* CORE REQUEST: SUMMARY TABLE TABLE FOR ALOKASI JP BALANCE */}
      <div className="pt-2">
        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="bg-slate-50 dark:bg-slate-800/60 px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
            <span className="text-xs font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-500" />
              Tabel Alokasi Jam Pelajaran (JP) per Elemen
            </span>
            <span className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 px-2 py-0.5 rounded-lg text-[10px] font-bold">
              Total Beban: {totalJP} JP
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-400 font-extrabold uppercase tracking-wider text-[9px]">
                  <th className="py-3 px-4">Elemen CP</th>
                  <th className="py-3 px-3 text-center">Jumlah TP</th>
                  <th className="py-3 px-3 text-center">Total JP</th>
                  <th className="py-3 px-4 text-center">Rasio JP / TP</th>
                  <th className="py-3 px-4 text-center">Status Beban</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium bg-white dark:bg-slate-900">
                {elementData.map((item) => {
                  const jpPercentage = totalJP > 0 ? (item.jpSum / totalJP) * 100 : 0;
                  const ratio = item.tpCount > 0 ? (item.jpSum / item.tpCount).toFixed(1) : "0.0";
                  
                  // Status of workload
                  let statusText = "Seimbang";
                  let statusColor = "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-900/30";
                  
                  if (item.jpSum > averageJp + standardDeviationThreshold) {
                    statusText = "Sangat Tinggi";
                    statusColor = "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border border-red-200/50 dark:border-red-900/30";
                  } else if (item.jpSum < averageJp - standardDeviationThreshold) {
                    statusText = "Rendah";
                    statusColor = "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border border-amber-200/50 dark:border-amber-900/30";
                  }

                  return (
                    <tr key={item.name} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/20 transition">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                          <span className="font-bold text-slate-800 dark:text-slate-200 max-w-[220px] sm:max-w-xs truncate" title={item.name}>
                            {item.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-300 px-2 py-1 rounded-md text-[10px] font-extrabold">
                          {item.tpCount} TP
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-black text-slate-900 dark:text-white">
                        {item.jpSum} JP
                        <span className="text-[10px] text-slate-400 block font-normal">({jpPercentage.toFixed(0)}%)</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-slate-600 dark:text-slate-400 font-mono text-[11px] font-bold">
                          {ratio} JP/TP
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-[9px] font-extrabold uppercase tracking-wide inline-block ${statusColor}`}>
                          {statusText}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Analytical Advisory Note */}
      <div className="bg-indigo-50/50 dark:bg-slate-800/30 border border-indigo-100/50 dark:border-slate-800/80 rounded-2xl p-4 flex gap-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        <AlertCircle className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-extrabold text-indigo-900 dark:text-indigo-400">Rekomendasi Distribusi Beban Belajar:</p>
          <p className="font-medium text-[11px]">
            Elemen dengan status <span className="text-red-600 font-bold dark:text-red-400">Sangat Tinggi</span> dapat mengindikasikan materi padat atau terlalu banyak jam tatap muka. Sebaliknya, status <span className="text-amber-600 font-bold dark:text-amber-400">Rendah</span> berpotensi kurang terwakili dalam jadwal mingguan. Cek keterkaitan TP Anda pada Prota dan Prosem untuk penyesuaian yang proporsional.
          </p>
        </div>
      </div>
    </motion.div>
  );
}

