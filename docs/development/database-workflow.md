# Database & Prisma Migration Workflow

All database models and migrations live in `packages/database/prisma/`.

## Adding Models in Future Modules

1. Pull the latest `develop` branch before editing `packages/database/prisma/schema.prisma`.
2. Add or update only the models belonging to your module.
3. Run `pnpm db:migrate -- --name <descriptive_migration_name>` locally to generate the SQL migration and regenerate Prisma Client.
4. Commit both `schema.prisma` and the generated `prisma/migrations/` folder.
5. Never edit an already-committed migration file; create a new migration instead.
6. In CI/production, run `pnpm db:migrate:deploy` to apply pending migrations.
