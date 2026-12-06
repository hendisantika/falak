/**
 * PDF peta (A4 lanskap) untuk dicetak: judul, gambar peta, legenda, dan tabel ringkas.
 * jsPDF dimuat dinamis agar tidak membebani halaman lain.
 */

export type PdfLegend = {color: string; label: string};

export type MapPdf = {
  title: string;
  subtitle?: string;
  image: {url: string; width: number; height: number};
  legend?: PdfLegend[];
  /** Tabel 2+ kolom di samping peta, baris pertama = judul kolom. */
  table?: string[][];
  notes?: string[];
  filename: string;
};

/** Font standar PDF (WinAnsi) tidak punya ′ ″ − dsb.: ganti ke padanan ASCII. */
function ascii(text: string): string {
  return text
    .replace(/[′’]/g, "'")
    .replace(/″/g, '"')
    .replace(/[−–—]/g, "-")
    .replace(/·/g, "-")
    .replace(/[^\x20-\x7E°é]/g, "");
}

export async function downloadMapPdf(doc: MapPdf) {
  const {jsPDF} = await import("jspdf");
  const pdf = new jsPDF({orientation: "landscape", unit: "mm", format: "a4"});
  const W = 297;
  const H = 210;
  const M = 12;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(16);
  pdf.text(ascii(doc.title), M, M + 4);
  let top = M + 8;
  if (doc.subtitle) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(90);
    pdf.text(ascii(doc.subtitle), M, top + 3);
    pdf.setTextColor(0);
    top += 7;
  }

  // Gambar di kiri, tabel di kanan (bila ada).
  const sideW = doc.table ? 92 : 0;
  const boxW = W - 2 * M - (sideW ? sideW + 6 : 0);
  const boxH = H - top - M - (doc.legend?.length ? 10 : 0) - (doc.notes?.length ? doc.notes.length * 4 + 2 : 0);
  const ratio = doc.image.width / doc.image.height;
  let iw = boxW;
  let ih = iw / ratio;
  if (ih > boxH) {
    ih = boxH;
    iw = ih * ratio;
  }
  pdf.addImage(doc.image.url, doc.image.url.startsWith("data:image/png") ? "PNG" : "JPEG", M, top + 2, iw, ih);
  let y = top + 2 + ih + 6;

  if (doc.legend?.length) {
    pdf.setFontSize(8);
    let x = M;
    for (const l of doc.legend) {
      pdf.setFillColor(l.color);
      pdf.setDrawColor(120);
      pdf.rect(x, y - 3, 4, 4, "FD");
      const label = ascii(l.label);
      pdf.text(label, x + 6, y);
      x += 10 + pdf.getTextWidth(label);
    }
    y += 6;
  }

  if (doc.notes?.length) {
    pdf.setFontSize(8);
    pdf.setTextColor(90);
    for (const n of doc.notes) {
      pdf.text(ascii(n), M, y, {maxWidth: W - 2 * M});
      y += 4;
    }
    pdf.setTextColor(0);
  }

  if (doc.table) {
    const x0 = W - M - sideW;
    let ty = top + 6;
    const cols = doc.table[0].length;
    const colW = sideW / cols;
    doc.table.forEach((row, i) => {
      pdf.setFont("helvetica", i === 0 ? "bold" : "normal");
      pdf.setFontSize(i === 0 ? 8.5 : 8);
      row.forEach((cell, c) => {
        const lines = pdf.splitTextToSize(ascii(cell), colW - 1.5) as string[];
        pdf.text(lines, x0 + c * colW, ty);
      });
      const maxLines = Math.max(...row.map((cell) => (pdf.splitTextToSize(ascii(cell), colW - 1.5) as string[]).length));
      ty += 4 * maxLines + 1.5;
      if (i === 0) {
        pdf.setDrawColor(160);
        pdf.line(x0, ty - 4, x0 + sideW, ty - 4);
      }
    });
  }

  pdf.setFontSize(7);
  pdf.setTextColor(130);
  pdf.text("PERSIS Times - Dewan Hisab & Rukyat (DHR) PP PERSIS - times.persis.or.id", M, H - 6);
  pdf.save(doc.filename);
}
