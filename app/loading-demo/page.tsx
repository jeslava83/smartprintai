"use client";

// ── Example implementation ───────────────────────────────────────────────
// A page to look at the scene without spending a real generation: it drives
// LoadingScreen from a fake clock, in both of the modes the app actually
// uses. Open /loading-demo.
//
// Useful for judging the animation, and for checking the success transition
// without waiting two minutes for a paid render to finish.

import { useCallback, useEffect, useState } from "react";
import { LoadingScreen } from "../components/loading/LoadingScreen";
import type { LoadingPhase } from "../components/loading/types";

const CONCEPT_MESSAGES = [
  "Analizando tu industria…",
  "Explorando paletas de color…",
  "Componiendo frente y reverso…",
  "Afinando la tipografía…",
] as const;

const RENDER_MESSAGES = [
  "Preparando el archivo de impresión…",
  "Reproduciendo tu diseño elegido…",
  "Ajustando sangrado y resolución…",
  "Casi listo…",
] as const;

export default function LoadingDemoPage() {
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<LoadingPhase>("working");

  // Fake progress that eases off as it approaches 100, the way a real
  // long-running job feels.
  useEffect(() => {
    if (phase === "success") return;
    const id = window.setInterval(() => {
      setProgress((p) => (p >= 99 ? 99 : p + Math.max(0.4, (100 - p) * 0.035)));
    }, 220);
    return () => window.clearInterval(id);
  }, [phase]);

  const reset = useCallback(() => {
    setProgress(0);
    setPhase("working");
  }, []);

  const finish = useCallback(() => {
    setProgress(100);
    setPhase("success");
  }, []);

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-8 px-5 py-12">
      <header>
        <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
          Loading scene
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Las dos esperas reales de la app. Respeta{" "}
          <code className="rounded bg-slate-100 px-1 py-0.5 text-[12px] dark:bg-white/10">
            prefers-reduced-motion
          </code>
          .
        </p>
      </header>

      <div className="flex flex-wrap gap-3">
        <button
          onClick={reset}
          className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white transition hover:brightness-110 active:brightness-95"
        >
          Reiniciar
        </button>
        <button
          onClick={finish}
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/5"
        >
          Ver estado final
        </button>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
          1. Generando conceptos — con porcentaje real
        </h2>
        <LoadingScreen
          title="Creando tus 3 diseños"
          messages={CONCEPT_MESSAGES}
          progress={progress}
          phase={phase}
          successTitle="Tus diseños están listos"
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
          2. Render final pagado — porcentaje estimado por tiempo (aquí acelerado a 20 s)
        </h2>
        <LoadingScreen
          title="Preparando tu diseño final"
          messages={RENDER_MESSAGES}
          estimatedSeconds={20}
          badge="Este proceso puede tardar hasta 2 minutos"
          note="Estamos creando la copia exacta de tu diseño en calidad de impresión. No cierres esta página."
          phase={phase}
          successTitle="Tu diseño final está listo"
        />
      </section>
    </main>
  );
}
