import React from 'react';
import { cn } from '../../lib/utils';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export const GlassCard: React.FC<GlassCardProps> = ({ children, className, ...props }) => {
  return (
    <div className={cn("glass rounded-3xl p-6 md:p-8 card-shadow", className)} {...props}>
      {children}
    </div>
  );
};
