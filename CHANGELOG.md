# Changelog

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e este projeto adere ao [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [1.0.0] - 2026-12-08

### Adicionado
- **Arquitetura REST Express 5 + Prisma 7 + PostgreSQL** com autenticação via Firebase Admin SDK (`authMiddleware` e `requireAdmin`).
- **Módulo de Hotéis e Acomodações (`/api/hotels`):** listagem com filtros avançados (cidade/estado, faixa de preço, hóspedes, comodidades, disponibilidade por datas), detalhes do hotel com quartos/avaliações e envio de dúvidas (`POST /api/hotels/:id/questions`).
- **Módulo de Reservas (`/api/bookings`):** criação idempotente com controle transacional de overbooking, expiração automática de `PENDING_PAYMENT` após 2 horas, confirmação, cancelamento com antecedência mínima de 24h, histórico e lembretes de pagamento.
- **Módulo de Notificações (`/api/notifications`):** notificações individuais e globais (`broadcast` restrito a `ADMIN`), leitura individual/em lote, exclusão isolada por usuário e gatilhos automáticos.
- **Módulo de Usuário e Sugestões (`/api/user/favorites`, `/api/searchSuggestions`):** gerenciamento de hotéis favoritos e autocomplete de destinos.
- **Validação & Erros Tipados:** schemas Zod por domínio em `src/schemas/`, middleware `validateRequest` (`400 VALIDATION_ERROR`) e hierarquia `AppError` (`NotFoundError`, `ValidationError`, `UnauthorizedError`, `ForbiddenError`, `ConflictError`).
- **Observabilidade & Health Check:** logging estruturado com Pino (`src/utils/logger.ts`), middleware de requisições HTTP (`requestLogger`) e health check com verificação real do PostgreSQL (`GET /api/health`).
- **Engenharia, Qualidade & CI/CD:** ESLint estrito, Prettier, EditorConfig, seed modularizado em `prisma/seeds/`, helpers puros em `src/utils/`, cobertura com `@vitest/coverage-v8`, GitHub Actions CI, Dependabot e documentação (`CONTRIBUTING.md`, `.env.example`).
