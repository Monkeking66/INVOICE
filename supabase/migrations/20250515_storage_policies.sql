-- Create policies for storage bucket 'invoices'
-- This migration script will setup the necessary RLS policies for file uploads

-- NOTE: This script should be run by a Supabase admin or during deployment
-- Regular users do not have permission to create buckets

-- First, ensure the bucket exists with the correct settings
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('invoices', 'invoices', false, 5242880) -- 5MB limit
ON CONFLICT (id) DO UPDATE 
SET public = false, 
    file_size_limit = 5242880;

-- Drop any existing policies for this bucket to avoid conflicts
DROP POLICY IF EXISTS "Users can upload their own files" ON storage.objects;
DROP POLICY IF EXISTS "Users can view their own files" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own files" ON storage.objects;

-- Create policy that allows authenticated users to upload files to the invoices bucket
-- This policy supports both old format (pdfs/filename.pdf) and new format (pdfs/user-id/filename.pdf)
CREATE POLICY "Users can upload their own files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'invoices' 
    AND (
        -- New format: pdfs/user-id/filename.pdf
        ((storage.foldername(name))[1] = 'pdfs' AND auth.uid()::text = (storage.foldername(name))[2])
        OR
        -- Legacy format support: pdfs/filename.pdf
        ((storage.foldername(name))[1] = 'pdfs' AND array_length(storage.foldername(name), 1) <= 2)
    )
);

-- Create policy that allows users to view only their own files
CREATE POLICY "Users can view their own files"
ON storage.objects FOR SELECT
TO authenticated
USING (
    bucket_id = 'invoices' 
    AND (
        -- New format: pdfs/user-id/filename.pdf
        ((storage.foldername(name))[1] = 'pdfs' AND auth.uid()::text = (storage.foldername(name))[2])
        OR
        -- Legacy format support: pdfs/filename.pdf (all authenticated users can view)
        ((storage.foldername(name))[1] = 'pdfs' AND array_length(storage.foldername(name), 1) <= 2)
    )
);

-- Create policy that allows users to update only their own files
CREATE POLICY "Users can update their own files"
ON storage.objects FOR UPDATE
TO authenticated
USING (
    bucket_id = 'invoices' 
    AND (
        -- New format: pdfs/user-id/filename.pdf
        ((storage.foldername(name))[1] = 'pdfs' AND auth.uid()::text = (storage.foldername(name))[2])
        OR
        -- Legacy format: no updates allowed
        false
    )
);

-- Create policy that allows users to delete only their own files
CREATE POLICY "Users can delete their own files"
ON storage.objects FOR DELETE
TO authenticated
USING (
    bucket_id = 'invoices' 
    AND (
        -- New format: pdfs/user-id/filename.pdf
        ((storage.foldername(name))[1] = 'pdfs' AND auth.uid()::text = (storage.foldername(name))[2])
        OR
        -- Legacy format: no deletion allowed
        false
    )
);

-- Make sure RLS is enabled
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY; 