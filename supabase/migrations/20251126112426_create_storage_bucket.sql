-- Migration: Create storage bucket for dish images

-- Create the storage bucket for dish images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'dishes',
  'dishes',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- Allow public access to read images
CREATE POLICY "Public can view dish images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'dishes');

-- Allow authenticated users to upload images
CREATE POLICY "Authenticated users can upload dish images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'dishes');

-- Allow users to update their own images
CREATE POLICY "Users can update own dish images"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'dishes');

-- Allow users to delete their own images
CREATE POLICY "Users can delete own dish images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'dishes');

-- Allow service role full access
CREATE POLICY "Service role has full access to dish images"
ON storage.objects FOR ALL
TO service_role
USING (bucket_id = 'dishes')
WITH CHECK (bucket_id = 'dishes');

