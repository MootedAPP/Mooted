# Forum posts & polls

Read, open, tag, lock and answer forum posts, and run polls.

## List forum posts

`GET /api/v1/channels/{channelId}/posts`

Returns the posts in a forum channel, newest first. Page backwards by passing the smallest id you received as before. Titles, tags and counts are always there; other people’s text and pictures need the Message Content intent.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + readHistory
- **Intent:** Message Content (enable it on the Bot page of the Developer Portal)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | ID of a forum channel. |
| limit | query | integer | No | How many posts to return. 1–50. Default: 25 |
| before | query | integer | No | Only return posts with an id lower than this. |

### Example request

```bash
curl "https://mooted.app/api/v1/channels/100/posts?limit=25" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "posts": [
    {
      "id": 55,
      "channelId": 103,
      "communityId": 42,
      "title": "Sound stops after a call",
      "content": "Steps to reproduce…",
      "attachments": [],
      "tags": [
        "Bug"
      ],
      "pinned": false,
      "locked": false,
      "replyCount": 1,
      "createdAt": "2026-12-27 12:00:00",
      "lastActivityAt": "2026-12-27 12:05:00",
      "author": {
        "id": 321,
        "publicId": "104857600321",
        "username": "orbit#0001",
        "displayName": "Orbit",
        "avatarUrl": "https://mooted.app/community-uploads/orbit.png",
        "bot": 1
      }
    }
  ]
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Not a forum channel. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot cannot read this forum. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Get a forum post and its replies

`GET /api/v1/channels/{channelId}/posts/{postId}`

Returns one post with its replies, newest first. Page older replies with before.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + readHistory
- **Intent:** Message Content (enable it on the Bot page of the Developer Portal)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | ID of a forum channel. |
| postId | path | integer | Yes | Post ID from GET /channels/{channelId}/posts. |
| limit | query | integer | No | How many replies to return. 1–100. Default: 50 |
| before | query | integer | No | Only return replies with an id lower than this. |

### Example request

```bash
curl "https://mooted.app/api/v1/channels/100/posts/postId?limit=50" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "id": 55,
  "channelId": 103,
  "communityId": 42,
  "title": "Sound stops after a call",
  "content": "Steps to reproduce…",
  "attachments": [],
  "tags": [
    "Bug"
  ],
  "pinned": false,
  "locked": false,
  "replyCount": 1,
  "createdAt": "2026-12-27 12:00:00",
  "lastActivityAt": "2026-12-27 12:05:00",
  "author": {
    "id": 321,
    "publicId": "104857600321",
    "username": "orbit#0001",
    "displayName": "Orbit",
    "avatarUrl": "https://mooted.app/community-uploads/orbit.png",
    "bot": 1
  },
  "replies": [
    {
      "id": 61,
      "postId": 55,
      "content": "Thanks, we are looking into it.",
      "attachments": [],
      "replyToId": null,
      "pinned": false,
      "createdAt": "2026-12-27 12:05:00",
      "author": {
        "id": 321,
        "publicId": "104857600321",
        "username": "orbit#0001",
        "displayName": "Orbit",
        "avatarUrl": "https://mooted.app/community-uploads/orbit.png",
        "bot": 1
      }
    }
  ]
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot cannot read this forum. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | Post not found in this forum. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Create a forum post

`POST /api/v1/channels/{channelId}/posts`

Opens a post in a forum channel as the bot. AutoMod and the forum’s own rules (such as required tags) apply to bots too.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + createForumPosts
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | ID of a forum channel. |
| title | body | string | Yes | Post title. 1–100 characters |
| content | body | string | Yes | Post text. Markdown and mentions work. 1–4000 characters |
| tags | body | string[] | No | Names of tags this forum has. Up to 5 items |

### Example request

```bash
curl -X POST "https://mooted.app/api/v1/channels/100/posts" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Sound stops after a call","content":"Steps to reproduce…","tags":["Bug"]}'
```

### Example response

```
HTTP 201

{
  "id": 55,
  "channelId": 103,
  "communityId": 42,
  "title": "Sound stops after a call",
  "content": "Steps to reproduce…",
  "attachments": [],
  "tags": [
    "Bug"
  ],
  "pinned": false,
  "locked": false,
  "replyCount": 1,
  "createdAt": "2026-12-27 12:00:00",
  "lastActivityAt": "2026-12-27 12:05:00",
  "author": {
    "id": 321,
    "publicId": "104857600321",
    "username": "orbit#0001",
    "displayName": "Orbit",
    "avatarUrl": "https://mooted.app/community-uploads/orbit.png",
    "bot": 1
  }
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Invalid title, text or tags, or not a forum channel. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot cannot view this forum or lacks Create forum posts. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Edit, tag, pin or lock a forum post

`PATCH /api/v1/channels/{channelId}/posts/{postId}`

Changes the fields you send. The bot can rewrite only its own posts, but with Manage forum posts it can tag, pin and lock anyone’s, for example to close a solved question.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + readHistory; manageForumPosts for other people’s posts, pinning and locking
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | ID of a forum channel. |
| postId | path | integer | Yes | Post ID from GET /channels/{channelId}/posts. |
| title | body | string | No | New title (own posts). 1–100 characters |
| content | body | string | No | New text (own posts). 1–4000 characters |
| tags | body | string[] | No | Replaces the tags. Up to 5 items |
| pinned | body | boolean | No | Keep the post at the top of the forum. |
| locked | body | boolean | No | Stop new replies. |

### Example request

```bash
curl -X PATCH "https://mooted.app/api/v1/channels/100/posts/postId" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"tags":["Solved"],"locked":true}'
```

### Example response

```
HTTP 200

{
  "id": 55,
  "channelId": 103,
  "communityId": 42,
  "title": "Sound stops after a call",
  "content": "Steps to reproduce…",
  "attachments": [],
  "tags": [
    "Bug"
  ],
  "pinned": false,
  "locked": false,
  "replyCount": 1,
  "createdAt": "2026-12-27 12:00:00",
  "lastActivityAt": "2026-12-27 12:05:00",
  "author": {
    "id": 321,
    "publicId": "104857600321",
    "username": "orbit#0001",
    "displayName": "Orbit",
    "avatarUrl": "https://mooted.app/community-uploads/orbit.png",
    "bot": 1
  }
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | No fields, or an invalid title, text or tag. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The post belongs to someone else, or the bot lacks Manage forum posts. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | Post not found in this forum. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Delete a forum post

`DELETE /api/v1/channels/{channelId}/posts/{postId}`

Deletes a post with all its replies. This cannot be undone.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel; manageForumPosts for other people’s posts
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | ID of a forum channel. |
| postId | path | integer | Yes | Post ID from GET /channels/{channelId}/posts. |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/channels/100/posts/postId" \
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
| 404 | `NOT_FOUND` | Post not found in this forum. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Reply to a forum post

`POST /api/v1/channels/{channelId}/posts/{postId}/replies`

Adds a reply to a post as the bot. Pass replyToId to answer one particular reply.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + sendForumMessages
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | ID of a forum channel. |
| postId | path | integer | Yes | Post ID from GET /channels/{channelId}/posts. |
| content | body | string | Yes | Reply text. 1–4000 characters |
| replyToId | body | integer | No | ID of a reply in the same post to answer. |

### Example request

```bash
curl -X POST "https://mooted.app/api/v1/channels/100/posts/postId/replies" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"Thanks, we are looking into it."}'
```

### Example response

```
HTTP 201

{
  "id": 61,
  "postId": 55,
  "content": "Thanks, we are looking into it.",
  "attachments": [],
  "replyToId": null,
  "pinned": false,
  "createdAt": "2026-12-27 12:05:00",
  "author": {
    "id": 321,
    "publicId": "104857600321",
    "username": "orbit#0001",
    "displayName": "Orbit",
    "avatarUrl": "https://mooted.app/community-uploads/orbit.png",
    "bot": 1
  }
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Invalid text or replyToId. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot lacks Send messages in posts, or the post is locked. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | Post not found in this forum. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Delete a forum reply

`DELETE /api/v1/channels/{channelId}/posts/{postId}/replies/{replyId}`

Deletes one reply from a post.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel; manageForumPosts for other people’s replies
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | ID of a forum channel. |
| postId | path | integer | Yes | Post ID from GET /channels/{channelId}/posts. |
| replyId | path | integer | Yes | Reply ID from GET /channels/{channelId}/posts/{postId}. |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/channels/100/posts/postId/replies/replyId" \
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
| 404 | `NOT_FOUND` | Post or reply not found. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Create a poll

`POST /api/v1/channels/{channelId}/polls`

Posts a poll in a text channel. Members vote on it like on any other poll, and messageId is its message.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + sendMessages + createPolls
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| question | body | string | Yes | The question. 1–300 characters |
| answers | body | PollAnswer[] | Yes | 2–10 answers: plain strings, or {"text": "Harbour", "emoji": "⚓"} with up to 55 characters. 2–10 items |
| durationHours | body | integer | No | How long people can vote. One of: 1, 4, 8, 24, 72, 168, 336. Default: 24 |
| allowMultiple | body | boolean | No | Let people choose more than one answer. Default: false |
| anonymous | body | boolean | No | Hide who voted for what, from the bot too. Default: false |

### Example request

```bash
curl -X POST "https://mooted.app/api/v1/channels/100/polls" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"question":"Which map next?","answers":[{"text":"Harbour","emoji":"⚓"},"Canyon"],"durationHours":24}'
```

### Example response

```
HTTP 201

{
  "messageId": 210,
  "channelId": 100,
  "question": "Which map next?",
  "answers": [
    {
      "id": 0,
      "text": "Harbour",
      "emoji": "⚓",
      "votes": 0,
      "voterIds": []
    },
    {
      "id": 1,
      "text": "Canyon",
      "emoji": "",
      "votes": 0,
      "voterIds": []
    }
  ],
  "allowMultiple": false,
  "anonymous": false,
  "totalVoters": 0,
  "expiresAt": "2026-12-28T12:00:00.000Z",
  "ended": false
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Invalid question, answers or duration, or not a text channel. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Get poll results

`GET /api/v1/channels/{channelId}/polls/{messageId}`

Returns a poll with its current votes. voterIds lists who chose each answer (the first 1,000 votes), or is null for an anonymous poll. Polls the bot did not make need the Message Content intent.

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
curl "https://mooted.app/api/v1/channels/100/polls/200" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "messageId": 210,
  "channelId": 100,
  "question": "Which map next?",
  "answers": [
    {
      "id": 0,
      "text": "Harbour",
      "emoji": "⚓",
      "votes": 0,
      "voterIds": []
    },
    {
      "id": 1,
      "text": "Canyon",
      "emoji": "",
      "votes": 0,
      "voterIds": []
    }
  ],
  "allowMultiple": false,
  "anonymous": false,
  "totalVoters": 0,
  "expiresAt": "2026-12-28T12:00:00.000Z",
  "ended": false
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `MISSING_INTENT` | Someone else’s poll, and the Message Content intent is off. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | That message is not a poll in this channel. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## End a poll

`POST /api/v1/channels/{channelId}/polls/{messageId}/end`

Closes a poll now and returns its final results. Send no body.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + readHistory; manageMessages for other people’s polls
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| messageId | path | integer | Yes | Message ID. |

### Example request

```bash
curl -X POST "https://mooted.app/api/v1/channels/100/polls/200/end" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "messageId": 210,
  "channelId": 100,
  "question": "Which map next?",
  "answers": [
    {
      "id": 0,
      "text": "Harbour",
      "emoji": "⚓",
      "votes": 0,
      "voterIds": []
    },
    {
      "id": 1,
      "text": "Canyon",
      "emoji": "",
      "votes": 0,
      "voterIds": []
    }
  ],
  "allowMultiple": false,
  "anonymous": false,
  "totalVoters": 0,
  "expiresAt": "2026-12-28T12:00:00.000Z",
  "ended": true
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_FOUND` | That message is not a poll in this channel. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

