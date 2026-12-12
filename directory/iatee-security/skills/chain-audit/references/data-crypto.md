# Data, secrets and crypto

## 1. Secrets lifecycle

Finding a leaked key is step one; the lifecycle decides whether the next leak hurts.

- **Inventory:** every secret the app uses (env vars, config, CI secrets, deploy keys, OAuth client secrets, database passwords, signing keys). Note where each lives, who can read it, and how to rotate it.
- **Storage:** in env vars or a secret store (Coolify secrets, Docker secrets, GitHub encrypted secrets, a vault); never in the repo, image layers, client bundles or logs. `.env` in `.gitignore` and `.dockerignore`.
- **Separation:** different secrets for dev, staging and production; test keys for payment providers outside production.
- **Scope:** each key with the narrowest permissions and, where the provider allows, IP or referrer restrictions and spending limits.
- **Rotation:** can each key be rotated without downtime? Signing keys support a key id (`kid`) so old and new verify during rollover.
- **Fail closed:** the app refuses to start without a required secret; no fallback like `process.env.SECRET || "dev-secret"`.

## 2. Cryptography

Prefer platform libraries; never invent schemes.

- Symmetric encryption: AES-256-GCM or ChaCha20-Poly1305 with unique nonces (random 96-bit for GCM, or a library that manages them, like libsodium's secretbox). No ECB, no CBC without a MAC, no reused nonces.
- Randomness: the OS CSPRNG (`crypto.randomBytes`/`randomUUID`, `secrets`, `RandomNumberGenerator`). Never `Math.random`, `random`, `Random` for tokens, ids or codes.
- Comparison of secrets in constant time (`timingSafeEqual`, `hmac.compare_digest`, `CryptographicOperations.FixedTimeEquals`).
- Signatures and MACs: HMAC-SHA256 or Ed25519; check the algorithm the verifier accepts.
- Password hashing: see identity-access.md. Hashes for integrity (SHA-256) are not password hashes.
- Keys for encrypting data at rest are not stored next to the data they protect.
- `--deep`: list every crypto call site and check each against this section.

## 3. Personal data

- **Inventory:** which fields are personal data, which are sensitive (health, religion, biometrics, etc.), where they're stored, copied (logs, analytics, error trackers, backups, AI prompts) and sent (third-party APIs).
- **Minimization:** collect only what a feature needs; don't send whole records to analytics or to a model when one field would do.
- **Access:** personal data endpoints are in the authorization matrix; exports and admin views too.
- **Encryption:** in transit always (TLS, also to the database when it isn't on the same host); at rest for sensitive fields and for third-party tokens.
- **Retention and deletion:** a defined period, and account deletion that removes or anonymizes data everywhere it was copied (backups expire on their own schedule; say so in the privacy notice).
- **Transfers:** services abroad (US AI providers, analytics) are named in the privacy notice; check the provider's data processing terms and whether it trains on your data.

## 4. Privacy law (Switzerland and EU, in general terms)

Not legal advice; flag what to check and suggest a professional when the stakes are high.

- Switzerland: the revised Federal Act on Data Protection (nDSG/revDSG, in force since 1 September 2023) requires privacy by design and by default, a privacy notice, data security proportionate to the risk, and reporting breaches likely to cause high risk to the FDPIC as soon as possible.
- EU users: the GDPR applies when you offer services to people in the EU; breach notification within 72 hours, data subject rights (access, deletion, portability), a legal basis for each processing.
- Practical checks: is there a privacy notice that matches what the code actually does (third parties included)? Can a user export and delete their data? Is there a way to know about a breach (see runtime-ops.md section 4)?

## 5. Backups

- Backups exist for every store that matters (database, uploads, config, secrets in their vault), follow 3-2-1 (three copies, two media, one off-site), and are encrypted.
- The app's credentials can't delete or overwrite backups (ransomware and "my own mistake" both count); at least one copy is immutable or offline.
- A restore has been tested, with the time it took written down. An untested backup is a hope.

ASVS chapters: Cryptography, Data Protection, Configuration (secrets).
