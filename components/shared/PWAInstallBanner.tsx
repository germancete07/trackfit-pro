"use client";

import { useState, useEffect } from "react";
import { Dumbbell, X } from "lucide-react";

const DISMISS_KEY = "pwa-banner-dismissed";
const DISMISS_TTL = 7 * 24 * 60 * 60 * 1000; // 7 days

export function PWAInstallBanner() {
  const [show, setShow] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<Event | null>(null);

  useEffect(() => {
    // Already running as installed PWA
    if (window.matchMedia("(display-mode: standalone)").matches) return;
    if ((window.navigator as any).standalone === true) return;

    const dismissed = localStorage.getItem(DISMISS_KEY);
    if (dismissed && Date.now() - parseInt(dismissed) < DISMISS_TTL) return;

    const ua = navigator.userAgent;
    const ios = /iphone|ipad|ipod/i.test(ua);
    const safari = /safari/i.test(ua) && !/chrome|crios|fxios|edgios/i.test(ua);

    if (ios && safari) {
      setIsIOS(true);
      setShow(true);
      return;
    }

    // Android Chrome / desktop Chrome
    function handlePrompt(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e);
      setShow(true);
    }
    window.addEventListener("beforeinstallprompt", handlePrompt);
    return () => window.removeEventListener("beforeinstallprompt", handlePrompt);
  }, []);

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, Date.now().toString());
    setShow(false);
  }

  async function install() {
    if (!deferredPrompt) return;
    (deferredPrompt as any).prompt();
    await (deferredPrompt as any).userChoice;
    setDeferredPrompt(null);
    dismiss();
  }

  if (!show) return null;

  return (
    <div className="pwa-install-banner fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-6 left-3 right-3 z-40 max-w-md mx-auto">
      <div className="bg-[#1E1C2B] border border-white/10 text-white rounded-2xl px-4 py-3 shadow-2xl flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-[#6A5CF0] flex items-center justify-center flex-shrink-0">
          <Dumbbell className="h-5 w-5" aria-hidden />
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold leading-tight">Instalar app</p>
          {isIOS ? (
            <p className="text-xs text-[#A9A6B8] mt-0.5">
              Tocá <span className="text-white font-semibold">Compartir</span>{" "}y después{" "}
              <span className="text-white font-semibold">Agregar a inicio</span>
            </p>
          ) : (
            <p className="text-xs text-[#A9A6B8] mt-0.5">
              Acceso rápido desde tu pantalla de inicio
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {!isIOS && (
            <button
              onClick={install}
              className="min-h-11 text-sm font-bold bg-[#6A5CF0] text-white px-4 rounded-xl"
            >
              Instalar
            </button>
          )}
          <button
            onClick={dismiss}
            aria-label="Cerrar"
            className="h-11 w-11 flex items-center justify-center rounded-xl text-[#A9A6B8] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
