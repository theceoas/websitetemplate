import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import CollectionForm from '@/components/admin/CollectionForm'
import { Collection } from '@/types/product'

interface EditCollectionPageProps {
  params: Promise<{ id: string }>
}

export default async function EditCollectionPage({ params }: EditCollectionPageProps) {
  const { id } = await params
  const supabase = await createClient()

  // Get the collection data
  const { data: collection, error } = await supabase
    .from('collections')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !collection) {
    notFound()
  }

  return <CollectionForm collection={collection as Collection} isEditing={true} />
} 