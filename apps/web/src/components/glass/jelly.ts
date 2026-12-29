import type { Transition } from "motion/react";

export const JELLY_SPRING: Transition = {
  type: "spring",
  stiffness: 460,
  damping: 16,
  mass: 0.72,
};

export const JELLY_GENTLE: Transition = {
  type: "spring",
  stiffness: 320,
  damping: 20,
  mass: 0.85,
};

export const JELLY_POP: Transition = {
  type: "spring",
  stiffness: 480,
  damping: 18,
  mass: 0.68,
};

export const JELLY_TAB_SLIDE: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 26,
  mass: 0.75,
};

export const NAV_LENS_SPRING: Transition = {
  type: "spring",
  stiffness: 440,
  damping: 34,
};

export const jellyButtonMotion = {
  whileHover: { scale: 1.028, y: -1.5 },
  whileTap: { scaleX: 1.07, scaleY: 0.9, y: 1.5 },
};

export const jellyPillMotion = {
  whileHover: { scale: 1.045, y: -1 },
  whileTap: { scaleX: 1.08, scaleY: 0.88, y: 1 },
};

export const jellyTileMotion = {
  whileHover: { scale: 1.012, y: -1 },
  whileTap: { scaleX: 1.02, scaleY: 0.975, y: 0.5 },
};
