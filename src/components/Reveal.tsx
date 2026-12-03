import { motion } from "framer-motion";
import type { ReactNode } from "react";

/**
 * Fade-up once as the wrapper enters the viewport. Decorative only: the parent
 * tree wraps the app in `<MotionConfig reducedMotion="user">`, so motion-sensitive
 * visitors get the content in place.
 */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.5, delay, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}
