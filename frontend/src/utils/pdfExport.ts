// Exports the user-reviewed project brief as a PDF using jsPDF, with a plain-text fallback.
import { jsPDF } from "jspdf";

export function downloadBriefAsPdf(briefText: string): "pdf" | "txt" {
  try {
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    doc.setFontSize(16);
    doc.text("BriefReady - Project Brief", 15, 20);
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(briefText, 170) as string[];
    let y = 32;
    for (const line of lines) {
      if (y > 280) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, 15, y);
      y += 5;
    }
    doc.save("BriefReady-Brief.pdf");
    return "pdf";
  } catch {
    const blob = new Blob([briefText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "BriefReady-Brief.txt";
    link.click();
    URL.revokeObjectURL(url);
    return "txt";
  }
}
