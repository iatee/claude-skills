# Supply chain and CI baseline

## Supply chain checklist

- [ ] A lockfile is committed and CI installs from it (`npm ci`, `pip install --require-hashes` or `uv sync --locked`, `dotnet restore --locked-mode` with `RestorePackagesWithLockFile`).
- [ ] New dependencies are reviewed before merging: real package name (typosquats), maintainers and age, install scripts, whether a smaller or standard-library option exists. Fewer dependencies is a security control.
- [ ] Existing direct dependencies reviewed too, in every manifest (frontend `package.json` included): names one letter off a popular package (for each unfamiliar name, `npm view <name> maintainers repository.url version` or the registry page, compared with the package it resembles: a different maintainer pointing at the original's repository, or an odd version like `6.0.1000`, is a typosquat signal; check backup manifests in served folders too), packages abandoned for years, versions with published compromises, and anything the code doesn't import any more.
- [ ] Install scripts off where the stack allows (`npm ci --ignore-scripts`, then run the few needed ones explicitly).
- [ ] Dependabot or Renovate configured (below), including for GitHub Actions and Docker base images.
- [ ] `--deep`: an SBOM is produced for releases (`trivy fs --format cyclonedx --output sbom.json .` or `syft`), and release artifacts or images carry provenance (`actions/attest-build-provenance`, verified with `gh attestation verify`).
- [ ] Repository settings (tell the user; code can't change them): branch protection or a ruleset on `main` requiring the Security workflow and blocking force pushes; secret scanning with push protection; Dependabot alerts; private vulnerability reporting for public repos; 2FA on the GitHub account.
- [ ] `--deep`: the OpenSSF Scorecard (`ossf/scorecard-action`, or `scorecard --repo=github.com/OWNER/REPO` locally) for a second opinion on repository hygiene.

## Workflow checklist

Check every file in `.github/workflows/`:

- [ ] Top-level `permissions: contents: read` (or `{}`), widened per job only where needed.
- [ ] No `pull_request_target` or `workflow_run` that checks out PR code (`ref: ${{ github.event.pull_request.head.sha }}`) and then runs it or anything it controls (build scripts, `npm install`).
- [ ] No `${{ github.event.* }}`, `${{ github.head_ref }}` or other attacker-controlled values inside `run:`. Pass them through `env:` and use `"$VAR"`.
- [ ] Every third-party action pinned to a full 40-character commit SHA, with the version in a comment.
- [ ] Secrets used only in the jobs that need them; no `secrets: inherit` to reusable workflows you don't own.
- [ ] `actions/checkout` with `persist-credentials: false` unless a later step pushes.
- [ ] Self-hosted runners only on private repositories.
- [ ] Deploy jobs gated by environment protection or branch rules.

`zizmor` checks most of these automatically: `pipx run zizmor .github/workflows` (or `uvx zizmor`).

## Resolving action SHAs

Never write a SHA or version from memory. Resolve each at audit time:

```bash
# latest release tag
gh api repos/OWNER/REPO/releases/latest --jq .tag_name
# commit SHA for that tag (annotated tags are dereferenced with ^{})
git ls-remote https://github.com/OWNER/REPO "refs/tags/TAG" "refs/tags/TAG^{}"
```

Use the `^{}` line when it exists. Write `uses: OWNER/REPO@<sha> # <tag>`. Dependabot's `github-actions` ecosystem keeps SHA pins up to date.

## Security workflow template

Fill in each `<sha> # <tag>` from the commands above. Drop the jobs the stack doesn't need (no Dockerfile -> no container job; keep only the dependency lines for languages in the map). For public repositories, also suggest turning on CodeQL's default setup in the repository settings (free there; private repositories need GitHub Advanced Security, which is why the template uses Semgrep).

```yaml
name: Security

on:
  push:
    branches: [main]
  pull_request:
  schedule:
    - cron: "17 4 * * 1" # weekly, for new advisories in unchanged code

permissions:
  contents: read

jobs:
  secrets:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<sha> # <tag>
        with:
          fetch-depth: 0
          persist-credentials: false
      - name: Gitleaks
        run: |
          docker run --rm -v "$PWD:/repo" ghcr.io/gitleaks/gitleaks:<version> git /repo --redact --exit-code 1

  dependencies:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<sha> # <tag>
        with:
          persist-credentials: false
      # Keep only the lines for this stack.
      - run: npm ci --ignore-scripts && npm audit --omit=dev --audit-level=high
      - run: pipx run pip-audit -r requirements.txt
      - run: dotnet list package --vulnerable --include-transitive 2>&1 | tee audit.txt && ! grep -q "has the following vulnerable packages" audit.txt

  dependency-review:
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<sha> # <tag>
        with:
          persist-credentials: false
      - uses: actions/dependency-review-action@<sha> # <tag>
        with:
          fail-on-severity: high

  semgrep:
    runs-on: ubuntu-latest
    container: semgrep/semgrep:<version>
    steps:
      - uses: actions/checkout@<sha> # <tag>
        with:
          persist-credentials: false
      - run: semgrep scan --config auto --error --severity ERROR

  containers:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<sha> # <tag>
        with:
          persist-credentials: false
      - name: Trivy filesystem and config
        run: |
          docker run --rm -v "$PWD:/src" aquasec/trivy:<version> fs --scanners vuln,secret,misconfig --severity HIGH,CRITICAL --exit-code 1 /src

  workflows:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<sha> # <tag>
        with:
          persist-credentials: false
      - run: pipx run zizmor --min-severity medium .github/workflows
```

Pin container images by version too (`<version>` from the project's releases), or by digest for the strictest setup.

## Dependabot

`.github/dependabot.yml`, one entry per ecosystem in the repo, grouped so updates come as one PR per week:

```yaml
version: 2
updates:
  - package-ecosystem: github-actions
    directory: /
    schedule: { interval: weekly }
    groups: { actions: { patterns: ["*"] } }
  - package-ecosystem: npm # or pip, nuget, docker, gomod
    directory: /
    schedule: { interval: weekly }
    groups:
      minor-and-patch: { update-types: [minor, patch] }
```

Also suggest to the user (these are repository settings you can't change from code): secret scanning with push protection, Dependabot alerts, and branch protection requiring the Security workflow on `main`.
