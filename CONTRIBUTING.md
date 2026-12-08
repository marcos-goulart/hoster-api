# Guia de Contribuição — Hoster API

Obrigado pelo interesse em contribuir com a **Hoster API**! Siga as diretrizes abaixo para manter a qualidade, padronização e rastreabilidade do código.

## Fluxo de Branches e Pull Requests

1. Crie uma branch a partir de `main` usando um prefixo semântico:
   - `feat/<nome>` para novas funcionalidades
   - `fix/<nome>` para correções de bugs
   - `chore/<nome>` para manutenção, refatoração, lint e CI/CD
   - `docs/<nome>` para atualizações de documentação
2. Mantenha os Pull Requests focados e com descrição clara do contexto, alterações e evidências de teste.
3. Todo PR direcionado à `main` deve passar obrigatoriamente pela pipeline de CI (`prisma validate`, `lint`, `typecheck`, `npm audit` e `test:coverage`).

## Padrão de Commits (Conventional Commits)

Utilizamos o padrão [Conventional Commits](https://www.conventionalcommits.org/):

```text
<tipo>(<escopo opcional>): <descrição curta no imperativo>
```

Exemplos:
- `feat(bookings): adicionar validação Zod na criação de reservas`
- `fix(health): retornar 503 quando o banco estiver inacessível`
- `chore(ci): configurar pipeline de cobertura e dependabot`
- `docs(readme): documentar variáveis de ambiente no .env.example`

## Qualidade Estática e Testes

Antes de abrir um PR, execute localmente:

```bash
npm run lint
npm run typecheck
npm run build
npm run test:coverage
```

- **ESLint:** proíbe `any` explícito (`@typescript-eslint/no-explicit-any: "error"`) e variáveis não utilizadas.
- **Prettier & EditorConfig:** execute a formatação consistente com 2 espaços, aspas duplas e LF.
- **Testes:** novos endpoints, regras de negócio e validações devem incluir testes automatizados em `src/tests/`.
