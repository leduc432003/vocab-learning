"use client";

import { memo } from 'react';

const Skeleton = memo(function Skeleton({ 
  className = '', 
  variant = 'text', 
  width = '100%', 
  height, 
  count = 1,
  animation = 'shimmer'
}) {
  const baseClasses = 'rounded bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 dark:from-gray-700 dark:via-gray-800 dark:to-gray-700 bg-[length:200%_100%]';
  const animationClasses = animation === 'shimmer' ? 'animate-shimmer' : animation === 'pulse' ? 'animate-pulse-soft' : '';
  
  const variants = {
    text: 'h-4',
    title: 'h-6 w-3/4',
    heading: 'h-8 w-1/2',
    avatar: 'rounded-full',
    card: 'rounded-2xl',
    button: 'h-10 rounded-xl',
    input: 'h-10 rounded-xl',
    image: 'rounded-xl',
    circle: 'rounded-full',
    square: 'rounded-lg',
  };

  const items = Array.from({ length: count }, (_, i) => (
    <div
      key={i}
      className={`${baseClasses} ${variants[variant]} ${animationClasses} ${className}`}
      style={{ width, height: height || (variant === 'avatar' ? width : undefined) }}
    />
  ));

  if (count === 1) return items[0];
  
  return (
    <div className="space-y-3" role="status" aria-label="Loading content">
      {items}
    </div>
  );
});

Skeleton.displayName = 'Skeleton';

export const SkeletonText = ({ lines = 3, ...props }) => (
  <Skeleton variant="text" count={lines} {...props} />
);

export const SkeletonCard = ({ ...props }) => (
  <div className="card-base p-6 space-y-4" {...props}>
    <Skeleton variant="title" width="40%" />
    <SkeletonText lines={3} />
    <Skeleton variant="button" width="30%" />
  </div>
);

export const SkeletonVocabCard = ({ ...props }) => (
  <div className="h-[340px] md:h-[400px]" {...props}>
    <div className="h-full glass-effect rounded-[2rem] md:rounded-[2.5rem] flex flex-col p-6 md:p-8">
      <div className="flex justify-between items-start mb-4">
        <Skeleton variant="button" width="64px" height="22px" className="rounded-full" />
        <Skeleton variant="circle" width="24px" height="24px" />
      </div>
      <div className="flex-1 flex flex-col items-center justify-center text-center space-y-3">
        <Skeleton variant="image" className="w-20 h-20 md:w-28 md:h-28 rounded-2xl" />
        <Skeleton variant="heading" width="55%" />
        <Skeleton variant="text" width="35%" />
      </div>
      <div className="flex justify-center gap-3 mt-4">
        <Skeleton variant="circle" width="36px" height="36px" />
        <Skeleton variant="circle" width="36px" height="36px" />
      </div>
    </div>
  </div>
);

export default Skeleton;
