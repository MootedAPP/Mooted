// The database tables, and the columns added to them over time.
import {addWebhookMessageColumns} from '../webhook-messages.js';
import {installForumUnread} from '../forum-unread.js';
import {installDefaultAvatars} from '../default-avatars.js';

export function installSchema({
 db,uniquePublicId
}){
 db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    birthday TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS sessions_token_hash_idx ON sessions(token_hash);
  CREATE TABLE IF NOT EXISTS user_subscriptions (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    plan TEXT NOT NULL DEFAULT 'plus',
    status TEXT NOT NULL DEFAULT 'inactive',
    billing_period TEXT NOT NULL DEFAULT 'monthly',
    provider_customer_id TEXT NOT NULL DEFAULT '',
    provider_subscription_id TEXT NOT NULL DEFAULT '',
    started_at TEXT,
    ends_at TEXT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS friend_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    receiver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(sender_id, receiver_id),
    CHECK(sender_id != receiver_id)
  );
  CREATE TABLE IF NOT EXISTS friendships (
    user_one_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_two_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(user_one_id, user_two_id),
    CHECK(user_one_id < user_two_id)
  );
  CREATE TABLE IF NOT EXISTS direct_conversations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL DEFAULT '',
    owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    is_group INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS direct_conversation_members (
    conversation_id INTEGER NOT NULL REFERENCES direct_conversations(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    last_read_message_id INTEGER NOT NULL DEFAULT 0,
    muted INTEGER NOT NULL DEFAULT 0,
    hidden INTEGER NOT NULL DEFAULT 0,
    joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(conversation_id,user_id)
  );
  CREATE TABLE IF NOT EXISTS direct_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id INTEGER NOT NULL REFERENCES direct_conversations(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    image_expires_at TEXT NOT NULL DEFAULT '',
    pinned INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS direct_message_reactions (
    message_id INTEGER NOT NULL REFERENCES direct_messages(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    emoji TEXT NOT NULL,
    PRIMARY KEY(message_id,user_id,emoji)
  );
  CREATE INDEX IF NOT EXISTS direct_conversation_members_user_idx ON direct_conversation_members(user_id,hidden);
  CREATE INDEX IF NOT EXISTS direct_messages_conversation_idx ON direct_messages(conversation_id,created_at,id);
  CREATE TABLE IF NOT EXISTS personal_notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    image_url TEXT NOT NULL DEFAULT '',
    pinned INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS personal_notes_user_idx ON personal_notes(user_id, created_at);
  CREATE TABLE IF NOT EXISTS communities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    public_id TEXT NOT NULL UNIQUE,
    owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    icon_url TEXT NOT NULL DEFAULT '',
    invite_code TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS community_members (
    community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'member',
    joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(community_id,user_id)
  );
  CREATE TABLE IF NOT EXISTS community_channels (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'text',
    position INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS community_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    channel_id INTEGER NOT NULL REFERENCES community_channels(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS community_forum_settings (
    channel_id INTEGER PRIMARY KEY REFERENCES community_channels(id) ON DELETE CASCADE,
    guidelines TEXT NOT NULL DEFAULT '',
    tags_json TEXT NOT NULL DEFAULT '[]',
    require_tag INTEGER NOT NULL DEFAULT 0,
    default_layout TEXT NOT NULL DEFAULT 'list',
    hide_after_hours INTEGER NOT NULL DEFAULT 72
  );
  CREATE TABLE IF NOT EXISTS community_forum_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    channel_id INTEGER NOT NULL REFERENCES community_channels(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    tags_json TEXT NOT NULL DEFAULT '[]',
    pinned INTEGER NOT NULL DEFAULT 0,
    locked INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_activity_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS community_forum_replies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER NOT NULL REFERENCES community_forum_posts(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS community_forum_follows (
    post_id INTEGER NOT NULL REFERENCES community_forum_posts(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(post_id,user_id)
  );
  CREATE TABLE IF NOT EXISTS community_forum_reactions (
    post_id INTEGER NOT NULL REFERENCES community_forum_posts(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    emoji TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(post_id,user_id,emoji)
  );
  CREATE INDEX IF NOT EXISTS community_forum_posts_channel_idx ON community_forum_posts(channel_id,pinned,last_activity_at);
  CREATE INDEX IF NOT EXISTS community_forum_replies_post_idx ON community_forum_replies(post_id,created_at);
  CREATE INDEX IF NOT EXISTS community_members_user_idx ON community_members(user_id);
  CREATE TABLE IF NOT EXISTS community_user_order (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    position INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY(user_id,community_id)
  );
  CREATE INDEX IF NOT EXISTS community_channels_community_idx ON community_channels(community_id,position);
  CREATE INDEX IF NOT EXISTS community_messages_channel_idx ON community_messages(channel_id,created_at);
  CREATE INDEX IF NOT EXISTS community_messages_channel_id_idx ON community_messages(channel_id,id);
  CREATE INDEX IF NOT EXISTS community_messages_sender_id_idx ON community_messages(channel_id,user_id,id);
  CREATE INDEX IF NOT EXISTS direct_messages_conversation_id_idx ON direct_messages(conversation_id,id);
  CREATE TABLE IF NOT EXISTS community_channel_reads (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    channel_id INTEGER NOT NULL REFERENCES community_channels(id) ON DELETE CASCADE,
    last_read_message_id INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(user_id,channel_id)
  );
  CREATE TABLE IF NOT EXISTS community_message_reactions (
    message_id INTEGER NOT NULL REFERENCES community_messages(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    emoji TEXT NOT NULL,
    PRIMARY KEY(message_id,user_id,emoji)
  );
  CREATE TABLE IF NOT EXISTS community_categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS community_roles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '#ffffff',
    permissions_json TEXT NOT NULL DEFAULT '{}',
    position INTEGER NOT NULL DEFAULT 0,
    mentionable INTEGER NOT NULL DEFAULT 0,
    hoisted INTEGER NOT NULL DEFAULT 0,
    icon TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS community_member_roles (
    community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id INTEGER NOT NULL REFERENCES community_roles(id) ON DELETE CASCADE,
    PRIMARY KEY(community_id,user_id,role_id)
  );
  CREATE TABLE IF NOT EXISTS community_channel_overrides (
    channel_id INTEGER NOT NULL REFERENCES community_channels(id) ON DELETE CASCADE,
    role_id INTEGER NOT NULL REFERENCES community_roles(id) ON DELETE CASCADE,
    allow_json TEXT NOT NULL DEFAULT '{}',
    deny_json TEXT NOT NULL DEFAULT '{}',
    PRIMARY KEY(channel_id,role_id)
  );
  CREATE TABLE IF NOT EXISTS community_channel_member_overrides (
    channel_id INTEGER NOT NULL REFERENCES community_channels(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    allow_json TEXT NOT NULL DEFAULT '{}',
    deny_json TEXT NOT NULL DEFAULT '{}',
    PRIMARY KEY(channel_id,user_id)
  );
  CREATE TABLE IF NOT EXISTS community_category_overrides (
    category_id INTEGER NOT NULL REFERENCES community_categories(id) ON DELETE CASCADE,
    role_id INTEGER NOT NULL REFERENCES community_roles(id) ON DELETE CASCADE,
    allow_json TEXT NOT NULL DEFAULT '{}',
    deny_json TEXT NOT NULL DEFAULT '{}',
    PRIMARY KEY(category_id,role_id)
  );
  CREATE TABLE IF NOT EXISTS community_category_member_overrides (
    category_id INTEGER NOT NULL REFERENCES community_categories(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    allow_json TEXT NOT NULL DEFAULT '{}',
    deny_json TEXT NOT NULL DEFAULT '{}',
    PRIMARY KEY(category_id,user_id)
  );
  CREATE TABLE IF NOT EXISTS community_member_kicks (
    community_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(community_id,user_id)
  );
  CREATE TABLE IF NOT EXISTS gif_favourites (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    gif_id TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT 'GIF',
    url TEXT NOT NULL,
    preview_url TEXT NOT NULL,
    width INTEGER NOT NULL DEFAULT 0,
    height INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(user_id,gif_id)
  );
  CREATE TABLE IF NOT EXISTS community_invites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    creator_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    channel_id INTEGER REFERENCES community_channels(id) ON DELETE SET NULL,
    code TEXT NOT NULL UNIQUE,
    max_uses INTEGER NOT NULL DEFAULT 0,
    uses INTEGER NOT NULL DEFAULT 0,
    expires_at TEXT NOT NULL DEFAULT '',
    temporary INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS community_bans (
    community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    moderator_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reason TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(community_id,user_id)
  );
  CREATE TABLE IF NOT EXISTS community_audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    actor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    target TEXT NOT NULL DEFAULT '',
    details TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS community_templates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    creator_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    snapshot_json TEXT NOT NULL DEFAULT '{}',
    usage_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS community_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    creator_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    location_type TEXT NOT NULL DEFAULT 'external',
    channel_id INTEGER REFERENCES community_channels(id) ON DELETE SET NULL,
    location TEXT NOT NULL DEFAULT '',
    scheduled_start TEXT NOT NULL,
    scheduled_end TEXT,
    frequency TEXT NOT NULL DEFAULT 'none',
    status TEXT NOT NULL DEFAULT 'scheduled',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS community_event_responses (
    event_id INTEGER NOT NULL REFERENCES community_events(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    response TEXT NOT NULL DEFAULT 'interested',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(event_id,user_id)
  );
  CREATE TABLE IF NOT EXISTS community_user_preferences (
    community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    settings_json TEXT NOT NULL DEFAULT '{}',
    nickname TEXT NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT '',
    PRIMARY KEY(community_id,user_id)
  );
  CREATE TABLE IF NOT EXISTS community_expressions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    creator_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    name TEXT NOT NULL,
    image_url TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(community_id,kind,name)
  );
  CREATE TABLE IF NOT EXISTS community_webhooks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    channel_id INTEGER REFERENCES community_channels(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    token TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS user_blocks (
    blocker_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    blocked_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(blocker_id,blocked_id)
  );
  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reported_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    community_id INTEGER REFERENCES communities(id) ON DELETE SET NULL,
    message_id INTEGER REFERENCES community_messages(id) ON DELETE SET NULL,
    reason TEXT NOT NULL,
    details TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'open',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS staff_community_updates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    delivered_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS announcement_follows (
    source_channel_id INTEGER NOT NULL REFERENCES community_channels(id) ON DELETE CASCADE,
    target_channel_id INTEGER NOT NULL UNIQUE REFERENCES community_channels(id) ON DELETE CASCADE,
    creator_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(source_channel_id,target_channel_id)
  );
  CREATE TABLE IF NOT EXISTS announcement_deliveries (
    source_message_id INTEGER NOT NULL REFERENCES community_messages(id) ON DELETE CASCADE,
    target_message_id INTEGER NOT NULL UNIQUE REFERENCES community_messages(id) ON DELETE CASCADE,
    target_channel_id INTEGER NOT NULL REFERENCES community_channels(id) ON DELETE CASCADE,
    PRIMARY KEY(source_message_id,target_channel_id)
  );
  CREATE TABLE IF NOT EXISTS discovery_applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    applicant_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    community_type TEXT NOT NULL,
    description TEXT NOT NULL,
    primary_language TEXT NOT NULL DEFAULT 'English',
    tags_json TEXT NOT NULL DEFAULT '[]',
    accepted_terms INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending',
    staff_note TEXT NOT NULL DEFAULT '',
    reviewer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TEXT
  );
  CREATE TABLE IF NOT EXISTS user_moderation (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'active',
    restrictions_json TEXT NOT NULL DEFAULT '{}',
    reason TEXT NOT NULL DEFAULT '',
    expires_at TEXT,
    moderator_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`)
 db.exec(`INSERT OR IGNORE INTO community_channel_reads(user_id,channel_id,last_read_message_id)
  SELECT member.user_id,channel.id,COALESCE(MAX(message.id),0)
  FROM community_members member
  JOIN community_channels channel ON channel.community_id=member.community_id
  LEFT JOIN community_messages message ON message.channel_id=channel.id
  GROUP BY member.user_id,channel.id`)
 const communityReadColumns=new Set(db.prepare('PRAGMA table_info(community_channel_reads)').all().map(column=>column.name))
 if(!communityReadColumns.has('manual_unread'))db.exec('ALTER TABLE community_channel_reads ADD COLUMN manual_unread INTEGER NOT NULL DEFAULT 0')
 const userColumns=new Set(db.prepare('PRAGMA table_info(users)').all().map(column=>column.name))
 if(!userColumns.has('deleted_at'))db.exec("ALTER TABLE users ADD COLUMN deleted_at TEXT");
 if(!db.prepare('PRAGMA table_info(user_moderation)').all().some(column=>column.name==='banned_at')){
   db.exec("ALTER TABLE user_moderation ADD COLUMN banned_at TEXT; UPDATE user_moderation SET banned_at=updated_at WHERE status='banned'");
 }
 if(!userColumns.has('status'))db.exec("ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'online'")
 if(!userColumns.has('custom_status'))db.exec("ALTER TABLE users ADD COLUMN custom_status TEXT NOT NULL DEFAULT ''")
 if(!userColumns.has('pronouns'))db.exec("ALTER TABLE users ADD COLUMN pronouns TEXT NOT NULL DEFAULT ''")
 if(!userColumns.has('theme'))db.exec("ALTER TABLE users ADD COLUMN theme TEXT NOT NULL DEFAULT 'dark'")
 if(!userColumns.has('public_id'))db.exec("ALTER TABLE users ADD COLUMN public_id TEXT")
 if(!userColumns.has('avatar_url'))db.exec("ALTER TABLE users ADD COLUMN avatar_url TEXT NOT NULL DEFAULT ''")
 if(!userColumns.has('settings_json'))db.exec("ALTER TABLE users ADD COLUMN settings_json TEXT NOT NULL DEFAULT '{}'")
 if(!userColumns.has('totp_secret'))db.exec("ALTER TABLE users ADD COLUMN totp_secret TEXT NOT NULL DEFAULT ''")
 if(!userColumns.has('totp_enabled'))db.exec('ALTER TABLE users ADD COLUMN totp_enabled INTEGER NOT NULL DEFAULT 0')
 if(!userColumns.has('disabled'))db.exec('ALTER TABLE users ADD COLUMN disabled INTEGER NOT NULL DEFAULT 0')
 if(!userColumns.has('badges_json'))db.exec("ALTER TABLE users ADD COLUMN badges_json TEXT NOT NULL DEFAULT '[]'")
 db.exec('CREATE UNIQUE INDEX IF NOT EXISTS users_public_id_idx ON users(public_id)')
 const noteColumns=new Set(db.prepare('PRAGMA table_info(personal_notes)').all().map(column=>column.name))
 if(!noteColumns.has('image_url'))db.exec("ALTER TABLE personal_notes ADD COLUMN image_url TEXT NOT NULL DEFAULT ''")
 if(!noteColumns.has('image_expires_at'))db.exec("ALTER TABLE personal_notes ADD COLUMN image_expires_at TEXT NOT NULL DEFAULT ''")
 if(!noteColumns.has('reactions_json'))db.exec("ALTER TABLE personal_notes ADD COLUMN reactions_json TEXT NOT NULL DEFAULT '[]'")
 if(!noteColumns.has('bookmarked'))db.exec('ALTER TABLE personal_notes ADD COLUMN bookmarked INTEGER NOT NULL DEFAULT 0')
 if(!noteColumns.has('unread'))db.exec('ALTER TABLE personal_notes ADD COLUMN unread INTEGER NOT NULL DEFAULT 0')
 if(!noteColumns.has('content_updated_at')){
   db.exec("ALTER TABLE personal_notes ADD COLUMN content_updated_at TEXT NOT NULL DEFAULT ''")
   db.exec("UPDATE personal_notes SET content_updated_at=created_at WHERE content_updated_at='' OR content_updated_at IS NULL")
 }
 const communityColumns=new Set(db.prepare('PRAGMA table_info(communities)').all().map(column=>column.name))
 if(!communityColumns.has('settings_json'))db.exec("ALTER TABLE communities ADD COLUMN settings_json TEXT NOT NULL DEFAULT '{}'")
 if(!communityColumns.has('description'))db.exec("ALTER TABLE communities ADD COLUMN description TEXT NOT NULL DEFAULT ''")
 if(!communityColumns.has('banner_url'))db.exec("ALTER TABLE communities ADD COLUMN banner_url TEXT NOT NULL DEFAULT ''")
 if(!communityColumns.has('invite_background_url'))db.exec("ALTER TABLE communities ADD COLUMN invite_background_url TEXT NOT NULL DEFAULT ''")
 if(!communityColumns.has('verified'))db.exec('ALTER TABLE communities ADD COLUMN verified INTEGER NOT NULL DEFAULT 0')
 const communityMemberColumns=new Set(db.prepare('PRAGMA table_info(community_members)').all().map(column=>column.name))
 if(!communityMemberColumns.has('timeout_until'))db.exec("ALTER TABLE community_members ADD COLUMN timeout_until TEXT NOT NULL DEFAULT ''")
 const channelColumns=new Set(db.prepare('PRAGMA table_info(community_channels)').all().map(column=>column.name))
 if(!channelColumns.has('public_id'))db.exec("ALTER TABLE community_channels ADD COLUMN public_id TEXT NOT NULL DEFAULT ''")
 if(!db.prepare('PRAGMA table_info(community_categories)').all().some(column=>column.name==='parent_id'))db.exec('ALTER TABLE community_categories ADD COLUMN parent_id INTEGER REFERENCES community_categories(id) ON DELETE SET NULL')
 // Place among the channels of the category around it; empty means after them.
 if(!db.prepare('PRAGMA table_info(community_categories)').all().some(column=>column.name==='inner_position'))db.exec('ALTER TABLE community_categories ADD COLUMN inner_position REAL')
 if(!channelColumns.has('category_id'))db.exec('ALTER TABLE community_channels ADD COLUMN category_id INTEGER REFERENCES community_categories(id) ON DELETE SET NULL')
 if(!channelColumns.has('topic'))db.exec("ALTER TABLE community_channels ADD COLUMN topic TEXT NOT NULL DEFAULT ''")
 if(!channelColumns.has('slowmode'))db.exec('ALTER TABLE community_channels ADD COLUMN slowmode INTEGER NOT NULL DEFAULT 0')
 if(!channelColumns.has('mature'))db.exec('ALTER TABLE community_channels ADD COLUMN mature INTEGER NOT NULL DEFAULT 0')
 if(!channelColumns.has('link_url'))db.exec("ALTER TABLE community_channels ADD COLUMN link_url TEXT NOT NULL DEFAULT ''")
 if(!channelColumns.has('voice_user_limit'))db.exec('ALTER TABLE community_channels ADD COLUMN voice_user_limit INTEGER NOT NULL DEFAULT 0')
 if(!channelColumns.has('voice_bitrate'))db.exec('ALTER TABLE community_channels ADD COLUMN voice_bitrate INTEGER NOT NULL DEFAULT 96')
 if(!db.pragma('table_info(community_roles)').some(column=>column.name==='icon'))db.exec("ALTER TABLE community_roles ADD COLUMN icon TEXT NOT NULL DEFAULT ''")
 if(!channelColumns.has('icon_url'))db.exec("ALTER TABLE community_channels ADD COLUMN icon_url TEXT NOT NULL DEFAULT ''")
 if(!channelColumns.has('announcement'))db.exec('ALTER TABLE community_channels ADD COLUMN announcement INTEGER NOT NULL DEFAULT 0')
 // Stage channels are voice channels with stage=1; media channels are forums with media=1.
 if(!channelColumns.has('stage'))db.exec('ALTER TABLE community_channels ADD COLUMN stage INTEGER NOT NULL DEFAULT 0')
 if(!channelColumns.has('media'))db.exec('ALTER TABLE community_channels ADD COLUMN media INTEGER NOT NULL DEFAULT 0')
 for(const channel of db.prepare("SELECT id FROM community_channels WHERE public_id='' OR public_id IS NULL").all())db.prepare('UPDATE community_channels SET public_id=? WHERE id=?').run(uniquePublicId('community_channels'),channel.id)
 db.exec('CREATE UNIQUE INDEX IF NOT EXISTS community_channels_public_id_idx ON community_channels(public_id)')
 const communityMessageColumns=new Set(db.prepare('PRAGMA table_info(community_messages)').all().map(column=>column.name))
 if(!communityMessageColumns.has('embeds_json'))db.exec("ALTER TABLE community_messages ADD COLUMN embeds_json TEXT NOT NULL DEFAULT '[]'")
 if(!communityMessageColumns.has('pinned'))db.exec('ALTER TABLE community_messages ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0')
 if(!communityMessageColumns.has('image_url'))db.exec("ALTER TABLE community_messages ADD COLUMN image_url TEXT NOT NULL DEFAULT ''")
 if(!communityMessageColumns.has('image_expires_at'))db.exec("ALTER TABLE community_messages ADD COLUMN image_expires_at TEXT NOT NULL DEFAULT ''")
 if(!communityMessageColumns.has('suppress_embeds'))db.exec('ALTER TABLE community_messages ADD COLUMN suppress_embeds INTEGER NOT NULL DEFAULT 0')
 if(!communityMessageColumns.has('published_at'))db.exec("ALTER TABLE community_messages ADD COLUMN published_at TEXT NOT NULL DEFAULT ''")
 if(!communityMessageColumns.has('announcement_source_id'))db.exec('ALTER TABLE community_messages ADD COLUMN announcement_source_id INTEGER')
 if(!communityMessageColumns.has('reply_to_id'))db.exec('ALTER TABLE community_messages ADD COLUMN reply_to_id INTEGER')
 if(!communityMessageColumns.has('reply_ping'))db.exec('ALTER TABLE community_messages ADD COLUMN reply_ping INTEGER NOT NULL DEFAULT 0')
 if(!communityMessageColumns.has('forwarded_from_id'))db.exec('ALTER TABLE community_messages ADD COLUMN forwarded_from_id INTEGER')
 if(!communityMessageColumns.has('forwarded_author'))db.exec("ALTER TABLE community_messages ADD COLUMN forwarded_author TEXT NOT NULL DEFAULT ''")
 if(!communityMessageColumns.has('interaction_user_id'))db.exec('ALTER TABLE community_messages ADD COLUMN interaction_user_id INTEGER')
 if(!communityMessageColumns.has('interaction_name'))db.exec("ALTER TABLE community_messages ADD COLUMN interaction_name TEXT NOT NULL DEFAULT ''")
 if(!communityMessageColumns.has('system_json'))db.exec("ALTER TABLE community_messages ADD COLUMN system_json TEXT NOT NULL DEFAULT ''")
 // Bot message components (buttons, selects) and the resolved allowed_mentions targets ('' = default mention rules).
 addWebhookMessageColumns(db)
 if(!communityMessageColumns.has('components_json'))db.exec("ALTER TABLE community_messages ADD COLUMN components_json TEXT NOT NULL DEFAULT '[]'")
 if(!communityMessageColumns.has('allowed_mentions_json'))db.exec("ALTER TABLE community_messages ADD COLUMN allowed_mentions_json TEXT NOT NULL DEFAULT ''")
 db.prepare("UPDATE community_messages SET image_expires_at=datetime(created_at,'+7 days') WHERE image_url<>'' AND image_expires_at=''").run()
 db.prepare("UPDATE personal_notes SET image_expires_at=datetime(created_at,'+7 days') WHERE image_url<>'' AND image_expires_at=''").run()
 if(!communityMessageColumns.has('attachments_json'))db.exec("ALTER TABLE community_messages ADD COLUMN attachments_json TEXT NOT NULL DEFAULT '[]'")
 const directMessageColumns=new Set(db.prepare('PRAGMA table_info(direct_messages)').all().map(column=>column.name))
 if(!directMessageColumns.has('attachments_json'))db.exec("ALTER TABLE direct_messages ADD COLUMN attachments_json TEXT NOT NULL DEFAULT '[]'")
 if(!directMessageColumns.has('client_message_id'))db.exec("ALTER TABLE direct_messages ADD COLUMN client_message_id TEXT NOT NULL DEFAULT ''");
 db.exec("CREATE UNIQUE INDEX IF NOT EXISTS direct_message_client_id ON direct_messages(conversation_id,user_id,client_message_id) WHERE client_message_id<>''");
 if(!directMessageColumns.has('image_expires_at'))db.exec("ALTER TABLE direct_messages ADD COLUMN image_expires_at TEXT NOT NULL DEFAULT ''")
 if(!directMessageColumns.has('suppress_embeds'))db.exec('ALTER TABLE direct_messages ADD COLUMN suppress_embeds INTEGER NOT NULL DEFAULT 0')
 if(!directMessageColumns.has('reply_to_id'))db.exec('ALTER TABLE direct_messages ADD COLUMN reply_to_id INTEGER')
 if(!directMessageColumns.has('reply_ping'))db.exec('ALTER TABLE direct_messages ADD COLUMN reply_ping INTEGER NOT NULL DEFAULT 0')
 if(!directMessageColumns.has('forwarded_from_id'))db.exec('ALTER TABLE direct_messages ADD COLUMN forwarded_from_id INTEGER')
 if(!directMessageColumns.has('forwarded_author'))db.exec("ALTER TABLE direct_messages ADD COLUMN forwarded_author TEXT NOT NULL DEFAULT ''")
 // Bots can send embeds and components in DMs.
 if(!directMessageColumns.has('embeds_json'))db.exec("ALTER TABLE direct_messages ADD COLUMN embeds_json TEXT NOT NULL DEFAULT '[]'")
 if(!directMessageColumns.has('components_json'))db.exec("ALTER TABLE direct_messages ADD COLUMN components_json TEXT NOT NULL DEFAULT '[]'")
 if(!directMessageColumns.has('allowed_mentions_json'))db.exec("ALTER TABLE direct_messages ADD COLUMN allowed_mentions_json TEXT NOT NULL DEFAULT ''")
 if(!directMessageColumns.has('thinking'))db.exec('ALTER TABLE direct_messages ADD COLUMN thinking INTEGER NOT NULL DEFAULT 0')
 if(!directMessageColumns.has('pin_target_id'))db.exec('ALTER TABLE direct_messages ADD COLUMN pin_target_id INTEGER')
 // Per-community profile pictures and banners (used by bots through PATCH /api/v1/communities/{id}/members/@me).
 const communityPreferenceColumns=new Set(db.prepare('PRAGMA table_info(community_user_preferences)').all().map(column=>column.name))
 if(!communityPreferenceColumns.has('avatar_url'))db.exec("ALTER TABLE community_user_preferences ADD COLUMN avatar_url TEXT NOT NULL DEFAULT ''")
 if(!communityPreferenceColumns.has('banner_url'))db.exec("ALTER TABLE community_user_preferences ADD COLUMN banner_url TEXT NOT NULL DEFAULT ''")
 const personalNoteColumns=new Set(db.prepare('PRAGMA table_info(personal_notes)').all().map(column=>column.name))
 if(!personalNoteColumns.has('reply_to_id'))db.exec('ALTER TABLE personal_notes ADD COLUMN reply_to_id INTEGER')
 if(!personalNoteColumns.has('forwarded_from_id'))db.exec('ALTER TABLE personal_notes ADD COLUMN forwarded_from_id INTEGER')
 if(!personalNoteColumns.has('forwarded_author'))db.exec("ALTER TABLE personal_notes ADD COLUMN forwarded_author TEXT NOT NULL DEFAULT ''")
 for(const table of ['direct_messages','personal_notes']){
   if(!db.prepare(`PRAGMA table_info(${table})`).all().some(column=>column.name==='forwarded_user_id')){
     db.exec(`ALTER TABLE ${table} ADD COLUMN forwarded_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL`);
   }
 }
 const reportColumns=new Set(db.prepare('PRAGMA table_info(reports)').all().map(column=>column.name))
 if(!reportColumns.has('event_id'))db.exec('ALTER TABLE reports ADD COLUMN event_id INTEGER REFERENCES community_events(id) ON DELETE SET NULL')
 db.prepare("UPDATE direct_messages SET image_expires_at=datetime(created_at,'+7 days') WHERE image_url<>'' AND image_expires_at=''").run()
 const clearGifExpiries=table=>db.prepare(`UPDATE ${table} SET image_expires_at='' WHERE image_url<>'' AND (lower(image_url) LIKE '%.gif%' OR lower(image_url) LIKE '%klipy.com%' OR lower(image_url) LIKE '%giphy.com%' OR lower(image_url) LIKE '%tenor.com%')`).run()
 clearGifExpiries('community_messages')
 clearGifExpiries('direct_messages')
 clearGifExpiries('personal_notes')
 const directConversationColumns=new Set(db.prepare('PRAGMA table_info(direct_conversations)').all().map(column=>column.name))
 if(!directConversationColumns.has('avatar_url'))db.exec("ALTER TABLE direct_conversations ADD COLUMN avatar_url TEXT NOT NULL DEFAULT ''")
 if(!directConversationColumns.has('is_group')){
   db.exec('ALTER TABLE direct_conversations ADD COLUMN is_group INTEGER NOT NULL DEFAULT 0')
   db.prepare('UPDATE direct_conversations SET is_group=1 WHERE (SELECT COUNT(*) FROM direct_conversation_members WHERE conversation_id=direct_conversations.id)>2 OR name<>? OR avatar_url<>?').run('','')
 }
 const discoveryApplicationColumns=new Set(db.prepare('PRAGMA table_info(discovery_applications)').all().map(column=>column.name))
 if(!discoveryApplicationColumns.has('primary_language'))db.exec("ALTER TABLE discovery_applications ADD COLUMN primary_language TEXT NOT NULL DEFAULT 'English'")
 if(!discoveryApplicationColumns.has('tags_json'))db.exec("ALTER TABLE discovery_applications ADD COLUMN tags_json TEXT NOT NULL DEFAULT '[]'")
 db.exec("CREATE TABLE IF NOT EXISTS community_forum_preferences (post_id INTEGER NOT NULL REFERENCES community_forum_posts(id) ON DELETE CASCADE,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,muted INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(post_id,user_id))")
 for(const table of ['community_forum_posts','community_forum_replies'])if(!db.prepare('PRAGMA table_info('+table+')').all().some(column=>column.name==='image_url'))db.exec('ALTER TABLE '+table+" ADD COLUMN image_url TEXT NOT NULL DEFAULT ''")
 db.exec("CREATE TABLE IF NOT EXISTS community_forum_reply_reactions(reply_id INTEGER NOT NULL REFERENCES community_forum_replies(id) ON DELETE CASCADE,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,emoji TEXT NOT NULL,PRIMARY KEY(reply_id,user_id,emoji))")
 for(const [column,definition] of [['pinned','INTEGER NOT NULL DEFAULT 0'],['reply_to_id','INTEGER REFERENCES community_forum_replies(id) ON DELETE SET NULL']])if(!db.prepare('PRAGMA table_info(community_forum_replies)').all().some(item=>item.name===column))db.exec('ALTER TABLE community_forum_replies ADD COLUMN '+column+' '+definition)
 for(const table of ['community_forum_posts','community_forum_replies'])if(!db.prepare('PRAGMA table_info('+table+')').all().some(column=>column.name==='suppress_embeds'))db.exec('ALTER TABLE '+table+' ADD COLUMN suppress_embeds INTEGER NOT NULL DEFAULT 0')
 if(!db.prepare('PRAGMA table_info(community_forum_replies)').all().some(column=>column.name==='updated_at'))db.exec("ALTER TABLE community_forum_replies ADD COLUMN updated_at TEXT NOT NULL DEFAULT ''")
 for(const table of ['community_forum_posts','community_forum_replies'])if(!db.prepare('PRAGMA table_info('+table+')').all().some(column=>column.name==='content_updated_at'))db.exec('ALTER TABLE '+table+" ADD COLUMN content_updated_at TEXT NOT NULL DEFAULT ''")
 installForumUnread(db);
 const forumSettingsColumns=new Set(db.prepare('PRAGMA table_info(community_forum_settings)').all().map(column=>column.name))
 if(!forumSettingsColumns.has('default_reaction'))db.exec("ALTER TABLE community_forum_settings ADD COLUMN default_reaction TEXT NOT NULL DEFAULT ''")
 if(!forumSettingsColumns.has('post_slowmode'))db.exec('ALTER TABLE community_forum_settings ADD COLUMN post_slowmode INTEGER NOT NULL DEFAULT 0')
 if(!forumSettingsColumns.has('message_slowmode'))db.exec('ALTER TABLE community_forum_settings ADD COLUMN message_slowmode INTEGER NOT NULL DEFAULT 0')
 const communityEventColumns=new Set(db.prepare('PRAGMA table_info(community_events)').all().map(column=>column.name))
 if(!communityEventColumns.has('frequency'))db.exec("ALTER TABLE community_events ADD COLUMN frequency TEXT NOT NULL DEFAULT 'none'")
 const defaultRolePermissions={moderateMembers:false,viewChannel:true,viewMembers:true,sendMessages:true,createForumPosts:true,sendForumMessages:true,manageForumPosts:false,forwardMessages:true,embedLinks:true,attachFiles:true,readHistory:true,useExternalEmoji:true,addReactions:true,connect:true,speak:true,stream:true,useVoiceActivity:true,createInvites:true,createEvents:false,manageEvents:false,createPolls:false,changeNickname:true,mentionEveryone:false,mentionRoles:false}
 db.exec("CREATE TABLE IF NOT EXISTS schema_migrations(name TEXT PRIMARY KEY,applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)")
 db.prepare("UPDATE community_roles SET color='#ffffff' WHERE lower(color)='#99a0aa'").run()
 for(const role of db.prepare('SELECT id,permissions_json AS permissionsJson FROM community_roles').all()){
   const permissions=JSON.parse(role.permissionsJson||'{}')
   if(permissions.forwardMessages===undefined){permissions.forwardMessages=true;db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run(JSON.stringify(permissions),role.id)}
   if(permissions.createEvents===undefined){permissions.createEvents=false;db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run(JSON.stringify(permissions),role.id)}
   if(permissions.manageEvents===undefined){permissions.manageEvents=false;db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run(JSON.stringify(permissions),role.id)}
   if(permissions.createForumPosts===undefined){permissions.createForumPosts=permissions.sendMessages!==false;db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run(JSON.stringify(permissions),role.id)}
   if(permissions.sendForumMessages===undefined){permissions.sendForumMessages=permissions.sendMessages!==false;db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run(JSON.stringify(permissions),role.id)}
   if(permissions.manageForumPosts===undefined){permissions.manageForumPosts=Boolean(permissions.manageMessages);db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run(JSON.stringify(permissions),role.id)}
   if(permissions.mentionRoles===undefined&&permissions.mentionEveryone!==undefined){permissions.mentionRoles=Boolean(permissions.mentionEveryone);db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run(JSON.stringify(permissions),role.id)}
 }
 if(!db.prepare('SELECT 1 FROM schema_migrations WHERE name=?').get('events-default-deny-v1'))db.transaction(()=>{
   const updateRole=db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?')
   for(const role of db.prepare('SELECT id,permissions_json AS permissionsJson FROM community_roles').all()){
     const permissions=JSON.parse(role.permissionsJson||'{}')
     permissions.createEvents=false
     updateRole.run(JSON.stringify(permissions),role.id)
   }
   db.prepare('INSERT INTO schema_migrations(name) VALUES(?)').run('events-default-deny-v1')
 })()
 for(const community of db.prepare('SELECT id FROM communities').all())db.transaction(()=>{
   const baseRoles=db.prepare("SELECT id FROM community_roles WHERE community_id=? AND name='@everyone' ORDER BY id").all(community.id)
   if(baseRoles.length>1){
     const keep=baseRoles[0].id
     for(const duplicate of baseRoles.slice(1)){
       db.prepare('INSERT OR IGNORE INTO community_member_roles(community_id,user_id,role_id) SELECT community_id,user_id,? FROM community_member_roles WHERE role_id=?').run(keep,duplicate.id)
       db.prepare('DELETE FROM community_roles WHERE id=?').run(duplicate.id)
     }
   }
   let everyone=db.prepare("SELECT id FROM community_roles WHERE community_id=? AND name='@everyone' ORDER BY id LIMIT 1").get(community.id)
   if(!everyone){const result=db.prepare("INSERT INTO community_roles(community_id,name,color,permissions_json,position) VALUES(?,'@everyone','',?,0)").run(community.id,JSON.stringify(defaultRolePermissions));everyone={id:Number(result.lastInsertRowid)}}
   db.prepare('INSERT OR IGNORE INTO community_member_roles(community_id,user_id,role_id) SELECT community_id,user_id,? FROM community_members WHERE community_id=?').run(everyone.id,community.id)
   if(!db.prepare('SELECT 1 FROM community_categories WHERE community_id=?').get(community.id)){
     const textId=Number(db.prepare("INSERT INTO community_categories(community_id,name,position) VALUES(?,'Text Channels',0)").run(community.id).lastInsertRowid)
     const voiceId=Number(db.prepare("INSERT INTO community_categories(community_id,name,position) VALUES(?,'Voice Channels',1)").run(community.id).lastInsertRowid)
     db.prepare("UPDATE community_channels SET category_id=CASE kind WHEN 'voice' THEN ? ELSE ? END WHERE community_id=?").run(voiceId,textId,community.id)
   }
 })()

 db.prepare("UPDATE community_roles SET color='' WHERE name='@everyone' AND color<>''").run()
 installDefaultAvatars(db)
 return {defaultRolePermissions};
}
