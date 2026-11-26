import { useCallback, useEffect, useState } from "react";
import {
  FaPlus,
  FaGraduationCap,
  FaSyncAlt,
  FaLayerGroup,
  FaUsers,
  FaCheckCircle,
} from "react-icons/fa";
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useTransform,
} from "motion/react";

import { useLanguage } from "../../../app/LanguageContext";
import { useLiveQuery } from "@neon/realtime-react";
import { createClass, getClasses } from "../services/classService";

import ClassCard from "../components/ClassCard";
import CreateClassModal from "../components/CreateClassModal";

/* -------------------------------------------------------------------------- */
/* Animation variants                                                         */
/* -------------------------------------------------------------------------- */

const spring = { type: "spring", stiffness: 260, damping: 26 };
const easeOutExpo = [0.22, 1, 0.36, 1];

const pageVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: spring },
};

const heroVariants = {
  hidden: { opacity: 0, y: 24, scale: 0.985 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { ...spring, staggerChildren: 0.08, delayChildren: 0.15 },
  },
};

const gridVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};

const wordVariants = {
  hidden: { y: "110%" },
  show: { y: 0, transition: { duration: 0.7, ease: easeOutExpo } },
};

const classCardVariants = {
  hidden: { opacity: 0, y: 30, scale: 0.96 },
  show: (index = 0) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { ...spring, delay: Math.min(index, 8) * 0.07 },
  }),
  exit: {
    opacity: 0,
    scale: 0.9,
    transition: { duration: 0.2, ease: "easeIn" },
  },
};

const tones = {
  primary: { text: "text-primary", tile: "from-primary to-primary/60" },
  secondary: { text: "text-secondary", tile: "from-secondary to-secondary/60" },
  success: { text: "text-success", tile: "from-success to-success/60" },
};

/* -------------------------------------------------------------------------- */
/* Small animated helpers (consider moving these to a shared file)            */
/* -------------------------------------------------------------------------- */

// Counts smoothly from the previous value to the new one.
function AnimatedNumber({ value }) {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (latest) =>
    Math.round(latest).toLocaleString()
  );

  useEffect(() => {
    const controls = animate(count, Number(value) || 0, {
      duration: 1,
      ease: easeOutExpo,
    });

    return () => controls.stop();
  }, [value, count]);

  return <motion.span>{rounded}</motion.span>;
}

// Smoothly expands / collapses content (used with AnimatePresence).
function Reveal({ children, className = "", innerClassName = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className={`overflow-hidden ${className}`}
    >
      <div className={innerClassName}>{children}</div>
    </motion.div>
  );
}

// Light sweep used on skeletons.
function Shimmer() {
  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-base-content/10 to-transparent"
      animate={{ x: ["-100%", "300%"] }}
      transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

// Words slide up from behind a mask.
function AnimatedHeading({ text }) {
  return (
    <h1
      aria-label={text}
      className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl"
    >
      {text.split(" ").map((word, index) => (
        <span
          key={`${word}-${index}`}
          aria-hidden="true"
          className="mr-[0.25em] inline-block overflow-hidden pb-1 align-bottom"
        >
          <motion.span variants={wordVariants} className="inline-block">
            {word}
          </motion.span>
        </span>
      ))}
    </h1>
  );
}

// Pulsing "Live" pill, shown when the realtime query is connected.
function LiveBadge({ label }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-success">
      <span className="relative flex h-1.5 w-1.5">
        <motion.span
          className="absolute inline-flex h-full w-full rounded-full bg-success"
          animate={{ scale: [1, 2.8], opacity: [0.7, 0] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
        />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
      </span>
      {label}
    </span>
  );
}

function ClassCardSkeleton({ index }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ ...spring, delay: index * 0.08 }}
      className="relative overflow-hidden rounded-2xl border border-base-300 bg-base-100 p-6"
    >
      <div className="space-y-4">
        <div className="h-6 w-2/3 rounded bg-base-300" />
        <div className="h-4 w-1/3 rounded bg-base-200" />
        <div className="grid grid-cols-3 gap-3">
          <div className="h-14 rounded-lg bg-base-200" />
          <div className="h-14 rounded-lg bg-base-200" />
          <div className="h-14 rounded-lg bg-base-200" />
        </div>
        <div className="h-10 rounded-lg bg-base-200" />
      </div>
      <Shimmer />
    </motion.div>
  );
}

// Stat card with a cursor-following spotlight.
function SummaryCard({ title, value, description, icon: Icon, tone = "primary" }) {
  const colors = tones[tone];
  const mouseX = useMotionValue(-300);
  const mouseY = useMotionValue(-300);

  const spotlight = useMotionTemplate`radial-gradient(220px circle at ${mouseX}px ${mouseY}px, color-mix(in srgb, currentColor 14%, transparent), transparent 80%)`;

  const handleMouseMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    mouseX.set(event.clientX - rect.left);
    mouseY.set(event.clientY - rect.top);
  };

  const handleMouseLeave = () => {
    mouseX.set(-300);
    mouseY.set(-300);
  };

  return (
    <motion.div
      variants={itemVariants}
      whileHover={{ y: -4 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative overflow-hidden rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm transition-shadow duration-300 hover:shadow-xl"
    >
      {/* Spotlight */}
      <motion.div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${colors.text}`}
        style={{ background: spotlight }}
      />

      {/* Top accent line */}
      <motion.div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${colors.tile}`}
        style={{ originX: 0 }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.9, ease: easeOutExpo, delay: 0.5 }}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-base-content/60">{title}</p>
          <p
            className={`mt-2 text-4xl font-extrabold tabular-nums ${colors.text}`}
          >
            <AnimatedNumber value={value} />
          </p>
        </div>

        <motion.div
          whileHover={{ rotate: -8, scale: 1.1 }}
          transition={{ type: "spring", stiffness: 400, damping: 15 }}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-lg text-white shadow-md ${colors.tile}`}
        >
          <Icon />
        </motion.div>
      </div>

      <p className="relative mt-3 text-sm text-base-content/60">
        {description}
      </p>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function ClassesPage() {
  const { t, language } = useLanguage();

  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [sealedClassesQuery, setSealedClassesQuery] = useState(null);

  const loadClasses = useCallback(async () => {
    try {
      setError("");
      const data = await getClasses();
      setClasses(data);
    } catch {
      setError(t("unableToLoad"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  useEffect(() => {
    if (!import.meta.env.VITE_NEON_REALTIME_URL) return;

    fetch("/api/classes/live")
      .then((response) => {
        if (!response.ok) throw new Error("Could not seal live class query.");
        return response.json();
      })
      .then(setSealedClassesQuery)
      .catch(() => setSealedClassesQuery(null));
  }, []);

  // Auto-dismiss the success message.
  useEffect(() => {
    if (!success) return;

    const timeout = setTimeout(() => setSuccess(""), 4000);
    return () => clearTimeout(timeout);
  }, [success]);

  const updateClasses = useCallback((liveClasses) => {
    setClasses([...liveClasses]);
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    // Keep the spinner visible long enough to be noticed.
    await Promise.all([
      loadClasses(),
      new Promise((resolve) => setTimeout(resolve, 600)),
    ]);
    setRefreshing(false);
  };

  const handleCreateClass = async (data) => {
    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      await createClass(data);

      setSuccess(t("classCreated"));
      await loadClasses();

      return true;
    } catch {
      setError(t("unableToCreate"));
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const totalSeats = classes.reduce((sum, item) => sum + item.totalSeats, 0);

  const availableSeats = classes.reduce(
    (sum, item) => sum + item.availableSeats,
    0
  );

  const confirmedSeats = classes.reduce(
    (sum, item) => sum + item.confirmedSeats,
    0
  );

  const heldSeats = classes.reduce((sum, item) => sum + (item.heldSeats || 0), 0);

  const confirmedPct = totalSeats ? (confirmedSeats / totalSeats) * 100 : 0;
  const heldPct = totalSeats ? (heldSeats / totalSeats) * 100 : 0;
  const filledPct = Math.min(100, confirmedPct + heldPct);

  const isLive = Boolean(sealedClassesQuery);
  const liveLabel = language === "bn" ? "লাইভ" : "Live";

  const openModal = () => {
    setSuccess("");
    setIsModalOpen(true);
  };

  return (
    <MotionConfig reducedMotion="user">
      <motion.div variants={pageVariants} initial="hidden" animate="show">
        {/* ------------------------------ Hero ------------------------------ */}
        <motion.section
          variants={heroVariants}
          className="relative mb-8 overflow-hidden rounded-3xl border border-base-300 bg-gradient-to-br from-primary/10 via-base-100 to-secondary/10 p-6 sm:p-10"
        >
          {/* Decorative background */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          >
            <motion.div
              className="absolute -right-16 -top-20 h-72 w-72 rounded-full bg-primary/25 blur-3xl"
              animate={{ x: [0, -30, 0], y: [0, 25, 0], scale: [1, 1.15, 1] }}
              transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div
              className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-secondary/20 blur-3xl"
              animate={{ x: [0, 35, 0], y: [0, -20, 0], scale: [1.1, 1, 1.1] }}
              transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
            />
            <div
              className="absolute inset-0 text-base-content opacity-[0.08]"
              style={{
                backgroundImage:
                  "radial-gradient(currentColor 1px, transparent 1px)",
                backgroundSize: "22px 22px",
                maskImage: "linear-gradient(to bottom, black, transparent)",
                WebkitMaskImage:
                  "linear-gradient(to bottom, black, transparent)",
              }}
            />
          </div>

          <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <motion.div
                variants={itemVariants}
                className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-primary"
              >
                <motion.span
                  className="inline-flex"
                  animate={{ rotate: [0, -12, 12, 0] }}
                  transition={{
                    duration: 1.2,
                    repeat: Infinity,
                    repeatDelay: 4,
                  }}
                >
                  <FaGraduationCap />
                </motion.span>
                <span className="text-xs font-semibold uppercase tracking-wider">
                  {t("admissionManagement")}
                </span>
                {isLive && <LiveBadge label={liveLabel} />}
              </motion.div>

              <AnimatedHeading text={t("classManagement")} />

              <motion.div
                aria-hidden="true"
                className="mt-3 h-1 w-16 rounded-full bg-gradient-to-r from-primary to-secondary"
                style={{ originX: 0 }}
                variants={{
                  hidden: { scaleX: 0 },
                  show: {
                    scaleX: 1,
                    transition: { duration: 0.8, ease: easeOutExpo },
                  },
                }}
              />

              <motion.p
                variants={itemVariants}
                className="mt-4 max-w-xl text-base-content/70"
              >
                {t("manageClasses")}
              </motion.p>
            </div>

            <motion.div variants={itemVariants}>
              <motion.button
                type="button"
                onClick={openModal}
                whileHover="hover"
                whileTap={{ scale: 0.96 }}
                variants={{ hover: { scale: 1.04 } }}
                transition={{ type: "spring", stiffness: 400, damping: 20 }}
                className="btn btn-primary relative gap-2 overflow-hidden shadow-lg shadow-primary/30"
              >
                <motion.span
                  className="inline-flex"
                  variants={{ hover: { rotate: 90 } }}
                  transition={{ type: "spring", stiffness: 300, damping: 15 }}
                >
                  <FaPlus />
                </motion.span>
                {t("createClass")}

                {/* Periodic light sweep */}
                <motion.span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-white/30"
                  style={{ skewX: -12 }}
                  animate={{ x: ["0%", "450%"] }}
                  transition={{
                    duration: 1.4,
                    repeat: Infinity,
                    repeatDelay: 3.5,
                    ease: "easeInOut",
                  }}
                />
              </motion.button>
            </motion.div>
          </div>
        </motion.section>

        {/* ------------------------------ Alerts ---------------------------- */}
        <AnimatePresence initial={false}>
          {error && (
            <Reveal key="error" innerClassName="pb-8">
              <motion.div
                role="alert"
                className="alert alert-error"
                animate={{ x: [0, -8, 8, -5, 5, 0] }}
                transition={{ duration: 0.45 }}
              >
                <span>{error}</span>
                <button
                  className="btn btn-ghost btn-xs"
                  onClick={() => setError("")}
                >
                  {t("dismiss")}
                </button>
              </motion.div>
            </Reveal>
          )}

          {success && (
            <Reveal key="success" innerClassName="pb-8">
              <div
                role="status"
                className="alert alert-success relative overflow-hidden"
              >
                <motion.span
                  className="inline-flex"
                  initial={{ scale: 0, rotate: -90 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 15 }}
                >
                  <FaCheckCircle />
                </motion.span>
                <span>{success}</span>

                {/* Auto-dismiss countdown */}
                <motion.div
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 h-0.5 w-full bg-success-content/40"
                  style={{ originX: 0 }}
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: 4, ease: "linear" }}
                />
              </div>
            </Reveal>
          )}
        </AnimatePresence>

        {/* ----------------------------- Summary ---------------------------- */}
        <motion.section
          variants={gridVariants}
          className="mb-4 grid gap-4 sm:grid-cols-3"
        >
          <SummaryCard
            title={t("totalClasses")}
            value={classes.length}
            description={t("registeredClasses")}
            icon={FaLayerGroup}
            tone="primary"
          />

          <SummaryCard
            title={t("totalCapacity")}
            value={totalSeats}
            description={t("admissionCapacity")}
            icon={FaUsers}
            tone="secondary"
          />

          <SummaryCard
            title={t("confirmedAdmissions")}
            value={confirmedSeats}
            description={`${availableSeats} ${t("seatsAvailable")}`}
            icon={FaCheckCircle}
            tone="success"
          />
        </motion.section>

        {/* ----------------------- Capacity overview ------------------------ */}
        <motion.section
          variants={itemVariants}
          className="mb-10 rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm"
        >
          <div className="mb-3 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm text-base-content/60">
                {t("admissionCapacity")}
              </p>
              <p className="text-lg font-bold tabular-nums">
                <AnimatedNumber value={confirmedSeats + heldSeats} /> /{" "}
                <AnimatedNumber value={totalSeats} />
              </p>
            </div>

            <p className="text-3xl font-extrabold tabular-nums text-primary">
              <AnimatedNumber value={Math.round(filledPct)} />%
            </p>
          </div>

          <div className="flex h-3 overflow-hidden rounded-full bg-base-200">
            <motion.div
              className="h-full bg-success"
              initial={{ width: 0 }}
              animate={{ width: `${confirmedPct}%` }}
              transition={{ duration: 1.1, ease: easeOutExpo, delay: 0.5 }}
            />
            <motion.div
              className="h-full bg-warning"
              initial={{ width: 0, opacity: 1 }}
              animate={{ width: `${heldPct}%`, opacity: [1, 0.65, 1] }}
              transition={{
                width: { duration: 1.1, ease: easeOutExpo, delay: 0.6 },
                opacity: { duration: 2, repeat: Infinity, ease: "easeInOut" },
              }}
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-base-content/70">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-success" />
              {t("confirmedSeats")}: <strong className="tabular-nums">{confirmedSeats}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-warning" />
              {t("heldSeats")}: <strong className="tabular-nums">{heldSeats}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-base-300" />
              {t("availableSeatsLabel")}: <strong className="tabular-nums">{availableSeats}</strong>
            </span>
          </div>
        </motion.section>

        {/* ------------------------------ Classes --------------------------- */}
        <motion.section variants={itemVariants}>
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">{t("availableClasses")}</h2>
              <p className="text-sm text-base-content/60">
                {t("browseClasses")}
              </p>
            </div>

            <motion.button
              className="btn btn-outline btn-sm gap-2"
              onClick={handleRefresh}
              disabled={loading || refreshing}
              whileHover={loading || refreshing ? undefined : { scale: 1.05 }}
              whileTap={loading || refreshing ? undefined : { scale: 0.95 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
            >
              <motion.span
                className="inline-flex"
                animate={{ rotate: refreshing ? 360 : 0 }}
                transition={
                  refreshing
                    ? { duration: 0.8, repeat: Infinity, ease: "linear" }
                    : { duration: 0.3 }
                }
              >
                <FaSyncAlt />
              </motion.span>
              {t("refresh")}
            </motion.button>
          </div>

          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loading"
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="grid gap-5 md:grid-cols-2 xl:grid-cols-3"
              >
                {[0, 1, 2].map((index) => (
                  <ClassCardSkeleton key={index} index={index} />
                ))}
              </motion.div>
            ) : classes.length === 0 ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={spring}
                className="card border border-dashed border-base-300 bg-base-100"
              >
                <div className="card-body items-center py-16 text-center">
                  <div className="relative flex h-20 w-20 items-center justify-center">
                    {[0, 1].map((ring) => (
                      <motion.span
                        key={ring}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full border-2 border-primary/40"
                        animate={{ scale: [0.7, 1.6], opacity: [0.6, 0] }}
                        transition={{
                          duration: 2.4,
                          repeat: Infinity,
                          ease: "easeOut",
                          delay: ring * 1.2,
                        }}
                      />
                    ))}

                    <motion.div
                      className="relative flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-2xl text-primary"
                      animate={{ y: [0, -6, 0] }}
                      transition={{
                        duration: 3,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                    >
                      <FaGraduationCap />
                    </motion.div>
                  </div>

                  <h3 className="mt-2 text-lg font-bold">{t("noClasses")}</h3>

                  <p className="text-sm text-base-content/60">
                    {t("createFirstClass")}
                  </p>

                  <motion.button
                    className="btn btn-primary mt-3 gap-2"
                    onClick={openModal}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 400, damping: 20 }}
                  >
                    <FaPlus /> {t("createClass")}
                  </motion.button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="grid"
                className="relative grid gap-5 md:grid-cols-2 xl:grid-cols-3"
              >
                <AnimatePresence mode="popLayout">
                  {classes.map((schoolClass, index) => (
                    <motion.div
                      key={schoolClass.id}
                      layout="position"
                      custom={index}
                      variants={classCardVariants}
                      initial="hidden"
                      animate="show"
                      exit="exit"
                      whileHover={{ y: -6 }}
                      transition={{ layout: spring }}
                      className="h-full"
                    >
                      <ClassCard schoolClass={schoolClass} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>

        <CreateClassModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onCreate={handleCreateClass}
          submitting={submitting}
        />

        {sealedClassesQuery && (
          <LiveClassesSync
            sealedQuery={sealedClassesQuery}
            onClasses={updateClasses}
          />
        )}
      </motion.div>
    </MotionConfig>
  );
}

function LiveClassesSync({ sealedQuery, onClasses }) {
  const refreshQuery = useCallback(async () => {
    const response = await fetch("/api/classes/live");
    if (!response.ok) throw new Error("Could not refresh live class query.");
    return response.json();
  }, []);
  const { data } = useLiveQuery(sealedQuery, { refreshQuery });

  useEffect(() => {
    if (data) onClasses(data);
  }, [data, onClasses]);

  return null;
}