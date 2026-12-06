import React from 'react';
import { getInitials } from '../utils/studyHelpers';

interface UserAvatarProps {
  name: string;
  avatarUrl?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  sm: 'w-7 h-7 text-[11px]',
  md: 'w-12 h-12 text-[15px]',
  lg: 'w-16 h-16 text-[18px]',
};

export function UserAvatar({
  name,
  avatarUrl,
  size = 'sm',
  className = '',
}: UserAvatarProps) {
  const sizeClass = SIZE_CLASSES[size];

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name || 'Profile'}
        className={`${sizeClass} rounded-full object-cover border border-[var(--border-hairline)] shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name || 'Profile'}
      className={`${sizeClass} rounded-full bg-[var(--accent-lavender-soft)] text-[var(--accent-lavender)] border border-[var(--border-hairline)] font-display font-semibold flex items-center justify-center shrink-0 select-none ${className}`}
    >
      {getInitials(name)}
    </div>
  );
}
