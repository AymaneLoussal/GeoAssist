# Development instructions

- Write basic, clean, understandable JavaScript that a junior developer can follow.
- Use clear variable and function names and minimal or no comments.
- Avoid unnecessary abstractions, generic helpers, design patterns, and dependencies.
- Follow KISS, DRY, SRP, and YAGNI.
- Preserve the existing project architecture and use simple async/await.
- Respect security and business rules.
- Do not introduce Docker or rewrite working code without a clear reason.
- Never commit secrets or environment credentials.

## Git and Jira workflow

- Use GitHub Flow. For each Jira task or subtask, read its description and acceptance criteria, check Git status and inspect the existing implementation.
- Move the issue to In Progress and create or reuse an appropriate feature branch.
- Implement the smallest complete solution, run relevant tests and review the diff.
- Commit each completed subtask separately with a conventional commit containing the Jira key, then push it.
- Keep related backend and frontend subtasks on the same feature branch.
- Update Jira to reflect actual results and report completed work.
- Create a pull request for each completed feature. Merge only when acceptance criteria pass, tests succeed and there are no conflicts. If pull request tools are unavailable, provide the compare URL.
- Preserve local changes and database records. Never force push or rewrite Git history.
- Intervention creation must follow `backend/INTERVENTION_SITE_CONSISTENCY.md` so concurrent site edits remain consistent.
