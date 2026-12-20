# Git Workflow & Collaboration

## Branches

- `main`: Production-ready code. Protected; merges only via Pull Request from `develop` or hotfix branches.
- `develop`: Integration branch for completed features.
- `feature/<module-or-ticket>-<short-description>`: Feature branches created from `develop`.
- `fix/<ticket>-<short-description>`: Bug-fix branches created from `develop`.

## Commit Message Convention

Follow Conventional Commits:
- `feat(scope): add feature`
- `fix(scope): fix bug`
- `chore(scope): maintenance task`
- `docs(scope): documentation update`
- `refactor(scope): code refactoring`
- `test(scope): add or update tests`

## Pull Requests

- Target `develop` (or `main` for release PRs).
- Ensure `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` pass before requesting review.
