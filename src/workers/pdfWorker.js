self.onmessage = async (e) => {
  const { arrayBuffer } = e.data;
  
  try {
    // Lazy load pdfjs-dist only when extraction is needed inside the worker
    const pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.mjs`;

    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let text = '';
    
    // Only extract the first 4 pages to keep it fast
    const numPages = Math.min(4, pdf.numPages);
    for (let i = 1; i <= numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      text += textContent.items.map(item => item.str).join(' ') + ' ';
    }
    
    self.postMessage({ success: true, text });
  } catch (error) {
    console.error("Worker PDF Extraction Error:", error);
    self.postMessage({ success: false, error: error.message });
  }
};
