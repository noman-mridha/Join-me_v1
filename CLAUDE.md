# Join Me: rules for Claude Code

@AGENTS.md

These rules are permanent. Read PLAN.md fully before any work; it is the source of truth for scope, schema, security rules and screens.

- Follow PLAN.md. If something is unclear or missing, ask instead of guessing.
- Mobile-first: design at 375px wide, touch targets at least 44px, desktop shows the same centred column.
- TypeScript strict mode. No `any`.
- Server Components for reads, Server Actions for writes. Client Components only where PLAN.md allows them.
- Never use the Supabase secret / service_role key anywhere in the code.
- Never show full names, addresses or locations. Only first name and area.
- All times are shown in Asia/Dhaka.
- Commit after each working step.
