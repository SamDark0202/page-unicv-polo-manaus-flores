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

async function compressImageToJpegBytes(file: File): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Não foi possível ler a imagem "${file.name}".`));
      el.src = objectUrl;
    });

    const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 600) * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Contexto gráfico indisponível para compactar imagem.");
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", JPEG_QUALITY)
    );
    if (!blob) {
      throw new Error(`Falha ao compactar imagem "${file.name}".`);
    }

    const arrayBuffer = await blob.arrayBuffer();
    return { bytes: new Uint8Array(arrayBuffer), width, height };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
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
    const mime = (entry.file.type || "").toLowerCase();
    const isPdf = mime === "application/pdf" || entry.file.name.toLowerCase().endsWith(".pdf");

    if (isPdf) {
      const rawBytes = new Uint8Array(await entry.file.arrayBuffer());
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
    } else if (mime.startsWith("image/") || /\.(jpe?g|png|webp)$/i.test(entry.file.name)) {
      const { bytes, width, height } = await compressImageToJpegBytes(entry.file);
      const embedded = await mergedPdf.embedJpg(bytes);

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
      throw new Error(`Formato não suportado no arquivo "${entry.file.name}". Use PDF, JPG, PNG ou WEBP.`);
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
