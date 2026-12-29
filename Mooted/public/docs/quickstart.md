# Getting started

From nothing to a bot that answers in your community.

You need a Mooted account and a community where you have **Manage community**. Every step below works with plain curl; replace `$TOKEN` with your bot token.

## 1. Create an application

Open the [Developer Portal](https://mooted.app/developers/applications) and choose **New application**. Give it a name; you can add an icon and description later.

## 2. Set up your bot

Every new application comes with a bot. It has its own account that shows up in member lists with a BOT tag. Open the **Bot** page to change its name, icon and bio.

## 3. Copy the token

On the same page choose **Generate token** and copy it straight away; it is only shown once. Keep it on your server: anyone with the token can act as your bot. If it leaks, choose **Reset token** and the old one stops working immediately.

```bash
export TOKEN="mbot_paste_your_token_here"
```

## 4. Install the bot in a community

Open the **Installation** page, tick the permissions your bot needs (View channels and Send messages are enough to start) and open the installation link. Pick your community and choose **Authorize & install**.

## 5. Make your first request

Check the token, then find a channel to talk in:

```bash
curl "https://mooted.app/api/v1/users/@me" -H "Authorization: Bot $TOKEN"
curl "https://mooted.app/api/v1/communities" -H "Authorization: Bot $TOKEN"
curl "https://mooted.app/api/v1/communities/COMMUNITY_ID/channels" -H "Authorization: Bot $TOKEN"
```

Use a `communityId` from the second call and a channel `id` from the third. Now send a message:

```bash
curl -X POST "https://mooted.app/api/v1/channels/CHANNEL_ID/messages" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"Hello from my bot!"}'
```

## 6. Receive events

Bots receive events by long polling. Ask for the current cursor once, then keep calling `/gateway/events` with the cursor from the previous response. Each call waits up to 25 seconds for something to happen.

```bash
curl "https://mooted.app/api/v1/gateway" -H "Authorization: Bot $TOKEN"          # note "cursor"
curl "https://mooted.app/api/v1/gateway/events?after=CURSOR" -H "Authorization: Bot $TOKEN"
```

To see message text in events you also need to switch on the **Message Content** intent on the Bot page. Without it, events still arrive but without the content. It works straight away in every server the bot is in, and needs no review until the bot is in 100 servers.

## The same bot in Node.js

Save [mooted-bot.mjs](https://mooted.app/developers/mooted-bot.mjs) next to this file and run it with Node.js 20 or newer. It handles polling, retries and slash commands for you.

```javascript
import { MootedBot } from './mooted-bot.mjs';

const bot = new MootedBot({ token: process.env.TOKEN, baseUrl: 'https://mooted.app' });

bot.command('ping', 'Check the bot is online', interaction => interaction.reply('Pong!'));
bot.on('messageCreate', async message => {
  if (message.content === '!hello') await bot.send(message.channelId, 'Hi there!', { replyToId: message.id });
});
bot.on('error', error => console.error(error.message));

await bot.start();
```

## Next steps

- Browse [all endpoints](https://mooted.app/docs/reference/) to see what your bot can do.
- Add [slash commands](https://mooted.app/docs/commands/) so members can find your features by typing /.
- Read [Permissions & intents](https://mooted.app/docs/permissions/) before asking communities for more access.
