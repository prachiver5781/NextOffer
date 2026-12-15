/**
 * Lazy-loaded A4 PDF generation utility.
 * Dynamically imports jsPDF and html2canvas only when the user exports a PDF.
 */
export async function exportResumeElementToPdf(element, fileName = "Student_Resume.pdf") {
  if (!element) {
    throw new Error("Resume preview element is not ready for PDF export.");
  }

  const [{ jsPDF }, html2canvasModule] = await Promise.all([
    import("jspdf"),
    import("html2canvas")
  ]);
  const html2canvas = html2canvasModule.default || html2canvasModule;

  const captureWidth = Math.max(element.scrollWidth || 0, 794);
  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: "#ffffff",
    logging: false,
    windowWidth: captureWidth,
    scrollX: 0,
    scrollY: 0
  });

  const imgData = canvas.toDataURL("image/png");
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 8;
  const printableWidth = pageWidth - margin * 2;
  const printableHeight = pageHeight - margin * 2;

  const imgHeight = (canvas.height * printableWidth) / canvas.width;

  let remainingHeight = imgHeight;
  let position = margin;

  pdf.addImage(imgData, "PNG", margin, position, printableWidth, imgHeight, undefined, "FAST");
  remainingHeight -= printableHeight;

  while (remainingHeight > 2) {
    position -= printableHeight;
    pdf.addPage();
    pdf.addImage(imgData, "PNG", margin, position, printableWidth, imgHeight, undefined, "FAST");
    remainingHeight -= printableHeight;
  }

  const safeName = String(fileName || "Student_Resume.pdf").replace(/[^a-zA-Z0-9._-]/g, "_");
  pdf.save(safeName.endsWith(".pdf") ? safeName : `${safeName}.pdf`);
}
