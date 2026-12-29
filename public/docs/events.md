# Events & voice

Plan community events, see who is in voice, and move or disconnect people.

## List events

`GET /api/v1/communities/{communityId}/events`

Lists upcoming and running events that the bot can see. Finished and cancelled events are removed.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |

### Example request

```bash
curl "https://mooted.app/api/v1/communities/42/events" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "events": [
    {
      "id": 15,
      "communityId": 42,
      "name": "Game night",
      "description": "Bring snacks.",
      "locationType": "voice",
      "channelId": 102,
      "location": "",
      "scheduledStart": "2027-01-08T19:00:00.000Z",
      "scheduledEnd": "2027-01-08T21:00:00.000Z",
      "frequency": "weekly",
      "status": "scheduled",
      "creatorId": 321,
      "interestedCount": 0,
      "createdAt": "2026-12-27 12:00:00",
      "updatedAt": "2026-12-27 12:00:00"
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

## Get an event

`GET /api/v1/communities/{communityId}/events/{eventId}`

Returns one event with how many people are interested.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| eventId | path | integer | Yes | Event ID from GET /communities/{communityId}/events. |

### Example request

```bash
curl "https://mooted.app/api/v1/communities/42/events/eventId" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "id": 15,
  "communityId": 42,
  "name": "Game night",
  "description": "Bring snacks.",
  "locationType": "voice",
  "channelId": 102,
  "location": "",
  "scheduledStart": "2027-01-08T19:00:00.000Z",
  "scheduledEnd": "2027-01-08T21:00:00.000Z",
  "frequency": "weekly",
  "status": "scheduled",
  "creatorId": 321,
  "interestedCount": 0,
  "createdAt": "2026-12-27 12:00:00",
  "updatedAt": "2026-12-27 12:00:00"
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | The event does not exist or is over. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Create an event

`POST /api/v1/communities/{communityId}/events`

Plans an event in a voice channel or somewhere else.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** createEvents or manageEvents
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| name | body | string | Yes | Event name. 1–100 characters |
| description | body | string | No | What the event is about. Up to 1000 characters |
| locationType | body | string | No | voice (with channelId) or external (with location). Left out on creation, it follows from channelId. One of: voice, external |
| channelId | body | integer | No | Voice channel the event takes place in. |
| location | body | string | No | Where an external event takes place: a link or an address. Up to 200 characters |
| scheduledStart | body | string | Yes | Start as an ISO 8601 date and time in the future. |
| scheduledEnd | body | string \| null | No | End as an ISO 8601 date and time after the start. |
| frequency | body | string | No | How often the event repeats. One of: none, daily, weekly, monthly. Default: none |

### Example request

```bash
curl -X POST "https://mooted.app/api/v1/communities/42/events" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Game night","description":"Bring snacks.","channelId":102,"scheduledStart":"2027-01-08T19:00:00.000Z","scheduledEnd":"2027-01-08T21:00:00.000Z","frequency":"weekly"}'
```

### Example response

```
HTTP 201

{
  "id": 15,
  "communityId": 42,
  "name": "Game night",
  "description": "Bring snacks.",
  "locationType": "voice",
  "channelId": 102,
  "location": "",
  "scheduledStart": "2027-01-08T19:00:00.000Z",
  "scheduledEnd": "2027-01-08T21:00:00.000Z",
  "frequency": "weekly",
  "status": "scheduled",
  "creatorId": 321,
  "interestedCount": 0,
  "createdAt": "2026-12-27 12:00:00",
  "updatedAt": "2026-12-27 12:00:00"
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Invalid name, place, time or frequency (the message says which). |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Edit, start or end an event

`PATCH /api/v1/communities/{communityId}/events/{eventId}`

Changes the fields you send. Set status to active to start the event, completed to end it or cancelled to call it off.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageEvents for events someone else made
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| eventId | path | integer | Yes | Event ID from GET /communities/{communityId}/events. |
| name | body | string | No | Event name. 1–100 characters |
| description | body | string | No | What the event is about. Up to 1000 characters |
| locationType | body | string | No | voice (with channelId) or external (with location). Left out on creation, it follows from channelId. One of: voice, external |
| channelId | body | integer | No | Voice channel the event takes place in. |
| location | body | string | No | Where an external event takes place: a link or an address. Up to 200 characters |
| scheduledStart | body | string | No | Start as an ISO 8601 date and time in the future. |
| scheduledEnd | body | string \| null | No | End as an ISO 8601 date and time after the start. |
| frequency | body | string | No | How often the event repeats. One of: none, daily, weekly, monthly. Default: none |
| status | body | string | No | New status. One of: scheduled, active, completed, cancelled |

### Example request

```bash
curl -X PATCH "https://mooted.app/api/v1/communities/42/events/eventId" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"active"}'
```

### Example response

```
HTTP 200

{
  "id": 15,
  "communityId": 42,
  "name": "Game night",
  "description": "Bring snacks.",
  "locationType": "voice",
  "channelId": 102,
  "location": "",
  "scheduledStart": "2027-01-08T19:00:00.000Z",
  "scheduledEnd": "2027-01-08T21:00:00.000Z",
  "frequency": "weekly",
  "status": "active",
  "creatorId": 321,
  "interestedCount": 0,
  "createdAt": "2026-12-27 12:00:00",
  "updatedAt": "2026-12-27 12:00:00"
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | No fields, an invalid field, or a status the event cannot change to. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | The event does not exist or is over. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Delete an event

`DELETE /api/v1/communities/{communityId}/events/{eventId}`

Removes an event.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageEvents for events someone else made
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| eventId | path | integer | Yes | Event ID from GET /communities/{communityId}/events. |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/communities/42/events/eventId" \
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
| 404 | `NOT_FOUND` | The event does not exist or is over. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## See who is in voice

`GET /api/v1/communities/{communityId}/voice-states`

Lists everyone who is in a voice channel the bot can view right now. VOICE_STATE_UPDATE tells you when that changes.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |

### Example request

```bash
curl "https://mooted.app/api/v1/communities/42/voice-states" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "voiceStates": [
    {
      "userId": 123,
      "channelId": 102,
      "muted": false,
      "deafened": false,
      "cameraOn": false,
      "sharingScreen": false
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

## Move or disconnect someone in voice

`PATCH /api/v1/communities/{communityId}/voice-states/{userId}`

Moves a member to another voice channel, or disconnects them with channelId null. The same role hierarchy as kicking applies.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** moveMembers
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| userId | path | integer | Yes | User ID of a community member (from GET /communities/{communityId}/members). |
| channelId | body | integer \| null | Yes | Voice channel to move them to; null disconnects them. |

### Example request

```bash
curl -X PATCH "https://mooted.app/api/v1/communities/42/voice-states/123" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"channelId":102}'
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | channelId is not a voice channel in this community. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | That member is not in a voice channel the bot can see. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

