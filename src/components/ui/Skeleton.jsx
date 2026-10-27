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
  <div className="group h-[340px] md:h-[400px] perspective-2000" {...props}>
    <div className="relative w-full h-full transition-transform duration-700 preserve-3d will-change-transform">
      <div className="absolute inset-0 backface-hidden">
        <div className="h-full glass-effect rounded-[2rem] md:rounded-[2.5rem] border border-gray-200 dark:border-white/10 flex flex-col p-6 md:p-8">
          <div className="flex justify-between items-start mb-4">
            <Skeleton variant="badge" width="auto" height="20px" className="px-2 py-1" />
            <Skeleton variant="circle" width="24px" height="24px" />
          </div>
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-3">
            <Skeleton variant="image" className="w-20 h-20 md:w-32 md:h-32" />
            <Skeleton variant="heading" width="60%" className="w-full" />
            <Skeleton variant="text" width="40%" className="w-full flex justify-center gap-2" />
          </div>
          <div className="flex justify-center gap-3 mt-4 opacity-0 group-hover:opacity-100 transition-opacity">
            <Skeleton variant="circle" width="36px" height="36px" />
            <Skeleton variant="circle" width="36px" height="36px" />
          </div>
        </div>
      </div>
      <div className="absolute inset-0 backface-hidden rotate-y-180">
        <div className="h-full bg-white dark:bg-[#0a0c16] rounded-[2rem] md:rounded-[2.5rem] flex flex-col p-6 md:p-8">
          <div className="flex justify-between items-center mb-4 border-b border-gray-100 dark:border-white/10 pb-3">
            <Skeleton variant="text" width="30%" height="12px" />
            <Skeleton variant="text" width="20%" height="12px" className="rounded-lg px-2 py-1" />
          </div>
          <div className="flex-1 overflow-y-auto space-y-3">
            <Skeleton variant="heading" width="80%" />
            <SkeletonText lines={2} />
            <div className="grid grid-cols-2 gap-2">
              <Skeleton variant="text" className="p-2 rounded-lg" />
              <Skeleton variant="text" className="p-2 rounded-lg" />
            </div>
            <Skeleton variant="text" className="p-2 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  </div>
);

export default Skeleton;
