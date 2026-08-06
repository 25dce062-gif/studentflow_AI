import { supabase } from '../supabaseClient';
import PdfWorker from '../workers/pdfWorker?worker';

const extractPdfFull = (file, onStatus) => {
  return new Promise((resolve) => {
    const worker = new PdfWorker();
    
    worker.onmessage = (e) => {
      const data = e.data;
      if (data.status) {
        if (onStatus) {
           if (data.status === 'embedding_progress') {
              onStatus(data.message);
           } else {
              onStatus(data.message);
           }
        }
      } else if (data.success) {
        resolve({ text: data.text, chunks: data.chunks });
        worker.terminate();
      } else if (data.success === false) {
        console.error("Worker error:", data.error);
        resolve({ text: "", chunks: [] });
        worker.terminate();
      }
    };

    worker.onerror = (err) => {
      console.error("Worker fatal error:", err);
      resolve({ text: "", chunks: [] });
      worker.terminate();
    };

    file.arrayBuffer().then(buffer => {
      worker.postMessage({ arrayBuffer: buffer }, [buffer]);
    }).catch(err => {
      console.error("ArrayBuffer read error:", err);
      resolve({ text: "", chunks: [] });
      worker.terminate();
    });
  });
};

const delay = (ms) => new Promise(res => setTimeout(res, ms));

export const uploadDocument = async (file, userId, onProgress, onStatus) => {
  try {
    if (onStatus) onStatus('Uploading PDF...');
    
    const timestamp = Date.now();
    const safeFilename = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    const storagePathForBucket = `${userId}/${timestamp}-${safeFilename}`;
    const storagePathForDB = `documents/${userId}/${timestamp}-${safeFilename}`;

    let progress = 0;
    const progressInterval = setInterval(() => {
      progress = Math.min(progress + Math.floor(Math.random() * 10) + 5, 40);
      if (onProgress) onProgress(progress);
    }, 400);

    // 1. Upload to Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from('documents')
      .upload(storagePathForBucket, file, {
        cacheControl: '3600',
        upsert: false
      });

    clearInterval(progressInterval);
    if (uploadError) throw uploadError;

    if (onProgress) onProgress(45);
    
    const { data: { publicUrl } } = supabase.storage
      .from('documents')
      .getPublicUrl(storagePathForBucket);

    // 2. Insert Document Record (processing state)
    const documentData = {
      user_id: userId,
      name: file.name,
      file_name: file.name,
      storage_path: storagePathForDB,
      file_url: publicUrl,
      file_size: file.size,
      file_type: file.type,
      status: 'processing', // Crucial: starts as processing
      extracted_text: '',
      category: file.type.includes('pdf') ? 'Document' : 'Image',
      is_public: false
    };

    const { data: dbData, error: dbError } = await supabase
      .from('documents')
      .insert(documentData)
      .select()
      .single();

    if (dbError) throw dbError;

    // 3. Extract Text and Generate Embeddings
    let extractedText = '';
    let extractedChunks = [];
    
    if (file.type === 'application/pdf') {
      if (onStatus) onStatus('Extracting text...');
      if (onProgress) onProgress(50);
      
      try {
        const result = await extractPdfFull(file, onStatus);
        
        console.log("========== WORKER RESULT ==========");
        console.log(result);
        console.log("TEXT LENGTH:", result.text?.length);
        console.log("CHUNKS:", result.chunks);
        console.log("CHUNK COUNT:", result.chunks?.length);
        
        if (!result.text || result.text.length === 0) {
          console.error("Worker returned empty text. PDF might be scanned images or corrupted.");
        }
        if (!result.chunks || result.chunks.length === 0) {
          console.error("Worker returned empty chunks array.");
        }

        extractedText = result.text || '';
        extractedChunks = result.chunks || [];
      } catch (err) {
        console.error("Extraction failed:", err);
        throw new Error("Failed to parse PDF document.");
      }
    }

    if (onStatus) onStatus(`Text length: ${extractedText.length}`);
    if (onStatus) onStatus(`Chunks created: ${extractedChunks.length}`);
    if (onProgress) onProgress(80);

    console.log("Extracted text length:", extractedText.length);
    console.log("Chunks generated:", extractedChunks.length);

    if (extractedChunks.length === 0) {
      throw new Error("No chunks were generated from the PDF.");
    }

    // 4. Insert Chunks into Database
    if (onStatus) onStatus('Saving chunks...');
    
    const chunkRecords = extractedChunks.map(chunk => ({
        document_id: dbData.id,
        user_id: userId,
        chunk_index: chunk.chunk_index,
        page_number: chunk.page_number,
        content: chunk.content,
        token_count: chunk.token_count || Math.ceil(chunk.content.split(/\s+/).length * 1.3),
        embedding: chunk.embedding
    }));
    
    console.log("Chunk Records:", chunkRecords);

    const { data: insertedChunks, error: chunkError } = await supabase
        .from('document_chunks')
        .insert(chunkRecords)
        .select();
        
    console.log("Supabase insert result:", insertedChunks);
    console.log("Supabase insert error:", chunkError);

    if (chunkError) {
        throw chunkError;
    }
    
    if (onStatus) onStatus(`Chunks inserted: ${chunkRecords.length}`);
    if (onProgress) onProgress(90);

    // 5. Validation Check
    const { count, error: countError } = await supabase
      .from('document_chunks')
      .select('*', { count: 'exact', head: true })
      .eq('document_id', dbData.id);
      
    console.log("Validation count:", count);

    if (countError || count === 0) {
       throw new Error("Document indexing failed.");
    }

    // 6. Finalize Document
    if (onStatus) onStatus('Document indexed successfully.');
    
    const { data: finalDoc, error: updateError } = await supabase
      .from('documents')
      .update({ status: 'completed', extracted_text: extractedText })
      .eq('id', dbData.id)
      .select()
      .single();
      
    if (updateError) throw updateError;
    
    if (onProgress) onProgress(100);
    if (onStatus) onStatus('Completed');
    
    console.log("=== Final Debug Report ===");
    console.log("PDF pages detected: ", extractedChunks.length > 0 ? [...new Set(extractedChunks.map(c => c.page_number))].length : 0);
    console.log("Extracted text length: ", extractedText.length);
    console.log("Chunks generated: ", extractedChunks.length);
    console.log("Chunks inserted: ", insertedChunks ? insertedChunks.length : 0);
    console.log("Validation count: ", count);
    console.log("Embedding success: ", chunkRecords[0]?.embedding ? "Yes" : "No");
    console.log("Conversation created: Pending workspace generation");
    console.log("Summary created: Pending workspace generation");
    console.log("Revision created: Pending workspace generation");
    console.log("Flashcards created: Pending workspace generation");
    console.log("MCQs created: Pending workspace generation");
    
    return finalDoc;
  } catch (error) {
    console.error("Upload process failed:", error);
    if (onStatus) onStatus('Upload failed');
    throw error;
  }
};

export const getDocuments = async (userId) => {
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
};

export const deleteDocument = async (id, storagePathForBucket) => {
  const { error: dbError } = await supabase
    .from('documents')
    .delete()
    .eq('id', id);

  if (dbError) throw dbError;

  if (storagePathForBucket) {
    const { error: storageError } = await supabase.storage
      .from('documents')
      .remove([storagePathForBucket]);

    if (storageError) throw storageError;
  }
};

export const updateDocument = async (id, updates) => {
  const { data, error } = await supabase
    .from('documents')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
};

// ==========================================
// RAG SEMANTIC SEARCH SERVICE
// ==========================================
export const semanticSearch = async (query, userId, maxResults = 12, filterDocumentId = null) => {
  if (!query) return [];
  
  try {
     const { pipeline, env } = await import('@xenova/transformers');
     env.allowLocalModels = false;
     env.useBrowserCache = true;
     
     const extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
     const output = await extractor(query, { pooling: 'mean', normalize: true });
     const queryEmbedding = Array.from(output.data);
     
     const { data, error } = await supabase.rpc('match_document_chunks', {
        query_embedding: queryEmbedding,
        match_threshold: 0.3, 
        match_count: maxResults,
        filter_document_id: filterDocumentId
     });
     
     if (error) throw error;
     return data || [];
  } catch (err) {
     console.error("Semantic search failed:", err);
     return [];
  }
};

// ==========================================
// CENTRALIZED RAG HELPER
// ==========================================
export const getDocumentContext = async (documentId, topic, userId) => {
  let mergedContext = "";
  let contextChunks = [];

  const { data: document } = await supabase.from('documents').select('*').eq('id', documentId).single();
  console.log("Document Loaded", document);

  if (topic === "⭐ Entire Document") {
    if (document && document.extracted_text) {
      mergedContext = document.extracted_text;
    } else {
      const { data: chunks, error } = await supabase
        .from('document_chunks')
        .select('content')
        .eq('document_id', documentId)
        .order('chunk_index', { ascending: true });
        
      if (!error && chunks) {
        contextChunks = chunks;
        mergedContext = contextChunks.map(c => c.content).join("\n\n");
      }
    }

    // Token Limit Fallback
    if (mergedContext.length > 20000) {
      console.log("[RAG Helper] Extracted text too large, falling back to semantic search for core concepts.");
      const searchResults = await semanticSearch("Explain entire document core concepts", userId, 8, documentId);
      if (searchResults && searchResults.length > 0) {
        contextChunks = searchResults;
        mergedContext = contextChunks.map(c => c.content).join("\n\n");
      }
    }
  } else {
    const searchResults = await semanticSearch(topic, userId, 8, documentId);
    if (searchResults && searchResults.length > 0) {
      contextChunks = searchResults;
      mergedContext = contextChunks.map(c => c.content).join("\n\n");
    }
  }

  console.log("Extracted Text Length", document?.extracted_text?.length || 0);
  console.log("Chunks Loaded", contextChunks.length);
  console.log("Merged Context Length", mergedContext.length);
  
  if (topic === "⭐ Entire Document") {
    console.log("Summary Context", mergedContext.substring(0, 500));
    console.log("Revision Context", mergedContext.substring(0, 500));
    console.log("MCQ Context", mergedContext.substring(0, 500));
    console.log("Flashcard Context", mergedContext.substring(0, 500));
  } else {
    console.log(`${topic} Context`, mergedContext.substring(0, 500));
  }

  if (mergedContext.length < 50) {
    throw new Error("This document has not finished indexing.");
  }

  return mergedContext;
};
