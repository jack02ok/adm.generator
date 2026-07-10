export interface SchoolProfile {
  nama: string;
  npsn: string;
  alamat: string;
  kepalaSekolah: string;
}

export interface TeacherProfile {
  nama: string;
  nip: string;
  kelas: string;
  mapel: string;
}

export interface CapaianPembelajaran {
  fase: string;
  mapel: string;
  teksCP: string;
  elemen: string[];
}

export interface AcademicYear {
  tahun: string;
  semester: string;
  mingguEfektif: number;
}

export interface StudentCharacteristic {
  deskripsi: string;
}

export interface SessionContext {
  sekolah: SchoolProfile;
  guru: TeacherProfile;
  cp: CapaianPembelajaran;
  tahunAjaran: AcademicYear;
  karakteristikSiswa?: string;
}

export enum DocumentType {
  ANALISIS_CP = "ANALISIS_CP",
  MODUL_AJAR = "MODUL_AJAR",
  PROTA = "PROTA",
  PROSEM = "PROSEM",
  KKTP = "KKTP",
  JADWAL_AJAR = "JADWAL_AJAR",
  JURNAL_HARIAN = "JURNAL_HARIAN",
  PRESENSI = "PRESENSI",
  BUKU_NILAI = "BUKU_NILAI",
  SURAT_EDARAN = "SURAT_EDARAN",
  UNDANGAN_RAPAT = "UNDANGAN_RAPAT",
  SOAL_LATIHAN = "SOAL_LATIHAN",
  MATERI_AJAR = "MATERI_AJAR",
}

export interface GeneratedDocument {
  id: string;
  userId: string;
  type: DocumentType;
  title: string;
  content: any; // Can be structured or string depending on type
  createdAt: string;
  context: SessionContext;
  isTemplate?: boolean;
  driveUrl?: string;
  driveSyncedAt?: string;
  versions?: {
    id: string;
    timestamp: string;
    content: any;
    note?: string;
  }[];
}

// Structured formats returned by Gemini
export interface LearningObjective {
  kode: string;
  elemen: string;
  rumusan: string; // kompetensi + lingkup materi
  jp: number; // Jam pelajaran
}

export interface AnalisisCPOutput {
  mapel: string;
  fase: string;
  daftarTP: LearningObjective[];
}

export interface ModulAjarOutput {
  identitas: {
    sekolah: string;
    guru: string;
    kelas: string;
    mapel: string;
    alokasiWaktu: string;
  };
  tujuanPembelajaran: string[];
  pemahamanBermakna: string[];
  pertanyaanPemantik: string[];
  langkahKegiatan: {
    pembuka: string[];
    inti: {
      memahami: string[];
      mengaplikasi: string[];
      merefleksi: string[];
    };
    penutup: string[];
  };
  asesmenFormatif: {
    metode: string;
    instrumen: string;
    rubrikSingkat: string;
  };
}

export interface ProtaItem {
  semester: number;
  elemen: string;
  tpCode: string;
  tpDescription: string;
  jp: number;
  keterangan?: string;
}

export interface ProtaOutput {
  tahunAjaran: string;
  daftarProta: ProtaItem[];
}

export interface ProsemItem {
  tpCode: string;
  tpDescription: string;
  jp: number;
  mingguKe: number[]; // e.g. [1, 2]
  penilaian: string; // e.g. "Tes Tertulis", "Kinerja"
}

export interface ProsemOutput {
  semester: string;
  daftarProsem: ProsemItem[];
}

export interface KKTPOutput {
  tpCode: string;
  tpDescription: string;
  indikator: string[];
  rubrik: {
    kriteria: string;
    belumBerkembang: string;
    berkembang: string;
    mahir: string;
  }[];
}

export interface JadwalItem {
  hari: string;
  jamKe: number;
  waktu: string;
  kelas: string;
  mapel: string;
  keterangan?: string;
}

export interface JurnalHarianItem {
  hariTanggal: string;
  elemen: string;
  tpCode: string;
  kegiatanAktual: string;
  pencapaian: string; // e.g., "85% siswa paham"
  hambatanSolusi: string;
}

export interface PresensiSiswa {
  no: number;
  nis: string;
  nama: string;
  h: number; // Hadir
  s: number; // Sakit
  i: number; // Izin
  a: number; // Alpa
}

export interface NilaiSiswa {
  no: number;
  nama: string;
  tpScores: { [tpCode: string]: number };
  rerata: number;
  deskripsi: string;
}
