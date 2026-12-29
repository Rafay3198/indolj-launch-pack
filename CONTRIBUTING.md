# Git rules

## Branches

`main` always works and is what gets deployed. Nobody commits to it directly: every change starts on its own branch and arrives through a pull request.

Name a branch `type/short-description`, in lowercase with hyphens:

| Type | For | Example |
|---|---|---|
| `feat/` | something new | `feat/dark-template` |
| `fix/` | a bug | `fix/android-splash-size` |
| `docs/` | documentation only | `docs/install-steps` |
| `refactor/` | same behaviour, better code | `refactor/zip-export` |
| `test/` | tests only | `test/footer-upload` |
| `chore/` | tooling, dependencies, CI | `chore/update-vite` |
| `hotfix/` | urgent fix for the live version | `hotfix/export-crash` |

```sh
git switch main && git pull
git switch -c feat/my-change
```

## Commits

Write `type: what changed`, or `type(area): what changed`:

```
feat(footer): add size slider
fix: keep file order after reload
```

- Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `style`, `perf`, `build`, `ci`, `revert`. A hotfix commit uses `fix`.
- First line: 72 characters at most, no full stop at the end.
- One subject per commit. If you need "and", make two commits.
- Never commit passwords, tokens or `.env` files. If one slips in, revoke it first, then remove it.

## Pull requests

1. Push the branch: `git push -u origin feat/my-change`.
2. Open a pull request into `main` and fill in the template.
3. Merge when CI is green and someone has reviewed it. Use **Squash and merge**, with a title that follows the commit format.
4. Delete the branch.

Never force-push to `main`.

## Releases

Tag `main` with a version: `vMAJOR.MINOR.PATCH`. Fixes raise the last number, features the middle one, and changes to exported file names or sizes the first one, because other projects depend on them.

## Automatic checks

`npm install` turns on the hooks in `.githooks`. They check the branch name and commit message, block commits and pushes to `main`, and run the type check and unit tests before a push.
