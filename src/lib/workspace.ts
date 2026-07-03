/**
 * Google Workspace Integration Helpers
 * Communicates directly with Google REST APIs using the user's OAuth access token.
 */

/**
 * Create a beautifully formatted Google Doc
 */
export const createGoogleDoc = async (
  accessToken: string,
  title: string,
  htmlContent: string
): Promise<{ documentId: string; documentUrl: string }> => {
  // 1. Create an empty document
  const createResponse = await fetch("https://docs.googleapis.com/v1/documents", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ title }),
  });

  if (!createResponse.ok) {
    const err = await createResponse.json();
    throw new Error(err.error?.message || "Gagal membuat Google Doc.");
  }

  const doc = await createResponse.json();
  const documentId = doc.documentId;
  const documentUrl = `https://docs.google.com/document/d/${documentId}/edit`;

  // 2. Format the document content and send batchUpdate
  // Since Google Docs API uses indices, we can convert HTML-like content into clear text blocks
  // and insert them sequentially. Let's construct a readable plain text summary.
  const plainText = htmlContent
    .replace(/<[^>]+>/g, " ") // strip basic tags for length calculation
    .replace(/\s+/g, " ")
    .trim();

  // A more robust batch update that inserts heading and text with styling
  const requests = [
    {
      insertText: {
        location: { index: 1 },
        text: `${title}\n\n${plainText}`,
      },
    },
    {
      updateParagraphStyle: {
        range: { startIndex: 1, endIndex: title.length + 1 },
        paragraphStyle: { namedStyleType: "HEADING_1" },
        fields: "namedStyleType",
      },
    }
  ];

  const updateResponse = await fetch(
    `https://docs.googleapis.com/v1/documents/${documentId}:batchUpdate`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ requests }),
    }
  );

  if (!updateResponse.ok) {
    console.warn("Docs batchUpdate failed, returning empty document:", await updateResponse.text());
  }

  return { documentId, documentUrl };
};

/**
 * Create a Google Sheet spreadsheet and populate it with rows
 */
export const createGoogleSheet = async (
  accessToken: string,
  title: string,
  headers: string[],
  rows: any[][]
): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> => {
  // 1. Create a blank spreadsheet
  const createResponse = await fetch("https://sheets.googleapis.com/v4/spreadsheets", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      properties: { title },
    }),
  });

  if (!createResponse.ok) {
    const err = await createResponse.json();
    throw new Error(err.error?.message || "Gagal membuat Google Sheet.");
  }

  const sheet = await createResponse.json();
  const spreadsheetId = sheet.spreadsheetId;
  const spreadsheetUrl = sheet.spreadsheetUrl;

  // 2. Write values to Sheet1
  const values = [headers, ...rows];
  const writeResponse = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Sheet1!A1?valueInputOption=USER_ENTERED`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ values }),
    }
  );

  if (!writeResponse.ok) {
    const err = await writeResponse.json();
    throw new Error(err.error?.message || "Gagal menulis data ke Google Sheet.");
  }

  return { spreadsheetId, spreadsheetUrl };
};

/**
 * Save a text file or JSON backup directly to Google Drive
 */
export const saveFileToDrive = async (
  accessToken: string,
  filename: string,
  mimeType: string,
  content: string
): Promise<{ fileId: string; fileUrl: string }> => {
  // 1. Metadata creation
  const metadataResponse = await fetch("https://www.googleapis.com/drive/v3/files", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: filename,
      mimeType: mimeType || "text/plain",
    }),
  });

  if (!metadataResponse.ok) {
    const err = await metadataResponse.json();
    throw new Error(err.error?.message || "Gagal membuat file di Google Drive.");
  }

  const fileMeta = await metadataResponse.json();
  const fileId = fileMeta.id;
  const fileUrl = `https://drive.google.com/file/d/${fileId}/view`;

  // 2. Upload media content
  const uploadResponse = await fetch(
    `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": mimeType || "text/plain",
      },
      body: content,
    }
  );

  if (!uploadResponse.ok) {
    const err = await uploadResponse.json();
    throw new Error(err.error?.message || "Gagal mengunggah konten file ke Google Drive.");
  }

  return { fileId, fileUrl };
};

/**
 * Export structured HTML content to Google Drive as a natively editable Google Doc with a .docx name
 */
export const exportDocxToGoogleDrive = async (
  accessToken: string,
  title: string,
  htmlContent: string
): Promise<{ fileId: string; fileUrl: string }> => {
  const boundary = "docx_upload_boundary";
  
  // File metadata specifying name and target Google Doc format for native editing
  const metadata = {
    name: `${title}.docx`,
    mimeType: "application/vnd.google-apps.document"
  };

  const body = [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    JSON.stringify(metadata),
    `--${boundary}`,
    "Content-Type: text/html; charset=UTF-8",
    "",
    `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  body { font-family: 'Arial', sans-serif; line-height: 1.6; color: #1e293b; }
  h1 { color: #4f46e5; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; }
  h2 { color: #0f172a; margin-top: 24px; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; margin-bottom: 16px; }
  th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
  th { bg-color: #f1f5f9; font-weight: bold; }
  ul, ol { margin-left: 20px; }
  li { margin-bottom: 6px; }
  .badge { background-color: #e0e7ff; color: #4338ca; padding: 2px 8px; border-radius: 4px; font-size: 12px; }
</style>
</head>
<body>
  ${htmlContent}
</body>
</html>`,
    `--${boundary}--`
  ].join("\r\n");

  const response = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body: body,
    }
  );

  if (!response.ok) {
    const text = await response.text();
    console.error("Google Drive API multipart upload failed:", text);
    throw new Error("Gagal mengunggah file ke Google Drive.");
  }

  const result = await response.json();
  const fileId = result.id;
  const fileUrl = `https://docs.google.com/document/d/${fileId}/edit`;

  return { fileId, fileUrl };
};

/**
 * Add scheduled events to Google Calendar
 */
export interface CalendarEventPayload {
  summary: string;
  description: string;
  dayOfWeek: number; // 1 = Monday, 2 = Tuesday, etc.
  startTime: string; // e.g., "08:00"
  endTime: string; // e.g., "09:30"
}

export const createCalendarEvents = async (
  accessToken: string,
  events: CalendarEventPayload[]
): Promise<{ count: number }> => {
  let count = 0;

  // Let's iterate and create recurring weekly events
  for (const event of events) {
    // Determine the next date matching the dayOfWeek
    const date = new Date();
    const currentDay = date.getDay(); // 0 = Sunday, 1 = Monday...
    let daysToAdd = (event.dayOfWeek - currentDay + 7) % 7;
    if (daysToAdd === 0) daysToAdd = 7; // start next week if today is same day
    date.setDate(date.getDate() + daysToAdd);

    // Format Start & End Date Time
    const dateStr = date.toISOString().split("T")[0]; // "YYYY-MM-DD"
    const startDateTime = `${dateStr}T${event.startTime}:00`;
    const endDateTime = `${dateStr}T${event.endTime}:00`;

    // Retrieve system time zone offset
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta";

    const payload = {
      summary: event.summary,
      description: event.description,
      start: {
        dateTime: startDateTime,
        timeZone,
      },
      end: {
        dateTime: endDateTime,
        timeZone,
      },
      recurrence: [
        "RRULE:FREQ=WEEKLY;COUNT=16" // Repeat weekly for 16 weeks (approx. 1 semester)
      ],
    };

    const response = await fetch(
      "https://www.googleapis.com/calendar/v3/calendars/primary/events",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    if (response.ok) {
      count++;
    } else {
      console.error("Gagal membuat agenda kalender:", await response.text());
    }
  }

  return { count };
};

/**
 * Synchronize academic single-day events to Google Calendar
 */
export const syncAcademicEventsToGoogleCalendar = async (
  accessToken: string,
  events: { title: string; date: string; description: string; category: string }[]
): Promise<{ successCount: number; totalCount: number }> => {
  let successCount = 0;
  for (const event of events) {
    // End date must be the next day for all-day events
    const startDate = new Date(event.date);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);

    const startStr = event.date;
    const endStr = endDate.toISOString().split("T")[0];

    const payload = {
      summary: `[GuruPintar] ${event.title}`,
      description: `${event.description || ""}\n\nKategori: ${event.category.toUpperCase()}`,
      start: {
        date: startStr,
      },
      end: {
        date: endStr,
      },
    };

    try {
      const response = await fetch(
        "https://www.googleapis.com/calendar/v3/calendars/primary/events",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );
      if (response.ok) {
        successCount++;
      } else {
        console.error("Gagal sinkronisasi event:", await response.text());
      }
    } catch (e) {
      console.error("Exception during calendar sync:", e);
    }
  }
  return { successCount, totalCount: events.length };
};

