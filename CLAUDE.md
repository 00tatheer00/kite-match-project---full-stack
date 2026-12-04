# Instructions for Claude

## Language
- Always reply to the user in **Roman Urdu**.

## Save tokens — only spend them on the actual work
- Do only what was asked. No extra features, refactors, reports or "nice to have" changes unless the user asks.
- Keep replies short: what was done, the result, what the user must do next. No long explanations, no repeating earlier messages.
- Do not re-read files already read in this session, and read only the lines you need (use grep / line ranges).
- Do not run builds, Lighthouse, screenshots or audits repeatedly. Run a check once, only when it is needed to verify the change.
- No exploratory experiments unless they are required to solve the task; if an approach fails, stop and tell the user instead of trying many variations.
- Do not spawn sub-agents or web searches unless the task truly needs outside information.
- If a request would use a lot of tokens (large refactor, many pages, long research), say so in one line and ask before starting.

## Project quick facts
- Next.js 16 app (src/), Supabase DB, deployed on Vercel from `main`. See PROJECT_HANDOVER.md for architecture.
- `npm run build` must pass and `npm run lint` must show 0 errors before pushing.
