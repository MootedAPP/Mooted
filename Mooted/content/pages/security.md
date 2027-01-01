# Security at Mooted

People trust Mooted with their conversations, so we take security seriously. This page explains how we protect accounts, what you can do to protect yourself, and how to tell us if you find a problem.

## How we protect your account

- **Passwords** are stored as bcrypt hashes. We never store or see your password in plain text.
- **Email verification.** New accounts are confirmed with a six-digit code that expires after 10 minutes. Codes are stored only in hashed form, and there’s a limit on how many attempts you get.
- **Two-factor authentication.** You can add an authenticator app code to your sign-in in Settings.
- **Sessions** use a random token in an HttpOnly cookie, and we store only a hash of it. Sessions expire after 30 days, and you can see and sign out of them in Settings.
- **Changing your email address** needs a code sent to your current address and another sent to the new one. Changing it signs out your other sessions.
- **Account deletion is never instant.** It’s scheduled at least 7 days ahead, so you have time to cancel if someone else got into your account.

## How we protect the service

- **Rate limits** on sign-in, registration, account recovery, uploads and the API make it harder to guess passwords or overload Mooted.
- **Request checks.** We reject requests from untrusted origins and oversized or unusual request bodies.
- **Permissions are checked on our servers** for every action, not just hidden in the app.
- **Uploads** are limited by type and size, and images and videos are processed before they’re shared.
- **External links** can show a warning before you leave Mooted.

## Calls and privacy

Voice and video calls are peer-to-peer and encrypted with WebRTC. Mooted doesn’t relay or record them. Because the connection is direct, other people in a call may be able to see your IP address. We warn you about this before you join. The [Privacy Policy](/privacy) explains more.

## Protect your own account

- Use a password you don’t use anywhere else, and turn on two-factor authentication.
- Review your active sessions now and then, and sign out of any you don’t recognise.
- If you think someone has accessed your account, change your password and review your active sessions as soon as you can. If you’re locked out, use [password recovery](/forgot-password) or contact support.
- Never share your password, sign-in codes or bot tokens. **Mooted staff will never ask for them.**
- Be careful with links and downloads from people you don’t know, and with anyone offering free gifts, staff access or verification in return for your details.

## Keep bots and apps secure

If you build on the developer platform:

- Keep bot tokens and app secrets on your server. Never put them in browser code, public code repositories or screenshots.
- Ask only for the permissions your bot needs.
- If a token leaks, reset it straight away. Changing your own password doesn’t reset a bot token.

Button: Read the developer docs | /docs/

## Report a vulnerability

If you think you’ve found a security problem in Mooted, please tell us. Email contact@mooted.app with the subject “Security report” and include:

- which part of Mooted is affected;
- the steps to reproduce the problem;
- what you expected to happen and what actually happened;
- the impact you think it could have.

If your report involves personal data being exposed, you can also copy in privacy@mooted.app. We’ll confirm we’ve received your report and keep you updated while we look into it. [Target response times for security reports — to be confirmed]

Button: Email a security report | mailto:contact@mooted.app?subject=Security%20report

## Testing rules

When looking for vulnerabilities, please:

- only use accounts, communities and data that you own or have permission to test with;
- stop as soon as you’ve confirmed a problem, and don’t access, change or keep other people’s data;
- don’t run denial-of-service attacks, spam, or tests that make Mooted slower or less reliable for others;
- don’t use social engineering or phishing against our users or staff;
- give us reasonable time to fix the problem before you talk about it publicly.

If you follow these rules and act in good faith, we won’t take legal action against you for your research, and we’ll work with you on a coordinated disclosure. [Safe harbour wording — to be confirmed with legal advice]

We don’t currently run a paid bug bounty. People who report valid bugs may receive a Bug Hunter badge on their profile.

## Not a security issue?

For a suspicious message, scam or impersonating profile, use **Report** in the app so it reaches our safety team. For help with an account you can’t get into, email contact@mooted.app.
