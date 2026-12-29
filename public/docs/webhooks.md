# Webhooks

Post messages into a channel with nothing but a webhook URL, and create webhooks from your bot.

## Create a webhook

In a community, open the text channel’s settings, choose **Integrations → Webhooks** and create one (you need Manage webhooks). Copy its URL; it looks like `https://mooted.app/api/webhooks/TOKEN`. A community can have up to 15 webhooks.

A bot with **Manage webhooks** can create them too: see [Create a webhook](#create-webhook) below, or `bot.createWebhook(channelId, name)` in the JavaScript client. If your bot is already in a community, add it again with the new permission ticked.

To post without writing any code, paste the URL into the [webhook sender](https://mooted.app/webhooks), write your message and check the preview before you send it. You can also load messages you already sent, change them and save.

## Replies and relays

To answer a message, send its ID as `replyToId`. It must be in the webhook’s own channel, and the person is not pinged. A relay that copies messages between chats can remember which message became which, then use the `replyToId` in MESSAGE_CREATE to link the copy as well. Discord’s `message_reference: { "message_id": 200 }` works too; add `"fail_if_not_exists": false` to still post when that message was deleted.

## Buttons

Any webhook can put buttons under its messages. A button has one of five styles: 1 primary, 2 secondary, 3 success, 4 danger or 5 link. Link buttons open a `url`. The others can send another message when somebody presses them: put it in `on_press`.

| Field in `on_press` | What it does |
| --- | --- |
| `message` | The message to send: `content`, `embeds`, `components`, `username` and `avatar_url`, just like a normal webhook message. Its buttons can have an `on_press` too, up to 3 messages deep. |
| `reply` | `true` sends it as a reply to the message with the button. Default `false`. |
| `ephemeral` | `true` shows it only to the person who pressed. Default `false`, which posts it for everyone. Use it together with `reply` for both. |

These messages never notify anyone, even when they contain a mention. Public ones count toward the webhook’s limit of 30 messages a minute, and each person can send one every 5 seconds. Only somebody with the webhook URL can read what is in `on_press`.

To run your own code instead, or to use select menus, create the webhook from your bot and give the button a `custom_id` without `on_press`: the bot gets an `INTERACTION_CREATE` event and answers it exactly like a button on its own message.

```javascript
import { MootedWebhook, actionRow, linkButton, messageButton } from './mooted-bot.mjs';

const webhook = new MootedWebhook(process.env.WEBHOOK_URL);
const message = await webhook.send('Version 2.0 is out!', {
  username: 'Releases',
  components: [actionRow(
    messageButton({ label: 'What changed?', message: 'Faster search and a new inbox.', reply: true, ephemeral: true }),
    linkButton({ label: 'Read more', url: 'https://example.com/changes' })
  )]
});
await webhook.edit(message.id, 'Version 2.0.1 is out!');
```

## Create a webhook

`POST /api/v1/channels/{channelId}/webhooks`

Creates a webhook in a text or announcement channel and returns its URL. Messages sent through it appear under the webhook’s own name. Keep the token and URL secret. Creating one is recorded in the audit log.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + sendMessages + manageWebhooks
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| name | body | string | Yes | The name the webhook posts with. 1–80 characters |

### Example request

```bash
curl -X POST "https://mooted.app/api/v1/channels/100/webhooks" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Release notes"}'
```

### Example response

```
HTTP 201

{
  "id": 12,
  "communityId": 42,
  "channelId": 100,
  "name": "Release notes",
  "avatarUrl": "",
  "creatorId": 321,
  "createdAt": "2026-12-24 12:00:00",
  "token": "WEBHOOK_TOKEN",
  "url": "https://mooted.app/api/webhooks/WEBHOOK_TOKEN"
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Invalid name, or a channel the bot cannot post in or that is not a text channel. |
| 400 | `WEBHOOK_LIMIT` | The community already has 15 webhooks. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## List a channel’s webhooks

`GET /api/v1/channels/{channelId}/webhooks`

Lists every webhook in a channel. token and url are filled in only for webhooks this bot created; for all others they are null.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + manageWebhooks
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |

### Example request

```bash
curl "https://mooted.app/api/v1/channels/100/webhooks" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "webhooks": [
    {
      "id": 12,
      "communityId": 42,
      "channelId": 100,
      "name": "Release notes",
      "avatarUrl": "",
      "creatorId": 321,
      "createdAt": "2026-12-24 12:00:00",
      "token": "WEBHOOK_TOKEN",
      "url": "https://mooted.app/api/webhooks/WEBHOOK_TOKEN"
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

## Edit a webhook

`PATCH /api/v1/webhooks/{webhookId}`

Renames a webhook or moves it to another text channel in the same community. Its URL stays the same.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + manageWebhooks
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| webhookId | path | integer | Yes | Webhook ID from the create or list endpoint. |
| name | body | string | No | New name. 1–80 characters |
| channelId | body | integer | No | Channel to move it to. The bot needs the same permissions there, and must be able to post. |

### Example request

```bash
curl -X PATCH "https://mooted.app/api/v1/webhooks/12" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Releases"}'
```

### Example response

```
HTTP 200

{
  "id": 12,
  "communityId": 42,
  "channelId": 100,
  "name": "Releases",
  "avatarUrl": "",
  "creatorId": 321,
  "createdAt": "2026-12-24 12:00:00",
  "token": "WEBHOOK_TOKEN",
  "url": "https://mooted.app/api/webhooks/WEBHOOK_TOKEN"
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Nothing to change, an invalid name or a channel the webhook cannot use. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 |  | The webhook does not exist, or the bot is missing Manage webhooks or access to its channel. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Delete a webhook

`DELETE /api/v1/webhooks/{webhookId}`

Deletes a webhook. Its URL stops working straight away.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + manageWebhooks
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| webhookId | path | integer | Yes | Webhook ID from the create or list endpoint. |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/webhooks/12" \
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
| 404 |  | The webhook does not exist, or the bot is missing Manage webhooks or access to its channel. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Post through a webhook

`POST /api/webhooks/{token}`

Posts a message to the webhook’s text channel. It appears under the webhook’s own name, or under username and avatar_url when you send them for this one message, never as the person who created it. Add ?wait=true to get the message back, including the ID you need to edit or delete it later; without it the answer is an empty 204. Any webhook can use link buttons, and buttons with on_press, which send another message when pressed: a reply, only for the person who pressed, or both. Buttons without on_press and select menus need a webhook created by a bot: that bot receives the INTERACTION_CREATE event and answers it like one on its own message. @everyone and @here notify only when the webhook creator currently has Mention Everyone permission in that channel. People and roles are notified only when allowed_mentions lists them. Whoever has the URL can post, so keep it secret.

- **Credential:** Webhook token (in the URL)
- **Rate limit:** 30 messages per minute for each webhook; extra requests get 429 with Retry-After: 60.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| token | path | string | Yes | The secret at the end of the webhook URL. |
| wait | query | boolean | No | true answers 200 with the message instead of 204. |
| content | body | string | No | Message text. Required when there are no embeds. Up to 2000 characters |
| embeds | body | Embed[] | No | Rich embeds, up to 10 with 6,000 combined text characters. Required when content is empty. Up to 10 items |
| components | body | Component[] | No | Up to 5 action rows, each with up to 5 buttons or one menu (options, people, roles or channels); see Components on the Messages page. A message with components still needs content or embeds. Up to 5 items |
| username | body | string | No | Name to post with, for this message only. 1–80 characters |
| avatar_url | body | string | No | HTTPS address of a picture to post with, for this message only. Up to 2048 characters |
| replyToId | body | integer | No | Message in the same channel to reply to. The person is not pinged. |
| message_reference | body | object | No | The Discord way to reply: { "message_id": 200 }. Add "fail_if_not_exists": false to post without the link when that message is gone, instead of getting a 400. |
| allowed_mentions | body | object | No | Who the message may notify: {"parse": ["users", "roles", "everyone"], "users": [ids], "roles": [ids]}. Leave it out for the default rules. {"parse": []} renders mentions but notifies nobody; with users or roles lists only those are notified. |

### Example request

```bash
curl -X POST "https://mooted.app/api/webhooks/$WEBHOOK_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"Deploy finished ✅","username":"Deploys","embeds":[{"title":"Release notes","description":"The latest update is live.","color":5793266}],"components":[{"type":1,"components":[{"type":2,"style":1,"label":"What changed?","on_press":{"reply":true,"ephemeral":true,"message":{"content":"Faster search and a new inbox."}}},{"type":2,"style":5,"label":"View release","url":"https://example.com/release"}]}]}'
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Missing both content and embeds, invalid embeds, components, username or avatar_url, a reply target that is not in this channel, more than 2,000 content characters, or blocked by the community’s AutoMod rules (code AUTOMOD_BLOCKED). |
| 404 |  | The webhook token is unknown or the webhook was deleted. |
| 429 |  | More than 30 messages, edits and deletions in a minute. |

## Get a webhook

`GET /api/webhooks/{token}`

Returns the name and avatar the webhook posts with and its channel, so you can check a webhook URL before posting. interactive is true when a bot made the webhook, so it can also use select menus and buttons without on_press. Try it in the webhook sender at /webhooks.

- **Credential:** Webhook token (in the URL)
- **Rate limit:** Not counted toward the 30 messages per minute limit of the webhook.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| token | path | string | Yes | The secret at the end of the webhook URL. |

### Example request

```bash
curl "https://mooted.app/api/webhooks/$WEBHOOK_TOKEN"
```

### Example response

```
HTTP 200

{
  "webhook": {
    "id": 12,
    "communityId": 42,
    "channelId": 100,
    "name": "Release notes",
    "avatarUrl": "/community-uploads/42-1700000000000-a1b2c3.webp",
    "channelName": "announcements",
    "interactive": false
  }
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 404 |  | The webhook token is unknown or the webhook was deleted. |

## Get a webhook message

`GET /api/webhooks/{token}/messages/{messageId}`

Returns a message this webhook sent.

- **Credential:** Webhook token (in the URL)
- **Rate limit:** Not counted toward the 30 messages per minute limit of the webhook.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| token | path | string | Yes | The secret at the end of the webhook URL. |
| messageId | path | integer | Yes | Message ID. |

### Example request

```bash
curl "https://mooted.app/api/webhooks/$WEBHOOK_TOKEN/messages/200"
```

### Example response

```
HTTP 200

{
  "id": 200,
  "channelId": 100,
  "content": "Deploy finished ✅",
  "embeds": [],
  "components": [],
  "attachments": [],
  "pinned": false,
  "createdAt": "2026-11-08 12:00:00",
  "updatedAt": null,
  "replyToId": null,
  "author": {
    "id": 340,
    "publicId": "104857600340",
    "username": "Deploys",
    "displayName": "Deploys",
    "avatarUrl": "https://mooted.app/community-uploads/hook.webp",
    "bot": 1
  },
  "mentions": [],
  "mentionRoleIds": [],
  "communityId": 42,
  "webhookId": 12
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 404 |  | The webhook did not send that message, or it was deleted. |
| 404 |  | The webhook token is unknown or the webhook was deleted. |

## Edit a webhook message

`PATCH /api/webhooks/{token}/messages/{messageId}`

Edits a message this webhook sent. Anything you leave out stays as it is; send an empty list to remove embeds or components. The name and picture of a sent message cannot be changed.

- **Credential:** Webhook token (in the URL)
- **Rate limit:** 30 messages per minute for each webhook; extra requests get 429 with Retry-After: 60.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| token | path | string | Yes | The secret at the end of the webhook URL. |
| messageId | path | integer | Yes | Message ID. |
| content | body | string | No | New message text. Up to 2000 characters |
| embeds | body | Embed[] | No | New embeds. Up to 10 items |
| components | body | Component[] | No | Up to 5 action rows, each with up to 5 buttons or one menu (options, people, roles or channels); see Components on the Messages page. A message with components still needs content or embeds. Up to 5 items |
| allowed_mentions | body | object | No | Who the message may notify: {"parse": ["users", "roles", "everyone"], "users": [ids], "roles": [ids]}. Leave it out for the default rules. {"parse": []} renders mentions but notifies nobody; with users or roles lists only those are notified. |

### Example request

```bash
curl -X PATCH "https://mooted.app/api/webhooks/$WEBHOOK_TOKEN/messages/200" \
  -H "Content-Type: application/json" \
  -d '{"content":"Deploy finished and checked ✅"}'
```

### Example response

```
HTTP 200

{
  "id": 200,
  "channelId": 100,
  "content": "Deploy finished ✅",
  "embeds": [],
  "components": [],
  "attachments": [],
  "pinned": false,
  "createdAt": "2026-11-08 12:00:00",
  "updatedAt": null,
  "replyToId": null,
  "author": {
    "id": 340,
    "publicId": "104857600340",
    "username": "Deploys",
    "displayName": "Deploys",
    "avatarUrl": "https://mooted.app/community-uploads/hook.webp",
    "bot": 1
  },
  "mentions": [],
  "mentionRoleIds": [],
  "communityId": 42,
  "webhookId": 12
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | The same checks as posting. |
| 404 |  | The webhook did not send that message, or it was deleted. |
| 404 |  | The webhook token is unknown or the webhook was deleted. |
| 429 |  | Edits count toward the webhook’s message limit. |

## Delete a webhook message

`DELETE /api/webhooks/{token}/messages/{messageId}`

Deletes a message this webhook sent.

- **Credential:** Webhook token (in the URL)
- **Rate limit:** 30 messages per minute for each webhook; extra requests get 429 with Retry-After: 60.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| token | path | string | Yes | The secret at the end of the webhook URL. |
| messageId | path | integer | Yes | Message ID. |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/webhooks/$WEBHOOK_TOKEN/messages/200"
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 404 |  | The webhook did not send that message, or it was deleted. |
| 404 |  | The webhook token is unknown or the webhook was deleted. |
| 429 |  | Deletions count toward the webhook’s message limit. |

