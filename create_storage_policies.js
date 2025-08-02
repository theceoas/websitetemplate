const { createClient } = require('@supabase/supabase-js')

// Initialize Supabase client with service role
const supabase = createClient(
  'https://qwtgczkriouaguihqtgoq.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF3dGdjemtyaW91YWd1aHF0Z29xIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1NDA4NjAzMCwiZXhwIjoyMDY5NjYyMDMwfQ.5K19vjQmiMtpQQ2Sl19No83gWgwjcQgiJcS7g2WLXr0'
)

async function createStoragePolicies() {
  try {
    console.log('Creating storage policies...')

    // Enable RLS on storage.objects
    await supabase.rpc('exec_sql', {
      sql: 'ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;'
    })

    // Admin policies for product-images bucket
    await supabase.rpc('exec_sql', {
      sql: `
        CREATE POLICY "Admin Delete" ON storage.objects
        FOR DELETE USING (
          bucket_id = 'product-images' AND 
          auth.uid() IN (
            SELECT profiles.id 
            FROM profiles 
            WHERE profiles.role = 'admin'
          )
        );
      `
    })

    await supabase.rpc('exec_sql', {
      sql: `
        CREATE POLICY "Admin Update" ON storage.objects
        FOR UPDATE USING (
          bucket_id = 'product-images' AND 
          auth.uid() IN (
            SELECT profiles.id 
            FROM profiles 
            WHERE profiles.role = 'admin'
          )
        );
      `
    })

    await supabase.rpc('exec_sql', {
      sql: `
        CREATE POLICY "Admin Upload" ON storage.objects
        FOR INSERT WITH CHECK (
          bucket_id = 'product-images' AND 
          auth.uid() IN (
            SELECT profiles.id 
            FROM profiles 
            WHERE profiles.role = 'admin'
          )
        );
      `
    })

    // Custom Orders policies
    await supabase.rpc('exec_sql', {
      sql: `
        CREATE POLICY "Authenticated users can upload" ON storage.objects
        FOR INSERT WITH CHECK (
          bucket_id = 'custom-orders' AND 
          auth.role() = 'authenticated'
        );
      `
    })

    await supabase.rpc('exec_sql', {
      sql: `
        CREATE POLICY "Custom Orders Public Access" ON storage.objects
        FOR SELECT USING (bucket_id = 'custom-orders');
      `
    })

    await supabase.rpc('exec_sql', {
      sql: `
        CREATE POLICY "Custom Orders User Delete" ON storage.objects
        FOR DELETE USING (
          bucket_id = 'custom-orders' AND 
          auth.uid() = owner
        );
      `
    })

    await supabase.rpc('exec_sql', {
      sql: `
        CREATE POLICY "Custom Orders User Update" ON storage.objects
        FOR UPDATE USING (
          bucket_id = 'custom-orders' AND 
          auth.uid() = owner
        ) WITH CHECK (
          bucket_id = 'custom-orders' AND 
          auth.uid() = owner
        );
      `
    })

    await supabase.rpc('exec_sql', {
      sql: `
        CREATE POLICY "Custom Orders User Upload" ON storage.objects
        FOR INSERT WITH CHECK (
          bucket_id = 'custom-orders' AND 
          auth.role() = 'authenticated'
        );
      `
    })

    await supabase.rpc('exec_sql', {
      sql: `
        CREATE POLICY "Public Access" ON storage.objects
        FOR SELECT USING (bucket_id = 'custom-orders');
      `
    })

    await supabase.rpc('exec_sql', {
      sql: `
        CREATE POLICY "Users can delete own uploads" ON storage.objects
        FOR DELETE USING (
          bucket_id = 'custom-orders' AND 
          auth.uid() = owner
        );
      `
    })

    await supabase.rpc('exec_sql', {
      sql: `
        CREATE POLICY "Users can update own uploads" ON storage.objects
        FOR UPDATE USING (
          bucket_id = 'custom-orders' AND 
          auth.uid() = owner
        ) WITH CHECK (
          bucket_id = 'custom-orders' AND 
          auth.uid() = owner
        );
      `
    })

    console.log('All storage policies created successfully!')
  } catch (error) {
    console.error('Error creating policies:', error)
  }
}

createStoragePolicies() 