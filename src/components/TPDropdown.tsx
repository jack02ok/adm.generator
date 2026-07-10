import React, { useState, useRef, useEffect } from "react";
import { LearningObjective } from "../types";
import { 
  Edit2, 
  Check, 
  ChevronDown, 
  X, 
  Clock, 
  BookOpen, 
  Layers, 
  Plus, 
  Trash2,
  AlertCircle,
  Copy
} from "lucide-react";

interface TPDropdownProps {
  analyzedTPs: LearningObjective[];
  selectedTPCode: string;
  selectedTPCodes?: string[];
  onSelectTPCode: (code: string) => void;
  onSelectTPCodes?: (codes: string[]) => void;
  multiSelect?: boolean;
  onUpdateTP: (code: string, updatedFields: Partial<LearningObjective>) => void;
  onAddTP: (tp: LearningObjective) => void;
  onDeleteTP: (code: string) => void;
  sidebarMode?: boolean;
}

export default function TPDropdown({
  analyzedTPs,
  selectedTPCode,
  selectedTPCodes = [],
  onSelectTPCode,
  onSelectTPCodes,
  multiSelect = false,
  onUpdateTP,
  onAddTP,
  onDeleteTP,
  sidebarMode = false
}: TPDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hoveredTP, setHoveredTP] = useState<LearningObjective | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  
  // States for manual adding form
  const [isAdding, setIsAdding] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [newElement, setNewElement] = useState("");
  const [newRumusan, setNewRumusan] = useState("");
  const [newJP, setNewJP] = useState(4);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({});

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setIsAdding(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedTP = analyzedTPs.find(t => t.kode === selectedTPCode) || analyzedTPs[0];

  const handleStartEdit = (e: React.MouseEvent, t: LearningObjective) => {
    e.stopPropagation();
    setEditingCode(t.kode);
    setEditText(t.rumusan);
  };

  const handleSaveEdit = (e: React.MouseEvent | React.KeyboardEvent, code: string) => {
    e.stopPropagation();
    if (editText.trim()) {
      onUpdateTP(code, { rumusan: editText.trim() });
    }
    setEditingCode(null);
  };

  const handleCancelEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingCode(null);
  };

  const handleSelect = (code: string) => {
    if (editingCode) return; // Prevent selection while editing inline
    if (multiSelect && selectedTPCodes && onSelectTPCodes) {
      const isSelected = selectedTPCodes.includes(code);
      let updated: string[];
      if (isSelected) {
        updated = selectedTPCodes.filter(c => c !== code);
      } else {
        updated = [...selectedTPCodes, code];
      }
      onSelectTPCodes(updated);
    } else {
      onSelectTPCode(code);
      setIsOpen(false);
    }
  };

  const handleDuplicateClick = (e: React.MouseEvent, t: LearningObjective) => {
    e.stopPropagation();
    let count = 1;
    let baseCode = t.kode;
    
    // If it already ends with -copyX, let's clean it up
    const match = t.kode.match(/(.*)[-_]copy[-_]?(\d*)$/i);
    if (match) {
      baseCode = match[1];
    }
    
    let candidateCode = `${baseCode}-copy`;
    while (analyzedTPs.some(item => item.kode.toLowerCase() === candidateCode.toLowerCase())) {
      count++;
      candidateCode = `${baseCode}-copy${count}`;
    }

    const newTp: LearningObjective = {
      kode: candidateCode.toUpperCase(),
      elemen: t.elemen || "Umum",
      rumusan: `${t.rumusan} (Variasi)`,
      jp: t.jp || 4
    };

    onAddTP(newTp);
    onSelectTPCode(newTp.kode);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim() || !newRumusan.trim()) {
      alert("Kode TP dan Rumusan TP wajib diisi.");
      return;
    }

    // Check if code already exists
    if (analyzedTPs.some(t => t.kode.toLowerCase() === newCode.trim().toLowerCase())) {
      alert(`Tujuan Pembelajaran dengan kode ${newCode} sudah ada.`);
      return;
    }

    const newTp: LearningObjective = {
      kode: newCode.trim().toUpperCase(),
      elemen: newElement.trim() || "Umum",
      rumusan: newRumusan.trim(),
      jp: Number(newJP) || 4
    };

    onAddTP(newTp);
    onSelectTPCode(newTp.kode);
    
    // Reset form
    setNewCode("");
    setNewElement("");
    setNewRumusan("");
    setNewJP(4);
    setIsAdding(false);
  };

  const handleDeleteClick = (e: React.MouseEvent, code: string) => {
    e.stopPropagation();
    if (confirm(`Apakah Anda yakin ingin menghapus Tujuan Pembelajaran [${code}]?`)) {
      onDeleteTP(code);
      if (multiSelect && selectedTPCodes && onSelectTPCodes) {
        onSelectTPCodes(selectedTPCodes.filter(c => c !== code));
      }
      if (selectedTPCode === code) {
        // Select another TP if active was deleted
        const remaining = analyzedTPs.filter(t => t.kode !== code);
        if (remaining.length > 0) {
          onSelectTPCode(remaining[0].kode);
        } else {
          onSelectTPCode("");
        }
      }
    }
  };

  // Filtered TPs for searching
  const filteredTPs = analyzedTPs.filter(t => 
    t.kode.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.rumusan.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.elemen.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="relative w-full" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full text-left bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700 dark:text-slate-200 font-medium transition flex items-center justify-between cursor-pointer ${
          sidebarMode ? "text-[11px] py-2 px-2.5" : "text-xs"
        }`}
      >
        <div className="truncate flex-1 pr-2 text-left">
          {multiSelect ? (
            selectedTPCodes && selectedTPCodes.length > 0 ? (
              <span className="truncate block font-semibold text-slate-800 dark:text-slate-100">
                <strong className="text-indigo-600 dark:text-indigo-400">{selectedTPCodes.length} TP Terpilih: </strong>
                {selectedTPCodes.map(code => {
                  const found = analyzedTPs.find(t => t.kode === code);
                  return found ? found.kode : code;
                }).join(", ")}
              </span>
            ) : (
              <span className="text-slate-400 italic">Pilih Banyak Tujuan Pembelajaran (TP)</span>
            )
          ) : selectedTP ? (
            <span className="truncate block">
              <strong className="text-indigo-600 dark:text-indigo-400">[{selectedTP.kode}]</strong> {selectedTP.rumusan}
            </span>
          ) : (
            <span className="text-slate-400 italic">Pilih Tujuan Pembelajaran (TP)</span>
          )}
        </div>
        <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {/* Dropdown Menu Panel */}
      {isOpen && (
        <div className={`absolute left-0 right-0 mt-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 overflow-hidden flex flex-col max-h-[380px] min-w-[280px]`}>
          
          {/* Header & Search */}
          <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Cari TP..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="text-xs bg-slate-50 dark:bg-slate-800 border-none rounded-lg py-1.5 px-3 w-full outline-none text-slate-700 dark:text-slate-200 focus:ring-1 focus:ring-indigo-500/30"
                onClick={(e) => e.stopPropagation()}
              />
              
              <button
                type="button"
                onClick={() => setIsAdding(!isAdding)}
                className="p-1.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-950/80 rounded-lg shrink-0 transition cursor-pointer"
                title="Tambah TP Baru Secara Manual"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {multiSelect && onSelectTPCodes && (
              <div className="flex items-center justify-between pt-1 px-1 select-none" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => {
                    const allCodes = filteredTPs.map(t => t.kode);
                    const allSelected = allCodes.every(c => selectedTPCodes.includes(c));
                    if (allSelected) {
                      onSelectTPCodes(selectedTPCodes.filter(c => !allCodes.includes(c)));
                    } else {
                      const unique = Array.from(new Set([...selectedTPCodes, ...allCodes]));
                      onSelectTPCodes(unique);
                    }
                  }}
                  className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  {filteredTPs.length > 0 && filteredTPs.map(t => t.kode).every(c => selectedTPCodes.includes(c)) ? "Hapus Semua Pilihan" : "Pilih Semua Hasil"}
                </button>
                <span className="text-[10px] font-semibold text-slate-400">
                  {selectedTPCodes.length} Terpilih
                </span>
              </div>
            )}
          </div>

          {/* Form to Add TP Manually */}
          {isAdding && (
            <form onSubmit={handleAddSubmit} className="p-3 bg-indigo-50/50 dark:bg-indigo-950/20 border-b border-indigo-100 dark:border-indigo-950/40 space-y-2.5 text-left">
              <div className="flex items-center justify-between border-b border-indigo-100/50 dark:border-indigo-950/20 pb-1.5">
                <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider">Tambah TP Manual</span>
                <button type="button" onClick={() => setIsAdding(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[9px] font-bold text-slate-500 block mb-0.5">Kode TP:</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: TP-5"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    className="text-[10px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md p-1.5 w-full outline-none text-slate-700 dark:text-slate-200"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold text-slate-500 block mb-0.5">Estimasi JP:</label>
                  <input
                    type="number"
                    min="1"
                    value={newJP}
                    onChange={(e) => setNewJP(Number(e.target.value))}
                    className="text-[10px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md p-1.5 w-full outline-none text-slate-700 dark:text-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="text-[9px] font-bold text-slate-500 block mb-0.5">Elemen:</label>
                <input
                  type="text"
                  placeholder="Contoh: Pancasila, Bilangan, dll."
                  value={newElement}
                  onChange={(e) => setNewElement(e.target.value)}
                  className="text-[10px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md p-1.5 w-full outline-none text-slate-700 dark:text-slate-200"
                />
              </div>

              <div>
                <label className="text-[9px] font-bold text-slate-500 block mb-0.5">Rumusan TP (Kalimat Tujuan):</label>
                <textarea
                  required
                  placeholder="Ketik kalimat rumusan tujuan pembelajaran di sini..."
                  value={newRumusan}
                  onChange={(e) => setNewRumusan(e.target.value)}
                  className="text-[10px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md p-1.5 w-full h-12 outline-none text-slate-700 dark:text-slate-200 resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="px-2.5 py-1 text-[10px] text-slate-500 hover:text-slate-700 font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold px-3 py-1 rounded-md text-[10px] shadow-sm transition"
                >
                  Tambah TP
                </button>
              </div>
            </form>
          )}

          {/* TP Items List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 custom-scrollbar">
            {filteredTPs.length === 0 ? (
              <div className="p-6 text-center text-slate-400 italic text-[11px]">
                Tidak ada Tujuan Pembelajaran yang cocok.
              </div>
            ) : (
              filteredTPs.map((t, index) => {
                const isSelected = multiSelect 
                  ? selectedTPCodes.includes(t.kode) 
                  : selectedTPCode === t.kode;
                const isEditing = editingCode === t.kode;

                return (
                  <div
                    key={t.kode}
                    className={`relative w-full text-left transition group ${
                      isSelected 
                        ? "bg-slate-50/80 dark:bg-slate-800/40" 
                        : "hover:bg-slate-50/50 dark:hover:bg-slate-800/20"
                    }`}
                    onMouseEnter={() => {
                      setHoveredTP(t);
                      setHoveredIndex(index);
                    }}
                    onMouseLeave={() => {
                      setHoveredTP(null);
                      setHoveredIndex(null);
                    }}
                  >
                    {isEditing ? (
                      /* Inline Editing View */
                      <div className="p-3 space-y-2 text-left" onClick={(e) => e.stopPropagation()}>
                        <textarea
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          className="text-xs bg-white dark:bg-slate-800 border border-indigo-300 dark:border-indigo-500 rounded-lg p-2 w-full h-16 outline-none text-slate-700 dark:text-slate-200 focus:ring-1 focus:ring-indigo-500"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              handleSaveEdit(e, t.kode);
                            } else if (e.key === "Escape") {
                              setEditingCode(null);
                            }
                          }}
                        />
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={handleCancelEdit}
                            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
                            title="Batal"
                          >
                            <X className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleSaveEdit(e, t.kode)}
                            className="p-1 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-950/80 rounded-md transition"
                            title="Simpan"
                          >
                            <Check className="w-4 h-4 stroke-[3px]" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Regular Item View */
                      <div className="p-2.5 flex items-start gap-2 pr-24 select-none">
                        {/* Select Hitbox */}
                        <div 
                          className="flex-1 cursor-pointer min-w-0" 
                          onClick={() => handleSelect(t.kode)}
                        >
                          <div className="flex items-center gap-2">
                            {multiSelect ? (
                              <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center transition shrink-0 ${
                                isSelected 
                                  ? "bg-indigo-600 border-indigo-600 text-white" 
                                  : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-850"
                              }`}>
                                {isSelected && <Check className="w-2.5 h-2.5 stroke-[3.5px]" />}
                              </div>
                            ) : (
                              isSelected && (
                                <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0 stroke-[2.5px]" />
                              )
                            )}
                            <span className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 uppercase">
                              {t.kode}
                            </span>
                          </div>
                          {/* Clicking this text opens inline editor */}
                          <p 
                            className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed font-medium hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-edit break-words"
                            onClick={(e) => handleStartEdit(e, t)}
                            title="Klik untuk mengedit rumusan TP secara inline"
                          >
                            {t.rumusan}
                          </p>
                        </div>

                        {/* Hover/Action Buttons (Duplicate, Edit & Delete) */}
                        <div className="absolute right-2 top-2.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={(e) => handleDuplicateClick(e, t)}
                            className="p-1 hover:bg-indigo-50 dark:hover:bg-indigo-950/35 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-md transition cursor-pointer"
                            title="Duplikasi TP"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleStartEdit(e, t)}
                            className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-md transition"
                            title="Edit rumusan TP"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteClick(e, t.kode)}
                            className="p-1 hover:bg-red-50 dark:hover:bg-red-950/30 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-md transition"
                            title="Hapus TP"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Floating Hover Popover Tooltip */}
          {hoveredTP && !editingCode && (
            <div 
              className={`absolute bg-slate-900 text-white p-3.5 rounded-2xl shadow-2xl border border-slate-800 z-50 w-64 text-left leading-normal pointer-events-none transition-all duration-150`}
              style={{
                top: hoveredIndex !== null ? Math.max(10, Math.min(200, hoveredIndex * 50 - 20)) : 10,
                right: "102%", // position to the left of the dropdown panel
              }}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                  <span className="text-[10px] font-extrabold uppercase text-indigo-400 tracking-wider">
                    Detail TP [{hoveredTP.kode}]
                  </span>
                  <span className="text-[9px] bg-slate-800 px-2 py-0.5 rounded-full text-slate-300 font-bold flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5 text-amber-400" />
                    {hoveredTP.jp} JP
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="text-[9px] font-bold text-slate-400 block uppercase leading-none">Elemen</span>
                      <span className="text-[10px] text-slate-200 font-semibold truncate block">
                        {hoveredTP.elemen || "Umum"}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-1.5 pt-1">
                    <BookOpen className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="text-[9px] font-bold text-slate-400 block uppercase leading-none font-sans">Rumusan Kompetensi</span>
                      <p className="text-[10px] text-slate-200 leading-relaxed font-sans line-clamp-4">
                        {hoveredTP.rumusan}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              {/* Arrow indicator */}
              <div className="absolute right-0 top-6 translate-x-1/2 rotate-45 w-2 h-2 bg-slate-900 border-r border-t border-slate-800"></div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
