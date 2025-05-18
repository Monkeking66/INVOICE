-- Create a stored procedure to find or create a client, with business_id being the primary identifier
-- This ensures we don't create duplicate clients with the same business_id

DROP FUNCTION IF EXISTS find_or_create_client;

CREATE OR REPLACE FUNCTION find_or_create_client(
  business_id_param TEXT,
  name_param TEXT,
  email_param TEXT DEFAULT NULL,
  phone_param TEXT DEFAULT NULL
) 
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_user_id UUID;
  found_client_id UUID;
  new_client_id UUID;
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
  
  -- First check if the business_id exists for any client owned by this user
  IF business_id_param IS NOT NULL AND business_id_param != '' THEN
    SELECT id INTO found_client_id 
    FROM clients 
    WHERE business_id = business_id_param 
      AND user_id = current_user_id
    LIMIT 1;
    
    IF found_client_id IS NOT NULL THEN
      -- Client found, update the contact info if needed
      UPDATE clients
      SET 
        phone = CASE 
          WHEN phone_param IS NOT NULL AND phone_param != '' THEN phone_param
          ELSE phone
        END,
        email = CASE 
          WHEN email_param IS NOT NULL AND email_param != '' THEN email_param
          ELSE email
        END,
        updated_at = NOW()
      WHERE id = found_client_id;
      
      -- Return the existing client id
      RETURN json_build_object(
        'success', true,
        'client_id', found_client_id,
        'is_new', false,
        'message', 'Existing client found and updated'
      );
    END IF;
  END IF;
  
  -- No client found with business_id, check by name as fallback
  IF name_param IS NOT NULL AND name_param != '' THEN
    SELECT id INTO found_client_id 
    FROM clients 
    WHERE name = name_param 
      AND user_id = current_user_id
    LIMIT 1;
    
    IF found_client_id IS NOT NULL THEN
      -- Client found by name, update the business_id and contact info
      UPDATE clients
      SET 
        business_id = CASE 
          WHEN business_id_param IS NOT NULL AND business_id_param != '' AND business_id IS NULL THEN business_id_param
          ELSE business_id
        END,
        phone = CASE 
          WHEN phone_param IS NOT NULL AND phone_param != '' THEN phone_param
          ELSE phone
        END,
        email = CASE 
          WHEN email_param IS NOT NULL AND email_param != '' THEN email_param
          ELSE email
        END,
        updated_at = NOW()
      WHERE id = found_client_id;
      
      -- Return the existing client id
      RETURN json_build_object(
        'success', true,
        'client_id', found_client_id,
        'is_new', false,
        'message', 'Existing client found by name and updated'
      );
    END IF;
  END IF;
  
  -- No existing client found, create a new one
  INSERT INTO clients (
    name, 
    user_id, 
    email, 
    phone, 
    business_id, 
    created_at,
    updated_at
  ) VALUES (
    name_param,
    current_user_id,
    email_param,
    phone_param,
    business_id_param,
    NOW(),
    NOW()
  ) RETURNING id INTO new_client_id;
  
  -- Return the new client id
  RETURN json_build_object(
    'success', true,
    'client_id', new_client_id,
    'is_new', true,
    'message', 'New client created successfully'
  );
  
EXCEPTION WHEN OTHERS THEN
  -- Handle any unexpected errors
  RETURN json_build_object(
    'success', false,
    'error', SQLERRM
  );
END;
$$; 