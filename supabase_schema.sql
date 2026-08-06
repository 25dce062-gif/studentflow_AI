-- ==============================================================================
-- STUDYFLOW AI: Generated Images Database Schema & Storage Configuration
-- ==============================================================================

-- 1. Create `generated_images` table
CREATE TABLE IF NOT EXISTS public.generated_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    prompt TEXT NOT NULL,
    image_url TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Index for quick user-based lookups ordered by creation date
CREATE INDEX IF NOT EXISTS idx_generated_images_user_id 
    ON public.generated_images(user_id, created_at DESC);

-- 3. Enable Row Level Security (RLS)
ALTER TABLE public.generated_images ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies
-- Users can view only their own generated images
CREATE POLICY "Users can view their own generated images"
    ON public.generated_images
    FOR SELECT
    USING (auth.uid() = user_id);

-- Users can insert their own generated images
CREATE POLICY "Users can insert their own generated images"
    ON public.generated_images
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Users can delete their own generated images
CREATE POLICY "Users can delete their own generated images"
    ON public.generated_images
    FOR DELETE
    USING (auth.uid() = user_id);

-- Users can update their own generated images
CREATE POLICY "Users can update their own generated images"
    ON public.generated_images
    FOR UPDATE
    USING (auth.uid() = user_id);

-- ==============================================================================
-- Storage Bucket Note:
-- If using the `documents` bucket or a new `generated-images` bucket:
-- Ensure authenticated users have INSERT and SELECT permissions on storage.objects.
-- ==============================================================================
