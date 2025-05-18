-- Create a stored procedure to update client contact information
-- This ensures that only authorized users can update their own clients
-- and handles validation and error reporting

-- Drop the function if it already exists to avoid conflicts
DROP FUNCTION IF EXISTS update_client_contact_info;

-- Create the new function
CREATE OR REPLACE FUNCTION update_client_contact_info(
  client_id_param UUID,
  phone_param TEXT DEFAULT NULL,
  email_param TEXT DEFAULT NULL
) 
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  client_record RECORD;
  current_user_id UUID;
  result_json JSON;
BEGIN
  -- Get the current authenticated user
  current_user_id := auth.uid();
  
  -- Make sure we have a user ID
  IF current_user_id IS NULL THEN
    RETURN json_build_object(
      'success', false, 
      'error', 'User is not authenticated'
    );
  END IF;
  
  -- Check if the client exists and belongs to the user
  SELECT * INTO client_record 
  FROM clients 
  WHERE id = client_id_param AND user_id = current_user_id;
  
  IF client_record.id IS NULL THEN
    RETURN json_build_object(
      'success', false, 
      'error', 'Client not found or not authorized to modify this client'
    );
  END IF;
  
  -- Validate phone number format if provided
  IF phone_param IS NOT NULL AND phone_param != '' AND NOT phone_param ~ '^[0-9+\-\s()]+$' THEN
    RETURN json_build_object(
      'success', false, 
      'error', 'Invalid phone number format'
    );
  END IF;
  
  -- Validate email format if provided
  IF email_param IS NOT NULL AND email_param != '' AND NOT email_param ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' THEN
    RETURN json_build_object(
      'success', false, 
      'error', 'Invalid email format'
    );
  END IF;
  
  -- Update the client record
  UPDATE clients
  SET 
    phone = CASE 
      WHEN phone_param IS NOT NULL THEN phone_param
      ELSE phone
    END,
    email = CASE 
      WHEN email_param IS NOT NULL THEN email_param
      ELSE email
    END,
    updated_at = NOW()
  WHERE id = client_id_param;
  
  -- Return success result
  RETURN json_build_object(
    'success', true,
    'message', 'Client contact information updated successfully'
  );
  
EXCEPTION WHEN OTHERS THEN
  -- Handle any unexpected errors
  RETURN json_build_object(
    'success', false,
    'error', SQLERRM
  );
END;
$$; 