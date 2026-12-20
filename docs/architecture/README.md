# Architecture Overview

AKDM Supermarket is a pnpm + Turborepo monorepo containing three applications and six shared packages:

- `apps/customer`: Next.js App Router customer storefront (port 3000)
- `apps/admin`: Next.js App Router admin portal (port 3001)
- `apps/api`: NestJS centralized backend API (port 4000, global prefix `/api`)

## Shared Packages

- `@akdm/database`: Centralized Prisma schema, generated Prisma Client, and `checkDatabaseConnection` helper.
- `@akdm/shared-types`: Shared TypeScript interfaces (`ApiResponse`, `ApiError`, `HealthCheckResult`).
- `@akdm/validation`: Shared Zod schemas and validation utilities.
- `@akdm/ui`: Shared React UI components (`Button`, `Card`, `cn`) built with Tailwind CSS and Lucide React.
- `@akdm/eslint-config`: Shared ESLint 9 flat configurations (`base`, `next`, `nest`).
- `@akdm/typescript-config`: Shared strict TypeScript configurations (`base`, `nextjs`, `nestjs`, `react-library`).
