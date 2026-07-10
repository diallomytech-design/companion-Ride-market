import { supabase } from './client';

export const signUp = async (email: string, password: string, firstName: string, lastName: string, phone: string) => {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      phone,
      options: {
        data: {
          first_name: firstName,
          last_name: lastName,
        },
      },
    });

    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('SignUp error:', error);
    return { data: null, error };
  }
};

export const signIn = async (email: string, password: string) => {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    // Restore session to Supabase client for authenticated storage/RLS operations
    if (data.session) {
      await supabase.auth.setSession(data.session);
      console.log('[AUTH] Session restored to Supabase client after signIn');
    }

    return { data, error: null };
  } catch (error) {
    console.error('SignIn error:', error);
    return { data: null, error };
  }
};

export const signOut = async () => {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    return { error: null };
  } catch (error) {
    console.error('SignOut error:', error);
    return { error };
  }
};

export const getCurrentUser = async () => {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    return { user, error: null };
  } catch (error) {
    console.error('Get current user error:', error);
    return { user: null, error };
  }
};

// Never a hard delete - the users row (and its trip/payment/message/review
// history, needed by the other party and admin audit) stays intact,
// anonymized in place, and the auth account is banned from signing in
// again. See supabase/functions/delete-account/index.ts for the full flow.
export const deleteAccount = async () => {
  try {
    const { data, error: fnError } = await supabase.functions.invoke('delete-account', { body: {} });
    if (fnError) throw fnError;
    if (data?.error) throw new Error(data.error);
    return { error: null };
  } catch (error) {
    console.error('Delete account error:', error);
    return { error };
  }
};
