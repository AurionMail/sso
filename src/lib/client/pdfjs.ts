import { jsPDF } from "jspdf"

const AURION_LOGO_SVG = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<svg style="isolation:isolate" viewBox="0 0 1000 1000" width="1000" height="1000" version="1.1" xmlns="http://www.w3.org/2000/svg">
  <circle style="isolation:isolate;fill:none;stroke:white;stroke-width:109.52;stroke-dasharray:none" cx="498.31845" cy="502.11005" r="417.63608" />
  <g transform="matrix(19.893908,0,0,19.893908,-22308.739,-14776.233)" style="isolation:isolate;stroke-width:2.2;stroke-dasharray:none">
    <ellipse style="fill:#db3b62;fill-opacity:1;stroke:#db3b62;stroke-width:2.2;stroke-opacity:1" cx="1370.2268" cy="-158.73352" rx="2.0186982" ry="2.018698" transform="rotate(39.983951)" />
    <ellipse style="fill:#7137c8;stroke:#7137c8;stroke-width:2.2;stroke-opacity:1" cx="-821.20795" cy="-1120.5398" rx="2.0186982" ry="2.018698" transform="rotate(160.22234)" />
    <ellipse style="fill:#aa0088;fill-opacity:1;stroke:#aa0088;stroke-width:2.2;stroke-opacity:1" cx="-556.94855" cy="1253.4891" rx="2.0186982" ry="2.018698" transform="rotate(-79.907164)" />
    <ellipse style="fill:#2c2ca0;stroke:#2c2ca0;stroke-width:2.2;stroke-opacity:1" cx="1371.9375" cy="-148.38431" rx="2.0186982" ry="2.018698" transform="rotate(39.983951)" />
  </g>
</svg>`



async function svgToPngDataUrl(svgString: string, size = 512): Promise<string> {
  const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" })
  const url = URL.createObjectURL(blob)

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = reject
      el.src = url
    })

    const canvas = document.createElement("canvas")
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("Canvas 2D context unavailable")

    ctx.drawImage(img, 0, 0, size, size)
    return canvas.toDataURL("image/png")
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function downloadRecoveryPdf(username: string, words: string[]) {
  const doc = new jsPDF({ unit: "mm", format: "a4" })

  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 16

  // Palette 100 % gris et nuances de gris
  const gray1000: [number, number, number] = [0, 0, 0]    // #262626
  const gray900: [number, number, number] = [38, 38, 38]    // #262626
  const gray700: [number, number, number] = [75, 85, 99]    // #4B5563
  const gray500: [number, number, number] = [115, 115, 115] // #737373
  const gray300: [number, number, number] = [209, 213, 219] // #D1D5DB
  const gray100: [number, number, number] = [243, 244, 246] // #F3F4F6
  const gray50: [number, number, number] = [249, 250, 251]  // #F9FAFB

  const logoDataUrl = await svgToPngDataUrl(AURION_LOGO_SVG, 512)


  doc.setFillColor(...gray1000)
  doc.rect(0, 0, pageWidth, 42, "F")

  const logoSize = 22
  const logoY = (42 - logoSize) / 2

  doc.setFillColor(255, 255, 255)
  doc.addImage(logoDataUrl, "PNG", margin, logoY, logoSize, logoSize)

  doc.setTextColor(255, 255, 255)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(18)
  doc.text("AurionMail", margin + logoSize + 7, 20.5)

  doc.setFont("helvetica", "normal")
  doc.setFontSize(10)

  doc.text("Recovery Phrase Kit", margin + logoSize + 7, 29.5)

  const metaY = 55
  doc.setFillColor(...gray50)
  doc.setDrawColor(...gray300)
  doc.setLineWidth(0.35)
  doc.rect(margin, metaY, pageWidth - margin * 2, 22, "FD")

  doc.setFont("helvetica", "bold")
  doc.setFontSize(8)
  doc.setTextColor(...gray500)
  doc.text("ACCOUNT", margin + 6, metaY + 8)
  doc.text("GENERATED ON", pageWidth / 2 + 6, metaY + 8)

  doc.setFont("helvetica", "bold")
  doc.setFontSize(11)
  doc.setTextColor(...gray900)
  doc.text(username, margin + 6, metaY + 16)

  const formattedDate = new Date().toLocaleDateString("en-CA")
  doc.setFont("helvetica", "normal")
  doc.setTextColor(...gray700)
  doc.text(formattedDate, pageWidth / 2 + 6, metaY + 16)


  const gridTop = 89
  const cols = 3
  const gap = 5
  const usableWidth = pageWidth - margin * 2
  const cardWidth = (usableWidth - gap * (cols - 1)) / cols
  const cardHeight = 16

  doc.setFont("helvetica", "bold")
  doc.setFontSize(9.5)
  doc.setTextColor(...gray700)
  doc.text(`RECOVERY WORDS`, margin, gridTop - 5)

  words.forEach((word, index) => {
    const col = index % cols
    const row = Math.floor(index / cols)
    const x = margin + col * (cardWidth + gap)
    const y = gridTop + row * (cardHeight + gap)

    doc.setFillColor(255, 255, 255)
    doc.setDrawColor(...gray300)
    doc.setLineWidth(0.35)
    doc.rect(x, y, cardWidth, cardHeight, "FD")

    doc.setFillColor(...gray100)
    doc.rect(x + 3, y + 3.5, 9, 9, "F")

    doc.setFont("helvetica", "bold")
    doc.setFontSize(8.5)
    doc.setTextColor(...gray700)
    doc.text(String(index + 1).padStart(2, "0"), x + 7.5, y + 9.4, { align: "center" })

    doc.setFont("courier", "bold")
    doc.setFontSize(11)
    doc.setTextColor(...gray900)
    doc.text(word, x + 15.5, y + 9.8)
  })
 

  const safeUsername = username.replace(/[^a-zA-Z0-9._-]/g, "_")
  doc.save(`aurionmail-recovery-${safeUsername}.pdf`)
}