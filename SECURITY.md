# Security policy

## Supported versions

Security fixes go to the `main` branch and ship in the next store release. Only `main` and the latest release in the app store are supported.

## Report a vulnerability

Report a vulnerability privately through [GitHub private vulnerability reporting](https://github.com/mobilteknolojileri/hikayehane/security/advisories/new). If you can't use GitHub, email hikayehane@mobilteknolojileri.com instead. Never report a vulnerability in a public issue, pull request, or comment.

Describe what you found, the steps to reproduce it, and what an attacker could do with it.

## Scope

In scope:

- The code in this repository.
- The CI workflows and other automation in `.github/`.
- The production service the app talks to.
- Anything the server accepts that it should refuse. Assume an attacker runs a modified copy of the app, so a check that only the app makes doesn't protect anything.
- A way to get around a limit the service enforces.

Out of scope:

- The platforms the project runs on, such as GitHub and Google Play. Report those to the vendor.
- Reports about a story or other content in the app. Use the report option in the app.
- Finding out the value of a limit. Getting around a limit is in scope.

## Rules for testing

- Test only with your own accounts and data. Don't read, change, or delete anyone else's data.
- Don't flood the service with requests or run denial-of-service tests.
- Leave personal data out of your report. If you saw someone else's data, describe it without copying it.

## What to expect

The maintainer handles reports on a best-effort basis, with no bug bounty and no promised response time. Give the maintainer 90 days after your report before you disclose the vulnerability in public, so a fix can ship first.
