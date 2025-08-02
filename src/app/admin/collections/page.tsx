import { createClient } from '@/lib/supabase/server'
import CollectionsProvider from '@/components/admin/CollectionsProvider'
import AdminCollectionsContent from '@/components/admin/AdminCollectionsContent'

// Disable caching for this page to ensure fresh data
export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function AdminCollectionsPage() {
  const supabase = await createClient()
  
  // Get collections with product count - force fresh data
  const { data: collections, error } = await supabase
    .from('collections')
    .select(`
      id,
      name,
      slug,
      description,
      image_url,
      is_active,
      is_featured,
      sort_order,
      product_collections (count)
    `)
    .order('sort_order', { ascending: true })

  if (error) {
    console.error('Error fetching collections:', error)
  }

  return (
    <CollectionsProvider initialCollections={collections || []}>
      <AdminCollectionsContent />
    </CollectionsProvider>
  )
} 