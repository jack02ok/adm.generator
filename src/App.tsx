import React, { useState, useEffect } from "react";
import { 
  SchoolProfile, 
  TeacherProfile, 
  CapaianPembelajaran, 
  AcademicYear, 
  SessionContext, 
  DocumentType, 
  GeneratedDocument,
  LearningObjective
} from "./types";
import { 
  initAuth, 
  googleSignIn, 
  logout, 
  loadUserDocuments, 
  saveGeneratedDocument, 
  deleteGeneratedDocument,
  updateGeneratedDocument
} from "./lib/firebase";
import { User } from "firebase/auth";
import SchoolProfileForm from "./components/SchoolProfileForm";
import CapaianPembelajaranForm from "./components/CapaianPembelajaranForm";
import DocumentViewer from "./components/DocumentViewer";
import DocumentList from "./components/DocumentList";
import StudentReportForm from "./components/StudentReportForm";
import AutoScheduler from "./components/AutoScheduler";
import AcademicCalendar from "./components/AcademicCalendar";
import BebanGuruHeatmap from "./components/BebanGuruHeatmap";
import AdminChecklist from "./components/AdminChecklist";
import ModulGenerator from "./components/ModulGenerator";
import AdminCategories from "./components/AdminCategories";
import TPDropdown from "./components/TPDropdown";
import VisualisasiElemenDonut from "./components/VisualisasiElemenDonut";
import AbsensiBarcode from "./components/AbsensiBarcode";
import GeneratorSoalMateri from "./components/GeneratorSoalMateri";
import AppTour from "./components/AppTour";
import { 
  School, 
  BookOpen, 
  Brain,
  PlusCircle, 
  FileText, 
  Sparkles, 
  LogOut, 
  Layout, 
  AlertCircle,
  FileSpreadsheet,
  Calendar,
  CheckSquare,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  X,
  Bell,
  ArrowRight,
  HelpCircle,
  Sun,
  Moon,
  Contrast,
  Eye,
  Menu,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  QrCode,
  GripVertical,
  ArrowUp,
  ArrowDown,
  RotateCcw
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Default initial profiles
const defaultSchool: SchoolProfile = {
  nama: "",
  npsn: "",
  alamat: "",
  kepalaSekolah: "",
};

const defaultTeacher: TeacherProfile = {
  nama: "",
  nip: "",
  kelas: "",
  mapel: "",
};

const defaultCP: CapaianPembelajaran = {
  fase: "Fase B (Kelas 3-4)",
  mapel: "",
  teksCP: "",
  elemen: [],
};

const defaultAcademic: AcademicYear = {
  tahun: "2026/2027",
  semester: "Semester 1 (Ganjil)",
  mingguEfektif: 18,
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [signingIn, setSigningIn] = useState(false);

  // Core Session Context
  const [context, setContext] = useState<SessionContext>({
    sekolah: defaultSchool,
    guru: defaultTeacher,
    cp: defaultCP,
    tahunAjaran: defaultAcademic,
  });

  // Navigation & Tabs
  const [activeTab, setActiveTab] = useState<string>("DASHBOARD");
  // Active document being viewed
  const [activeDoc, setActiveDoc] = useState<GeneratedDocument | null>(null);
  // All generated docs in history
  const [historyDocs, setHistoryDocs] = useState<GeneratedDocument[]>([]);
  // Local list of parsed learning objectives (TP) for dependent dropdowns
  const [analyzedTPs, setAnalyzedTPs] = useState<LearningObjective[]>([]);

  // Generation status
  const [generating, setGenerating] = useState(false);
  const [selectedTPCode, setSelectedTPCode] = useState<string>("");

  // Mode Fokus State
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 1024);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Theme / Aksesibilitas State
  const [theme, setTheme] = useState<"light" | "dark" | "high-contrast" | "minimal">((() => {
    const savedTheme = localStorage.getItem("app_theme");
    if (savedTheme === "dark" || savedTheme === "high-contrast" || savedTheme === "minimal" || savedTheme === "light") {
      return savedTheme;
    }
    // Fallback support for old is_dark_mode state
    if (localStorage.getItem("is_dark_mode") === "true") {
      return "dark";
    }
    return "light";
  }) as any);

  const [isDarkMode, setIsDarkMode] = useState<boolean>(theme === "dark");

  const toggleDarkMode = () => {
    setTheme(prev => (prev === "dark" ? "light" : "dark"));
  };

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("dark", "theme-high-contrast", "theme-minimal");
    
    if (theme === "dark") {
      root.classList.add("dark");
      setIsDarkMode(true);
      localStorage.setItem("is_dark_mode", "true");
    } else {
      setIsDarkMode(false);
      localStorage.setItem("is_dark_mode", "false");
    }

    if (theme === "high-contrast") {
      root.classList.add("theme-high-contrast");
    } else if (theme === "minimal") {
      root.classList.add("theme-minimal");
    }

    localStorage.setItem("app_theme", theme);
  }, [theme]);

  // Automatic Daily Journal Alert Pop-up States
  const [showJournalAlert, setShowJournalAlert] = useState(false);
  const [hasCheckedJournalAlert, setHasCheckedJournalAlert] = useState(false);

  // Auto-drafting systems toast notification
  const [autodraftToast, setAutodraftToast] = useState<{ show: boolean; type: string; timestamp: string } | null>(null);

  useEffect(() => {
    const handleAutoDraftSaved = (e: Event) => {
      const customEvent = e as CustomEvent;
      setAutodraftToast({
        show: true,
        type: customEvent.detail?.type || "Draf Kerja",
        timestamp: customEvent.detail?.timestamp || new Date().toLocaleTimeString("id-ID")
      });
    };

    window.addEventListener("autodraft-saved", handleAutoDraftSaved);
    return () => window.removeEventListener("autodraft-saved", handleAutoDraftSaved);
  }, []);

  useEffect(() => {
    if (autodraftToast?.show) {
      const timer = setTimeout(() => {
        setAutodraftToast(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [autodraftToast]);

  // Academic Calendar Events state for Dashboard notification
  const [academicEvents, setAcademicEvents] = useState<any[]>([]);

  // Dashboard component reordering system
  const [dashboardOrder, setDashboardOrder] = useState<string[]>(() => {
    const saved = localStorage.getItem("dashboard_component_order");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 4) {
          return parsed;
        }
      } catch (e) {}
    }
    return ["welcome", "checklist", "donut_chart", "heatmap"];
  });

  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null) return;
    
    const newOrder = [...dashboardOrder];
    const [draggedItem] = newOrder.splice(draggedIndex, 1);
    newOrder.splice(targetIndex, 0, draggedItem);
    
    setDashboardOrder(newOrder);
    localStorage.setItem("dashboard_component_order", JSON.stringify(newOrder));
    setDraggedIndex(null);

    window.dispatchEvent(new CustomEvent("autodraft-saved", {
      detail: { 
        type: "Tata Letak Dashboard", 
        timestamp: new Date().toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit', second: '2-digit' }) 
      }
    }));
  };

  const moveItem = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= dashboardOrder.length) return;

    const newOrder = [...dashboardOrder];
    const [item] = newOrder.splice(index, 1);
    newOrder.splice(targetIndex, 0, item);

    setDashboardOrder(newOrder);
    localStorage.setItem("dashboard_component_order", JSON.stringify(newOrder));

    window.dispatchEvent(new CustomEvent("autodraft-saved", {
      detail: { 
        type: "Tata Letak Dashboard", 
        timestamp: new Date().toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit', second: '2-digit' }) 
      }
    }));
  };

  // Sync state
  const [syncing, setSyncing] = useState(false);

  // Load calendar events dynamically when tab changes or on boot
  useEffect(() => {
    const saved = localStorage.getItem("guru_academic_events");
    if (saved) {
      try {
        setAcademicEvents(JSON.parse(saved));
      } catch (e) {
        setAcademicEvents([]);
      }
    } else {
      setAcademicEvents([
        { id: "ev-1", title: "Mulai Tahun Ajaran Baru 2026/2027", date: "2026-07-13", category: "event", description: "Hari pertama masuk sekolah semester ganjil." },
        { id: "ev-2", title: "Rapat Koordinasi Kurikulum Merdeka", date: "2026-07-08", category: "meeting", description: "Rapat dewan guru mempersiapkan modul ajar." },
        { id: "ev-3", title: "Libur Tahun Baru Islam 1448 H", date: "2026-07-16", category: "holiday", description: "Hari libur keagamaan nasional." },
        { id: "ev-4", title: "Asesmen Diagnostik Awal Kelas IV", date: "2026-07-14", category: "exam", description: "Pemetaan kompetensi awal kognitif siswa." }
      ]);
    }
  }, [activeTab]);

  // Initial Boot
  useEffect(() => {
    // 1. Listen for auth changes
    const unsubscribe = initAuth(
      (currentUser, token) => {
        setUser(currentUser);
        setAccessToken(token);
        setLoadingAuth(false);
        loadHistory(currentUser.uid);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setLoadingAuth(false);
        loadHistoryOffline();
      }
    );

    // 2. Load offline local context if exists
    const offlineContext = localStorage.getItem("offline_teacher_context");
    const offlineCP = localStorage.getItem("offline_cp");
    if (offlineContext || offlineCP) {
      setContext((prev) => ({
        ...prev,
        sekolah: offlineContext ? JSON.parse(offlineContext).sekolah : defaultSchool,
        guru: offlineContext ? JSON.parse(offlineContext).guru : defaultTeacher,
        tahunAjaran: offlineContext ? JSON.parse(offlineContext).tahunAjaran : defaultAcademic,
        karakteristikSiswa: offlineContext ? JSON.parse(offlineContext).karakteristikSiswa : "",
        cp: offlineCP ? JSON.parse(offlineCP) : defaultCP,
      }));
    }

    return () => unsubscribe();
  }, []);

  // Check for missing Jurnal Harian alert on boot
  useEffect(() => {
    if (loadingAuth || loadingHistory || hasCheckedJournalAlert) return;

    // Check if we have scheduled lessons today
    const indonesianDays = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const today = new Date();
    const todayDayName = indonesianDays[today.getDay()];

    // check Jadwal Ajar in documents
    const jadwalDocs = historyDocs.filter(d => d.type === DocumentType.JADWAL_AJAR);
    let hasScheduleToday = false;
    
    if (jadwalDocs.length > 0) {
      jadwalDocs.forEach(doc => {
        const list = doc.content?.daftarJadwal || [];
        list.forEach((item: any) => {
          const hariCapitalized = item.hari ? (item.hari.charAt(0).toUpperCase() + item.hari.slice(1).toLowerCase()) : "";
          if (hariCapitalized === todayDayName) {
            hasScheduleToday = true;
          }
        });
      });
    } else {
      // Fallback schedule: Monday to Friday have lessons (mock schedule as in BebanGuruHeatmap.tsx)
      const dayOfWeek = today.getDay();
      hasScheduleToday = dayOfWeek >= 1 && dayOfWeek <= 5; // Monday to Friday
    }

    if (!hasScheduleToday) {
      setHasCheckedJournalAlert(true);
      return;
    }

    // Check if a Jurnal Harian has been logged for today
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const dateStrYmd = `${yyyy}-${mm}-${dd}`; // "2026-07-02"

    const monthsIndo = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const monthNameIndo = monthsIndo[today.getMonth()];
    const dayNum = today.getDate();

    const isToday = (dateStr: string): boolean => {
      if (!dateStr) return false;
      const normalized = dateStr.toLowerCase();
      
      // Try YYYY-MM-DD
      if (normalized.includes(dateStrYmd)) return true;
      
      // Try Indonesian format like "2 juli 2026" or "02 juli 2026"
      const targetDayMonthYear1 = `${dayNum} ${monthNameIndo.toLowerCase()} ${yyyy}`;
      const targetDayMonthYear2 = `${dd} ${monthNameIndo.toLowerCase()} ${yyyy}`;
      if (normalized.includes(targetDayMonthYear1) || normalized.includes(targetDayMonthYear2)) return true;

      // Try numerical formats
      const numFormat1 = `${dd}/${mm}/${yyyy}`;
      const numFormat2 = `${dayNum}/${today.getMonth() + 1}/${yyyy}`;
      const numFormat3 = `${dd}-${mm}-${yyyy}`;
      const numFormat4 = `${dayNum}-${today.getMonth() + 1}-${yyyy}`;
      if (normalized.includes(numFormat1) || normalized.includes(numFormat2) || normalized.includes(numFormat3) || normalized.includes(numFormat4)) return true;

      return false;
    };

    const jurnalDocs = historyDocs.filter(d => d.type === DocumentType.JURNAL_HARIAN);
    let isJurnalFilledToday = false;

    jurnalDocs.forEach(doc => {
      const list = doc.content?.daftarJurnal || [];
      list.forEach((item: any) => {
        if (isToday(item.hariTanggal)) {
          isJurnalFilledToday = true;
        }
      });
    });

    if (!isJurnalFilledToday) {
      setShowJournalAlert(true);
    }
    
    setHasCheckedJournalAlert(true);
  }, [historyDocs, loadingAuth, loadingHistory, hasCheckedJournalAlert]);

  // Fetch analyzed TPs whenever history updates to keep dependant selectors up to date
  useEffect(() => {
    const cpAnalysisDoc = historyDocs.find(d => d.type === DocumentType.ANALISIS_CP);
    if (cpAnalysisDoc && cpAnalysisDoc.content?.daftarTP) {
      setAnalyzedTPs(cpAnalysisDoc.content.daftarTP);
      if (cpAnalysisDoc.content.daftarTP.length > 0 && !selectedTPCode) {
        setSelectedTPCode(cpAnalysisDoc.content.daftarTP[0].kode);
      }
    } else {
      setAnalyzedTPs([]);
    }
  }, [historyDocs]);

  const loadHistory = async (uid: string) => {
    setLoadingHistory(true);
    const docs = await loadUserDocuments(uid);
    setHistoryDocs(docs);
    if (docs.length > 0 && !activeDoc) {
      setActiveDoc(docs[0]);
    }
    setLoadingHistory(false);
  };

  const loadHistoryOffline = () => {
    setLoadingHistory(true);
    const offlineDocs = localStorage.getItem("offline_documents");
    if (offlineDocs) {
      const parsed = JSON.parse(offlineDocs);
      setHistoryDocs(parsed);
      if (parsed.length > 0 && !activeDoc) {
        setActiveDoc(parsed[0]);
      }
    }
    setLoadingHistory(false);
  };

  const handleGoogleSignIn = async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setAccessToken(res.accessToken);
        loadHistory(res.user.uid);
      }
    } catch (err: any) {
      console.error("Sign in failed", err);
      let msg = "Gagal masuk menggunakan Google.";
      if (err?.code === "auth/popup-blocked") {
        msg += "\n\nPop-up diblokir oleh browser Anda. Silakan izinkan pop-up untuk situs ini, nonaktifkan pemblokir iklan (ad-blocker), atau buka aplikasi langsung di tab baru.";
      } else if (err?.code === "auth/cancelled-popup-request") {
        msg += "\n\nPermintaan masuk ganda terdeteksi atau proses dibatalkan.";
      } else if (err?.code === "auth/popup-closed-by-user") {
        msg += "\n\nJendela pop-up masuk ditutup sebelum proses selesai.";
      } else {
        msg += `\n\nDetail: ${err?.message || err}`;
      }
      msg += "\n\nTip: Jika Anda mengalami masalah masuk di dalam frame preview AI Studio, silakan buka aplikasi langsung di tab baru menggunakan tombol 'Buka di Tab Baru' di kanan atas preview.";
      alert(msg);
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    setHistoryDocs([]);
    setActiveDoc(null);
  };

  const handleContextChange = (newContext: SessionContext) => {
    setContext(newContext);
  };

  // Delete a document from state and firestore
  const handleDeleteDoc = async (docId: string) => {
    if (user) {
      await deleteGeneratedDocument(docId);
      loadHistory(user.uid);
    } else {
      const remaining = historyDocs.filter(d => d.id !== docId);
      setHistoryDocs(remaining);
      localStorage.setItem("offline_documents", JSON.stringify(remaining));
    }
    if (activeDoc?.id === docId) {
      setActiveDoc(null);
    }
  };

  // Update a document in state locally and persist to DB/localStorage
  const handleUpdateDoc = async (docId: string, updatedFields: any) => {
    // 1. Update local states instantly
    setHistoryDocs(prev => prev.map(d => {
      if (d.id === docId) {
        const isFieldsObject = updatedFields && typeof updatedFields === "object" && (
          "content" in updatedFields || 
          "driveUrl" in updatedFields || 
          "driveSyncedAt" in updatedFields || 
          "versions" in updatedFields
        );
        if (isFieldsObject) {
          return { ...d, ...updatedFields };
        } else {
          return { ...d, content: updatedFields };
        }
      }
      return d;
    }));
    setActiveDoc(prev => {
      if (prev && prev.id === docId) {
        const isFieldsObject = updatedFields && typeof updatedFields === "object" && (
          "content" in updatedFields || 
          "driveUrl" in updatedFields || 
          "driveSyncedAt" in updatedFields || 
          "versions" in updatedFields
        );
        if (isFieldsObject) {
          return { ...prev, ...updatedFields };
        } else {
          return { ...prev, content: updatedFields };
        }
      }
      return prev;
    });

    // 2. Persist to storage
    const currentDoc = historyDocs.find(d => d.id === docId);
    if (!currentDoc) return;

    const isFieldsObject = updatedFields && typeof updatedFields === "object" && (
      "content" in updatedFields || 
      "driveUrl" in updatedFields || 
      "driveSyncedAt" in updatedFields || 
      "versions" in updatedFields
    );
    const dbUpdates = isFieldsObject ? updatedFields : { content: updatedFields };

    if (user) {
      try {
        await updateGeneratedDocument(docId, dbUpdates);
      } catch (err) {
        console.error("Failed to update doc in Firestore:", err);
      }
    } else {
      // Save offline
      const offlineDocs = localStorage.getItem("offline_documents");
      if (offlineDocs) {
        try {
          const parsed = JSON.parse(offlineDocs);
          const updated = parsed.map((d: any) => {
            if (d.id === docId) {
              return { ...d, ...dbUpdates };
            }
            return d;
          });
          localStorage.setItem("offline_documents", JSON.stringify(updated));
        } catch (e) {
          console.error("Error saving offline updates:", e);
        }
      }
    }
  };

  // --- TUJUAN PEMBELAJARAN (TP) MANAGEMENT ---
  const handleUpdateTP = async (code: string, updatedFields: Partial<LearningObjective>) => {
    const updatedTPs = analyzedTPs.map(t => {
      if (t.kode === code) {
        return { ...t, ...updatedFields };
      }
      return t;
    });
    setAnalyzedTPs(updatedTPs);

    const cpAnalysisDoc = historyDocs.find(d => d.type === DocumentType.ANALISIS_CP);
    if (cpAnalysisDoc) {
      await handleUpdateDoc(cpAnalysisDoc.id, {
        ...cpAnalysisDoc.content,
        daftarTP: updatedTPs
      });
    }
  };

  const handleAddTP = async (newTp: LearningObjective) => {
    const updatedTPs = [...analyzedTPs, newTp];
    setAnalyzedTPs(updatedTPs);

    const cpAnalysisDoc = historyDocs.find(d => d.type === DocumentType.ANALISIS_CP);
    if (cpAnalysisDoc) {
      await handleUpdateDoc(cpAnalysisDoc.id, {
        ...cpAnalysisDoc.content,
        daftarTP: updatedTPs
      });
    } else {
      // Create a new offline ANALYSIS_CP doc if it doesn't exist
      const payload = {
        type: DocumentType.ANALISIS_CP,
        title: `Analisis Capaian Pembelajaran: ${context.cp.mapel || "Umum"}`,
        content: {
          mapel: context.cp.mapel || "Umum",
          fase: context.cp.fase || "Fase B (Kelas 3-4)",
          daftarTP: updatedTPs
        },
        context,
      };

      if (user) {
        const docId = await saveGeneratedDocument(user.uid, payload);
        await loadHistory(user.uid);
      } else {
        const docId = `offline_${Date.now()}`;
        const newDoc: GeneratedDocument = {
          id: docId,
          userId: "offline",
          createdAt: new Date().toISOString(),
          ...payload
        };
        const updatedHistory = [newDoc, ...historyDocs];
        setHistoryDocs(updatedHistory);
        localStorage.setItem("offline_documents", JSON.stringify(updatedHistory));
        setActiveDoc(newDoc);
      }
    }
  };

  const handleDeleteTP = async (code: string) => {
    const updatedTPs = analyzedTPs.filter(t => t.kode !== code);
    setAnalyzedTPs(updatedTPs);

    const cpAnalysisDoc = historyDocs.find(d => d.type === DocumentType.ANALISIS_CP);
    if (cpAnalysisDoc) {
      await handleUpdateDoc(cpAnalysisDoc.id, {
        ...cpAnalysisDoc.content,
        daftarTP: updatedTPs
      });
    }
  };

  const handleSaveCustomDocument = async (type: DocumentType, title: string, content: any) => {
    const payload = {
      type,
      title,
      content,
      context,
    };

    if (user) {
      try {
        const docId = await saveGeneratedDocument(user.uid, payload);
        await loadHistory(user.uid);
      } catch (err) {
        console.error("Gagal menyimpan dokumen kustom ke cloud:", err);
      }
    } else {
      const docId = `offline_${Date.now()}`;
      const newDoc: GeneratedDocument = {
        id: docId,
        userId: "offline",
        createdAt: new Date().toISOString(),
        ...payload
      };
      const updatedHistory = [newDoc, ...historyDocs];
      setHistoryDocs(updatedHistory);
      localStorage.setItem("offline_documents", JSON.stringify(updatedHistory));
      setActiveDoc(newDoc);
    }
    setActiveTab("VIEWER");
  };

  const handleSyncOfflineDataToCloud = async () => {
    if (!user) {
      const confirmLogin = confirm("Anda perlu masuk menggunakan akun Google terlebih dahulu untuk mensinkronisasikan draf dokumen offline ke cloud. Lanjutkan masuk?");
      if (confirmLogin) {
        await handleGoogleSignIn();
      }
      return;
    }

    setSyncing(true);
    try {
      const offlineDocsStr = localStorage.getItem("offline_documents");
      if (!offlineDocsStr) {
        alert("Tidak ada draf dokumen offline yang ditemukan untuk disinkronkan.");
        setSyncing(false);
        return;
      }

      const offlineDocs: GeneratedDocument[] = JSON.parse(offlineDocsStr);
      if (offlineDocs.length === 0) {
        alert("Tidak ada draf dokumen offline yang ditemukan untuk disinkronkan.");
        setSyncing(false);
        return;
      }

      let count = 0;
      for (const doc of offlineDocs) {
        const payload = {
          type: doc.type,
          title: doc.title,
          content: doc.content,
          context: doc.context || context,
          isTemplate: doc.isTemplate || false
        };
        await saveGeneratedDocument(user.uid, payload);
        count++;
      }

      // Clear local storage offline documents after sync
      localStorage.removeItem("offline_documents");
      
      // Reload history from cloud
      await loadHistory(user.uid);
      
      alert(`Berhasil mensinkronisasikan ${count} draf dokumen offline ke cloud database Firestore!`);
    } catch (e) {
      console.error("Sync failed:", e);
      alert("Gagal melakukan sinkronisasi data ke cloud. Silakan coba beberapa saat lagi.");
    } finally {
      setSyncing(false);
    }
  };

  // Save custom template locally or to firestore
  const handleSaveAsTemplate = async (docId: string, templateTitle: string) => {
    const originalDoc = historyDocs.find(d => d.id === docId);
    if (!originalDoc) return;

    const templateData = {
      type: originalDoc.type,
      title: templateTitle,
      content: JSON.parse(JSON.stringify(originalDoc.content)), // Deep copy content
      context: originalDoc.context,
      isTemplate: true
    };

    if (user) {
      // Save to Firestore
      await saveGeneratedDocument(user.uid, templateData);
      await loadHistory(user.uid);
    } else {
      // Save to localStorage (Offline mode)
      const offlineDocs = localStorage.getItem("offline_documents");
      const parsed = offlineDocs ? JSON.parse(offlineDocs) : [];
      const newTemplate: GeneratedDocument = {
        ...templateData,
        id: `template-${Date.now()}`,
        userId: "offline",
        createdAt: new Date().toISOString()
      };
      const updated = [newTemplate, ...parsed];
      localStorage.setItem("offline_documents", JSON.stringify(updated));
      setHistoryDocs(updated);
    }
  };

  // Trigger Gemini Admin Generation
  const handleGenerate = async (
    type: DocumentType, 
    tpCodeOverride?: string, 
    templateIdOverride?: string, 
    characteristicsOverride?: string, 
    alokasiWaktuOverride?: string
  ) => {
    if (!context.sekolah.nama || !context.guru.nama || !context.cp.teksCP) {
      alert("Mohon lengkapi Profil Sesi dan Capaian Pembelajaran (CP) terlebih dahulu sebelum memicu AI.");
      setActiveTab("PROFILE");
      return;
    }

    setGenerating(true);
    try {
      let prompt = "";
      let systemInstruction = "";
      let title = "";

      const calendarEventsContext = academicEvents && academicEvents.length > 0
        ? academicEvents.map(e => `- Tanggal ${e.date} (${e.category}): ${e.title} - ${e.description}`).join("\n")
        : "Tidak ada agenda khusus di Kalender Pendidikan.";

      switch (type) {
        case DocumentType.ANALISIS_CP:
          title = `Analisis CP: ${context.cp.mapel} (${context.cp.fase})`;
          systemInstruction = `Anda membantu guru memecah teks Capaian Pembelajaran (CP) menjadi daftar elemen dan Tujuan Pembelajaran (TP) yang spesifik, terukur, dan berurutan secara logis untuk satu semester. Setiap TP harus memuat: kode TP, elemen CP terkait, rumusan TP (kompetensi + lingkup materi), dan perkiraan jumlah jam pelajaran. Kembalikan HANYA data JSON sesuai dengan struktur schema:
{
  "mapel": "${context.cp.mapel}",
  "fase": "${context.cp.fase}",
  "daftarTP": [
    { "kode": "TP01", "elemen": "Membaca", "rumusan": "Menemukan informasi tersurat dari bacaan fiksi mini secara runtut.", "jp": 4 }
  ]
}`;
          prompt = `Gunakan teks Capaian Pembelajaran (CP) resmi berikut:
Fase: ${context.cp.fase}
Mata Pelajaran: ${context.cp.mapel}
Teks CP: ${context.cp.teksCP}`;
          break;

        case DocumentType.MODUL_AJAR:
          const tpCodeToUse = tpCodeOverride || selectedTPCode;
          const templateIdToUse = templateIdOverride || "standar";
          const characteristicsToUse = characteristicsOverride || context.karakteristikSiswa || "Siswa aktif, menyukai visual dan kerja kelompok.";
          const alokasiToUse = alokasiWaktuOverride || "2 x 35 Menit (1 Pertemuan)";

          const targetTP = analyzedTPs.find(t => t.kode === tpCodeToUse) || (analyzedTPs.length > 0 ? analyzedTPs[0] : null);
          title = `Modul Ajar: ${targetTP ? targetTP.rumusan : context.cp.mapel}`;
          
          let formatInstruction = "";
          if (templateIdToUse === "standar") {
            formatInstruction = "Gunakan format 'Pembelajaran Klasik / Ekspositori' yang terstruktur secara runtut dengan penyampaian materi, demonstrasi guru, latihan terbimbing, dan mandiri.";
          } else if (templateIdToUse === "praktik") {
            formatInstruction = "Gunakan format 'Praktik Lapangan / Eksperiensial (Experiential Learning)' yang berfokus pada kegiatan di luar kelas (outdoor) atau praktik langsung, observasi fisik, pencatatan data riil di lapangan, serta refleksi kritis atas pengalaman tersebut.";
          } else if (templateIdToUse === "inkuiri") {
            formatInstruction = "Gunakan format 'Proyek Berbasis Inkuiri (Inquiry-Based Learning)' di mana siswa merumuskan pertanyaan penyelidikan kelompok, melakukan riset/investigasi mandiri, menciptakan produk/karya nyata sederhana, dan mempresentasikannya di depan kelas.";
          } else if (templateIdToUse === "diferensiasi") {
            formatInstruction = "Gunakan format 'Pembelajaran Diferensiasi (Differentiated Instruction)' di mana kegiatan inti membagi siswa berdasarkan profil gaya belajar (Visual, Auditori, Kinestetik) atau tingkat kesiapan kognitif siswa, dengan instruksi aktivitas spesifik untuk masing-masing kelompok.";
          }

          systemInstruction = `Anda adalah asisten penyusun Modul Ajar untuk guru SD di Indonesia, mengikuti pendekatan Pembelajaran Mendalam (deep learning approach) dari Kemdikdasmen dengan tiga dimensi: memahami, mengaplikasi, merefleksi. 
Pendekatan Desain Sesi: ${formatInstruction}
Susun Modul Ajar dengan komponen: identitas, tujuan pembelajaran, pemahaman bermakna, pertanyaan pemantik, kegiatan pembelajaran (pembuka-inti-penutup) yang mencerminkan tiga dimensi di atas dan gaya format pembelajaran yang dipilih secara detail, serta asesmen formatif. Kembalikan HANYA data JSON terstruktur sesuai schema:
{
  "identitas": {
    "sekolah": "${context.sekolah.nama}",
    "guru": "${context.guru.nama}",
    "kelas": "${context.guru.kelas}",
    "mapel": "${context.cp.mapel}",
    "alokasiWaktu": "${alokasiToUse}"
  },
  "tujuanPembelajaran": ["Siswa mampu ..."],
  "pemahamanBermakna": ["Memahami konsep ..."],
  "pertanyaanPemantik": ["Bagaimana cara ..."],
  "langkahKegiatan": {
    "pembuka": ["Guru memberikan salam...", "Apersepsi..."],
    "inti": {
      "memahami": ["Siswa mengamati...", "Guru menjelaskan konsep dasar..."],
      "mengaplikasi": ["Siswa mempraktikkan...", "Kerja kelompok membuat draf..."],
      "merefleksi": ["Siswa menceritakan kembali...", "Menulis jurnal belajar singkat..."]
    },
    "penutup": ["Refleksi akhir pertemuan...", "Guru mengakhiri sesi..."]
  },
  "asesmenFormatif": {
    "metode": "Kinerja dan Observasi",
    "instrumen": "Lembar Penilaian",
    "rubrikSingkat": "Sangat Baik, Baik, Cukup"
  }
}`;
          prompt = `Susunlah Modul Ajar Pembelajaran Mendalam berbasis:
Tujuan Pembelajaran (TP): ${targetTP ? targetTP.rumusan : "Membaca dan memirsa teks cerita sederhana"}
Karakteristik Siswa: ${characteristicsToUse}`;
          break;

        case DocumentType.PROTA:
          title = `Program Tahunan: ${context.cp.mapel}`;
          systemInstruction = `Susunlah Program Tahunan (Prota) dari daftar Tujuan Pembelajaran (TP) yang diberikan, dipetakan secara adil ke semester 1 dan semester 2 sepanjang tahun ajaran ${context.tahunAjaran.tahun}. Perhatikan hari libur dan agenda penting sekolah dari Kalender Pendidikan yang diberikan untuk menuliskan "keterangan" penyesuaian waktu yang logis. Kembalikan HANYA JSON berstruktur:
{
  "tahunAjaran": "${context.tahunAjaran.tahun}",
  "daftarProta": [
    { "semester": 1, "elemen": "Membaca", "tpCode": "TP01", "tpDescription": "Deskripsi TP", "jp": 4, "keterangan": "Dilaksanakan di awal Juli, dikurangi 2 JP karena libur nasional" }
  ]
}`;
          prompt = `Daftar TP yang harus disusun Prota:
${analyzedTPs.map(t => `- [${t.kode}] (${t.elemen}): ${t.rumusan} (JP: ${t.jp})`).join("\n")}

Daftar Agenda Penting Sekolah (Kalender Pendidikan):
${calendarEventsContext}`;
          break;

        case DocumentType.PROSEM:
          title = `Program Semester: ${context.cp.mapel} - ${context.tahunAjaran.semester}`;
          systemInstruction = `Susunlah Program Semester (Prosem) berdasarkan daftar Tujuan Pembelajaran (TP) dan alokasi JP. Petakan pelaksanaan mingguan (rentang minggu 1 s.d ${context.tahunAjaran.mingguEfektif}) secara logis. Perhatikan minggu-minggu tidak efektif seperti masa libur atau ujian dari Kalender Pendidikan yang diberikan agar tidak menaruh jam pelajaran (JP) mengajar aktif pada minggu tidak efektif tersebut. Kembalikan HANYA JSON berstruktur:
{
  "semester": "${context.tahunAjaran.semester}",
  "daftarProsem": [
    { "tpCode": "TP01", "tpDescription": "Deskripsi TP", "jp": 4, "mingguKe": [1, 2], "penilaian": "Tes Tertulis" }
  ]
}`;
          prompt = `Daftar TP untuk semester aktif (${context.tahunAjaran.mingguEfektif} minggu efektif):
${analyzedTPs.map(t => `- [${t.kode}] ${t.rumusan} (JP: ${t.jp})`).join("\n")}

Daftar Agenda Penting Sekolah (Kalender Pendidikan):
${calendarEventsContext}`;
          break;

        case DocumentType.KKTP:
          const targetKKTP = analyzedTPs.find(t => t.kode === selectedTPCode);
          title = `KKTP: ${targetKKTP ? targetKKTP.kode : "TP01"}`;
          systemInstruction = `Susun Kriteria Ketercapaian Tujuan Pembelajaran (KKTP) lengkap dengan indikator ketercapaian dan rubrik bertingkat kualitatif (belum berkembang, berkembang, mahir). Kembalikan HANYA JSON berstruktur:
{
  "tpCode": "${targetKKTP ? targetKKTP.kode : "TP01"}",
  "tpDescription": "${targetKKTP ? targetKKTP.rumusan : "Membaca teks cerita sederhana"}",
  "indikator": ["Menyebutkan tokoh cerita dengan tepat", "Menulis draf cerita dengan runut"],
  "rubrik": [
    { "kriteria": "Kerapian struktur cerita", "belumBerkembang": "Cerita acak tanpa struktur", "berkembang": "Cerita runut tapi ada kesalahan ejaan", "mahir": "Cerita sangat teratur dan ejaan tepat" }
  ]
}`;
          prompt = `Susunlah KKTP untuk TP: ${targetKKTP ? targetKKTP.rumusan : "Membaca teks cerita sederhana"}`;
          break;

        case DocumentType.JADWAL_AJAR:
          title = `Jadwal Ajar Mingguan: ${context.guru.nama}`;
          systemInstruction = `Susunlah jadwal mengajar mingguan yang realistis dari hari Senin s.d Jumat untuk Guru kelas di sekolah dasar, mencakup 6 jam pelajaran sehari (durasi per jam 35 menit, istirahat setelah jam ke-3). Kembalikan HANYA JSON:
{
  "daftarJadwal": [
    { "hari": "Senin", "jamKe": 1, "waktu": "07:30 - 08:05", "kelas": "${context.guru.kelas}", "mapel": "${context.cp.mapel}", "keterangan": "Upacara bendera dan literasi" }
  ]
}`;
          prompt = `Susun jadwal untuk Kelas: ${context.guru.kelas}, Mapel: ${context.cp.mapel}. Guru: ${context.guru.nama}`;
          break;

        case DocumentType.BUKU_NILAI:
          title = `Buku Nilai: ${context.guru.kelas} - ${context.cp.mapel}`;
          systemInstruction = `Susunlah tabel Buku Nilai Sumatif Kurikulum Merdeka yang berisi 5 nama sampel anak Indonesia secara acak. Isi skor per TP secara realistis (range nilai 60-95), hitung rata-rata, dan susun deskripsi capaian rapor. Kembalikan HANYA JSON:
{
  "daftarTP": ${JSON.stringify(analyzedTPs.length > 0 ? analyzedTPs.map(t => t.kode) : ["TP01", "TP02", "TP03"])},
  "daftarNilai": [
    { "no": 1, "nama": "Ahmad Dani", "tpScores": { "TP01": 85, "TP02": 90 }, "rerata": 88, "deskripsi": "Menunjukkan pemahaman sangat baik dalam kompetensi dasar." }
  ]
}`;
          prompt = `Buat buku nilai kelas ${context.guru.kelas} untuk mata pelajaran ${context.cp.mapel}`;
          break;

        case DocumentType.PRESENSI:
          title = `Presensi Siswa: ${context.guru.kelas}`;
          systemInstruction = `Susun format presensi kehadiran siswa bulanan berisi 5 nama sampel anak Indonesia dengan akumulasi kehadiran fiktif. Kembalikan HANYA JSON:
{
  "daftarSiswa": [
    { "no": 1, "nis": "2026001", "nama": "Budi Santoso", "h": 18, "s": 1, "i": 1, "a": 0 }
  ]
}`;
          prompt = `Buat rekam presensi bulanan siswa kelas ${context.guru.kelas}`;
          break;

        case DocumentType.JURNAL_HARIAN:
          title = `Jurnal Harian Mengajar: ${context.cp.mapel}`;
          systemInstruction = `Susun Jurnal Harian Mengajar Guru selama 1 bulan berdasarkan daftar TP yang diberikan. Deskripsikan aktivitas pembelajaran, pencapaian serta hambatan dan solusi. Jika ada tanggal penting (seperti hari libur, ujian, atau rapat) di Kalender Pendidikan yang bertepatan dengan jadwal hari kerja, isilah jurnal untuk tanggal tersebut secara otomatis sebagai 'HARI LIBUR' atau 'MASA UJIAN' sesuai keterangannya secara administratif dan realistis. Kembalikan HANYA JSON:
{
  "daftarJurnal": [
    { "hariTanggal": "Senin, 13 Juli 2026", "elemen": "Membaca", "tpCode": "TP01", "kegiatanAktual": "Guru membacakan nyaring cerita fiksi mini, dilanjutkan diskusi bersama.", "pencapaian": "90% siswa lancar menjawab kuis pemahaman", "hambatanSolusi": "2 siswa masih membaca terbata-bata. Diberi bimbingan khusus." }
  ]
}`;
          prompt = `Daftar TP yang harus dimasukkan ke jurnal harian:
${analyzedTPs.map(t => `- [${t.kode}] ${t.rumusan}`).join("\n")}

Daftar Agenda Penting Sekolah (Kalender Pendidikan) untuk pengisian hari non-efektif secara otomatis:
${calendarEventsContext}`;
          break;

        case DocumentType.SURAT_EDARAN:
          title = `Surat Edaran Wali Murid: ${context.sekolah.nama}`;
          systemInstruction = `Anda adalah asisten administrasi sekolah dasar di Indonesia yang bertugas menyusun Surat Edaran Resmi Wali Murid. Surat harus sangat formal, menggunakan bahasa Indonesia baku yang sopan dan lugas, memuat KOP surat formal sekolah, nomor surat, perihal pemberitahuan agenda sekolah, rincian hari libur atau jadwal ujian yang relevan dari Kalender Pendidikan, dan ditandatangani oleh Kepala Sekolah. Kembalikan HANYA data JSON terstruktur sesuai schema berikut tanpa tambahan tulisan markdown lainnya:
{
  "namaSekolah": "${context.sekolah.nama || "SD NEGERI INDONESIA"}",
  "alamatSekolah": "${context.sekolah.alamat || "Jl. Raya Sekolah No. 1, Jakarta"}",
  "nomorSurat": "012/SE/SDN/VII/2026",
  "lampiran": "-",
  "perihal": "Pemberitahuan Kegiatan Akademik & Hari Libur Sekolah",
  "tempatTanggalSurat": "Jakarta, ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}",
  "kelas": "${context.guru.kelas || "IV"}",
  "pembukaSurat": "Sehubungan dengan pelaksanaan kegiatan akademik tahun ajaran berjalan, kami pihak sekolah ingin menyampaikan pemberitahuan mengenai agenda penting sekolah yang akan berlangsung dalam waktu dekat agar Bapak/Ibu dapat mempersiapkan bimbingan belajar siswa di rumah.",
  "daftarAgenda": [
    { "tanggal": "16 Juli 2026", "namaAgenda": "Libur Tahun Baru Islam 1448 H", "keterangan": "Sekolah diliburkan, siswa belajar mandiri di rumah." }
  ],
  "isiSurat": "Kami menghimbau kepada Bapak/Ibu Wali Murid untuk senantiasa mengawasi dan mendampingi putra-putrinya selama masa libur maupun persiapan ujian agar kualitas belajar tetap terjaga.",
  "penutupSurat": "Demikian surat pemberitahuan ini kami sampaikan. Atas perhatian, dukungan, dan kerja sama Bapak/Ibu Wali Murid, kami ucapkan terima kasih.",
  "namaKepalaSekolah": "${context.sekolah.kepalaSekolah || "Dr. H. Ahmad Fauzi, M.Pd."}",
  "nipKepalaSekolah": "19750812 200212 1 002"
}`;
          prompt = `Buatlah Surat Edaran Wali Murid resmi untuk ${context.sekolah.nama || "Sekolah Dasar"} kelas ${context.guru.kelas || "IV"}. Susun detail pengumuman yang mengintegrasikan agenda Kalender Pendidikan berikut:
${calendarEventsContext}`;
          break;

        case DocumentType.UNDANGAN_RAPAT:
          title = `Surat Undangan Rapat: ${context.sekolah.nama}`;
          systemInstruction = `Anda adalah asisten administrasi sekolah dasar di Indonesia yang bertugas menyusun Surat Undangan Rapat Koordinasi Dewan Guru / Komite Sekolah. Surat harus sangat formal, menggunakan bahasa Indonesia baku yang sopan dan lugas, memuat KOP surat formal sekolah, nomor surat, perihal undangan rapat, detail rincian waktu, tempat, serta agenda rapat yang diambil dari agenda rapat Kalender Pendidikan, daftar pembahasan rapat yang relevan, dan ditandatangani oleh Kepala Sekolah. Kembalikan HANYA data JSON terstruktur sesuai schema berikut tanpa tambahan tulisan markdown lainnya:
{
  "namaSekolah": "${context.sekolah.nama || "SD NEGERI INDONESIA"}",
  "alamatSekolah": "${context.sekolah.alamat || "Jl. Raya Sekolah No. 1, Jakarta"}",
  "nomorSurat": "043/UND/SDN/VII/2026",
  "lampiran": "-",
  "perihal": "Undangan Rapat Koordinasi Dewan Guru",
  "tempatTanggalSurat": "Jakarta, ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}",
  "pembukaSurat": "Dalam rangka meningkatkan koordinasi pelaksanaan kurikulum dan mempersiapkan evaluasi agenda sekolah mendatang, kami mengundang Bapak/Ibu Guru serta Staf TU untuk menghadiri rapat koordinasi sekolah.",
  "tanggalRapat": "Senin, 13 Juli 2026",
  "waktuRapat": "09.00 - 12.00 WIB",
  "tempatRapat": "Ruang Guru / Aula Sekolah",
  "agendaRapat": "Rapat Koordinasi Persiapan Pembelajaran",
  "detailPembahasan": [
    "Penyusunan Alur Tujuan Pembelajaran",
    "Pemanfaatan media ajar berbasis teknologi",
    "Persiapan evaluasi tengah semester"
  ],
  "isiSurat": "Mengingat pentingnya koordinasi perihal agenda tersebut demi kelancaran kegiatan belajar mengajar kita bersama, kami mengharapkan kehadiran Bapak/Ibu tepat pada waktu yang telah ditentukan.",
  "penutupSurat": "Demikian undangan ini kami sampaikan. Atas perhatian, komitmen, dan kehadiran Bapak/Ibu, kami ucapkan terima kasih.",
  "namaKepalaSekolah": "${context.sekolah.kepalaSekolah || "Dr. H. Ahmad Fauzi, M.Pd."}",
  "nipKepalaSekolah": "19750812 200212 1 002"
}`;
          prompt = `Buatlah Surat Undangan Rapat Dewan Guru resmi untuk ${context.sekolah.nama || "Sekolah Dasar"}. Tarik dan koordinasikan informasi agenda dari Kalender Pendidikan berikut:
${calendarEventsContext}`;
          break;
      }

      // API Call to full-stack Express backend
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          systemInstruction,
          responseMimeType: "application/json"
        })
      });

      if (!response.ok) {
        throw new Error("Gagal memperoleh draf dokumen dari asisten AI.");
      }

      const resData = await response.json();
      const parsedText = resData.text;
      const parsedJSON = JSON.parse(parsedText);

      // Save document payload
      const payload = {
        type,
        title,
        content: parsedJSON,
        context,
      };

      if (user) {
        // Cloud Save
        const docId = await saveGeneratedDocument(user.uid, payload);
        await loadHistory(user.uid);
        // Find and set as active
        const createdDoc = historyDocs.find(d => d.id === docId) || { id: docId, userId: user.uid, createdAt: new Date().toISOString(), ...payload };
        setActiveDoc(createdDoc);
      } else {
        // Local Save
        const docId = `offline_${Date.now()}`;
        const newDoc: GeneratedDocument = {
          id: docId,
          userId: "offline",
          createdAt: new Date().toISOString(),
          ...payload
        };
        const updatedHistory = [newDoc, ...historyDocs];
        setHistoryDocs(updatedHistory);
        localStorage.setItem("offline_documents", JSON.stringify(updatedHistory));
        setActiveDoc(newDoc);
      }

      // Direct user to document viewer
      setActiveTab("VIEWER");
    } catch (err: any) {
      console.error(err);
      alert(`Terjadi kesalahan saat memicu AI: ${err.message || "Pastikan format input benar."}`);
    } finally {
      setGenerating(false);
    }
  };

  const handleBatchGenerate = async (options: {
    tpCodes: string[];
    templateId: string;
    customCharacteristics: string;
    alokasiWaktu: string;
    onProgress: (tpCode: string, status: "waiting" | "processing" | "success" | "error") => void;
  }) => {
    const { tpCodes, templateId, customCharacteristics, alokasiWaktu, onProgress } = options;

    if (!context.sekolah.nama || !context.guru.nama || !context.cp.teksCP) {
      alert("Mohon lengkapi Profil Sesi dan Capaian Pembelajaran (CP) terlebih dahulu sebelum memicu AI.");
      setActiveTab("PROFILE");
      return;
    }

    setGenerating(true);
    try {
      const createdDocs: GeneratedDocument[] = [];

      for (let i = 0; i < tpCodes.length; i++) {
        const tpCode = tpCodes[i];
        onProgress(tpCode, "processing");

        try {
          // Prepare system instruction & prompt for this specific TP
          const targetTP = analyzedTPs.find(t => t.kode === tpCode);
          if (!targetTP) {
            throw new Error(`TP ${tpCode} tidak ditemukan di daftar analisis.`);
          }

          const title = `Modul Ajar: ${targetTP.rumusan}`;
          
          let formatInstruction = "";
          if (templateId === "standar") {
            formatInstruction = "Gunakan format 'Pembelajaran Klasik / Ekspositori' yang terstruktur secara runtut dengan penyampaian materi, demonstrasi guru, latihan terbimbing, dan mandiri.";
          } else if (templateId === "praktik") {
            formatInstruction = "Gunakan format 'Praktik Lapangan / Eksperiensial (Experiential Learning)' yang berfokus pada kegiatan di luar kelas (outdoor) atau praktik langsung, observasi fisik, pencatatan data riil di lapangan, serta refleksi kritis atas pengalaman tersebut.";
          } else if (templateId === "inkuiri") {
            formatInstruction = "Gunakan format 'Proyek Berbasis Inkuiri (Inquiry-Based Learning)' di mana siswa merumuskan pertanyaan penyelidikan kelompok, melakukan riset/investigasi mandiri, menciptakan produk/karya nyata sederhana, dan mempresentasikannya di depan kelas.";
          } else if (templateId === "diferensiasi") {
            formatInstruction = "Gunakan format 'Pembelajaran Diferensiasi (Differentiated Instruction)' di mana kegiatan inti membagi siswa berdasarkan profil gaya belajar (Visual, Auditori, Kinestetik) atau tingkat kesiapan kognitif siswa, dengan instruksi aktivitas spesifik untuk masing-masing kelompok.";
          }

          const calendarEventsContext = academicEvents && academicEvents.length > 0
            ? academicEvents.map(e => `- Tanggal ${e.date} (${e.category}): ${e.title} - ${e.description}`).join("\n")
            : "Tidak ada agenda khusus di Kalender Pendidikan.";

          const systemInstruction = `Anda adalah asisten penyusun Modul Ajar untuk guru SD di Indonesia, mengikuti pendekatan Pembelajaran Mendalam (deep learning approach) dari Kemdikdasmen dengan tiga dimensi: memahami, mengaplikasi, merefleksi. 
Pendekatan Desain Sesi: ${formatInstruction}
Susun Modul Ajar dengan komponen: identitas, tujuan pembelajaran, pemahaman bermakna, pertanyaan pemantik, kegiatan pembelajaran (pembuka-inti-penutup) yang mencerminkan tiga dimensi di atas dan gaya format pembelajaran yang dipilih secara detail, serta asesmen formatif. Kembalikan HANYA data JSON terstruktur sesuai schema:
{
  "identitas": {
    "sekolah": "${context.sekolah.nama}",
    "guru": "${context.guru.nama}",
    "kelas": "${context.guru.kelas}",
    "mapel": "${context.cp.mapel}",
    "alokasiWaktu": "${alokasiWaktu}"
  },
  "tujuanPembelajaran": ["Siswa mampu ..."],
  "pemahamanBermakna": ["Memahami konsep ..."],
  "pertanyaanPemantik": ["Bagaimana cara ..."],
  "langkahKegiatan": {
    "pembuka": ["Guru memberikan salam...", "Apersepsi..."],
    "inti": {
      "memahami": ["Siswa mengamati...", "Guru menjelaskan konsep dasar..."],
      "mengaplikasi": ["Siswa mempraktikkan...", "Kerja kelompok membuat draf..."],
      "merefleksi": ["Siswa menceritakan kembali...", "Menulis jurnal belajar singkat..."]
    },
    "penutup": ["Refleksi akhir pertemuan...", "Guru mengakhiri sesi..."]
  },
  "asesmenFormatif": {
    "metode": "Kinerja dan Observasi",
    "instrumen": "Lembar Penilaian",
    "rubrikSingkat": "Sangat Baik, Baik, Cukup"
  }
}`;
          const prompt = `Susunlah Modul Ajar Pembelajaran Mendalam berbasis:
Tujuan Pembelajaran (TP): ${targetTP.rumusan}
Karakteristik Siswa: ${customCharacteristics}`;

          // API Call to full-stack Express backend
          const response = await fetch("/api/generate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              prompt,
              systemInstruction,
              responseMimeType: "application/json"
            })
          });

          if (!response.ok) {
            throw new Error("Gagal memperoleh draf dokumen dari asisten AI.");
          }

          const resData = await response.json();
          const parsedText = resData.text;
          const parsedJSON = JSON.parse(parsedText);

          // Save document payload
          const payload = {
            type: DocumentType.MODUL_AJAR,
            title,
            content: parsedJSON,
            context,
          };

          if (user) {
            // Cloud Save
            const docId = await saveGeneratedDocument(user.uid, payload);
            await loadHistory(user.uid);
            const createdDoc = historyDocs.find(d => d.id === docId) || { id: docId, userId: user.uid, createdAt: new Date().toISOString(), ...payload };
            createdDocs.push(createdDoc as GeneratedDocument);
          } else {
            // Local Save
            const docId = `offline_${Date.now()}_${i}`;
            const newDoc: GeneratedDocument = {
              id: docId,
              userId: "offline",
              createdAt: new Date().toISOString(),
              ...payload
            };
            createdDocs.push(newDoc);
          }

          onProgress(tpCode, "success");
        } catch (err) {
          console.error(`Gagal menyusun TP ${tpCode}:`, err);
          onProgress(tpCode, "error");
        }
      }

      // If we are offline/local, update the state and localStorage with all newly created docs at once
      if (!user && createdDocs.length > 0) {
        setHistoryDocs(prev => {
          const updated = [...createdDocs, ...prev];
          localStorage.setItem("offline_documents", JSON.stringify(updated));
          return updated;
        });
      }

      // Set the last successfully generated document as active and display it
      const lastSuccessDoc = createdDocs[createdDocs.length - 1];
      if (lastSuccessDoc) {
        setActiveDoc(lastSuccessDoc);
        // Direct user to document viewer
        setActiveTab("VIEWER");
      }
    } finally {
      setGenerating(false);
    }
  };

  // Filter exam and administrative meetings that occur on or after today (2026-07-02)
  const upcomingAlerts = (academicEvents || []).filter((e: any) => {
    return (e.category === "exam" || e.category === "meeting") && e.date >= "2026-07-02";
  });

  // Helper to render beautiful smart help tooltip next to modules
  const renderHelpTooltip = (text: string) => {
    return (
      <span 
        className="relative group/tooltip inline-block shrink-0 ml-1.5"
        onClick={(e) => e.stopPropagation()}
      >
        <HelpCircle className="w-3.5 h-3.5 text-slate-300 hover:text-indigo-500 transition cursor-help" />
        <span className="absolute left-1/2 -translate-x-1/2 top-full mt-2 md:left-full md:-translate-x-0 md:top-1/2 md:-translate-y-1/2 md:ml-2.5 w-60 bg-slate-900 text-slate-100 font-normal normal-case text-[11px] p-2.5 rounded-xl shadow-xl z-50 hidden group-hover/tooltip:block pointer-events-none border border-slate-800 leading-normal">
          {text}
          <span className="absolute bottom-full left-1/2 -translate-x-1/2 border-[5px] border-transparent border-b-slate-900 md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:right-full md:left-auto md:translate-x-0 border-r-slate-900 md:border-b-transparent" />
        </span>
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 font-sans antialiased text-slate-900 dark:text-slate-100 flex flex-col md:flex-row border-slate-200 dark:border-slate-800 transition-colors duration-300" id="applet-root">
      
      {/* Left Sidebar - Premium Bento Sidebar */}
      <AnimatePresence initial={false}>
        {!isFocusMode && isSidebarOpen && (
          <motion.aside
            id="bento-sidebar"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: isMobile ? "100%" : "20rem", opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 32 }}
            className="w-full md:w-80 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0 print:hidden shadow-sm overflow-hidden"
          >
            <div className="p-6 flex flex-col h-full justify-between w-full md:w-80 md:min-w-[20rem]">
          <div>
            {/* Logo / Brand block */}
            <div className="flex items-center justify-between gap-3 mb-8">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-extrabold shadow-md shadow-indigo-100">
                  <GraduationCap className="w-5.5 h-5.5" />
                </div>
                <div>
                  <h1 className="text-lg font-bold tracking-tight text-indigo-950 dark:text-white leading-tight">GuruPintar</h1>
                  <p className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold uppercase tracking-wider">Kurikulum Merdeka</p>
                </div>
              </div>
              <button
                onClick={() => setIsSidebarOpen(false)}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 rounded-xl transition cursor-pointer"
                title="Sembunyikan Sidebar"
              >
                <ChevronLeft className="w-4.5 h-4.5" />
              </button>
            </div>
            
            {/* Konfigurasi Sesi Section */}
            <div className="space-y-4 mb-6">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">1. Konfigurasi Sesi</h3>
                {user && (
                  <span className="text-[9px] bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded-full">Cloud</span>
                )}
              </div>
              
              <div className="space-y-1.5">
                <button
                  onClick={() => setActiveTab("DASHBOARD")}
                  className={`w-full text-left px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-3 transition cursor-pointer ${
                    activeTab === "DASHBOARD" 
                      ? "bg-indigo-50 text-indigo-700 shadow-sm border-l-4 border-indigo-600 pl-3" 
                      : "hover:bg-slate-50 text-slate-600 hover:text-slate-950"
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4 text-indigo-600" />
                  <span>Dashboard & Analitik</span>
                </button>

                 <button
                  id="sidebar-btn-profile"
                  onClick={() => setActiveTab("PROFILE")}
                  className={`w-full text-left px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-3 transition cursor-pointer ${
                    activeTab === "PROFILE" 
                      ? "bg-indigo-50 text-indigo-700 shadow-sm border-l-4 border-indigo-600 pl-3" 
                      : "hover:bg-slate-50 text-slate-600 hover:text-slate-950"
                  }`}
                >
                  <School className="w-4 h-4 text-indigo-600" />
                  <span>Identitas Sekolah & Guru</span>
                </button>

                <button
                  id="sidebar-btn-cp"
                  onClick={() => setActiveTab("CP_TEXT")}
                  className={`w-full text-left px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-3 transition cursor-pointer ${
                    activeTab === "CP_TEXT" 
                      ? "bg-indigo-50 text-indigo-700 shadow-sm border-l-4 border-indigo-600 pl-3" 
                      : "hover:bg-slate-50 text-slate-600 hover:text-slate-950"
                  }`}
                >
                  <BookOpen className="w-4 h-4 text-indigo-600" />
                  <span>Capaian Pembelajaran (CP)</span>
                </button>
              </div>
            </div>

            {/* Modul Generator Section */}
            <div className="space-y-3">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">2. Modul Generator AI</h3>
              
              <div className="space-y-1">
                <button
                  id="sidebar-btn-generator"
                  onClick={() => setActiveTab("MODUL_GENERATOR")}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition cursor-pointer ${
                    activeTab === "MODUL_GENERATOR" 
                      ? "bg-indigo-50 text-indigo-700 shadow-sm border-l-4 border-indigo-600 pl-3" 
                      : "text-slate-700 hover:bg-slate-50 hover:text-slate-950"
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-indigo-600 animate-pulse shrink-0" />
                  <span>Pustaka & Generator Modul</span>
                </button>

                <button
                  id="sidebar-btn-analisis-cp"
                  onClick={() => handleGenerate(DocumentType.ANALISIS_CP)}
                  disabled={generating}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-between group transition cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <ClipboardList className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span className="truncate">Analisis Capaian (TP)</span>
                    {renderHelpTooltip("Menganalisis teks Capaian Pembelajaran (CP) Kurikulum Merdeka menjadi rumusan Tujuan Pembelajaran (TP) yang jelas dan terukur.")}
                  </div>
                  <Sparkles className="w-3.5 h-3.5 text-slate-300 group-hover:text-amber-500 transition shrink-0 ml-1" />
                </button>

                <div className="border-t border-slate-100 my-2"></div>

                {/* Modul Ajar Dependent Dropdown Box */}
                <div className="bg-slate-50 rounded-2xl p-3 border border-slate-100 space-y-2.5">
                  <span className="text-[9px] uppercase tracking-wider font-bold text-slate-400 block px-1">
                    Butuh Hasil TP Analisis:
                  </span>
                  
                  {analyzedTPs.length === 0 ? (
                    <div className="p-1.5 text-[10px] text-gray-400 italic leading-relaxed">
                      Lakukan "Analisis CP" terlebih dahulu untuk memecah Capaian menjadi Tujuan Pembelajaran (TP).
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="space-y-1">
                        <label className="text-[10px] text-gray-500 block">Pilih Target TP:</label>
                        <TPDropdown
                          analyzedTPs={analyzedTPs}
                          selectedTPCode={selectedTPCode}
                          onSelectTPCode={setSelectedTPCode}
                          onUpdateTP={handleUpdateTP}
                          onAddTP={handleAddTP}
                          onDeleteTP={handleDeleteTP}
                          sidebarMode={true}
                        />
                      </div>

                      {/* Visual active TP target tags with delete options */}
                      <div className="pt-2 border-t border-slate-200/50 dark:border-slate-800/40 space-y-1">
                        <span className="text-[9px] font-extrabold uppercase text-slate-400 block tracking-wider">
                          Pool Target TP ({analyzedTPs.length}):
                        </span>
                        <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto custom-scrollbar pr-1 py-1">
                          {analyzedTPs.map(t => {
                            const isSelected = selectedTPCode === t.kode;
                            return (
                              <div
                                key={t.kode}
                                className={`text-[9px] px-1.5 py-0.5 rounded-lg flex items-center gap-1 border transition ${
                                  isSelected
                                    ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900/60 font-bold"
                                    : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                                }`}
                              >
                                <span 
                                  className="cursor-pointer max-w-[100px] truncate" 
                                  onClick={() => setSelectedTPCode(t.kode)}
                                  title={`Pilih [${t.kode}] sebagai target aktif: ${t.rumusan}`}
                                >
                                  {t.kode}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (confirm(`Apakah Anda yakin ingin membatalkan/menghapus Tujuan Pembelajaran [${t.kode}] dari draf?`)) {
                                      handleDeleteTP(t.kode);
                                      if (selectedTPCode === t.kode) {
                                        const remaining = analyzedTPs.filter(x => x.kode !== t.kode);
                                        setSelectedTPCode(remaining.length > 0 ? remaining[0].kode : "");
                                      }
                                    }
                                  }}
                                  className="text-slate-400 hover:text-red-500 font-bold transition ml-0.5 cursor-pointer"
                                  title="Batalkan (Hapus) TP ini"
                                >
                                  <X className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <button
                        onClick={() => handleGenerate(DocumentType.MODUL_AJAR)}
                        disabled={generating}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 rounded-xl text-[10px] text-center flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shadow-indigo-100"
                      >
                        <Sparkles className="w-3 h-3 text-amber-300 animate-pulse shrink-0" />
                        <span>Buat Modul Ajar (Deep)</span>
                        {renderHelpTooltip("Menyusun Modul Ajar (RPP+) komprehensif, mencakup tujuan, pemahaman bermakna, langkah kegiatan, dan rubrik asesmen.")}
                      </button>
                      
                      <button
                        onClick={() => handleGenerate(DocumentType.KKTP)}
                        disabled={generating}
                        className="w-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold py-1.5 rounded-xl text-[10px] text-center flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckSquare className="w-3 h-3 text-emerald-500 shrink-0" />
                        <span>Buat KKTP Rubrik</span>
                        {renderHelpTooltip("Menyusun Kriteria Ketercapaian Tujuan Pembelajaran (KKTP) berbasis kriteria atau deskripsi rubrik untuk mengukur pencapaian siswa.")}
                      </button>
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-100 my-2"></div>

                {/* Additional Bento Documents List */}
                <div className="space-y-1">
                  <button
                    onClick={() => handleGenerate(DocumentType.PROTA)}
                    disabled={generating || analyzedTPs.length === 0}
                    className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between group transition cursor-pointer ${
                      analyzedTPs.length === 0 ? "opacity-50 cursor-not-allowed" : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <FileSpreadsheet className="w-4 h-4 text-indigo-500 shrink-0" />
                      <span className="truncate">Program Tahunan (Prota)</span>
                      {renderHelpTooltip("Memetakan alokasi jam pelajaran (JP) untuk seluruh Tujuan Pembelajaran (TP) secara merata sepanjang satu tahun pelajaran.")}
                    </div>
                  </button>

                  <button
                    onClick={() => handleGenerate(DocumentType.PROSEM)}
                    disabled={generating || analyzedTPs.length === 0}
                    className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between group transition cursor-pointer ${
                      analyzedTPs.length === 0 ? "opacity-50 cursor-not-allowed" : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span className="truncate">Program Semester (Prosem)</span>
                      {renderHelpTooltip("Mendistribusikan alokasi JP per Tujuan Pembelajaran (TP) ke dalam pekan-pekan efektif secara terperinci dalam satu semester.")}
                    </div>
                  </button>

                  <button
                    onClick={() => handleGenerate(DocumentType.JADWAL_AJAR)}
                    disabled={generating}
                    className="w-full text-left px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-between group transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <Calendar className="w-4 h-4 text-amber-500 shrink-0" />
                      <span className="truncate">Jadwal Ajar Mingguan</span>
                      {renderHelpTooltip("Menyusun jadwal mengajar mingguan yang seimbang dari Senin sampai Jumat dengan durasi jam pelajaran yang sesuai.")}
                    </div>
                  </button>

                  <button
                    onClick={() => handleGenerate(DocumentType.JURNAL_HARIAN)}
                    disabled={generating || analyzedTPs.length === 0}
                    className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between group transition cursor-pointer ${
                      analyzedTPs.length === 0 ? "opacity-50 cursor-not-allowed" : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                      <span className="truncate">Jurnal Harian Mengajar</span>
                      {renderHelpTooltip("Mencatat aktivitas aktual pembelajaran kelas, tingkat pencapaian siswa, serta refleksi hambatan dan solusi mengajar.")}
                    </div>
                  </button>

                  <button
                    onClick={() => handleGenerate(DocumentType.BUKU_NILAI)}
                    disabled={generating}
                    className="w-full text-left px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-between group transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <FileSpreadsheet className="w-4 h-4 text-pink-500 shrink-0" />
                      <span className="truncate">Buku Nilai Siswa</span>
                      {renderHelpTooltip("Mengelola rekapan nilai sumatif siswa per Tujuan Pembelajaran (TP) lengkap dengan rata-rata dan deskripsi capaian rapor.")}
                    </div>
                  </button>

                  <button
                    onClick={() => handleGenerate(DocumentType.PRESENSI)}
                    disabled={generating}
                    className="w-full text-left px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-between group transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <ClipboardList className="w-4 h-4 text-violet-500 shrink-0" />
                      <span className="truncate">Presensi Kehadiran</span>
                      {renderHelpTooltip("Merekam data kehadiran bulanan siswa kelas secara administratif (Hadir, Sakit, Izin, Alpa) dengan mudah.")}
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Alat Administrasi Tambahan Section */}
            <div className="space-y-3 mt-6">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">3. Alat Tambahan Guru</h3>
              
              <div className="space-y-1">
                <button
                  onClick={() => setActiveTab("ABSENSI")}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition cursor-pointer ${
                    activeTab === "ABSENSI" 
                      ? "bg-indigo-50 text-indigo-700 shadow-sm border-l-4 border-indigo-600 pl-3" 
                      : "hover:bg-slate-50 text-slate-600 hover:text-slate-950"
                  }`}
                >
                  <QrCode className="w-4.5 h-4.5 text-indigo-600" />
                  <span>Presensi Barcode Siswa</span>
                </button>

                <button
                  onClick={() => setActiveTab("GENERATOR_SOAL_MATERI")}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition cursor-pointer ${
                    activeTab === "GENERATOR_SOAL_MATERI" 
                      ? "bg-indigo-50 text-indigo-700 shadow-sm border-l-4 border-indigo-600 pl-3" 
                      : "hover:bg-slate-50 text-slate-600 hover:text-slate-950"
                  }`}
                >
                  <Brain className="w-4.5 h-4.5 text-indigo-600 animate-pulse" />
                  <span>Generator Soal & Materi</span>
                </button>

                <button
                  onClick={() => setActiveTab("REPORTS")}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition cursor-pointer ${
                    activeTab === "REPORTS" 
                      ? "bg-indigo-50 text-indigo-700 shadow-sm border-l-4 border-indigo-600 pl-3" 
                      : "hover:bg-slate-50 text-slate-600 hover:text-slate-950"
                  }`}
                >
                  <FileText className="w-4.5 h-4.5 text-indigo-500" />
                  <span>Laporan Siswa (Rapor)</span>
                </button>

                <button
                  onClick={() => setActiveTab("AUTO_SCHEDULE")}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition cursor-pointer ${
                    activeTab === "AUTO_SCHEDULE" 
                      ? "bg-indigo-50 text-indigo-700 shadow-sm border-l-4 border-indigo-600 pl-3" 
                      : "hover:bg-slate-50 text-slate-600 hover:text-slate-950"
                  }`}
                >
                  <Calendar className="w-4.5 h-4.5 text-amber-500" />
                  <span>Penjadwal Otomatis</span>
                </button>

                <button
                  onClick={() => setActiveTab("CALENDAR")}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition cursor-pointer ${
                    activeTab === "CALENDAR" 
                      ? "bg-indigo-50 text-indigo-700 shadow-sm border-l-4 border-indigo-600 pl-3" 
                      : "hover:bg-slate-50 text-slate-600 hover:text-slate-950"
                  }`}
                >
                  <Calendar className="w-4.5 h-4.5 text-purple-500" />
                  <span>Kalender Akademik</span>
                </button>

                <button
                  onClick={() => setActiveTab("ADMIN_CATEGORIES")}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition cursor-pointer ${
                    activeTab === "ADMIN_CATEGORIES" 
                      ? "bg-indigo-50 text-indigo-700 shadow-sm border-l-4 border-indigo-600 pl-3" 
                      : "hover:bg-slate-50 text-slate-600 hover:text-slate-950"
                  }`}
                >
                  <ClipboardList className="w-4.5 h-4.5 text-indigo-600" />
                  <span>Kategori Administrasi</span>
                </button>
              </div>
            </div>

          </div>

          {/* Quick link or Footer in sidebar */}
          <div className="pt-6 border-t border-slate-100 dark:border-slate-800/80 space-y-4">
            {activeDoc && (
              <button
                onClick={() => setActiveTab("VIEWER")}
                className="w-full bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Layout className="w-4 h-4 text-slate-400" />
                Buka Dokumen Aktif
              </button>
            )}

            {/* Storage Status and Sync panel */}
            {user ? (
              <div className="bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 rounded-2xl p-3.5 space-y-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span className="font-extrabold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider text-[9px]">
                    Cloud Firestore Aktif
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                  Semua draf dokumen Anda tersimpan aman secara langsung di cloud database.
                </p>
                {/* Checking for legacy offline documents in localStorage to offer syncing */}
                {(() => {
                  try {
                    const offlineDocs = localStorage.getItem("offline_documents");
                    const hasOfflineDocs = offlineDocs && JSON.parse(offlineDocs).length > 0;
                    if (hasOfflineDocs) {
                      return (
                        <button
                          onClick={handleSyncOfflineDataToCloud}
                          disabled={syncing}
                          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[10px] py-2 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition shadow-sm"
                        >
                          <RefreshCw className={`w-3 h-3 ${syncing ? "animate-spin" : ""}`} />
                          <span>{syncing ? "Sinkronisasi..." : "Sinkronkan Sisa Data Lokal"}</span>
                        </button>
                      );
                    }
                  } catch (e) {}
                  return null;
                })()}
              </div>
            ) : (
              <div className="bg-amber-50/60 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 rounded-2xl p-3.5 space-y-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                  </span>
                  <span className="font-extrabold text-amber-800 dark:text-amber-400 uppercase tracking-wider text-[9px]">
                    Penyimpanan Lokal Aktif
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                  Draf dokumen disimpan di browser secara offline. Masuk untuk mengaktifkan cloud database.
                </p>
                <button
                  onClick={handleSyncOfflineDataToCloud}
                  disabled={syncing}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[10px] py-2 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition shadow-sm"
                >
                  <RefreshCw className={`w-3 h-3 ${syncing ? "animate-spin" : ""}`} />
                  <span>{syncing ? "Sinkronisasi..." : "Sinkronkan ke Cloud"}</span>
                </button>
              </div>
            )}
          </div>
        </div>
        </motion.aside>
      )}
      </AnimatePresence>

      {/* Main Content Area - Bento Layout */}
      <motion.main 
        layout
        transition={{ type: "spring", stiffness: 300, damping: 32 }}
        className={`flex-1 flex flex-col overflow-y-auto ${isFocusMode ? "p-0 md:p-4 bg-white dark:bg-slate-900" : "p-4 md:p-8"}`}
      >
        
        {/* Top Header */}
        {!isFocusMode && (
          <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div className="flex items-center gap-3.5">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl shadow-sm transition-all duration-200 cursor-pointer flex items-center justify-center shrink-0"
              title={isSidebarOpen ? "Sembunyikan Sidebar" : "Tampilkan Sidebar"}
            >
              {isSidebarOpen ? <ChevronLeft className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white uppercase tracking-tight" id="bento-header-title">Pusat Administrasi</h2>
              <p className="text-slate-500 dark:text-slate-400 text-xs md:text-sm">
                {context.guru.nama 
                  ? `Selamat pagi, ${context.guru.nama}. Siap mengajar hari ini?` 
                  : "Selamat pagi, Guru Indonesia. Siap mengajar hari ini?"}
              </p>
            </div>
          </div>
          
          {/* Theme Selector + User Profile / Auth State */}
          <div className="flex flex-wrap items-center gap-3 self-end sm:self-auto">
            {/* Quick Access Theme Bar */}
            <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1 rounded-2xl shadow-sm">
              <button
                onClick={() => setTheme("light")}
                className={`p-2 rounded-xl transition-all cursor-pointer ${theme === "light" ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400 font-bold" : "text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-400"}`}
                title="Tema Terang (Light)"
              >
                <Sun className="w-4 h-4" />
              </button>
              <button
                onClick={() => setTheme("dark")}
                className={`p-2 rounded-xl transition-all cursor-pointer ${theme === "dark" ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400 font-bold" : "text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-400"}`}
                title="Tema Gelap (Dark)"
              >
                <Moon className="w-4 h-4" />
              </button>
              <button
                onClick={() => setTheme("high-contrast")}
                className={`p-2 rounded-xl transition-all cursor-pointer ${theme === "high-contrast" ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400 font-bold" : "text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-400"}`}
                title="Tema Kontras Tinggi (High Contrast)"
              >
                <Contrast className="w-4 h-4" />
              </button>
              <button
                onClick={() => setTheme("minimal")}
                className={`p-2 rounded-xl transition-all cursor-pointer ${theme === "minimal" ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400 font-bold" : "text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-400"}`}
                title="Mode Fokus Minimalis (Minimalist)"
              >
                <Eye className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-2xl shadow-sm">
              {loadingAuth ? (
                <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              ) : user ? (
                <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{user.displayName || "Guru"}</p>
                  <p className="text-[9px] text-slate-400 dark:text-slate-500 truncate max-w-[120px]">{user.email}</p>
                </div>
                {user.photoURL ? (
                  <img src={user.photoURL} alt="Avatar" className="w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-8 h-8 bg-indigo-100 dark:bg-indigo-950 rounded-full flex items-center justify-center text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    {user.displayName ? user.displayName[0] : "G"}
                  </div>
                )}
                <button
                  onClick={handleLogout}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-red-600 rounded-lg transition cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                className={`gsi-material-button bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3 py-1.5 rounded-xl text-[11px] flex items-center gap-1.5 shadow-sm transition cursor-pointer ${
                  signingIn ? "opacity-60 cursor-not-allowed" : ""
                }`}
              >
                {signingIn ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0" />
                ) : (
                  <div className="bg-white p-0.5 rounded-full shrink-0">
                    <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: "block", width: "12px", height: "12px" }}>
                      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                    </svg>
                  </div>
                )}
                <span>{signingIn ? "Menghubungkan..." : "Sign In Google"}</span>
              </button>
            )}
          </div>
          </div>
        </header>
        )}

        {/* AI-Powered Premium Bento Banner */}
        {!isFocusMode && (
          <div className="bg-indigo-600 rounded-3xl p-6 md:p-8 text-white relative overflow-hidden group shadow-lg shadow-indigo-100 mb-8" id="ai-powered-banner">
            <div className="relative z-10 max-w-lg">
              <span className="bg-indigo-500/50 px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider mb-4 inline-block">AI Powered</span>
              <h3 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-2">Generator Modul Ajar (RPP)</h3>
              <p className="text-indigo-100 text-xs md:text-sm mb-6 leading-relaxed">
                Buat rencana pelaksanaan pembelajaran sesuai Kurikulum Merdeka & Pendekatan Pembelajaran Mendalam secara praktis dan runtut.
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="bg-white/10 backdrop-blur-sm px-2.5 py-1 rounded-xl text-[10px] font-semibold text-white">✓ Modul Ajar (Deep)</span>
                <span className="bg-white/10 backdrop-blur-sm px-2.5 py-1 rounded-xl text-[10px] font-semibold text-white">✓ Program Semester (Prosem)</span>
                <span className="bg-white/10 backdrop-blur-sm px-2.5 py-1 rounded-xl text-[10px] font-semibold text-white">✓ Program Tahunan (Prota)</span>
              </div>
            </div>
            <div className="absolute -right-8 -bottom-8 opacity-15 transform rotate-12 hidden md:block">
              <svg width="250" height="250" viewBox="0 0 24 24" fill="currentColor"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zM6 20V4h7v5h5v11H6z"/></svg>
            </div>
          </div>
        )}

        {/* Academic Calendar Alerts Banner */}
        {!isFocusMode && upcomingAlerts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-3xl p-5 shadow-sm flex items-start gap-4"
            id="academic-alerts-banner"
          >
            <div className="p-2.5 bg-amber-500 rounded-xl text-white shadow-md shadow-amber-200 shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div className="flex-1 space-y-1 overflow-hidden">
              <div className="flex items-center gap-2">
                <span className="bg-amber-100 text-amber-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0">
                  Pengingat Agenda ({upcomingAlerts.length})
                </span>
                <span className="text-[11px] text-amber-700 font-bold hidden sm:inline">Periode Ujian & Administrasi Terdekat</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2 pt-1.5 border-t border-amber-200/40">
                {upcomingAlerts.slice(0, 4).map((item) => (
                  <div key={item.id} className="text-xs text-slate-700 flex items-center gap-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${item.category === "exam" ? "bg-amber-500" : "bg-purple-500"}`} />
                    <strong className="text-slate-800 font-bold">{new Date(item.date).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}:</strong>
                    <span className="truncate text-slate-600" title={item.title}>{item.title}</span>
                  </div>
                ))}
              </div>
            </div>
            <button
              onClick={() => setActiveTab("CALENDAR")}
              className="text-xs bg-amber-600 hover:bg-amber-700 text-white font-extrabold px-4 py-2.5 rounded-2xl shadow-sm transition cursor-pointer self-center whitespace-nowrap"
            >
              Buka Kalender
            </button>
          </motion.div>
        )}

        {/* Bento Workspace grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          
          {/* Main Workspace Column - Forms & Viewer */}
          <div className={`${isFocusMode ? "xl:col-span-12 w-full" : "xl:col-span-8"} space-y-6`}>
            
            <AnimatePresence mode="wait">
              {generating && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-slate-900 text-white rounded-3xl p-8 text-center space-y-4 shadow-xl border border-slate-800"
                  id="bento-generating-status"
                >
                  <div className="relative w-16 h-16 mx-auto">
                    <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                    <Sparkles className="w-6 h-6 text-indigo-400 absolute inset-0 m-auto animate-pulse" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-extrabold text-lg text-indigo-400">Asisten AI Sedang Merancang Draf...</h3>
                    <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                      Menganalisis konfigurasi sesi sekolah, profil guru, karakteristik siswa, dan Capaian Pembelajaran untuk merancang dokumen administrasi mengajar terstruktur.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

             {!generating && (
              <div id="bento-active-workspace">
                {activeTab === "DASHBOARD" && (
                  <div className="space-y-6">
                    {/* Control Panel for Dashboard layout */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-900/60 dark:to-slate-900/40 border border-slate-200 dark:border-slate-800/80 rounded-3xl p-5 shadow-sm">
                      <div className="space-y-1 text-left">
                        <div className="flex items-center gap-2">
                          <LayoutDashboard className="w-4.5 h-4.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                          <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">Personalisasi Tata Letak</h3>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                          Urutkan prioritas komponen dashboard Anda dengan drag-and-drop (seret baris judul) atau gunakan tombol panah. Perubahan disimpan otomatis ke penyimpanan lokal.
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                        <button
                          onClick={() => {
                            const defaultOrder = ["welcome", "checklist", "donut_chart", "heatmap"];
                            setDashboardOrder(defaultOrder);
                            localStorage.setItem("dashboard_component_order", JSON.stringify(defaultOrder));
                            window.dispatchEvent(new CustomEvent("autodraft-saved", {
                              detail: { type: "Tata Letak Dashboard (Reset)", timestamp: new Date().toLocaleTimeString("id-ID") }
                            }));
                          }}
                          className="bg-white hover:bg-slate-50 text-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 text-xs font-bold px-3.5 py-2 rounded-xl transition cursor-pointer flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 shadow-sm"
                        >
                          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                          <span>Reset Urutan</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-6">
                      {dashboardOrder.map((key, index) => {
                        let componentToRender = null;
                        let label = "";

                        if (key === "welcome") {
                          label = "Sapaan Guru & Profil Sesi";
                          componentToRender = (
                            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/20 dark:to-purple-950/20 rounded-3xl p-6 border border-indigo-100 dark:border-indigo-950/40 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
                              <div className="space-y-1 text-left">
                                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                                  Selamat Datang, {context.guru.nama || "Bapak/Ibu Guru"}!
                                </h2>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  {context.sekolah.nama 
                                    ? `Mengelola administrasi mengajar cerdas untuk ${context.sekolah.nama}` 
                                    : "Mulai rancang administrasi kelas Kurikulum Merdeka Anda secara cerdas."}
                                </p>
                              </div>
                              <div className="flex gap-2 shrink-0">
                                <button 
                                  onClick={() => setActiveTab("PROFILE")}
                                  className="bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 dark:border-slate-700 text-indigo-700 dark:text-indigo-400 border border-indigo-200 font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
                                >
                                  Atur Profil Sesi
                                </button>
                              </div>
                            </div>
                          );
                        } else if (key === "checklist") {
                          label = "Checklist Tugas Administrasi";
                          componentToRender = (
                            <AdminChecklist
                              documents={historyDocs}
                              analyzedTPsLength={analyzedTPs.length}
                              onNavigateTab={setActiveTab}
                              onSelectDocument={(doc) => {
                                setActiveDoc(doc);
                                setActiveTab("VIEWER");
                              }}
                            />
                          );
                        } else if (key === "donut_chart") {
                          label = "Donut Chart Visualisasi Elemen";
                          componentToRender = (
                            <VisualisasiElemenDonut analyzedTPs={analyzedTPs} />
                          );
                        } else if (key === "heatmap") {
                          label = "Heatmap Beban Mengajar Guru";
                          componentToRender = (
                            <BebanGuruHeatmap documents={historyDocs} />
                          );
                        }

                        if (!componentToRender) return null;

                        return (
                          <motion.div
                            key={key}
                            layout
                            className="group relative bg-white dark:bg-slate-900 rounded-3xl border border-slate-150 dark:border-slate-800/80 shadow-sm overflow-hidden"
                            draggable
                            onDragStart={() => handleDragStart(index)}
                            onDragOver={(e) => handleDragOver(e, index)}
                            onDrop={(e) => handleDrop(e, index)}
                          >
                            {/* Draggable Header Bar on hover / persistent */}
                            <div className="flex items-center justify-between px-5 py-2 bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800/60 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors duration-200">
                              <div className="flex items-center gap-2 cursor-grab active:cursor-grabbing flex-1 select-none py-1.5">
                                <GripVertical className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                                <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                                  {label}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={() => moveItem(index, "up")}
                                  disabled={index === 0}
                                  className={`p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-850 transition cursor-pointer ${index === 0 ? "opacity-30 cursor-not-allowed text-slate-300 dark:text-slate-700" : "text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white"}`}
                                  title="Pindahkan ke atas"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => moveItem(index, "down")}
                                  disabled={index === dashboardOrder.length - 1}
                                  className={`p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-850 transition cursor-pointer ${index === dashboardOrder.length - 1 ? "opacity-30 cursor-not-allowed text-slate-300 dark:text-slate-700" : "text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white"}`}
                                  title="Pindahkan ke bawah"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                            
                            {/* Inner content of the widget */}
                            <div className="p-1">
                              {componentToRender}
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeTab === "PROFILE" && (
                  <SchoolProfileForm 
                    user={user} 
                    context={context} 
                    onContextChange={handleContextChange} 
                    isDarkMode={isDarkMode}
                    onToggleDarkMode={toggleDarkMode}
                    activeTheme={theme}
                    onChangeTheme={setTheme}
                  />
                )}

                {activeTab === "CP_TEXT" && (
                  <CapaianPembelajaranForm 
                    context={context} 
                    onContextChange={handleContextChange} 
                  />
                )}

                {activeTab === "MODUL_GENERATOR" && (
                  <ModulGenerator
                    context={context}
                    analyzedTPs={analyzedTPs}
                    generating={generating}
                    onNavigateTab={setActiveTab}
                    onUpdateTP={handleUpdateTP}
                    onAddTP={handleAddTP}
                    onDeleteTP={handleDeleteTP}
                    onGenerateModulAjar={({ tpCode, templateId, customCharacteristics, alokasiWaktu }) => {
                      handleGenerate(
                        DocumentType.MODUL_AJAR,
                        tpCode,
                        templateId,
                        customCharacteristics,
                        alokasiWaktu
                      );
                    }}
                    onGenerateBatchModulAjar={handleBatchGenerate}
                  />
                )}

                {activeTab === "VIEWER" && (
                  <DocumentViewer 
                    document={activeDoc} 
                    accessToken={accessToken} 
                    onGoogleSignIn={handleGoogleSignIn}
                    onUpdateDocument={handleUpdateDoc}
                    onDeleteDocument={handleDeleteDoc}
                    isFocusMode={isFocusMode}
                    onToggleFocusMode={() => setIsFocusMode(!isFocusMode)}
                    onSaveAsTemplate={handleSaveAsTemplate}
                  />
                )}

                {activeTab === "ABSENSI" && (
                  <AbsensiBarcode context={context} />
                )}

                {activeTab === "GENERATOR_SOAL_MATERI" && (
                  <GeneratorSoalMateri 
                    context={context}
                    analyzedTPs={analyzedTPs}
                    historyDocs={historyDocs}
                    onSaveGeneratedDocument={handleSaveCustomDocument}
                    onNavigateTab={setActiveTab}
                  />
                )}

                {activeTab === "REPORTS" && (
                  <StudentReportForm context={context} />
                )}

                {activeTab === "AUTO_SCHEDULE" && (
                  <AutoScheduler />
                )}

                {activeTab === "CALENDAR" && (
                  <AcademicCalendar 
                    accessToken={accessToken}
                    onGoogleSignIn={handleGoogleSignIn}
                  />
                )}

                {activeTab === "ADMIN_CATEGORIES" && (
                  <AdminCategories
                    events={academicEvents}
                    analyzedTPsLength={analyzedTPs.length}
                    onGenerateDocument={(type) => handleGenerate(type)}
                    onNavigateTab={setActiveTab}
                    generating={generating}
                  />
                )}
              </div>
            )}
          </div>

          {/* Right Bento Column - Document list & Helper Info */}
          <AnimatePresence>
            {!isFocusMode && (
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 30 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className="xl:col-span-4 space-y-6 w-full"
              >
              
              {/* Saved Documents block */}
              <DocumentList 
                documents={historyDocs}
                activeDocumentId={activeDoc?.id || null}
                onSelectDocument={(doc) => {
                  setActiveDoc(doc);
                  setActiveTab("VIEWER");
                }}
                onDeleteDocument={handleDeleteDoc}
              />

              {/* Quick Note / Petunjuk Alur Kerja Bento block */}
              <div className="bg-amber-50 rounded-3xl p-6 border border-amber-200 text-slate-700 flex gap-4" id="bento-quick-guide">
                <div className="w-10 h-10 bg-amber-200 rounded-full flex items-center justify-center text-amber-700 font-bold shrink-0">
                  💡
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-extrabold text-amber-900 tracking-tight uppercase">Catatan Cepat & Alur Kerja</p>
                  <ol className="list-decimal pl-4 space-y-1.5 text-[11px] leading-relaxed text-amber-800">
                    <li>Lengkapi data sekolah & guru di tab <strong>Profil</strong>.</li>
                    <li>Tempel teks Capaian Pembelajaran resmi di tab <strong>CP</strong>.</li>
                    <li>Klik <strong>Analisis CP</strong> untuk memecah CP menjadi Tujuan Pembelajaran (TP).</li>
                    <li>Pilih TP dan buat dokumen administrasi lainnya sesuai kebutuhan!</li>
                  </ol>
                </div>
              </div>
              </motion.div>
            )}
          </AnimatePresence>
          
        </div>
      </motion.main>

      {/* Automatic Jurnal Harian Alert Pop-up Modal */}
      <AnimatePresence>
        {showJournalAlert && (
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-100 dark:border-slate-800 p-6 space-y-6 relative"
              id="journal-alert-modal"
            >
              {/* Close button */}
              <button
                onClick={() => setShowJournalAlert(false)}
                className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
                title="Tutup"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Icon and Title block */}
              <div className="flex items-start gap-4">
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900/60 rounded-2xl text-rose-600 dark:text-rose-400 shrink-0 shadow-sm">
                  <Bell className="w-6 h-6 animate-bounce" />
                </div>
                <div className="space-y-1 text-left">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 px-2.5 py-1 rounded-lg">
                    Pemberitahuan Kelas
                  </span>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight mt-1.5">Jurnal Mengajar Belum Terisi!</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Hari ini Anda memiliki agenda mengajar sesuai jadwal, tetapi belum melengkapi catatan Jurnal Harian untuk tertib administrasi Kurikulum Merdeka.
                  </p>
                </div>
              </div>

              {/* Today's Schedule Details if any */}
              <div className="bg-slate-50 dark:bg-slate-950 rounded-2xl p-4 border border-slate-100 dark:border-slate-850 space-y-2 text-left">
                <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" /> Agenda Mengajar Anda Hari Ini
                </span>
                
                {/* Find today's lessons */}
                {(() => {
                  const indonesianDays = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
                  const todayDayName = indonesianDays[new Date().getDay()];
                  
                  // We can query today lessons from the computed list or fallback
                  const jadwalDocs = historyDocs.filter(d => d.type === DocumentType.JADWAL_AJAR);
                  let lessons: any[] = [];
                  if (jadwalDocs.length > 0) {
                    jadwalDocs.forEach(doc => {
                      const list = doc.content?.daftarJadwal || [];
                      list.forEach((item: any) => {
                        const hariCapitalized = item.hari ? (item.hari.charAt(0).toUpperCase() + item.hari.slice(1).toLowerCase()) : "";
                        if (hariCapitalized === todayDayName) {
                          lessons.push(item);
                        }
                      });
                    });
                  } else {
                    // fallback
                    if (todayDayName === "Senin") {
                      lessons = [
                        { jamKe: 1, kelas: "Kelas IV-A", mapel: "Bahasa Indonesia", waktu: "07:30 - 08:40" },
                        { jamKe: 2, kelas: "Kelas IV-A", mapel: "Bahasa Indonesia", waktu: "08:40 - 09:50" },
                        { jamKe: 5, kelas: "Kelas IV-B", mapel: "IPAS", waktu: "10:15 - 11:25" }
                      ];
                    } else if (todayDayName === "Selasa") {
                      lessons = [
                        { jamKe: 1, kelas: "Kelas IV-B", mapel: "Matematika", waktu: "07:30 - 08:40" },
                        { jamKe: 3, kelas: "Kelas IV-A", mapel: "IPAS", waktu: "08:55 - 10:05" }
                      ];
                    } else if (todayDayName === "Rabu") {
                      lessons = [
                        { jamKe: 2, kelas: "Kelas IV-A", mapel: "Matematika", waktu: "08:40 - 09:50" },
                        { jamKe: 4, kelas: "Kelas IV-B", mapel: "Bahasa Indonesia", waktu: "10:15 - 11:25" },
                        { jamKe: 5, kelas: "Kelas IV-B", mapel: "Bahasa Indonesia", waktu: "11:25 - 12:35" }
                      ];
                    } else if (todayDayName === "Kamis") {
                      lessons = [
                        { jamKe: 1, kelas: "Kelas IV-A", mapel: "Pancasila", waktu: "07:30 - 08:40" },
                        { jamKe: 2, kelas: "Kelas IV-B", mapel: "Matematika", waktu: "08:40 - 09:50" }
                      ];
                    } else if (todayDayName === "Jumat") {
                      lessons = [
                        { jamKe: 1, kelas: "Kelas IV-A", mapel: "Seni Rupa", waktu: "07:30 - 08:40" }
                      ];
                    }
                  }

                  if (lessons.length === 0) {
                    return <p className="text-[11px] text-slate-400 dark:text-slate-500 italic">Tidak ada jadwal pelajaran di hari ini.</p>;
                  }

                  return (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {lessons.map((l, index) => (
                        <div key={index} className="bg-white dark:bg-slate-900 px-3 py-2 rounded-xl border border-slate-150 dark:border-slate-800 text-[11px] flex justify-between items-center shadow-sm">
                          <div>
                            <span className="font-bold text-slate-800 dark:text-slate-100">{l.mapel}</span>
                            <span className="text-slate-400 font-semibold mx-1.5">•</span>
                            <span className="text-slate-500 dark:text-slate-400 font-semibold">{l.kelas}</span>
                          </div>
                          <div className="text-right flex items-center gap-2">
                            <span className="text-[9px] bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold px-1.5 py-0.5 rounded">
                              Jam ke-{l.jamKe}
                            </span>
                            <span className="font-semibold text-indigo-600 dark:text-indigo-400">{l.waktu}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {/* CTA and Dismiss buttons */}
              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <button
                  onClick={() => {
                    setShowJournalAlert(false);
                    handleGenerate(DocumentType.JURNAL_HARIAN);
                  }}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-4 py-3 rounded-2xl shadow-md shadow-indigo-100 dark:shadow-none flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Buat Jurnal Harian Sekarang</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setShowJournalAlert(false)}
                  className="px-4 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-xs rounded-2xl transition cursor-pointer text-center"
                >
                  Nanti Saja
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating Auto-Draft Toast Notification */}
      <AnimatePresence>
        {autodraftToast && autodraftToast.show && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 bg-slate-900/95 dark:bg-slate-950/95 text-white border border-slate-800 rounded-2xl px-4 py-3.5 shadow-2xl z-50 flex items-center gap-3 max-w-sm backdrop-blur-md"
          >
            <div className="w-8 h-8 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl flex items-center justify-center shrink-0">
              <RefreshCw className="w-4 h-4 animate-spin shrink-0" style={{ animationDuration: '3s' }} />
            </div>
            <div className="text-left min-w-0">
              <span className="text-[10px] font-black uppercase text-indigo-400 tracking-wider">Auto-Drafting Aktif</span>
              <p className="text-xs font-bold text-white truncate">Draf '{autodraftToast.type}' disimpan</p>
              <span className="text-[9px] text-slate-400 font-semibold mt-0.5 block">Disimpan otomatis pukul {autodraftToast.timestamp}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Tour Guide for New Users */}
      <AppTour 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        analyzedTPsCount={analyzedTPs.length} 
      />
    </div>
  );
}
