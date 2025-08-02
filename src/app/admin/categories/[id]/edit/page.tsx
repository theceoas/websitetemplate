import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import CategoryForm from '@/components/admin/CategoryForm'

interface EditCategoryPageProps {
  params: {
    id: string
  }
}

export default async function EditCategoryPage({ params }: EditCategoryPageProps) {
  const supabase = await createClient()

  // Get the category
  const { data: category, error } = await supabase
    .from('categories')
    .select('*')
    .eq('id', params.id)
    .single()

  if (error || !category) {
    notFound()
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#6A41A1]">Edit Category</h1>
        <p className="text-[#4F4032]/80 mt-1">Update category details</p>
      </div>

      <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg p-8">
        <CategoryForm category={category} />
      </div>
    </div>
  )
} 