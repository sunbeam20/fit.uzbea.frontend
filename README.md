# StockOps web app (fit.uzbea frontend)

Next.js 15 (App Router) + Tailwind v4 + RTK Query front end for StockOps: an admin app plus a full-page POS. It talks to the StockOps API (`fit.uzbea.backend`).

## Run locally

```bash
cp .env.example .env.local    # NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:3001/api
npm install
npm run dev                   # http://localhost:3000
```

Sign in with a seeded account (local only): `admin@example.com` / `admin123`.

If you move route folders, stop the dev server and delete `.next` before starting it again. Turbopack can keep serving the old layout otherwise.

## Checks

| Command | What it does |
|---|---|
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint; the codebase has 0 problems, so keep it that way |
| `npm run ci` | Typecheck, lint and production build. CI runs it on every push. |

Don't run `next build` in the same folder as a running dev server: both write to `.next`.

## Code layout

```
src/
  app/
    (public)/login, register      sign-in screens (signed-in users are sent on)
    (admin)/<module>/…            sidebar + top bar layout; thin route files
    (pos)/pos                     full-page POS, sellers only (policy salesWrite)
    layout.tsx                    fonts, theme script (no flash), store, auth bootstrap
  features/<module>/              api.ts (typed RTK Query endpoints) + list / detail / form views
                                  dashboard, sales, products, purchases, purchase-returns,
                                  sales-returns, exchanges, services, expenses, settings, pos
  components/
    ui/                           design-system primitives (Button, Card, Field, Modal,
                                  Money, Badge, AppTable, Toaster, ConfirmDialog, Skeleton…)
    patterns/                     ListPage + useListState, DetailPage + MetaCard (spec §9)
    shell/                        AdminShell, sidebar, top bar, guards, session, theme toggle
  lib/                            format (৳ money, Asia/Dhaka dates), access (role policies,
                                  mirrors the API), nav, theme, apiError, statusTone, config
  state/                          RTK store, auth slice, base API (connection + cache tags)
```

## Conventions

- **Colours:** only the design tokens (`var(--…)` in `app/globals.css`, light and dark). No raw colours.
- **Money:** `formatMoney` / `<Money>` (৳, Bangladeshi grouping, whole taka).
- **Dates:** `formatDate` / `formatDateTime` (Asia/Dhaka).
- **API endpoints:** each module adds its own with `api.injectEndpoints`, typed from the backend's real responses. Endpoint names are prefixed per module.
- **Role checks:** hide actions a role can't use with `useSession().allowed(policy)`. The API enforces the same rules; when roles change, update `lib/access.ts` to match `server/src/auth/roles.ts`.
- **Messages:** toasts for results, `ConfirmDialog` for destructive actions, and `apiErrorMessage(err)` for server messages. No `alert` / `confirm`.
- **Accessibility:** a `Field` label for every input, `aria-label` on icon-only buttons, and colour is never the only signal.

The workspace `docs/PHASE5_MODULE_BRIEF.md` has the full checklist for building a module page.
