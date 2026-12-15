# KAIJU.SYS — Blueprint & Contexto do Projeto

> Documento de contexto para desenvolvimento passo a passo do **KAIJU.SYS**.
> **Regra de ritmo:** trabalhar com calma, fase por fase, alinhando decisões e validando cada entrega com o usuário antes de avançar para a próxima etapa.

---

## 1. Visão Geral

**KAIJU.SYS** é um software desktop para Windows focado em **monitoramento de hardware** e **otimização assistida por IA** com controle total do usuário:

- **Telemetria avançada (estilo CPU-Z / GPU-Z / HWInfo):** exibe especificações completas e sensores em tempo real (CPU, GPU, temperaturas, clocks, RAM, discos, processos, apps de inicialização e plano de energia).
- **Aba de Chat com IA Especialista em Otimização (BYOK — Bring Your Own Key):** o usuário conecta sua própria chave de API (**Gemini, Claude, OpenAI/GPT, Grok** ou qualquer provedor **OpenAI-compatible** como OpenRouter, DeepSeek ou Ollama local).
- **Aprovação Explícita (Human-in-the-Loop):** a IA analisa os dados reais da máquina e propõe otimizações, mas **nunca executa nada sozinha** — toda ação exige aprovação manual do usuário.
- **Auditoria Completa & Rollback Automático:** toda mudança gera log detalhado (o quê, quando, antes/depois, saída) e salva backup automático do estado anterior para reversão segura.

---

## 2. Identidade Visual & Direção Artística (Regra Permanente)

Baseada na logo oficial recortada em `assets/kaiju-logo.png` (cabeça geométrica de Kaiju em branco gelo/titânio com olhos azul clarinho, sem fundo preto).

### Direção Artística (Obrigatória em toda tela, aba ou componente)
- **Estética:** fusão de **Swiss Design**, **minimalismo industrial**, **precisão tecnológica** e **sofisticação editorial** (referências de rigor e refinamento: Linear, Raycast, Arc, Vercel e softwares da Teenage Engineering — sem copiar suas interfaces, mantendo identidade própria **KAIJU.SYS**).
- **Paleta enxuta (Regra 90 / 8 / 2):** predominantemente neutra e silenciosa, com **um único acento azul clarinho** (`#38E8FF`) usado com precisão cirúrgica e **sinalização âmbar/vermelha apenas quando há alerta real** (o estado saudável é silencioso, não verde neon).

| Token | Hex | Uso |
|---|---|---|
| `canvas` | `#08090C` | Fundo principal do aplicativo |
| `surface` | `#0C0E13` | Rail lateral e painéis secundários |
| `elevated` | `#12161F` | Estados de foco, hover sutil e áreas interativas |
| `hairline` | `#1C2028` | Divisores estruturais `1px` |
| `ink-primary` | `#F2F4F8` | Texto principal e métricas em destaque |
| `ink-secondary` | `#8A93A2` | Textos de apoio e contexto humano |
| `ink-tertiary` | `#525A68` | Micro-labels técnicas em caixa alta (`10px`, tracking largo) |
| `kaiju-blue` | `#38E8FF` | Único acento principal (indicador ativo, destaque primário, ação crítica) |
| `signal-warn` | `#E5A024` | Exclusivo para alertas reais (ex: disco quase cheio, temp. elevada) |
| `signal-danger` | `#E5484D` | Exclusivo para falhas ou risco crítico |

### Composição, Hierarquia & Tolerância Zero a AI Slop
- **Estrutura sem excesso de caixas:** separar seções por **ritmo tipográfico, escala, espaço negativo e divisores hairline `1px`**, não por grades previsíveis de cards arredondados.
- **Tolerância ZERO a AI Slop — expressamente proibido:**
  - Cards dentro de cards ou transformar todo elemento em caixa arredondada.
  - Gradientes genéricos, excesso de neon, glow exagerado, glassmorphism ou sombras pesadas.
  - Estética gamer/cyberpunk caricata ou templates genéricos de dashboard SaaS.
  - Badges/pills decorativos, ícones ou textos de preenchimento sem função real.
  - Emojis como elementos de interface ou animações sem finalidade funcional.
- **Raios de curvatura moderados e consistentes:** `4px` a `6px` (precisão industrial), nunca bolhas genéricas.
- **Visualizações autorais:** indicadores e barras segmentadas personalizadas com tipografia **Geist** (interface e títulos) + **Geist Mono** (`tabular-nums` para métricas, labels técnicas e logs).
- **Navegação superior limpa:** barra de navegação no topo (`Saúde do PC`, `Especialista IA`, `Auditoria`, `Preferências`) sem enumerações e sem sidebar lateral desperdiçando espaço horizontal, acompanhada de status bar discreta no rodapé da janela.
- **Intuitivo para iniciantes, poderoso para avançados:**
  - **Camada Humana primeiro:** leitura imediata da saúde do PC em poucos segundos, em português claro, com modo **Simples / Técnico** sem poluição visual.
  - **IA integrada naturalmente:** conversa editorial limpa + proposta de otimização clara (impacto prático, risco, reversibilidade e ação técnica expansível sob demanda).
  - **Estados completos:** hover, focus, active, loading, warning, error, success e empty state com o mesmo rigor visual.

---

## 2.1. Fluxo de Trabalho, Commits & Licença

- **Ritmo:** desenvolvimento por etapas pequenas, validando cada entrega antes de avançar.
- **Commits padronizados (Conventional Commits):** todo commit deve usar prefixo padronizado (`feat`, `ui`, `fix`, `refactor`, `docs`, `chore`, `build`) com **título claro** e **corpo descritivo em tópicos** explicando exatamente o que foi feito.
- **Branch & Push:** push direto na `main` a cada entrega concluída.
- **Open-Source & Direitos Autorais:** projeto sob licença **MIT** (`Copyright (c) 2026 Matheus Ventura`), aberto para contribuições via `CONTRIBUTING.md`.

---

## 3. Stack Técnica (Definida)

- **Desktop / Backend:** **Tauri v2** (Rust) — consumo mínimo de RAM/CPU (essencial para um otimizador de PC).
- **Frontend:** **React + TypeScript + Tailwind CSS** (Vite).
- **Persistência local (Logs & Snapshots de Rollback):** **SQLite** local.
- **Segurança de Credenciais:** chaves de API armazenadas no **Windows Credential Manager** (nunca em texto puro em arquivos/localStorage).
- **Ambiente já verificado na máquina:**
  - Node `v24.14.0` / npm `11.9.0`
  - Rust `1.99.0` / Cargo `1.99.0`
  - Git `2.53.0` (Windows)
  - Repositório: `https://github.com/MatheusgVentura/KAIJU.SYS`

---

## 4. Arquitetura dos Módulos

### 4.1. Telemetria de Hardware
- **CPU:** modelo, arquitetura, núcleos/threads, clock atual/base, uso total e por núcleo, temperatura.
- **GPU:** modelo, fabricante, VRAM (usada/total), clock core/memória, uso %, temperatura, velocidade de fan (suporte NVIDIA/AMD/Intel).
- **Memória RAM:** usada/total, velocidade, uso por processos.
- **Armazenamento:** discos, espaço livre/usado, leitura/escrita e saúde/temperatura quando disponível.
- **Sistema:** versão do Windows, uptime, plano de energia ativo, apps de inicialização, processos com maior consumo.
- *Nota técnica:* para sensores completos de temperatura/voltagem no Windows (CPU/GPU/fans), avaliar coleta nativa (NVML/WMI/sysinfo) e/ou ponte leve com `LibreHardwareMonitor`.

### 4.2. Motor de IA (BYOK)
- Provedores suportados:
  - **Google Gemini**
  - **Anthropic Claude**
  - **OpenAI (GPT)**
  - **xAI (Grok)**
  - **Custom / OpenAI-Compatible** (URL base + modelo customizado: OpenRouter, DeepSeek, Ollama, LM Studio).
- **Persona:** Especialista sênior em otimização de Windows e hardware — direto, técnico, explica o *porquê* e o *ganho real* de cada sugestão, evita "placebos" e nunca sugere quebrar segurança crítica do sistema sem aviso claro.
- **Contexto automático:** envia sob demanda (ou anexado ao chat) um snapshot estruturado da máquina (specs, temperaturas, processos pesados, plano de energia, startup).

### 4.3. Execução Híbrida + Aprovação Explícita
- **Catálogo de Ações Seguras (pré-programadas e auditadas em Rust):**
  - Troca de Plano de Energia (ex: Alto Desempenho / Equilibrado / Ultimate Performance)
  - Gerenciamento de aplicativos de inicialização (desabilitar/reabilitar)
  - Limpeza segura de arquivos temporários e caches
  - Ajustes auditados de serviços/registro/rede com backup automático do valor anterior
- **Comandos PowerShell Revisáveis:**
  - Para casos avançados fora do catálogo, a IA pode propor um comando PowerShell com explicação, nível de risco e comando reverso sugerido.
- **Fluxo obrigatório:**
  1. IA propõe otimização → UI renderiza um **Action Card** (título, motivo, risco, preview exato do que vai mudar).
  2. Usuário clica em **Aprovar** ou **Recusar**.
  3. Se aprovado: app salva **snapshot de rollback** → executa → grava **log completo** → retorna resultado para o chat.

### 4.4. Auditoria, Logs & Rollback
- Aba dedicada de **Logs / Auditoria** com filtro por data, status e tipo de ação.
- Cada entrada registra: `timestamp`, `ação`, `origem (catálogo ou PowerShell)`, `estado anterior`, `estado aplicado`, `stdout/stderr`, `status`.
- **Rollback com 1 clique** para ações com snapshot salvo + opção de criar **Ponto de Restauração do Windows** antes de lotes de otimização.

---

## 5. Roadmap Sugerido (Passo a Passo)

1. **Fase 1 — Fundação & Estética:**
   - Inicializar Tauri v2 + React + TypeScript + Tailwind no repositório.
   - Configurar paleta KAIJU.SYS, navegação lateral (Dashboard, Chat IA, Logs & Rollback, Configurações) e ícones a partir de `assets/kaiju-logo.jpg`.
   - Validar o visual rodando localmente.
2. **Fase 2 — Telemetria Real (CPU-Z / GPU-Z / Sensores):**
   - Implementar coleta em tempo real no backend Rust + streaming para o frontend.
   - Montar telas e gráficos de CPU, GPU, RAM, Discos e Processos/Startup.
3. **Fase 3 — Motor de IA (BYOK) & Chat:**
   - Tela de Configurações para adicionar/testar provedores e salvar chaves no Windows Credential Manager.
   - Aba de Chat com streaming de resposta e injeção do snapshot real do PC.
4. **Fase 4 — Ações Aprováveis, Logs & Rollback:**
   - Catálogo de ações seguras + executor PowerShell revisável.
   - Action Cards no chat (Aprovar/Recusar) + banco SQLite de auditoria + botão de Desfazer (Rollback) + Ponto de Restauração.
5. **Fase 5 — Polimento & Build:**
   - Bandeja do sistema (system tray), otimização de uso de memória e empacotamento do instalador Windows (`.msi` / `.exe`).
