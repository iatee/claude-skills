# Getting and running the scanners

## Getting them

Get missing tools without polluting the machine: Docker images (`ghcr.io/gitleaks/gitleaks`, `aquasec/trivy`, `semgrep/semgrep`), `pipx run`/`uvx` (zizmor, pip-audit, semgrep), release binaries from GitHub into a scratch folder (version from `gh api repos/OWNER/REPO/releases/latest`, or `git ls-remote --tags https://github.com/OWNER/REPO | sort -V | tail -1` when the API is blocked), or a package manager the user already uses. Ask before installing anything globally, and never install tools inside the audited repo. A tool that can't be had is listed as "not run" with what replaced it (e.g. "secrets: searched by reading code only"), never replaced by a guess.

## Semgrep offline

If semgrep.dev is unreachable, clone `github.com/semgrep/semgrep-rules`, keep only the `*.yaml` rule files for the repo's languages that contain `category: security` (`grep -rl 'category: security'`), and pass those with `--config`. On a small TypeScript app this took the result from 256 style and i18n hits to 3 reviewable ones.

## Paths and fallbacks

- Paths you may not read (vendored secrets, someone else's data, calibration answer keys): copy the repo to a scratch folder without them (`tar --exclude=…`) and point every scanner and grep at the copy. History scans can't exclude paths; skip them and say so.
- Fallbacks when a tool can't be had: trivy without its vulnerability database (download blocked) still runs `trivy config` with built-in checks, so use the language's own audit tool for dependencies and note "trivy fs: DB unavailable"; for secrets, semgrep's secret rules plus `git log -p` grepped for key formats, including JSON/JWK private keys (`"kty"` together with `"d":`), which neither catches by default; for pip-audit on conflicting pins, audit the pinned subset with `--no-deps --disable-pip` and list the rest as not audited; zizmor with `--offline` when the GitHub API is unreachable.
