# Channels, categories & permissions

List, create, edit and delete channels and categories, make channels private (for tickets, say), and set role and member permission overwrites.

## Private channels and tickets

Send `private: true` when you create a channel. Only the bot, the people in `allowedUsers`, the roles in `allowedRoles`, the owner and administrators can see it. It is never public, not even for a moment.

```bash
curl -X POST "https://mooted.app/api/v1/communities/42/channels" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"ticket-sam","private":true,"allowedUsers":[321],"allowedRoles":[7]}'
```

The bot needs Manage channels and View channels, and its role must be above every role in `allowedRoles`. Anything else in the community, including which category the channel is in, does not give access. Check `private` in the response: it is `true` when @everyone cannot see the channel.

- Add someone later: `PATCH /channels/{channelId}` with `{ "private": true, "allowedUsers": [654] }`. People who already have access keep it.
- Remove someone: `DELETE /channels/{channelId}/permissions/member/{userId}`.
- Make an existing channel private: `PATCH /channels/{channelId}` with `{ "private": true }`. Roles and members with their own View channels overwrite keep access.
- Make it public again: `{ "private": false }`.

A ticket button with the JavaScript client:

```javascript
bot.component('open-ticket', async interaction => {
  const ticket = await bot.createPrivateChannel(interaction.communityId, 'ticket-' + interaction.user.username, {
    users: [interaction.user.id],
    roles: [STAFF_ROLE_ID]
  });
  await bot.send(ticket.id, 'Thanks for opening a ticket. How can we help?');
  await interaction.reply({ content: 'Your ticket: <#' + ticket.id + '>', ephemeral: true });
});
```

## Permission overwrites

For finer control, set the overwrites yourself with `permissionOverwrites` instead of `private`.

Channels and categories have role and member overwrites in Discord’s shape, with Mooted permission names: `{ "id": 7, "type": "role", "allow": ["viewChannel"], "deny": ["sendMessages"] }`. `type` is `role` (use the community’s `everyoneRoleId` for @everyone) or `member` (a user ID). Unknown permission names are rejected.

For a member in a channel, Mooted resolves permissions in this order:

- The owner and anyone with Administrator have every permission.
- Base permissions from @everyone and the member’s roles.
- The channel’s @everyone overwrite: deny, then allow.
- All of the member’s role overwrites together: every deny, then every allow.
- The member’s own overwrite: deny, then allow. It wins over role overwrites, so it can hide a channel from one person even when one of their roles allows it.

A category’s own overwrites decide whether its heading is shown, and a category is hidden from people who can see none of its channels. A channel created in a category without its own `permissionOverwrites` copies the category’s overwrites. Changes reach members’ clients straight away.

A bot can only allow or deny permissions it has itself. Role overwrites need a role below the bot (or @everyone); member overwrites need no role hierarchy, so a bot can always add one for its own user ID to keep access to a channel it hides from @everyone.

```json
{
  "name": "team-sam",
  "categoryId": 5,
  "permissionOverwrites": [
    {
      "id": 1,
      "type": "role",
      "deny": [
        "viewChannel"
      ]
    },
    {
      "id": 123,
      "type": "member",
      "allow": [
        "viewChannel",
        "sendMessages",
        "readHistory"
      ]
    },
    {
      "id": 321,
      "type": "member",
      "allow": [
        "viewChannel",
        "sendMessages",
        "readHistory"
      ]
    }
  ]
}
```

## List channels

`GET /api/v1/communities/{communityId}/channels`

Lists the channels in a community that the bot can see, in sidebar order. Channels the bot cannot view are left out; a community the bot is not installed in returns an empty list.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |

### Example request

```bash
curl "https://mooted.app/api/v1/communities/42/channels" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "channels": [
    {
      "id": 100,
      "communityId": 42,
      "name": "general",
      "kind": "text",
      "topic": "",
      "categoryId": null,
      "position": 0,
      "slowmode": 0,
      "private": false,
      "permissionOverwrites": [
        {
          "id": 7,
          "type": "role",
          "allow": [
            "viewChannel",
            "readHistory"
          ],
          "deny": [
            "sendMessages",
            "addReactions"
          ]
        }
      ]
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

## Get a channel

`GET /api/v1/channels/{channelId}`

Returns one channel with its position, permission overwrites and `private`: true when people with no more than @everyone cannot see it.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |

### Example request

```bash
curl "https://mooted.app/api/v1/channels/100" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "id": 100,
  "communityId": 42,
  "name": "general",
  "kind": "text",
  "topic": "",
  "categoryId": 5,
  "position": 0,
  "slowmode": 0,
  "private": false,
  "permissionOverwrites": [
    {
      "id": 7,
      "type": "role",
      "allow": [
        "viewChannel",
        "readHistory"
      ],
      "deny": [
        "sendMessages",
        "addReactions"
      ]
    },
    {
      "id": 123,
      "type": "member",
      "allow": [],
      "deny": [
        "viewChannel"
      ]
    }
  ]
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot cannot view this channel. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Create a channel (public or private)

`POST /api/v1/communities/{communityId}/channels`

Creates a text, voice or forum channel. For a private channel (a ticket, for example) send `private: true` with `allowedUsers` and `allowedRoles`: only they, the bot, the owner and administrators can see it, from the moment it exists. Without private or permissionOverwrites, a channel inside a category copies the category’s overwrites.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageChannels
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| name | body | string | Yes | Channel name. 1–100 characters |
| kind | body | string | No | Channel type. One of: text, voice, forum. Default: text |
| topic | body | string | No | Channel topic. Up to 1024 characters |
| categoryId | body | integer \| null | No | Category in this community to place the channel in. |
| position | body | integer | No | Place in the list; 0 is the top and the rest shift down. Leave it out to add at the bottom. Min 0 |
| private | body | boolean | No | true hides the channel from @everyone and keeps the bot’s own access. false shows it to @everyone again. Cannot be combined with permissionOverwrites. |
| allowedUsers | body | integer[] | No | With private: true, the user IDs that can see and use the channel. Up to 50 items |
| allowedRoles | body | integer[] | No | With private: true, the role IDs that can see and use the channel. Each must be below the bot’s highest role. Up to 50 items |
| permissionOverwrites | body | Overwrite[] | No | Role and member permission overwrites: [{"id": 7, "type": "role", "allow": ["viewChannel"], "deny": ["sendMessages"]}]. Use the @everyone role ID for @everyone. Unknown permission names are rejected. Up to 100 items |

### Example request

```bash
curl -X POST "https://mooted.app/api/v1/communities/42/channels" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"ticket-sam","kind":"text","categoryId":5,"private":true,"allowedUsers":[321],"allowedRoles":[7]}'
```

### Example response

```
HTTP 201

{
  "id": 101,
  "communityId": 42,
  "name": "ticket-sam",
  "kind": "text",
  "topic": "",
  "categoryId": 5,
  "position": 4,
  "private": true,
  "permissionOverwrites": [
    {
      "id": 1,
      "type": "role",
      "allow": [],
      "deny": [
        "viewChannel"
      ]
    },
    {
      "id": 7,
      "type": "role",
      "allow": [
        "viewChannel",
        "readHistory",
        "sendMessages"
      ],
      "deny": []
    },
    {
      "id": 123,
      "type": "member",
      "allow": [
        "viewChannel",
        "readHistory",
        "sendMessages"
      ],
      "deny": []
    },
    {
      "id": 321,
      "type": "member",
      "allow": [
        "viewChannel",
        "readHistory",
        "sendMessages"
      ],
      "deny": []
    }
  ]
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Invalid name, type, topic, position, privacy option or overwrite, or a category, member or role from another community. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | Missing Manage channels, or an overwrite changes a permission the bot does not have or a role at or above the bot. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Edit a channel

`PATCH /api/v1/channels/{channelId}`

Changes a channel’s name, topic, category, slowmode, position or permission overwrites. Fields you leave out keep their current value; permissionOverwrites replaces the whole set. `private: true` hides the channel from @everyone and gives access to anyone in allowedUsers and allowedRoles; everyone who already had their own access keeps it, so send it again to add people. To remove someone, delete their member overwrite.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + manageChannels
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| name | body | string | No | Channel name. 1–100 characters |
| topic | body | string | No | Channel topic. Up to 1024 characters |
| categoryId | body | integer \| null | No | Category to move the channel into; null removes it from its category. |
| slowmode | body | integer | No | Seconds members must wait between messages. 0 turns slowmode off. 0–21600 |
| position | body | integer | No | Place in the list; 0 is the top and the rest shift down. Leave it out to add at the bottom. Min 0 |
| private | body | boolean | No | true hides the channel from @everyone and keeps the bot’s own access. false shows it to @everyone again. Cannot be combined with permissionOverwrites. |
| allowedUsers | body | integer[] | No | With private: true, the user IDs that can see and use the channel. Up to 50 items |
| allowedRoles | body | integer[] | No | With private: true, the role IDs that can see and use the channel. Each must be below the bot’s highest role. Up to 50 items |
| permissionOverwrites | body | Overwrite[] | No | Role and member permission overwrites: [{"id": 7, "type": "role", "allow": ["viewChannel"], "deny": ["sendMessages"]}]. Use the @everyone role ID for @everyone. Unknown permission names are rejected. Up to 100 items |

### Example request

```bash
curl -X PATCH "https://mooted.app/api/v1/channels/100" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"resolved-tickets","slowmode":5}'
```

### Example response

```
HTTP 200

{
  "id": 101,
  "name": "resolved-tickets",
  "topic": "Open a ticket here",
  "categoryId": null,
  "slowmode": 5,
  "position": 3,
  "private": false,
  "permissionOverwrites": []
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Invalid name, topic, category, slowmode, position or overwrite. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Set a channel permission overwrite

`PUT /api/v1/channels/{channelId}/permissions/{type}/{targetId}`

Creates or replaces one role or member overwrite. Member overwrites apply last and win over role overwrites, so they can hide a channel from one person even when a role allows it. The bot can only allow or deny permissions it has itself; role overwrites need a role below the bot (or @everyone). Members see the change straight away.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + manageChannels
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| type | path | string | Yes | role or member. One of: role, member |
| targetId | path | integer | Yes | Role ID (type role; use everyoneRoleId for @everyone) or user ID (type member). |
| allow | body | string[] | No | Permission names to allow. |
| deny | body | string[] | No | Permission names to deny. |

### Example request

```bash
curl -X PUT "https://mooted.app/api/v1/channels/100/permissions/member/123" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"allow":[],"deny":["viewChannel"]}'
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | type is not role or member, an unknown permission name, the same permission in allow and deny, or a role or member from another community. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | Missing Manage channels, or the overwrite changes a permission the bot does not have or a role at or above the bot. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Remove a channel permission overwrite

`DELETE /api/v1/channels/{channelId}/permissions/{type}/{targetId}`

Removes one role or member overwrite. Removing an overwrite that does not exist does nothing.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + manageChannels
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |
| type | path | string | Yes | role or member. One of: role, member |
| targetId | path | integer | Yes | Role ID (type role; use everyoneRoleId for @everyone) or user ID (type member). |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/channels/100/permissions/member/123" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | type is not role or member. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Delete a channel

`DELETE /api/v1/channels/{channelId}`

Deletes a channel and its messages. People in a voice channel are disconnected. This cannot be undone.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + manageChannels
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| channelId | path | integer | Yes | Channel ID from GET /communities/{communityId}/channels. |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/channels/100" \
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

## List categories

`GET /api/v1/communities/{communityId}/categories`

Lists the channel categories in a community with their permission overwrites. `parentId` is the category it sits inside, or null.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageChannels
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |

### Example request

```bash
curl "https://mooted.app/api/v1/communities/42/categories" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "categories": [
    {
      "id": 5,
      "name": "Support",
      "position": 1,
      "parentId": null,
      "permissionOverwrites": [
        {
          "id": 7,
          "type": "role",
          "allow": [
            "viewChannel",
            "readHistory"
          ],
          "deny": [
            "sendMessages",
            "addReactions"
          ]
        }
      ]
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

## Create a category

`POST /api/v1/communities/{communityId}/categories`

Creates a category. A category’s overwrites decide who sees its heading, and channels created in it without their own overwrites copy them.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageChannels
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| name | body | string | Yes | Category name. 1–100 characters |
| parentId | body | integer \| null | No | Category in this community to put it inside; without overwrites of its own it copies that category’s. Only one level deep. |
| position | body | integer | No | Place in the list; 0 is the top and the rest shift down. Leave it out to add at the bottom. Min 0 |
| permissionOverwrites | body | Overwrite[] | No | Role and member permission overwrites: [{"id": 7, "type": "role", "allow": ["viewChannel"], "deny": ["sendMessages"]}]. Use the @everyone role ID for @everyone. Unknown permission names are rejected. Up to 100 items |

### Example request

```bash
curl -X POST "https://mooted.app/api/v1/communities/42/categories" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Support","position":0}'
```

### Example response

```
HTTP 201

{
  "id": 5,
  "name": "Support",
  "position": 0,
  "parentId": null,
  "permissionOverwrites": []
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Name missing or too long, an invalid position or overwrite, or a parentId that is not a top-level category here. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Edit a category

`PATCH /api/v1/communities/{communityId}/categories/{categoryId}`

Renames, moves or changes the permission overwrites of a category. Send at least one field; permissionOverwrites replaces the whole set.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageChannels
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| categoryId | path | integer | Yes | Category ID from GET /communities/{communityId}/categories. |
| name | body | string | No | New category name. 1–100 characters |
| parentId | body | integer \| null | No | Category in this community to put it inside; null takes it back out. Only one level deep. |
| position | body | integer | No | Place in the list; 0 is the top and the rest shift down. Leave it out to add at the bottom. Min 0 |
| permissionOverwrites | body | Overwrite[] | No | Role and member permission overwrites: [{"id": 7, "type": "role", "allow": ["viewChannel"], "deny": ["sendMessages"]}]. Use the @everyone role ID for @everyone. Unknown permission names are rejected. Up to 100 items |

### Example request

```bash
curl -X PATCH "https://mooted.app/api/v1/communities/42/categories/5" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Help desk"}'
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | No fields, an invalid name, position or overwrite, or a parentId it cannot go inside. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 |  | Category not found in this community. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Set a category permission overwrite

`PUT /api/v1/communities/{communityId}/categories/{categoryId}/permissions/{type}/{targetId}`

Creates or replaces one role or member overwrite on a category. It decides who sees the category heading (a category is also hidden from people who can see none of its channels) and is copied to channels created in the category later.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageChannels
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| categoryId | path | integer | Yes | Category ID from GET /communities/{communityId}/categories. |
| type | path | string | Yes | role or member. One of: role, member |
| targetId | path | integer | Yes | Role ID (type role; use everyoneRoleId for @everyone) or user ID (type member). |
| allow | body | string[] | No | Permission names to allow. |
| deny | body | string[] | No | Permission names to deny. |

### Example request

```bash
curl -X PUT "https://mooted.app/api/v1/communities/42/categories/5/permissions/member/123" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"deny":["viewChannel"]}'
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Invalid type, permission names or target. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 |  | Category not found in this community. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Remove a category permission overwrite

`DELETE /api/v1/communities/{communityId}/categories/{categoryId}/permissions/{type}/{targetId}`

Removes one role or member overwrite from a category.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageChannels
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| categoryId | path | integer | Yes | Category ID from GET /communities/{communityId}/categories. |
| type | path | string | Yes | role or member. One of: role, member |
| targetId | path | integer | Yes | Role ID (type role; use everyoneRoleId for @everyone) or user ID (type member). |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/communities/42/categories/5/permissions/member/123" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | type is not role or member. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 |  | Category not found in this community. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Delete a category

`DELETE /api/v1/communities/{communityId}/categories/{categoryId}`

Deletes a category. Its channels and any categories inside it stay and move out of it.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageChannels
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| categoryId | path | integer | Yes | Category ID from GET /communities/{communityId}/categories. |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/communities/42/categories/5" \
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
| 404 |  | Category not found in this community. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

