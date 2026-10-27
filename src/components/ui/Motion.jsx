"use client";

import { motion, AnimatePresence, LazyMotion, m } from 'framer-motion';
import { forwardRef } from 'react';

const variants = {
  fade: {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { type: 'tween', ease: 'easeOut' } },
    exit: { opacity: 0, transition: { type: 'tween', ease: 'easeIn' } },
  },
  'slide-up': {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100, damping: 15 } },
    exit: { opacity: 0, y: -10, transition: { type: 'tween', ease: 'easeIn' } },
  },
  'slide-down': {
    hidden: { opacity: 0, y: -10 },
    visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100, damping: 15 } },
    exit: { opacity: 0, y: 10, transition: { type: 'tween', ease: 'easeIn' } },
  },
  'slide-left': {
    hidden: { opacity: 0, x: 20 },
    visible: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 100, damping: 15 } },
    exit: { opacity: 0, x: -20, transition: { type: 'tween', ease: 'easeIn' } },
  },
  'slide-right': {
    hidden: { opacity: 0, x: -20 },
    visible: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 100, damping: 15 } },
    exit: { opacity: 0, x: 20, transition: { type: 'tween', ease: 'easeIn' } },
  },
  scale: {
    hidden: { opacity: 0, scale: 0.9 },
    visible: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 200, damping: 20 } },
    exit: { opacity: 0, scale: 0.95, transition: { type: 'tween', ease: 'easeIn' } },
  },
  flip: {
    hidden: { opacity: 0, rotateY: 90, scale: 0.9 },
    visible: { opacity: 1, rotateY: 0, scale: 1, transition: { type: 'spring', stiffness: 100, damping: 15 } },
    exit: { opacity: 0, rotateY: -90, scale: 0.9, transition: { type: 'tween', ease: 'easeIn' } },
  },
  none: {
    hidden: { opacity: 1 },
    visible: { opacity: 1 },
    exit: { opacity: 1 },
  },
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.1,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      staggerChildren: 0.03,
      staggerDirection: -1,
    },
  },
};

const MotionDiv = forwardRef(function MotionDiv(
  { 
    children, 
    variant = 'fade', 
    delay = 0, 
    duration = 300,
    once = false,
    stagger = 0,
    className = '',
    ...props 
  }, ref) {
    const animationVariants = stagger > 0 
      ? containerVariants 
      : variants[variant];

    const childVariants = stagger > 0
      ? {
          hidden: { opacity: 0, y: 10 },
          visible: { 
            opacity: 1, 
            y: 0, 
            transition: { 
              type: 'spring', 
              stiffness: 100, 
              damping: 15,
              delay: 0,
            } 
          },
        }
      : undefined;

    return (
      <motion.div
        ref={ref}
        className={className}
        initial={once ? undefined : 'hidden'}
        animate="visible"
        exit="exit"
        variants={animationVariants}
        transition={{ 
          duration: duration / 1000, 
          delay: delay / 1000,
          ease: 'easeOut',
        }}
        {...props}
      >
        {stagger > 0 && Array.isArray(children) ? (
          children.map((child, index) => (
            <motion.div key={index} variants={childVariants} style={{ transitionDelay: `${index * stagger}ms` }}>
              {child}
            </motion.div>
          ))
        ) : (
          children
        )}
      </motion.div>
    );
  }
);

MotionDiv.displayName = 'MotionDiv';

const MotionSpan = forwardRef(function MotionSpan(
  { variant = 'fade', delay = 0, duration = 200, className = '', children, ...props }, ref
) {
    return (
      <motion.span
        ref={ref}
        className={className}
        initial="hidden"
        animate="visible"
        exit="exit"
        variants={variants[variant]}
        transition={{ duration: duration / 1000, delay: delay / 1000, ease: 'easeOut' }}
        {...props}
      >
        {children}
      </motion.span>
    );
  }
);

MotionSpan.displayName = 'MotionSpan';

const MotionButton = forwardRef(function MotionButton(
  { 
    variant = 'scale', 
    tapScale = 0.97, 
    hoverScale = 1.02,
    className = '', 
    children, 
    disabled,
    ...props 
  }, ref) {
    return (
      <motion.button
        ref={ref}
        className={className}
        disabled={disabled}
        whileHover={disabled ? undefined : { scale: hoverScale, transition: { type: 'spring', stiffness: 400, damping: 17 } }}
        whileTap={disabled ? undefined : { scale: tapScale, transition: { type: 'spring', stiffness: 400, damping: 17 } }}
        initial={variant !== 'none' ? 'hidden' : undefined}
        animate="visible"
        exit="exit"
        variants={variants[variant]}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        {...props}
      >
        {children}
      </motion.button>
    );
  }
);

MotionButton.displayName = 'MotionButton';

const MotionCard = forwardRef(function MotionCard(
  { 
    variant = 'hover', 
    hoverScale = 1.02, 
    hoverY = -4,
    className = '', 
    children, 
    ...props 
  }, ref) {
    const hoverVariants = {
      hover: { scale: hoverScale, y: hoverY, transition: { type: 'spring', stiffness: 300, damping: 20 }, boxShadow: '0 20px 40px -10px rgba(0,0,0,0.15)' },
      press: { scale: 0.98, transition: { type: 'spring', stiffness: 400, damping: 17 } },
      drag: { scale: 1.02, y: -8, rotate: 0, transition: { type: 'spring', stiffness: 300, damping: 20 } },
    };

    return (
      <motion.div
        ref={ref}
        className={className}
        whileHover={variant === 'hover' ? hoverVariants.hover : variant === 'drag' ? hoverVariants.drag : undefined}
        whileTap={variant === 'press' ? hoverVariants.press : undefined}
        drag={variant === 'drag'}
        dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
        dragElastic={0.2}
        {...props}
      >
        {children}
      </motion.div>
    );
  }
);

MotionCard.displayName = 'MotionCard';

// Export components
export { MotionDiv, MotionSpan, MotionButton, MotionCard, AnimatePresence, LazyMotion, m, motion };
export default {
  Div: MotionDiv,
  Span: MotionSpan,
  Button: MotionButton,
  Card: MotionCard,
  AnimatePresence,
};
