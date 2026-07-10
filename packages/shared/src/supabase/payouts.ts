import { supabase } from './client';
import { extractFunctionErrorMessage } from './functionError';
import type { PayoutStatusResponse } from './types';

export const getPayoutStatus = async () => {
  try {
    const { data, error: fnError } = await supabase.functions.invoke('get-payout-status');
    if (fnError) {
      const message = await extractFunctionErrorMessage(fnError, 'errors.loadPayoutStatus');
      throw new Error(message);
    }
    return { data: data?.data as PayoutStatusResponse, error: null };
  } catch (error) {
    console.error('Get payout status error:', error);
    return { data: null, error };
  }
};

export const startPayoutOnboarding = async () => {
  try {
    const { data, error: fnError } = await supabase.functions.invoke('connect-onboarding-link');
    if (fnError) {
      const message = await extractFunctionErrorMessage(fnError, 'errors.startPayoutOnboarding');
      throw new Error(message);
    }
    return { data: data?.data as { url: string }, error: null };
  } catch (error) {
    console.error('Start payout onboarding error:', error);
    return { data: null, error };
  }
};

export const requestPayout = async () => {
  try {
    const { data, error: fnError } = await supabase.functions.invoke('create-payout');
    if (fnError) {
      const message = await extractFunctionErrorMessage(fnError, 'errors.cashoutFailed');
      throw new Error(message);
    }
    return { data: data?.data, error: null };
  } catch (error) {
    console.error('Request payout error:', error);
    return { data: null, error };
  }
};
