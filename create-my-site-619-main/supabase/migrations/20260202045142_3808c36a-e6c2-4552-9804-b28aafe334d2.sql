-- Allow admins to upload avatars for any user
CREATE POLICY "Admins can upload any avatar" 
ON storage.objects 
FOR INSERT 
TO public
WITH CHECK (
  bucket_id = 'avatars' 
  AND public.is_admin(auth.uid())
);

-- Allow admins to update avatars for any user
CREATE POLICY "Admins can update any avatar" 
ON storage.objects 
FOR UPDATE 
TO public
USING (
  bucket_id = 'avatars' 
  AND public.is_admin(auth.uid())
);

-- Allow admins to delete avatars for any user
CREATE POLICY "Admins can delete any avatar" 
ON storage.objects 
FOR DELETE 
TO public
USING (
  bucket_id = 'avatars' 
  AND public.is_admin(auth.uid())
);