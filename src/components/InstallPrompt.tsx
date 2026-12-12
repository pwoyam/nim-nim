import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Share, Plus } from "lucide-react";

interface BIPEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function InstallPrompt({ show }: { show: boolean }) {
  const [deferred, setDeferred] = useState<BIPEvent | null>(null);
  const [showIOS, setShowIOS] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (localStorage.getItem("hah-install-dismissed") === "1") {
      setDismissed(true);
      return;
    }

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as { standalone?: boolean }).standalone === true;
    if (isStandalone) {
      setDismissed(true);
      return;
    }

    const ua = navigator.userAgent;
    const isIOS = /iPad|iPhone|iPod/.test(ua);
    const isSafari = /^((?!chrome|android|crios|fxios).)*safari/i.test(ua);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BIPEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);

    let timer: ReturnType<typeof setTimeout> | undefined;
    if (isIOS && isSafari) {
      timer = setTimeout(() => setShowIOS(true), 20000);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      if (timer) clearTimeout(timer);
    };
  }, []);

  const dismiss = () => {
    localStorage.setItem("hah-install-dismissed", "1");
    setDismissed(true);
    setDeferred(null);
    setShowIOS(false);
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    if (outcome === "accepted") setDeferred(null);
    else dismiss();
  };

  if (dismissed || !show) return null;

  return (
    <AnimatePresence>
      {deferred && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-sm"
        >
          <div className="bg-paper border-2 border-ink rounded-2xl shadow-offset-lg p-4 flex items-center gap-3">
            <img src="/icons/icon-192.png" alt="" className="w-12 h-12 rounded-xl border-2 border-ink" />
            <div className="flex-1 min-w-0">
              <p className="font-bold text-ink text-sm">Install nim &amp; nim</p>
              <p className="text-xs text-ink/60">Play faster, full screen</p>
            </div>
            <button
              onClick={install}
              className="px-3 py-2 bg-tomato text-paper rounded-lg font-bold text-sm border-2 border-ink"
            >
              Install
            </button>
            <button
              onClick={dismiss}
              className="p-1.5 text-ink/40"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}

      {showIOS && !deferred && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-sm flex items-end justify-center p-4"
          onClick={() => setShowIOS(false)}
        >
          <motion.div
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-paper border-2 border-ink rounded-3xl shadow-offset-lg p-6 text-center"
          >
            <p className="font-display text-xl font-bold mb-2">Install nim &amp; nim</p>
            <p className="text-sm text-ink/60 mb-4">
              To install on iOS, tap <Share className="inline w-4 h-4 -mt-0.5 mx-1" /> Share
              and then <Plus className="inline w-4 h-4 -mt-0.5 mx-1" /> Add to Home Screen.
            </p>
            <button
              onClick={dismiss}
              className="w-full px-4 py-3 bg-ink text-paper rounded-xl font-bold"
            >
              Got it
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
