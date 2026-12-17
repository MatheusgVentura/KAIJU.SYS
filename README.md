<p align="center">
  <img src="assets/kaiju-logo.png" alt="KAIJU.SYS Logo" width="180" />
</p>

<h1 align="center">KAIJU.SYS</h1>

<p align="center">
  <strong>Monitoramento de hardware e otimização de Windows assistida por IA — simples para iniciantes, poderoso para entusiastas, com controle total do usuário.</strong>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/Licen%C3%A7a-MIT-00F0FF?style=flat-square" alt="Licença MIT" /></a>
  <img src="https://img.shields.io/badge/Plataforma-Windows-0D1015?style=flat-square&logo=windows" alt="Windows" />
  <img src="https://img.shields.io/badge/Stack-Tauri%20v2%20%7C%20React%20%7C%20Rust-131820?style=flat-square" alt="Stack" />
  <img src="https://img.shields.io/badge/Vers%C3%A3o-v0.1.0-38E8FF?style=flat-square" alt="v0.1.0" />
</p>

---

## O que é o KAIJU.SYS?

O **KAIJU.SYS** é um aplicativo desktop open-source para Windows que une duas coisas que normalmente são difíceis de usar: **entender a saúde do seu PC** e **otimizá-lo com segurança**.

- **Feito para quem não entende de PC (e para quem entende também):** a interface traduz métricas técnicas em diagnósticos claros (*Saudável*, *Esquentando*, *Memória cheia*), mantendo os dados avançados (estilo CPU-Z / GPU-Z / HWInfo) a um clique de distância.
- **IA Especialista com sua própria chave (BYOK):** conecte sua chave de API do **Google Gemini**, **Anthropic Claude**, **OpenAI (GPT)**, **xAI (Grok)** ou provedores compatíveis com OpenAI (**OpenRouter, DeepSeek, Ollama** local). Suas credenciais ficam protegidas no **Windows Credential Manager**.
- **Você sempre no controle (Human-in-the-Loop):** a IA nunca altera nada no seu PC sozinha. Toda otimização aparece em um card claro explicando *o que melhora*, *o nível de risco* e *se dá para desfazer*, exigindo sua aprovação manual.
- **Auditoria & Rollback em 1 clique:** cada alteração salva um backup automático do estado anterior e registra um log completo em SQLite local para reversão segura.

---

## Stack Técnica

- **Backend / Desktop:** [Tauri v2](https://v2.tauri.app/) (Rust) — leve e com consumo mínimo de memória.
- **Frontend:** React + TypeScript + Tailwind CSS (Vite).
- **Persistência local:** SQLite (logs de auditoria e snapshots de rollback).
- **Segurança:** Windows Credential Manager para armazenamento seguro de chaves de API.

---

## Como Executar e Gerar o Instalador

### Pré-requisitos
- [Node.js 20+](https://nodejs.org/)
- [Rust (rustup + cargo)](https://rustup.rs/)
- Windows 10/11 com WebView2 (já incluso no Windows moderno)

### Desenvolvimento
```bash
npm install
npm run tauri dev
```

### Build de Produção (`.exe` NSIS e `.msi`)
```bash
npm run tauri build
```
Os instaladores são gerados em `src-tauri/target/release/bundle/nsis/` e `src-tauri/target/release/bundle/msi/`.

---

## Roadmap

- [x] **Etapa 0 — Fundação do Repositório:** blueprint, identidade visual, licença MIT e guia de contribuição.
- [x] **Fase 1 — Fundação & Estética:** app Tauri v2 + React + Tailwind v4, tema KAIJU.SYS (Dark & Light), janela frameless autoral e ícones oficiais.
- [x] **Fase 2 — Telemetria Real:** coleta nativa em Rust de CPU (`GetSystemTimes`), GPU (NVIDIA/WMI), RAM, discos, plano de energia e processos.
- [x] **Fase 3 — Motor de IA (BYOK) & Chat:** cofre multi-chave no Windows Credential Manager, busca dinâmica de modelos, histórico com pastas no Kaiju articulado e seletor flutuante no chat.
- [x] **Fase 4 — Ações Aprováveis, Logs & Rollback:** catálogo de otimizações seguras em Rust, executor PowerShell revisável, Action Cards no chat, auditoria em SQLite local, rollback em 1 clique e Ponto de Restauração.
- [x] **Fase 5 — Polimento & Build:** bandeja do sistema (system tray), otimização de release (`LTO` + `strip`) e instaladores Windows (`.exe` / `.msi`).

---

## Como Contribuir

Contribuições são muito bem-vindas! Leia o nosso [Guia de Contribuição](CONTRIBUTING.md) para conhecer o padrão de commits e o fluxo do projeto.

---

## Licença & Direitos Autorais

Distribuído sob a licença **MIT**. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

**Copyright © 2026 Matheus Ventura.**
