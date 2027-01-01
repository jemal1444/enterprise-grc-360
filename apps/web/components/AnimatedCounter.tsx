"use client";

import { useEffect, useState } from "react";
import { useMotionValue, useReducedMotion, useSpring } from "motion/react";

interface AnimatedCounterProps {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}

export default function AnimatedCounter({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  className,
}: AnimatedCounterProps) {
  const safeTarget = Number.isFinite(value) ? value : 0;
  const shouldReduceMotion = useReducedMotion();
  const motionVal = useMotionValue(shouldReduceMotion ? safeTarget : 0);
  const springVal = useSpring(motionVal, {
    stiffness: 110,
    damping: 22,
    mass: 0.7,
  });
  const [displayValue, setDisplayValue] = useState<number>(
    shouldReduceMotion ? safeTarget : 0
  );

  useEffect(() => {
    if (shouldReduceMotion) {
      motionVal.set(safeTarget);
      setDisplayValue(safeTarget);
      return;
    }
    motionVal.set(safeTarget);
  }, [motionVal, safeTarget, shouldReduceMotion]);

  useEffect(() => {
    const unsubscribe = springVal.on("change", (latest) => {
      if (!Number.isFinite(latest)) return;
      const factor = 10 ** decimals;
      const rounded = Math.round(latest * factor) / factor;
      setDisplayValue(rounded);
    });
    return () => unsubscribe();
  }, [springVal, decimals]);

  const formatted =
    decimals > 0
      ? displayValue.toLocaleString(undefined, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : Math.round(displayValue).toLocaleString();

  return (
    <span className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
