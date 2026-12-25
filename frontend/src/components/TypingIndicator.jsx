import { motion } from "framer-motion";

export default function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="inline-flex items-center gap-2 rounded-2xl bg-slate-800/80 px-3 py-2 border border-slate-700/80">
        <span className="text-xs text-slate-300">Assistant is typing</span>
        <div className="flex items-center gap-1">
          {[0, 1, 2].map((i) => (
            <motion.span
              // eslint-disable-next-line react/no-array-index-key
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-slate-400"
              animate={{ y: [0, -3, 0] }}
              transition={{
                repeat: Infinity,
                duration: 0.9,
                delay: i * 0.15,
                ease: "easeInOut",
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

