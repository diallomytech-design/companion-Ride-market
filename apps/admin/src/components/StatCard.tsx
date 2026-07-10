'use client';

import * as React from 'react';
import Link from 'next/link';
import { AreaChart, Area, ResponsiveContainer } from 'recharts';
import { ArrowUpRight, ArrowDownRight, type LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export type StatCardColor = 'indigo' | 'teal' | 'purple' | 'amber' | 'rose' | 'blue' | 'pink' | 'red' | 'green';

const colorClasses: Record<StatCardColor, { bg: string; text: string; stroke: string; fill: string }> = {
  indigo: { bg: 'bg-indigo-500/10', text: 'text-indigo-500', stroke: '#6366f1', fill: '#6366f1' },
  teal: { bg: 'bg-teal-500/10', text: 'text-teal-500', stroke: '#14b8a6', fill: '#14b8a6' },
  purple: { bg: 'bg-purple-500/10', text: 'text-purple-500', stroke: '#a855f7', fill: '#a855f7' },
  amber: { bg: 'bg-amber-500/10', text: 'text-amber-500', stroke: '#f59e0b', fill: '#f59e0b' },
  rose: { bg: 'bg-rose-500/10', text: 'text-rose-500', stroke: '#f43f5e', fill: '#f43f5e' },
  blue: { bg: 'bg-blue-500/10', text: 'text-blue-500', stroke: '#3b82f6', fill: '#3b82f6' },
  pink: { bg: 'bg-pink-500/10', text: 'text-pink-500', stroke: '#ec4899', fill: '#ec4899' },
  red: { bg: 'bg-red-500/10', text: 'text-red-500', stroke: '#ef4444', fill: '#ef4444' },
  green: { bg: 'bg-green-500/10', text: 'text-green-500', stroke: '#22c55e', fill: '#22c55e' },
};

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  delta?: number;
  color?: StatCardColor;
  sparkline?: number[];
  href?: string;
}

export function StatCard({ icon: Icon, label, value, delta, color = 'indigo', sparkline, href }: StatCardProps) {
  const colors = colorClasses[color];
  const isPositive = (delta ?? 0) >= 0;
  const data = (sparkline && sparkline.length > 1 ? sparkline : [0, 0]).map((v, i) => ({ i, v }));

  const card = (
    <Card className={cn('p-5', href && 'cursor-pointer transition-shadow hover:shadow-md')}>
      <div className="flex items-start justify-between">
        <div className={cn('flex h-11 w-11 items-center justify-center rounded-xl', colors.bg)}>
          <Icon className={cn('h-5 w-5', colors.text)} />
        </div>
        {typeof delta === 'number' ? (
          <div
            className={cn(
              'flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold',
              isPositive ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'
            )}
          >
            {isPositive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {Math.abs(delta).toFixed(1)}%
          </div>
        ) : null}
      </div>
      <div className="mt-4 text-2xl font-bold text-foreground">{value}</div>
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="mt-3 h-10">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={`spark-${label.replace(/\s+/g, '')}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={colors.fill} stopOpacity={0.3} />
                <stop offset="100%" stopColor={colors.fill} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="v"
              stroke={colors.stroke}
              strokeWidth={2}
              fill={`url(#spark-${label.replace(/\s+/g, '')})`}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );

  if (href) {
    return (
      <Link href={href} className="block">
        {card}
      </Link>
    );
  }

  return card;
}
