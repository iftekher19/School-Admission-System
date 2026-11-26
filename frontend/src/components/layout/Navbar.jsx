import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { FaGraduationCap, FaClipboardList, FaGlobe } from "react-icons/fa";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
} from "motion/react";

import { useLanguage } from "../../app/LanguageContext";

/* -------------------------------------------------------------------------- */
/* Animation variants                                                         */
/* -------------------------------------------------------------------------- */

const spring = { type: "spring", stiffness: 260, damping: 26 };

const headerVariants = {
  hidden: { y: -24, opacity: 0 },
  show: {
    y: 0,
    opacity: 1,
    transition: { ...spring, staggerChildren: 0.08, delayChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: -10 },
  show: { opacity: 1, y: 0, transition: spring },
};

const groupVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

/* -------------------------------------------------------------------------- */
/* Small animated helpers                                                     */
/* -------------------------------------------------------------------------- */

// Text that slides out and in when it changes (e.g. on language switch).
function SwapText({ text, className = "" }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={text}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
        className={`inline-block ${className}`}
      >
        {text}
      </motion.span>
    </AnimatePresence>
  );
}

// Nav link with a sliding active pill shared between all items.
function NavItem({ to, end, icon: Icon, label }) {
  return (
    <motion.div
      variants={itemVariants}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 400, damping: 22 }}
      className="relative"
    >
      <NavLink
        to={to}
        end={end}
        className={({ isActive }) =>
          `btn btn-ghost btn-sm relative gap-2 ${
            isActive ? "text-primary" : ""
          }`
        }
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <motion.span
                layoutId="navbar-active-pill"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="absolute inset-0 rounded-lg bg-primary/10"
              >
                <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-primary" />
              </motion.span>
            )}

            <span className="relative z-10 inline-flex items-center gap-2">
              {Icon && <Icon />}
              <SwapText text={label} />
            </span>
          </>
        )}
      </NavLink>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* Navbar                                                                     */
/* -------------------------------------------------------------------------- */

export default function Navbar() {
  const { language, toggleLanguage, t } = useLanguage();

  const [scrolled, setScrolled] = useState(
    () => typeof window !== "undefined" && window.scrollY > 8
  );
  const [spins, setSpins] = useState(0);

  // Scroll-aware header + reading progress bar.
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 30,
    restDelta: 0.001,
  });

  useMotionValueEvent(scrollY, "change", (value) => {
    setScrolled(value > 8);
  });

  const handleToggleLanguage = () => {
    setSpins((count) => count + 1);
    toggleLanguage();
  };

  return (
    <MotionConfig reducedMotion="user">
      <motion.header
        variants={headerVariants}
        initial="hidden"
        animate="show"
        className={`sticky top-0 z-50 border-b border-base-300 bg-base-100/80 backdrop-blur-md transition-shadow duration-300 ${
          scrolled ? "shadow-md" : "shadow-none"
        }`}
      >
        <div className="navbar mx-auto max-w-7xl flex-wrap px-4 sm:px-6">
          {/* Brand */}
          <motion.div variants={itemVariants} className="navbar-start">
            <Link to="/" className="flex items-center gap-2">
              <motion.div
                whileHover="hover"
                whileTap="tap"
                className="flex items-center gap-3"
              >
                <motion.div
                  variants={{
                    hover: { rotate: -8, scale: 1.08 },
                    tap: { scale: 0.94 },
                  }}
                  transition={{ type: "spring", stiffness: 400, damping: 15 }}
                  className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-primary to-secondary text-xl text-white shadow-md shadow-primary/30"
                >
                  <FaGraduationCap />

                  {/* Periodic light sweep */}
                  <motion.span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 -left-full w-1/2 bg-white/40"
                    style={{ skewX: -20 }}
                    animate={{ x: ["0%", "500%"] }}
                    transition={{
                      duration: 1.2,
                      repeat: Infinity,
                      repeatDelay: 5,
                      ease: "easeInOut",
                    }}
                  />
                </motion.div>

                <div>
                  <p className="text-base font-bold leading-tight">
                    <SwapText text={t("appName")} />
                  </p>
                  <p className="text-xs leading-tight text-base-content/50">
                    Admission Portal
                  </p>
                </div>
              </motion.div>
            </Link>
          </motion.div>

          {/* Links */}
          <motion.div
            variants={groupVariants}
            className="navbar-end flex-wrap gap-1"
          >
            <NavItem
              to="/"
              end
              label={language === "en" ? "Classes" : "শ্রেণিসমূহ"}
            />

            <NavItem
              to="/my-applications"
              icon={FaClipboardList}
              label={t("myApplications")}
            />

            <motion.button
              type="button"
              variants={itemVariants}
              onClick={handleToggleLanguage}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
              className="btn btn-outline btn-primary btn-sm gap-2"
              aria-label="Switch language"
            >
              <motion.span
                className="inline-flex"
                animate={{ rotate: spins * 360 }}
                transition={{ type: "spring", stiffness: 120, damping: 14 }}
              >
                <FaGlobe />
              </motion.span>
              <SwapText text={t("switchLanguage")} />
            </motion.button>
          </motion.div>
        </div>

        {/* Scroll progress */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-0.5 w-full origin-left bg-gradient-to-r from-primary to-secondary"
          style={{ scaleX: progress }}
          animate={{ opacity: scrolled ? 1 : 0 }}
          transition={{ duration: 0.3 }}
        />
      </motion.header>
    </MotionConfig>
  );
}