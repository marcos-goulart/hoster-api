# Changelog

Todas as mudanças notáveis deste projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/)
e este projeto adota o [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [1.1.0] - 2026-12-21

### Adicionado

- **Painel Administrativo (`/api/admin/*`)**: endpoints protegidos por `authMiddleware` e `requireAdmin` para dashboard executivo, KPIs financeiros, configurações dinâmicas do sistema (`SystemConfig`) e busca/auditoria operacional.
- **Ações Operacionais na Auditoria**:
  - `PATCH /api/admin/users/:id/role` com validação Zod (`GUEST`, `HOST`, `ADMIN`) e proteção contra auto-rebaixamento do administrador autenticado.
  - `POST /api/admin/bookings/:id/cancel` permitindo cancelamento administrativo (ignorando trava de 24h do hóspede), motivo opcional (`reason`) e disparo automático de notificação `BOOKING_CANCELLED`.
- **Testes de Integração**: cobertura das novas rotas e regras administrativas em `src/tests/admin.test.ts` (46 testes em 7 suítes).

### Corrigido

- **`GET /api/auth/me`**: passou a sincronizar/buscar o usuário no PostgreSQL via `userService.syncUser` para expor o campo `role` (e dados do banco) na raiz e dentro de `user`.

## [1.0.0] - 2026-12

### Adicionado

- **Arquitetura Base**: API REST em Node.js, TypeScript, Express e Prisma 7 com banco PostgreSQL Serverless (Neon Tech).
- **Autenticação & Segurança**: validação de JWT via Firebase Admin, Helmet, CORS restrito e hierarquia de erros tipados (`AppError`, `NotFoundError`, `ValidationError`, `UnauthorizedError`, `ConflictError`).
- **Domínio de Negócio**: endpoints de hotéis, busca/sugestões, favoritos, reservas transacionais com prevenção de overbooking (`totalUnits`), TTL de pagamento e Q&A (`HotelQuestion`).
- **Notificações**: persistência de notificações, recibos globais, gatilhos transacionais e canal de broadcast restrito a administradores.
- **Hardening & Qualidade**: validação de entrada com Zod (`validateRequest`), logging estruturado com Pino, ESLint/Prettier, CI/CD no GitHub Actions, Dependabot semanal e ~89% de cobertura de testes com Vitest + Supertest.
- **Deploy & Performance**: publicação no Render, compressão HTTP, cabeçalhos `Cache-Control` e queries enxutas com índices compostos.
