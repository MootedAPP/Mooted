# Mooted developer docs

Build bots, webhooks and sign-in integrations for Mooted communities.

Mooted has one HTTP API for bots, a webhook URL for posting from other services, and OAuth2 for letting people sign in to your app with their Mooted account. Everything is plain HTTPS and JSON, so any language works.

## Pick how you connect

| Use | When you want to | Credential |
| --- | --- | --- |
| [Bot API](https://mooted.app/docs/reference/) | Read and send messages, run slash commands, manage channels, roles and members | `Authorization: Bot $TOKEN` |
| [Webhooks](https://mooted.app/docs/webhooks/) | Post notifications into one channel from CI, monitoring or forms | The secret webhook URL |
| [OAuth2](https://mooted.app/docs/oauth2/) | Let people sign in to your website with Mooted and read data they allow | `Authorization: Bearer $ACCESS_TOKEN` |

## Start here

- [Getting started](https://mooted.app/docs/quickstart/): create an app, add a bot, install it and send your first message in about five minutes.
- [Authentication](https://mooted.app/docs/authentication/): how tokens work and how to keep them safe.
- [Permissions & intents](https://mooted.app/docs/permissions/): what your bot is allowed to do, and the data it has to opt in to.
- [Rate limits & errors](https://mooted.app/docs/rate-limits/): request budgets, headers and error codes.
- [All endpoints](https://mooted.app/docs/reference/): every endpoint on one page, with links to full details.

## Key facts

|  | Value |
| --- | --- |
| Base URL | `https://mooted.app/api/v1` |
| Bot credential | `Authorization: Bot $TOKEN` on every `/api/v1` request |
| REST budget | 120 requests per minute per bot (1200 for verified bots) |
| Events | HTTP long polling at `GET /api/v1/gateway/events` |
| Machine-readable | [OpenAPI](https://mooted.app/docs/openapi.json), [llms.txt](https://mooted.app/llms.txt), [llms-full.txt](https://mooted.app/llms-full.txt) |

> This is Mooted’s own API. It is not compatible with Discord libraries such as discord.js, and Discord IDs or tokens will not work.
