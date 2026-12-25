import { motion } from "framer-motion";

export default function Header() {
  return (
    <motion.header
      className="w-full max-w-4xl mx-auto mb-6 rounded-3xl bg-slate-950/70 border border-slate-800 px-6 py-4 flex items-center justify-between gap-4 shadow-sm backdrop-blur-md"
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <div>
        <h1 className="flex items-center gap-2 text-xl sm:text-2xl font-semibold text-slate-100">
          <span className="text-2xl sm:text-3xl">🎓</span>
          <span>VIT ChatBot</span>
        </h1>
        <p className="mt-1 text-sm sm:text-base text-slate-400">
          Intelligent Context-Based Answers
        </p>
      </div>
    </motion.header>
  );
}

