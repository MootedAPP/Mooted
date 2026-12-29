# Security policy

## Reporting a vulnerability

Email **contact@mooted.app** with the subject "Security report". This is the same address the Mooted security page (`content/pages/security.md`) publishes. Include what you found, the steps to reproduce it, and which account or server you tested on (use your own accounts only).

Please do not open a public issue or post details until we have had a chance to fix the problem. Do not access other people's data, run denial-of-service tests against the live service, or send spam while testing.

## Supported versions

We support the live service at [mooted.app](https://mooted.app). Once the source is published, support covers the current `main` branch and deployments built from it.

## Deployment notes

Operators of a self-hosted copy should read `docs/SELF-HOSTING.md`, `deploy/` and `SECURITY-HARDENING.md`. Never commit `.env` files, databases, backups or origin addresses.
