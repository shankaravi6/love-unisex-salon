/**
 * Renders the on-screen bill (the element with class "print-area") into a PDF and downloads it.
 * A4 bills use A4 pages; thermal receipts get one page as wide and as tall as the receipt.
 */
export async function downloadBillPdf(root: HTMLElement, invoiceNo: string, paperSize: string = "A4") {
  const [{ toJpeg }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
  const node = root.querySelector<HTMLElement>(".print-area");
  if (!node) throw new Error("Bill not found");
  const options = { pixelRatio: 2, quality: 0.95, backgroundColor: "#ffffff", style: { boxShadow: "none", margin: "0" } };
  await toJpeg(node, options); // Safari can miss fonts on the first pass
  const image = await toJpeg(node, options);

  if (paperSize !== "A4") {
    const width = parseFloat(paperSize); // "58mm" or "80mm"
    const height = (node.offsetHeight / node.offsetWidth) * width;
    const pdf = new jsPDF({ unit: "mm", format: [width, height], orientation: "portrait" });
    pdf.addImage(image, "JPEG", 0, 0, width, height);
    pdf.save(`${invoiceNo}.pdf`);
    return;
  }

  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const height = (node.offsetHeight / node.offsetWidth) * 210;
  // a long bill continues on the next page; 1mm tolerance avoids a blank one from rounding
  for (let top = 0; top < height - 1; top += 297) {
    if (top) pdf.addPage();
    pdf.addImage(image, "JPEG", 0, -top, 210, height);
  }
  pdf.save(`${invoiceNo}.pdf`);
}
