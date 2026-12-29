# Authentication

Which credential each API uses and how to keep it safe.

## Bot tokens

Generate a bot token on the **Bot** page of your application. Send it on every `/api/v1` request:

```http
Authorization: Bot mbot_your_token
```

- Tokens start with `mbot_` and are shown once. Resetting one revokes the previous token immediately, including open gateway polls.
- A request without a token returns 401 `INVALID_TOKEN`. That is expected, and it does not mean the API is down.
- Signing in to Mooted in a browser does not give access to `/api/v1`; only a bot token does.
- Never put the token in a URL, browser code, a public repository or a screenshot.

## Webhook URLs

A webhook URL contains its own secret token, so it needs no header. Anyone with the URL can post to its channel, so treat it like a password and delete the webhook if it leaks. See [Webhooks](https://mooted.app/docs/webhooks/).

## OAuth2

OAuth2 lets a person sign in to your app with Mooted. Your server exchanges a one-time code for an access token using your client ID and client secret, then calls the `/api/oauth2/users/@me` endpoints with `Authorization: Bearer $ACCESS_TOKEN`. OAuth2 access tokens cannot call the bot API, and bot tokens cannot call OAuth2 endpoints. See [OAuth2](https://mooted.app/docs/oauth2/).
