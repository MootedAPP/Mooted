# Messages

Read, send, edit, delete, react to and pin messages, with embeds and components.

## Read message history

`GET /api/v1/channels/{channelId}/messages`

Returns messages in a channel, newest first. Page backwards by passing the smallest id you received as before. The bot always sees its own messages in full; other people’s content, embeds and components are empty unless the Message Content intent is on.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + readHistory
- **Intent:** Message Content (enable it on the Bot page of the Developer Portal)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| limit | query | integer | No | How many items to return. 1–100. Default: 50 |
| before | query | integer | No | Only return messages with an id lower than this. |

### Example request

```bash
curl "https://mooted.app/api/v1/channels/100/messages?limit=50" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "messages": [
    {
      "id": 200,
      "channelId": 100,
      "content": "Hello from Mooted!",
      "embeds": [],
      "components": [],
      "attachments": [],
      "pinned": false,
      "createdAt": "2026-11-08 12:00:00",
      "updatedAt": null,
      "replyToId": null,
      "author": {
        "id": 321,
        "publicId": "104857600321",
        "username": "orbit#0001",
        "displayName": "Orbit",
        "avatarUrl": "https://mooted.app/community-uploads/orbit.png",
        "bot": 1
      },
      "mentions": [],
      "mentionRoleIds": []
    }
  ]
}
```

Message object: id, channelId, content, embeds, components (always an array), attachments ([{url}] for an uploaded image; empty without the Message Content intent), pinned, reactions ([{emoji, count, me}]), createdAt, updatedAt, replyToId, author {id, publicId, username, displayName, avatarUrl, bannerUrl, bot}, mentions (the users mentioned in the content, whichever form was used) and mentionRoleIds.

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot cannot view or read this channel. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Get a message

`GET /api/v1/channels/{channelId}/messages/{messageId}`

Returns one message. The same Message Content rules as history apply: the bot’s own messages are always complete.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + readHistory
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| messageId | path | integer | Yes | Message ID. |

### Example request

```bash
curl "https://mooted.app/api/v1/channels/100/messages/200" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "id": 205,
  "channelId": 100,
  "content": "Registration is open!",
  "embeds": [],
  "components": [
    {
      "type": 1,
      "components": [
        {
          "type": 2,
          "style": 1,
          "label": "Register",
          "custom_id": "reg:abc123",
          "emoji": {
            "name": "✅"
          }
        },
        {
          "type": 2,
          "style": 5,
          "label": "Open dropmap",
          "url": "https://mooted.dropmark.xyz/42/abc/dropmap"
        }
      ]
    }
  ],
  "attachments": [],
  "pinned": false,
  "createdAt": "2026-11-08 12:00:00",
  "updatedAt": null,
  "replyToId": null,
  "author": {
    "id": 321,
    "publicId": "104857600321",
    "username": "orbit#0001",
    "displayName": "Orbit",
    "avatarUrl": "https://mooted.app/community-uploads/orbit.png",
    "bot": 1
  },
  "mentions": [],
  "mentionRoleIds": []
}
```

Message object: id, channelId, content, embeds, components (always an array), attachments ([{url}] for an uploaded image; empty without the Message Content intent), pinned, reactions ([{emoji, count, me}]), createdAt, updatedAt, replyToId, author {id, publicId, username, displayName, avatarUrl, bannerUrl, bot}, mentions (the users mentioned in the content, whichever form was used) and mentionRoleIds.

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot cannot view or read this channel. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | Message not found in this channel. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Send a message

`POST /api/v1/channels/{channelId}/messages`

Sends a message to a text channel. Provide content, embeds, or both, plus optional components (buttons and select menus). Slowmode, AutoMod and mention permissions apply to bots too. Send an Idempotency-Key header to retry safely: repeating the same key and body returns the original message instead of sending a duplicate.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + sendMessages
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| content | body | string | No | Message text. Markdown and mentions (<@userId>, <@&roleId>) are supported. Up to 4000 characters |
| embeds | body | Embed[] | No | Rich embeds; see Embeds on this page. Up to 10 items |
| replyToId | body | integer | No | Reply to a message in the same channel. |
| components | body | Component[] | No | Up to 5 action rows, each with up to 5 buttons or one menu (options, people, roles or channels); see Components on the Messages page. A message with components still needs content or embeds. Up to 5 items |
| allowed_mentions | body | object | No | Who the message may notify: {"parse": ["users", "roles", "everyone"], "users": [ids], "roles": [ids]}. Leave it out for the default rules. {"parse": []} renders mentions but notifies nobody; with users or roles lists only those are notified. |
| Idempotency-Key | header | string | No | Any unique value for this message, such as a UUID. Kept for 24 hours. Up to 100 characters |

### Example request

```bash
curl -X POST "https://mooted.app/api/v1/channels/100/messages" \
  -H "Authorization: Bot $TOKEN" \
  -H "Idempotency-Key: 3f2b6c1e-9d4a-4e0b-8c51-0d7a2e6b9f10" \
  -H "Content-Type: application/json" \
  -d '{"content":"Registration is open!","components":[{"type":1,"components":[{"type":2,"style":1,"label":"Register","custom_id":"reg:abc123","emoji":{"name":"✅"}},{"type":2,"style":5,"label":"Open dropmap","url":"https://mooted.dropmark.xyz/42/abc/dropmap"}]}],"allowed_mentions":{"parse":[]}}'
```

### Example response

```
HTTP 201

{
  "id": 205,
  "channelId": 100,
  "content": "Registration is open!",
  "embeds": [],
  "components": [
    {
      "type": 1,
      "components": [
        {
          "type": 2,
          "style": 1,
          "label": "Register",
          "custom_id": "reg:abc123",
          "emoji": {
            "name": "✅"
          }
        },
        {
          "type": 2,
          "style": 5,
          "label": "Open dropmap",
          "url": "https://mooted.dropmark.xyz/42/abc/dropmap"
        }
      ]
    }
  ],
  "attachments": [],
  "pinned": false,
  "createdAt": "2026-11-08 12:00:00",
  "updatedAt": null,
  "replyToId": null,
  "author": {
    "id": 321,
    "publicId": "104857600321",
    "username": "orbit#0001",
    "displayName": "Orbit",
    "avatarUrl": "https://mooted.app/community-uploads/orbit.png",
    "bot": 1
  },
  "mentions": [],
  "mentionRoleIds": []
}
```

Message object: id, channelId, content, embeds, components (always an array), attachments ([{url}] for an uploaded image; empty without the Message Content intent), pinned, reactions ([{emoji, count, me}]), createdAt, updatedAt, replyToId, author {id, publicId, username, displayName, avatarUrl, bannerUrl, bot}, mentions (the users mentioned in the content, whichever form was used) and mentionRoleIds. A repeated Idempotency-Key returns 200 with the original message.

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | No content or embeds, content over 4,000 characters, invalid embeds, components or allowed_mentions (the message says what is wrong), a reply target from another channel, or a non-text channel. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot cannot view or post in this channel, or tried to mention @everyone or roles without permission. |
| 403 |  | Blocked by the community’s AutoMod rules. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 409 |  | Idempotency-Key was already used with a different body. |
| 410 |  | The message created with this Idempotency-Key was deleted. |
| 429 |  | Channel slowmode is active. Wait Retry-After seconds. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Send an image

`POST /api/v1/channels/{channelId}/messages/image`

Uploads a picture and sends it as a message, such as a welcome card your bot has drawn. Send the request as `multipart/form-data`, not JSON. Images are kept for 7 days, the same as pictures people send; to show one for longer, host it yourself and use an embed. Slowmode, AutoMod and mention permissions apply. An Idempotency-Key works as it does for text messages.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + sendMessages + attachFiles
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| image | body | file | Yes | One PNG, JPEG, WebP or GIF, up to 5 MB. |
| content | body | string | No | Message text. Markdown and mentions (<@userId>, <@&roleId>) are supported. Up to 4000 characters |
| embeds | body | Embed[] | No | Rich embeds, as JSON text. Up to 10 items |
| replyToId | body | integer | No | Reply to a message in the same channel. |
| components | body | Component[] | No | Action rows with buttons or menus, as JSON text. Up to 5 items |
| allowed_mentions | body | object | No | Who the message may notify, as JSON text. |
| Idempotency-Key | header | string | No | Any unique value for this message, such as a UUID. Kept for 24 hours. Up to 100 characters |

### Example request

```bash
curl -X POST "https://mooted.app/api/v1/channels/100/messages/image" \
  -H "Authorization: Bot $TOKEN" \
  -H "Idempotency-Key: 3f2b6c1e-9d4a-4e0b-8c51-0d7a2e6b9f10" \
  -F "image=@welcome.png" \
  -F "content=Welcome, Sam!"
```

### Example response

```
HTTP 201

{
  "id": 200,
  "channelId": 100,
  "content": "Welcome, Sam!",
  "embeds": [],
  "components": [],
  "attachments": [
    {
      "url": "https://mooted.app/community-uploads/3f2b6c1e9d4a4e0b8c510d7a2e6b9f10/welcome.webp"
    }
  ],
  "pinned": false,
  "createdAt": "2026-11-08 12:00:00",
  "updatedAt": null,
  "replyToId": null,
  "author": {
    "id": 321,
    "publicId": "104857600321",
    "username": "orbit#0001",
    "displayName": "Orbit",
    "avatarUrl": "https://mooted.app/community-uploads/orbit.png",
    "bot": 1
  },
  "mentions": [],
  "mentionRoleIds": []
}
```

Message object: id, channelId, content, embeds, components (always an array), attachments ([{url}] for an uploaded image; empty without the Message Content intent), pinned, reactions ([{emoji, count, me}]), createdAt, updatedAt, replyToId, author {id, publicId, username, displayName, avatarUrl, bannerUrl, bot}, mentions (the users mentioned in the content, whichever form was used) and mentionRoleIds. A repeated Idempotency-Key returns 200 with the original message.

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | No image, more than one, a file that is not a supported picture, text over 4,000 characters, invalid embeds, components or allowed_mentions, a reply target from another channel, or a non-text channel. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot cannot view or post in this channel, lacks Attach files, or tried to mention @everyone or roles without permission. |
| 403 |  | Blocked by the community’s AutoMod rules. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 409 |  | Idempotency-Key was already used with a different message or picture. |
| 410 |  | The message created with this Idempotency-Key was deleted. |
| 413 |  | The image is over 5 MB. |
| 429 |  | Channel slowmode is active, or the bot sent more than 30 images in a minute. Wait Retry-After seconds. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Edit a message

`PATCH /api/v1/channels/{channelId}/messages/{messageId}`

Edits a message the bot sent. Bots cannot edit other people’s messages. Fields you leave out keep their current value; send `components: []` to remove all components.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + sendMessages
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| messageId | path | integer | Yes | Message ID. |
| content | body | string | No | Message text. Markdown and mentions (<@userId>, <@&roleId>) are supported. Up to 4000 characters |
| embeds | body | Embed[] | No | Rich embeds; see Embeds on this page. Up to 10 items |
| components | body | Component[] | No | Up to 5 action rows, each with up to 5 buttons or one menu (options, people, roles or channels); see Components on the Messages page. A message with components still needs content or embeds. Up to 5 items |
| allowed_mentions | body | object | No | Who the message may notify: {"parse": ["users", "roles", "everyone"], "users": [ids], "roles": [ids]}. Leave it out for the default rules. {"parse": []} renders mentions but notifies nobody; with users or roles lists only those are notified. |

### Example request

```bash
curl -X PATCH "https://mooted.app/api/v1/channels/100/messages/200" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"Updated message"}'
```

### Example response

```
HTTP 200

{
  "id": 200,
  "channelId": 100,
  "content": "Updated message",
  "embeds": [],
  "components": [],
  "attachments": [],
  "pinned": false,
  "createdAt": "2026-11-08 12:00:00",
  "updatedAt": "2026-11-08 12:05:00",
  "replyToId": null,
  "author": {
    "id": 321,
    "publicId": "104857600321",
    "username": "orbit#0001",
    "displayName": "Orbit",
    "avatarUrl": "https://mooted.app/community-uploads/orbit.png",
    "bot": 1
  },
  "mentions": [],
  "mentionRoleIds": []
}
```

Message object: id, channelId, content, embeds, components (always an array), attachments ([{url}] for an uploaded image; empty without the Message Content intent), pinned, reactions ([{emoji, count, me}]), createdAt, updatedAt, replyToId, author {id, publicId, username, displayName, avatarUrl, bannerUrl, bot}, mentions (the users mentioned in the content, whichever form was used) and mentionRoleIds.

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Empty message, content too long, or invalid embeds, components or allowed_mentions. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 |  | The message does not exist or was not sent by this bot. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Delete a message

`DELETE /api/v1/channels/{channelId}/messages/{messageId}`

Deletes a message. The bot can always delete its own messages; deleting anyone else’s needs Manage messages.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel; manageMessages to delete other people’s messages
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| messageId | path | integer | Yes | Message ID. |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/channels/100/messages/200" \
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
| 403 | `MISSING_PERMISSIONS` | The bot cannot view the channel, or lacks Manage messages for someone else’s message. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 |  | Message not found in this channel. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Add a reaction

`PUT /api/v1/channels/{channelId}/messages/{messageId}/reactions/{emoji}`

Adds the bot’s reaction to a message. Adding the same reaction twice does nothing. Custom emojis from another server work when the bot is in that server and has useExternalEmoji here.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + addReactions
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| messageId | path | integer | Yes | Message ID. |
| emoji | path | string | Yes | An emoji such as 👍, or a name: `:thumbsup:` for a standard one, `:party_cat:` for a custom one from this server. URL-encode it (%F0%9F%91%8D for 👍). Discord’s `name:id` also works; the ID is ignored. Up to 60 characters |

### Example request

```bash
curl -X PUT "https://mooted.app/api/v1/channels/100/messages/200/reactions/%F0%9F%91%8D" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Unknown emoji: not a standard emoji or a custom one the bot can use here. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 |  | Message not found in this channel. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Remove the bot’s reaction

`DELETE /api/v1/channels/{channelId}/messages/{messageId}/reactions/{emoji}`

Removes the bot’s own reaction from a message. Removing a reaction the bot has not added does nothing.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| messageId | path | integer | Yes | Message ID. |
| emoji | path | string | Yes | An emoji such as 👍, or a name: `:thumbsup:` for a standard one, `:party_cat:` for a custom one from this server. URL-encode it (%F0%9F%91%8D for 👍). Discord’s `name:id` also works; the ID is ignored. Up to 60 characters |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/channels/100/messages/200/reactions/%F0%9F%91%8D" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Empty or too long emoji. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 |  | Message not found in this channel. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Remove someone’s reaction

`DELETE /api/v1/channels/{channelId}/messages/{messageId}/reactions/{emoji}/{userId}`

Removes another person’s reaction from a message, for example to keep a reaction-role or giveaway message tidy.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + manageMessages
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| messageId | path | integer | Yes | Message ID. |
| emoji | path | string | Yes | An emoji such as 👍, or a name: `:thumbsup:` for a standard one, `:party_cat:` for a custom one from this server. URL-encode it (%F0%9F%91%8D for 👍). Discord’s `name:id` also works; the ID is ignored. Up to 60 characters |
| userId | path | integer | Yes | User ID of the person whose reaction to remove. |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/channels/100/messages/200/reactions/%F0%9F%91%8D/123" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Empty or too long emoji, or an invalid user ID. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot cannot view the channel or lacks Manage messages. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 |  | Message not found in this channel. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## List who reacted

`GET /api/v1/channels/{channelId}/messages/{messageId}/reactions/{emoji}`

Lists the people who reacted with an emoji, in user ID order. Page with after like List members. Every message object also has a reactions summary: [{emoji, count, me}].

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + readHistory
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| messageId | path | integer | Yes | Message ID. |
| emoji | path | string | Yes | An emoji such as 👍, or a name: `:thumbsup:` for a standard one, `:party_cat:` for a custom one from this server. URL-encode it (%F0%9F%91%8D for 👍). Discord’s `name:id` also works; the ID is ignored. Up to 60 characters |
| limit | query | integer | No | How many items to return. 1–100. Default: 50 |
| after | query | integer | No | Only return users with an ID higher than this. Default: 0 |

### Example request

```bash
curl "https://mooted.app/api/v1/channels/100/messages/200/reactions/%F0%9F%91%8D?limit=50&after=0" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "users": [
    {
      "id": 123,
      "publicId": "104857600123",
      "username": "sam#1024",
      "displayName": "Sam",
      "avatarUrl": "https://mooted.app/community-uploads/sam.png",
      "bannerUrl": "https://mooted.app/community-uploads/sam-banner.png",
      "bot": 0
    }
  ],
  "next": null
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Empty or too long emoji. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 |  | Message not found in this channel. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Delete many messages

`POST /api/v1/channels/{channelId}/messages/bulk-delete`

Deletes up to 100 messages from one channel in a single request (for purge or clean commands). IDs that are not in this channel are skipped; the response lists the IDs that were deleted. Each deleted message still produces a MESSAGE_DELETE event, and one MESSAGE_BULK_DELETE entry is written to the audit log.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + manageMessages
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| messages | body | integer[] | Yes | Message IDs to delete (1–100, unique). 1–100 items |
| reason | body | string | No | Reason shown in the audit log. Up to 500 characters |

### Example request

```bash
curl -X POST "https://mooted.app/api/v1/channels/100/messages/bulk-delete" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"messages":[200,201,202],"reason":"Purge spam"}'
```

### Example response

```
HTTP 200

{
  "deleted": [
    200,
    201,
    202
  ]
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | messages is not a list of 1–100 unique IDs, or the reason is too long. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot cannot view the channel or lacks Manage messages. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Show the typing indicator

`POST /api/v1/channels/{channelId}/typing`

Shows “Bot is typing…” in the channel for a few seconds. Send no body.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + sendMessages
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |

### Example request

```bash
curl -X POST "https://mooted.app/api/v1/channels/100/typing" \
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
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## List pinned messages

`GET /api/v1/channels/{channelId}/pins`

Returns up to 100 pinned messages in a text channel, newest first. As in history, other people’s text is empty without the Message Content intent.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + readHistory
- **Intent:** Message Content (enable it on the Bot page of the Developer Portal)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |

### Example request

```bash
curl "https://mooted.app/api/v1/channels/100/pins" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "messages": [
    {
      "id": 200,
      "channelId": 100,
      "content": "Hello from Mooted!",
      "embeds": [],
      "components": [],
      "attachments": [],
      "pinned": true,
      "createdAt": "2026-11-08 12:00:00",
      "updatedAt": null,
      "replyToId": null,
      "author": {
        "id": 321,
        "publicId": "104857600321",
        "username": "orbit#0001",
        "displayName": "Orbit",
        "avatarUrl": "https://mooted.app/community-uploads/orbit.png",
        "bot": 1
      },
      "mentions": [],
      "mentionRoleIds": []
    }
  ]
}
```

Message object: id, channelId, content, embeds, components (always an array), attachments ([{url}] for an uploaded image; empty without the Message Content intent), pinned, reactions ([{emoji, count, me}]), createdAt, updatedAt, replyToId, author {id, publicId, username, displayName, avatarUrl, bannerUrl, bot}, mentions (the users mentioned in the content, whichever form was used) and mentionRoleIds.

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Not a text channel. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot cannot view or read this channel. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Pin a message

`PUT /api/v1/channels/{channelId}/pins/{messageId}`

Pins a message in its channel. Logged in the audit log.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + pinMessages
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| messageId | path | integer | Yes | Message ID. |

### Example request

```bash
curl -X PUT "https://mooted.app/api/v1/channels/100/pins/200" \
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
| 404 |  | Message not found in this channel. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Unpin a message

`DELETE /api/v1/channels/{channelId}/pins/{messageId}`

Removes a pin from a message. Logged in the audit log.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + pinMessages
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| messageId | path | integer | Yes | Message ID. |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/channels/100/pins/200" \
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
| 404 |  | Message not found in this channel. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |


## Embeds

Send up to 10 embeds per message. An embed needs a title, description, image or at least one field. All embeds in a message share a 6,000 character limit: titles and author names up to 256, descriptions up to 4,096, footer text up to 2,048, up to 25 fields (name 256, value 1,024). `color` is a number from 0 to 16777215. Links may be HTTP or HTTPS; images and icons must be HTTPS. People can click user mentions in embed descriptions and field values to open a profile, and click displayed images or thumbnails to open the image viewer. To upload a picture instead of linking to one, use [Send an image](#create-image-message).

```json
{
  "embeds": [
    {
      "title": "Ticket opened",
      "description": "A helper will be with you shortly.",
      "color": 4489176,
      "fields": [
        {
          "name": "Status",
          "value": "Open",
          "inline": true
        }
      ],
      "footer": {
        "text": "Orbit tickets"
      }
    }
  ]
}
```

## Components

Add up to 5 action rows (`type: 1`) to a message. Each row holds up to 5 buttons or exactly one select menu. Buttons (`type: 2`) have a `style`: 1 primary, 2 secondary, 3 success, 4 danger or 5 link. Styles 1–4 need a `custom_id` (1–100 characters, unique in the message) and no `url`; link buttons need an http(s) `url` and no `custom_id`, and open through Mooted’s external link warning. A button needs a `label` (up to 80 characters) or an `emoji` (`{ "name": "✅" }` or just `"✅"`), and can be `disabled`. String selects (`type: 3`) take a `custom_id`, an optional `placeholder` (150), `min_values` and `max_values` (default 1) and 1–25 `options` with `label`, `value` (unique), optional `description`, `emoji` and `default`. Three menus are filled in by Mooted, with a search box: people (`type: 5`), roles (`type: 6`) and channels (`type: 8`, optionally limited with `channel_types`: `text`, `voice`, `forum`). They take the same fields without `options`, and `default_values` such as `[{ "id": 123, "type": "user" }]` to preselect some. Their interaction has the chosen IDs in `values` and the details in `resolved`. Members only see roles and channels that they may see; role and channel menus do not work in DMs. A message with components still needs content or embeds; edit with `components: []` to remove them.

```json
{
  "content": "Cup #1 starts at 20:00.",
  "components": [
    {
      "type": 1,
      "components": [
        {
          "type": 2,
          "style": 1,
          "label": "Register",
          "custom_id": "reg:abc123",
          "emoji": {
            "name": "✅"
          }
        },
        {
          "type": 2,
          "style": 5,
          "label": "Open dropmap",
          "url": "https://mooted.dropmark.xyz/42/abc/dropmap"
        }
      ]
    },
    {
      "type": 1,
      "components": [
        {
          "type": 3,
          "custom_id": "pick:abc123",
          "placeholder": "Choose a tournament",
          "min_values": 1,
          "max_values": 1,
          "options": [
            {
              "label": "Cup #1",
              "value": "t1",
              "description": "Starts 20:00"
            }
          ]
        }
      ]
    }
  ]
}
```

## Mentions

Write `<@userId>` to mention a person and `<@&roleId>` to mention a role; both render as pills. Role mentions notify the role’s members when the bot may mention the role (it has Mention roles, or the role is mentionable). `@RoleName` keeps working.

## Allowed mentions

Send `allowed_mentions` to control who a message notifies, with Discord’s semantics: `parse` lists the kinds that may notify (`users`, `roles`, `everyone`), and `users` / `roles` list specific IDs instead. `{ "parse": [] }` renders mentions but notifies nobody. Leave it out for the default rules. Mention permissions are only checked for mentions that actually notify someone.

```json
{
  "content": "<@123> your team is registered, <@&7> please check in.",
  "allowed_mentions": {
    "users": [
      123
    ]
  }
}
```
