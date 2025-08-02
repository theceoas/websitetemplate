import { supabase } from './client'

export async function validateUserSession() {
  try {
    // Get the current session
    const { data: { session }, error: sessionError } = await supabase.auth.getSession()
    
    if (sessionError || !session?.user) {
      return { isValid: false, user: null, profile: null, error: 'No session found', errorType: 'NO_SESSION' }
    }

    // Verify the user still exists in the database by making an authenticated request
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError) {
      // If we get an error, the user might have been deleted from auth
      console.log('User auth error:', userError.message)
      await supabase.auth.signOut()
      return { isValid: false, user: null, profile: null, error: userError.message, errorType: 'AUTH_ERROR' }
    }

    if (!user) {
      // No user found, clear session
      await supabase.auth.signOut()
      return { isValid: false, user: null, profile: null, error: 'User not found in auth', errorType: 'USER_NOT_FOUND' }
    }

    // Additional check: try to access the user's profile to ensure they exist in our system
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, role, email, full_name')
      .eq('id', user.id)
      .single()

    if (profileError) {
      if (profileError.code === 'PGRST116') {
        // Profile doesn't exist - user was deleted from our system
        console.log('User profile not found - user was deleted from system')
        await supabase.auth.signOut()
        return { isValid: false, user: null, profile: null, error: 'User profile not found', errorType: 'PROFILE_DELETED' }
      } else {
        // Other database error
        console.error('Profile query error:', profileError)
        return { isValid: false, user: null, profile: null, error: profileError.message, errorType: 'DATABASE_ERROR' }
      }
    }

    return { isValid: true, user, profile, error: null, errorType: null }
  } catch (error) {
    console.error('Error validating user session:', error)
    // On any error, clear the session to be safe
    await supabase.auth.signOut()
    return { isValid: false, user: null, profile: null, error: 'Validation failed', errorType: 'UNKNOWN_ERROR' }
  }
}

export async function ensureValidSession() {
  const validation = await validateUserSession()
  
  if (!validation.isValid) {
    // Force sign out and redirect if needed
    await supabase.auth.signOut()
    if (typeof window !== 'undefined') {
      window.location.href = '/auth/login'
    }
    return null
  }
  
  return validation.user
} 