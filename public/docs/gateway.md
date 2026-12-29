# Gateway (events)

Receive messages, commands, member and presence events by long polling.

## How polling works

- Call `GET /gateway` once and keep its `cursor` (or start with `after=0` to receive everything from the last seven days).
- Call `GET /gateway/events?after=CURSOR`. It returns as soon as there are events, or after 25 seconds with an empty list.
- Store the returned `cursor` and use it for the next call, even when `events` is empty. Keep only one poll open at a time.
- After a restart, continue from the cursor you stored: nothing is lost for seven days. Do not poll an old cursor or `after=0` in a loop; reading the same events again is limited (429 `GATEWAY_REPLAY_LIMIT`, with the `cursor` to continue from).
- Ignore messages whose `author.bot` is 1 to avoid reply loops between bots.

## Event types

| Event | Sent when | Requires |
| --- | --- | --- |
| MESSAGE_CREATE | A message is sent in a channel the bot can read. Includes embeds, components, mentions and mentionRoleIds. | Read message history (content: Message Content intent, except the bot’s own messages) |
| MESSAGE_UPDATE | A message is edited. With the Message Content intent, previousContent is the text before the edit. | Read message history |
| MESSAGE_DELETE | A message is deleted. With the Message Content intent, content is the deleted text (for logging); otherwise it is empty. | Read message history |
| MESSAGE_REACTION_ADD | Someone reacts to a message: messageId, channelId, communityId, userId, emoji (the emoji itself, or `:serverId_name:` for a custom one), emojiName (its name, such as thumbsup or party_cat), messageAuthorId and user. | Read message history |
| MESSAGE_REACTION_REMOVE | Someone removes a reaction (same fields as MESSAGE_REACTION_ADD). | Read message history |
| FORUM_POST_CREATE | Someone opens a post in a forum: id, channelId, communityId, userId, title, content, tags, attachments and author. | Read message history (content: Message Content intent) |
| FORUM_REPLY_CREATE | Someone replies to a forum post: id, postId, channelId, communityId, userId, content, replyToId, attachments and author. | Read message history (content: Message Content intent) |
| INTERACTION_CREATE | A member runs one of your slash commands, types an option that has suggestions, presses a button or chooses options on one of your messages, or submits one of your modals. See Commands & interactions. | Send messages (DM interactions: none) |
| COMMUNITY_CREATE | The bot is installed in a community, or its permissions there change (for example someone edits its roles or a role’s permissions): communityId, name, iconUrl, ownerId and the permissions it holds now. | Nothing |
| COMMUNITY_DELETE | The bot is uninstalled, leaves, is kicked or banned, or the community is deleted: communityId. | Nothing |
| MEMBER_ADD | Someone joins a community the bot is in: communityId, userId and roleIds. | Server Members intent |
| MEMBER_REMOVE | Someone leaves or is removed. reason is leave, kick or ban; roleIds are the roles they had, so you can give them back when they return. | Server Members intent |
| MEMBER_UPDATE | A member’s roles, nickname or timeout change: communityId, userId and their state afterwards (roleIds, nickname, timeoutUntil). Changes made together arrive as one event. | Server Members intent |
| MEMBER_BAN_ADD | Someone is banned, including people who were not a member: communityId, userId. | Server Members intent |
| MEMBER_BAN_REMOVE | A ban is lifted: communityId, userId. | Server Members intent |
| CHANNEL_CREATE | A channel is created: id, communityId, name, kind, topic, categoryId, position, slowmode. | View channels (for that channel) |
| CHANNEL_UPDATE | A channel’s name, topic, slowmode, category or type changes. previous has the old name, topic, slowmode and categoryId. | View channels (for that channel) |
| CHANNEL_DELETE | A channel the bot could view is deleted (same fields as CHANNEL_CREATE). | View channels (for that channel) |
| ROLE_CREATE | A role is created: id, communityId, name, color, position, permissions, mentionable, hoist. | View channels |
| ROLE_UPDATE | A role’s name, colour, permissions, mentionability or hoist changes. previous has the old name and color. | View channels |
| ROLE_DELETE | A role is deleted (same fields as ROLE_CREATE). | View channels |
| VOICE_STATE_UPDATE | Someone joins or leaves a voice channel: communityId, userId, channelId (null when they left) and previousChannelId (null when they joined). Moving between channels sends a leave and then a join. | View channels (for one of the channels) |
| PRESENCE_UPDATE | A member’s visible status or activity changes. | Presence intent |

## Get gateway information

`GET /api/v1/gateway`

Returns how to receive events and the newest event cursor. Pass cursor as after to GET /gateway/events to only receive events that happen from now on.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Example request

```bash
curl "https://mooted.app/api/v1/gateway" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "transport": "long-poll",
  "eventsUrl": "/api/v1/gateway/events",
  "cursor": 1500,
  "pollTimeout": 25000,
  "bot": {
    "applicationId": "65f0c2a1b3d4e5f601234567",
    "userId": 321,
    "username": "orbit#0001",
    "name": "Orbit",
    "bio": "",
    "bannerUrl": "",
    "public": false,
    "messageContent": false,
    "membersIntent": false,
    "presenceIntent": false,
    "hasToken": true,
    "online": true,
    "iconUrl": ""
  }
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Receive events (long poll)

`GET /api/v1/gateway/events`

Waits up to 25 seconds for new events and returns them in order. Save the returned cursor and send it as after on the next request, even when events is empty. Events the bot is not allowed to see are filtered out, and message content is only included with the Message Content intent. Events are kept for 7 days, and only events from channels the bot could read when they happened are kept at all. Once a message is deleted, its earlier MESSAGE_CREATE and MESSAGE_UPDATE events are still delivered to a bot that reads them late, but without text, embeds, components or attachments. Continuing from the last cursor you were given always works, however long the bot was offline. Going back to an older cursor (or to 0) is meant for restarts: a bot can read up to 10,000 events again that it already received in 10 minutes.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Rate limit:** Not counted toward the REST budget. At most 2 open polls per bot and 10 per bot owner; extra polls get 429 GATEWAY_LIMIT with Retry-After: 5. A bot can start 300 polls per minute (GET or HEAD; then 429 GATEWAY_RATE_LIMIT). One polling loop never reaches that: a poll that follows an answered poll within a quarter of a second waits and returns the events of that time together.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| after | query | integer | No | Return events after this cursor. Use 0 the first time, then the cursor from the previous response. Default: 0 |

### Example request

```bash
curl "https://mooted.app/api/v1/gateway/events?after=0" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "events": [
    {
      "id": 1501,
      "type": "MESSAGE_CREATE",
      "data": {
        "id": 200,
        "channelId": 100,
        "communityId": 42,
        "content": "hi <@321>",
        "userId": 123,
        "createdAt": "2026-11-08 12:00:00",
        "embeds": [],
        "components": [],
        "author": {
          "id": 123,
          "publicId": "104857600123",
          "username": "sam#1024",
          "displayName": "Sam",
          "avatarUrl": "https://mooted.app/community-uploads/sam.png",
          "bannerUrl": "https://mooted.app/community-uploads/sam-banner.png",
          "bot": 0
        },
        "mentions": [
          {
            "id": 321,
            "publicId": "104857600321",
            "username": "orbit#0001",
            "displayName": "Orbit",
            "avatarUrl": "https://mooted.app/community-uploads/orbit.png",
            "bot": 1
          }
        ],
        "mentionRoleIds": []
      }
    }
  ],
  "cursor": 1501
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 |  | The token was reset or revoked while the poll was open. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 | `GATEWAY_LIMIT` | Too many polls are already open for this bot or its owner. |
| 429 | `GATEWAY_RATE_LIMIT` | More than 300 polls started in a minute. Wait Retry-After seconds and keep one poll open at a time. |
| 429 | `GATEWAY_REPLAY_LIMIT` | The bot read more than 10,000 events again that it had already received (for example by polling after=0 in a loop). Continue from the cursor in the response, or wait Retry-After seconds. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

