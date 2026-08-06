import { pipeline, env } from '@xenova/transformers';

// Configure transformers to use the huggingface hub for models and cache them in the browser
env.allowLocalModels = false;
env.useBrowserCache = true;

// Helper to chunk text semantically (overlapping chunks)
function chunkText(text, maxWords = 400, overlap = 50) {
  const words = text.split(/\s+/);
  const chunks = [];
  for (let i = 0; i < words.length; i += (maxWords - overlap)) {
    chunks.push(words.slice(i, i + maxWords).join(' '));
  }
  return chunks.filter(c => c.trim().length > 0);
}

class PipelineSingleton {
  static task = 'feature-extraction';
  static model = 'Xenova/all-MiniLM-L6-v2';
  static instance = null;

  static async getInstance(progress_callback = null) {
    if (this.instance === null) {
      this.instance = pipeline(this.task, this.model, { progress_callback });
    }
    return this.instance;
  }
}

self.onmessage = async (e) => {
  const { arrayBuffer } = e.data;
  
  try {
    self.postMessage({ status: 'info', message: 'Initializing PDF parser...' });
    
    // Lazy load pdfjs-dist
    const pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.mjs`;

    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    
    let fullText = '';
    const pagesData = []; // Store per-page text for finer chunking
    
    const numPages = pdf.numPages;
    self.postMessage({ status: 'info', message: `Extracting text from ${numPages} pages...` });

    // 1. Extract text and preserve layout structure roughly
    for (let i = 1; i <= numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      
      // Group items by Y coordinate to preserve lines
      const lineMap = new Map();
      for (const item of textContent.items) {
        const y = Math.round(item.transform[5]); // Y position
        if (!lineMap.has(y)) {
          lineMap.set(y, []);
        }
        lineMap.get(y).push(item);
      }
      
      // Sort Y coordinates descending (PDF top-to-bottom)
      const sortedY = Array.from(lineMap.keys()).sort((a, b) => b - a);
      
      let pageText = `\n\n--- [Page ${i}] ---\n\n`;
      for (const y of sortedY) {
        const lineItems = lineMap.get(y);
        // Sort items by X coordinate (left-to-right)
        lineItems.sort((a, b) => a.transform[4] - b.transform[4]);
        
        const lineStr = lineItems.map(item => item.str).join(' ');
        pageText += lineStr + '\n';
      }
      
      fullText += pageText;
      pagesData.push({ pageNumber: i, text: pageText });
      
      // Report extraction progress every 10 pages
      if (i % 10 === 0 || i === numPages) {
         self.postMessage({ status: 'info', message: `Extracted ${i} / ${numPages} pages...` });
      }
    }
    
    self.postMessage({ status: 'info', message: 'Text extraction complete. Chunking document...' });

    // 2. Chunking
    const chunks = [];
    let globalChunkIndex = 0;
    
    // Chunk page by page to retain page number mapping easily
    for (const p of pagesData) {
      const pageChunks = chunkText(p.text, 800, 100); // 800 words max (~1000 tokens), 100 word overlap
      for (const textChunk of pageChunks) {
        chunks.push({
           chunkIndex: globalChunkIndex++,
           pageNumber: p.pageNumber,
           content: textChunk
        });
      }
    }
    
    self.postMessage({ status: 'info', message: `Document split into ${chunks.length} semantic chunks. Loading AI Embedding Model...` });

    // 3. Load Embedding Model
    const extractor = await PipelineSingleton.getInstance(x => {
        self.postMessage({ status: 'model_progress', data: x });
    });

    self.postMessage({ status: 'info', message: `Generating AI embeddings for semantic search... (This may take a moment)` });

    // 4. Generate Embeddings for chunks
    const chunkEmbeddings = [];
    for (let i = 0; i < chunks.length; i++) {
       const chunk = chunks[i];
       // Generate embedding
       const output = await extractor(chunk.content, { pooling: 'mean', normalize: true });
       const embeddingArray = Array.from(output.data);
       
       chunkEmbeddings.push({
           chunk_index: chunk.chunkIndex,
           page_number: chunk.pageNumber,
           content: chunk.content,
           token_count: Math.ceil(chunk.content.split(/\s+/).length * 1.3),
           embedding: embeddingArray
       });
       
       if (i % 10 === 0 || i === chunks.length - 1) {
           self.postMessage({ 
               status: 'embedding_progress', 
               progress: Math.round(((i + 1) / chunks.length) * 100),
               message: `Generating embeddings: ${i + 1} / ${chunks.length} chunks...`
           });
       }
    }

    console.log("====== PDF WORKER ======");
    console.log("Full Text Length:", fullText.length);
    console.log("Chunks:", chunkEmbeddings.length);

    if(chunkEmbeddings.length > 0){
        console.log(chunkEmbeddings[0]);
    }

    self.postMessage({ 
       success: true, 
       text: fullText, 
       chunks: chunkEmbeddings 
    });
    
  } catch (error) {
    console.error("Worker PDF Extraction/Embedding Error:", error);
    self.postMessage({ success: false, error: error.message });
  }
};
