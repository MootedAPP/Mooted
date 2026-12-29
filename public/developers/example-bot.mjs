// Download mooted-bot.mjs from your Mooted developer portal into this folder.
import {MootedBot} from './mooted-bot.mjs';
const bot=new MootedBot({baseUrl:process.env.MOOTED_URL||'https://mooted.app',token:process.env.MOOTED_BOT_TOKEN});
bot.on('ready',user=>console.log(`${user.displayName} connected`));
bot.on('error',error=>console.error(error.message));
bot.command('ping','Check whether the bot is online.',async interaction=>{await interaction.reply('Pong!')});
bot.on('messageCreate',async message=>{
 if(message.content==='!ping')await bot.send(message.channelId,'Pong!',{replyToId:message.id});
});
process.once('SIGINT',()=>bot.stop());
await bot.start();
