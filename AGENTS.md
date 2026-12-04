# Repository guidance

- Preserve the offline-first experience and existing simulator behavior unless the user explicitly requests a product change.
- Keep official results, user-picked outcomes, and probability simulations as distinct data sources.
- Validate external event data before applying it. Never treat mock data as live data.
- Do not commit API keys, access tokens, signing keys, generated APKs, build outputs, or machine-local SDK/cache files.
- Keep provider attribution and source/rights notes current when modifying integrations.
- For code changes, use the existing modules and data schemas; avoid broad rewrites.
- Run the relevant Node tests and Android build when asked to validate changes. Do not add secrets to tests or fixtures.
