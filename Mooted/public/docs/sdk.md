# JavaScript client

A small, dependency-free client for Node.js 20 and newer.

Download [mooted-bot.mjs](https://mooted.app/developers/mooted-bot.mjs) and put it next to your bot. It polls the gateway, retries after 429 responses, registers your slash commands on start and turns events into callbacks. An [example ping bot](https://mooted.app/developers/example-bot.mjs) is also available.

```javascript
import { MootedBot } from './mooted-bot.mjs';

const bot = new MootedBot({ token: process.env.TOKEN, baseUrl: 'https://mooted.app' });
bot.command('ping', 'Check the bot is online', interaction => interaction.reply('Pong!'));
bot.on('ready', me => console.log('Connected as', me.displayName));
await bot.start();
```

## Buttons, selects and modals

```javascript
import { MootedBot, actionRow, button, linkButton, label, textField, userSelect, radioGroup } from './mooted-bot.mjs';

bot.command('cup', 'Open registration', interaction => interaction.reply({
  content: 'Cup #1 starts at 20:00.',
  components: [actionRow(button({ customId: 'reg:cup1', label: 'Register', emoji: '✅' }), linkButton({ label: 'Dropmap', url: 'https://example.com/map' }))]
}));
bot.component('reg', async interaction => {
  await interaction.reply({ content: 'You are registered!', ephemeral: true });
});
bot.command('fills', 'Request fills', interaction => interaction.showModal({
  custom_id: 'fills:cup1', title: 'Open fill requests',
  components: [
    label('How many teams?', textField({ customId: 'count', maxLength: 3 })),
    label('Region', radioGroup({ customId: 'region', options: [{ label: 'Europe', value: 'eu' }, { label: 'North America', value: 'na' }] })),
    label('Captain', userSelect({ customId: 'captain' }), 'We send them the details.')
  ]
}));
bot.modal('fills', interaction => interaction.reply({ content: 'Looking for ' + interaction.fields.count + ' teams', ephemeral: true }));
```

## Suggestions while typing

```javascript
const cups = ['Winter Cup', 'Winners Final', 'Spring Open'];
bot.command('signup', 'Join a cup', interaction => interaction.reply('Signed up for ' + interaction.options.cup), {
  options: [{ name: 'cup', description: 'Which cup', type: 'string', required: true, autocomplete: true }],
  autocomplete: interaction => interaction.suggest(cups.filter(cup => cup.toLowerCase().includes(interaction.focused.value.toLowerCase())))
});
```

## Methods

| Method | Calls |
| --- | --- |
| `send(channelId, content, { replyToId, embeds, components, allowedMentions })` | Send a message (adds an Idempotency-Key) |
| `sendImage(channelId, image, { content, filename, replyToId, embeds, components, allowedMentions })` | Upload a picture (a Buffer, Uint8Array or Blob) and send it |
| `edit(channelId, messageId, content, { embeds, components })` | Edit a message |
| `message(channelId, messageId)` | Get one message |
| `dm(userId, content, options)` / `editDm(...)` / `deleteDm(...)` | Direct messages |
| `community(id)` / `member(communityId, userId)` / `user(userId)` / `roles(communityId)` | Lookups |
| `channel(channelId)` / `createChannel(...)` / `updateChannel(...)` | Channels |
| `createPrivateChannel(communityId, name, { users, roles, categoryId })` / `addToChannel(channelId, userId)` / `removeFromChannel(...)` | Private channels, such as tickets |
| `setChannelPermission(channelId, type, id, { allow, deny })` / `deleteChannelPermission(...)` | Permission overwrites (also for categories) |
| `leave(communityId)` / `setCommunityProfile(communityId, { nickname, avatar, banner, bio })` | The bot’s own membership |
| `delete(channelId, messageId)` | Delete a message |
| `react(channelId, messageId, emoji)` | Add a reaction |
| `typing(channelId)` | Show the typing indicator |
| `createWebhook(channelId, name)`, `webhooks(channelId)`, `editWebhook(webhookId, { name, channelId })`, `deleteWebhook(webhookId)` | Create, list, edit and delete webhooks (needs Manage webhooks) |
| `new MootedWebhook(url)` | Use a webhook URL without a bot token: `info()`, `send(content, { username, avatarUrl, embeds, components, allowedMentions })`, `message(id)`, `edit(id, content, options)` and `delete(id)` |
| `history(channelId, { limit, before })` / `pins(channelId)` | Read message history and pinned messages |
| `posts(channelId)` / `post(channelId, postId)` / `createPost(channelId, { title, content, tags })` / `updatePost(...)` / `replyToPost(channelId, postId, content)` | Forum posts |
| `createPoll(channelId, { question, answers, durationHours })` / `poll(channelId, messageId)` / `endPoll(...)` | Polls |
| `events(communityId)` / `createEvent(...)` / `updateEvent(...)` / `deleteEvent(...)` | Community events |
| `voiceStates(communityId)` / `moveMember(communityId, userId, channelId)` / `disconnectMember(communityId, userId)` | Voice |
| `emojis(communityId)` / `createEmoji(communityId, name, image)` / `renameEmoji(...)` / `deleteEmoji(...)` / `stickers(communityId)` | Emojis and stickers |
| `invites(communityId)` / `deleteInvite(communityId, code)` / `searchMembers(communityId, text)` | Invites and member search |
| `setPresence(status, activity)` | Set the bot’s status |
| `communities()` / `channels(communityId)` | List communities and channels |
| `members(communityId, { limit, after, ids })` / `presences(...)` | List members and presences |
| `request(path, { method, body })` | Call any endpoint; `path` is relative to `/api/v1` |

## Events

| Listener | Fires on |
| --- | --- |
| `ready` | Start-up, with the bot user |
| `messageCreate` | MESSAGE_CREATE from people (bot messages are skipped) |
| `interactionCreate` | Every INTERACTION_CREATE, with `reply`, `defer`, `update`, `deferUpdate`, `showModal`, `suggest`, `editReply`, `deleteReply` and `followUp` helpers |
| `command(name, description, handler)` / `component(customId, handler)` / `modal(customId, handler)` | Route slash commands, buttons and selects, and modal submits. A string customId also matches IDs that start with it followed by `:` |
| `communityCreate` / `communityDelete` / `memberBanAdd` | The matching events |
| `forumPostCreate` / `forumReplyCreate` | New forum posts and replies |
| `memberAdd` / `memberRemove` / `presenceUpdate` | The matching intent events |
| `MESSAGE_UPDATE`, `MESSAGE_DELETE`, ... | Any raw event type by name |
| `cursor` | After each batch, so you can save the cursor and resume with `start({ cursor })` |
| `error` | Failed requests and handler errors |
