# Security Policy

## Supported versions

Security fixes land on `main`. There are no maintained release branches.

## Reporting a vulnerability

Please do **not** open a public issue.

Use GitHub's private reporting: go to the repository's **Security** tab → **Report a vulnerability**. Include:

- what the issue is and where it lives (file, route, function)
- steps to reproduce or a proof of concept
- the impact you believe it has

You can expect an acknowledgement within a few days. Once a fix is available we will credit you in the release notes unless you prefer otherwise.

## What is in scope

- Authentication and authorization bypasses
- Row level security gaps in `supabase/schema.sql`
- SQL injection, XSS or SSRF in app code and Netlify Functions
- Exposure of `SUPABASE_SERVICE_ROLE_KEY` or other secrets to the client bundle
- Rate-limit bypass in `netlify/functions/_shared/rateLimiter.js`

## What is out of scope

- Findings from automated scanners without a demonstrated impact
- Issues that require a compromised device or an already-leaked credential
- Missing security headers on a local development server
- Denial of service caused by unrealistic request volumes

## Handling secrets

If you believe a key has been committed, report it privately and rotate it in Supabase immediately — assume any committed key is compromised.
