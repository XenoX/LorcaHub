import { useState } from 'react';

interface AvatarProps {
  src?: string | null;
  alt?: string;
  username?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeClasses = {
  sm: 'w-8 h-8 text-sm',
  md: 'w-10 h-10 text-base',
  lg: 'w-12 h-12 text-lg',
  xl: 'w-16 h-16 text-2xl',
};

// Generate a color based on the username
const getColorFromString = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colors = [
    'bg-red-500',
    'bg-blue-500',
    'bg-green-500',
    'bg-yellow-500',
    'bg-purple-500',
    'bg-pink-500',
    'bg-indigo-500',
    'bg-cyan-500',
    'bg-orange-500',
    'bg-teal-500',
  ];
  return colors[Math.abs(hash) % colors.length];
};

// Get the first letter for avatar, ignoring bracket tags like [TEST]
const getFirstLetter = (name: string): string => {
  // Remove all [...] patterns and trim
  const withoutBrackets = name.replace(/\[[^\]]*\]/g, '').trim();

  if (withoutBrackets.length > 0) {
    // Use first letter after removing brackets
    return withoutBrackets.charAt(0).toUpperCase();
  }

  // If entire name is in brackets, get first letter inside the brackets
  const bracketMatch = name.match(/\[([^\]]+)\]/);
  if (bracketMatch && bracketMatch[1]) {
    return bracketMatch[1].charAt(0).toUpperCase();
  }

  // Fallback to first character
  return name.charAt(0).toUpperCase();
};

export function Avatar({ src, alt, username, size = 'md', className = '' }: AvatarProps) {
  const [imageError, setImageError] = useState(false);
  const displayName = alt || username || 'U';
  const firstLetter = getFirstLetter(displayName);
  const bgColor = getColorFromString(displayName);

  // Show fallback if no src or image failed to load
  if (!src || imageError) {
    return (
      <div
        className={`${sizeClasses[size]} rounded-full ${bgColor} flex items-center justify-center text-white font-bold ${className}`}
        aria-label={displayName}
      >
        {firstLetter}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={displayName}
      className={`${sizeClasses[size]} rounded-full object-cover ${className}`}
      onError={() => setImageError(true)}
    />
  );
}
