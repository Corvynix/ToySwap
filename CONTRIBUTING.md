# Contributing to ToySwap

Thanks for taking the time to contribute.

## Getting set up

```bash
git clone https://github.com/Corvynix/ToySwap.git
cd ToySwap
npm install
npm run dev
```

You do **not** need a Supabase project to work on the UI: without `NEXT_PUBLIC_SUPABASE_*` the app uses a mock client and renders empty states. For auth, uploads and real data, follow the setup section in the [README](README.md).

## Before you open a pull request

Run the same checks CI runs:

```bash
npm run lint
npm run type-check
npm test
npm run build
```

If your change touches user flows, run the smoke tests too: `npm run test:e2e`.

## Guidelines

- Keep pull requests focused. One behaviour change per PR.
- Add or update tests for anything that is not pure UI copy. Behaviour changes without a test are usually sent back.
- Match the existing structure: routes in `app/`, shared components in `src/components/`, Supabase access through `src/lib/supabase/`.
- Do not hardcode credentials. Anything `NEXT_PUBLIC_*` ends up in the browser bundle.
- Database changes belong in `supabase/schema.sql` with RLS policies for any new table.

## Commit messages

Conventional commits, please:

```
feat: add swap cancellation
fix: stop the admin redirect loop
docs: clarify storage bucket setup
test: cover the mock Supabase client
```

## Reporting bugs and proposing features

Use the issue templates. For a bug, include steps to reproduce, what you expected, and what happened. For a feature, describe the problem before the solution.

## Security

Do not open a public issue for a vulnerability. See [SECURITY.md](SECURITY.md).
