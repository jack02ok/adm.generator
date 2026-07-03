import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // Initialize Gemini client on server with correct user-agent header
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  // API Route: Generate Admin Content using Gemini
  app.post("/api/generate", async (req, res) => {
    try {
      const { prompt, systemInstruction, responseMimeType } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: "GEMINI_API_KEY is not configured on the server." });
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: systemInstruction || "Anda adalah asisten administrasi guru sekolah dasar di Indonesia.",
          temperature: 0.4,
          responseMimeType: responseMimeType || "application/json",
        },
      });

      res.json({ text: response.text });
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      res.status(500).json({ error: error.message || "An error occurred during content generation." });
    }
  });

  // API Route: Summarize Document using Gemini
  app.post("/api/summarize", async (req, res) => {
    try {
      const { documentTitle, documentType, documentContent } = req.body;
      if (!documentContent) {
        return res.status(400).json({ error: "Document content is required" });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: "GEMINI_API_KEY is not configured on the server." });
      }

      const prompt = `
Buatlah ringkasan eksekutif dan poin-poin kunci (Smart Summary) dari dokumen administrasi guru berikut.
Format ringkasan harus rapi, profesional, mudah dipahami guru dengan cepat, menggunakan Bahasa Indonesia yang santun dan jelas.

Judul Dokumen: ${documentTitle}
Tipe Dokumen: ${documentType}
Konten Dokumen (JSON):
${JSON.stringify(documentContent, null, 2)}

Sertakan bagian-bagian berikut secara terstruktur (gunakan formatting Markdown yang elegan):
1. **Ringkasan Singkat** (maksimal 3 kalimat) tentang tujuan dan fokus dokumen ini.
2. **Poin-Poin Kunci (Key Takeaways)** - minimal 3 poin penting yang wajib dipahami guru dari isi dokumen ini.
3. **Rekomendasi Implementasi Praktis** - langkah taktis yang bisa segera diterapkan di dalam kelas berdasarkan isi dokumen.
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "Anda adalah asisten AI ahli kurikulum pendidikan Indonesia yang membantu guru memahami dokumen administrasi pembelajaran secara instan.",
          temperature: 0.3,
        },
      });

      res.json({ text: response.text });
    } catch (error: any) {
      console.error("Gemini Summarize Error:", error);
      res.status(500).json({ error: error.message || "Gagal membuat ringkasan pintar." });
    }
  });

  // API Route: Sentiment Analysis for Jurnal Harian
  app.post("/api/sentiment", async (req, res) => {
    try {
      const { documentContent } = req.body;
      if (!documentContent || !documentContent.daftarJurnal) {
        return res.status(400).json({ error: "Konten Jurnal Harian diperlukan untuk analisis." });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: "GEMINI_API_KEY is not configured on the server." });
      }

      const prompt = `
Lakukan analisis sentimen mendalam dan evaluasi pedagogis terhadap entri Jurnal Harian Mengajar Guru berikut ini:

${JSON.stringify(documentContent.daftarJurnal, null, 2)}

Tugas Anda:
1. Analisis sentimen keseluruhan (apakah cenderung Positif, Netral, atau Butuh Perhatian).
2. Berikan skor indeks sentimen (0-100). Skor tinggi (>70) menandakan refleksi positif, pembelajaran berjalan lancar, dan masalah cepat teratasi. Skor rendah (<40) menandakan banyak hambatan serius yang belum teratasi.
3. Identifikasi kekuatan utama guru berdasarkan keberhasilan, kepiawaian pedagogi, atau solusi mandiri yang dilaporkan.
4. Identifikasi aspek-aspek yang memerlukan perhatian lebih lanjut (masalah belajar siswa, kekurangan metode, kendala kelas).
5. Berikan rekomendasi pedagogi yang sangat taktis, solutif, berdasarkan panduan Kurikulum Merdeka untuk mengatasi hambatan spesifik tersebut.
6. Lakukan penilaian singkat per baris entri jurnal.

Kembalikan respon dalam format JSON yang valid sesuai skema yang diminta.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "Anda adalah pakar psikologi pendidikan dan evaluator pedagogis Kurikulum Merdeka di Indonesia. Analisis Anda harus solutif, objektif, membesarkan hati, namun tetap realistis dan mementingkan kemajuan siswa.",
          temperature: 0.2,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              sentimenKeseluruhan: {
                type: Type.STRING,
                description: "Sentimen keseluruhan dari refleksi guru. Harus salah satu dari: 'Positif', 'Butuh Perhatian', 'Netral'"
              },
              skorSentimen: {
                type: Type.INTEGER,
                description: "Skor numerik indeks sentimen dari 0 s.d 100"
              },
              penjelasanSingkat: {
                type: Type.STRING,
                description: "Penjelasan umum/ringkasan analisis sentimen refleksi guru"
              },
              kekuatanUtama: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Daftar poin-poin kekuatan utama yang terlihat dari refleksi guru"
              },
              aspekButuhPerhatian: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Daftar aspek pedagogis yang perlu diperhatikan lebih lanjut karena adanya hambatan"
              },
              rekomendasiPedagogi: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Daftar rekomendasi pedagogis konkret, solutif, dan taktis untuk guru"
              },
              analisisPerItem: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    hariTanggal: { type: Type.STRING },
                    sentimen: { type: Type.STRING, description: "'Positif' atau 'Butuh Perhatian' atau 'Netral'" },
                    catatan: { type: Type.STRING, description: "Catatan analisis singkat terkait item refleksi hari tersebut" }
                  },
                  required: ["hariTanggal", "sentimen", "catatan"]
                },
                description: "Analisis harian per entri jurnal"
              }
            },
            required: [
              "sentimenKeseluruhan",
              "skorSentimen",
              "penjelasanSingkat",
              "kekuatanUtama",
              "aspekButuhPerhatian",
              "rekomendasiPedagogi",
              "analisisPerItem"
            ]
          }
        },
      });

      res.json({ text: response.text });
    } catch (error: any) {
      console.error("Gemini Sentiment Error:", error);
      res.status(500).json({ error: error.message || "Gagal menganalisis sentimen jurnal." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
