import { createClient } from '@/lib/supabase/server'
import ProductFormWithVariants from '@/components/admin/ProductFormWithVariants'

export default async function NewProductPage() {
  const supabase = await createClient()

  // Get all categories for the form
  const { data: categories } = await supabase
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('name')

  // Get all collections for the form  
  const { data: collections } = await supabase
    .from('collections')
    .select('*')
    .eq('is_active', true)
    .order('name')

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#6A41A1]">Add New Product</h1>
        <p className="text-[#4F4032]/80 mt-1">Create a new product with variants and accurate stock tracking</p>
      </div>

      <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg p-8">
        <ProductFormWithVariants 
          categories={categories || []} 
          collections={collections || []}
        />
      </div>
    </div>
  )
} 