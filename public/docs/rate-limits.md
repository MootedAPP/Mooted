# Rate limits & errors

Request budgets, rate-limit headers and what each error means.

## Budgets

| What | Limit |
| --- | --- |
| Bot REST requests | 120 per minute per bot, 1200 per minute for verified bots. Mooted staff can set a higher budget for a busy bot; X-RateLimit-Limit always shows the budget that applies. |
| Interaction responses | Responses, edits and deletes of the original response, and follow-ups are not counted toward the REST budget. Each interaction allows 25 such calls and 5 follow-ups; components and modal submits must be answered within 15 seconds, slash commands within 15 minutes. |
| Gateway long polls | 2 open at once per bot, 10 per bot owner, and 300 polls started per minute per bot. Polls do not use the REST budget. Reading events again that the bot already received (an older cursor, or after=0) is limited to 10,000 events in 10 minutes. |
| Webhooks | 30 messages per minute per webhook |
| Apps per community | 50 installed apps. Installing another one fails with 400 until one is removed. |
| OAuth2 endpoints | 100 requests per minute per IP address |
| Channel slowmode | Applies to bots too, unless the bot has permission to bypass it |

## Headers

Every bot REST response includes these headers (interaction calls send `X-RateLimit-Scope: interaction` instead). Read them instead of hard-coding a sending speed.

| Header | Meaning |
| --- | --- |
| X-RateLimit-Limit | Requests allowed per minute for this bot |
| X-RateLimit-Remaining | Requests left in the current minute |
| X-RateLimit-Reset | When the minute resets, as Unix seconds |
| Retry-After | On a 429: seconds to wait before retrying |

## Error format

Errors are JSON with a human-readable `error` and, where useful, a stable `code`:

```json
{
  "error": "Missing channel access or permission.",
  "code": "MISSING_PERMISSIONS"
}
```

| Status | Meaning |
| --- | --- |
| 400 | The body or a parameter is invalid. The message says which. |
| 401 | Missing, wrong or revoked token (`INVALID_TOKEN`). |
| 403 | Missing permission or intent (`MISSING_PERMISSIONS`), the bot or its owner is suspended (`BOT_SUSPENDED`), or a direct message cannot be delivered (`CANNOT_DM`). |
| 404 | The resource does not exist or the bot cannot see it. Unknown `/api/v1` paths return `NOT_FOUND`. |
| 409 | Conflicting request, such as reusing an Idempotency-Key with a different body, or a second response to an interaction (`ALREADY_RESPONDED`). |
| 429 | Slow down. Wait `Retry-After` seconds. `GATEWAY_LIMIT` means too many open polls, `GATEWAY_RATE_LIMIT` too many polls in a minute, `GATEWAY_REPLAY_LIMIT` too many events read a second time (continue from the `cursor` in the response), `INTERACTION_LIMIT` too many calls for one interaction. |
