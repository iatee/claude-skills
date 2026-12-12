# Runtime and operations

Sections 1-3 are the runtime (where the code runs); 4-6 are operations (noticing and recovering). Stack-specific traps are in stacks.md.

Much of this lives outside the repo. Check what the repo shows (Dockerfiles, compose, proxy config, scripts, docs); for the rest, write a **verify on the server** item with the exact command or settings screen, and leave the chapter unconfirmed until the user reports back.

## 1. Containers

- Run as a non-root user (`USER` in the Dockerfile); read-only root filesystem where possible (`read_only: true` plus `tmpfs` for scratch).
- `cap_drop: [ALL]`, add back only what's needed; `security_opt: [no-new-privileges:true]`; never `privileged`, never the Docker socket in an app container.
- Minimal images (distroless, alpine or `-slim`), multi-stage builds so compilers and dev dependencies don't ship; base images pinned by version or digest and rebuilt regularly.
- No secrets in `ENV`, `ARG` or layers (`docker history` shows them).
- Resource limits (memory, CPU, pids) so one container can't starve the host.
- Healthcheck and restart policy.

## 2. Network and TLS

- Only the reverse proxy publishes ports; app and database containers use internal networks. Remember Docker's published ports bypass ufw.
- TLS 1.2 or 1.3 only, automatic certificate renewal, HTTP redirected to HTTPS.
- Admin interfaces (Coolify, Proxmox, Portainer, database UIs, Traefik dashboard) reachable only over Tailscale or a VPN, never on a public hostname; with MFA where offered.
- Tailscale ACLs least-privilege with tags; Funnel only for what is meant to be public.
- Outbound traffic: if an app has no reason to reach the internet (or the metadata endpoint), block it; that kills most SSRF and exfiltration chains.
- DNS: no dangling CNAMEs to deleted services (subdomain takeover); CAA record for your CA.
- Email domain: SPF, DKIM and DMARC (at least `p=quarantine`) so nobody sends mail as you.

## 3. Hosts and homelab

- SSH: keys only, no root login, not exposed publicly (Tailscale SSH or a VPN).
- Automatic security updates for the OS (unattended-upgrades), and a habit for Proxmox and container updates.
- Separate VMs or LXCs per trust level: public-facing apps away from backups, secrets and the management plane.
- Proxmox: API tokens per use with minimal roles; 2FA on the web UI; the host not on the same network segment as public services if avoidable.
- Full-disk encryption on laptops and machines that hold secrets or backups.

## 4. Logging and detection

You can't respond to what you can't see.

- Log security events with who, what, when, from where: logins (success and failure), MFA changes, password and email changes, role changes, access denied, admin actions, API key creation, data exports, payment events.
- Never log secrets, tokens, passwords, full card data or unnecessary personal data; mask them in the logger, not at each call.
- Logs kept somewhere the app can't delete (a separate service or host), with a retention period.
- Alerts for what matters, sent where you'll see them (mail, push, ntfy): bursts of failed logins, new admin, errors spike, unusual spend at paid APIs, a secret scanner hit, a new device on the tailnet.
- Uptime monitoring from outside the homelab.

## 5. Updates and dependencies in production

- Dependabot or Renovate PRs reviewed and merged weekly; critical advisories within days.
- A rebuild and redeploy picks up patched base images.
- Unused dependencies, features, routes and services removed: the attack surface you delete can't be attacked.

## 6. Incident readiness

A one-page `SECURITY.md` or `docs/incident.md` in the repo, filled with real values:

1. **Contacts and access:** where the provider dashboards are, who has access, where the 2FA recovery codes are.
2. **Key leaked:** for each secret from the inventory, how to rotate it and what to check afterwards (provider logs, unexpected usage, spend).
3. **Account takeover or data breach:** revoke sessions (how), lock the account, preserve logs, assess what was accessed, notification duties (data-crypto.md section 4).
4. **Server compromised:** isolate (Tailscale off, ports closed), snapshot for analysis, rebuild from clean images and backups, rotate everything that server could read.
5. **Restore:** the exact restore commands and the last tested restore date and duration.

For public repositories also a vulnerability disclosure note (`SECURITY.md` with a contact or GitHub private vulnerability reporting turned on).

`--deep`: walk scenarios 2 and 5 on paper against the real setup and record each step that didn't work or wasn't documented.

ASVS chapters: Configuration, Security Logging and Error Handling, Secure Coding and Architecture.
