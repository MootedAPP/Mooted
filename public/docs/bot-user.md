# Bot user & presence

Check who your token belongs to and set the bot’s status.

## API discovery

`GET /api/v1`

Returns the API name, version and links to these docs. Needs no token, so it is a quick way to check you are talking to Mooted.

- **Credential:** None
- **Rate limit:** Shared API limit of 900 requests per minute per IP address.

### Example request

```bash
curl "https://mooted.app/api/v1"
```

### Example response

```
HTTP 200

{
  "name": "Mooted Bot API",
  "version": "1",
  "baseUrl": "https://mooted.app/api/v1",
  "documentation": "https://mooted.app/docs/",
  "openapi": "https://mooted.app/docs/openapi.json",
  "llms": "https://mooted.app/llms.txt",
  "authentication": {
    "header": "Authorization",
    "format": "Bot YOUR_BOT_TOKEN",
    "requiredFor": "All bot resource endpoints"
  }
}
```


## Get the current bot

`GET /api/v1/users/@me`

Returns the bot account that owns the token. Call this first to check your token works.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Example request

```bash
curl "https://mooted.app/api/v1/users/@me" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "id": 321,
  "applicationId": "65f0c2a1b3d4e5f601234567",
  "username": "orbit#0001",
  "displayName": "Orbit",
  "publicId": "104857600321",
  "avatarUrl": "https://mooted.app/community-uploads/orbit.png",
  "bannerUrl": "",
  "bot": true
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Set the bot’s status

`PATCH /api/v1/presence`

Sets the bot’s online status and activity text in every community it is installed in. Bots with the Presence intent receive a PRESENCE_UPDATE event.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| status | body | string | No | online, idle, dnd or invisible. Invisible bots appear offline. One of: online, idle, dnd, invisible. Default: online |
| activity | body | string | No | Short activity text shown under the bot’s name. Send an empty string to clear it. Up to 80 characters |

### Example request

```bash
curl -X PATCH "https://mooted.app/api/v1/presence" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"online","activity":"Helping with tickets"}'
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Unknown status, or activity longer than 80 characters. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

