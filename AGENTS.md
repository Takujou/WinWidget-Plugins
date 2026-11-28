# Plugin examples

- This public repository contains example plugins and their API reference, extracted from WinWidget Desktop. Keep private application source and history out of it.
- Keep each plugin under `plugins/<id>/` with `plugin.toml` and its declared JavaScript entry point. Preserve existing plugin IDs, widget keys, and storage compatibility.
- Use the existing WinWidget plugin API and respect node, timer, storage, and network permission limits. Do not introduce browser or Node.js dependencies into plugins.
- Keep code and technical diagnostics in English. Interface text should honor `ctx.locale` where translated.
- Keep useful protocol and resource-limit comments; remove narration and comments that repeat the code.
- Validate JavaScript syntax and manifests. Do not add UI tests, README files, or process reports without a request.
- Ask about uncertain behavior and before pushing or publishing unless already authorized. Use the user's Git identity. Do not use worktrees or subagents.
- Use Conventional Commits: `feat`, `fix`, `refactor`, `perf`, `docs`, `build`, `ci`, or `chore`, with an optional scope and a short English summary. Keep unrelated changes in separate commits.
