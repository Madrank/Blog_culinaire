import html2pdf from 'html2pdf.js';
export default function PDFExportButton({ title, targetRef }) {
  const handleExport = () => {
    const opt = { margin: 10, filename: `${title.replace(/\s+/g, '_')}_recette.pdf`, image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2, useCORS: true, letterRendering: true }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } };
    html2pdf().set(opt).from(targetRef.current).save();
  };
  return <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition shadow">📄 Exporter PDF</button>;
}
