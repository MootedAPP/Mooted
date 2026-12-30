# Contributing

Bug reports, fixes and translations are welcome. For a larger feature, open an issue first so we can agree on the approach before you spend time on it.

## Set up

Follow [Run it locally](README.md#run-it-locally). Vite reloads client changes, and `npm run dev` restarts the server when server files change.

## Make a change

Paths and commands here are for the web client and server, in the `Mooted` folder. The desktop apps have their own readmes.

- Keep each pull request to one subject, and match the style of the file you are editing.
- Files in `public/docs/` and `src/generated/` are generated. Change their sources in `scripts/` or `content/`, then run `npm run build`.
- Check permissions on the server. Hiding a button in the client is not access control.
- For anything visible, add a screenshot, and check a narrow phone width and the light theme.
- Never commit `.env` files, databases, real user data or server addresses.

## Test

Tests are plain Node scripts. Run one directly, or all of them:

```sh
npm run build
node scripts/test-role-icons-themes.mjs
npm test
```

Many tests start their own server with a temporary database, so they do not touch your local data. GitHub runs the build and all tests on every pull request.

A test that checks a piece of code, rather than a running server, can get it from `scripts/source.mjs`. That way it keeps working when the code moves to another file.

## Sign your commits off

Add `-s` when you commit:

```sh
git commit -s -m "Your message"
```

This adds a `Signed-off-by` line confirming that you wrote the change, or have the right to share it, under the [Developer Certificate of Origin](https://developercertificate.org). You keep the copyright in your work. Your name and email will be public, so you can use [GitHub's private email address](https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-personal-account-on-github/managing-email-preferences/setting-your-commit-email-address).

A check on each pull request looks for the line. If you forgot it, sign off every commit on your branch, then push again:

```sh
git fetch https://github.com/MootedAPP/Mooted.git main
git rebase --signoff FETCH_HEAD
git push --force-with-lease
```

## Licence

Mooted uses the [AGPL-3.0](LICENSE). By sending a contribution, you agree to license it under the same terms, and you confirm that you have the right to do so. If you include someone else's code or artwork, say where it comes from and add it to [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## Conduct

Everyone taking part is expected to follow the [code of conduct](CODE_OF_CONDUCT.md).
