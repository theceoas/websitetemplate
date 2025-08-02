'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface CartItem {
  id: string
  product_id: string
  title: string
  slug: string
  price: number
  quantity: number
  featured_image?: string
  sku: string
  inventory_quantity: number
}

interface CartStore {
  items: CartItem[]
  isOpen: boolean
  addItem: (item: Omit<CartItem, 'id'>) => void
  removeItem: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  clearCart: () => void
  openCart: () => void
  closeCart: () => void
  getTotalItems: () => number
  getSubtotal: () => number
  getTaxAmount: () => number
  refreshInventory: () => Promise<void>
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,

      addItem: (item) => {
        const items = get().items
        const existingItem = items.find((i) => i.product_id === item.product_id)

        if (existingItem) {
          // Update quantity if item already exists
          set({
            items: items.map((i) =>
              i.product_id === item.product_id
                ? { ...i, quantity: Math.min(i.quantity + item.quantity, i.inventory_quantity) }
                : i
            ),
          })
        } else {
          // Add new item
          const newItem: CartItem = {
            ...item,
            id: `${item.product_id}-${Date.now()}`,
          }
          set({ items: [...items, newItem] })
        }
      },

      removeItem: (productId) => {
        set({ items: get().items.filter((item) => item.product_id !== productId) })
      },

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId)
          return
        }

        set({
          items: get().items.map((item) =>
            item.product_id === productId
              ? { ...item, quantity: Math.min(quantity, item.inventory_quantity) }
              : item
          ),
        })
      },

      clearCart: () => {
        set({ items: [] })
      },

      openCart: () => {
        set({ isOpen: true })
      },

      closeCart: () => {
        set({ isOpen: false })
      },

      getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0)
      },

      getSubtotal: () => {
        return get().items.reduce((total, item) => total + (item.price * item.quantity), 0)
      },

      getTaxAmount: () => {
        const subtotal = get().getSubtotal()
        return Math.round(subtotal * 0.075) // 7.5% tax
      },

      refreshInventory: async () => {
        const items = get().items
        if (items.length === 0) return

        try {
          // Get current inventory for all products in cart
          const productIds = items.map(item => item.product_id)
          const response = await fetch('/api/products/inventory', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ product_ids: productIds })
          })

          if (!response.ok) return

          const inventoryData = await response.json()
          
          set({
            items: items.map(item => {
              const currentInventory = inventoryData[item.product_id]
              if (currentInventory !== undefined) {
                return {
                  ...item,
                  inventory_quantity: currentInventory,
                  // Reduce quantity if it exceeds current inventory
                  quantity: Math.min(item.quantity, currentInventory)
                }
              }
              return item
            }).filter(item => item.inventory_quantity > 0) // Remove out of stock items
          })
        } catch (error) {
          console.error('Failed to refresh cart inventory:', error)
        }
      },
    }),
    {
      name: 'cart-store',
      partialize: (state) => ({ items: state.items }),
    }
  )
) 