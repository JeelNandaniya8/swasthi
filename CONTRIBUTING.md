# Helping to build Swasthi

Thank you for being here. You do not need to write code to help: a wrong word in Gujarati or Hindi, or a moment where an older relative got stuck, is a real contribution. [Open an issue](https://github.com/JeelNandaniya8/swasthi/issues/new/choose) and tell us.

## Before you change something

- For anything larger than a small fix, open an issue first, so your effort is not lost.
- Read [the design philosophy](docs/DESIGN_PHILOSOPHY.md). One thing speaks at a time, nothing scores or shames, and a new page has to earn its place.
- Never use the live site as a test database, and never put real people's data in a test, a screenshot or an issue.

## What every change needs

1. English, Gujarati and Hindi. `locale-gu.js` and `locale-hi.js` hold the same keys.
2. Ownership checks on every new route, with a test that a second account is refused.
3. A numbered migration for any database change. Never edit one that has already run.
4. Large text, a keyboard and a 320 px screen still work.

## Checks

Set up the project as in the [README](README.md#run-it-yourself). Database tests need a throwaway PostgreSQL database whose name ends in `_test`.

```bash
export TEST_DATABASE_URL="postgresql://postgres@localhost/swasthi_test"
pytest -q
bash scripts/check_javascript.sh
python scripts/version_assets.py                      # after changing a script, a style or a page
SAATHI_UI_REVIEW=1 node tests/workspace_browser.cjs   # needs Playwright, see .github/workflows/ci.yml
```

In the pull request, say what a person can now do, what you tested, and what you did not.

Swasthi is under the [GNU AGPL, version 3](LICENSE). By opening a pull request you agree to share your change under the same licence.
