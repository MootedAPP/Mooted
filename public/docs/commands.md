# Commands & interactions

Slash commands with suggestions, buttons, menus and modals, and every way to respond to them.

## How interactions work

- Register slash commands with `PUT /applications/@me/commands`. They appear when members type / in channels where your bot can view and send messages.
- Add buttons and select menus to your messages with `components` (see [Messages](https://mooted.app/docs/messages/#components)). Only your bot receives interactions for its own messages.
- Every interaction arrives as an INTERACTION_CREATE event. Answer it once with `POST /interactions/{interactionId}/response`, then edit or delete that response or send follow-ups for 15 minutes.
- Components and modal submits must be acknowledged within 15 seconds (the member sees “This interaction failed” otherwise); slash commands have 15 minutes.
- Interaction calls are outside the REST budget, so a registration rush does not starve the rest of your bot.

## Command options

A command can declare up to 10 typed `options`. Members still type one line, and the composer shows the expected options (`<required>` and `[optional]`). Mooted splits the line in order: every option takes one word or a "quoted phrase", except a last `string` option without choices, which takes the rest of the line. An optional option whose word does not fit its type is skipped, and the word is tried for the next option. When a required option is missing or invalid the member gets an error and your bot receives nothing.

| type | Accepts | Value in options |
| --- | --- | --- |
| `string` | Any text; with `choices`, a choice name or value | The text or the choice value |
| `integer` / `number` | Whole numbers / decimals within `minValue`–`maxValue` | A number |
| `boolean` | yes, no, true, false, on, off | true or false |
| `user` | A mention (`<@id>` or `<@publicId>`), a user ID or a username | The user ID; details in `resolved.users` for members of the community (and, when the bot has Ban members, for people banned from it). The ID of anyone else arrives exactly as it was typed, without details |
| `role` | `<@&id>`, a role ID or the role name (spaces allowed) | The role ID; details in `resolved.roles` |
| `channel` | `<#id>`, a channel ID or `#name` of a channel that both the member and the bot can view | The channel ID; details in `resolved.channels` |
| `mentionable` | A user or a role | The user or role ID |

Each option has a `name` (lowercase, 1–32), a `description` (1–100), a `type` and `required` (default false; required options come first). `choices` (1–25 `{name, value}`) work on string, integer and number options. For lists that are long or change often, set `autocomplete: true` instead of `choices` (see Suggestions while typing). Set `permission` on a command (for example `banMembers`) to hide it from members without that permission; Mooted also refuses the command for them. The interaction still includes the raw `arguments` text, so you can parse it yourself.

```json
{
  "name": "timeout",
  "description": "Time out a member",
  "permission": "moderateMembers",
  "options": [
    {
      "name": "user",
      "description": "Who",
      "type": "user",
      "required": true
    },
    {
      "name": "minutes",
      "description": "How long",
      "type": "integer",
      "required": true,
      "minValue": 1,
      "maxValue": 40320
    },
    {
      "name": "reason",
      "description": "Why",
      "type": "string"
    }
  ]
}
```

Running `/timeout @sam 10 spamming links` then arrives as:

```json
{
  "name": "timeout",
  "arguments": "<@104857600123> 10 spamming links",
  "options": {
    "user": 123,
    "minutes": 10,
    "reason": "spamming links"
  },
  "resolved": {
    "users": {
      "123": {
        "id": 123,
        "publicId": "104857600123",
        "username": "sam#1024",
        "displayName": "Sam",
        "avatarUrl": "",
        "bot": 0,
        "member": {
          "roleIds": [
            7
          ],
          "nickname": null,
          "joinedAt": "2026-11-08 12:00:00",
          "timeoutUntil": null,
          "owner": false,
          "permissions": [
            "viewChannel",
            "sendMessages"
          ]
        }
      }
    },
    "roles": {},
    "channels": {}
  }
}
```

## Subcommands and editable fields

Commands with options use editable fields in the composer. Required fields appear immediately; optional fields can be added individually. User and mentionable fields accept mentions or IDs and offer people suggestions. Channel and role fields offer the matching suggestions. Boolean and choice fields offer their valid values. Skipping an optional field does not shift later values into it.

Set `type: "subcommand"` on an option to define a subsection, with its fields in `options`. A `subcommand_group` may contain subcommands for paths such as `/afk mod clear`. A command cannot mix subcommands with ordinary fields, and a subcommand contains fields rather than more subcommands. Set `required: true` on required fields and leave it false or omitted for optional fields.

```json
{
  "name": "afk",
  "description": "Manage AFK status",
  "options": [
    {
      "name": "mod",
      "description": "Moderation commands",
      "type": "subcommand_group",
      "options": [
        {
          "name": "clear",
          "description": "Clear a member’s AFK status",
          "type": "subcommand",
          "options": [
            {
              "name": "member",
              "description": "Member to clear",
              "type": "user",
              "required": true
            },
            {
              "name": "reason",
              "description": "Reason for clearing",
              "type": "string"
            }
          ]
        }
      ]
    }
  ]
}
```

Nested interactions keep `name` as the root command for existing handlers. `commandPath` contains the full path, for example `["afk","mod","clear"]`; `subcommandGroup` is `"mod"`, `subcommand` is `"clear"`, and `options` contains the leaf fields. Existing flat commands and positional arguments continue to work.

## User profile banners

User objects include `bannerUrl` alongside `avatarUrl`, including user lookups, message authors, resolved mentions and interaction users. Community member responses use the server profile banner when set, falling back to the account banner. Bot API URLs are absolute; `bannerUrl` is an empty string when there is no banner. OAuth identify and friend-list responses also include the account banner URL. Existing visibility and scope requirements still apply.

## User-installed bots

In the developer portal’s Installation tab, enable Account installation. Share `/developers/authorize?application_id=YOUR_APP_ID&integration_type=1`, or let users choose Add to My Bots in the in-app bot install dialog. When both destinations are supported, the dialog first offers Add to My Bots and Add to Server. Discovery buttons, chat invite cards and shared installation links open this dialog inside Mooted; they do not send users to a separate installation page. Signed-out users sign in and return to the dialog. Server selection, requested permissions and confirmation all stay in the dialog. They can revoke access under Settings → Authorised Bots. Account installation does not add the bot to any conversation, expose DM history, grant server permissions or allow unsolicited messages.

Registered commands can include `contexts: [2]` for private DMs or `[0,2]` for server channels and DMs; the default is `[0,1,2]` (context 1 is for DMs with the bot). Commands declaring a server member permission cannot run in DMs. In the JavaScript client, pass contexts in the final options argument to `bot.command`.

The authorising user can invoke these commands in accepted one-to-one and group DMs by typing /. Interactions include `installationType: "user"`, `authorizingUserId`, `context: 2`, `dm: true`, and a conversation `channelId`. Use the interaction reply/defer/follow-up methods to respond. User options resolve only members of that conversation. Responses can be public or ephemeral; other participants may interact with buttons and modals on public replies while the original account authorisation remains valid.

Access is rechecked on responses and follow-ups. Revocation, leaving the conversation, a pending request, or a participant blocking the bot prevents further responses. Never use general channel-message methods to respond to a user-install DM; they do not grant access to that conversation.

## INTERACTION_CREATE

`type` is `APPLICATION_COMMAND` (slash commands, with `name`, `arguments`, `options`, `resolved` and `messageId`), `MESSAGE_COMPONENT` (with `customId`, `componentType`, `values`, `resolved` for menus of people, roles and channels, and the `message` it is on), `MODAL_SUBMIT` (with the modal’s `customId`, `fields` as `{ "field custom_id": value }`, `resolved`, and `message` when it was opened from a component) or `AUTOCOMPLETE` (with `focused`, the option being typed). Every interaction has `user` and `member`: role IDs, nickname, joinedAt, whether they own the community and their resolved community-level permissions. For DMs `dm` is true and `communityId` and `member` are null. For slash commands `messageId` is null until a public response posts the command.

```json
{
  "id": "int_9f2c",
  "type": "MESSAGE_COMPONENT",
  "communityId": 42,
  "channelId": 100,
  "userId": 123,
  "dm": false,
  "user": {
    "id": 123,
    "publicId": "104857600123",
    "username": "sam#1024",
    "displayName": "Sam",
    "avatarUrl": "https://mooted.app/community-uploads/sam.png",
    "bot": 0
  },
  "member": {
    "roleIds": [
      7,
      9
    ],
    "nickname": null,
    "joinedAt": "2026-11-08 12:00:00",
    "owner": false,
    "permissions": [
      "viewChannel",
      "sendMessages"
    ]
  },
  "customId": "reg:abc123",
  "componentType": 2,
  "values": [],
  "message": {
    "id": 205,
    "channelId": 100,
    "content": "Cup #1 starts at 20:00.",
    "...": "the full message object, including embeds and components"
  }
}
```

## Response types

| type | Allowed for | Effect |
| --- | --- | --- |
| `reply` | All | Posts a message. `ephemeral: true` shows it to the invoking member only. |
| `defer` | All | Acknowledges now and shows “Bot is thinking…” (ephemeral if asked). Fill it in later with PATCH. |
| `update` | Components, modal submits from a message | Edits the message the component is on. 403 for messages the bot did not send. |
| `defer_update` | Components, modal submits from a message | Acknowledges without changing anything; you may edit the message later with PATCH. |
| `modal` | Slash commands, components | Opens a form for the member. Not allowed in response to a modal submit. |
| `autocomplete` | AUTOCOMPLETE only | Shows up to 25 `choices` to the member who is typing. |

## Suggestions while typing

Set `autocomplete: true` on a string, integer or number option. While a member fills it in, your bot gets an AUTOCOMPLETE interaction with `focused` (`name`, `type` and the text so far in `value`) and the `options` filled in already. Answer within a few seconds with `type: "autocomplete"` and `choices`; it is not saved and cannot be edited. Members can still send text that you did not suggest, so check the value when the command runs.

```json
{
  "type": "AUTOCOMPLETE",
  "name": "signup",
  "focused": {
    "name": "cup",
    "type": "string",
    "value": "win"
  },
  "options": {},
  "resolved": {
    "users": {},
    "roles": {},
    "channels": {}
  },
  "communityId": 42,
  "channelId": 100,
  "userId": 123
}
```

```json
{
  "type": "autocomplete",
  "choices": [
    {
      "name": "Winter Cup",
      "value": "winter-cup"
    },
    {
      "name": "Winners Final",
      "value": "winners-final"
    }
  ]
}
```

## Ephemeral messages

Ephemeral messages are delivered only to the invoking member, marked “Only you can see this” with a dismiss button. They are not in anyone’s history, not in gateway events and do not survive a page reload. They have IDs, can carry embeds and components (which produce normal interactions), and `update`, PATCH and DELETE change them for that member. For slash commands answered ephemerally, “Name used /command” is shown above the reply, to that member only. The reply appears where the member ran the command, above anything your bot sent to the channel itself before answering.

## Modals

A modal has a `custom_id` (100), a `title` (45) and 1–5 parts. A part is a label (`type: 18`) with a `label` (45), an optional `description` (100) and one field in `component`, or a text (`type: 10`). At least one part must be a field. The older shape, an action row with one text input that has its own `label`, still works.

| Part | What it takes | Value in fields |
| --- | --- | --- |
| 10 text | A short explanation between the fields: `content` (2,000). Not a field. | – |
| 4 text input | `style` 1 short or 2 paragraph, `placeholder`, `value` to prefill, `min_length` and `max_length` (up to 4,000), `emoji_button` true or false | Text |
| 3 menu | 1–25 `options`, `min_values`, `max_values`, `placeholder` | List of option values |
| 5 / 6 / 8 people, roles, channels | As on messages: `min_values`, `max_values`, `default_values`, `channel_types` | List of IDs, details in `resolved` |
| 21 radio group | 2–10 `options`, one answer | The option value, or null |
| 22 checkbox group | 1–10 `options`, `min_values`, `max_values` | List of option values |
| 23 checkbox | `default` true or false | true or false |

Every field has a `custom_id`, unique in the modal. Fields are required unless you set `required: false`; a single checkbox is never required. Text inputs can show an emoji button that opens the emoji picker: it is on for paragraphs and off for short ones, and `emoji_button: true` or `false` turns it on or off. Server emojis arrive in the text as `:serverId_name:`. Role and channel menus need a community, so they do not work in DMs. Mooted checks everything before sending you a MODAL_SUBMIT. Closing the form sends nothing.

## Dropdowns in modals: channels, roles and people

Put type 8 (channels), 6 (roles), 5 (people) or 3 (your own list) in a label. Mooted fills in channels, roles and people itself, with search, and only shows what the member can see. This form sets up a role menu:

```json
{
  "type": "modal",
  "custom_id": "rolemenu",
  "title": "Set up role menu",
  "components": [
    {
      "type": 18,
      "label": "Post it in",
      "component": {
        "type": 8,
        "custom_id": "channel",
        "placeholder": "Choose a channel",
        "channel_types": [
          "text"
        ]
      }
    },
    {
      "type": 18,
      "label": "Roles to hand out",
      "component": {
        "type": 6,
        "custom_id": "roles",
        "placeholder": "Choose roles",
        "min_values": 1,
        "max_values": 5
      }
    },
    {
      "type": 18,
      "label": "How it works",
      "component": {
        "type": 3,
        "custom_id": "mode",
        "options": [
          {
            "label": "Exclusive",
            "value": "one",
            "description": "One role at a time"
          },
          {
            "label": "Any",
            "value": "any"
          }
        ]
      }
    }
  ]
}
```

Its answers are lists: `{ "channel": [12], "roles": [4, 5], "mode": ["one"] }`. Names for the IDs are in `resolved`.

## Text, choices and checkboxes in modals

```json
{
  "type": "modal",
  "custom_id": "fills:abc123",
  "title": "Open fill requests",
  "components": [
    {
      "type": 10,
      "content": "We will post this in the fills channel."
    },
    {
      "type": 18,
      "label": "How many teams?",
      "component": {
        "type": 4,
        "custom_id": "count",
        "style": 1,
        "placeholder": "3",
        "max_length": 3
      }
    },
    {
      "type": 18,
      "label": "Region",
      "component": {
        "type": 21,
        "custom_id": "region",
        "options": [
          {
            "label": "Europe",
            "value": "eu",
            "default": true
          },
          {
            "label": "North America",
            "value": "na"
          }
        ]
      }
    },
    {
      "type": 18,
      "label": "Team captain",
      "description": "We send them the details.",
      "component": {
        "type": 5,
        "custom_id": "captain",
        "placeholder": "Choose someone"
      }
    },
    {
      "type": 18,
      "label": "Reminders",
      "component": {
        "type": 23,
        "custom_id": "remind",
        "default": true
      }
    }
  ]
}
```

The submit then arrives like this (shortened):

```json
{
  "type": "MODAL_SUBMIT",
  "customId": "fills:abc123",
  "fields": {
    "count": "3",
    "region": "eu",
    "captain": [
      123
    ],
    "remind": true
  },
  "resolved": {
    "users": {
      "123": {
        "id": 123,
        "username": "sam#1024",
        "displayName": "Sam"
      }
    },
    "roles": {},
    "channels": {}
  }
}
```

## List slash commands

`GET /api/v1/applications/@me/commands`

Returns the slash commands registered for your application.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Example request

```bash
curl "https://mooted.app/api/v1/applications/@me/commands" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "commands": [
    {
      "name": "ping",
      "description": "Check the bot is online",
      "options": [],
      "permission": null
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

## Replace slash commands

`PUT /api/v1/applications/@me/commands`

Replaces your whole command list with the one you send. Commands appear when members type / in channels where the bot can view and send messages, or in accepted DMs when the user has authorised an account-installable bot. Enable Account installation in the developer portal before offering user installs. Send an empty array to remove them all.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| commands | body | Command[] | Yes | Up to 100 commands. Each needs a unique lowercase name (1–32 letters, numbers, - or _ starting with a letter) and a description of 1–100 characters. Optional: contexts (an array containing 0 for server channels and/or 2 for private DMs; defaults to [0,1,2], with 1 for bot DMs), options (up to 10 typed options or nested subcommands, see Command options on this page) and permission (a permission name such as banMembers: members without it do not see the command and cannot run it; commands with a member permission are unavailable in private DMs). Up to 100 items |

### Example request

```bash
curl -X PUT "https://mooted.app/api/v1/applications/@me/commands" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"commands":[{"name":"ping","description":"Check the bot is online"},{"name":"warn","description":"Warn a member","permission":"kickMembers","options":[{"name":"user","description":"Who to warn","type":"user","required":true},{"name":"reason","description":"Why","type":"string"}]}]}'
```

### Example response

```
HTTP 200

{
  "commands": [
    {
      "name": "ping",
      "description": "Check the bot is online",
      "options": [],
      "permission": null
    },
    {
      "name": "warn",
      "description": "Warn a member",
      "options": [
        {
          "name": "user",
          "description": "Who to warn",
          "type": "user",
          "required": true
        },
        {
          "name": "reason",
          "description": "Why",
          "type": "string",
          "required": false
        }
      ],
      "permission": "kickMembers"
    }
  ]
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | More than 100 commands, a duplicate or invalid name, a missing description, invalid options or an unknown permission (the message says which). |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Respond to an interaction

`POST /api/v1/interactions/{interactionId}/response`

The first (and only) response to an interaction. type reply posts a message (ephemeral: true shows it only to the member); defer shows “Bot is thinking…” until you edit the response; update edits the message a component is on; defer_update acknowledges without changes; modal opens a form; autocomplete answers an AUTOCOMPLETE interaction with suggestions. Components and modal submits must be answered within 15 seconds, slash commands within 15 minutes. For slash commands, the response shows “Name used /command” above it; for an ephemeral response only the member sees that. Leaving out type means reply.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + sendMessages
- **Rate limit:** Not counted toward the REST budget. Each interaction allows 25 calls in total (initial response, edits, deletes and follow-ups); more return 429 INTERACTION_LIMIT.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| interactionId | path | string | Yes | The id from the INTERACTION_CREATE event. |
| type | body | string | No | How to respond. One of: reply, defer, update, defer_update, modal, autocomplete. Default: reply |
| ephemeral | body | boolean | No | reply and defer only: show the message to the invoking member only. Default: false |
| content | body | string | No | Message text. Markdown and mentions (<@userId>, <@&roleId>) are supported. Up to 4000 characters |
| embeds | body | Embed[] | No | Rich embeds; see Embeds on this page. Up to 10 items |
| components | body | Component[] | No | Up to 5 action rows, each with up to 5 buttons or one menu (options, people, roles or channels); see Components on the Messages page. A message with components still needs content or embeds. Up to 5 items |
| allowed_mentions | body | object | No | Who the message may notify: {"parse": ["users", "roles", "everyone"], "users": [ids], "roles": [ids]}. Leave it out for the default rules. {"parse": []} renders mentions but notifies nobody; with users or roles lists only those are notified. |
| custom_id | body | string | No | modal only: identifies the form in the MODAL_SUBMIT interaction. Up to 100 characters |
| title | body | string | No | modal only: the form title. Up to 45 characters |
| choices | body | Choice[] | No | autocomplete only: up to 25 suggestions as {"name": "Cup #1", "value": "t1"}. The value has the option’s type. Up to 25 items |

### Example request

```bash
curl -X POST "https://mooted.app/api/v1/interactions/INTERACTION_ID/response" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"type":"reply","ephemeral":true,"content":"You are registered!"}'
```

### Example response

```
HTTP 201

{
  "id": 1000000000001,
  "channelId": 100,
  "content": "You are registered!",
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
  "ephemeral": true
}
```

Message object: id, channelId, content, embeds, components (always an array), attachments ([{url}] for an uploaded image; empty without the Message Content intent), pinned, reactions ([{emoji, count, me}]), createdAt, updatedAt, replyToId, author {id, publicId, username, displayName, avatarUrl, bannerUrl, bot}, mentions (the users mentioned in the content, whichever form was used) and mentionRoleIds. reply and defer return 201 with the message (ephemeral: true for ephemeral ones); update returns 200 with the edited message; defer_update, modal and autocomplete return 204. A repeated plain reply after a successful public reply returns 200 {"id": MESSAGE_ID, "alreadyResponded": true}.

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Unknown type, an invalid message or modal, update/defer_update on an interaction without a message, a modal in response to a modal submit, or autocomplete for anything but an AUTOCOMPLETE interaction. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot can no longer post in that channel, or update targets a message the bot did not send. |
| 403 | `CANNOT_DM` | The bot can no longer message this person. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `INTERACTION_EXPIRED` | Unknown interaction, or the time to respond has passed. |
| 409 | `ALREADY_RESPONDED` | The interaction already has a response. |
| 429 | `INTERACTION_LIMIT` | More than 25 calls for this interaction. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Edit the original response

`PATCH /api/v1/interactions/{interactionId}/response`

Edits the original response for up to 15 minutes: the reply, the “thinking” placeholder from defer (which becomes the real message), or after update/defer_update the component’s message. Fields you leave out keep their value.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + sendMessages
- **Rate limit:** Not counted toward the REST budget. Each interaction allows 25 calls in total (initial response, edits, deletes and follow-ups); more return 429 INTERACTION_LIMIT.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| interactionId | path | string | Yes | The id from the INTERACTION_CREATE event. |
| content | body | string | No | Message text. Markdown and mentions (<@userId>, <@&roleId>) are supported. Up to 4000 characters |
| embeds | body | Embed[] | No | Rich embeds; see Embeds on this page. Up to 10 items |
| components | body | Component[] | No | Up to 5 action rows, each with up to 5 buttons or one menu (options, people, roles or channels); see Components on the Messages page. A message with components still needs content or embeds. Up to 5 items |
| allowed_mentions | body | object | No | Who the message may notify: {"parse": ["users", "roles", "everyone"], "users": [ids], "roles": [ids]}. Leave it out for the default rules. {"parse": []} renders mentions but notifies nobody; with users or roles lists only those are notified. |

### Example request

```bash
curl -X PATCH "https://mooted.app/api/v1/interactions/INTERACTION_ID/response" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"Lobby created: 3 open spots."}'
```

### Example response

```
HTTP 200

{
  "id": 205,
  "channelId": 100,
  "content": "Lobby created: 3 open spots.",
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
| 400 |  | Empty message or invalid fields. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_RESPONDED` | No response yet, the response has no message (modal), or the interaction expired. |
| 429 | `INTERACTION_LIMIT` | Too many calls for this interaction. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Delete the original response

`DELETE /api/v1/interactions/{interactionId}/response`

Deletes the original response. Ephemeral responses disappear from the member’s client.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + sendMessages
- **Rate limit:** Not counted toward the REST budget. Each interaction allows 25 calls in total (initial response, edits, deletes and follow-ups); more return 429 INTERACTION_LIMIT.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| interactionId | path | string | Yes | The id from the INTERACTION_CREATE event. |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/interactions/INTERACTION_ID/response" \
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
| 404 | `NOT_RESPONDED` | No response yet, the response has no message, or the interaction expired. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Send a follow-up

`POST /api/v1/interactions/{interactionId}/followups`

Sends another message in the same channel or DM after the initial response. Up to 5 follow-ups per interaction, for 15 minutes.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + sendMessages
- **Rate limit:** Not counted toward the REST budget. Each interaction allows 25 calls in total (initial response, edits, deletes and follow-ups); more return 429 INTERACTION_LIMIT.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| interactionId | path | string | Yes | The id from the INTERACTION_CREATE event. |
| content | body | string | No | Message text. Markdown and mentions (<@userId>, <@&roleId>) are supported. Up to 4000 characters |
| embeds | body | Embed[] | No | Rich embeds; see Embeds on this page. Up to 10 items |
| components | body | Component[] | No | Up to 5 action rows, each with up to 5 buttons or one menu (options, people, roles or channels); see Components on the Messages page. A message with components still needs content or embeds. Up to 5 items |
| allowed_mentions | body | object | No | Who the message may notify: {"parse": ["users", "roles", "everyone"], "users": [ids], "roles": [ids]}. Leave it out for the default rules. {"parse": []} renders mentions but notifies nobody; with users or roles lists only those are notified. |
| ephemeral | body | boolean | No | Show the follow-up to the invoking member only. Default: false |

### Example request

```bash
curl -X POST "https://mooted.app/api/v1/interactions/INTERACTION_ID/followups" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"3 fill teams found.","ephemeral":true}'
```

### Example response

```
HTTP 201

{
  "id": 1000000000002,
  "channelId": 100,
  "content": "3 fill teams found.",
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
  "ephemeral": true
}
```

Message object: id, channelId, content, embeds, components (always an array), attachments ([{url}] for an uploaded image; empty without the Message Content intent), pinned, reactions ([{emoji, count, me}]), createdAt, updatedAt, replyToId, author {id, publicId, username, displayName, avatarUrl, bannerUrl, bot}, mentions (the users mentioned in the content, whichever form was used) and mentionRoleIds.

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 | `FOLLOWUP_LIMIT` | Invalid message, or already 5 follow-ups. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 | `NOT_RESPONDED` | Respond first, or the interaction expired. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Edit a follow-up

`PATCH /api/v1/interactions/{interactionId}/followups/{messageId}`

Edits a follow-up, including ephemeral ones, for 15 minutes.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + sendMessages
- **Rate limit:** Not counted toward the REST budget. Each interaction allows 25 calls in total (initial response, edits, deletes and follow-ups); more return 429 INTERACTION_LIMIT.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| interactionId | path | string | Yes | The id from the INTERACTION_CREATE event. |
| messageId | path | integer | Yes | Message ID. |
| content | body | string | No | Message text. Markdown and mentions (<@userId>, <@&roleId>) are supported. Up to 4000 characters |
| embeds | body | Embed[] | No | Rich embeds; see Embeds on this page. Up to 10 items |
| components | body | Component[] | No | Up to 5 action rows, each with up to 5 buttons or one menu (options, people, roles or channels); see Components on the Messages page. A message with components still needs content or embeds. Up to 5 items |
| allowed_mentions | body | object | No | Who the message may notify: {"parse": ["users", "roles", "everyone"], "users": [ids], "roles": [ids]}. Leave it out for the default rules. {"parse": []} renders mentions but notifies nobody; with users or roles lists only those are notified. |

### Example request

```bash
curl -X PATCH "https://mooted.app/api/v1/interactions/INTERACTION_ID/followups/200" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"4 fill teams found."}'
```

### Example response

```
HTTP 200

{
  "id": 1000000000002,
  "channelId": 100,
  "content": "4 fill teams found.",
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
  "ephemeral": true
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Invalid message. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 |  | Not a follow-up of this interaction, or the interaction expired. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Delete a follow-up

`DELETE /api/v1/interactions/{interactionId}/followups/{messageId}`

Deletes a follow-up, including ephemeral ones.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel + sendMessages
- **Rate limit:** Not counted toward the REST budget. Each interaction allows 25 calls in total (initial response, edits, deletes and follow-ups); more return 429 INTERACTION_LIMIT.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| interactionId | path | string | Yes | The id from the INTERACTION_CREATE event. |
| messageId | path | integer | Yes | Message ID. |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/interactions/INTERACTION_ID/followups/200" \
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
| 404 |  | Not a follow-up of this interaction, or the interaction expired. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

