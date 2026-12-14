"use client";

import { motion, useReducedMotion } from "framer-motion";

const EASE_CURVE = [0.22, 1, 0.36, 1];
const MAX_STAGGERED_CARDS = 5;

/**
 * Animates a home section/carousel block once on entry from bottom-to-top
 * with a gentle scale-in and subtle fade (never replays on scroll back).
 */
export function SectionReveal({
  children,
  className = "",
  delay = 0,
  yOffset = 22,
  initialScale = 0.97,
  initialOpacity = 0.2,
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: initialOpacity, y: yOffset, scale: initialScale }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{
        duration: 0.46,
        delay,
        ease: EASE_CURVE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Animates cards/items inside home carousels cleanly once with bounded stagger
 * so off-screen horizontal items are already settled when the user swipes.
 */
export function CardReveal({
  children,
  index = 0,
  className = "",
  baseDelay = 0,
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced || index >= MAX_STAGGERED_CARDS) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0.2, y: 18, scale: 0.95 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{
        duration: 0.42,
        delay: baseDelay + index * 0.05,
        ease: EASE_CURVE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
