import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = await createClient()

  try {
    const { data: collections, error } = await supabase
      .from('collections')
      .select(`
        id,
        name,
        slug,
        description,
        image_url,
        is_featured,
        is_active,
        sort_order
      `)
      .eq('is_active', true)
      .order('sort_order', { ascending: true })

    if (error) {
      console.error('Database error:', error)
      throw error
    }

    // Get product counts for each collection
    const collectionsWithCounts = await Promise.all(
      (collections || []).map(async (collection) => {
        const { count } = await supabase
          .from('product_collections')
          .select('*', { count: 'exact', head: true })
          .eq('collection_id', collection.id)
        
        return {
          ...collection,
          product_count: count || 0
        }
      })
    )

    return NextResponse.json({
      collections: collectionsWithCounts || [],
      total: collectionsWithCounts?.length || 0
    })

  } catch (error) {
    console.error('Error fetching collections:', error)
    return NextResponse.json({ 
      error: 'Failed to fetch collections',
      collections: [],
      total: 0
    }, { status: 500 })
  }
}

// Allow CORS
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
} 