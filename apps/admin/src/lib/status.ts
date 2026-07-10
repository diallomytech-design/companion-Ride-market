export type BadgeVariant = 'default' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline';

const STATUS_MAP: Record<string, BadgeVariant> = {
  active: 'success',
  verified: 'success',
  approved: 'success',
  completed: 'success',
  captured: 'success',
  paid: 'success',
  accepted: 'success',
  available: 'default',
  resolved: 'success',
  open: 'default',
  pending: 'warning',
  requires_capture: 'warning',
  in_progress: 'default',
  on_trip: 'default',
  requested: 'default',
  flagged: 'warning',
  suspended: 'destructive',
  rejected: 'destructive',
  declined: 'destructive',
  cancelled: 'destructive',
  canceled: 'destructive',
  failed: 'destructive',
  closed: 'secondary',
  expired: 'secondary',
  paused: 'secondary',
  offline: 'secondary',
  refunded: 'secondary',
};

export function statusVariant(status: string): BadgeVariant {
  return STATUS_MAP[status?.toLowerCase()] || 'secondary';
}

export function statusLabel(status: string): string {
  return status
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
