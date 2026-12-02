// Counselling Button API (variant / size / isLoading / icons) rendered with
// ShikshaSarthi's shadcn Button so counselling screens match the rest of the app.
import React, { ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { Button as UiButton } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'gradient' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANTS = {
  primary: 'default',
  gradient: 'default',
  secondary: 'secondary',
  outline: 'outline',
  ghost: 'ghost',
  danger: 'destructive',
} as const;

const SIZES = { sm: 'sm', md: 'default', lg: 'lg' } as const;

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  return (
    <UiButton
      variant={VARIANTS[variant]}
      size={SIZES[size]}
      disabled={disabled || isLoading}
      className={cn('gap-2', variant === 'gradient' && 'bg-edu-blue hover:bg-blue-700', className)}
      {...props}
    >
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : leftIcon}
      <span>{children}</span>
      {!isLoading && rightIcon}
    </UiButton>
  );
}
