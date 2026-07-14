import { supabase } from '../supabaseClient';
import PdfWorker from '../workers/pdfWorker?worker';

const extractPdfFull = (file, onStatus) => {
  return new Promise((resolve) => {
    const worker = new PdfWorker();
    
    worker.onmessage = (e) => {
      const data = e.data;
      if (data.status) {
        // Send progress messages back to UI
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

export const uploadDocument = async (file, userId, onProgress, onStatus) => {
  try {
    console.log("Uploading started...");
    if (onStatus) onStatus('Uploading started...');
    
    const timestamp = Date.now();
    const safeFilename = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    const storagePathForBucket = `${userId}/${timestamp}-${safeFilename}`;
    const storagePathForDB = `documents/${userId}/${timestamp}-${safeFilename}`;

    // Simulate upload progress
    let progress = 0;
    const progressInterval = setInterval(() => {
      progress = Math.min(progress + Math.floor(Math.random() * 10) + 5, 80);
      if (onProgress) onProgress(progress);
    }, 400);

    // 1. Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('documents')
      .upload(storagePathForBucket, file, {
        cacheControl: '3600',
        upsert: false
      });

    clearInterval(progressInterval);

    if (uploadError) {
      console.error("Supabase Storage Error:", uploadError);
      throw uploadError;
    }

    if (onProgress) onProgress(85);
    if (onStatus) onStatus('Storage upload complete. Processing AI context...');

    // 2. Generate Public URL
    const { data: { publicUrl } } = supabase.storage
      .from('documents')
      .getPublicUrl(storagePathForBucket);

    // 3. Process Extracted Text and Chunk Embeddings if PDF
    let extractedText = '';
    let extractedChunks = [];
    
    if (file.type === 'application/pdf') {
      try {
        const result = await extractPdfFull(file, onStatus);
        extractedText = result.text;
        extractedChunks = result.chunks;
      } catch (err) {
        console.error("Text extraction failed:", err);
      }
    }

    if (onProgress) onProgress(95);
    if (onStatus) onStatus('Saving document record...');

    // 4. Insert into Database (documents table)
    const documentData = {
      user_id: userId,
      name: file.name,
      file_name: file.name,
      storage_path: storagePathForDB,
      file_url: publicUrl,
      file_size: file.size,
      file_type: file.type,
      status: 'completed',
      extracted_text: extractedText,
      category: file.type.includes('pdf') ? 'Document' : 'Image',
      is_public: false
    };

    const { data: dbData, error: dbError } = await supabase
      .from('documents')
      .insert(documentData)
      .select()
      .single();

    if (dbError) {
      console.error("Supabase Database Error:", dbError);
      throw dbError;
    }

    // 5. Insert chunks into document_chunks table
    if (extractedChunks && extractedChunks.length > 0) {
      if (onStatus) onStatus(`Saving ${extractedChunks.length} AI chunks...`);
      
      const chunkRecords = extractedChunks.map(chunk => ({
         document_id: dbData.id,
         user_id: userId,
         chunk_index: chunk.chunk_index,
         page_number: chunk.page_number,
         content: chunk.content,
         embedding: chunk.embedding // This relies on pgvector support
      }));
      
      // Batch insert chunks
      const { error: chunkError } = await supabase
         .from('document_chunks')
         .insert(chunkRecords);
         
      if (chunkError) {
         console.error("Error saving document chunks:", chunkError);
         // Don't throw here, document is already saved. We just log the vector failure.
      }
    }

    if (onProgress) onProgress(100);
    if (onStatus) onStatus('Completed');
    return dbData;
  } catch (error) {
    console.error("Upload process failed:", error);
    throw error;
  }
};

export const getDocuments = async (userId) => {
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error("Error fetching documents:", error);
    throw error;
  }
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
export const semanticSearch = async (query, userId, maxResults = 5, filterDocumentId = null) => {
  if (!query) return [];
  
  try {
     // We need to generate embedding for the query
     // Since the model is primarily running in the web worker during upload, 
     // we can either instantiate it here or spawn a worker just for query embedding.
     // For simplicity and speed for small queries, we instantiate pipeline here.
     const { pipeline, env } = await import('@xenova/transformers');
     env.allowLocalModels = false;
     env.useBrowserCache = true;
     
     const extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
     const output = await extractor(query, { pooling: 'mean', normalize: true });
     const queryEmbedding = Array.from(output.data);
     
     // Call the Supabase RPC function we created in SQL
     const { data, error } = await supabase.rpc('match_document_chunks', {
        query_embedding: queryEmbedding,
        match_threshold: 0.3, // Lowered threshold for broader matching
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
