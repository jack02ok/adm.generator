import { GeneratedDocument, DocumentType } from "../types";

/**
 * Converts a generated document's structured JSON content into elegant, styled HTML.
 * This HTML is optimized for conversion to native Google Docs formatting via Google Drive import.
 */
export const convertDocumentToHtml = (doc: GeneratedDocument): string => {
  const { type, title, content } = doc;
  
  let bodyHtml = `<h1>${title}</h1>`;
  bodyHtml += `<p><strong>Jenis Dokumen:</strong> <span class="badge">${type}</span></p>`;
  bodyHtml += `<p><strong>Sekolah:</strong> ${doc.context?.sekolah?.nama || "-"}</p>`;
  bodyHtml += `<p><strong>Guru:</strong> ${doc.context?.guru?.nama || "-"} (NIP: ${doc.context?.guru?.nip || "-"})</p>`;
  bodyHtml += `<p><strong>Tahun Ajaran:</strong> ${doc.context?.tahunAjaran?.tahun || "-"} | ${doc.context?.tahunAjaran?.semester || "-"}</p>`;
  bodyHtml += `<hr style="border: 0; border-top: 1px solid #cbd5e1; margin-bottom: 24px;" />`;

  switch (type) {
    case DocumentType.MODUL_AJAR: {
      const c = content;
      bodyHtml += `<h2>Identitas Modul</h2>`;
      bodyHtml += `<table>
        <tr><th>Sekolah</th><td>${c.identitas?.sekolah || "-"}</td></tr>
        <tr><th>Guru Pengampu</th><td>${c.identitas?.guru || "-"}</td></tr>
        <tr><th>Kelas / Fase</th><td>${c.identitas?.kelas || "-"}</td></tr>
        <tr><th>Mata Pelajaran</th><td>${c.identitas?.mapel || "-"}</td></tr>
        <tr><th>Alokasi Waktu</th><td>${c.identitas?.alokasiWaktu || "-"}</td></tr>
      </table>`;

      bodyHtml += `<h2>A. Tujuan Pembelajaran (TP)</h2>`;
      bodyHtml += `<ul>`;
      (c.tujuanPembelajaran || []).forEach((tp: string) => {
        bodyHtml += `<li>${tp}</li>`;
      });
      bodyHtml += `</ul>`;

      bodyHtml += `<h2>B. Pemahaman Bermakna</h2>`;
      bodyHtml += `<ul>`;
      (c.pemahamanBermakna || []).forEach((pb: string) => {
        bodyHtml += `<li>${pb}</li>`;
      });
      bodyHtml += `</ul>`;

      bodyHtml += `<h2>C. Pertanyaan Pemantik</h2>`;
      bodyHtml += `<ol>`;
      (c.pertanyaanPemantik || []).forEach((q: string) => {
        bodyHtml += `<li>${q}</li>`;
      });
      bodyHtml += `</ol>`;

      bodyHtml += `<h2>D. Langkah-Langkah Kegiatan Pembelajaran</h2>`;
      bodyHtml += `<h3>1. Kegiatan Pembuka</h3>`;
      bodyHtml += `<ul>`;
      (c.langkahKegiatan?.pembuka || []).forEach((item: string) => {
        bodyHtml += `<li>${item}</li>`;
      });
      bodyHtml += `</ul>`;

      bodyHtml += `<h3>2. Kegiatan Inti</h3>`;
      bodyHtml += `<h4>a. Fase Memahami (Konseptualisasi)</h4>`;
      bodyHtml += `<ul>`;
      (c.langkahKegiatan?.inti?.memahami || []).forEach((item: string) => {
        bodyHtml += `<li>${item}</li>`;
      });
      bodyHtml += `</ul>`;

      bodyHtml += `<h4>b. Fase Mengaplikasikan (Praktik Aktif)</h4>`;
      bodyHtml += `<ul>`;
      (c.langkahKegiatan?.inti?.mengaplikasi || []).forEach((item: string) => {
        bodyHtml += `<li>${item}</li>`;
      });
      bodyHtml += `</ul>`;

      bodyHtml += `<h4>c. Fase Merefleksikan (Evaluasi & Refleksi)</h4>`;
      bodyHtml += `<ul>`;
      (c.langkahKegiatan?.inti?.merefleksi || []).forEach((item: string) => {
        bodyHtml += `<li>${item}</li>`;
      });
      bodyHtml += `</ul>`;

      bodyHtml += `<h3>3. Kegiatan Penutup</h3>`;
      bodyHtml += `<ul>`;
      (c.langkahKegiatan?.penutup || []).forEach((item: string) => {
        bodyHtml += `<li>${item}</li>`;
      });
      bodyHtml += `</ul>`;

      bodyHtml += `<h2>E. Asesmen Pembelajaran</h2>`;
      bodyHtml += `<p><strong>Metode Asesmen:</strong> ${c.asesmenFormatif?.metode || "-"}</p>`;
      bodyHtml += `<p><strong>Instrumen:</strong> ${c.asesmenFormatif?.instrumen || "-"}</p>`;
      bodyHtml += `<p><strong>Kriteria Penilaian / Rubrik Singkat:</strong></p>`;
      bodyHtml += `<blockquote style="background-color: #f8fafc; border-left: 4px solid #4f46e5; padding: 12px; margin: 12px 0; font-style: italic;">
        ${c.asesmenFormatif?.rubrikSingkat || "-"}
      </blockquote>`;
      break;
    }

    case DocumentType.ANALISIS_CP: {
      const list = content.daftarTP || [];
      bodyHtml += `<h2>Matrik Analisis Capaian Pembelajaran</h2>`;
      bodyHtml += `<table>
        <thead>
          <tr>
            <th style="width: 15%;">Kode TP</th>
            <th style="width: 25%;">Elemen CP</th>
            <th>Rumusan Tujuan Pembelajaran (TP)</th>
            <th style="width: 15%;">Alokasi JP</th>
          </tr>
        </thead>
        <tbody>`;
      list.forEach((item: any) => {
        bodyHtml += `<tr>
          <td><strong>${item.kode || "-"}</strong></td>
          <td>${item.elemen || "-"}</td>
          <td>${item.rumusan || "-"}</td>
          <td>${item.jp || 0} JP</td>
        </tr>`;
      });
      bodyHtml += `</tbody></table>`;
      break;
    }

    case DocumentType.PROTA: {
      const list = content.daftarProta || [];
      bodyHtml += `<h2>Program Tahunan (Prota) Kurikulum Merdeka</h2>`;
      bodyHtml += `<table>
        <thead>
          <tr>
            <th style="width: 12%;">Semester</th>
            <th style="width: 20%;">Elemen CP</th>
            <th style="width: 12%;">Kode TP</th>
            <th>Deskripsi Tujuan Pembelajaran (TP)</th>
            <th style="width: 12%;">Alokasi JP</th>
            <th>Keterangan</th>
          </tr>
        </thead>
        <tbody>`;
      list.forEach((item: any) => {
        bodyHtml += `<tr>
          <td style="text-align: center;">Semester ${item.semester || "-"}</td>
          <td>${item.elemen || "-"}</td>
          <td><strong>${item.tpCode || "-"}</strong></td>
          <td>${item.tpDescription || "-"}</td>
          <td>${item.jp || 0} JP</td>
          <td>${item.keterangan || "-"}</td>
        </tr>`;
      });
      bodyHtml += `</tbody></table>`;
      break;
    }

    case DocumentType.PROSEM: {
      const list = content.daftarProsem || [];
      bodyHtml += `<h2>Program Semester (Prosem) Kurikulum Merdeka</h2>`;
      bodyHtml += `<table>
        <thead>
          <tr>
            <th style="width: 15%;">Kode TP</th>
            <th>Deskripsi Tujuan Pembelajaran</th>
            <th style="width: 12%;">Alokasi JP</th>
            <th style="width: 20%;">Distribusi Minggu</th>
            <th style="width: 20%;">Jenis Penilaian</th>
          </tr>
        </thead>
        <tbody>`;
      list.forEach((item: any) => {
        bodyHtml += `<tr>
          <td><strong>${item.tpCode || "-"}</strong></td>
          <td>${item.tpDescription || "-"}</td>
          <td>${item.jp || 0} JP</td>
          <td>Minggu ke: ${(item.mingguKe || []).join(", ")}</td>
          <td>${item.penilaian || "-"}</td>
        </tr>`;
      });
      bodyHtml += `</tbody></table>`;
      break;
    }

    case DocumentType.KKTP: {
      const rubrik = content.rubrik || [];
      bodyHtml += `<h2>Kriteria Ketercapaian Tujuan Pembelajaran (KKTP)</h2>`;
      bodyHtml += `<p><strong>Kode TP:</strong> ${content.tpCode || "-"}</p>`;
      bodyHtml += `<p><strong>Deskripsi TP:</strong> ${content.tpDescription || "-"}</p>`;
      
      bodyHtml += `<h3>Indikator Ketercapaian:</h3>`;
      bodyHtml += `<ul>`;
      (content.indikator || []).forEach((ind: string) => {
        bodyHtml += `<li>${ind}</li>`;
      });
      bodyHtml += `</ul>`;

      bodyHtml += `<h3>Rubrik Ketercapaian (Kriteria Penilaian):</h3>`;
      bodyHtml += `<table>
        <thead>
          <tr>
            <th>Kriteria/Dimensi</th>
            <th style="background-color: #fee2e2; color: #991b1b;">Belum Berkembang</th>
            <th style="background-color: #fef3c7; color: #92400e;">Berkembang</th>
            <th style="background-color: #d1fae5; color: #065f46;">Mahir</th>
          </tr>
        </thead>
        <tbody>`;
      rubrik.forEach((item: any) => {
        bodyHtml += `<tr>
          <td><strong>${item.kriteria || "-"}</strong></td>
          <td>${item.belumBerkembang || "-"}</td>
          <td>${item.berkembang || "-"}</td>
          <td>${item.mahir || "-"}</td>
        </tr>`;
      });
      bodyHtml += `</tbody></table>`;
      break;
    }

    case DocumentType.JADWAL_AJAR: {
      const list = content.daftarJadwal || [];
      bodyHtml += `<h2>Jadwal Mengajar Mingguan Guru</h2>`;
      bodyHtml += `<table>
        <thead>
          <tr>
            <th>Hari</th>
            <th style="width: 15%;">Jam Ke</th>
            <th style="width: 20%;">Waktu</th>
            <th>Kelas</th>
            <th>Mata Pelajaran</th>
            <th>Keterangan</th>
          </tr>
        </thead>
        <tbody>`;
      list.forEach((item: any) => {
        bodyHtml += `<tr>
          <td><strong>${item.hari || "-"}</strong></td>
          <td style="text-align: center;">Jam ke-${item.jamKe || "-"}</td>
          <td>${item.waktu || "-"}</td>
          <td>${item.kelas || "-"}</td>
          <td>${item.mapel || "-"}</td>
          <td>${item.keterangan || "-"}</td>
        </tr>`;
      });
      bodyHtml += `</tbody></table>`;
      break;
    }

    case DocumentType.BUKU_NILAI: {
      const list = content.daftarSiswa || [];
      bodyHtml += `<h2>Buku Nilai & Rekapitulasi Hasil Belajar</h2>`;
      bodyHtml += `<table>
        <thead>
          <tr>
            <th style="width: 8%;">No</th>
            <th>Nama Siswa</th>
            <th>Nilai Per TP</th>
            <th style="width: 15%;">Rerata</th>
            <th>Keterangan Ketercapaian</th>
          </tr>
        </thead>
        <tbody>`;
      list.forEach((item: any) => {
        let scoresText = "";
        Object.keys(item.tpScores || {}).forEach((tpCode) => {
          scoresText += `<span class="badge" style="margin-right: 4px;">${tpCode}:${item.tpScores[tpCode]}</span>`;
        });

        bodyHtml += `<tr>
          <td style="text-align: center;">${item.no || "-"}</td>
          <td><strong>${item.nama || "-"}</strong></td>
          <td>${scoresText}</td>
          <td style="text-align: center; font-weight: bold; color: #4f46e5;">${item.rerata || 0}</td>
          <td>${item.deskripsi || "-"}</td>
        </tr>`;
      });
      bodyHtml += `</tbody></table>`;
      break;
    }

    case DocumentType.PRESENSI: {
      const list = content.daftarSiswa || [];
      bodyHtml += `<h2>Presensi Kehadiran Siswa</h2>`;
      bodyHtml += `<table>
        <thead>
          <tr>
            <th style="width: 8%;">No</th>
            <th style="width: 15%;">NIS</th>
            <th>Nama Lengkap</th>
            <th style="background-color: #d1fae5; width: 10%;">Hadir</th>
            <th style="background-color: #fee2e2; width: 10%;">Sakit</th>
            <th style="background-color: #e0e7ff; width: 10%;">Izin</th>
            <th style="background-color: #fef3c7; width: 10%;">Alpa</th>
            <th style="width: 15%;">Persentase Kehadiran</th>
          </tr>
        </thead>
        <tbody>`;
      list.forEach((item: any) => {
        const total = (item.h || 0) + (item.s || 0) + (item.i || 0) + (item.a || 0);
        const percent = total > 0 ? Math.round(((item.h || 0) / total) * 100) : 100;

        bodyHtml += `<tr>
          <td style="text-align: center;">${item.no || "-"}</td>
          <td style="font-family: monospace;">${item.nis || "-"}</td>
          <td><strong>${item.nama || "-"}</strong></td>
          <td style="text-align: center; color: #065f46; font-weight: bold;">${item.h || 0}</td>
          <td style="text-align: center; color: #b91c1c;">${item.s || 0}</td>
          <td style="text-align: center; color: #4338ca;">${item.i || 0}</td>
          <td style="text-align: center; color: #b45309;">${item.a || 0}</td>
          <td style="text-align: center; font-weight: bold; color: ${percent >= 85 ? '#065f46' : '#b91c1c'}">${percent}%</td>
        </tr>`;
      });
      bodyHtml += `</tbody></table>`;
      break;
    }

    case DocumentType.JURNAL_HARIAN: {
      const list = content.daftarJurnal || [];
      bodyHtml += `<h2>Jurnal Harian Pembelajaran Guru</h2>`;
      bodyHtml += `<table>
        <thead>
          <tr>
            <th style="width: 18%;">Hari & Tanggal</th>
            <th style="width: 15%;">Elemen CP</th>
            <th style="width: 12%;">Kode TP</th>
            <th>Kegiatan Pembelajaran Aktual</th>
            <th style="width: 18%;">Pencapaian</th>
            <th>Hambatan & Solusi</th>
          </tr>
        </thead>
        <tbody>`;
      list.forEach((item: any) => {
        bodyHtml += `<tr>
          <td><strong>${item.hariTanggal || "-"}</strong></td>
          <td>${item.elemen || "-"}</td>
          <td style="font-family: monospace; font-weight: bold; text-align: center;">${item.tpCode || "-"}</td>
          <td>${item.kegiatanAktual || "-"}</td>
          <td>${item.pencapaian || "-"}</td>
          <td>${item.hambatanSolusi || "-"}</td>
        </tr>`;
      });
      bodyHtml += `</tbody></table>`;
      break;
    }

    default:
      bodyHtml += `<h2>Rincian Draf Administrasi</h2>`;
      bodyHtml += `<pre style="background-color: #f1f5f9; padding: 16px; border-radius: 8px; font-family: monospace; font-size: 11px;">
        ${JSON.stringify(content, null, 2)}
      </pre>`;
  }

  bodyHtml += `<footer style="margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 11px; color: #94a3b8; font-style: italic;">`;
  bodyHtml += `Generated automatically on ${new Date().toLocaleDateString("id-ID", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} at ${new Date().toLocaleTimeString("id-ID")} using GuruPintar AI Kurikulum Merdeka Assistant.`;
  bodyHtml += `</footer>`;

  return bodyHtml;
};
