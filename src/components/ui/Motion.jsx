"use client";

import { forwardRef } from 'react';

const cssVariants = {
  fade: 'animate-fade-in',
  'slide-up': 'animate-in fade-in slide-in-from-bottom-4',
  'slide-down': 'animate-slide-down',
  'slide-left': 'animate-slide-left',
  'slide-right': 'animate-slide-right',
  scale: 'animate-in fade-in zoom-in',
  none: '',
};

const MotionDiv = forwardRef(function MotionDiv(
  {
    children,
    variant = 'fade',
    delay = 0,
    duration,
    once = false,
    className = '',
    style,
    ...props
  },
  ref
) {
  const animClass = once || variant === 'none' ? '' : (cssVariants[variant] || 'animate-fade-in');
  const mergedStyle = {
    ...(delay > 0 ? { animationDelay: `${Math.min(delay, 240)}ms` } : {}),
    ...(duration ? { animationDuration: `${duration}ms` } : {}),
    ...style,
  };

  return (
    <div
      ref={ref}
      className={`${animClass} ${className}`.trim()}
      style={Object.keys(mergedStyle).length > 0 ? mergedStyle : undefined}
      {...props}
    >
      {children}
    </div>
  );
});

MotionDiv.displayName = 'MotionDiv';

const MotionSpan = forwardRef(function MotionSpan(
  { variant = 'fade', delay = 0, duration, className = '', style, children, ...props },
  ref
) {
  const animClass = variant === 'none' ? '' : (cssVariants[variant] || 'animate-fade-in');
  const mergedStyle = {
    ...(delay > 0 ? { animationDelay: `${Math.min(delay, 200)}ms` } : {}),
    ...(duration ? { animationDuration: `${duration}ms` } : {}),
    ...style,
  };

  return (
    <span
      ref={ref}
      className={`${animClass} ${className}`.trim()}
      style={Object.keys(mergedStyle).length > 0 ? mergedStyle : undefined}
      {...props}
    >
      {children}
    </span>
  );
});

MotionSpan.displayName = 'MotionSpan';

const MotionButton = forwardRef(function MotionButton(
  {
    className = '',
    children,
    disabled,
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      disabled={disabled}
      className={`transition-[transform,opacity,background-color,border-color,box-shadow] duration-150 ease-out active:scale-[0.97] disabled:active:scale-100 ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
});

MotionButton.displayName = 'MotionButton';

const MotionCard = forwardRef(function MotionCard(
  { className = '', children, ...props },
  ref
) {
  return (
    <div
      ref={ref}
      className={`transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-0.5 ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
});

MotionCard.displayName = 'MotionCard';

export { MotionDiv, MotionSpan, MotionButton, MotionCard };
export default MotionDiv;
