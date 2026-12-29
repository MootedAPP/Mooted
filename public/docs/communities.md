# Communities, invites & emojis

List and look up the communities your bot is installed in, rename them, set the bot’s profile there, leave, manage invites, emojis and stickers, and read the audit log.

## List installed communities

`GET /api/v1/communities`

Lists every community the bot is installed in, with the community-level permissions it holds there right now. They come from @everyone and the bot’s roles (including its installation role), exactly like a member’s, so they change when someone edits those roles.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Example request

```bash
curl "https://mooted.app/api/v1/communities" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "communities": [
    {
      "communityId": 42,
      "name": "My community",
      "iconUrl": "",
      "permissions": [
        "viewChannel",
        "sendMessages"
      ],
      "createdAt": "2026-11-08 12:00:00"
    }
  ]
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Get a community

`GET /api/v1/communities/{communityId}`

Returns one community the bot is installed in, with its owner, member count and the @everyone role ID (use it for @everyone permission overwrites).

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |

### Example request

```bash
curl "https://mooted.app/api/v1/communities/42" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "id": 42,
  "name": "My community",
  "iconUrl": "https://mooted.app/community-uploads/icon.png",
  "ownerId": 123,
  "memberCount": 118,
  "everyoneRoleId": 1,
  "createdAt": "2026-11-08 12:00:00"
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | The community does not exist or the bot is not installed there. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Set the bot’s community profile

`PATCH /api/v1/communities/{communityId}/members/@me`

Sets the nickname, picture, banner and bio the bot shows in this community instead of its global profile. Send null to reset a field. Changing or resetting the nickname needs Change nickname (changeNickname, which @everyone holds unless a community removed it), and a nickname may not imitate Mooted or its staff. Images are data URIs (PNG, JPEG, WebP or GIF, up to 8 MB); a request can be up to 11 MB, so send a large picture and a large banner in separate requests.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| nickname | body | string \| null | No | Nickname in this community; null resets it. 1–32 |
| avatar | body | string \| null | No | Profile picture as a data:image/...;base64 URI; null resets it. |
| banner | body | string \| null | No | Profile banner as a data URI; null resets it. |
| bio | body | string \| null | No | Bio shown on the bot’s profile in this community; null resets it. Max 190 |

### Example request

```bash
curl -X PATCH "https://mooted.app/api/v1/communities/42/members/@me" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"nickname":"Dropmark","bio":"Scrims and drop maps"}'
```

### Example response

```
HTTP 200

{
  "id": 321,
  "publicId": "104857600321",
  "username": "orbit#0001",
  "displayName": "Orbit",
  "avatarUrl": "https://mooted.app/community-uploads/orbit.png",
  "bot": 1,
  "roleIds": [
    12
  ],
  "nickname": "Dropmark",
  "joinedAt": "2026-11-08 12:00:00",
  "owner": false,
  "permissions": [
    "viewChannel",
    "sendMessages"
  ],
  "bio": "Scrims and drop maps",
  "bannerUrl": ""
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Nothing to change, a nickname or bio that is too long, a nickname that imitates Mooted or its staff, or an invalid image. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | nickname was sent and the bot lacks Change nickname. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | The bot is not installed in this community. |
| 413 |  | The request is larger than 11 MB. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Get the bot’s membership

`GET /api/v1/communities/{communityId}/members/@me`

Returns the bot’s own membership in this community: its role IDs and the community-level permissions it holds right now through @everyone, its roles, Administrator or ownership. Use it to check what the bot may do after someone changes its roles; COMMUNITY_CREATE is also sent when these permissions change.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |

### Example request

```bash
curl "https://mooted.app/api/v1/communities/42/members/@me" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "id": 321,
  "publicId": "104857600321",
  "username": "orbit#0001",
  "displayName": "Orbit",
  "avatarUrl": "https://mooted.app/community-uploads/orbit.png",
  "bot": 1,
  "roleIds": [
    12
  ],
  "nickname": null,
  "joinedAt": "2026-11-08 12:00:00",
  "owner": false,
  "permissions": [
    "viewChannel",
    "sendMessages"
  ]
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | The bot is not installed in this community. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Leave a community

`DELETE /api/v1/communities/{communityId}/members/@me`

Uninstalls the bot from the community: its installation role is removed and a COMMUNITY_DELETE event is sent.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/communities/42/members/@me" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | The bot is not installed in this community. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Rename a community

`PATCH /api/v1/communities/{communityId}`

Changes the community’s name. The change is written to the audit log as the bot.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageCommunity
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| name | body | string | Yes | New community name. 1–80 characters |

### Example request

```bash
curl -X PATCH "https://mooted.app/api/v1/communities/42" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Orbit HQ"}'
```

### Example response

```
HTTP 200

{
  "id": 42,
  "name": "Orbit HQ"
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Name missing or longer than 80 characters. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Create an invite

`POST /api/v1/communities/{communityId}/invites`

Creates an invite code that opens the given channel. Share it as https://mooted.app/invite/CODE.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** createInvites + viewChannel on the channel
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| channelId | body | integer | Yes | Channel the invite opens. The bot must be able to view it. |
| maxUses | body | integer | No | How many times the invite can be used. 0 means unlimited. 0–10000. Default: 0 |
| expiresIn | body | integer | No | Seconds until the invite expires. 0 means never. 0–2592000. Default: 86400 |

### Example request

```bash
curl -X POST "https://mooted.app/api/v1/communities/42/invites" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"channelId":100,"maxUses":10,"expiresIn":86400}'
```

### Example response

```
HTTP 201

{
  "code": "k3J9xQ2mP0aZ8bVc",
  "communityId": 42,
  "channelId": 100,
  "maxUses": 10,
  "expiresAt": "2026-11-09T12:00:00.000Z"
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | maxUses or expiresIn out of range. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | Missing Create invites, or the bot cannot view that channel. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## List invites

`GET /api/v1/communities/{communityId}/invites`

Lists the invites that still work, newest first, with how often each was used. Compare uses before and after MEMBER_ADD to find out which invite someone joined with. A bot with only Create invites sees the invites it made itself.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** createInvites (its own invites) or manageCommunity (all invites)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |

### Example request

```bash
curl "https://mooted.app/api/v1/communities/42/invites" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "invites": [
    {
      "code": "k3J9xQ2mP0aZ8bVc",
      "communityId": 42,
      "channelId": 100,
      "creatorId": 321,
      "uses": 3,
      "maxUses": 10,
      "expiresAt": "2026-11-09T12:00:00.000Z",
      "createdAt": "2026-11-08 12:00:00"
    }
  ]
}
```

expiresAt is an empty string for an invite that never expires; maxUses 0 means unlimited.

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Delete an invite

`DELETE /api/v1/communities/{communityId}/invites/{code}`

Stops an invite from working. Logged in the audit log.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** createInvites (its own invites) or manageCommunity (any invite)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| code | path | string | Yes | The invite code. |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/communities/42/invites/code" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | No working invite with this code, or the bot may not manage it. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Read the audit log

`GET /api/v1/communities/{communityId}/audit-log`

Returns audit log entries, newest first. Page backwards by passing the smallest id you received as before.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewAuditLog
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| limit | query | integer | No | How many items to return. 1–100. Default: 50 |
| before | query | integer | No | Only return entries with an id lower than this. |

### Example request

```bash
curl "https://mooted.app/api/v1/communities/42/audit-log?limit=50" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "entries": [
    {
      "id": 9,
      "actorId": 321,
      "action": "CHANNEL_CREATE",
      "target": "101",
      "details": "Bot API",
      "createdAt": "2026-11-08 12:00:00"
    }
  ]
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## List emojis

`GET /api/v1/communities/{communityId}/emojis`

Lists the community’s own emojis by name. Put mention in a message to show the emoji.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |

### Example request

```bash
curl "https://mooted.app/api/v1/communities/42/emojis" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "emojis": [
    {
      "id": 31,
      "name": "party_cat",
      "imageUrl": "https://mooted.app/community-uploads/party-cat.gif",
      "creatorId": 321,
      "createdAt": "2026-12-27 12:00:00",
      "mention": ":42_party_cat:"
    }
  ]
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Add an emoji

`POST /api/v1/communities/{communityId}/emojis`

Adds an emoji from a picture. The community’s emoji limit applies.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageExpressions
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| name | body | string | Yes | 2–32 lowercase letters, numbers or underscores. 2–32 characters |
| image | body | string | Yes | PNG, JPEG, WebP or GIF as a data:image/...;base64 URI, up to 1 MB. |

### Example request

```bash
curl -X POST "https://mooted.app/api/v1/communities/42/emojis" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"party_cat","image":"data:image/png;base64,iVBORw0KGgo…"}'
```

### Example response

```
HTTP 201

{
  "id": 31,
  "name": "party_cat",
  "imageUrl": "https://mooted.app/community-uploads/party-cat.gif",
  "creatorId": 321,
  "createdAt": "2026-12-27 12:00:00",
  "mention": ":42_party_cat:"
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Invalid name or picture, a name that is taken, or no emoji slots left. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Rename an emoji

`PATCH /api/v1/communities/{communityId}/emojis/{emojiId}`

Changes an emoji’s name.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageExpressions
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| emojiId | path | integer | Yes | Emoji ID from GET /communities/{communityId}/emojis. |
| name | body | string | Yes | New name. 2–32 characters |

### Example request

```bash
curl -X PATCH "https://mooted.app/api/v1/communities/42/emojis/emojiId" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"happy_cat"}'
```

### Example response

```
HTTP 200

{
  "id": 31,
  "name": "happy_cat",
  "imageUrl": "https://mooted.app/community-uploads/party-cat.gif",
  "creatorId": 321,
  "createdAt": "2026-12-27 12:00:00",
  "mention": ":42_happy_cat:"
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Invalid or taken name. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | Emoji not found in this community. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Delete an emoji

`DELETE /api/v1/communities/{communityId}/emojis/{emojiId}`

Removes an emoji from the community.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageExpressions
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| emojiId | path | integer | Yes | Emoji ID from GET /communities/{communityId}/emojis. |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/communities/42/emojis/emojiId" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | Emoji not found in this community. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## List stickers

`GET /api/v1/communities/{communityId}/stickers`

Lists the community’s stickers by name.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |

### Example request

```bash
curl "https://mooted.app/api/v1/communities/42/stickers" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "stickers": [
    {
      "id": 32,
      "name": "gg",
      "imageUrl": "https://mooted.app/community-uploads/gg.webp",
      "creatorId": 123,
      "createdAt": "2026-12-27 12:00:00"
    }
  ]
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

