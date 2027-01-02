# Permissions & intents

What a bot may do in a community, and which data it must opt in to.

A bot’s permissions work exactly like a member’s: they come from @everyone and the roles it has **right now**, then channel and category overwrites, and Administrator or ownership bypass them. The permissions ticked when installing only set up the bot’s own installation role; they never limit it. When someone gives the bot another role or edits one of its roles, the change applies to the next request and the bot receives COMMUNITY_CREATE with its new permissions. A request the bot lacks the permission for gets 403 `MISSING_PERMISSIONS`. Community managers can only grant permissions they hold themselves.

## Permissions

| Permission | Name in the API | Needed for |
| --- | --- | --- |
| Administrator | `administrator` | Everything. Bypasses channel restrictions but not the role hierarchy or owner protection. |
| Manage community | `manageCommunity` | Rename a community, List invites, Delete an invite |
| View audit log | `viewAuditLog` | Read the audit log |
| Create invites | `createInvites` | Create an invite, List invites, Delete an invite |
| View channels | `viewChannel` | Create an invite, List channels, Get a channel, Edit a channel, Set a channel permission overwrite, Remove a channel permission overwrite, Delete a channel, Read message history, Get a message, Send a message, Send an image, Edit a message, Delete a message, Add a reaction, Remove the bot’s reaction, Remove someone’s reaction, List who reacted, Delete many messages, Show the typing indicator, List pinned messages, Pin a message, Unpin a message, List members, Search members, Get a member, List member presences, List roles, List forum posts, Get a forum post and its replies, Create a forum post, Edit, tag, pin or lock a forum post, Delete a forum post, Reply to a forum post, Delete a forum reply, Create a poll, Get poll results, End a poll, List events, Get an event, See who is in voice, List emojis, List stickers, Respond to an interaction, Edit the original response, Delete the original response, Send a follow-up, Edit a follow-up, Delete a follow-up, Create a webhook, List a channel’s webhooks, Edit a webhook, Delete a webhook |
| Manage channels and categories | `manageChannels` | Create a channel (public or private), Edit a channel, Set a channel permission overwrite, Remove a channel permission overwrite, Delete a channel, List categories, Create a category, Edit a category, Set a category permission overwrite, Remove a category permission overwrite, Delete a category |
| Manage roles | `manageRoles` | Create a role, Edit a role, Delete a role, Give a member a role, Take a role from a member |
| Manage webhooks | `manageWebhooks` | Create a webhook, List a channel’s webhooks, Edit a webhook, Delete a webhook |
| Manage emojis and stickers | `manageExpressions` | Add an emoji, Rename an emoji, Delete an emoji |
| Kick members | `kickMembers` | Kick a member |
| Ban and unban members | `banMembers` | Ban a member, List bans, Get a ban, Remove a ban |
| Time out members | `moderateMembers` | Edit a member (nickname or timeout) |
| Manage nicknames | `manageNicknames` | Edit a member (nickname or timeout) |
| Read message history | `readHistory` | Read message history, Get a message, List who reacted, List pinned messages, List forum posts, Get a forum post and its replies, Edit, tag, pin or lock a forum post, Get poll results, End a poll |
| Send messages | `sendMessages` | Send a message, Send an image, Edit a message, Show the typing indicator, Create a poll, Respond to an interaction, Edit the original response, Delete the original response, Send a follow-up, Edit a follow-up, Delete a follow-up, Create a webhook |
| Attach files | `attachFiles` | Send an image |
| Add reactions | `addReactions` | Add a reaction |
| Manage messages | `manageMessages` | Delete a message, Remove someone’s reaction, Delete many messages, End a poll |
| Pin messages | `pinMessages` | Pin a message, Unpin a message |
| Create polls | `createPolls` | Create a poll |
| Create forum posts | `createForumPosts` | Create a forum post |
| Reply in forum posts | `sendForumMessages` | Reply to a forum post |
| Manage forum posts | `manageForumPosts` | Edit, tag, pin or lock a forum post, Delete a forum post, Delete a forum reply |
| Create events | `createEvents` | Create an event |
| Manage events | `manageEvents` | Create an event, Edit, start or end an event, Delete an event |
| Move members in voice | `moveMembers` | Move or disconnect someone in voice |

## Role hierarchy

Bots can only manage roles below their own highest role, and can only kick, ban or change the roles of members ranked below them. They can never act on the community owner, edit @everyone, edit their own installation role, or give a role a permission they do not have.

## Intents

Some data is private by default. Turn these on from the **Bot** page of the Developer Portal. Once a bot is in 100 or more communities, intent data also requires bot verification, in gateway events and in the REST API alike: until the bot is verified, other people’s message content arrives empty and the member list and presences answer 403 `VERIFICATION_REQUIRED`.

| Intent | Default | Unlocks |
| --- | --- | --- |
| Message Content | Off | Other people’s message text, embeds and components in history, message lookups and gateway events. Without it they arrive empty; the bot’s own messages are always complete. Used by: Read message history, List pinned messages, List forum posts, Get a forum post and its replies |
| Server Members | Off | MEMBER_ADD / MEMBER_REMOVE / MEMBER_BAN_ADD events and the member list. Single lookups (`GET /communities/{communityId}/members/{userId}`) need no intent. Used by: List members, Search members |
| Presence | Off | PRESENCE_UPDATE events. Invisible members always appear offline. Used by: List member presences |
