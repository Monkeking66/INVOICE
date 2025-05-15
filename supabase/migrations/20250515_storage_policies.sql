-- Create policies for storage bucket 'invoices'
-- This migration script will setup the necessary RLS policies for file uploads

-- First, ensure the bucket exists
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE name = 'invoices') THEN
        INSERT INTO storage.buckets (id, name, public)
        VALUES ('invoices', 'invoices', false);
    END IF;
END $$;

-- Drop any existing policies for this bucket to avoid conflicts
DROP POLICY IF EXISTS "Users can upload their own files" ON storage.objects;
DROP POLICY IF EXISTS "Users can view their own files" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own files" ON storage.objects;

-- Create policy that allows authenticated users to upload files to the invoices bucket
CREATE POLICY "Users can upload their own files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'invoices' 
    AND (storage.foldername(name))[1] = 'pdfs'
);

-- Create policy that allows users to view their own files
CREATE POLICY "Users can view their own files"
ON storage.objects FOR SELECT
TO authenticated
USING (
    bucket_id = 'invoices' 
    AND (storage.foldername(name))[1] = 'pdfs'
);

-- Create policy that allows users to update their own files
CREATE POLICY "Users can update their own files"
ON storage.objects FOR UPDATE
TO authenticated
USING (
    bucket_id = 'invoices' 
    AND (storage.foldername(name))[1] = 'pdfs'
);

-- Create policy that allows users to delete their own files
CREATE POLICY "Users can delete their own files"
ON storage.objects FOR DELETE
TO authenticated
USING (
    bucket_id = 'invoices' 
    AND (storage.foldername(name))[1] = 'pdfs'
);

-- Make sure RLS is enabled
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY; 