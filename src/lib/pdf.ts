import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";

/**
 * PDF helpers with embedded DejaVu Sans (covers Armenian + Latin + digits).
 * Note: DejaVu lacks the ֏ glyph, so PDF money amounts use "դր." instead.
 */

const fontsDir = path.join(process.cwd(), "fonts");
let regularFont: Buffer | null = null;
let boldFont: Buffer | null = null;

function loadFonts() {
  regularFont ??= fs.readFileSync(path.join(fontsDir, "DejaVuSans.ttf"));
  boldFont ??= fs.readFileSync(path.join(fontsDir, "DejaVuSans-Bold.ttf"));
  return { regularFont, boldFont };
}

export function createPdf() {
  const { regularFont, boldFont } = loadFonts();
  const doc = new PDFDocument({
    size: "A4",
    margins: { top: 50, bottom: 60, left: 50, right: 50 },
    // types say string, but pdfkit accepts a Buffer font source
    font: regularFont as unknown as string,
  });
  doc.registerFont("Arm", regularFont);
  doc.registerFont("Arm-Bold", boldFont);
  doc.font("Arm");
  return doc;
}

export function pdfToBuffer(doc: PDFKit.PDFDocument): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    doc.end();
  });
}

/** Money for PDFs (DejaVu has no ֏ glyph). */
export function amd(n: number): string {
  return n.toLocaleString("en-US").replace(/,/g, " ") + " դր.";
}

/** Clinic header: vector logo badge + name + document subtitle + rule. */
export function drawHeader(doc: PDFKit.PDFDocument, subtitle: string) {
  const x = doc.page.margins.left;
  const y = 50;

  // logo badge
  doc.save();
  doc.roundedRect(x, y, 36, 36, 8).fill("#0284c7");
  // cross
  doc
    .roundedRect(x + 14.5, y + 7, 7, 22, 2)
    .roundedRect(x + 7, y + 14.5, 22, 7, 2)
    .fill("white");
  doc.restore();

  doc
    .font("Arm-Bold")
    .fontSize(16)
    .fillColor("#0f172a")
    .text("Վիտա Կլինիկա", x + 48, y + 1);
  doc
    .font("Arm")
    .fontSize(10)
    .fillColor("#64748b")
    .text(subtitle, x + 48, y + 22);

  doc
    .moveTo(x, y + 48)
    .lineTo(doc.page.width - doc.page.margins.right, y + 48)
    .lineWidth(1)
    .strokeColor("#e2e8f0")
    .stroke();

  doc.fillColor("#0f172a");
  doc.y = y + 62;
  doc.x = x;
}

/** "Label: value" line. */
export function drawField(
  doc: PDFKit.PDFDocument,
  label: string,
  value: string
) {
  doc
    .font("Arm")
    .fontSize(10)
    .fillColor("#64748b")
    .text(`${label}՝ `, { continued: true })
    .fillColor("#0f172a")
    .text(value);
}

/** Section heading. */
export function drawSection(doc: PDFKit.PDFDocument, title: string) {
  doc.moveDown(0.8);
  doc.font("Arm-Bold").fontSize(11).fillColor("#0f172a").text(title);
  doc.moveDown(0.2);
}

export type TableColumn = {
  header: string;
  width: number;
  align?: "left" | "right";
};

/** Minimal table renderer. */
export function drawTable(
  doc: PDFKit.PDFDocument,
  columns: TableColumn[],
  rows: string[][]
) {
  const startX = doc.page.margins.left;
  const rowPad = 5;

  const drawRow = (cells: string[], bold: boolean) => {
    const y = doc.y;
    // measure row height
    doc.font(bold ? "Arm-Bold" : "Arm").fontSize(9);
    let h = 0;
    cells.forEach((cell, i) => {
      h = Math.max(
        h,
        doc.heightOfString(cell, { width: columns[i].width - 8 })
      );
    });
    h += rowPad * 2;

    if (y + h > doc.page.height - doc.page.margins.bottom) {
      doc.addPage();
    }
    const rowY = doc.y;
    let cx = startX;
    cells.forEach((cell, i) => {
      doc.text(cell, cx + 4, rowY + rowPad, {
        width: columns[i].width - 8,
        align: columns[i].align ?? "left",
      });
      cx += columns[i].width;
    });
    doc
      .moveTo(startX, rowY + h)
      .lineTo(startX + columns.reduce((s, c) => s + c.width, 0), rowY + h)
      .lineWidth(0.5)
      .strokeColor("#e2e8f0")
      .stroke();
    doc.x = startX;
    doc.y = rowY + h;
  };

  doc.fillColor("#64748b");
  drawRow(
    columns.map((c) => c.header),
    true
  );
  doc.fillColor("#0f172a");
  rows.forEach((r) => drawRow(r, false));
}

/** Signature line at the current position. */
export function drawSignature(doc: PDFKit.PDFDocument, left: string) {
  doc.moveDown(2);
  doc
    .font("Arm")
    .fontSize(10)
    .fillColor("#334155")
    .text(left, { continued: true })
    .text("Ստորագրություն՝ ____________________", { align: "right" });
}
