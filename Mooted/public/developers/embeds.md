# Bot embeds

Send an embed with `POST /api/v1/channels/{channelId}/messages`, using your existing `Authorization: Bot TOKEN` header. The bot needs Send Messages access to the channel.

```json
{
  "content": "Match update",
  "embeds": [{
    "title": "Ready to play",
    "description": "Your squad is ready.",
    "url": "https://example.com/match",
    "color": 5793266,
    "author": {"name": "Match organiser"},
    "fields": [{"name": "Players", "value": "4 / 4", "inline": true}],
    "image": {"url": "https://example.com/match.png"},
    "footer": {"text": "Mooted match updates"}
  }]
}
```

`content` can be omitted when embeds are present. Up to 10 embeds and 6,000 combined text characters are allowed. Titles: 256 characters; descriptions: 4,096; fields: up to 25 with 256-character names and 1,024-character values. URLs must use HTTP or HTTPS. `color` is an integer from 0 to 16777215. `thumbnail` uses the same `{ "url": "..." }` structure as `image`. Authors and footers also accept `icon_url`.

Edit with `PATCH /api/v1/channels/{channelId}/messages/{messageId}`. Omitted embeds stay unchanged; `embeds: []` clears them, provided content remains. Both API history and chat message responses include `embeds`.

To upload a picture instead of linking to one, send it as `multipart/form-data` to `POST /api/v1/channels/{channelId}/messages/image`, or use `bot.sendImage(channelId, buffer, { content: 'Welcome!' })`.

With the JavaScript SDK:

```js
await bot.send(channelId, '', { embeds: [{ title: 'Hello', description: 'Sent by a bot.', color: 5793266 }] });
await bot.edit(channelId, messageId, undefined, { embeds: [{ title: 'Updated' }] });
```

Messages support the existing idempotency key, slowmode, moderation and ownership checks. Embeds render text safely; URLs do not execute arbitrary HTML or scripts.
