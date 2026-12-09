import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export type StudentDocumentEntry = {
  key: string;
  label: string;
  file: File;
};

export type MergedDocumentsResult = {
  pdfFile: File;
  pageCount: number;
  sizeBytes: number;
  includedLabels: string[];
};

const MAX_IMAGE_DIMENSION = 1500;
const JPEG_QUALITY = 0.78;

function sanitizeAscii(text: string): string {
  return (text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function slugForFile(text: string): string {
  return (text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48);
}

function isPdfBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  );
}

function isJpegBytes(bytes: Uint8Array): boolean {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

function isPngBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  );
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(",")[1] || "";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function drawSourceToJpegBytes(
  source: CanvasImageSource,
  naturalWidth: number,
  naturalHeight: number
): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(naturalWidth || 1, naturalHeight || 1));
  const width = Math.max(1, Math.round((naturalWidth || 800) * scale));
  const height = Math.max(1, Math.round((naturalHeight || 600) * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Contexto gráfico indisponível.");
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) => {
    try {
      canvas.toBlob((b) => resolve(b), "image/jpeg", JPEG_QUALITY);
    } catch {
      resolve(null);
    }
  });

  if (blob && blob.size > 0) {
    const arrayBuffer = await blob.arrayBuffer();
    return { bytes: new Uint8Array(arrayBuffer), width, height };
  }

  // Fallback caso toBlob não retorne (alguns browsers mobile)
  const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  return { bytes: dataUrlToUint8Array(dataUrl), width, height };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Falha ao ler arquivo em base64."));
      }
    };
    reader.onerror = () => reject(new Error("Falha ao ler arquivo do dispositivo."));
    reader.readAsDataURL(file);
  });
}

async function decodeImageViaCanvas(file: File): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  // Camada 1: createImageBitmap (nativo, não usa blob: URL nem sofre bloqueio de CSP img-src)
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      try {
        return await drawSourceToJpegBytes(bitmap, bitmap.width, bitmap.height);
      } finally {
        if (typeof bitmap.close === "function") bitmap.close();
      }
    } catch {
      // Prossegue para o fallback via Data URL
    }
  }

  // Camada 2: FileReader -> Data URL (permitido por img-src data:)
  const dataUrl = await readFileAsDataUrl(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`Não foi possível decodificar a imagem "${file.name}".`));
    el.src = dataUrl;
  });

  return drawSourceToJpegBytes(img, img.naturalWidth, img.naturalHeight);
}

export async function mergeStudentDocumentsToPdf(
  documents: StudentDocumentEntry[],
  meta: { studentName: string; cpf: string; courseName: string }
): Promise<MergedDocumentsResult> {
  if (!documents.length) {
    throw new Error("Nenhum documento foi selecionado para unificação.");
  }

  const mergedPdf = await PDFDocument.create();
  const fontBold = await mergedPdf.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await mergedPdf.embedFont(StandardFonts.Helvetica);

  // Página de capa / índice dos documentos anexados
  const coverPage = mergedPdf.addPage([595.28, 841.89]); // A4
  const { width: coverW, height: coverH } = coverPage.getSize();

  coverPage.drawRectangle({
    x: 0,
    y: coverH - 110,
    width: coverW,
    height: 110,
    color: rgb(0.067, 0.286, 0.235), // #11493c
  });

  coverPage.drawText("DOSSIE DE DOCUMENTACAO - MATRICULA GRADUACAO", {
    x: 40,
    y: coverH - 52,
    size: 14,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  coverPage.drawText("Unicive Polo Manaus Flores", {
    x: 40,
    y: coverH - 76,
    size: 11,
    font: fontRegular,
    color: rgb(0.85, 0.95, 0.9),
  });

  let cursorY = coverH - 150;
  const drawMetaLine = (label: string, value: string) => {
    coverPage.drawText(`${sanitizeAscii(label)}:`, {
      x: 40,
      y: cursorY,
      size: 10,
      font: fontBold,
      color: rgb(0.25, 0.3, 0.38),
    });
    coverPage.drawText(sanitizeAscii(value || "-"), {
      x: 160,
      y: cursorY,
      size: 10,
      font: fontRegular,
      color: rgb(0.08, 0.1, 0.15),
    });
    cursorY -= 22;
  };

  drawMetaLine("Aluno", meta.studentName);
  drawMetaLine("CPF", meta.cpf);
  drawMetaLine("Curso", meta.courseName);
  drawMetaLine("Gerado em", new Date().toLocaleString("pt-BR"));

  cursorY -= 16;
  coverPage.drawText("DOCUMENTOS INCLUIDOS NESTE ARQUIVO:", {
    x: 40,
    y: cursorY,
    size: 11,
    font: fontBold,
    color: rgb(0.067, 0.286, 0.235),
  });
  cursorY -= 24;

  const includedLabels: string[] = [];

  for (let i = 0; i < documents.length; i += 1) {
    const entry = documents[i];
    includedLabels.push(entry.label);
    coverPage.drawText(`${i + 1}. ${sanitizeAscii(entry.label)} (${sanitizeAscii(entry.file.name)})`, {
      x: 48,
      y: cursorY,
      size: 10,
      font: fontRegular,
      color: rgb(0.12, 0.16, 0.22),
    });
    cursorY -= 18;
  }

  for (const entry of documents) {
    const rawBytes = new Uint8Array(await entry.file.arrayBuffer());
    const mime = (entry.file.type || "").toLowerCase();
    const isPdf = isPdfBytes(rawBytes) || mime === "application/pdf" || entry.file.name.toLowerCase().endsWith(".pdf");

    if (isPdf) {
      const srcPdf = await PDFDocument.load(rawBytes, { ignoreEncryption: true });
      const indices = srcPdf.getPageIndices();
      const copiedPages = await mergedPdf.copyPages(srcPdf, indices);

      copiedPages.forEach((page, pageIdx) => {
        mergedPdf.addPage(page);
        if (pageIdx === 0) {
          const { height } = page.getSize();
          page.drawRectangle({
            x: 16,
            y: height - 26,
            width: 340,
            height: 18,
            color: rgb(0.067, 0.286, 0.235),
            opacity: 0.88,
          });
          page.drawText(`Documento: ${sanitizeAscii(entry.label)}`, {
            x: 22,
            y: height - 20,
            size: 9,
            font: fontBold,
            color: rgb(1, 1, 1),
          });
        }
      });
    } else if (
      mime.startsWith("image/") ||
      isJpegBytes(rawBytes) ||
      isPngBytes(rawBytes) ||
      /\.(jpe?g|jfif|png|webp|gif|bmp|avif)$/i.test(entry.file.name)
    ) {
      let embedded;
      let width = 800;
      let height = 600;

      try {
        const compressed = await decodeImageViaCanvas(entry.file);
        embedded = await mergedPdf.embedJpg(compressed.bytes);
        width = compressed.width;
        height = compressed.height;
      } catch {
        // Camada 3: embed direto dos bytes originais JPEG/PNG sem depender do canvas/browser
        if (isJpegBytes(rawBytes)) {
          embedded = await mergedPdf.embedJpg(rawBytes);
          width = embedded.width;
          height = embedded.height;
        } else if (isPngBytes(rawBytes)) {
          embedded = await mergedPdf.embedPng(rawBytes);
          width = embedded.width;
          height = embedded.height;
        } else {
          throw new Error(
            `Não foi possível processar a imagem "${entry.file.name}". Tente enviar em JPG, PNG ou PDF.`
          );
        }
      }

      const pageW = 595.28;
      const pageH = 841.89;
      const page = mergedPdf.addPage([pageW, pageH]);

      // Barra superior identificando o documento
      page.drawRectangle({
        x: 0,
        y: pageH - 46,
        width: pageW,
        height: 46,
        color: rgb(0.067, 0.286, 0.235),
      });
      page.drawText(`Documento: ${sanitizeAscii(entry.label)}`, {
        x: 32,
        y: pageH - 28,
        size: 11,
        font: fontBold,
        color: rgb(1, 1, 1),
      });

      const margin = 32;
      const availW = pageW - margin * 2;
      const availH = pageH - 46 - margin * 2;
      const imgScale = Math.min(availW / width, availH / height, 1);
      const drawW = width * imgScale;
      const drawH = height * imgScale;
      const x = (pageW - drawW) / 2;
      const y = margin + (availH - drawH) / 2;

      page.drawImage(embedded, { x, y, width: drawW, height: drawH });
    } else {
      throw new Error(`Formato não suportado no arquivo "${entry.file.name}". Use PDF ou imagem (JPG, PNG, WEBP).`);
    }
  }

  const pdfBytes = await mergedPdf.save({ useObjectStreams: true });
  const safeStudent = slugForFile(meta.studentName) || "aluno";
  const cpfDigits = (meta.cpf || "").replace(/\D/g, "").slice(0, 11) || "sem-cpf";
  const fileName = `documentos-${safeStudent}-${cpfDigits}.pdf`;
  const pdfFile = new File([pdfBytes], fileName, { type: "application/pdf" });

  return {
    pdfFile,
    pageCount: mergedPdf.getPageCount(),
    sizeBytes: pdfBytes.byteLength,
    includedLabels,
  };
}
