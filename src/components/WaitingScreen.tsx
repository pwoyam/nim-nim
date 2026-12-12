import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";

export default function WaitingScreen({ onCancel }: { onCancel: () => void }) {
  return (
    <div className="min-h-full flex flex-col items-center justify-center p-6 bg-paper">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm flex flex-col items-center"
      >
        <div className="relative w-32 h-32 mb-8">
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 border-4 border-dashed border-ink/20 rounded-full"
          />
          <motion.div 
            animate={{ rotate: -360 }}
            transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
            className="absolute inset-2 border-4 border-tomato rounded-full"
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="font-display font-bold text-xl text-ink">?</span>
          </div>
        </div>

        <h2 className="font-display text-2xl font-bold mb-2">Looking for a stranger...</h2>
        <p className="text-ink/60 font-medium mb-8 text-center">Please wait while we find someone for you to draw with.</p>

        <button 
          onClick={onCancel}
          className="flex items-center gap-2 text-ink/60 hover:text-ink font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Cancel
        </button>
      </motion.div>
    </div>
  );
}
