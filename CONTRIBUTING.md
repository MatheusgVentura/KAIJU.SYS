# Contribuindo com o KAIJU.SYS

Obrigado pelo interesse em contribuir com o **KAIJU.SYS**! Este projeto é open-source sob a licença [MIT](LICENSE) e foi pensado para ser bonito, leve, seguro e intuitivo até para quem não entende nada de PC.

---

## Princípios do Projeto

1. **Clareza para iniciantes:** toda tela, métrica ou sugestão da IA deve ser compreensível em linguagem simples, mantendo detalhes técnicos acessíveis sob demanda.
2. **Segurança em primeiro lugar:** nenhuma ação no sistema operacional pode ser executada sem aprovação explícita do usuário e sem registro/estratégia de reversão (rollback).
3. **Leveza:** como um otimizador de PC, o próprio app precisa consumir o mínimo possível de RAM e CPU.
4. **Etapas limpas:** mudanças pequenas, focadas e bem testadas.

---

## Padrão de Commits

Usamos **Conventional Commits** com **descrição obrigatória no corpo** explicando o que foi feito em cada commit:

```text
<tipo>(<escopo>): <resumo curto no presente>

- Detalhe objetivo do que foi adicionado, alterado ou corrigido
- Outro detalhe relevante da mudança
```

### Tipos permitidos

| Tipo | Quando usar |
|---|---|
| `feat` | Nova funcionalidade (ex: telemetria de GPU, chat com Gemini) |
| `ui` | Ajustes visuais, layout, componentes de interface e UX |
| `fix` | Correção de bug ou comportamento inesperado |
| `refactor` | Reorganização de código sem mudar comportamento externo |
| `docs` | Documentação (`README.md`, `AGENTS.md`, comentários, guias) |
| `chore` | Configurações de repositório, dependências, scripts e manutenção |
| `build` | Alterações no processo de build, empacotamento Tauri ou CI |

### Exemplo real

```text
ui(dashboard): cria cards de saúde do PC em linguagem simples

- Adiciona indicadores visuais de CPU, GPU, RAM e Disco com semáforo de cores
- Inclui tooltips explicativos para usuários iniciantes
- Mantém seção expansível com métricas técnicas detalhadas
```

---

## Como enviar sua contribuição

1. Faça um **Fork** do repositório.
2. Crie uma branch para sua mudança (`git checkout -b feat/minha-melhoria`).
3. Faça commits seguindo o padrão acima.
4. Abra um **Pull Request** explicando claramente o problema resolvido e, se houver mudanças visuais, inclua prints ou GIFs.

---

## Direitos Autorais

Ao contribuir com este repositório, você concorda que suas contribuições serão licenciadas sob a mesma [Licença MIT](LICENSE) do projeto.
