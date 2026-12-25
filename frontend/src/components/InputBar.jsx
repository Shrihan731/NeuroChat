import { useCallback } from "react";
import { motion } from "framer-motion";

export default function InputBar({
  value,
  onChange,
  onSend,
  disabled,
  onClearClick,
}) {
  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === "Enter" && !event.shiftKey && !disabled) {
        event.preventDefault();
        if (value.trim()) {
          onSend();
        }
      }
    },
    [disabled, onSend, value]
  );

  return (
    <div className="flex items-end gap-3 rounded-2xl bg-slate-950/50 border border-slate-800 px-3 py-2">
      <textarea
        className="flex-1 resize-none bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none max-h-32 min-h-[44px] scrollbar-thin"
        placeholder="🤖 Hi! Ask me anything about VIT"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
      />
      <div className="flex flex-col gap-2 items-end">
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <span>Enter to send</span>
          <span className="hidden sm:inline">•</span>
          <span className="hidden sm:inline">Shift+Enter for newline</span>
        </div>
        <div className="flex items-center gap-2">
          {(() => {
            const isDisabled = disabled || !value.trim();
            const baseClasses =
              "inline-flex items-center justify-center rounded-full px-4 py-2 text-xs font-semibold shadow-sm border-2 transition-colors";
            const enabledClasses =
              "bg-primary-600 text-white border-primary-700 hover:bg-primary-500";
            const disabledClasses =
              "bg-slate-900 text-slate-300 border-slate-700 opacity-60 cursor-not-allowed";

            const stateClasses = isDisabled ? disabledClasses : enabledClasses;

            return (
              <>
                <motion.button
                  type="button"
                  onClick={onClearClick}
                  className={`${baseClasses} ${stateClasses}`}
                  whileTap={!isDisabled ? { scale: 0.96 } : undefined}
                  disabled={isDisabled}
                >
                  Clear
                </motion.button>
                <motion.button
                  type="button"
                  onClick={onSend}
                  className={`${baseClasses} ${stateClasses}`}
                  whileTap={!isDisabled ? { scale: 0.96 } : undefined}
                  disabled={isDisabled}
                >
                  {disabled ? "Thinking..." : "Send"}
                </motion.button>
              </>
            );
          })()}
        </div>
      </div>
    </div>
  );
}

