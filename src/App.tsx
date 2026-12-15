export default function App() {
  return (
    <main className="flex h-screen w-screen flex-col items-center justify-center bg-canvas p-8 text-ink-primary">
      <div className="flex max-w-md flex-col items-center gap-5 border-t border-b border-hairline py-10 text-center">
        <img
          src="/kaiju-logo.png"
          alt="KAIJU.SYS"
          className="h-20 w-20 object-contain"
        />
        <div className="space-y-1.5">
          <h1 className="text-xl font-semibold tracking-wider text-ink-primary">
            KAIJU.SYS
          </h1>
          <p className="text-sm text-ink-secondary">
            Fundação Swiss Industrial pronta com Geist + Geist Mono.
          </p>
        </div>
        <p className="tabular-metrics text-xs tracking-widest text-kaiju-blue uppercase">
          Design aprovado no Figma • Pronto para Fase 1.2
        </p>
      </div>
    </main>
  );
}
