// Turns what a bot sends as a reaction into the emoji Mooted stores: one Unicode emoji, or :serverId_name: for a custom one.
// Bots also send names, such as :sob: or :party:, and Discord's <:party:123> and party:123.
import {emojiShortcodeFor} from './emoji-shortcodes.js';
import {standardComposerEmojis} from './composer-emoji.js';

const graphemes=new Intl.Segmenter('en',{granularity:'grapheme'}),VARIATION=String.fromCharCode(0xfe0f),KEYCAP=String.fromCharCode(0x20e3);
export const isUnicodeReaction=value=>value.length<=40&&[...graphemes.segment(value)].length===1&&(/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(value)||value.includes(KEYCAP));

const bare=value=>value.replaceAll(VARIATION,''),names=new Map(),whole=new Map(),clean=name=>name.toLowerCase().replace(/[^a-z0-9+]/g,'');
// The emoji list mixes names with search words ("one" is on an eye), so a word only counts when a single emoji has it.
const uses=new Map(),short=new Map();for(const item of standardComposerEmojis)for(const word of new Set(item.aliases))uses.set(word,(uses.get(word)||0)+1);
for(const item of standardComposerEmojis){
 whole.set(bare(item.token),item.token);const own=item.aliases.filter(word=>word.length>1&&uses.get(word)===1),last=item.aliases.at(-1);
 short.set(bare(item.token),own.includes(last)?last:own.at(-1)||'');
 for(const name of [...own,last,item.name,emojiShortcodeFor(item.token)])if(name&&!names.has(clean(name)))names.set(clean(name),item.token);
}
// Names bots know from Discord that the emoji list spells differently.
const known=`✅ white_check_mark|❌ x cross_mark|❎ negative_squared_cross_mark|✔️ heavy_check_mark|✖️ heavy_multiplication_x|➕ heavy_plus_sign|➖ heavy_minus_sign|⚠️ warning|🎉 tada|👍 thumbsup thumbup|👎 thumbsdown thumbdown
👀 eyes|❤️ heart|💔 broken_heart|🤣 rofl|😂 joy|😭 sob|😢 cry|😄 smile|😃 smiley|😀 grinning|😁 grin|😆 laughing satisfied|😅 sweat_smile|😉 wink|😊 blush|😎 sunglasses|😍 heart_eyes|🥰 smiling_face_with_3_hearts|😘 kissing_heart
😋 yum|😜 stuck_out_tongue_winking_eye|😛 stuck_out_tongue|🤔 thinking|😐 neutral_face|😑 expressionless|🙄 rolling_eyes|😏 smirk|😴 sleeping|😡 rage|😠 angry|😱 scream|😳 flushed|🥺 pleading_face|🥳 partying_face|💀 skull|👻 ghost|🤡 clown clown_face|💩 poop
👏 clap|🙏 pray|👋 wave|👌 ok_hand|✌️ v|🤞 fingers_crossed|💪 muscle|🤝 handshake|🙌 raised_hands|✋ raised_hand|👊 punch|✊ fist|🤷 shrug person_shrugging|🤦 facepalm|☝️ point_up|👆 point_up_2|👇 point_down|👉 point_right|👈 point_left
❓ question|❔ grey_question|❗ exclamation|🎫 ticket|🎟️ tickets|🔒 lock|🔓 unlock|🔑 key|⭐ star|🌟 star2|✨ sparkles|🔔 bell|🔕 no_bell|🎁 gift|🎮 video_game|🎵 musical_note|🎶 notes|📌 pushpin|📢 loudspeaker|📣 mega|📝 pencil memo|🗑️ wastebasket|⚙️ gear|🔧 wrench|🔨 hammer|🛡️ shield
⬅️ arrow_left|➡️ arrow_right|⬆️ arrow_up|⬇️ arrow_down|◀️ arrow_backward|▶️ arrow_forward|⏪ rewind|⏩ fast_forward|⏮️ track_previous|⏭️ track_next|⏸️ pause_button|⏹️ stop_button|⏯️ play_pause|🔁 repeat|🔀 twisted_rightwards_arrows|🔄 arrows_counterclockwise|🚫 no_entry_sign|⛔ no_entry|🛑 octagonal_sign stop_sign
🔴 red_circle|🔵 blue_circle|⚪ white_circle|⚫ black_circle|💯 100|🔥 fire|🚀 rocket|🏆 trophy|🥇 first_place|🥈 second_place|🥉 third_place|💎 gem|💰 moneybag|🍕 pizza|🍺 beer|☕ coffee|🐶 dog|🐱 cat|🌈 rainbow|☀️ sunny|🌙 crescent_moon|⚡ zap|🎂 birthday|🇬🇧 flag_gb uk|🏳️‍🌈 rainbow_flag|🔟 keycap_ten
0️⃣ zero|1️⃣ one|2️⃣ two|3️⃣ three|4️⃣ four|5️⃣ five|6️⃣ six|7️⃣ seven|8️⃣ eight|9️⃣ nine
🐭 mouse|🐹 hamster|🐰 rabbit|🦊 fox|🐻 bear|🐼 panda_face panda|🐨 koala|🐯 tiger|🦁 lion_face lion|🐮 cow|🐷 pig|🐸 frog|🐵 monkey_face|🙈 see_no_evil|🙉 hear_no_evil|🙊 speak_no_evil|🐔 chicken|🐧 penguin|🐦 bird|🦆 duck|🦉 owl|🐺 wolf|🐴 horse|🦄 unicorn|🐝 bee|🦋 butterfly|🐌 snail|🐞 lady_beetle ladybug|🐢 turtle|🐍 snake|🦖 t_rex|🐙 octopus|🦀 crab|🐟 fish|🐬 dolphin|🐳 whale|🦈 shark|🐘 elephant|🐉 dragon
🌵 cactus|🎄 christmas_tree|🌲 evergreen_tree|🌳 deciduous_tree|🌴 palm_tree|🌱 seedling|🍀 four_leaf_clover|🍁 maple_leaf|🍂 fallen_leaf|🍄 mushroom|💐 bouquet|🌷 tulip|🌹 rose|🌺 hibiscus|🌸 cherry_blossom|🌼 blossom|🌻 sunflower|🌍 earth_africa|🌎 earth_americas|🌏 earth_asia|💫 dizzy|☁️ cloud|❄️ snowflake|⛄ snowman|💧 droplet|💦 sweat_drops|🌊 ocean
🍎 apple|🍏 green_apple|🍐 pear|🍊 tangerine|🍋 lemon|🍌 banana|🍉 watermelon|🍇 grapes|🍓 strawberry|🍒 cherries|🍑 peach|🍍 pineapple|🥝 kiwi|🍅 tomato|🥑 avocado|🍆 eggplant|🥕 carrot|🌽 corn|🍞 bread|🧀 cheese|🍔 hamburger|🍟 fries|🌭 hotdog|🌮 taco|🌯 burrito|🍜 ramen|🍣 sushi|🍦 icecream|🍩 doughnut|🍪 cookie|🍰 cake|🍫 chocolate_bar|🍬 candy|🍭 lollipop|🍿 popcorn|🍵 tea|🍷 wine_glass|🍻 beers
⚽ soccer|🏀 basketball|🏈 football|⚾ baseball|🎾 tennis|🏐 volleyball|🎱 8ball|🎯 dart|🎲 game_die|🧩 jigsaw|🎨 art|🎤 microphone|🎧 headphones|🎸 guitar|🎹 musical_keyboard|🥁 drum|🎬 clapper|👑 crown|🚗 red_car car|🚕 taxi|🚌 bus|🚓 police_car|🚲 bike|✈️ airplane|⛵ sailboat|🚢 ship|⚓ anchor|🏠 house|🏰 european_castle|⛺ tent
⌚ watch|📱 iphone|💻 computer|🖥️ desktop|⌨️ keyboard|📷 camera|📺 tv|📻 radio|⏰ alarm_clock|⏳ hourglass_flowing_sand|⌛ hourglass|🔋 battery|💡 bulb|🔦 flashlight|💸 money_with_wings|💵 dollar|💳 credit_card|⚔️ crossed_swords|🗡️ dagger|🏹 bow_and_arrow|💣 bomb|🔮 crystal_ball|💊 pill|🔗 link|✂️ scissors|📎 paperclip|📦 package|📬 mailbox_with_mail|✉️ envelope|📧 e-mail email|📅 date|📆 calendar|📊 bar_chart|📈 chart_with_upwards_trend|📉 chart_with_downwards_trend|📋 clipboard|📁 file_folder|📰 newspaper|📚 books|📖 book|🔖 bookmark|🔍 mag|🔎 mag_right|🎈 balloon|🎊 confetti_ball
🧡 orange_heart|💛 yellow_heart|💚 green_heart|💙 blue_heart|💜 purple_heart|🖤 black_heart|🤍 white_heart|💕 two_hearts|💖 sparkling_heart|💘 cupid|💋 kiss|🟠 orange_circle|🟡 yellow_circle|🟢 green_circle|🟣 purple_circle|🟤 brown_circle|🟥 red_square|🟦 blue_square|🟩 green_square|ℹ️ information_source|🆗 ok|🆕 new|🆘 sos|🔞 underage|♻️ recycle|💤 zzz|💬 speech_balloon|💭 thought_balloon|💥 boom|🤖 robot|👽 alien|👾 space_invader|🎃 jack_o_lantern|😈 smiling_imp|🧠 brain|🦴 bone|👂 ear|👤 bust_in_silhouette|👥 busts_in_silhouette|🏁 checkered_flag|🚩 triangular_flag_on_post|🏳️ flag_white|🏴 flag_black
🙂 slight_smile|🙁 slight_frown|🙃 upside_down|😇 innocent|😋 yum|😝 stuck_out_tongue_closed_eyes|🤑 money_mouth|🤗 hugging|🤫 shushing_face|🤐 zipper_mouth|🤨 face_with_raised_eyebrow|😶 no_mouth|😬 grimacing|😌 relieved|😔 pensive|😪 sleepy|🤤 drooling_face|😷 mask|🤒 thermometer_face|🤕 head_bandage|🤢 nauseated_face|🤮 face_vomiting|🥵 hot_face|🥶 cold_face|🤯 exploding_head|🤠 cowboy|🤓 nerd|🧐 face_with_monocle|😕 confused|😟 worried|😮 open_mouth|😲 astonished|😨 fearful|😰 cold_sweat|😥 disappointed_relieved|😞 disappointed|😩 weary|😫 tired_face|🥱 yawning_face|😤 triumph|🤬 face_with_symbols_over_mouth`;
for(const entry of known.split(/[|\n]/)){const [emoji,...list]=entry.split(' ');short.set(bare(emoji),list[0]);for(const name of list)names.set(clean(name),whole.get(bare(emoji))||emoji)}
for(const [name,emoji] of [['monkey','🐒'],['selfie','🤳'],['ice_cream','🍨'],['snowman2','☃️'],['joystick','🕹️'],['dark_sunglasses','🕶️'],['pencil2','✏️']]){names.set(clean(name),whole.get(bare(emoji))||emoji);short.set(bare(emoji),name)}
const letters=text=>[...text].map(letter=>String.fromCodePoint(0x1f1e6+letter.charCodeAt(0)-97)).join('');
const standardNamed=name=>{
 if(name==='+1')return '👍';if(name==='-1')return '👎';
 const flag=/^flag_([a-z]{2})$/.exec(name),letter=/^regional_indicator_([a-z])$/.exec(name);if(letter)return letters(letter[1]);if(flag)return whole.get(letters(flag[1]))||'';
 return names.get(clean(name))||'';
};

// find(name, serverId|null) looks up a custom emoji and returns {communityId,name} or nothing.
export function resolveReactionEmoji(value,find){
 const text=String(value||'').trim(),token=custom=>custom?`:${custom.communityId}_${custom.name}:`:'';
 if(isUnicodeReaction(text))return whole.get(bare(text))||text;
 const own=/^:(\d{1,20})_([a-z0-9_]{1,32}):$/i.exec(text);if(own)return token(find(own[2],Number(own[1])));
 const named=/^<?a?:?([a-z0-9_+-]{1,50}):?(?:\d{1,20}>?)?$/i.exec(text);if(!named)return '';
 return token(find(named[1],null))||standardNamed(named[1].toLowerCase());
}
export const reactionEmojiName=emoji=>/^:\d+_([a-z0-9_]+):$/i.exec(emoji)?.[1]||short.get(bare(String(emoji)))||emojiShortcodeFor(emoji)||'';

// Reactions saved as plain names before bots' reactions were checked become the emoji they meant.
export function repairNamedReactions(db){
 const rows=db.prepare("SELECT r.rowid AS id,r.emoji,ch.community_id AS communityId FROM community_message_reactions r JOIN community_messages m ON m.id=r.message_id JOIN community_channels ch ON ch.id=m.channel_id WHERE r.emoji GLOB '*[a-zA-Z]*' AND r.emoji NOT GLOB ':[0-9]*_*:'").all();if(!rows.length)return 0;
 const custom=db.prepare("SELECT community_id AS communityId,name FROM community_expressions WHERE community_id=? AND name=? COLLATE NOCASE AND kind='emoji' LIMIT 1"),change=db.prepare('UPDATE OR IGNORE community_message_reactions SET emoji=? WHERE rowid=?'),remove=db.prepare('DELETE FROM community_message_reactions WHERE rowid=?');let fixed=0;
 db.transaction(()=>{
  const last=db.prepare('SELECT COALESCE(MAX(id),0) AS id FROM bot_events').get().id;
  for(const row of rows){const emoji=resolveReactionEmoji(row.emoji,name=>custom.get(row.communityId,name));if(!emoji)continue;fixed++;if(!change.run(emoji,row.id).changes)remove.run(row.id)}
  // Tidying up a double is not someone taking their reaction off, so bots are not told (they might take a role away).
  db.prepare("DELETE FROM bot_events WHERE id>? AND type='MESSAGE_REACTION_REMOVE'").run(last);
 })();
 return fixed;
}
