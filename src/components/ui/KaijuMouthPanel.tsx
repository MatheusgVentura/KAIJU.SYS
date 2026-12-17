import type { ReactNode } from "react";

interface KaijuMouthPanelProps {
  open: boolean;
  onToggle: () => void;
  threadCount: number;
  folderCount: number;
  children: ReactNode;
}

/**
 * Coluna autoral esquerda do Especialista IA.
 * SVG vetorial de alta fidelidade mapeado diretamente das facetas da logo oficial
 * (assets/kaiju-logo.png), separado em crânio superior + mandíbula inferior articulada.
 * - Fechado: Kaiju grandão centralizado na coluna esquerda.
 * - Aberto: crânio sobe, mandíbula desce e o histórico/pastas nasce de dentro da boca.
 */
export function KaijuMouthPanel({
  open,
  onToggle,
  threadCount,
  folderCount,
  children,
}: KaijuMouthPanelProps) {
  return (
    <aside className="relative flex w-[320px] shrink-0 flex-col overflow-hidden border-r border-hairline/75 bg-surface/40 select-none lg:w-[360px] xl:w-[380px]">
      {/* Brilho ambiente sutil dentro da boca quando aberta */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-1/2 -z-0 h-[72%] -translate-y-1/2 transition-opacity duration-500 ${
          open ? "opacity-100" : "opacity-0"
        }`}
        style={{
          background:
            "radial-gradient(ellipse 85% 55% at 50% 50%, color-mix(in srgb, var(--kaiju-blue) 9%, transparent) 0%, transparent 72%)",
        }}
      />

      {/* Espaçador superior — centraliza fechado, recolhe aberto */}
      <div
        className="transition-[flex-grow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ flexGrow: open ? 0 : 1, minHeight: open ? "10px" : "16px" }}
      />

      {/* CRÂNIO SUPERIOR DO KAIJU (Fiel à logo oficial) */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={
          open
            ? "Fechar boca do Kaiju e recolher histórico"
            : "Abrir boca do Kaiju para ver conversas e pastas"
        }
        title={
          open
            ? "Clique para fechar o histórico"
            : "Clique para abrir conversas e pastas"
        }
        className="group relative z-10 mx-auto flex cursor-pointer flex-col items-center focus:outline-none"
      >
        {/* Halo ciano sutil atrás da cabeça */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-6 rounded-full transition-opacity duration-500 ${
            open
              ? "opacity-45"
              : "opacity-25 group-hover:opacity-75 group-focus-visible:opacity-90"
          }`}
          style={{
            background:
              "radial-gradient(circle at 50% 58%, color-mix(in srgb, var(--kaiju-blue) 22%, transparent) 0%, transparent 68%)",
          }}
        />

        <svg
          viewBox="80 35 840 785"
          shapeRendering="geometricPrecision"
          aria-hidden="true"
          className={`relative overflow-visible transition-[width,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            open
              ? "w-[132px] group-hover:-translate-y-0.5"
              : "w-[224px] group-hover:-translate-y-1"
          }`}
        >
          {/* 1. Chifres grandes externos — face sombra (titânio) */}
          <polygon
            points="201,45 123,236 225,385 237,333 290,349 174,203"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="799,45 877,236 775,385 763,333 710,349 826,203"
            fill="var(--kaiju-ink-tertiary)"
          />
          {/* 1b. Chifres grandes externos — face principal clara */}
          <polygon
            points="201,45 221,189 324,282 290,349 174,203"
            fill="var(--kaiju-ink-primary)"
          />
          <polygon
            points="799,45 779,189 676,282 710,349 826,203"
            fill="var(--kaiju-ink-primary)"
          />

          {/* 2. Chifres internos menores */}
          <polygon
            points="324,155 319,229 330,260 370,271"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="324,155 388,225 370,271"
            fill="var(--kaiju-ink-primary)"
          />
          <polygon
            points="676,155 681,229 670,260 630,271"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="676,155 612,225 630,271"
            fill="var(--kaiju-ink-primary)"
          />

          {/* 3. Crista central pontuda (metade clara, metade sombra) */}
          <polygon
            points="500,97 447,184 456,227 500,178"
            fill="var(--kaiju-ink-primary)"
          />
          <polygon
            points="500,97 553,184 544,227 500,178"
            fill="var(--kaiju-ink-tertiary)"
          />

          {/* 4. Chevron superior da testa */}
          <polygon
            points="500,202 442,268 456,325 500,276 544,325 558,268"
            fill="var(--kaiju-ink-primary)"
          />

          {/* 5. Placas internas da coroa / testa */}
          <polygon
            points="432,195 395,208 407,225 380,290 351,283 360,305 384,319 406,384 445,336 427,263 444,238"
            fill="var(--kaiju-ink-primary)"
          />
          <polygon
            points="568,195 605,208 593,225 620,290 649,283 640,305 616,319 594,384 555,336 573,263 556,238"
            fill="var(--kaiju-ink-primary)"
          />

          {/* 6. Grande diamante central da testa */}
          <polygon
            points="500,300 411,403 421,429 457,457 472,524 500,541 528,524 543,457 579,429 589,403"
            fill="var(--kaiju-ink-primary)"
          />

          {/* 7. Espinhos médios laterais */}
          <polygon
            points="101,336 221,412 229,476 164,412"
            fill="var(--kaiju-ink-primary)"
          />
          <polygon
            points="101,336 161,478 195,513 229,476 164,412"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="899,336 779,412 771,476 836,412"
            fill="var(--kaiju-ink-primary)"
          />
          <polygon
            points="899,336 839,478 805,513 771,476 836,412"
            fill="var(--kaiju-ink-tertiary)"
          />

          {/* 8. Sobrancelhas geométricas (placas claras + sombras angulares) */}
          <polygon
            points="336,299 354,381 393,422 372,344"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="664,299 646,381 607,422 628,344"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="250,355 240,409 266,444 307,454 360,487 318,440 280,416"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="750,355 760,409 734,444 693,454 640,487 682,440 720,416"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="336,299 302,370 250,355 280,416 318,440 360,487 427,540 455,521 443,464 393,422 354,381"
            fill="var(--kaiju-ink-primary)"
          />
          <polygon
            points="664,299 698,370 750,355 720,416 682,440 640,487 573,540 545,521 557,464 607,422 646,381"
            fill="var(--kaiju-ink-primary)"
          />

          {/* 9. Olhos ciano Kaiju (formato afiado fiel à logo) */}
          <polygon
            points="304,483 354,502 397,535 406,555 330,538"
            fill="var(--kaiju-blue)"
            className="transition-opacity duration-300"
            style={{ opacity: open ? 1 : 0.94 }}
          />
          <polygon
            points="696,483 646,502 603,535 594,555 670,538"
            fill="var(--kaiju-blue)"
            className="transition-opacity duration-300"
            style={{ opacity: open ? 1 : 0.94 }}
          />

          {/* 10. Espinhos menores da bochecha */}
          <polygon
            points="136,552 212,563 236,614"
            fill="var(--kaiju-ink-primary)"
          />
          <polygon
            points="136,552 205,628 241,656 236,614"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="864,552 788,563 764,614"
            fill="var(--kaiju-ink-primary)"
          />
          <polygon
            points="864,552 795,628 759,656 764,614"
            fill="var(--kaiju-ink-tertiary)"
          />

          {/* 11. Bochechas inferiores (claras) + maxilar lateral (sombra) */}
          <polygon
            points="240,434 247,480 213,521 271,588 344,608 391,675 405,661 426,614 401,574 313,557 274,503 268,465"
            fill="var(--kaiju-ink-primary)"
          />
          <polygon
            points="760,434 753,480 787,521 729,588 656,608 609,675 595,661 574,614 599,574 687,557 726,503 732,465"
            fill="var(--kaiju-ink-primary)"
          />
          <polygon
            points="213,521 260,622 338,656 374,738 391,675 344,608 271,588"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="787,521 740,622 662,656 626,738 609,675 656,608 729,588"
            fill="var(--kaiju-ink-tertiary)"
          />

          {/* 12. Ponte do nariz */}
          <polygon
            points="470,545 430,573 447,617 476,636 500,621 524,636 553,617 570,573 530,545 500,565"
            fill="var(--kaiju-ink-primary)"
          />

          {/* 13. Espinhos pequenos da base lateral */}
          <polygon
            points="252,691 218,736 278,717"
            fill="var(--kaiju-ink-primary)"
          />
          <polygon
            points="218,736 282,765 278,717"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="748,691 782,736 722,717"
            fill="var(--kaiju-ink-primary)"
          />
          <polygon
            points="782,736 718,765 722,717"
            fill="var(--kaiju-ink-tertiary)"
          />

          {/* 14. Placas laterais cinza superiores da mandíbula */}
          <polygon
            points="256,642 266,694 292,730 334,740 318,668"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="744,642 734,694 708,730 666,740 682,668"
            fill="var(--kaiju-ink-tertiary)"
          />

          {/* 15. Focinho + dentes/presas superiores */}
          <polygon
            points="437,627 412,659 395,679 374,738 396,811 421,748 446,780 500,754 554,780 579,748 604,811 626,738 605,679 588,659 563,627 526,651 500,635 474,651"
            fill="var(--kaiju-ink-primary)"
          />

          {/* 16. Narinas */}
          <polygon
            points="441,661 464,677 477,728 425,677"
            fill="var(--kaiju-canvas)"
          />
          <polygon
            points="559,661 536,677 523,728 575,677"
            fill="var(--kaiju-canvas)"
          />
        </svg>
      </button>

      {/* INTERIOR DA BOCA — Nasce entre as presas superiores e a mandíbula inferior */}
      <div
        aria-hidden={!open}
        className={`relative z-10 flex min-h-0 flex-col overflow-hidden transition-[flex-grow,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        style={{
          flexGrow: open ? 1 : 0,
          flexBasis: 0,
        }}
      >
        {/* Linha fina de energia ciano no palato superior */}
        <div
          aria-hidden="true"
          className="mx-6 mt-1 h-px shrink-0"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, color-mix(in srgb, var(--kaiju-blue) 55%, transparent) 50%, transparent 100%)",
          }}
        />

        {/* Conteúdo (Nova conversa, Pastas e Recentes) */}
        <div
          className={`flex min-h-0 flex-1 flex-col transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] select-text ${
            open ? "scale-100 translate-y-0" : "scale-95 -translate-y-2"
          }`}
        >
          {children}
        </div>

        {/* Linha fina de energia ciano antes da mandíbula inferior */}
        <div
          aria-hidden="true"
          className="mx-6 mb-1 h-px shrink-0"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, color-mix(in srgb, var(--kaiju-blue) 55%, transparent) 50%, transparent 100%)",
          }}
        />
      </div>

      {/* MANDÍBULA INFERIOR ARTICULADA (Fiel à logo oficial) */}
      <button
        type="button"
        onClick={onToggle}
        aria-label={open ? "Fechar histórico" : "Abrir histórico"}
        title={
          open
            ? "Clique para fechar o histórico"
            : "Clique para abrir conversas e pastas"
        }
        className={`group relative z-10 mx-auto flex cursor-pointer flex-col items-center transition-[margin] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus:outline-none ${
          open ? "mt-0" : "-mt-[20px]"
        }`}
      >
        <svg
          viewBox="80 742 840 225"
          shapeRendering="geometricPrecision"
          aria-hidden="true"
          className={`overflow-visible transition-[width,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            open
              ? "w-[132px] group-hover:translate-y-0.5"
              : "w-[224px] group-hover:translate-y-1.5"
          }`}
        >
          {/* Laterais cinza da mandíbula inferior */}
          <polygon
            points="296,746 301,790 355,848 355,795 334,746"
            fill="var(--kaiju-ink-tertiary)"
          />
          <polygon
            points="704,746 699,790 645,848 645,795 666,746"
            fill="var(--kaiju-ink-tertiary)"
          />

          {/* Corpo principal da mandíbula com dentes inferiores e 2 presas no queixo */}
          <polygon
            points="355,795 355,882 397,955 434,906 500,876 566,906 603,955 645,882 645,795 604,845 579,792 554,822 500,796 446,822 421,792 396,845"
            fill="var(--kaiju-ink-primary)"
          />

          {/* Losango cinza do queixo */}
          <polygon
            points="436,906 500,936 564,906 500,876"
            fill="var(--kaiju-ink-tertiary)"
          />
        </svg>
      </button>

      {/* Legenda minimalista em repouso */}
      <div
        className={`z-10 flex flex-col items-center overflow-hidden text-center transition-all duration-300 ${
          open ? "mt-0 max-h-0 opacity-0" : "mt-4 max-h-16 opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={onToggle}
          className="cursor-pointer space-y-1 text-center focus:outline-none"
        >
          <span className="tabular-metrics block text-[10px] font-bold tracking-[0.18em] text-ink-secondary uppercase transition-colors hover:text-kaiju-blue">
            Conversas &amp; Pastas
          </span>
          <span className="tabular-metrics block text-[11px] text-ink-tertiary">
            {threadCount === 0
              ? "Clique no Kaiju para abrir"
              : `${threadCount} ${threadCount === 1 ? "conversa" : "conversas"}${
                  folderCount > 0
                    ? ` • ${folderCount} ${folderCount === 1 ? "pasta" : "pastas"}`
                    : ""
                }`}
          </span>
        </button>
      </div>

      {/* Espaçador inferior — centraliza fechado, recolhe aberto */}
      <div
        className="transition-[flex-grow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ flexGrow: open ? 0 : 1, minHeight: open ? "10px" : "16px" }}
      />
    </aside>
  );
}
