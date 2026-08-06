import puter from '@heyputer/puter.js';
import { supabase } from '../supabaseClient';

/**
 * Get active Puter instance from npm package or global window
 */
const getPuter = () => {
  if (typeof window !== 'undefined' && window.puter && window.puter.ai) {
    return window.puter;
  }
  return puter;
};

/**
 * Clean & slugify prompt for file names
 */
const slugifyPrompt = (prompt, maxLength = 30) => {
  if (!prompt) return 'study-illustration';
  return prompt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
    .substring(0, maxLength);
};

/**
 * Convert dataURL or image src to a Blob
 */
export const imageSourceToBlob = async (src) => {
  if (src.startsWith('data:')) {
    const arr = src.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
  }

  // If blob URL or external URL
  const response = await fetch(src);
  return await response.blob();
};

/**
 * Core image generator via Puter.js
 * @param {string} prompt - Raw prompt string
 * @param {Object} options - Optional Puter options (model, test_mode, etc.)
 * @returns {Promise<string>} Image src / Data URL
 */
export const generateImage = async (prompt, options = {}) => {
  if (!prompt || !prompt.trim()) {
    throw new Error("Please provide a prompt to generate an image.");
  }

  try {
    const puterInstance = getPuter();
    if (!puterInstance || !puterInstance.ai || !puterInstance.ai.txt2img) {
      throw new Error("Puter.js AI engine is initializing. Please try again in a moment.");
    }

    // Call Puter.js txt2img
    const result = await puterInstance.ai.txt2img(prompt.trim(), options);

    if (!result) {
      throw new Error("Failed to receive image output from Puter.js.");
    }

    // Puter.js returns an HTMLImageElement or an object with src / base64
    let imageSrc = null;
    if (typeof result === 'string') {
      imageSrc = result;
    } else if (result.src) {
      imageSrc = result.src;
    } else if (result.url) {
      imageSrc = result.url;
    } else if (result instanceof HTMLImageElement) {
      imageSrc = result.src;
    }

    if (!imageSrc) {
      throw new Error("Invalid image format received.");
    }

    return imageSrc;
  } catch (error) {
    console.error("Puter.js Image Generation Error:", error);
    // Return friendly, clean error message
    const rawMsg = error.message || "";
    if (rawMsg.includes("credits") || rawMsg.includes("quota") || rawMsg.includes("limit")) {
      throw new Error("Generation quota reached or credits required in your Puter account.");
    }
    if (rawMsg.includes("safety") || rawMsg.includes("policy") || rawMsg.includes("blocked")) {
      throw new Error("The requested prompt triggered safety moderation. Please adjust the terms.");
    }
    if (rawMsg.includes("network") || rawMsg.includes("fetch") || rawMsg.includes("Failed to fetch")) {
      throw new Error("Network connection issue. Please check your internet and try again.");
    }
    throw new Error("Could not generate image at this time. Please try a different prompt.");
  }
};

/**
 * Generate a textbook-quality educational diagram
 */
export const generateDiagram = async (prompt, options = {}) => {
  const enhancedPrompt = `High quality educational textbook diagram, clear scientific illustration of: ${prompt}. Clean white or dark background, clearly labeled anatomical and technical parts, high resolution vector style, sharp crisp lines, schematic educational infographic format, accurate details.`;
  return generateImage(enhancedPrompt, options);
};

/**
 * Generate a structured educational mind map
 */
export const generateMindMap = async (prompt, options = {}) => {
  const enhancedPrompt = `Educational mind map diagram for: ${prompt}. Central core concept bubble radiating colorful hierarchical branches, clearly organized sub-topics, structured study outline, clean modern infographic layout, legible typography, high resolution visual summary.`;
  return generateImage(enhancedPrompt, options);
};

/**
 * Generate a technical flowchart / process diagram
 */
export const generateFlowchart = async (prompt, options = {}) => {
  const enhancedPrompt = `High-contrast professional process flowchart for: ${prompt}. Standard flowchart symbols (start/end ovals, process rectangles, decision diamonds, connecting directional arrows), step-by-step logic flow, clean modern schematic layout, crisp educational visual.`;
  return generateImage(enhancedPrompt, options);
};

/**
 * Upload generated image to Supabase Storage & insert record into `generated_images` table
 */
export const uploadGeneratedImageToStorage = async ({ imageSrc, prompt, userId }) => {
  if (!userId) {
    throw new Error("User must be logged in to save images to library.");
  }

  const timestamp = Date.now();
  const slug = slugifyPrompt(prompt);
  const fileName = `${timestamp}_${slug}.png`;
  const storagePathForBucket = `generated-images/${userId}/${fileName}`;

  try {
    const blob = await imageSourceToBlob(imageSrc);
    const file = new File([blob], fileName, { type: 'image/png' });

    let finalPublicUrl = imageSrc;

    // Try saving in documents storage bucket under generated-images folder
    try {
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('documents')
        .upload(storagePathForBucket, file, {
          cacheControl: '3600',
          upsert: true,
          contentType: 'image/png'
        });

      if (!uploadError) {
        const { data: { publicUrl } } = supabase.storage
          .from('documents')
          .getPublicUrl(storagePathForBucket);
        if (publicUrl) finalPublicUrl = publicUrl;
      } else {
        console.warn("Storage bucket upload skipped or failed, using dataURL:", uploadError.message);
      }
    } catch (storageErr) {
      console.warn("Storage upload exception:", storageErr);
    }

    // Insert record into `generated_images` table
    let insertedRecord = null;
    try {
      const { data, error: dbError } = await supabase
        .from('generated_images')
        .insert({
          user_id: userId,
          prompt: prompt.trim(),
          image_url: finalPublicUrl,
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (!dbError && data) {
        insertedRecord = data;
      } else {
        console.warn("Supabase table insert failed (table might be pending migration):", dbError?.message);
      }
    } catch (dbErr) {
      console.warn("DB insert exception:", dbErr);
    }

    // Always sync with LocalStorage for offline and fallback support
    const localItem = {
      id: insertedRecord?.id || `local_${timestamp}`,
      user_id: userId,
      prompt: prompt.trim(),
      image_url: finalPublicUrl,
      created_at: new Date().toISOString()
    };
    saveImageToLocalHistory(userId, localItem);

    return insertedRecord || localItem;
  } catch (error) {
    console.error("Failed to save image to storage:", error);
    throw new Error("Could not save image to library.");
  }
};

/**
 * Helper to save item to localStorage history
 */
export const saveImageToLocalHistory = (userId, item) => {
  if (!userId) return;
  try {
    const key = `studyflow_generated_images_${userId}`;
    const existing = JSON.parse(localStorage.getItem(key) || '[]');
    const filtered = existing.filter(img => img.id !== item.id);
    const updated = [item, ...filtered].slice(0, 50); // Keep latest 50
    localStorage.setItem(key, JSON.stringify(updated));
  } catch (e) {
    console.error("Failed to update local image history:", e);
  }
};

/**
 * Fetch all generated images for a user (combining Supabase + LocalStorage)
 */
export const getGeneratedImages = async (userId) => {
  if (!userId) return [];

  let dbImages = [];
  try {
    const { data, error } = await supabase
      .from('generated_images')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (!error && data) {
      dbImages = data;
    }
  } catch (e) {
    console.warn("Could not query generated_images from Supabase:", e);
  }

  // Load local backup
  let localImages = [];
  try {
    const key = `studyflow_generated_images_${userId}`;
    localImages = JSON.parse(localStorage.getItem(key) || '[]');
  } catch (e) {
    localImages = [];
  }

  // Merge and deduplicate by URL or ID
  const map = new Map();
  dbImages.forEach(item => map.set(item.id || item.image_url, item));
  localImages.forEach(item => {
    const key = item.id || item.image_url;
    if (!map.has(key)) map.set(key, item);
  });

  return Array.from(map.values()).sort(
    (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)
  );
};

/**
 * Delete a generated image record
 */
export const deleteGeneratedImage = async (id, imageUrl, userId) => {
  try {
    if (id && !id.toString().startsWith('local_')) {
      await supabase.from('generated_images').delete().eq('id', id);
    }
  } catch (e) {
    console.warn("Failed to delete record from Supabase:", e);
  }

  if (userId) {
    try {
      const key = `studyflow_generated_images_${userId}`;
      const existing = JSON.parse(localStorage.getItem(key) || '[]');
      const updated = existing.filter(item => item.id !== id && item.image_url !== imageUrl);
      localStorage.setItem(key, JSON.stringify(updated));
    } catch (e) {
      console.warn("Failed to delete from local history:", e);
    }
  }
};

/**
 * Copy image to user's clipboard
 */
export const copyImageToClipboard = async (imageSrc) => {
  try {
    const blob = await imageSourceToBlob(imageSrc);
    if (navigator.clipboard && window.ClipboardItem) {
      const item = new ClipboardItem({ 'image/png': blob });
      await navigator.clipboard.write([item]);
      return { type: 'image', success: true };
    }
  } catch (err) {
    console.warn("Clipboard image write failed, falling back to link copy:", err);
  }

  // Fallback to copying URL string
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(imageSrc);
    return { type: 'url', success: true };
  }

  throw new Error("Clipboard access not supported in this browser.");
};

/**
 * Trigger high quality browser download of image
 */
export const downloadImage = (imageSrc, prompt = 'studyflow-image') => {
  const fileName = `${slugifyPrompt(prompt)}-${Date.now()}.png`;
  const link = document.createElement('a');
  link.href = imageSrc;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
