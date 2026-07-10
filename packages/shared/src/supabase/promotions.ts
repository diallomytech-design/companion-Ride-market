import { supabase } from './client';
import { extractFunctionErrorMessage } from './functionError';

// Checkout-time preview of a promo code, before paying. The authoritative
// check happens again server-side inside create-payment-intent — this is
// just so the passenger can see the discount before the Payment Sheet opens.
export const validatePromoCode = async (code: string, ridePrice: number) => {
  try {
    const { data, error: fnError } = await supabase.functions.invoke('validate-promo-code', {
      body: { code, ridePrice },
    });
    if (fnError) {
      const message = await extractFunctionErrorMessage(fnError, 'errors.validatePromoCode');
      throw new Error(message);
    }
    return { data: data?.data, error: null };
  } catch (error) {
    console.error('Validate promo code error:', error);
    return { data: null, error };
  }
};

export const listActivePromotions = async () => {
  try {
    const { data, error } = await supabase.rpc('list_active_promotions');
    if (error) throw error;
    return { data, error: null };
  } catch (error) {
    console.error('List active promotions error:', error);
    return { data: null, error };
  }
};
