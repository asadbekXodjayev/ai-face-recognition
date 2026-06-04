import { useEffect } from "react";
import { animate, useMotionValue, useTransform, motion } from "framer-motion";

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  className?: string;
}

/** Smoothly counts up/down to `value` when it changes. */
export function AnimatedNumber({ value, decimals = 0, className }: AnimatedNumberProps) {
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => v.toFixed(decimals));

  useEffect(() => {
    const controls = animate(mv, value, {
      duration: 0.6,
      ease: "easeOut",
    });
    return controls.stop;
  }, [mv, value]);

  return <motion.span className={className}>{text}</motion.span>;
}
