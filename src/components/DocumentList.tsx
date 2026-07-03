import React, { useState } from "react";
import { GeneratedDocument, DocumentType } from "../types";
import { 
  FileText, 
  Search, 
  Trash2, 
  Calendar, 
  FileSpreadsheet, 
  Clock, 
  FolderOpen,
  Filter
} from "lucide-react";

interface DocumentListProps {
  documents: GeneratedDocument[];
  activeDocumentId: string | null;
  onSelectDocument: (doc: GeneratedDocument) => void;
  onDeleteDocument: (docId: string) => void;
}

export default function DocumentList({ 
  documents, 
  activeDocumentId, 
  onSelectDocument, 
  onDeleteDocument 
}: DocumentListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");

  const getDocIcon = (type: DocumentType) => {
    switch (type) {
      case DocumentType.MODUL_AJAR:
      case DocumentType.KKTP:
        return <FileText className="w-4 h-4 text-blue-500" />;
      case DocumentType.ANALISIS_CP:
      case DocumentType.PROTA:
      case DocumentType.PROSEM:
      case DocumentType.BUKU_NILAI:
      case DocumentType.PRESENSI:
        return <FileSpreadsheet className="w-4 h-4 text-emerald-500" />;
      case DocumentType.JADWAL_AJAR:
        return <Calendar className="w-4 h-4 text-amber-500" />;
      default:
        return <FileText className="w-4 h-4 text-slate-500" />;
    }
  };

  const getFriendlyType = (type: DocumentType) => {
    switch (type) {
      case DocumentType.ANALISIS_CP: return "Analisis CP";
      case DocumentType.MODUL_AJAR: return "Modul Ajar";
      case DocumentType.PROTA: return "Prota";
      case DocumentType.PROSEM: return "Prosem";
      case DocumentType.KKTP: return "KKTP";
      case DocumentType.JADWAL_AJAR: return "Jadwal Ajar";
      case DocumentType.JURNAL_HARIAN: return "Jurnal Harian";
      case DocumentType.PRESENSI: return "Presensi";
      case DocumentType.BUKU_NILAI: return "Buku Nilai";
      default: return type;
    }
  };

  const filteredDocs = documents.filter(doc => {
    const matchesSearch = doc.title.toLowerCase().includes(searchTerm.toLowerCase());
    let matchesFilter = false;
    if (typeFilter === "ALL") {
      matchesFilter = true;
    } else if (typeFilter === "TEMPLATES") {
      matchesFilter = !!doc.isTemplate;
    } else {
      matchesFilter = doc.type === typeFilter;
    }
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden flex flex-col h-[550px]" id="saved-documents-card">
      <div className="bg-slate-50 border-b border-slate-200 px-5 py-4 text-slate-900 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <FolderOpen className="w-5 h-5 text-indigo-600" />
          <h3 className="font-extrabold text-sm tracking-tight text-slate-900">Riwayat Dokumen Saved</h3>
        </div>
        <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-100 px-2.5 py-0.5 rounded-full font-bold">
          {documents.length} File
        </span>
      </div>

      {/* Search & Filter Controls */}
      <div className="p-4 border-b border-slate-100 space-y-2.5 bg-slate-50/50">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            className="w-full text-xs pl-10 pr-3 py-2.5 border border-slate-200 rounded-xl outline-none bg-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
            placeholder="Cari draf dokumen..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            className="text-xs bg-white border border-slate-200 rounded-xl py-2 px-3 outline-none w-full text-slate-700 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="ALL">Semua Jenis Dokumen</option>
            <option value="TEMPLATES">⭐ Template Pribadi Saya</option>
            {Object.values(DocumentType).map((type) => (
              <option key={type} value={type}>{getFriendlyType(type)}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Document Items Scroll list */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
        {filteredDocs.length === 0 ? (
          <div className="p-8 text-center text-slate-400 h-full flex flex-col justify-center items-center">
            <Clock className="w-8 h-8 text-slate-300 mb-2" />
            <p className="text-xs">Tidak ditemukan draf dokumen.</p>
          </div>
        ) : (
          filteredDocs.map((doc) => (
            <div
              key={doc.id}
              onClick={() => onSelectDocument(doc)}
              className={`p-4 flex items-center justify-between hover:bg-slate-50 transition cursor-pointer ${
                activeDocumentId === doc.id ? "bg-indigo-50/50 border-l-4 border-indigo-600 pl-3" : ""
              }`}
            >
              <div className="space-y-1 pr-2 min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {getDocIcon(doc.type)}
                  <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                    {getFriendlyType(doc.type)}
                  </span>
                  {doc.isTemplate && (
                    <span className="bg-amber-100 text-amber-800 border border-amber-200 text-[8px] font-extrabold px-1.5 py-0.2 rounded-full uppercase tracking-wider shrink-0">
                      Template
                    </span>
                  )}
                </div>
                <h4 className="font-bold text-xs text-slate-800 truncate leading-snug">
                  {doc.title}
                </h4>
                <div className="flex items-center gap-1 text-[10px] text-slate-400">
                  <Clock className="w-3 h-3 text-slate-300" />
                  <span>{new Date(doc.createdAt).toLocaleDateString("id-ID")}</span>
                </div>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm("Apakah Anda yakin ingin menghapus draf ini?")) {
                    onDeleteDocument(doc.id);
                  }
                }}
                className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition cursor-pointer"
                title="Hapus Dokumen"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
