import CategoryForm from '@/components/admin/CategoryForm'

export default function NewCategoryPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#6A41A1]">Add New Category</h1>
        <p className="text-[#4F4032]/80 mt-1">Create a new category to organize your products</p>
      </div>

      <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg p-8">
        <CategoryForm />
      </div>
    </div>
  )
} 