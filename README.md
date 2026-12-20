# AKDM Supermarket

Multi-application e-commerce platform built with a pnpm + Turborepo monorepo.

## Architecture

- **Customer Storefront** (`apps/customer`): Next.js App Router, Tailwind CSS, `@akdm/ui`, Lucide React (port `3000`)
- **Admin Portal** (`apps/admin`): Next.js App Router, Tailwind CSS, `@akdm/ui`, Lucide React (port `3001`)
- **Backend API** (`apps/api`): NestJS, Swagger/OpenAPI, Prisma ORM, MySQL (port `4000`, prefix `/api`)
- **Shared Packages** (`packages/*`): `@akdm/database`, `@akdm/shared-types`, `@akdm/validation`, `@akdm/ui`, `@akdm/eslint-config`, `@akdm/typescript-config`

## Prerequisites

- Node.js `>= 22.0.0`
- pnpm `>= 10.0.0`
- MySQL `8.0+`

## Installation & Setup

1. Clone the repository and install dependencies:
   ```bash
   pnpm install
   ```
2. Copy environment files and configure your local values:
   ```bash
   cp .env.example .env
   cp apps/api/.env.example apps/api/.env
   cp apps/customer/.env.example apps/customer/.env.local
   cp apps/admin/.env.example apps/admin/.env.local
   cp packages/database/.env.example packages/database/.env
   ```
3. Generate Prisma Client:
   ```bash
   pnpm db:generate
   ```

## Common Commands

- **Start all apps in development**: `pnpm dev`
- **Build all apps and packages**: `pnpm build`
- **Lint all workspaces**: `pnpm lint`
- **Type-check all workspaces**: `pnpm typecheck`
- **Run unit tests**: `pnpm test`
- **Run Playwright E2E tests**: `pnpm test:e2e`
- **Prisma Studio**: `pnpm db:studio`

## Documentation

- [Architecture Overview](docs/architecture/README.md)
- [API Conventions](docs/api/README.md)
- [Database & Prisma Workflow](docs/development/database-workflow.md)
- [Git Workflow](docs/development/git-workflow.md)
