export default function App() {
  return (
    <main className="flex h-screen w-screen items-center justify-center bg-void-black p-8 text-ice-white">
      <div className="flex max-w-md flex-col items-center gap-5 rounded-2xl border border-titanium-border bg-obsidian p-8 text-center shadow-2xl">
        <img
          src="/kaiju-logo.jpg"
          alt="KAIJU.SYS"
          className="h-20 w-20 rounded-2xl border border-kaiju-cyan/40 object-cover shadow-[0_0_24px_rgba(0,240,255,0.18)]"
        />
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold tracking-wide text-ice-white">
            KAIJU.SYS
          </h1>
          <p className="text-sm text-titanium-muted">
            Fundação Tauri v2 + React + Tailwind inicializada com sucesso.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-status-ok/35 bg-status-ok/10 px-3.5 py-1.5 text-xs font-semibold text-status-ok">
          <span className="h-2 w-2 rounded-full bg-status-ok" />
          Fase 1.1 pronta — aguardando aprovação do design no Figma
        </div>
      </div>
    </main>
  );
}
