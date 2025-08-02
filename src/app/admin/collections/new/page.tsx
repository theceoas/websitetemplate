import CollectionForm from '@/components/admin/CollectionForm'
import TestCollectionBasic from '@/components/admin/TestCollectionBasic'
import SimpleCollectionTest from '@/components/admin/SimpleCollectionTest'
import BasicSupabaseTest from '@/components/admin/BasicSupabaseTest'
import SimpleJSTest from '@/components/admin/SimpleJSTest'

export default function NewCollectionPage() {
  return (
    <div className="space-y-8">
      {/* JavaScript & React functionality test */}
      <SimpleJSTest />
      
      <hr className="border-gray-300" />
      
      {/* Basic Supabase diagnostics */}
      <BasicSupabaseTest />
      
      <hr className="border-gray-300" />
      
      {/* New debug component with better guidance */}
      <SimpleCollectionTest />
      
      <hr className="border-gray-300" />
      
      {/* Test component to debug the issue */}
      <TestCollectionBasic />
      
      <hr className="border-gray-300" />
      
      {/* Original form */}
      <CollectionForm />
    </div>
  )
} 