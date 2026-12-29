# Direct messages

Message people directly from your bot.

## When a bot can send a DM

- The person shares a community with the bot (one where the bot is installed).
- They have not blocked the bot.
- They accept direct messages from community members (their privacy setting is not “friends only” or “nobody”).

Otherwise the request fails with 403 `CANNOT_DM`.

## Message requests

- When the person used your bot in the last 24 hours (ran a command, pressed a button or submitted a form) or already has a conversation with it, the message goes to their DM list with a BOT tag.
- Any other first message arrives as a message request, exactly like a message from a person they do not know. The response has `pending: true`. They can accept, decline or block.
- While a request is pending the bot can send 3 messages in total. If the person declines, later messages fail with 403 `CANNOT_DM`; a bot cannot re-open the conversation.
- Send DMs in response to something the person did (a command, a button) whenever you can: those are delivered directly.

Buttons and selects on DM messages work once the conversation is accepted and produce interactions with `dm: true`, `communityId: null` and `member: null`.

## Send a direct message

`POST /api/v1/users/{userId}/messages`

Sends a direct message to a person who shares a community with the bot. If they used the bot in the last 24 hours (a command, a button or a form) or already have a conversation with it, the message appears in their DM list as a conversation with the bot (BOT tag). Otherwise it arrives as a message request, like a message from a stranger: pending is true in the response, the bot can send up to 3 messages until the person accepts, and if they decline the bot can no longer message them. Components work in DMs too once the conversation is accepted: their interactions arrive with dm: true.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| userId | path | string | Yes | Internal user ID, or the public ID used inside <@...> mentions from the web composer. |
| content | body | string | No | Message text. Markdown and mentions (<@userId>, <@&roleId>) are supported. Up to 4000 characters |
| embeds | body | Embed[] | No | Rich embeds; see Embeds on this page. Up to 10 items |
| components | body | Component[] | No | Up to 5 action rows, each with up to 5 buttons or one menu (options, people, roles or channels); see Components on the Messages page. A message with components still needs content or embeds. Up to 5 items |
| allowed_mentions | body | object | No | Who the message may notify: {"parse": ["users", "roles", "everyone"], "users": [ids], "roles": [ids]}. Leave it out for the default rules. {"parse": []} renders mentions but notifies nobody; with users or roles lists only those are notified. |

### Example request

```bash
curl -X POST "https://mooted.app/api/v1/users/123/messages" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"Your team is registered for Cup #1.","components":[{"type":1,"components":[{"type":2,"style":4,"label":"Unregister","custom_id":"unreg:abc123"}]}]}'
```

### Example response

```
HTTP 201

{
  "id": 9001,
  "channelId": 77,
  "content": "Your team is registered for Cup #1.",
  "embeds": [],
  "components": [
    {
      "type": 1,
      "components": [
        {
          "type": 2,
          "style": 4,
          "label": "Unregister",
          "custom_id": "unreg:abc123"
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
  "mentionRoleIds": [],
  "dm": true,
  "pending": false
}
```

Message object: id, channelId, content, embeds, components (always an array), attachments ([{url}] for an uploaded image; empty without the Message Content intent), pinned, reactions ([{emoji, count, me}]), createdAt, updatedAt, replyToId, author {id, publicId, username, displayName, avatarUrl, bannerUrl, bot}, mentions (the users mentioned in the content, whichever form was used) and mentionRoleIds. channelId is the DM conversation’s id and dm is true. pending is true while the message is waiting in the person’s message requests.

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Empty message or invalid embeds, components or allowed_mentions. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `CANNOT_DM` | The person shares no community with the bot, blocked it, does not accept direct messages from community members, declined the bot’s message request, or has not answered it after 3 messages. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Edit a direct message

`PATCH /api/v1/users/{userId}/messages/{messageId}`

Edits a direct message the bot sent. Fields you leave out keep their current value.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| userId | path | string | Yes | Internal user ID, or the public ID used inside <@...> mentions from the web composer. |
| messageId | path | integer | Yes | Message ID. |
| content | body | string | No | Message text. Markdown and mentions (<@userId>, <@&roleId>) are supported. Up to 4000 characters |
| embeds | body | Embed[] | No | Rich embeds; see Embeds on this page. Up to 10 items |
| components | body | Component[] | No | Up to 5 action rows, each with up to 5 buttons or one menu (options, people, roles or channels); see Components on the Messages page. A message with components still needs content or embeds. Up to 5 items |
| allowed_mentions | body | object | No | Who the message may notify: {"parse": ["users", "roles", "everyone"], "users": [ids], "roles": [ids]}. Leave it out for the default rules. {"parse": []} renders mentions but notifies nobody; with users or roles lists only those are notified. |

### Example request

```bash
curl -X PATCH "https://mooted.app/api/v1/users/123/messages/200" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"Your team is unregistered.","components":[]}'
```

### Example response

```
HTTP 200

{
  "id": 9001,
  "channelId": 77,
  "content": "Your team is unregistered.",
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
  "mentionRoleIds": [],
  "dm": true
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Empty message or invalid fields. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | The message does not exist or was not sent by this bot. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Delete a direct message

`DELETE /api/v1/users/{userId}/messages/{messageId}`

Deletes a direct message the bot sent.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| userId | path | string | Yes | Internal user ID, or the public ID used inside <@...> mentions from the web composer. |
| messageId | path | integer | Yes | Message ID. |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/users/123/messages/200" \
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
| 404 | `NOT_FOUND` | The message does not exist or was not sent by this bot. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

