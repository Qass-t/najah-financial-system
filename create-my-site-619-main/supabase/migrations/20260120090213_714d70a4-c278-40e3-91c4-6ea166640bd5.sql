-- Add cover_url column to profiles table
ALTER TABLE public.profiles ADD COLUMN cover_url text DEFAULT NULL;

-- Create storage bucket for profile covers if not exists
INSERT INTO storage.buckets (id, name, public)
VALUES ('profile-covers', 'profile-covers', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload their own cover images
CREATE POLICY "Users can upload their own cover"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'profile-covers' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Allow authenticated users to update their own cover images
CREATE POLICY "Users can update their own cover"
ON storage.objects
FOR UPDATE
USING (bucket_id = 'profile-covers' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Allow authenticated users to delete their own cover images
CREATE POLICY "Users can delete their own cover"
ON storage.objects
FOR DELETE
USING (bucket_id = 'profile-covers' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Allow public read access to cover images
CREATE POLICY "Cover images are publicly accessible"
ON storage.objects
FOR SELECT
USING (bucket_id = 'profile-covers');