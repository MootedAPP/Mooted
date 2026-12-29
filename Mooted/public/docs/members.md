# Members, users & moderation

Look up members and users, list presences, kick, ban and unban.

## Users and mentions

Every user object has `id`, `publicId`, `username`, `displayName`, `avatarUrl`, `bot` and (for real accounts) `createdAt`, when the account was made. The web client writes user mentions as `<@publicId>`; bots usually write `<@id>`. Both render and notify the same way, and `GET /users/{userId}` and `GET /communities/{communityId}/members/{userId}` accept either, so you can resolve whatever you find in a message. Message objects and events also include `mentions`, the users already resolved for you.

## List members

`GET /api/v1/communities/{communityId}/members`

Lists community members in user ID order, with their role IDs (without @everyone). To get the next page, pass the returned next value as after; next is null on the last page. Pass ids to fetch up to 100 specific members instead.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel
- **Intent:** Server Members (enable it on the Bot page of the Developer Portal)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| limit | query | integer | No | How many items to return. 1–100. Default: 50 |
| after | query | integer | No | Only return members with a user ID higher than this. Default: 0 |
| ids | query | string | No | Comma-separated user IDs or public IDs (up to 100). Returns just those members. |

### Example request

```bash
curl "https://mooted.app/api/v1/communities/42/members?limit=50&after=0" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "members": [
    {
      "id": 123,
      "publicId": "104857600123",
      "username": "sam#1024",
      "displayName": "Sam",
      "avatarUrl": "https://mooted.app/community-uploads/sam.png",
      "bannerUrl": "https://mooted.app/community-uploads/sam-banner.png",
      "bot": 0,
      "joinedAt": "2026-11-08 12:00:00",
      "roleIds": [
        7,
        9
      ]
    }
  ],
  "next": null
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 |  | The Server Members intent is off, or the bot is not installed with View channels. |
| 403 | `VERIFICATION_REQUIRED` | The bot is in 100 or more communities and is not verified. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Search members

`GET /api/v1/communities/{communityId}/members/search`

Finds members whose username, display name or nickname contains the text, in user ID order.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel
- **Intent:** Server Members (enable it on the Bot page of the Developer Portal)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| query | query | string | Yes | Text to look for. 1–100 characters |
| limit | query | integer | No | How many members to return. 1–100. Default: 25 |

### Example request

```bash
curl "https://mooted.app/api/v1/communities/42/members/search?limit=25" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "members": [
    {
      "id": 123,
      "publicId": "104857600123",
      "username": "sam#1024",
      "displayName": "Sam",
      "avatarUrl": "https://mooted.app/community-uploads/sam.png",
      "bannerUrl": "https://mooted.app/community-uploads/sam-banner.png",
      "bot": 0,
      "nickname": null,
      "joinedAt": "2026-11-08 12:00:00",
      "roleIds": [
        7,
        9
      ],
      "owner": false,
      "permissions": [
        "viewChannel",
        "sendMessages"
      ]
    }
  ]
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | query is missing or too long. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_INTENT` | The Server Members intent is off. |
| 403 | `VERIFICATION_REQUIRED` | The bot is in 100 or more communities and is not verified. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Get a member

`GET /api/v1/communities/{communityId}/members/{userId}`

Returns one member with their role IDs (without @everyone), whether they own the community and their resolved community-level permissions. Needs no intent: it is a single lookup. Accepts a user ID or a public ID.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| userId | path | string | Yes | Internal user ID, or the public ID used inside <@...> mentions from the web composer. |

### Example request

```bash
curl "https://mooted.app/api/v1/communities/42/members/123" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "id": 123,
  "publicId": "104857600123",
  "username": "sam#1024",
  "displayName": "Sam",
  "avatarUrl": "https://mooted.app/community-uploads/sam.png",
  "bannerUrl": "https://mooted.app/community-uploads/sam-banner.png",
  "bot": 0,
  "nickname": null,
  "joinedAt": "2026-11-08 12:00:00",
  "roleIds": [
    7,
    9
  ],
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
| 403 | `MISSING_PERMISSIONS` | The bot is not installed with View channels. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | The person is not a member of this community. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Get a user

`GET /api/v1/users/{userId}`

Returns a user who shares a community with the bot. Accepts a user ID or a public ID, so you can resolve <@...> mentions typed in the web client.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| userId | path | string | Yes | Internal user ID, or the public ID used inside <@...> mentions from the web composer. |

### Example request

```bash
curl "https://mooted.app/api/v1/users/123" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "id": 123,
  "publicId": "104857600123",
  "username": "sam#1024",
  "displayName": "Sam",
  "avatarUrl": "https://mooted.app/community-uploads/sam.png",
  "bannerUrl": "https://mooted.app/community-uploads/sam-banner.png",
  "bot": 0
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | The user does not exist or shares no community with the bot. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## List member presences

`GET /api/v1/communities/{communityId}/presences`

Returns each member’s current status and activity, paged like List members. Invisible and offline members appear as offline with no activity.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel
- **Intent:** Presence (enable it on the Bot page of the Developer Portal)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| limit | query | integer | No | How many items to return. 1–100. Default: 50 |
| after | query | integer | No | Only return members with a user ID higher than this. Default: 0 |

### Example request

```bash
curl "https://mooted.app/api/v1/communities/42/presences?limit=50&after=0" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "presences": [
    {
      "userId": 123,
      "status": "online",
      "activity": "Playing chess",
      "online": true
    }
  ],
  "next": null
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 |  | The Presence intent is off, or the bot is not installed with View channels. |
| 403 | `VERIFICATION_REQUIRED` | The bot is in 100 or more communities and is not verified. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Kick a member

`DELETE /api/v1/communities/{communityId}/members/{userId}`

Removes a member from the community. They can rejoin with an invite. The bot can only kick members whose highest role is below its own, and never the owner.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** kickMembers
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| userId | path | integer | Yes | User ID of a community member (from GET /communities/{communityId}/members). |
| reason | body | string | No | Reason shown in the audit log. Up to 500 characters |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/communities/42/members/123" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"reason":"Spamming invites"}'
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Reason longer than 500 characters. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | Missing Kick members, or the member is the owner, the bot itself, or ranked at or above the bot. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Ban a member

`PUT /api/v1/communities/{communityId}/bans/{userId}`

Removes a member and stops them from rejoining. The same role hierarchy rules as kicking apply.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** banMembers
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| userId | path | integer | Yes | User ID of a community member (from GET /communities/{communityId}/members). |
| reason | body | string | No | Reason shown in the audit log and the ban list. Up to 500 characters |
| deleteMessageSeconds | body | integer | No | Also delete the person’s messages from the last this many seconds, in every channel (up to 7 days). Ban and unban straight away for a “softban”. 0–604800. Default: 0 |

### Example request

```bash
curl -X PUT "https://mooted.app/api/v1/communities/42/bans/123" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"reason":"Repeated spam","deleteMessageSeconds":86400}'
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Reason longer than 500 characters. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | Missing Ban members, or the member is the owner, the bot itself, or ranked at or above the bot. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Edit a member (nickname or timeout)

`PATCH /api/v1/communities/{communityId}/members/{userId}`

Changes another member’s community nickname, or times them out. A timed-out member can read but cannot send messages, react, run commands or join voice until timeoutUntil (up to 28 days ahead); joining voice is cut off immediately. Send null to reset the nickname or lift the timeout. The same role hierarchy as kicking applies, the owner cannot be edited, and administrators cannot be timed out. Each change is written to the audit log with the reason. Use PATCH /communities/{communityId}/members/@me for the bot itself.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageNicknames for nickname; moderateMembers for timeoutUntil
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| userId | path | integer | Yes | User ID of a community member (from GET /communities/{communityId}/members). |
| nickname | body | string | No | New nickname, up to 32 characters. null or an empty string resets it. Up to 32 characters |
| timeoutUntil | body | string | No | ISO 8601 time the timeout ends, at most 28 days from now. null removes the timeout. |
| reason | body | string | No | Reason shown in the audit log. Up to 500 characters |

### Example request

```bash
curl -X PATCH "https://mooted.app/api/v1/communities/42/members/123" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"timeoutUntil":"2026-11-08T13:00:00.000Z","reason":"Cool down"}'
```

### Example response

```
HTTP 200

{
  "id": 123,
  "publicId": "104857600123",
  "username": "sam#1024",
  "displayName": "Sam",
  "avatarUrl": "https://mooted.app/community-uploads/sam.png",
  "bannerUrl": "https://mooted.app/community-uploads/sam-banner.png",
  "bot": 0,
  "nickname": null,
  "joinedAt": "2026-11-08 12:00:00",
  "timeoutUntil": "2026-11-08T13:00:00.000Z",
  "roleIds": [
    7,
    9
  ],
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
| 400 |  | Nothing to change, an invalid nickname, a timeout in the past or more than 28 days ahead, or the bot’s own user ID. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | Missing Manage nicknames or Time out members, the member is the owner, an administrator (timeouts), or ranked at or above the bot. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 |  | The person is not a member of this community. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## List bans

`GET /api/v1/communities/{communityId}/bans`

Lists the community’s bans in user ID order, with the reason and who issued each ban. Page with after like List members.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** banMembers
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| limit | query | integer | No | How many items to return. 1–100. Default: 50 |
| after | query | integer | No | Only return bans for user IDs higher than this. Default: 0 |

### Example request

```bash
curl "https://mooted.app/api/v1/communities/42/bans?limit=50&after=0" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "bans": [
    {
      "userId": 123,
      "user": {
        "id": 123,
        "publicId": "104857600123",
        "username": "sam#1024",
        "displayName": "Sam",
        "avatarUrl": "https://mooted.app/community-uploads/sam.png",
        "bannerUrl": "https://mooted.app/community-uploads/sam-banner.png",
        "bot": 0
      },
      "reason": "Repeated spam",
      "moderatorId": 321,
      "createdAt": "2026-11-08 12:00:00"
    }
  ],
  "next": null
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | Missing Ban members. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Get a ban

`GET /api/v1/communities/{communityId}/bans/{userId}`

Returns one ban, or 404 if the person is not banned.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** banMembers
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| userId | path | integer | Yes | User ID of the banned person. |

### Example request

```bash
curl "https://mooted.app/api/v1/communities/42/bans/123" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "userId": 123,
  "user": {
    "id": 123,
    "publicId": "104857600123",
    "username": "sam#1024",
    "displayName": "Sam",
    "avatarUrl": "https://mooted.app/community-uploads/sam.png",
    "bannerUrl": "https://mooted.app/community-uploads/sam-banner.png",
    "bot": 0
  },
  "reason": "Repeated spam",
  "moderatorId": 321,
  "createdAt": "2026-11-08 12:00:00"
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | Missing Ban members. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 |  | This user is not banned. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Remove a ban

`DELETE /api/v1/communities/{communityId}/bans/{userId}`

Lifts a ban so the person can join again with an invite.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** banMembers
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| userId | path | integer | Yes | User ID of a community member (from GET /communities/{communityId}/members). |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/communities/42/bans/123" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Invalid user ID, or the community owner. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

