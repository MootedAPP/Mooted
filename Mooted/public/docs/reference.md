# All endpoints

Every public endpoint at a glance. Select one for parameters, examples and errors.

## Conventions

- Bot endpoints live under `https://mooted.app/api/v1` and need `Authorization: Bot $TOKEN`.
- Send JSON bodies with `Content-Type: application/json`. Responses are JSON, or empty with status 204.
- IDs are numbers returned by this API (`communityId`, channel `id`, user `id`). Discord IDs will not work. User lookups and DMs also accept a user’s `publicId`, the number inside `<@...>` mentions typed in the web client.
- Every `avatarUrl`, `iconUrl` and `bannerUrl` is an absolute https URL, or an empty string.
- On PATCH requests, fields you leave out keep their current value.
- Lists are paged with `limit` plus `before` (newest first) or `after` (oldest first).

## Bot user & presence

| Method | Path | What it does | Needs |
| --- | --- | --- | --- |
| GET | `/api/v1` | API discovery | Nothing beyond the credential |
| GET | `/api/v1/users/@me` | Get the current bot | Nothing beyond the credential |
| PATCH | `/api/v1/presence` | Set the bot’s status | Nothing beyond the credential |

## Communities, invites & emojis

| Method | Path | What it does | Needs |
| --- | --- | --- | --- |
| GET | `/api/v1/communities` | List installed communities | Nothing beyond the credential |
| GET | `/api/v1/communities/{communityId}` | Get a community | Nothing beyond the credential |
| PATCH | `/api/v1/communities/{communityId}/members/@me` | Set the bot’s community profile | Nothing beyond the credential |
| GET | `/api/v1/communities/{communityId}/members/@me` | Get the bot’s membership | Nothing beyond the credential |
| DELETE | `/api/v1/communities/{communityId}/members/@me` | Leave a community | Nothing beyond the credential |
| PATCH | `/api/v1/communities/{communityId}` | Rename a community | Permission: manageCommunity |
| POST | `/api/v1/communities/{communityId}/invites` | Create an invite | Permission: createInvites + viewChannel on the channel |
| GET | `/api/v1/communities/{communityId}/invites` | List invites | Permission: createInvites (its own invites) or manageCommunity (all invites) |
| DELETE | `/api/v1/communities/{communityId}/invites/{code}` | Delete an invite | Permission: createInvites (its own invites) or manageCommunity (any invite) |
| GET | `/api/v1/communities/{communityId}/audit-log` | Read the audit log | Permission: viewAuditLog |
| GET | `/api/v1/communities/{communityId}/emojis` | List emojis | Permission: viewChannel |
| POST | `/api/v1/communities/{communityId}/emojis` | Add an emoji | Permission: manageExpressions |
| PATCH | `/api/v1/communities/{communityId}/emojis/{emojiId}` | Rename an emoji | Permission: manageExpressions |
| DELETE | `/api/v1/communities/{communityId}/emojis/{emojiId}` | Delete an emoji | Permission: manageExpressions |
| GET | `/api/v1/communities/{communityId}/stickers` | List stickers | Permission: viewChannel |

## Channels, categories & permissions

| Method | Path | What it does | Needs |
| --- | --- | --- | --- |
| GET | `/api/v1/communities/{communityId}/channels` | List channels | Permission: viewChannel |
| GET | `/api/v1/channels/{channelId}` | Get a channel | Permission: viewChannel |
| POST | `/api/v1/communities/{communityId}/channels` | Create a channel (public or private) | Permission: manageChannels |
| PATCH | `/api/v1/channels/{channelId}` | Edit a channel | Permission: viewChannel + manageChannels |
| PUT | `/api/v1/channels/{channelId}/permissions/{type}/{targetId}` | Set a channel permission overwrite | Permission: viewChannel + manageChannels |
| DELETE | `/api/v1/channels/{channelId}/permissions/{type}/{targetId}` | Remove a channel permission overwrite | Permission: viewChannel + manageChannels |
| DELETE | `/api/v1/channels/{channelId}` | Delete a channel | Permission: viewChannel + manageChannels |
| GET | `/api/v1/communities/{communityId}/categories` | List categories | Permission: manageChannels |
| POST | `/api/v1/communities/{communityId}/categories` | Create a category | Permission: manageChannels |
| PATCH | `/api/v1/communities/{communityId}/categories/{categoryId}` | Edit a category | Permission: manageChannels |
| PUT | `/api/v1/communities/{communityId}/categories/{categoryId}/permissions/{type}/{targetId}` | Set a category permission overwrite | Permission: manageChannels |
| DELETE | `/api/v1/communities/{communityId}/categories/{categoryId}/permissions/{type}/{targetId}` | Remove a category permission overwrite | Permission: manageChannels |
| DELETE | `/api/v1/communities/{communityId}/categories/{categoryId}` | Delete a category | Permission: manageChannels |

## Messages

| Method | Path | What it does | Needs |
| --- | --- | --- | --- |
| GET | `/api/v1/channels/{channelId}/messages` | Read message history | Permission: viewChannel + readHistory · Intent: Message Content |
| GET | `/api/v1/channels/{channelId}/messages/{messageId}` | Get a message | Permission: viewChannel + readHistory |
| POST | `/api/v1/channels/{channelId}/messages` | Send a message | Permission: viewChannel + sendMessages |
| POST | `/api/v1/channels/{channelId}/messages/image` | Send an image | Permission: viewChannel + sendMessages + attachFiles |
| PATCH | `/api/v1/channels/{channelId}/messages/{messageId}` | Edit a message | Permission: viewChannel + sendMessages |
| DELETE | `/api/v1/channels/{channelId}/messages/{messageId}` | Delete a message | Permission: viewChannel; manageMessages to delete other people’s messages |
| PUT | `/api/v1/channels/{channelId}/messages/{messageId}/reactions/{emoji}` | Add a reaction | Permission: viewChannel + addReactions |
| DELETE | `/api/v1/channels/{channelId}/messages/{messageId}/reactions/{emoji}` | Remove the bot’s reaction | Permission: viewChannel |
| DELETE | `/api/v1/channels/{channelId}/messages/{messageId}/reactions/{emoji}/{userId}` | Remove someone’s reaction | Permission: viewChannel + manageMessages |
| GET | `/api/v1/channels/{channelId}/messages/{messageId}/reactions/{emoji}` | List who reacted | Permission: viewChannel + readHistory |
| POST | `/api/v1/channels/{channelId}/messages/bulk-delete` | Delete many messages | Permission: viewChannel + manageMessages |
| POST | `/api/v1/channels/{channelId}/typing` | Show the typing indicator | Permission: viewChannel + sendMessages |
| GET | `/api/v1/channels/{channelId}/pins` | List pinned messages | Permission: viewChannel + readHistory · Intent: Message Content |
| PUT | `/api/v1/channels/{channelId}/pins/{messageId}` | Pin a message | Permission: viewChannel + pinMessages |
| DELETE | `/api/v1/channels/{channelId}/pins/{messageId}` | Unpin a message | Permission: viewChannel + pinMessages |

## Direct messages

| Method | Path | What it does | Needs |
| --- | --- | --- | --- |
| POST | `/api/v1/users/{userId}/messages` | Send a direct message | Nothing beyond the credential |
| PATCH | `/api/v1/users/{userId}/messages/{messageId}` | Edit a direct message | Nothing beyond the credential |
| DELETE | `/api/v1/users/{userId}/messages/{messageId}` | Delete a direct message | Nothing beyond the credential |

## Members, users & moderation

| Method | Path | What it does | Needs |
| --- | --- | --- | --- |
| GET | `/api/v1/communities/{communityId}/members` | List members | Permission: viewChannel · Intent: Server Members |
| GET | `/api/v1/communities/{communityId}/members/search` | Search members | Permission: viewChannel · Intent: Server Members |
| GET | `/api/v1/communities/{communityId}/members/{userId}` | Get a member | Permission: viewChannel |
| GET | `/api/v1/users/{userId}` | Get a user | Nothing beyond the credential |
| GET | `/api/v1/communities/{communityId}/presences` | List member presences | Permission: viewChannel · Intent: Presence |
| DELETE | `/api/v1/communities/{communityId}/members/{userId}` | Kick a member | Permission: kickMembers |
| PUT | `/api/v1/communities/{communityId}/bans/{userId}` | Ban a member | Permission: banMembers |
| PATCH | `/api/v1/communities/{communityId}/members/{userId}` | Edit a member (nickname or timeout) | Permission: manageNicknames for nickname; moderateMembers for timeoutUntil |
| GET | `/api/v1/communities/{communityId}/bans` | List bans | Permission: banMembers |
| GET | `/api/v1/communities/{communityId}/bans/{userId}` | Get a ban | Permission: banMembers |
| DELETE | `/api/v1/communities/{communityId}/bans/{userId}` | Remove a ban | Permission: banMembers |

## Roles

| Method | Path | What it does | Needs |
| --- | --- | --- | --- |
| GET | `/api/v1/communities/{communityId}/roles` | List roles | Permission: viewChannel |
| POST | `/api/v1/communities/{communityId}/roles` | Create a role | Permission: manageRoles |
| PATCH | `/api/v1/communities/{communityId}/roles/{roleId}` | Edit a role | Permission: manageRoles |
| DELETE | `/api/v1/communities/{communityId}/roles/{roleId}` | Delete a role | Permission: manageRoles |
| PUT | `/api/v1/communities/{communityId}/members/{userId}/roles/{roleId}` | Give a member a role | Permission: manageRoles |
| DELETE | `/api/v1/communities/{communityId}/members/{userId}/roles/{roleId}` | Take a role from a member | Permission: manageRoles |

## Forum posts & polls

| Method | Path | What it does | Needs |
| --- | --- | --- | --- |
| GET | `/api/v1/channels/{channelId}/posts` | List forum posts | Permission: viewChannel + readHistory · Intent: Message Content |
| GET | `/api/v1/channels/{channelId}/posts/{postId}` | Get a forum post and its replies | Permission: viewChannel + readHistory · Intent: Message Content |
| POST | `/api/v1/channels/{channelId}/posts` | Create a forum post | Permission: viewChannel + createForumPosts |
| PATCH | `/api/v1/channels/{channelId}/posts/{postId}` | Edit, tag, pin or lock a forum post | Permission: viewChannel + readHistory; manageForumPosts for other people’s posts, pinning and locking |
| DELETE | `/api/v1/channels/{channelId}/posts/{postId}` | Delete a forum post | Permission: viewChannel; manageForumPosts for other people’s posts |
| POST | `/api/v1/channels/{channelId}/posts/{postId}/replies` | Reply to a forum post | Permission: viewChannel + sendForumMessages |
| DELETE | `/api/v1/channels/{channelId}/posts/{postId}/replies/{replyId}` | Delete a forum reply | Permission: viewChannel; manageForumPosts for other people’s replies |
| POST | `/api/v1/channels/{channelId}/polls` | Create a poll | Permission: viewChannel + sendMessages + createPolls |
| GET | `/api/v1/channels/{channelId}/polls/{messageId}` | Get poll results | Permission: viewChannel + readHistory |
| POST | `/api/v1/channels/{channelId}/polls/{messageId}/end` | End a poll | Permission: viewChannel + readHistory; manageMessages for other people’s polls |

## Events & voice

| Method | Path | What it does | Needs |
| --- | --- | --- | --- |
| GET | `/api/v1/communities/{communityId}/events` | List events | Permission: viewChannel |
| GET | `/api/v1/communities/{communityId}/events/{eventId}` | Get an event | Permission: viewChannel |
| POST | `/api/v1/communities/{communityId}/events` | Create an event | Permission: createEvents or manageEvents |
| PATCH | `/api/v1/communities/{communityId}/events/{eventId}` | Edit, start or end an event | Permission: manageEvents for events someone else made |
| DELETE | `/api/v1/communities/{communityId}/events/{eventId}` | Delete an event | Permission: manageEvents for events someone else made |
| GET | `/api/v1/communities/{communityId}/voice-states` | See who is in voice | Permission: viewChannel |
| PATCH | `/api/v1/communities/{communityId}/voice-states/{userId}` | Move or disconnect someone in voice | Permission: moveMembers |

## Commands & interactions

| Method | Path | What it does | Needs |
| --- | --- | --- | --- |
| GET | `/api/v1/applications/@me/commands` | List slash commands | Nothing beyond the credential |
| PUT | `/api/v1/applications/@me/commands` | Replace slash commands | Nothing beyond the credential |
| POST | `/api/v1/interactions/{interactionId}/response` | Respond to an interaction | Permission: viewChannel + sendMessages |
| PATCH | `/api/v1/interactions/{interactionId}/response` | Edit the original response | Permission: viewChannel + sendMessages |
| DELETE | `/api/v1/interactions/{interactionId}/response` | Delete the original response | Permission: viewChannel + sendMessages |
| POST | `/api/v1/interactions/{interactionId}/followups` | Send a follow-up | Permission: viewChannel + sendMessages |
| PATCH | `/api/v1/interactions/{interactionId}/followups/{messageId}` | Edit a follow-up | Permission: viewChannel + sendMessages |
| DELETE | `/api/v1/interactions/{interactionId}/followups/{messageId}` | Delete a follow-up | Permission: viewChannel + sendMessages |

## Gateway (events)

| Method | Path | What it does | Needs |
| --- | --- | --- | --- |
| GET | `/api/v1/gateway` | Get gateway information | Nothing beyond the credential |
| GET | `/api/v1/gateway/events` | Receive events (long poll) | Nothing beyond the credential |

## Webhooks

| Method | Path | What it does | Needs |
| --- | --- | --- | --- |
| POST | `/api/v1/channels/{channelId}/webhooks` | Create a webhook | Permission: viewChannel + sendMessages + manageWebhooks |
| GET | `/api/v1/channels/{channelId}/webhooks` | List a channel’s webhooks | Permission: viewChannel + manageWebhooks |
| PATCH | `/api/v1/webhooks/{webhookId}` | Edit a webhook | Permission: viewChannel + manageWebhooks |
| DELETE | `/api/v1/webhooks/{webhookId}` | Delete a webhook | Permission: viewChannel + manageWebhooks |
| POST | `/api/webhooks/{token}` | Post through a webhook | Nothing beyond the credential |
| GET | `/api/webhooks/{token}` | Get a webhook | Nothing beyond the credential |
| GET | `/api/webhooks/{token}/messages/{messageId}` | Get a webhook message | Nothing beyond the credential |
| PATCH | `/api/webhooks/{token}/messages/{messageId}` | Edit a webhook message | Nothing beyond the credential |
| DELETE | `/api/webhooks/{token}/messages/{messageId}` | Delete a webhook message | Nothing beyond the credential |

## OAuth2

| Method | Path | What it does | Needs |
| --- | --- | --- | --- |
| POST | `/api/oauth2/token` | Exchange a code or refresh a token | Nothing beyond the credential |
| POST | `/api/oauth2/token/revoke` | Revoke a token | Nothing beyond the credential |
| GET | `/api/oauth2/users/@me` | Get the signed-in user | Scope: identify (email also needs email) |
| GET | `/api/oauth2/users/@me/communities` | List the user’s communities | Scope: communities |
| GET | `/api/oauth2/users/@me/presence` | Get the user’s status | Scope: presence.read |
| GET | `/api/oauth2/users/@me/relationships` | List the user’s friends | Scope: relationships.read |
| GET | `/api/oauth2/users/@me/communities/{communityId}/member` | Get the user’s membership | Scope: communities.members.read |
| GET | `/api/oauth2/users/@me/communities/{communityId}/channels` | List channels the user can see | Scope: communities.channels.read |
