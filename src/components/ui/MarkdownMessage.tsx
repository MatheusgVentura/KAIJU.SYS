import type { ReactNode } from "react";

interface MarkdownMessageProps {
  content: string;
  isStreaming?: boolean;
}

/**
 * Renderiza inline markdown (**negrito**, *itálico*, `código`) sem dangerouslySetInnerHTML.
 */
function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key++} className="font-semibold text-ink-primary">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key++}
          className="tabular-metrics rounded-[4px] border border-hairline/70 bg-elevated/80 px-1.5 py-0.5 text-[12px] text-ink-primary"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={key++} className="italic text-ink-primary/90">
          {token.slice(1, -1)}
        </em>,
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

/**
 * Renderizador editorial leve de Markdown para respostas do Especialista IA.
 * Suporta títulos (# / ## / ###), listas com marcador ou numeradas, blocos de código
 * e formatação inline com tipografia Swiss Industrial do KAIJU.SYS.
 */
export function MarkdownMessage({
  content,
  isStreaming = false,
}: MarkdownMessageProps) {
  const lines = content.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Bloco de código cercado ```
    if (trimmed.startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(
        <pre
          key={blockKey++}
          className="tabular-metrics overflow-x-auto rounded-[6px] border border-hairline bg-surface px-3.5 py-2.5 text-[12px] leading-relaxed text-ink-primary"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    // Títulos (#, ##, ###)
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const headingText = headingMatch[2];
      const headingClass =
        level === 1
          ? "pt-2 text-[16px] font-semibold tracking-[-0.015em] text-ink-primary"
          : level === 2
            ? "pt-2 text-[15px] font-semibold tracking-[-0.01em] text-ink-primary"
            : "pt-1.5 text-[14px] font-semibold text-ink-primary";
      blocks.push(
        <h3 key={blockKey++} className={headingClass}>
          {renderInline(headingText)}
        </h3>,
      );
      i++;
      continue;
    }

    // Lista não ordenada (* ou -)
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul key={blockKey++} className="space-y-1.5 pl-1">
          {items.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 text-[14px] leading-[1.65] text-ink-primary/90"
            >
              <span
                aria-hidden="true"
                className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-kaiju-blue/80"
              />
              <span className="min-w-0 flex-1">{renderInline(item)}</span>
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Lista numerada (1. 2. ...)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol key={blockKey++} className="space-y-1.5 pl-1">
          {items.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 text-[14px] leading-[1.65] text-ink-primary/90"
            >
              <span className="tabular-metrics mt-0.5 text-[12px] font-semibold text-kaiju-blue">
                {idx + 1}.
              </span>
              <span className="min-w-0 flex-1">{renderInline(item)}</span>
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // Parágrafo normal (agrupa linhas consecutivas até linha vazia ou bloco especial)
    const paraLines: string[] = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("```") &&
      !/^#{1,3}\s+/.test(lines[i].trim()) &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }

    blocks.push(
      <p
        key={blockKey++}
        className="text-[14px] leading-[1.68] text-ink-primary/90"
      >
        {renderInline(paraLines.join(" "))}
      </p>,
    );
  }

  return (
    <div className="space-y-2.5">
      {blocks}
      {isStreaming && (
        <span className="inline-block h-3.5 w-[2px] animate-pulse bg-kaiju-blue align-middle" />
      )}
    </div>
  );
}
