# 📁 Supabase Storage Setup Guide

## 🚨 **Important: Dashboard Setup Required**

The storage buckets must be created through the **Supabase Dashboard**, not SQL. This is because storage policies require special permissions that aren't available through SQL queries.

## 📋 **Step-by-Step Setup**

### **Step 1: Create Storage Bucket**

1. **Open your Supabase Dashboard**
   - Go to [app.supabase.com](https://app.supabase.com)
   - Select your Bedz&Buttonz project

2. **Navigate to Storage**
   - Click **Storage** in the left sidebar
   - Click **Buckets** tab

3. **Create New Bucket**
   - Click **+ New bucket**
   - **Name**: `product-images`
   - **Public bucket**: ✅ **Enabled** (allows public access to images)
   - **File size limit**: `50 MB`
   - **Allowed MIME types**: 
     ```
     image/jpeg
     image/png  
     image/webp
     image/gif
     image/jpg
     ```

### **Step 2: Set Up Security Policies**

1. **Go to Storage Policies**
   - Click **Policies** tab in Storage section
   - Find the `product-images` bucket

2. **Create Policy for SELECT (viewing images)**
   - Click **New Policy**
   - **Policy name**: `Public can view product images`
   - **Allowed operation**: `SELECT`
   - **Target role**: `public` (allows everyone to view)
   - **Policy definition**: 
     ```sql
     bucket_id = 'product-images'
     ```

3. **Create Policy for INSERT (uploading images)**
   - Click **New Policy**
   - **Policy name**: `Authenticated users can upload`
   - **Allowed operation**: `INSERT`
   - **Target role**: `authenticated`
   - **Policy definition**:
     ```sql
     bucket_id = 'product-images' AND auth.role() = 'authenticated'
     ```

4. **Create Policy for UPDATE (modifying images)**
   - Click **New Policy**
   - **Policy name**: `Authenticated users can update`
   - **Allowed operation**: `UPDATE`
   - **Target role**: `authenticated`
   - **Policy definition**:
     ```sql
     bucket_id = 'product-images' AND auth.role() = 'authenticated'
     ```

5. **Create Policy for DELETE (removing images)**
   - Click **New Policy**
   - **Policy name**: `Authenticated users can delete`
   - **Allowed operation**: `DELETE`
   - **Target role**: `authenticated`
   - **Policy definition**:
     ```sql
     bucket_id = 'product-images' AND auth.role() = 'authenticated'
     ```

### **Step 3: Test the Setup**

1. **Go to your admin panel**: `/admin/products/new`
2. **Try uploading an image**
3. **If successful**: Images will be stored in Supabase Storage
4. **If failed**: Check the browser console for error messages

## 🔧 **Alternative: Test Without Images**

If you want to test the variant system immediately without setting up storage:

1. **Skip image upload** - just fill in product details
2. **Focus on variants** - the main enhancement is variant management
3. **Add images later** once storage is configured

The ProductForm has been modified to work without images, so you can test all the variant functionality right away!

## ✅ **Verification**

Once storage is set up, you should see:

- ✅ **Bucket exists**: `product-images` appears in Storage > Buckets
- ✅ **Policies configured**: 4 policies visible in Storage > Policies
- ✅ **Upload works**: Images upload successfully from admin panel
- ✅ **Public access**: Image URLs work in browser without authentication

## 🚀 **Quick Start Without Storage**

You can start using the enhanced product system immediately:

1. Go to `/admin/products/new`
2. Fill in basic product information
3. ☑️ Enable "This product has multiple variations"
4. Add variants with different sizes/colors/stock
5. **Skip image upload for now**
6. Save and test the variant system!

The image upload can be configured later while you explore the powerful variant management features.

## 🛠️ **Troubleshooting**

| Issue | Solution |
|-------|----------|
| "Bucket not found" | Create bucket via dashboard |
| "Permission denied" | Check RLS policies |
| "File too large" | Increase bucket size limit |
| Upload fails | Check authentication status |
| Images not public | Enable public bucket setting |

## 📞 **Need Help?**

The storage setup is a one-time configuration. Once done, all image uploads will work seamlessly. Focus on testing the variant management system first - that's the main improvement! 🎉 