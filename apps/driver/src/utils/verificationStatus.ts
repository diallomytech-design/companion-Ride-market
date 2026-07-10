import type { VerificationStatus } from '../store/session.store';

export function computeVerificationStatus(
  verified: boolean,
  documents: { status: string }[] | null | undefined
): VerificationStatus {
  if (verified) return 'verified';
  if (documents?.some((d) => d.status === 'rejected')) return 'rejected';
  return 'documents_pending';
}
