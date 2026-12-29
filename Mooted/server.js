import {THEMES_ENABLED, PROFILE_THEMES_ENABLED, PROFILE_DECORATIONS_ENABLED, PROFILE_BANNERS_ENABLED, CHANNEL_ICONS_ENABLED} from './src/features.js';
import {addWebhookMessageColumns} from './src/webhook-messages.js'
import {registerEmojiFavourites} from './src/emoji-favourites-api.js';
import {registerPolls} from './src/polls-api.js';
import {createStageStore,registerStages} from './src/stage-api.js';
import {registerMessageSearch} from './src/message-search-api.js';
import {findMessageMatches,parseMessageSearch} from './src/message-search.js';
import {installVideoRetention,videoExpiry} from './src/video-retention.js';
import {installForumUnread} from './src/forum-unread.js';
import {installMemberReadStart} from './src/member-read-start.js';
import {installUsernameReservations} from './src/username-reservations.js';
import {dmReactionsForMessages} from './src/dm-history.js';
import {registerStatus} from './status/server.mjs';
import {createDmCalls,registerDmCalls} from './src/dm-calls.js';
import {createVoiceModerationStore,effectiveVoiceState,registerVoiceModeration} from './src/voice-moderation.js';
import {securityEvent,addressPrefix} from './src/security-log.js';
import {effectiveModeration,expireRestrictions} from './src/moderation-state.js';
import {browserSessionVault} from './src/browser-session-vault.js';
import {installMobilePush} from './src/mobile-push.js';
import {installApiIngressLimits,installApiSessionProtection,clientKey} from './src/api-protection.js';
import {createRefusalGuard,ownAddress} from './src/refusal-guard.js';
import {weakPassword,weakPasswordMessage} from './src/password-rules.js';
import {installAccountVerification} from './src/account-verification.js';
import {eraseAccountData,purgeErasedMedia,sendAccountData} from './src/account-data.js';
import {installMessageSoundEvents} from './src/message-sound-events.js';
import {chatSnapshotResponse} from './src/chat-snapshot-server.js';
import {botUsername} from './src/bot-usernames.js';
import {offensiveName,offensiveNameMessage} from './src/name-filter.js';
import {registerServerFolders} from './src/server-folders-api.js';
import {GAMES as ACTIVITY_GAMES} from './src/activities/games.js';
import {registerDmFolders} from './src/dm-folders-api.js';
import {createVoiceActivityStore} from './src/activities/voice-activity-store.js';
import {createChessRatings} from './src/chess-ratings.js';
import {createChessGames,mountChessGames} from './src/chess-games.js';
import {createChessOnline,mountChessOnline} from './src/chess-online.js';
import {ONLINE_PLAY} from './src/activities/chess-options.js';
import {installEmailVerification,sendAccountEmail} from './src/email-verification.js';
import {plusStoreUrl,registerKofiPlus} from './src/kofi-plus.js';
import {registerReports} from './src/reports-api.js';
import {createVoiceRelay,voiceConfiguration} from './src/voice-config.js';
import {publicOrigin,installSecurityHeaders,validRequestOrigin,installRequestEncodingProtection,installProductionAssetProtection} from './src/production-security.js';
import compression from 'compression';
import {optimiseUploadedFile} from './src/media-optimisation.js';
import {VOICE_MESSAGE_TYPES,isVoiceUpload,validVoiceHeader} from './src/voice-message-format.js';
import {registerMessageRequests} from './scripts/message-requests.mjs';
import {registerPersonalNotes} from './src/personal-notes.js';
import {registerAppDiscovery} from './src/app-discovery.js';
import {listedCreator} from './src/app-links.js';
import {registerThemeGallery} from './src/theme-gallery.js';
import {websitePreview,remoteImage} from './scripts/website-preview.mjs';
import {registerMemberModView} from './scripts/member-mod-view.mjs';
import {botOwnRole,BOT_OWN_ROLE_ERROR} from './src/bot-own-role.js';
import {registerStickers} from './src/stickers-api.js';
import {STICKER_LIMIT,stickerFileName} from './src/stickers.js';
import {CHAT_MEDIA_TYPES,chatMediaType,mediaLimitMB} from './src/chat-media.js';
import {hasMp3Frame} from './src/mp3-upload.js';
import {validRoleColour} from './src/role-colour.js';
import {visibleCategories} from './src/category-visibility.js';
import {arrangeCategory,copyCategoryPermissions,keepInnerPlaces,nestingProblem} from './src/category-tree.js';
import {installPresenceTimers,setPresenceTimer,expirePresenceTimers,presenceDurations} from './src/presence-timers.js';
import {normaliseBadgePreferences} from './src/badge-preferences.js';
import {plusLimits,BILLING_GIFT_DAYS,BOT_MESSAGE_LENGTH} from './src/plus-perks.js';
import {usersBlocked,dmBlocked} from './src/block-policy.js';
import {refreshAvatarAccent,followsAvatar,defaultAvatarAccents} from './src/avatar-accent.js';
import {installDefaultAvatars,defaultAvatarUrl} from './src/default-avatars.js';
import {installStaffAudit,registerStaffDashboard} from './src/staff-dashboard-api.js';
import {registerStaffTools} from './src/staff-tools-api.js';
import {registerStaffStatistics} from './src/staff-statistics-api.js';
import {registerMemberOverrides} from './src/member-overrides-api.js'
import {registerDesktopReleases} from './src/desktop-releases-api.js';
import {installCaseFiles} from './src/case-files.js';
import {registerSupport} from './src/support-api.js';
import {registerBugs} from './src/bugs-api.js';
import {registerModeratorApplications} from './src/moderator-api.js';
import {registerRichPresence} from './src/rich-presence-api.js';
import {registerPrune,trackLastSeen} from './src/prune-api.js';
import {registerBotVerification} from './src/bot-verification.js';
import {installBotInactivity} from './src/bot-inactivity.js';
import {readEmbeds} from './src/message-embeds.js';
import {readComponents} from './src/message-components.js';
import {welcomeText,randomWelcomeIndex,welcomeEnabled} from './src/welcome-messages.js';
import {normaliseDecorations,decorationsError} from './src/decorations.js';
import {OFFLINE_MEMBERS_LIMIT} from './src/row-window.js';
import {defaultProfileTheme,normaliseProfileTheme,validProfileTheme,validColourTheme,cleanColourTheme,matchingColourPreset} from './src/colour-themes.js';
import {registerOAuthRoutes} from './src/oauth-api.js';
import {registerGitHubConnections} from './src/github-connections-api.js';
import {registerProfileWidgets} from './src/profile-widgets-api.js';
import {givenBadges,staffBadgeForShow} from './src/badge-preferences.js';
import {registerIgdb} from './src/igdb-api.js';
import {registerProfileBlog} from './src/profile-blog-api.js';
import {normaliseProfileTabs} from './src/profile-tabs.js';
import {registerTwitchConnections} from './src/twitch-connections-api.js';
import {registerWebsiteConnections} from './src/website-connections-api.js';
import {registerBotRoutes} from './src/bot-api.js';
import {MOOTED_PERMISSIONS} from './src/bot-permissions.js';
import {registerDeveloperRoutes} from './src/developer-api.js';
import {installBackupCodes} from './src/two-factor-recovery.js';
import {installOfficialAccount,OFFICIAL_LEVEL} from './src/official-account.js';
import {installPasskeys,registerPasskeys} from './src/passkeys.js';
import {passwords,passwordQueueFull,sendPasswordBusy} from './src/password-hashing.js';
import express from 'express'
import cookieParser from 'cookie-parser'
import Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
import {WebSocketServer} from 'ws'
import multer from 'multer'
import QRCode from 'qrcode'
import sharp from 'sharp'
import {isMootedAdmin,hasStaffAccess,configureAdminAccounts,configureStaffAccounts,configureBackupOwner} from './src/admin-access.js'
import {registerDataBackup} from './src/data-backup.js'
import {installHomeServer} from './src/home-server.js'
import {liveInvalidationMiddleware} from './scripts/live-invalidation.js'

try{process.loadEnvFile?.()}catch{}
if(process.env.NODE_ENV==='production'||process.env.MOOTED_ADMIN_IDS!==undefined)configureAdminAccounts(process.env.MOOTED_ADMIN_IDS)
configureBackupOwner(process.env.MOOTED_BACKUP_OWNER_ID)
// The only way to become staff. Names are case sensitive on Linux, so the usual capitals work as well.
const staffList=process.env.MOOTED_PURPLE||process.env.Mooted_Purple||'',badStaffIds=configureStaffAccounts(staffList)
if(badStaffIds.length)console.warn(`MOOTED_PURPLE has ${badStaffIds.length} entr${badStaffIds.length===1?'y that is not an account ID and was':'ies that are not account IDs and were'} ignored.`)

const root=path.dirname(fileURLToPath(import.meta.url))
const dataDir=path.resolve(process.env.MOOTED_DATA_DIR||path.join(root,'data'))
fs.mkdirSync(dataDir,{recursive:true})
const uploadDir=path.join(dataDir,'uploads')
fs.mkdirSync(uploadDir,{recursive:true})
const noteUploadDir=path.join(dataDir,'note-uploads')
fs.mkdirSync(noteUploadDir,{recursive:true})
const communityUploadDir=path.join(dataDir,'community-uploads')
fs.mkdirSync(communityUploadDir,{recursive:true})
const db=new Database(path.join(dataDir,'mooted.db'))
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')
db.pragma('secure_delete = ON')
const numericPublicId=()=>String(crypto.randomInt(10000000000000,99999999999999))
const uniquePublicId=table=>{let value;do value=numericPublicId();while(db.prepare(`SELECT 1 FROM ${table} WHERE public_id=?`).get(value));return value}
const inviteCode=(length=7)=>{const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',bytes=crypto.randomBytes(length);return [...bytes].map(byte=>alphabet[byte%alphabet.length]).join('')}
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
for(const row of db.prepare('SELECT id,avatar_url FROM users').all()){const file=row.avatar_url?.startsWith('/uploads/')?storedMediaPath(uploadDir,row.avatar_url):undefined;try{await refreshAvatarAccent(db,row.id,file)}catch{}}

const app=express()
const port=Number(process.env.PORT||4173)
const production=process.env.NODE_ENV==='production'
const serverHost=process.env.MOOTED_HOST||(process.env.MOOTED_LAN==='1'?'0.0.0.0':'127.0.0.1')
const authEmailEnabled=production||!['127.0.0.1','localhost','::1'].includes(serverHost)
// Without this list nobody is staff, so say how to fill it.
if(!staffList)console.log('Nobody can open the staff dashboard. Set MOOTED_PURPLE in .env to your account ID (node scripts/admin-account-id.mjs YOUR_EMAIL prints it).')
const siteOrigin=publicOrigin(production,process.env.PUBLIC_ORIGIN)
voiceConfiguration(process.env,0) // Validate relay configuration before accepting requests.
const voiceRelay=createVoiceRelay(process.env)
// Trust only a configured proxy, never arbitrary forwarded client headers.
if(process.env.TRUST_PROXY)app.set('trust proxy',process.env.TRUST_PROXY.split(',').map(value=>value.trim()))
installSecurityHeaders(app,production)
installApiIngressLimits(app,{addressOf:ownAddress,accountOf:req=>{const token=/(?:^|;\s*)mooted_session=([^;]+)/.exec(String(req.headers.cookie||''))?.[1];return token?db.prepare('SELECT user_id FROM sessions WHERE token_hash=? AND expires_at>?').get(tokenHash(token),new Date().toISOString())?.user_id:null}})
const cookieName='mooted_session'
const sessionDays=30

app.disable('x-powered-by')
installRequestEncodingProtection(app)
installProductionAssetProtection(app,production)
// Bot API bodies are larger (embeds, components, an avatar as a data URI), so they are read in registerBotRoutes only
// after the bot token has been checked: an anonymous request to /api/v1 is answered without buffering or parsing its body.
const sessionJson=express.json({limit:'32kb',inflate:false})
// A webhook message can hold ten embeds and five rows of buttons, which does not fit in 32 KB.
const webhookJson=express.json({limit:'128kb',inflate:false})
// The game being played comes with its icon (64 KB at most, sent as text). Only for that one address.
app.use((req,res,next)=>/^\/api\/v1(?:\/|$)/i.test(req.path)||/^\/api\/support\/email\/events\/?$/i.test(req.path)/* signed: needs the exact bytes */?next():(/^\/api\/webhooks\/[\w-]{20,64}(?:\/|$)/i.test(req.path)||/^\/api\/me\/activity\/?$/i.test(req.path)?webhookJson:sessionJson)(req,res,next))
app.use((req,res,next)=>{req.body ||= {};next()})
app.use(cookieParser())
// cookie-parser turns a value such as j:{"a":1} into an object. Every cookie this server reads is a plain string,
// so anything else is treated as absent instead of reaching code that hashes or pattern-matches it.
app.use((req,_res,next)=>{for(const name of Object.keys(req.cookies))if(typeof req.cookies[name]!=='string')delete req.cookies[name];next()})
// Reject cross-site cookie-authenticated writes, including multipart uploads.
// Express routes ignore case and one trailing slash, so guards that compare the path must do the same.
const routePath=req=>{const path=String(req.path||'').toLowerCase();return path.length>1&&path.endsWith('/')?path.slice(0,-1):path}
app.use('/api',(req,res,next)=>{
  const path=routePath(req)
  if(!['GET','HEAD','OPTIONS'].includes(req.method)&&(req.cookies[cookieName]||req.cookies[cookieName+'_accounts']||(path==='/login'||path.startsWith('/login/')||path.startsWith('/register')||path.startsWith('/account/recovery/')))){
    const origin=req.get('origin')
    if(req.get('sec-fetch-site')==='cross-site')return res.status(403).json({error:'Invalid request origin.'})
    if(origin){try{if(!validRequestOrigin(origin,req.get('host'),production,siteOrigin))return res.status(403).json({error:'Invalid request origin.'})}catch{return res.status(403).json({error:'Invalid request origin.'})}}
  }
  next()
})
const authAttempts=new Map()
app.use('/api',(req,res,next)=>{
  const path=routePath(req)
  const readBackupCodes=req.method==='GET'&&path==='/account/2fa/backup-codes'
  if(!readBackupCodes&&(!['POST','PATCH','DELETE'].includes(req.method)||!/^\/(login(?:\/passkey(?:\/options)?)?|register(?:\/verify|\/resend)?|account(?:\/password|\/2fa\/(?:setup|enable|disable|backup-codes)|\/passkeys(?:\/.+)?)?)$/.test(path)))return next()
  const now=Date.now(),key=clientKey(req.ip)+':'+req.method+':'+path
  let bucket=authAttempts.get(key)
  if(!bucket||bucket.until<=now){if(!bucket&&authAttempts.size>=50000)authAttempts.delete(authAttempts.keys().next().value);authAttempts.delete(key);bucket={count:0,until:now+60000};authAttempts.set(key,bucket)}
  if(++bucket.count>20)return res.status(429).set('Retry-After',String(Math.ceil((bucket.until-now)/1000))).json({error:'Too many attempts. Try again shortly.'})
  next()
})
setInterval(()=>{for(const [key,bucket] of authAttempts)if(bucket.until<=Date.now())authAttempts.delete(key)},60000).unref()
// The staff recipient set is cached instead of scanning every account on each write. It is refreshed every minute.
let liveStaffIds=null,liveStaffIdsAt=0
const liveStaffRecipients=()=>{if(!liveStaffIds||Date.now()-liveStaffIdsAt>60000){liveStaffIds=db.prepare('SELECT id,public_id,is_bot FROM users WHERE deleted_at IS NULL').all().filter(hasStaffAccess).map(user=>user.id);liveStaffIdsAt=Date.now()}return liveStaffIds}
const liveCommunityId=path=>Number(path.match(/^\/(?:staff\/)?communities\/(\d+)(?:\/|$)/)?.[1])||0
const liveCommunityMembers=communityId=>db.prepare('SELECT user_id FROM community_members WHERE community_id=?').all(communityId).map(row=>row.user_id)
app.use('/api',liveInvalidationMiddleware({
  notify:(users,payload)=>notifyUsers(users,payload),
  // Members before the write, so people removed by it (deleted community, kick, ban, leave) still refresh.
  snapshot:({path})=>{const communityId=liveCommunityId(path);return communityId?liveCommunityMembers(communityId):undefined},
  recipients:req=>{
    const privateChange=/^\/gifs(\/|$)/.test(req.path)||req.path.startsWith('/account/sessions')||req.path.startsWith('/account/email')||req.path.startsWith('/account/passkeys')||req.path.startsWith('/account/deletion')||req.path.startsWith('/staff/gifts')||/^\/communities\/(?:reorder|\d+\/preferences)$/.test(req.path)
    // Community writes reach that community's members, not every friend and peer of the caller.
    const communityId=privateChange?0:liveCommunityId(req.path)
    const users=new Set(privateChange||communityId?[req.user.id]:[req.user.id,...friendIds(req.user.id),...communityPeerIds(req.user.id)])
    if(/^\/staff\/users\/\d+\/badges/.test(req.path))liveStaffIds=null
    // Staff views reflect reports and applications; responses still enforce access.
    if(!privateChange)for(const id of liveStaffRecipients())users.add(id)
    if(communityId){for(const id of [...(req.before||[]),...liveCommunityMembers(communityId)])users.add(id);const target=Number(req.path.match(/^\/communities\/\d+\/(?:members|bans)\/(\d+)/)?.[1]);if(target)users.add(target)}
    const applicationId=req.path.match(/^\/staff\/discovery-applications\/(\d+)/)?.[1]
    if(applicationId){const application=db.prepare('SELECT community_id FROM discovery_applications WHERE id=?').get(Number(applicationId));if(application)for(const id of liveCommunityMembers(application.community_id))users.add(id)}
    const dmId=req.path.match(/^\/dms\/(\d+)/)?.[1]
    if(dmId)for(const id of dmMemberIds(Number(dmId)))users.add(id)
    const dmMessageId=req.path.match(/^\/dm-messages\/(\d+)/)?.[1]
    if(dmMessageId){const message=db.prepare('SELECT conversation_id FROM direct_messages WHERE id=?').get(Number(dmMessageId));if(message)for(const id of dmMemberIds(message.conversation_id))users.add(id)}
    const targetId=req.path.match(/^\/staff\/users\/(\d+)/)?.[1]
    if(targetId){users.add(Number(targetId));for(const id of [...friendIds(Number(targetId)),...communityPeerIds(Number(targetId))])users.add(id)}
    return [...users]
  },
}))
app.get('/api/health',(_req,res)=>{try{db.prepare('SELECT 1').get();res.json({ok:true})}catch{res.status(503).json({ok:false})}});
const publicStatusOrigin = 'https://status.mooted.app';
async function relayStatus(req, res, endpoint) {
  const publishing = req.method === 'POST';
  const key = process.env.STATUS_PUBLISH_KEY;
  if (publishing && !key) return res.status(503).json({ error: 'Status publishing is not configured.' });
  res.set('Cache-Control', 'no-store');
  try {
    const upstream = await fetch(publicStatusOrigin + endpoint, {
      method: req.method,
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
      ...(publishing ? {
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        body: JSON.stringify(req.body || {}),
      } : {}),
    });
    res.status(upstream.status).json(await upstream.json());
  } catch {
    res.status(502).json({ error: 'The public status service is temporarily unavailable.' });
  }
}

const startStatus = production ? null : registerStatus({
  app, db, host:serverHost, port, production,
  requireUser:(req,res,next)=>requireUser(req,res,next),
  requireStaff:(req,res,next)=>requireStaff(req,res,next),
});
// Documents keep their original bytes; transfer compression is reversible.
app.use(['/uploads','/note-uploads','/community-uploads'],compression({threshold:1024,level:6,filter:(req,res)=>!req.headers.range&&String(res.getHeader('Content-Type')||'').startsWith('application/pdf')}));
// Uploaded files are served from the app's own origin. Opened directly they run sandboxed (no scripts, no same-origin
// access), and anything that is not an image, video, audio file or PDF downloads instead of rendering. PDFs stay
// inline and unsandboxed because the browser's PDF reader and the in-app PDF viewer (src/pdf-viewer.jsx) need that.
const uploadHeaders=(res,file)=>{const extension=path.extname(file).toLowerCase();res.set('X-Content-Type-Options','nosniff');if(extension==='.pdf')return;res.set('Content-Security-Policy',`${res.getHeader('Content-Security-Policy')||"default-src 'none'"}; sandbox`);if(!/^\.(?:png|jpe?g|gif|webp|avif|mp4|m4v|mov|webm|weba|ogg|ogv|oga|mp3|m4a|wav|opus)$/.test(extension))res.set('Content-Disposition','attachment')}
app.use('/uploads',express.static(uploadDir,{fallthrough:false,maxAge:'1d',setHeaders:uploadHeaders}))
app.use('/note-uploads',(req,res,next)=>{
  const user=currentUser(req);if(!user)return res.status(401).json({error:'Not authenticated.'});
  const url='/note-uploads'+req.path;
  const owned=db.prepare('SELECT 1 FROM personal_notes WHERE user_id=? AND image_url=?').get(user.id,url);
  const forwarded=db.prepare("SELECT 1 FROM direct_messages d JOIN direct_conversation_members m ON m.conversation_id=d.conversation_id WHERE m.user_id=? AND m.request_state='accepted' AND d.image_url=?").get(user.id,url);
  if(!owned&&!forwarded)return res.status(404).end();
  res.set('Cache-Control','private, no-store');next();
},express.static(noteUploadDir,{fallthrough:false,cacheControl:false,setHeaders:uploadHeaders}))
app.use('/community-uploads',express.static(communityUploadDir,{fallthrough:false,maxAge:'1d',setHeaders:uploadHeaders}))
// Desktop apps: installers and the auto-update feeds (latest.yml for Windows, latest-linux.yml for Linux), uploaded to <data dir>/desktop on the host.
// The feeds must not be cached, or installed apps would miss a new release; installer names include the version.
const desktopReleaseDir=path.join(dataDir,'desktop')
// /desktop/download (or ?format=msi, ?platform=linux, ?platform=linux&format=deb) sends people to the current installer
// named in the feed, so the download page
// never needs editing for a release. 404 until a release has been uploaded.
app.get('/desktop/download',(req,res)=>{
  const linux=req.query.platform==='linux'
  let installer=''
  try{installer=(fs.readFileSync(path.join(desktopReleaseDir,linux?'latest-linux.yml':'latest.yml'),'utf8').match(linux?/^path:\s*['"]?([A-Za-z0-9._-]+\.AppImage)['"]?\s*$/m:/^path:\s*['"]?([A-Za-z0-9._-]+\.exe)['"]?\s*$/m)||[])[1]||''}catch{}
  if(installer&&linux&&req.query.format==='deb')installer=installer.replace(/\.AppImage$/,'.deb')
  if(installer&&!linux&&req.query.format==='msi')installer=installer.replace(/\.exe$/,'.msi')
  if(!installer||!fs.existsSync(path.join(desktopReleaseDir,installer)))return res.status(404).json({error:'No desktop release is available yet.'})
  res.set('Cache-Control','no-store')
  res.redirect(302,'/desktop/'+encodeURIComponent(installer))
})
app.use('/desktop',express.static(desktopReleaseDir,{fallthrough:false,index:false,dotfiles:'deny',setHeaders:(res,file)=>{res.set('X-Content-Type-Options','nosniff');res.set('Cache-Control',/\.ya?ml$/i.test(file)?'no-cache':'public, max-age=3600')}}))

const normalize=value=>String(value||'').trim()
const tokenHash=token=>crypto.createHash('sha256').update(token).digest('hex')
const defaultSettings={profileTheme:defaultProfileTheme,colourTheme:null,customColourThemes:[],shortcuts:{},friendRequests:'everyone',groupInvites:'friends',directMessages:'everyone',showActivity:true,showMutualFriends:true,showRecentGames:true,profileVisibility:'communities',notifyMentions:true,notifyDMs:true,notifyReactions:true,notifyFriendRequests:true,notifyEvents:true,desktopNotifications:true,notificationSounds:true,emailNotifications:false,quietHours:false,compactMode:false,messageGroupSpacing:null,channelTypingDisplay:'avatars',showActiveNow:true,reducedMotion:false,followSystemMotion:true,composerFocusRing:false,announceMessageNotifications:false,chatMediaSaturation:100,chatFontSize:0,highContrast:false,underlineMessageLinks:false,dimStrikethrough:false,language:'English (UK)',timeFormat:'auto',dateFormat:'auto',profileTimeZone:'',profileTimeEnabled:false,inputMode:'voice-activity',pushToTalkKey:'Backquote',inputDevice:'Default',outputDevice:'Default',cameraDevice:'Default',inputVolume:100,outputVolume:100,noiseCancellation:true,echoCancellation:true,autoGainControl:true,cameraQuality:'1080p',screenShareQuality:'1080p',screenShareFrameRate:'30',mirrorCamera:true,aboutMe:'',accentColor:'#6c63ff',accentColorMode:'auto',developerMode:false,hardwareAcceleration:true,telemetry:false,showTabBar:true,allowedCallers:'everyone',dmPreviews:null,confirmCalls:false,confirmVoiceJoin:false,notificationTone:'',notificationVolume:100,showUnreadCount:true,showReactions:true,showDmBanners:true,spoilerDisplay:'click',hideBlockedMessages:false,convertEmoticons:false,stripLinkTracking:false,doubleClickMessages:false,trustAllLinks:false,spellcheck:true,showTimestampButton:true,showGifButton:true,showStickerButton:true,showEmojiButton:true,systemFont:false,showPlusButton:true,showDownloadButton:true,showFavouritesButton:true,streamingPrivacy:false,streamingHideDetails:true,streamingHideInvites:true,streamingMuteSounds:true,streamingAuto:true,streamingQuiet:true,sensitiveMedia:true,spamFilter:true,messageRequests:true,renderEmbeds:true,gifAutoplay:false,emojiAnimations:true}
if(!db.prepare('PRAGMA table_info(user_subscriptions)').all().some(column=>column.name==='cancel_at_end'))db.exec('ALTER TABLE user_subscriptions ADD COLUMN cancel_at_end INTEGER NOT NULL DEFAULT 0');
db.exec('CREATE TABLE IF NOT EXISTS subscription_gift_credits(gift_id INTEGER PRIMARY KEY REFERENCES plus_gifts(id),user_id INTEGER NOT NULL REFERENCES users(id),period TEXT NOT NULL,starts_at TEXT NOT NULL,ends_at TEXT NOT NULL)');
db.prepare("UPDATE user_subscriptions SET started_at=? WHERE status='active' AND (started_at IS NULL OR datetime(started_at) IS NULL)").run(new Date().toISOString());
// Repair gift redemptions whose start date was accidentally moved to the end of the gifted period.
db.prepare("UPDATE user_subscriptions SET started_at=strftime('%Y-%m-%dT%H:%M:%fZ',ends_at,CASE billing_period WHEN 'gift-year' THEN '-12 months' ELSE '-1 month' END) WHERE billing_period IN ('gift-month','gift-year') AND started_at IS NOT NULL AND ends_at IS NOT NULL AND started_at=ends_at").run();
const subscriptionForUser=userId=>db.prepare("SELECT plan,status,billing_period AS billingPeriod,started_at AS startedAt,ends_at AS endsAt,cancel_at_end AS cancelAtEnd FROM user_subscriptions WHERE user_id=?").get(userId)||{plan:'plus',status:'inactive',billingPeriod:'monthly',startedAt:null,endsAt:null}
const hasMootedPlus=userId=>{const subscription=subscriptionForUser(userId);return subscription.status==='active'&&(!subscription.endsAt||new Date(subscription.endsAt.endsWith("Z")?subscription.endsAt:`${subscription.endsAt}Z`)>new Date())}
// One-time (19 Nov 2026): every non-staff account loses Mooted Plus. Previous rows are kept in
// plus_revocation_backup so the change can be reviewed or restored; the migration never runs twice.
db.exec('CREATE TABLE IF NOT EXISTS app_migrations(name TEXT PRIMARY KEY,ran_at TEXT NOT NULL)')
installMemberReadStart(db)
// Onboarding was removed. Setups that servers saved stay in their tables, but new members no longer start as "pending".
db.exec('DROP TRIGGER IF EXISTS onboarding_member_join;DROP TRIGGER IF EXISTS onboarding_member_leave;')
db.exec('CREATE TABLE IF NOT EXISTS plus_revocation_backup(user_id INTEGER NOT NULL,plan TEXT,status TEXT,billing_period TEXT,started_at TEXT,ends_at TEXT,cancel_at_end INTEGER,revoked_at TEXT NOT NULL)')
if(!db.prepare('SELECT 1 FROM app_migrations WHERE name=?').get('revoke-plus-non-staff-2026-11-19'))db.transaction(()=>{
  const now=new Date().toISOString(),backup=db.prepare('INSERT INTO plus_revocation_backup(user_id,plan,status,billing_period,started_at,ends_at,cancel_at_end,revoked_at) VALUES(?,?,?,?,?,?,?,?)'),revoke=db.prepare("UPDATE user_subscriptions SET status='inactive',ends_at=?,cancel_at_end=0,updated_at=CURRENT_TIMESTAMP WHERE user_id=?")
  for(const row of db.prepare("SELECT s.*,u.id AS id,u.username,u.public_id,u.badges_json FROM user_subscriptions s JOIN users u ON u.id=s.user_id WHERE s.status='active'").all()){
    if(hasStaffAccess(row))continue
    backup.run(row.user_id,row.plan,row.status,row.billing_period,row.started_at,row.ends_at,row.cancel_at_end,now);revoke.run(now,row.user_id)
  }
  db.prepare('INSERT INTO app_migrations(name,ran_at) VALUES(?,?)').run('revoke-plus-non-staff-2026-11-19',now)
})()
// One-time (20 Nov 2026): usage analytics is now off by default. Older saves wrote every default into
// settings_json, so a stored telemetry:true can't be told apart from a real opt-in; switch it off once.
try{if(!db.prepare('SELECT 1 FROM app_migrations WHERE name=?').get('telemetry-default-off-2026-11-20'))db.transaction(()=>{
  const update=db.prepare('UPDATE users SET settings_json=? WHERE id=?')
  // The same goes for GIF autoplay, which was stored as true but never did anything before; it's now off by default on desktop.
  for(const row of db.prepare("SELECT id,settings_json FROM users WHERE settings_json LIKE '%\"telemetry\":true%' OR settings_json LIKE '%\"gifAutoplay\":true%'").all()){
    try{const settings=JSON.parse(row.settings_json||'{}');settings.telemetry=false;settings.gifAutoplay=false;update.run(JSON.stringify(settings),row.id)}catch{}
  }
  db.prepare('INSERT INTO app_migrations(name,ran_at) VALUES(?,?)').run('telemetry-default-off-2026-11-20',new Date().toISOString())
})()}catch(error){console.warn('Could not switch usage analytics off by default',error.message)}
const plusSinceForUser=userId=>hasMootedPlus(userId)?subscriptionForUser(userId).startedAt:null;
const imageExpiryForUser=(userId,files=[])=>files.length&&files.every(file=>file.mimetype.startsWith('video/'))?videoExpiry(hasMootedPlus(userId)):new Date(Date.now()+plusLimits(hasMootedPlus(userId)).imageRetentionDays*864e5).toISOString()
const videoRetention=installVideoRetention(db,{removeFile:url=>removeUnreferencedMedia(url),onChange:(table,id)=>{
 if(table==='direct_messages'){const row=db.prepare('SELECT conversation_id FROM direct_messages WHERE id=?').get(id);if(row)notifyDm(row.conversation_id)}
 else if(table==='personal_notes'){const row=db.prepare('SELECT user_id FROM personal_notes WHERE id=?').get(id);if(row)notifyUsers([row.user_id],{type:'notes-updated'})}
 else {const row=table==='community_messages'?db.prepare('SELECT ch.community_id FROM community_messages m JOIN community_channels ch ON ch.id=m.channel_id WHERE m.id=?').get(id):table==='community_forum_posts'?db.prepare('SELECT ch.community_id FROM community_forum_posts p JOIN community_channels ch ON ch.id=p.channel_id WHERE p.id=?').get(id):db.prepare('SELECT ch.community_id FROM community_forum_replies r JOIN community_forum_posts p ON p.id=r.post_id JOIN community_channels ch ON ch.id=p.channel_id WHERE r.id=?').get(id);if(row)notifyCommunity(row.community_id,{type:'communities-updated',communityId:row.community_id})}
}})
// Mooted Plus perks (see src/plus-perks.js). Banners and animated avatars/banners are free for everyone;
// Discovery requirements are the same on every plan.
const payingSubscription=userId=>Boolean(db.prepare("SELECT 1 FROM user_subscriptions WHERE user_id=? AND status='active' AND (provider_subscription_id<>'' OR billing_period IN ('monthly','yearly'))").get(userId))
const plusEntitlements=userId=>{const active=hasMootedPlus(userId),limits=plusLimits(active);return {active,maxCommunities:limits.maxCommunities,personalImageRetentionDays:limits.imageRetentionDays,imageRetentionDays:limits.imageRetentionDays,mediaUploadMB:limits.mediaUploadMB,maxBioLength:limits.maxBioLength,maxMessageLength:limits.maxMessageLength,customThemes:active,billingGiftLinks:active&&payingSubscription(userId),discoveryMemberRequirement:20,discoveryAgeRequirementDays:7,profileBanner:true,profileBadge:active}}
const messageLimitForUser=user=>user?.is_bot?BOT_MESSAGE_LENGTH:plusLimits(hasMootedPlus(user.id)).maxMessageLength
const messageLengthError=(user,content)=>{const limit=messageLimitForUser(user);return String(content||'').length>limit?`Messages can be up to ${limit.toLocaleString('en-GB')} characters${limit<4000?' (4,000 with Mooted Plus)':''}.`:''}
// Verifying a bot gives its owner the Bot Developer badge. Staff can also give or take it by hand, which is kept here.
db.exec('CREATE TABLE IF NOT EXISTS user_badge_overrides(user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,badge TEXT NOT NULL,enabled INTEGER NOT NULL,PRIMARY KEY(user_id,badge))');
const isBotDeveloper=id=>{const choice=db.prepare("SELECT enabled FROM user_badge_overrides WHERE user_id=? AND badge='bot-developer'").get(id);return choice?Boolean(choice.enabled):Boolean(db.prepare('SELECT 1 FROM developer_applications a JOIN developer_bots b ON b.application_id=a.id JOIN users u ON u.id=b.user_id WHERE a.owner_id=? AND a.deleted_at IS NULL AND u.bot_verified=1 LIMIT 1').get(id))};
const savedBadges=row=>{try{const saved=JSON.parse(row?.badges_json||row?.badgesJson||'[]');return Array.isArray(saved)?saved:[]}catch{return []}}
const userBadges=row=>{const saved=savedBadges(row),badges=saved.filter(badge=>givenBadges.includes(badge));if(row?.id&&isBotDeveloper(row.id))badges.push('bot-developer');if(row?.id&&hasMootedPlus(row.id))badges.push('plus');if(saved.includes(staffBadgeForShow)||hasStaffAccess(row)||liveStaffRecipients().includes(row?.id)||row?.is_bot&&row.bot_verified===OFFICIAL_LEVEL)badges.push('staff');return [...new Set(badges)]}
// Profile banners (including animated ones) are free for everyone.
// Profile decorations other people see.
const decorationsFor=row=>{if(!PROFILE_DECORATIONS_ENABLED)return normaliseDecorations(null);let saved;try{saved=JSON.parse(row.settings_json||row.settingsJson||'{}').decorations}catch{}return normaliseDecorations(saved)}
const profileBannerFor=row=>{if(!PROFILE_BANNERS_ENABLED)return '';try{return JSON.parse(row.settings_json||row.settingsJson||'{}').profileBannerUrl||''}catch{return ''}}
const profileLocalTimeFor=row=>{try{const settings=JSON.parse(row.settings_json||row.settingsJson||'{}');const zone=settings.profileTimeZone;if(!zone||!settings.profileTimeEnabled)return null;const offset=new Intl.DateTimeFormat('en',{timeZone:zone,timeZoneName:'longOffset'}).formatToParts(new Date()).find(part=>part.type==='timeZoneName')?.value;const match=offset?.match(/GMT([+-])(\d{2}):(\d{2})/);return match?(match[1]==='-'?-1:1)*(Number(match[2])*60+Number(match[3])):0}catch{return null}}
db.exec(`CREATE TABLE IF NOT EXISTS server_tags(community_id INTEGER PRIMARY KEY REFERENCES communities(id) ON DELETE CASCADE,name TEXT NOT NULL,badge TEXT NOT NULL,color TEXT NOT NULL); CREATE TABLE IF NOT EXISTS user_server_tags(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE)`)
const serverTagFor=userId=>db.prepare('SELECT t.name,t.badge,t.color,c.id AS communityId,c.name AS communityName,c.icon_url AS iconUrl FROM user_server_tags u JOIN server_tags t ON t.community_id=u.community_id JOIN communities c ON c.id=t.community_id JOIN community_members m ON m.community_id=c.id AND m.user_id=u.user_id WHERE u.user_id=?').get(userId)||null
// The profile accent ends up in a CSS custom property on other people's screens: only ever serve a hex colour.
const safeAccent=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value:''
// Shape of every user setting, matching what the client sends. Keys without a rule are booleans.
const settingChoice=(...values)=>value=>values.includes(value)
const settingText=(max,pattern=/^[^\x00-\x1f\x7f]*$/)=>value=>typeof value==='string'&&value.length<=max&&pattern.test(value)
const settingRules={
  profileTheme:validProfileTheme,
  colourTheme:validColourTheme,
  customColourThemes:value=>Array.isArray(value)&&value.length<=20&&value.every(theme=>theme!==null&&validColourTheme(theme)),
  // Shortcut bindings: action id (or "<id>Previous") to a key combination such as "Mod+Shift+K"; "" means disabled.
  shortcuts:value=>{if(!value||typeof value!=='object'||Array.isArray(value))return false;const entries=Object.entries(value);return entries.length<=64&&entries.every(([key,combo])=>/^[A-Za-z][A-Za-z0-9]{0,39}$/.test(key)&&typeof combo==='string'&&combo.length<=64&&!/[\x00-\x1f\x7f]/.test(combo))},
  friendRequests:settingChoice('everyone','friends of friends','community members','friends of friends and community members','nobody'),
  groupInvites:settingChoice('friends','nobody'),
  allowedCallers:settingChoice('everyone','friends','nobody'),
  dmPreviews:settingChoice(null,'all','unread','none'),
  spoilerDisplay:settingChoice('click','moderate','always'),
  notificationTone:settingText(40,/^(?:|classic|soft|bright|pulse|drop|custom:[A-Za-z0-9-]{1,32})$/),
  notificationVolume:value=>Number.isFinite(value)&&value>=0&&value<=100,
  directMessages:settingChoice('everyone','friends','nobody'),
  profileVisibility:settingChoice('communities','small-communities','friends'),
  messageGroupSpacing:settingChoice(null,0,4,8,12,16,24),
  channelTypingDisplay:settingChoice('avatars','dots','hidden'),
  chatMediaSaturation:settingChoice(0,25,50,75,100),
  chatFontSize:settingChoice(0,12,13,14,16,18,20,22,24),
  language:value=>settingText(40)(value)&&value.length>0,
  timeFormat:settingChoice('auto','12','24'),
  dateFormat:settingChoice('auto','iso','dayFirst','monthFirst'),
  profileTimeZone:settingText(64,/^[A-Za-z0-9_+\-/]*$/),
  inputMode:settingChoice('voice-activity','push-to-talk'),
  pushToTalkKey:settingText(32,/^[A-Za-z0-9]*$/),
  inputDevice:settingText(128),
  outputDevice:settingText(128),
  cameraDevice:settingText(128),
  inputVolume:value=>Number.isFinite(value)&&value>=0&&value<=100,
  outputVolume:value=>Number.isFinite(value)&&value>=0&&value<=100,
  cameraQuality:settingText(8,/^(?:\d{3,4}p|\dK)$/),
  screenShareQuality:settingText(8,/^(?:\d{3,4}p|\dK)$/),
  screenShareFrameRate:settingText(3,/^\d{1,3}$/),
  aboutMe:value=>typeof value==='string',
  accentColor:value=>safeAccent(value)!=='',
  accentColorMode:settingChoice('auto','manual'),
}
const invalidSetting=body=>Object.keys(defaultSettings).find(key=>Object.hasOwn(body,key)&&!(settingRules[key]?settingRules[key](body[key]):typeof body[key]===typeof defaultSettings[key]))
// One-time: values stored before the checks above existed. Only values no version of the client could have
// saved are removed (a non-hex accent colour, the wrong type, an oversized string, a malformed theme or shortcut
// map); the key then follows its default again. Older option values of the right type are left alone. Routes
// outside the profile helpers in this file read settings_json directly, so the stored rows are cleaned as well.
const storedSettingBroken=(key,value)=>{
  if(['accentColor','profileTheme','colourTheme','shortcuts'].includes(key))return !settingRules[key](value)
  const standard=defaultSettings[key]
  if(standard===null)return value!==null&&typeof value!=='number'
  return typeof value!==typeof standard||(typeof value==='string'&&value.length>(key==='aboutMe'?4000:256))
}
try{if(!db.prepare('SELECT 1 FROM app_migrations WHERE name=?').get('settings-shape-audit-l1'))db.transaction(()=>{
  const update=db.prepare('UPDATE users SET settings_json=? WHERE id=?');let repaired=0
  for(const row of db.prepare("SELECT id,settings_json FROM users WHERE settings_json IS NOT NULL AND settings_json NOT IN ('','{}')").all()){
    let settings;try{settings=JSON.parse(row.settings_json)}catch{continue}
    if(!settings||typeof settings!=='object'||Array.isArray(settings))continue
    let changed=false
    for(const key of Object.keys(defaultSettings)){
      if(!Object.hasOwn(settings,key))continue
      if(key==='customColourThemes'){if(!settingRules.customColourThemes(settings[key])){settings[key]=(Array.isArray(settings[key])?settings[key]:[]).filter(theme=>theme!==null&&validColourTheme(theme)).slice(0,20);changed=true}}
      else if(storedSettingBroken(key,settings[key])){delete settings[key];changed=true}
    }
    if(changed){update.run(JSON.stringify(settings),row.id);repaired++}
  }
  db.prepare('INSERT INTO app_migrations(name,ran_at) VALUES(?,?)').run('settings-shape-audit-l1',new Date().toISOString())
  if(repaired)console.warn(`Removed settings values with an unexpected shape from ${repaired} account(s).`)
})()}catch(error){console.warn('Could not check stored settings',error.message)}
// Disabled appearance features (app themes, decorations) are hidden when accounts are read and
// refused when saved; stored values are kept so a feature can be switched back on without loss.

const publicUser=row=>{
  const settings={...defaultSettings,...JSON.parse(row.settings_json||'{}')};
  settings.accentColor=safeAccent(settings.accentColor)||defaultSettings.accentColor;
  delete settings.customBadge;
  if(!THEMES_ENABLED){settings.colourTheme=null;settings.customColourThemes=[];}
  if(!PROFILE_THEMES_ENABLED)settings.profileTheme=defaultProfileTheme;
  if(!PROFILE_DECORATIONS_ENABLED)delete settings.decorations;
  
  return {id:row.id,bot:Boolean(row.is_bot),botVerified:Boolean(row.is_bot&&row.bot_verified),publicId:row.public_id,staffAccess:hasStaffAccess(row),email:row.email,username:row.username,displayName:row.display_name,createdAt:row.created_at,status:row.status||'online',customStatus:row.custom_status||'',pronouns:row.pronouns||'',theme:THEMES_ENABLED?(row.theme||'dark'):'dark',avatarUrl:row.avatar_url||'',badges:userBadges(row),plusSince:plusSinceForUser(row.id),decorations:decorationsFor(row),bannerUrl:profileBannerFor(row),localTimeOffset:profileLocalTimeFor(row),twoFactorEnabled:Boolean(row.totp_enabled),accountStatus:moderationFor(row.id)?.status||'active',subscription:subscriptionForUser(row.id),entitlements:plusEntitlements(row.id),settings};
}
const base32Alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
const base32Encode=buffer=>{let bits='',out='';for(const byte of buffer)bits+=byte.toString(2).padStart(8,'0');for(let i=0;i<bits.length;i+=5)out+=base32Alphabet[parseInt(bits.slice(i,i+5).padEnd(5,'0'),2)];return out}
const base32Decode=value=>{let bits='';for(const char of value.replace(/=+$/,'').toUpperCase())bits+=base32Alphabet.indexOf(char).toString(2).padStart(5,'0');return Buffer.from((bits.match(/.{8}/g)||[]).map(byte=>parseInt(byte,2)))}
const totpAt=(secret,counter)=>{const buffer=Buffer.alloc(8);buffer.writeBigUInt64BE(BigInt(counter));const digest=crypto.createHmac('sha1',base32Decode(secret)).update(buffer).digest();const offset=digest[digest.length-1]&15;return String((digest.readUInt32BE(offset)&0x7fffffff)%1000000).padStart(6,'0')}
// Authenticator secrets are encrypted at rest when MOOTED_TOTP_KEY is set: AES-256-GCM with a key
// derived from that variable, stored as "enc:v1:<iv, tag, ciphertext>". Rows written before the key existed are
// plain base32; they are read as they are and encrypted at the next start with a key. Without the variable
// nothing changes (and production says so at start-up). Losing or changing the key makes the stored secrets
// unreadable: those accounts can then only sign in with a backup code, or after staff turn 2FA off for them.
const totpKeySource=process.env.MOOTED_TOTP_KEY||''
if(totpKeySource&&totpKeySource.length<32)throw new Error('MOOTED_TOTP_KEY must be at least 32 characters (for example: openssl rand -base64 48).')
const totpKey=totpKeySource?Buffer.from(crypto.hkdfSync('sha256',totpKeySource,'','mooted-totp-secret-v1',32)):null
const totpSealed=value=>String(value||'').startsWith('enc:v1:')
const sealTotp=secret=>{if(!totpKey||!secret||totpSealed(secret))return secret;const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',totpKey,iv),body=Buffer.concat([cipher.update(String(secret),'utf8'),cipher.final()]);return 'enc:v1:'+Buffer.concat([iv,cipher.getAuthTag(),body]).toString('base64url')}
// Returns the base32 secret, or '' when the stored value cannot be read (no key, wrong key or damaged data).
const openTotp=stored=>{const value=String(stored||'');if(!totpSealed(value))return value;if(!totpKey)return '';try{const raw=Buffer.from(value.slice(7),'base64url'),decipher=crypto.createDecipheriv('aes-256-gcm',totpKey,raw.subarray(0,12));decipher.setAuthTag(raw.subarray(12,28));return Buffer.concat([decipher.update(raw.subarray(28)),decipher.final()]).toString('utf8')}catch{return ''}}
{
  const sealedRow=db.prepare("SELECT totp_secret FROM users WHERE totp_secret LIKE 'enc:v1:%' LIMIT 1").get()
  // Starting without the key (or with another one) would silently lock every 2FA user out, so refuse instead.
  if(sealedRow&&!openTotp(sealedRow.totp_secret))throw new Error(totpKey?'MOOTED_TOTP_KEY does not match the key the stored two-factor secrets were encrypted with.':'The database holds encrypted two-factor secrets, but MOOTED_TOTP_KEY is not set. Set it to the value used before.')
  if(totpKey){
    const plain=db.prepare("SELECT id,totp_secret FROM users WHERE totp_secret<>'' AND totp_secret NOT LIKE 'enc:v1:%'").all(),seal=db.prepare('UPDATE users SET totp_secret=? WHERE id=? AND totp_secret=?')
    if(plain.length){db.transaction(()=>{for(const row of plain)seal.run(sealTotp(row.totp_secret),row.id,row.totp_secret)})();console.log(`Encrypted ${plain.length} stored two-factor secret(s) with MOOTED_TOTP_KEY.`)}
  }else if(process.env.NODE_ENV==='production')console.warn('MOOTED_TOTP_KEY is not set: two-factor secrets are stored unencrypted in the database. Set it to a long random value (and keep a copy outside the server) to encrypt them at rest.')
}
// The 30-second step whose code matches (one step of clock drift either way), or 0. Takes the stored secret.
const totpStep=(stored,code)=>{const secret=openTotp(stored),value=String(code||'').replace(/\s/g,''),now=Math.floor(Date.now()/30000);if(!secret||!/^\d{6}$/.test(value))return 0;for(const window of [1,0,-1])if(totpAt(secret,now+window)===value)return now+window;return 0}
const verifyTotp=(secret,code)=>totpStep(secret,code)>0
if(!db.prepare('PRAGMA table_info(users)').all().some(column=>column.name==='totp_last_step'))db.exec('ALTER TABLE users ADD COLUMN totp_last_step INTEGER NOT NULL DEFAULT 0')
// An authenticator code works once: only a step newer than the last accepted one is taken, so a code that was
// observed or intercepted cannot be replayed from another client.
const consumeTotp=(user,code)=>{const step=totpStep(user.totp_secret,code);return step>0&&db.prepare('UPDATE users SET totp_last_step=? WHERE id=? AND totp_last_step<?').run(step,user.id,step).changes===1}
const backupCodes=installBackupCodes(db)
const passkeys=installPasskeys(db)
// Failure budgets per account (not per address), kept in SQLite so a restart or a pool of addresses does not reset them.
db.exec('CREATE TABLE IF NOT EXISTS auth_failures(key TEXT PRIMARY KEY,count INTEGER NOT NULL,until INTEGER NOT NULL,locked_until INTEGER NOT NULL DEFAULT 0)')
const authFailures={
  // Seconds until the key is usable again, or 0.
  locked:key=>{const row=db.prepare('SELECT locked_until FROM auth_failures WHERE key=?').get(key),now=Date.now();return row&&row.locked_until>now?Math.ceil((row.locked_until-now)/1000):0},
  // Records one failure; returns true when this failure starts a lockout.
  fail:(key,limit,windowMs,lockMs=windowMs)=>{const now=Date.now();db.prepare('INSERT INTO auth_failures(key,count,until) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN until<=? THEN 1 ELSE count+1 END,until=CASE WHEN until<=? THEN excluded.until ELSE until END').run(key,now+windowMs,now,now);return db.prepare('UPDATE auth_failures SET locked_until=?,count=0,until=? WHERE key=? AND count>=?').run(now+lockMs,now+lockMs,key,limit).changes===1},
  clear:key=>{db.prepare('DELETE FROM auth_failures WHERE key=?').run(key)},
}
setInterval(()=>{try{const now=Date.now();db.prepare('DELETE FROM auth_failures WHERE until<=? AND locked_until<=?').run(now,now)}catch{}},600000).unref()
// Security notices to the account owner. Sending is best effort: without a mail provider it is skipped silently.
const accountNotice=(user,subject,lines)=>{if(!user?.email||user.is_bot)return;void sendAccountEmail(user.email,subject,['Hello,',...lines,'If this was not you, reset your password from the sign-in page and review your devices in Account settings.']).catch(()=>{})}
// Password confirmation for signed-in actions. Wrong passwords are counted per account (ten in 15 minutes pause
// confirmation for 15 minutes), so a stolen session cannot be used to guess the password. Answers the request
// and returns false when the password is not confirmed.
const confirmPassword=async(req,res,password,message='Current password is incorrect.')=>{
  const key='reauth:'+req.user.id,wait=authFailures.locked(key)
  if(wait){res.status(429).set('Retry-After',String(wait)).json({error:'Too many incorrect passwords. Try again in 15 minutes.'});return false}
  if(typeof password==='string'&&password&&Buffer.byteLength(password,'utf8')<=72&&await passwords.compare(password,req.user.password_hash)){authFailures.clear(key);return true}
  authFailures.fail(key,10,15*60000)
  res.status(403).json({error:message});return false
}
// Sensitive account actions (2FA enrolment, deletion scheduling, data export) need more than a session
//: the password again, and a current second factor when two-factor authentication is on.
// Answers the request and returns false when the identity is not confirmed.
const confirmIdentity=async(req,res,message='Current password is incorrect.')=>{
  if(!await confirmPassword(req,res,req.body.password,message))return false
  if(!req.user.totp_enabled)return true
  const checked=req.body.code?checkSecondFactor(req.user,req.body.code):'missing'
  if(checked==='ok')return true
  if(checked==='locked')tooManyCodes(res,authFailures.locked('2fa:'+req.user.id))
  else res.status(403).json({error:checked==='missing'?'Enter a code from your authenticator app or a backup code.':'That authentication or backup code is invalid.',requiresTwoFactor:true})
  return false
}
// Compared against when a sign-in names no account, so unknown identifiers take as long as known ones.
const dummyPasswordHash=await passwords.hash(crypto.randomBytes(24).toString('base64url'),12)
// Proof that this browser completed a sign-in to the account before: a random value plus an HMAC keyed with the
// account's password hash (so it ends with a password change). It only selects which failed-sign-in counter applies.
const deviceCookie='mooted_device'
const deviceProof=(user,nonce)=>crypto.createHmac('sha256',String(user.password_hash)).update('known-device:'+user.id+':'+nonce).digest('base64url')
const knownDevice=(req,user)=>{const [nonce,proof]=String(req.cookies[deviceCookie]||'').split('.');if(!user?.password_hash||!/^[\w-]{22}$/.test(nonce||'')||!proof)return '';const expected=Buffer.from(deviceProof(user,nonce)),given=Buffer.from(proof);return given.length===expected.length&&crypto.timingSafeEqual(given,expected)?nonce:''}
const rememberDevice=(res,user)=>{const nonce=crypto.randomBytes(16).toString('base64url');res.cookie(deviceCookie,nonce+'.'+deviceProof(user,nonce),{httpOnly:true,sameSite:'strict',secure:production,path:'/api/login',maxAge:400*864e5})}
const tooManyCodes=(res,seconds)=>res.status(429).set('Retry-After',String(seconds)).json({error:'Too many incorrect codes. Try again in 15 minutes.'})
// Accepts a current authenticator code, or consumes one unused backup code. Five wrong codes in 15 minutes lock
// second-factor checks for the account for 15 minutes, whatever address the guesses come from.
// Returns 'ok', 'invalid' or 'locked'.
const checkSecondFactor=(user,code,{backup=true}={})=>{
  const key='2fa:'+user.id
  if(authFailures.locked(key))return 'locked'
  if(user.totp_enabled&&consumeTotp(user,code)){authFailures.clear(key);return 'ok'}
  if(user.totp_enabled&&backup&&backupCodes.consume(user.id,code)){authFailures.clear(key);officialAccount.backupCodeUsed(user.id,backupCodes.remaining(user.id));return 'ok'}
  if(authFailures.fail(key,5,15*60000))accountNotice(user,'Two-factor sign-in was locked on your Mooted account',['Someone entered five incorrect authentication codes for your Mooted account after entering your password, so two-factor codes are locked for 15 minutes.'])
  return 'invalid'
}
// Deleting a server or giving it away asks for a current code when two-factor is on. Wrong codes count towards the same lock as
// signing in, and a code works once. A missing code is a question, not a guess.
const currentCode=(req,res,extra={})=>{
  if(!req.user.totp_enabled)return true
  const checked=req.body?.totpCode?checkSecondFactor(req.user,String(req.body.totpCode),{backup:false}):'missing'
  if(checked==='ok')return true
  if(checked==='locked')tooManyCodes(res,authFailures.locked('2fa:'+req.user.id))
  else res.status(401).json({...extra,error:'Enter a valid 6-digit authentication code.'})
  return false
}
const makePublicId=()=>{let id;do{id=String(crypto.randomInt(100000000000,1000000000000))}while(db.prepare('SELECT 1 FROM users WHERE public_id=?').get(id));return id}
for(const row of db.prepare('SELECT id FROM users WHERE public_id IS NULL').all())db.prepare('UPDATE users SET public_id=? WHERE id=?').run(makePublicId(),row.id)
if(!db.prepare('PRAGMA table_info(sessions)').all().some(column=>column.name==='user_agent'))db.exec("ALTER TABLE sessions ADD COLUMN user_agent TEXT NOT NULL DEFAULT ''")
// Devices page: when each session was last used, and a coarse location from the proxy's geolocation headers (Cloudflare), when present.
for(const [name,definition] of [['last_active_at','TEXT'],['location',"TEXT NOT NULL DEFAULT ''"]])if(!db.prepare('PRAGMA table_info(sessions)').all().some(column=>column.name===name))db.exec(`ALTER TABLE sessions ADD COLUMN ${name} ${definition}`)
// Cloudflare's location headers can be forged by anyone reaching the origin directly, so only read them behind a trusted proxy.
const sessionLocation=req=>{if(!process.env.TRUST_PROXY)return '';const header=name=>{const value=String(req.headers[name]||'').trim();try{return decodeURIComponent(value)}catch{return value}};const country=header('cf-ipcountry').toUpperCase();return [header('cf-ipcity'),header('cf-region'),/^[A-Z]{2}$/.test(country)&&!['XX','T1'].includes(country)?country:''].filter(Boolean).join(', ').replace(/[\u0000-\u001f]/g,'').slice(0,120)}
const sessionTouches=new Map()
let seen=null // set below, once every table it starts from exists
// IP bans were taken out again; clear the scrambled addresses they had stored.
db.exec('DROP TABLE IF EXISTS account_addresses;DROP TABLE IF EXISTS banned_addresses');fs.rmSync(path.join(dataDir,'address-key'),{force:true})
const touchSession=(req,hash)=>{const now=Date.now();if(now-(sessionTouches.get(hash)||0)<60000)return;if(sessionTouches.size>20000)sessionTouches.clear();sessionTouches.set(hash,now);const location=sessionLocation(req);try{db.prepare("UPDATE sessions SET last_active_at=?,location=CASE WHEN ?<>'' THEN ? ELSE location END WHERE token_hash=?").run(new Date(now).toISOString(),location,location,hash);(seen||=trackLastSeen(db))(hash,now)}catch{}}
const {sessions:browserSessions,trusted:trustedBrowserSessions,remember:rememberBrowserSessions,activate:activateBrowserSession}=browserSessionVault({db,cookieName,production,sessionDays,tokenHash});
const setSession=(res,userId)=>{
  const token=crypto.randomBytes(32).toString('base64url')
  const expires=new Date(Date.now()+sessionDays*864e5)
  db.prepare('INSERT INTO sessions (user_id, token_hash, expires_at,user_agent,last_active_at,location) VALUES (?, ?, ?, ?, ?, ?)').run(userId,tokenHash(token),expires.toISOString(),String(res.req.headers['user-agent']||'').slice(0,500),new Date().toISOString(),sessionLocation(res.req))
  res.cookie(cookieName,token,{httpOnly:true,sameSite:'lax',secure:production,path:'/',maxAge:sessionDays*864e5});
  const owner=db.prepare('SELECT id,password_hash FROM users WHERE id=?').get(userId);if(owner)rememberDevice(res,owner)
  // Signing in always starts a new account-switcher vault key; saved accounts are carried over only from a vault
  // this browser has proved it belongs to.
  rememberBrowserSessions(res,[{token},...trustedBrowserSessions(res.req).filter(item=>item.user.id!==userId)],{rotate:true})
}
const currentUser=req=>{
  const token=req.cookies[cookieName]
  if(!token)return null
  const hash=tokenHash(token),user=db.prepare(`SELECT users.* FROM sessions JOIN users ON users.id=sessions.user_id WHERE sessions.token_hash=? AND sessions.expires_at > ?`).get(hash,new Date().toISOString())||null
  if(user)touchSession(req,hash)
  return user
}
const socketClients=new Map()
// Bots connect through the gateway rather than a websocket; one that polled in the last minute counts as connected.
const botRecentlySeen=userId=>{try{return Boolean(db.prepare('SELECT 1 FROM developer_bots WHERE user_id=? AND last_seen>? AND token_hash IS NOT NULL').get(userId,Date.now()-60000))}catch{return false}}
const isConnected=userId=>socketClients.has(userId)||botRecentlySeen(userId)
// Phone status badge: a user is "on mobile" while every open socket of theirs comes from a phone (any desktop session wins).
// Clients report it with ?mobile=1 on /ws or a client-info event. Never exposed for invisible or offline users.
const onMobile=(userId,status)=>{if(status==='invisible')return false;const group=socketClients.get(Number(userId));if(!group?.size)return false;for(const socket of group)if(!socket.mobile)return false;return true}
const voicePeers=new Map()
const dmCalls=createDmCalls(db)
let notifyDmCall=()=>{};
const voiceModeration=createVoiceModerationStore(db)
const voiceRooms=new Map()
// Voice activities (Mooted Chess / WordGuess): several per voice channel, server-authoritative.
const chessRatings=createChessRatings(db)
const chessGames=createChessGames(db)
const voiceActivities=createVoiceActivityStore({games:ACTIVITY_GAMES,onChange:activity=>{try{chessRatings.settle(activity.state);chessGames.record(activity.state)}catch(error){console.error('Chess game not saved:',error?.message)}chessOnline.sync(activity)},decorate:(activity,view)=>({...chessRatings.decorate(activity,view),...(activity.game==='chess'&&{seeking:chessOnline.seeking(activity)})})})
const chessOnline=createChessOnline({store:voiceActivities,person:id=>db.prepare('SELECT id,display_name AS displayName,avatar_url AS avatarUrl FROM users WHERE id=?').get(id),blocked:(a,b)=>Boolean(db.prepare('SELECT 1 FROM user_blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?)').get(a,b,b,a)),changed:(channelId,activityId)=>broadcastActivity(channelId,String(channelId).startsWith('dm:')?null:db.prepare('SELECT community_id AS id FROM community_channels WHERE id=?').get(channelId)?.id,activityId)})
// Keep avatar/name of people already in a call in sync after they edit their profile.
const refreshVoiceProfile=userId=>{const touched=new Set();for(const peer of voicePeers.values()){if(peer.userId!==userId)continue;const fresh=voiceParticipant(userId,peer.peerId,peer.muted,peer.deafened);peer.participant={...peer.participant,...fresh,muted:peer.muted,deafened:peer.deafened,cameraOn:peer.participant?.cameraOn,sharingScreen:peer.participant?.sharingScreen};const message=JSON.stringify({type:'voice-participant-profile',peerId:peer.peerId,participant:peer.participant});for(const other of voiceRooms.get(peer.channelId)?.values()||[])if(other.socket.readyState===1)other.socket.send(message);touched.add(peer)}for(const peer of touched){if(peer.communityId)notifyVoiceRooms(peer.communityId,peer.channelId);else if(peer.dmId)notifyUsers(dmMemberIds(peer.dmId),{type:'dm-voice-updated',conversationId:peer.dmId})}};
const voiceParticipant=(userId,peerId,muted=false,deafened=false)=>{const user=db.prepare('SELECT id,public_id AS publicId,username,display_name AS displayName,avatar_url AS avatarUrl,status,settings_json AS settingsJson FROM users WHERE id=?').get(userId),settings={...defaultSettings,...JSON.parse(user.settingsJson||'{}')};return {id:user.id,publicId:user.publicId,username:user.username,displayName:user.displayName,avatarUrl:user.avatarUrl,status:user.status,accentColor:/^#[0-9a-f]{6}$/i.test(settings.accentColor)?settings.accentColor:defaultSettings.accentColor,peerId,muted:Boolean(muted),deafened:Boolean(deafened),online:true}}
const leaveVoicePeer=socket=>{const peer=socket.voicePeer;if(!peer)return;voicePeers.delete(peer.peerId);if(peer.communityId)botVoiceObserver({communityId:peer.communityId,userId:peer.userId,channelId:null,previousChannelId:peer.channelId});const room=voiceRooms.get(peer.channelId);room?.delete(peer.peerId);if(![...(room?.values()||[])].some(other=>other.userId===peer.userId))stages.drop(peer.channelId,peer.userId);if(room?.size===0){voiceRooms.delete(peer.channelId);stages.clear(peer.channelId);voiceActivities.clear(peer.channelId)}else if(voiceActivities.has(peer.channelId)&&!voiceRoomUserIds(peer.channelId).includes(peer.userId)){voiceActivities.dropUser(peer.channelId,peer.userId);broadcastActivity(peer.channelId,peer.communityId)}const message=JSON.stringify({type:'voice-peer-left',peerId:peer.peerId});for(const other of room?.values()||[])if(other.socket.readyState===1)other.socket.send(message);socket.voicePeer=null;if(peer.communityId)notifyVoiceRooms(peer.communityId,peer.channelId);else if(peer.dmId){if(!room?.size)dmCalls.end(peer.dmId);notifyDmCall(peer.dmId);notifyDm(peer.dmId);notifyUsers(dmMemberIds(peer.dmId),{type:'dm-voice-updated',conversationId:peer.dmId})}}
// Members without Speak join and stay server-muted. Audio is peer-to-peer, so this is enforced by clients.
// Stage channels: only speakers may talk; the audience stays server-muted until a moderator invites them to speak.
const stageChannelQuery=db.prepare('SELECT stage FROM community_channels WHERE id=?'),stages=createStageStore({isStage:id=>stageChannelQuery.get(id)?.stage})
const voiceFlags=(peer,flags=voiceModeration.get(peer.communityId,peer.userId))=>peer.communityId&&(!can(peer.communityId,peer.userId,'speak',peer.channelId)||(stages.isStage(peer.channelId)&&!stages.isSpeaker(peer.channelId,peer.userId)))?{...flags,serverMuted:true}:flags
// Server-side voice eviction. The peer leaves the room on the server; the disconnect notice only tidies up honest clients.
const evictVoicePeer=(peer,reason)=>{if(!peer||peer.socket.voicePeer!==peer)return false;if(peer.socket.readyState===1)peer.socket.send(JSON.stringify({type:'voice-force-state',action:'disconnect'}));leaveVoicePeer(peer.socket);securityEvent('voice-evicted',{userId:peer.userId,communityId:peer.communityId,dmId:peer.dmId,channelId:peer.channelId,reason});return true}
// Removes a member's peers (userId null: everyone; channelId: only that room) from a community's voice rooms.
const evictVoice=(communityId,userId=null,channelId=null,reason='removed')=>{let count=0;for(const peer of [...voicePeers.values()])if(peer.communityId===Number(communityId)&&(userId==null||peer.userId===Number(userId))&&(channelId==null||peer.channelId===Number(channelId))&&evictVoicePeer(peer,reason))count++;return count}
// Voice rights are re-checked lazily (at most every 2 s per peer, and on every heartbeat), so bans, kicks, leaving, timeouts,
// role and override changes and DM blocks end voice access without each of those routes having to know about voice.
const voicePeerAllowed=peer=>{if(['banned','suspended'].includes(moderationFor(peer.userId)?.status))return false;if(peer.dmId)return Boolean(dmMembership(peer.dmId,peer.userId)&&messageRequests.canSend(peer.dmId,peer.userId)&&!deletedDm(peer.dmId)&&!personalNotes.is(peer.dmId)&&!dmBlocked(db,peer.dmId,peer.userId));return can(peer.communityId,peer.userId,'connect',peer.channelId)}
// TURN credentials only go to accounts that may join voice somewhere: an accepted DM, or a voice channel with Connect.
const mayUseVoice=userId=>!['banned','suspended'].includes(moderationFor(userId)?.status)&&(Boolean(db.prepare("SELECT 1 FROM direct_conversation_members WHERE user_id=? AND request_state='accepted' LIMIT 1").get(userId))||db.prepare("SELECT ch.id,ch.community_id AS communityId FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id AND m.user_id=? WHERE ch.kind='voice'").all(userId).some(channel=>can(channel.communityId,userId,'connect',channel.id)))
// voice-rooms-updated is coalesced per community: at most one event per 250 ms however many joins, leaves and state changes.
const voiceRoomUpdates=new Map()
// It only goes to members who can see one of the changed channels.
const notifyVoiceRooms=(communityId,channelId)=>{if(!communityId)return;let pending=voiceRoomUpdates.get(communityId);if(!pending){pending=new Set();voiceRoomUpdates.set(communityId,pending);const timer=setTimeout(()=>{voiceRoomUpdates.delete(communityId);const users=new Set();for(const id of pending)for(const user of cachedChannelViewerIds(communityId,id))users.add(user);notifyUsers([...users],{type:'voice-rooms-updated',communityId})},250);timer.unref?.()}pending.add(channelId)}
// Members who may see a channel. When @everyone has View Channel and no override denies it, that is every member;
// otherwise channelViewerIds resolves all members in one pass and the result is cached for 3 s, since typing and message events are frequent.
const channelViewerCache=new Map()
const cachedChannelViewerIds=(communityId,channelId)=>{
  communityId=Number(communityId);channelId=Number(channelId)
  const members=db.prepare('SELECT user_id AS id FROM community_members WHERE community_id=?').all(communityId).map(row=>row.id)
  const everyone=JSON.parse(db.prepare("SELECT permissions_json AS permissions FROM community_roles WHERE community_id=? AND name='@everyone'").get(communityId)?.permissions||'{}')||{}
  const denies=[...db.prepare('SELECT deny_json AS deny FROM community_channel_overrides WHERE channel_id=?').all(channelId),...db.prepare('SELECT deny_json AS deny FROM community_channel_member_overrides WHERE channel_id=?').all(channelId)].some(row=>JSON.parse(row.deny||'{}')?.viewChannel)
  if((everyone.viewChannel===true||everyone.administrator===true)&&!denies)return members
  const key=communityId+':'+channelId,cached=channelViewerCache.get(key)
  if(cached&&cached.until>Date.now())return cached.ids
  if(channelViewerCache.size>1000)channelViewerCache.clear()
  const ids=channelViewerIds(communityId,channelId);channelViewerCache.set(key,{ids,until:Date.now()+3000});return ids
}
// Only well-formed SDP descriptions and ICE candidates of bounded size are relayed between peers.
const voiceText=(value,max)=>value===undefined||value===null||typeof value==='string'&&value.length<=max
const voiceSignalPayload=({description,candidate})=>{
  if(description&&!candidate&&typeof description==='object'&&['offer','answer','pranswer','rollback'].includes(description.type)&&voiceText(description.sdp,40000))return {description:{type:description.type,sdp:description.sdp}}
  if(candidate&&!description&&typeof candidate==='object'&&typeof candidate.candidate==='string'&&candidate.candidate.length<=2048&&voiceText(candidate.sdpMid,64)&&voiceText(candidate.usernameFragment,256)&&(candidate.sdpMLineIndex===undefined||candidate.sdpMLineIndex===null||Number.isInteger(candidate.sdpMLineIndex)&&candidate.sdpMLineIndex>=0&&candidate.sdpMLineIndex<1024))return {candidate:{candidate:candidate.candidate,sdpMid:candidate.sdpMid,sdpMLineIndex:candidate.sdpMLineIndex,usernameFragment:candidate.usernameFragment}}
  return null
}
const checkVoicePeer=(peer,force=false)=>{if(!peer)return false;const now=Date.now();if(!force&&peer.checkedAt&&now-peer.checkedAt<2000)return true;if(voicePeerAllowed(peer)){peer.checkedAt=now;return true}evictVoicePeer(peer,'access-revoked');return false}
const friendIds=userId=>db.prepare('SELECT CASE WHEN user_one_id=? THEN user_two_id ELSE user_one_id END AS id FROM friendships WHERE user_one_id=? OR user_two_id=?').all(userId,userId,userId).map(row=>row.id)

const communityPeerIds=userId=>db.prepare('SELECT DISTINCT peer.user_id AS id FROM community_members mine JOIN community_members peer ON peer.community_id=mine.community_id WHERE mine.user_id=? AND peer.user_id<>?').all(userId,userId).map(row=>row.id)
let botPresenceObserver=()=>{};
// Voice joins and leaves are reported to bots as VOICE_STATE_UPDATE gateway events.
let botVoiceObserver=()=>{};
// Online changes carry the status, so apps can show them without asking for the whole member list. Invisible people always look offline.
const presenceDetails=payload=>{const status=db.prepare('SELECT status FROM users WHERE id=?').get(payload.userId)?.status;return payload.online&&status!=='invisible'?{...payload,status}:{...payload,online:false,mobile:false}};
const notifyUsers=(userIds,payload)=>{if(payload.type==='presence-updated'){botPresenceObserver(payload.userId);payload=presenceDetails(payload)}if(payload.type==='profile-updated'&&payload.userId)refreshVoiceProfile(Number(payload.userId));const message=JSON.stringify(payload);for(const id of new Set(userIds)){for(const socket of socketClients.get(id)||[]){if(socket.readyState===1)socket.send(message)}}}
const notifyFriendChange=(...userIds)=>notifyUsers(userIds,{type:'friends-updated'})
const dmMemberIds=conversationId=>db.prepare('SELECT user_id AS id FROM direct_conversation_members WHERE conversation_id=?').all(conversationId).map(row=>row.id)
const notifyDm=conversationId=>notifyUsers(dmMemberIds(conversationId),{type:'dms-updated',conversationId})
const dmMembership=(conversationId,userId)=>db.prepare("SELECT * FROM direct_conversation_members WHERE conversation_id=? AND user_id=? AND request_state='accepted'").get(conversationId,userId)
// profileVisibility decides who sees someone's full profile: friends and everyone they share a community with, only friends and
// communities of up to 200 members, or friends alone. Everyone else gets it without the details below. profileFor() applies that
// for one viewer; fullDmUser() is only for the person, their friends and staff.
const smallCommunitySize=200
const profileVisibility=row=>{try{const value=JSON.parse(row.settings_json||row.settingsJson||'{}').profileVisibility;return settingRules.profileVisibility(value)?value:'communities'}catch{return 'friends'}}
const withoutLimitedDetails=profile=>({...profile,profileLimited:true,localTimeOffset:null,settings:{...profile.settings,aboutMe:''}})
const areFriends=(one,two)=>Boolean(db.prepare('SELECT 1 FROM friendships WHERE user_one_id=? AND user_two_id=?').get(Math.min(one,two),Math.max(one,two)))
const smallCommunityPeerIds=userId=>db.prepare('SELECT DISTINCT peer.user_id AS id FROM community_members mine JOIN community_members peer ON peer.community_id=mine.community_id WHERE mine.user_id=? AND peer.user_id<>? AND (SELECT COUNT(*) FROM community_members size WHERE size.community_id=mine.community_id)<=?').all(userId,userId,smallCommunitySize).map(row=>row.id)
const shareCommunity=(one,two,maxSize)=>Boolean(db.prepare('SELECT 1 FROM community_members a JOIN community_members b ON b.community_id=a.community_id WHERE a.user_id=? AND b.user_id=? AND (? IS NULL OR (SELECT COUNT(*) FROM community_members size WHERE size.community_id=a.community_id)<=?) LIMIT 1').get(one,two,maxSize,maxSize))
const maySeeDetails=(row,viewerId)=>{
  if(row.is_bot||row.id===viewerId||areFriends(row.id,viewerId))return true
  const visibility=profileVisibility(row)
  return visibility!=='friends'&&shareCommunity(row.id,viewerId,visibility==='small-communities'?smallCommunitySize:null)
}
// Strangers (not friends, no server in common) always get the limited profile, whatever its owner chose.
const profileFor=(row,viewerId)=>maySeeDetails(row,viewerId)?fullDmUser(row):{...withoutLimitedDetails(fullDmUser(row)),stranger:!shareCommunity(row.id,viewerId,null)}
const notifyProfileUpdated=row=>{
  const visibility=row.is_bot?'communities':profileVisibility(row),peers=communityPeerIds(row.id),full=fullDmUser(row)
  const allowed=new Set([row.id,...friendIds(row.id),...(visibility==='communities'?peers:visibility==='small-communities'?smallCommunityPeerIds(row.id):[])])
  notifyUsers([...allowed],{type:'profile-updated',userId:row.id,user:full})
  const others=peers.filter(id=>!allowed.has(id));if(others.length)notifyUsers(others,{type:'profile-updated',userId:row.id,user:withoutLimitedDetails(full)})
}
// Becoming or no longer being friends can change how much of a profile each side sees, so open views are refreshed.
const notifyFriendProfiles=(one,two)=>{for(const [id,viewerId] of [[one,two],[two,one]]){const row=db.prepare('SELECT * FROM users WHERE id=? AND deleted_at IS NULL').get(id);if(row)notifyUsers([viewerId],{type:'profile-updated',userId:id,user:profileFor(row,viewerId)})}}
// botVerified is 2 for the official Mooted account, which shows an Official tag instead of a bot one.
const fullDmUser=row=>{const settings={...defaultSettings,...JSON.parse(row.settings_json||'{}')};return {id:row.id,bot:Boolean(row.is_bot),botVerified:row.is_bot&&row.bot_verified===OFFICIAL_LEVEL?OFFICIAL_LEVEL:Boolean(row.is_bot&&row.bot_verified),publicId:row.public_id,serverTag:serverTagFor(row.id),username:row.username,displayName:row.display_name,avatarUrl:row.avatar_url||'',badges:userBadges(row),plusSince:plusSinceForUser(row.id),decorations:decorationsFor(row),bannerUrl:profileBannerFor(row),localTimeOffset:profileLocalTimeFor(row),status:row.status==='invisible'?'offline':row.status||'online',customStatus:row.custom_status||'',pronouns:row.pronouns||'',profileLimited:false,createdAt:row.created_at,online:isConnected(row.id)&&row.status!=='invisible',mobile:onMobile(row.id,row.status),accentColor:safeAccent(settings.accentColor)||defaultSettings.accentColor,settings:{badgePreferences:normaliseBadgePreferences(settings.badgePreferences),profileTabs:normaliseProfileTabs(settings.profileTabs),profileTheme:PROFILE_THEMES_ENABLED?normaliseProfileTheme(settings.profileTheme):defaultProfileTheme,aboutMe:String(settings.aboutMe||''),accentColor:safeAccent(settings.accentColor)||defaultSettings.accentColor}}}
if(!db.prepare('PRAGMA table_info(user_moderation)').all().some(c=>c.name==='restriction_expiries_json'))db.exec("ALTER TABLE user_moderation ADD COLUMN restriction_expiries_json TEXT NOT NULL DEFAULT '{}'");
const moderationFor=userId=>effectiveModeration(db.prepare('SELECT * FROM user_moderation WHERE user_id=?').get(userId))
setInterval(()=>expireRestrictions(db,notifyUsers),15000).unref();
const deletedAvatar='/default-avatars/orange.webp'; // the orange Mooted logo
const unavailableProfile=db.prepare(`SELECT 1 FROM users u LEFT JOIN user_moderation m ON m.user_id=u.id
  WHERE u.id=? AND (u.deleted_at IS NOT NULL OR (m.status='banned'
    AND (m.expires_at IS NULL OR datetime(m.expires_at)>CURRENT_TIMESTAMP)
    AND datetime(COALESCE(m.banned_at,m.updated_at))<=datetime('now','-14 days')))`);
const isDeletedProfile=id=>Boolean(unavailableProfile.get(id));
const webhookAccount={get:id=>db.prepare("SELECT id,display_name AS name,avatar_url AS avatarUrl,settings_json AS settingsJson FROM users WHERE id=? AND is_bot=1 AND email LIKE 'webhook-%@webhooks.mooted.invalid'").get(id)};
// A webhook can use another name and picture for one message. Outside pictures go through the image proxy.
const webhookLookRow=(messageId,userId)=>db.prepare("SELECT webhook_name AS name,webhook_avatar_url AS picture FROM community_messages WHERE id=? AND user_id=? AND (webhook_name<>'' OR webhook_avatar_url<>'')").get(Number(messageId)||0,Number(userId)||0);
const webhookLook=(messageId,userId)=>{
  const row=webhookLookRow(messageId,userId);if(!row)return null
  return {...(row.name?{displayName:row.name,username:row.name}:{}),...(row.picture?{avatarUrl:row.picture.startsWith(siteOrigin+'/')?row.picture.slice(siteOrigin.length):'/api/image-proxy?url='+encodeURIComponent(row.picture)}:{})}
};
const isWebhookAccount=id=>Boolean(webhookAccount.get(Number(id)||0));
const officialAccount=installOfficialAccount({db,passwordHash:dummyPasswordHash,makePublicId,notifyDm,origin:siteOrigin});
const dmHasDeletedPeer=db.prepare(`SELECT m.user_id FROM direct_conversation_members m
  JOIN direct_conversations c ON c.id=m.conversation_id WHERE c.id=? AND c.is_group=0`);
const deletedDm=id=>dmHasDeletedPeer.all(id).some(member=>isDeletedProfile(member.user_id)||isWebhookAccount(member.user_id)||officialAccount.is(member.user_id));

const accountMediaDirectories={'uploads':uploadDir,'note-uploads':noteUploadDir,'community-uploads':communityUploadDir};
db.exec(`CREATE TABLE IF NOT EXISTS deleted_account_signins (
  id INTEGER PRIMARY KEY AUTOINCREMENT, email_digest TEXT NOT NULL,
  username_digest TEXT NOT NULL, password_hash TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS deleted_signins_email ON deleted_account_signins(email_digest);
CREATE INDEX IF NOT EXISTS deleted_signins_username ON deleted_account_signins(username_digest);`);
// These rows hold a password hash and identifier digests of an account that no longer exists, only to answer
// "Account deleted" once. They now expire after 30 days; rows from before get 30 days from the first
// start with this change.
if(!db.prepare('PRAGMA table_info(deleted_account_signins)').all().some(column=>column.name==='expires'))db.exec('ALTER TABLE deleted_account_signins ADD COLUMN expires INTEGER NOT NULL DEFAULT 0')
const deletedSigninDays=30
db.prepare('UPDATE deleted_account_signins SET expires=? WHERE expires=0').run(Date.now()+deletedSigninDays*864e5)
const pruneDeletedSignins=()=>{try{db.prepare('DELETE FROM deleted_account_signins WHERE expires<=?').run(Date.now())}catch(error){console.error('Could not prune deleted sign-in notices:',error.message)}}
pruneDeletedSignins();setInterval(pruneDeletedSignins,3600000).unref()
const deletedSigninDigest=identifier=>tokenHash('deleted-account-signin:'+identifier.toLowerCase());
async function takeDeletedSigninNotice(identifier,password){
  if(!identifier||!password||Buffer.byteLength(password,'utf8')>72)return false;
  const digest=deletedSigninDigest(identifier);
  const entries=db.prepare('SELECT id,password_hash FROM deleted_account_signins WHERE (email_digest=? OR username_digest=?) AND expires>? ORDER BY id DESC').all(digest,digest,Date.now());
  for(const entry of entries){
    if(await passwords.compare(password,entry.password_hash)){
      return Boolean(db.prepare('DELETE FROM deleted_account_signins WHERE id=?').run(entry.id).changes);
    }
  }
  return false;
}
function retireAccount(user,{staffDeletion=false}={}){
  eraseAccountData(db,user,accountMediaDirectories,uniquePublicId,()=>{
    if(staffDeletion){
      if(user.password_hash&&!user.is_bot)db.prepare('INSERT INTO deleted_account_signins(email_digest,username_digest,password_hash,expires) VALUES(?,?,?,?)')
        .run(deletedSigninDigest(user.email),deletedSigninDigest(user.username),user.password_hash,Date.now()+deletedSigninDays*864e5);
    }else{
      db.prepare('INSERT INTO account_deletion_receipts(email,expires) VALUES(?,?)').run(user.email,Date.now()+7*86400000);
    }
  },{purgeContent:staffDeletion});
  for(const socket of socketClients.get(user.id)||[])socket.close(1008,'Account deleted');
  if(staffDeletion)notifyUsers([...socketClients.keys()],{type:'communities-updated'});
  notifyUsers([...socketClients.keys()],{type:'state-updated'});
}

// Mask public identity payloads without changing stored message history or staff records.
app.use('/api',(req,res,next)=>{
  if(req.path.startsWith('/staff/')||req.path==='/me'||req.path.startsWith('/me/'))return next();
  const json=res.json.bind(res);
  res.json=payload=>{
    const checked=new Map(),webhooks=new Map();
    const deleted=id=>{
      if(!Number.isSafeInteger(id)||id<=0)return false;
      if(!checked.has(id))checked.set(id,isDeletedProfile(id));
      return checked.get(id);
    };
    const mask=value=>{
      if(!value||typeof value!=='object')return;
      if(Array.isArray(value)){value.forEach(mask);return}
      if(typeof value.displayName==='string'){
        const id=Number(value.userId??value.id);
        if(Number.isSafeInteger(id)&&id>0){
          if(!webhooks.has(id))webhooks.set(id,webhookAccount.get(id)||null);
          const hook=webhooks.get(id);
          if(hook){const avatarUrl=hook.avatarUrl||defaultAvatarUrl(id),accent=safeAccent(JSON.parse(hook.settingsJson||'{}').accentColor)||defaultAvatarAccents[avatarUrl]||'#625bea';
            Object.assign(value,{webhook:true,bot:true,botVerified:false,displayName:hook.name,username:hook.name,avatarUrl,accentColor:accent,badges:[],bannerUrl:'',pronouns:'',customStatus:'',...('content' in value?{}:{createdAt:undefined,joinedAt:undefined}),serverTag:null,settings:{accentColor:accent,profileTheme:{enabled:false},aboutMe:''}});
            if('content' in value)Object.assign(value,webhookLook(value.id,id));
          }
        }
      }
      if(typeof value.displayName==='string'&&deleted(value.userId??value.id)){
        Object.assign(value,{displayName:'Deleted User',avatarUrl:deletedAvatar,deleted:true});
        for(const [key,replacement] of Object.entries({username:'Deleted User#0000',status:'offline',online:false,settings:{},settingsJson:'{}',badges:[],badgesJson:'[]',bannerUrl:'',customStatus:'',pronouns:'',roleIds:[],bot:false,botVerified:false})){
          if(key in value)value[key]=replacement;
        }
      }
      if(value.replyToId&&value.replyUserId&&typeof value.replyDisplayName==='string'){const look=webhookLook(value.replyToId,value.replyUserId);if(look?.displayName)value.replyDisplayName=value.replyUsername=look.displayName;if(look?.avatarUrl)value.replyAvatarUrl=look.avatarUrl}
      if(deleted(value.replyUserId)){
        value.replyDisplayName='Deleted User';value.replyUsername='Deleted User#0000';value.replyAvatarUrl=deletedAvatar;
      }
      Object.values(value).forEach(mask);
      // Bot API messages keep their author in an object of its own.
      if('content' in value&&value.author?.webhook){const look=webhookLookRow(value.id,value.author.id);if(look?.name)value.author.displayName=value.author.username=look.name;if(look?.picture)value.author.avatarUrl=look.picture}
    };
    mask(payload);
    return json(payload);
  };
  next();
});
const requireUser=(req,res,next)=>{const user=currentUser(req);if(!user)return res.status(401).json({error:'Not authenticated.'});const moderation=moderationFor(user.id);if(['suspended','banned'].includes(moderation?.status))return res.status(403).json({error:moderation.status==='banned'?'This account has been banned.':'This account is temporarily suspended.'});req.user=user;req.moderation=moderation;next()}
// Whether a request carries a bot or sign-in key that works. Only asked while its address is paused.
const knownApiKey=req=>{const [,kind,value]=/^(Bot|Bearer) (m(?:bot|access)_[\w-]{20,100})$/.exec(String(req.headers.authorization||''))||[];if(!value)return false;const hash=crypto.createHash('sha256').update(value).digest('hex');return kind==='Bot'?Boolean(db.prepare('SELECT 1 FROM developer_bots WHERE token_hash=?').get(hash)):Boolean(db.prepare('SELECT 1 FROM oauth_tokens WHERE access_hash=? AND revoked=0 AND expires>?').get(hash,Date.now()))}
installApiSessionProtection(app,{currentUser,hasStaffAccess,refusals:createRefusalGuard({knownKey:knownApiKey,isStaff:hasStaffAccess})});
if(!db.prepare('PRAGMA table_info(reports)').all().some(c=>c.name==='direct_message_id'))db.exec('ALTER TABLE reports ADD COLUMN direct_message_id INTEGER REFERENCES direct_messages(id) ON DELETE SET NULL');
for(const [name,type] of [['report_kind',"TEXT NOT NULL DEFAULT ''"],['message_snapshot',"TEXT NOT NULL DEFAULT ''"]])if(!db.prepare('PRAGMA table_info(reports)').all().some(c=>c.name===name))db.exec('ALTER TABLE reports ADD COLUMN '+name+' '+type);
installStaffAudit({app,db,currentUser});
app.use('/api',(req,res,next)=>{const user=currentUser(req);if(!user||!['banned','suspended'].includes(moderationFor(user.id)?.status))return next();const allowed=(req.method==='GET'&&['/me','/account/standing','/account-switch'].includes(req.path))||(req.method==='POST'&&['/login','/logout','/account-switch/switch','/account-switch/remove'].includes(req.path))/* Appeals: their own support requests, and the bug board anyone can read. */||/^\/support\//i.test(req.path)||(req.method==='GET'&&/^\/bugs(?:\/|$)/i.test(req.path));if(allowed)return next();return res.status(403).json({error:'This account can only access its account status.'})});

app.get('/api/voice/config',requireUser,async(req,res)=>res.json(await voiceRelay(req.user.id,{turn:mayUseVoice(req.user.id)})));
app.get('/api/server-tags',requireUser,(req,res)=>res.json({selected:serverTagFor(req.user.id),tags:db.prepare('SELECT t.*,c.name AS communityName,c.icon_url AS iconUrl FROM server_tags t JOIN communities c ON c.id=t.community_id JOIN community_members m ON m.community_id=c.id WHERE m.user_id=? ORDER BY c.name').all(req.user.id)}))
app.get('/api/server-tags/communities/:id',requireUser,(req,res)=>{const community=db.prepare('SELECT c.* FROM communities c JOIN server_tags t ON t.community_id=c.id WHERE c.id=?').get(Number(req.params.id));if(!community)return res.status(404).json({error:'This server tag is no longer available.'});const joined=Boolean(communityMembership(community.id,req.user.id));/* A tag's community card is for its members and, once someone wears the tag, for the people who can see it on them; tags nobody wears are not readable by ID. */if(!joined&&!db.prepare('SELECT 1 FROM user_server_tags WHERE community_id=? LIMIT 1').get(community.id))return res.status(404).json({error:'This server tag is no longer available.'});res.json({community:{id:community.id,name:community.name,description:community.description||'',iconUrl:community.icon_url||'',bannerUrl:community.banner_url||'',createdAt:community.created_at,verified:Boolean(community.verified),discoverable:inDiscovery(community),invitesPaused:invitesPaused(community),...communityLiveCounts(community.id),joined}})})
app.get('/api/channel-mentions/:id',requireUser,(req,res)=>{const value=String(req.params.id);if(!/^\d{1,20}$/.test(value))return res.status(400).json({error:'Invalid channel.'});const channel=db.prepare('SELECT ch.*,c.name AS communityName,c.icon_url AS communityIcon FROM community_channels ch JOIN communities c ON c.id=ch.community_id WHERE ch.public_id=? OR CAST(ch.id AS TEXT)=? ORDER BY CASE WHEN ch.public_id=? THEN 0 ELSE 1 END LIMIT 1').get(value,value,value);if(!channel||!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(channel.community_id,req.user.id)||!can(channel.community_id,req.user.id,'viewChannel',channel.id))return res.status(404).json({error:'Channel unavailable.'});res.json({channel:{id:channel.id,name:channel.name,kind:channel.kind,communityId:channel.community_id,communityName:channel.communityName,communityIcon:channel.communityIcon||''}})})
// Public profile of someone you already know (friend, shared community or DM, or a pending friend request), for full profile views.
const githubProfile = registerGitHubConnections({app, db, requireUser, siteOrigin, sessionKey: req => tokenHash(req.cookies[cookieName])});
const websiteProfile = registerWebsiteConnections({app, db, requireUser, sessionKey: req => tokenHash(req.cookies[cookieName])});
// Whether two people already share something (friends, a server, a DM or a friend request); strangers' profiles stay private.
const knownUser=(viewerId,id)=>Boolean(friendIds(viewerId).includes(id)||communityPeerIds(viewerId).includes(id)||db.prepare('SELECT 1 FROM direct_conversation_members a JOIN direct_conversation_members b ON b.conversation_id=a.conversation_id WHERE a.user_id=? AND b.user_id=? LIMIT 1').get(viewerId,id)||db.prepare('SELECT 1 FROM friend_requests WHERE (sender_id=? AND receiver_id=?) OR (sender_id=? AND receiver_id=?) LIMIT 1').get(viewerId,id,id,viewerId))
// Somebody the viewer only knows from what they wrote in a server, for example before leaving it.
const wroteWhereViewerReads=(viewerId,id)=>db.prepare("SELECT ch.id,ch.community_id FROM community_members m JOIN community_channels ch ON ch.community_id=m.community_id WHERE m.user_id=? AND (EXISTS(SELECT 1 FROM community_messages cm WHERE cm.channel_id=ch.id AND cm.user_id=?) OR ch.kind='forum' AND EXISTS(SELECT 1 FROM community_forum_posts p WHERE p.channel_id=ch.id AND (p.user_id=? OR EXISTS(SELECT 1 FROM community_forum_replies r WHERE r.post_id=p.id AND r.user_id=?))))").all(viewerId,id,id,id).some(channel=>can(channel.community_id,viewerId,'viewChannel',channel.id)&&can(channel.community_id,viewerId,'readHistory',channel.id))
// They get the stranger's profile, without whether the person is online.
const strangerProfile=(row,viewerId)=>({...profileFor(row,viewerId),online:false,status:'offline',mobile:false,customStatus:''})
// The person behind a typed <@id>, by public or internal ID.
app.get('/api/user-mentions/:id',requireUser,(req,res)=>{const value=String(req.params.id);if(!/^\d{1,20}$/.test(value))return res.status(400).json({error:'Invalid user.'});const row=db.prepare('SELECT * FROM users WHERE (public_id=? OR CAST(id AS TEXT)=?) AND deleted_at IS NULL ORDER BY CASE WHEN public_id=? THEN 0 ELSE 1 END LIMIT 1').get(value,value,value);if(!row||(row.id!==req.user.id&&(usersBlocked(db,req.user.id,row.id)||!knownUser(req.user.id,row.id))))return res.status(404).json({error:'User not found.'});res.set('Cache-Control','no-store');res.json({user:profileFor(row,req.user.id)})})
// Who made a bot, for its profile. The same people who can open that profile may ask; a public bot's Discovery page says it to everyone.
app.get('/api/bots/:id/creator',requireUser,(req,res)=>{const id=Number(req.params.id),bot=Number.isSafeInteger(id)&&id>0?db.prepare('SELECT b.public,a.owner_id,b.discovery_json FROM developer_bots b JOIN developer_applications a ON a.id=b.application_id AND a.deleted_at IS NULL JOIN users u ON u.id=b.user_id WHERE b.user_id=? AND u.deleted_at IS NULL').get(id):null;if(!bot||!bot.public&&bot.owner_id!==req.user.id&&!knownUser(req.user.id,id))return res.status(404).json({error:'Bot not found.'});let listing={};try{listing=JSON.parse(bot.discovery_json||'{}')||{}}catch{}res.json({creator:listedCreator(db,listing,bot.owner_id)})})
app.get('/api/users/:id/profile',requireUser,async(req,res)=>{const id=Number(req.params.id);if(!Number.isSafeInteger(id)||id<=0)return res.status(400).json({error:'Invalid user.'});const row=db.prepare('SELECT * FROM users WHERE id=? AND deleted_at IS NULL').get(id);if(!row)return res.status(404).json({error:'User not found.'});if(id!==req.user.id){if(usersBlocked(db,req.user.id,id))return res.status(404).json({error:'User not found.'});if(!knownUser(req.user.id,id)){if(row.is_bot||!wroteWhereViewerReads(req.user.id,id))return res.status(404).json({error:'User not found.'});return res.set('Cache-Control','no-store').json({user:{...strangerProfile(row,req.user.id),githubConnection:null,websiteConnection:null,twitchConnection:null}})}}res.set('Cache-Control','no-store');const connections=!row.is_bot&&maySeeDetails(row,req.user.id);if(connections)await githubProfile.refresh(id);res.json({user:{...profileFor(row,req.user.id),githubConnection:connections?githubProfile(id):null,websiteConnection:connections?websiteProfile(id):null,twitchConnection:connections?twitch.profile(id):null}})})
app.get('/api/users/:id/mutual-friends',requireUser,(req,res)=>{const id=Number(req.params.id);if(!Number.isSafeInteger(id)||id<=0)return res.status(400).json({error:'Invalid user.'});if(id===req.user.id)return res.json({friends:[]});const profile=db.prepare('SELECT settings_json FROM users WHERE id=? AND deleted_at IS NULL').get(id);if(!profile||JSON.parse(profile.settings_json||'{}').showMutualFriends===false)return res.json({friends:[]});if(db.prepare('SELECT 1 FROM user_blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?)').get(req.user.id,id,id,req.user.id))return res.json({friends:[]});const mine=new Set(friendIds(req.user.id)),ids=friendIds(id).filter(friendId=>mine.has(friendId)&&friendId!==req.user.id&&friendId!==id);if(!ids.length)return res.json({friends:[]});const rows=db.prepare(`SELECT id,public_id AS publicId,username,display_name AS displayName,avatar_url AS avatarUrl FROM users WHERE id IN (${ids.map(()=>'?').join(',')}) AND id NOT IN (SELECT blocked_id FROM user_blocks WHERE blocker_id=?) AND id NOT IN (SELECT blocker_id FROM user_blocks WHERE blocked_id=?) ORDER BY display_name COLLATE NOCASE,id`).all(...ids,req.user.id,req.user.id);res.json({friends:rows})})
app.get('/api/users/:id/mutual-communities',requireUser,(req,res)=>{const id=Number(req.params.id);if(!Number.isSafeInteger(id)||id<=0)return res.status(400).json({error:'Invalid user.'});if(id===req.user.id||usersBlocked(db,req.user.id,id))return res.json({communities:[]});const communities=db.prepare('SELECT c.id,c.name,c.icon_url AS iconUrl,(SELECT COUNT(*) FROM community_members everyone WHERE everyone.community_id=c.id) AS memberCount FROM communities c JOIN community_members me ON me.community_id=c.id AND me.user_id=? JOIN community_members other ON other.community_id=c.id AND other.user_id=? ORDER BY c.name COLLATE NOCASE,c.id').all(req.user.id,id);res.json({communities})})
const visibleServerTag=(viewerId,userId)=>{const tag=serverTagFor(userId);return tag&&!isDeletedProfile(userId)&&!usersBlocked(db,viewerId,userId)?tag:null}
app.get('/api/server-tags/users/:id',requireUser,(req,res)=>res.json({tag:visibleServerTag(req.user.id,Number(req.params.id))}))
// The tags of everyone on screen in one request, instead of one request per person.
app.get('/api/server-tags/users',requireUser,(req,res)=>{const ids=[...new Set(String(req.query.ids||'').split(',').map(Number))].filter(id=>Number.isSafeInteger(id)&&id>0).slice(0,100);res.json({tags:Object.fromEntries(ids.map(id=>[id,visibleServerTag(req.user.id,id)]))})})
app.put('/api/server-tags/selected',requireUser,(req,res)=>{const id=Number(req.body.communityId);if(id&&!db.prepare('SELECT 1 FROM server_tags t JOIN community_members m ON m.community_id=t.community_id WHERE t.community_id=? AND m.user_id=?').get(id,req.user.id))return res.status(403).json({error:'Choose a tag from a server you belong to.'});if(id)db.prepare('INSERT INTO user_server_tags(user_id,community_id) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET community_id=excluded.community_id').run(req.user.id,id);else db.prepare('DELETE FROM user_server_tags WHERE user_id=?').run(req.user.id);notifyUsers([...new Set([req.user.id,...friendIds(req.user.id),...communityPeerIds(req.user.id)])],{type:'server-tag-updated'});res.json({tag:serverTagFor(req.user.id)})})
app.get('/api/communities/:id/server-tag',requireUser,(req,res)=>{if(!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(Number(req.params.id),req.user.id))return res.status(403).json({error:'Not a member.'});res.json({tag:db.prepare('SELECT * FROM server_tags WHERE community_id=?').get(Number(req.params.id))||null})})
app.put('/api/communities/:id/server-tag',requireUser,(req,res)=>{const id=Number(req.params.id);if(!can(id,req.user.id,'manageCommunity'))return denyPermission(res,'manageCommunity');const name=String(req.body.name||'').trim().toUpperCase(),badge=String(req.body.badge||''),color=({"gem":"#86d3ec","crown":"#e9c56a","leaf":"#97bf59","bolt":"#e7c75e","snail":"#c99060","bee":"#edc563","flower":"#de91c5","star":"#e6c269","heart":"#ec99bd","skull":"#bec4d1","clover":"#7bbe77","frog":"#8ebc75","dog":"#c99a68","sword":"#b1bccb","flame":"#e28a56","drop":"#58acd0","moon":"#a991d2","mushroom":"#d9758a"})[badge]||'#88ab51';if(name&&(!/^[A-Z0-9]{1,4}$/.test(name)||blockedCommunityName(name)||!["gem","crown","leaf","bolt","snail","bee","flower","star","heart","skull","clover","frog","dog","sword","flame","drop","moon","mushroom"].includes(badge)||!/^#[0-9a-f]{6}$/i.test(color)))return res.status(400).json({error:'Use 1–4 letters or numbers, a badge, and a valid colour.'});const old=db.prepare('SELECT name FROM server_tags WHERE community_id=?').get(id);db.transaction(()=>{if(old?.name!==name)db.prepare('DELETE FROM user_server_tags WHERE community_id=?').run(id);if(name)db.prepare('INSERT INTO server_tags(community_id,name,badge,color) VALUES(?,?,?,?) ON CONFLICT(community_id) DO UPDATE SET name=excluded.name,badge=excluded.badge,color=excluded.color').run(id,name,badge,color);else db.prepare('DELETE FROM server_tags WHERE community_id=?').run(id)})();notifyCommunity(id,{type:'server-tag-updated',communityId:id});res.json({tag:db.prepare('SELECT * FROM server_tags WHERE community_id=?').get(id)||null})})

const klipyKey=process.env.KLIPY_API_KEY||''
const normaliseKlipyGif=item=>{const formats=item?.media_formats||item?.media||{},full=formats.gif||formats.mediumgif||formats.webp||Object.values(formats)[0],preview=formats.tinygif||formats.nanogif||formats.webp||full,dims=full?.dims||preview?.dims||[];if(!item?.id||!full?.url)return null;return{id:String(item.id),title:String(item.title||'GIF'),url:full.url,previewUrl:preview?.url||full.url,width:Number(dims[0])||0,height:Number(dims[1])||0}}
const safeKlipyUrl=value=>{try{const url=new URL(String(value));return url.protocol==='https:'&&/(^|\.)klipy\.com$/i.test(url.hostname)?url.href:''}catch{return''}}
const safeFavouriteGifUrl=value=>{try{const url=new URL(String(value)),host=url.hostname.toLowerCase();return url.protocol==='https:'&&(/\.gif$/i.test(url.pathname)||/(^|\.)(klipy\.com|giphy\.com|tenor\.com|imgur\.com)$/i.test(host))?url.href:''}catch{return''}}
// Only GIF provider hosts become an inline image that loads for every viewer: a .gif link on any other host would reveal
// each viewer's IP address, user agent and reading time to whoever runs that host. Other links stay plain links.
const gifEmbedFromText=async value=>{const urls=String(value||'').match(/https?:\/\/[^\s<>"']+/gi)||[];for(const raw of urls){try{const url=new URL(raw.replace(/[),.!?]+$/,'')),host=url.hostname.toLowerCase(),direct=/\.gif$/i.test(url.pathname),provider=/(^|\.)(?:klipy\.com|giphy\.com|tenor\.com|imgur\.com)$/.test(host),gifCdn=/^(?:media\d*|cdn|i)\.(?:klipy\.com|giphy\.com|tenor\.com|imgur\.com)$/.test(host);if(url.protocol==='https:'&&provider&&(direct||gifCdn))return url.href;const share=url.protocol==='https:'&&/(^|\.)klipy\.com$/i.test(host)&&url.pathname.match(/^\/gifs\/([^/]+)\/?$/i);if(share&&klipyKey){const lookup=new URL('https://api.klipy.com/v2/search');lookup.searchParams.set('key',klipyKey);lookup.searchParams.set('q',decodeURIComponent(share[1]).replace(/-/g,' '));lookup.searchParams.set('country','GB');lookup.searchParams.set('locale','en_GB');lookup.searchParams.set('contentfilter','high');lookup.searchParams.set('media_filter','gif,tinygif');lookup.searchParams.set('limit','12');const response=await fetch(lookup,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(2000)});if(response.ok){const data=await response.json(),items=data.results||data.data?.data||[],normalised=items.map(normaliseKlipyGif).filter(Boolean),slug=share[1].toLowerCase(),match=normalised.find(item=>String(item.url).toLowerCase().includes(slug))||normalised[0];if(match?.url)return match.url}}}catch(error){console.error('GIF link resolution failed:',error.message)}}return''}
app.get('/api/gifs',requireUser,async(req,res)=>{if(!klipyKey)return res.status(503).json({error:'GIF search is not configured.'});const query=String(req.query.q||'').trim().slice(0,100),position=String(req.query.pos||'').slice(0,300),endpoint=query?'search':'featured',url=new URL(`https://api.klipy.com/v2/${endpoint}`);url.searchParams.set('key',klipyKey);url.searchParams.set('country','GB');url.searchParams.set('locale','en_GB');url.searchParams.set('contentfilter','high');url.searchParams.set('media_filter','gif,tinygif');url.searchParams.set('limit','24');if(query)url.searchParams.set('q',query);if(position)url.searchParams.set('pos',position);try{const response=await fetch(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(8000)});if(!response.ok)throw new Error(`KLIPY ${response.status}`);const data=await response.json(),gifs=(data.results||data.data?.data||[]).map(normaliseKlipyGif).filter(Boolean);res.json({gifs,next:String(data.next||data.data?.next||'')})}catch(error){console.error('KLIPY request failed:',error.message);res.status(502).json({error:'GIFs could not be loaded right now.'})}})
registerEmojiFavourites({app,db,requireUser,notifyUsers});
app.get('/api/gifs/favourites',requireUser,(req,res)=>{const gifs=db.prepare('SELECT gif_id AS id,title,url,preview_url AS previewUrl,width,height FROM gif_favourites WHERE user_id=? ORDER BY created_at DESC').all(req.user.id);res.json({gifs})})
app.put('/api/gifs/favourites/:id',requireUser,(req,res)=>{const id=String(req.params.id||'').slice(0,100),url=safeFavouriteGifUrl(req.body.url),previewUrl=safeFavouriteGifUrl(req.body.previewUrl||req.body.url);if(!id||!url||!previewUrl)return res.status(400).json({error:'Choose a valid GIF.'});db.prepare('INSERT INTO gif_favourites(user_id,gif_id,title,url,preview_url,width,height) VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id,gif_id) DO UPDATE SET title=excluded.title,url=excluded.url,preview_url=excluded.preview_url,width=excluded.width,height=excluded.height,created_at=CURRENT_TIMESTAMP').run(req.user.id,id,String(req.body.title||'GIF').slice(0,200),url,previewUrl,Math.max(0,Number(req.body.width)||0),Math.max(0,Number(req.body.height)||0));notifyUsers([req.user.id],{type:'gif-favourites-updated'});res.status(204).end()})
app.delete('/api/gifs/favourites/:id',requireUser,(req,res)=>{db.prepare('DELETE FROM gif_favourites WHERE user_id=? AND gif_id=?').run(req.user.id,String(req.params.id||''));notifyUsers([req.user.id],{type:'gif-favourites-updated'});res.status(204).end()})
app.get('/api/link-preview',requireUser,async(req,res)=>{
  try{res.json(await websitePreview(String(req.query.url||''),req.user.id))}catch{res.status(400).json({error:'Preview unavailable.'})}
})
// Outside pictures in messages, passed on so the site that hosts them never sees the viewer's IP address.
app.get('/api/image-proxy',requireUser,async(req,res)=>{
  try{const {type,body}=await remoteImage(String(req.query.url||''),req.user.id);res.set({'Content-Type':type,'Cache-Control':'private, max-age=86400','Content-Security-Policy':"default-src 'none'; sandbox",'Content-Disposition':'inline'});res.end(body)}
  catch{res.status(404).json({error:'Image unavailable.'})}
})
const denyRestricted=(req,res,feature)=>req.moderation?.restrictions?.[feature]?res.status(403).json({error:`This account is currently restricted from ${feature==='messaging'?'sending messages':'creating communities'}.`}):null
const messageRateLimits=new Map()
const enforceMessageRateLimit=(req,res)=>{const now=Date.now(),current=messageRateLimits.get(req.user.id)||{sent:[],lockedUntil:0};if(current.lockedUntil>now){const retryAfter=Math.ceil((current.lockedUntil-now)/1000);res.set('X-Mooted-Message-Rate-Limit',String(retryAfter));res.status(429).json({code:'MESSAGE_RATE_LIMIT',error:`You are sending messages too quickly. Try again in ${retryAfter} seconds.`,retryAfter});return true}current.sent=current.sent.filter(time=>now-time<20000);if(current.sent.length>=15){current.sent=[];current.lockedUntil=now+20000;messageRateLimits.set(req.user.id,current);res.set('X-Mooted-Message-Rate-Limit','20');res.status(429).json({code:'MESSAGE_RATE_LIMIT',error:'You are sending messages too quickly. Try again in 20 seconds.',retryAfter:20});return true}current.sent.push(now);messageRateLimits.set(req.user.id,current);return false}
// One definition of an @everyone/@here mention, shared by the permission check and the mention-count SQL. The SQL used to
// count any "@everyone" substring, so "hi.@everyone" raised every member's mention badge without the permission.
const everyoneMentionPattern=/(^|\s)@(everyone|here)\b/i
db.function('mentions_everyone',{deterministic:true},text=>everyoneMentionPattern.test(String(text??''))?1:0)
// Copies of text that someone else wrote (forwards, announcement deliveries) stay readable but can never ping @everyone.
// The zero-width space goes after the @: placed after the word, both the pattern above and the old LIKE still matched.
const neutraliseEveryone=text=>String(text??'').replace(/@(everyone|here)\b/gi,'@​$1')
const communityMembership=(communityId,userId)=>db.prepare('SELECT m.*,c.owner_id FROM community_members m JOIN communities c ON c.id=m.community_id WHERE m.community_id=? AND m.user_id=?').get(Number(communityId),userId)
const communityPermissions=(communityId,userId,channelId=null)=>{
  const membership=communityMembership(communityId,userId)
  if(!membership)return null
  if(membership.owner_id===userId)return new Proxy({administrator:true},{get:(target,key)=>key in target?target[key]:true})
  const permissions=Object.create(null)
  const roles=db.prepare("SELECT r.id,r.name,r.permissions_json FROM community_roles r WHERE r.community_id=? AND (r.name='@everyone' OR r.id IN (SELECT role_id FROM community_member_roles WHERE community_id=r.community_id AND user_id=?)) ORDER BY CASE WHEN r.name='@everyone' THEN 0 ELSE 1 END,r.id").all(Number(communityId),userId)
  for(const role of roles)grantPermissions(permissions,role.permissions_json)
  if(permissions.administrator)return new Proxy(permissions,{get:(target,key)=>key in target?target[key]:true})
  if(channelId){
    const apply=override=>{for(const [key,value] of Object.entries(JSON.parse(override?.denyJson||'{}')))if(value)permissions[key]=false;for(const [key,value] of Object.entries(JSON.parse(override?.allowJson||'{}')))if(value)permissions[key]=true};
    const overrides=roles.map(role=>({...db.prepare('SELECT allow_json AS allowJson,deny_json AS denyJson FROM community_channel_overrides WHERE channel_id=? AND role_id=?').get(Number(channelId),role.id),everyone:role.name==='@everyone'}));
    for(const override of overrides.filter(o=>o.everyone))apply(override);
    // Role overrides are combined: apply every deny before every allow.
    const assigned=overrides.filter(o=>!o.everyone);
    for(const override of assigned)apply({...override,allowJson:'{}'});
    for(const override of assigned)apply({...override,denyJson:'{}'});
    // The member's own override is applied last and wins over every role override.
    apply(db.prepare('SELECT allow_json AS allowJson,deny_json AS denyJson FROM community_channel_member_overrides WHERE channel_id=? AND user_id=?').get(Number(channelId),userId));
  }
  if(channelId&&!permissions.viewChannel)for(const key of Object.keys(permissions))permissions[key]=false
  if(membership.timeout_until&&new Date(membership.timeout_until)>new Date())for(const key of ['sendMessages','createForumPosts','sendForumMessages','addReactions','connect','speak','stream','createInvites'])permissions[key]=false

  return permissions
}
// Role permissions are JSON that members with Manage Roles can write. Only a literal true grants anything, and resolved
// permission maps have no prototype, so a stored key such as __proto__ or constructor can never read as a permission.
const grantPermissions=(permissions,json)=>{for(const [key,value] of Object.entries(JSON.parse(json||'{}')||{}))if(value===true&&!(key in Object.prototype))permissions[key]=true;return permissions}
// Category headings use the same resolution with the category's own role and member overrides.
const categoryPermissions=(communityId,userId,categoryId)=>{
  const membership=communityMembership(communityId,userId)
  if(!membership)return null
  if(membership.owner_id===userId)return new Proxy({administrator:true},{get:(target,key)=>key in target?target[key]:true})
  const permissions=Object.create(null)
  const roles=db.prepare("SELECT r.id,r.name,r.permissions_json FROM community_roles r WHERE r.community_id=? AND (r.name='@everyone' OR r.id IN (SELECT role_id FROM community_member_roles WHERE community_id=r.community_id AND user_id=?))").all(Number(communityId),userId)
  for(const role of roles)grantPermissions(permissions,role.permissions_json)
  if(permissions.administrator)return new Proxy(permissions,{get:(target,key)=>key in target?target[key]:true})
  const apply=override=>{for(const [key,value] of Object.entries(JSON.parse(override?.denyJson||'{}')))if(value)permissions[key]=false;for(const [key,value] of Object.entries(JSON.parse(override?.allowJson||'{}')))if(value)permissions[key]=true}
  const overrides=roles.map(role=>({...db.prepare('SELECT allow_json AS allowJson,deny_json AS denyJson FROM community_category_overrides WHERE category_id=? AND role_id=?').get(Number(categoryId),role.id),everyone:role.name==='@everyone'}))
  for(const override of overrides.filter(o=>o.everyone))apply(override)
  const assigned=overrides.filter(o=>!o.everyone)
  for(const override of assigned)apply({...override,allowJson:'{}'})
  for(const override of assigned)apply({...override,denyJson:'{}'})
  apply(db.prepare('SELECT allow_json AS allowJson,deny_json AS denyJson FROM community_category_member_overrides WHERE category_id=? AND user_id=?').get(Number(categoryId),userId))
  return permissions
}
const communityRolePreviewPermissions=(communityId,roleId,channelId=null)=>{
  const roles=db.prepare("SELECT id,name,permissions_json AS permissionsJson FROM community_roles WHERE community_id=? AND (name='@everyone' OR id=?) ORDER BY CASE WHEN name='@everyone' THEN 0 ELSE 1 END").all(Number(communityId),Number(roleId))
  if(!roles.some(role=>role.id===Number(roleId)))return null
  const permissions=Object.create(null)
  for(const role of roles)grantPermissions(permissions,role.permissionsJson)
  if(permissions.administrator)return new Proxy(permissions,{get:(target,key)=>key in target?target[key]:true})
  if(channelId){
    for(const role of roles){
      const override=db.prepare('SELECT allow_json AS allowJson,deny_json AS denyJson FROM community_channel_overrides WHERE channel_id=? AND role_id=?').get(Number(channelId),role.id)
      if(!override)continue
      const deny=JSON.parse(override.denyJson||'{}'),allow=JSON.parse(override.allowJson||'{}')
      for(const key of Object.keys(deny))if(deny[key])permissions[key]=false
      for(const key of Object.keys(allow))if(allow[key])permissions[key]=true
    }
  }
  return permissions
}
const can=(communityId,userId,permission,channelId=null)=>Boolean(communityPermissions(communityId,userId,channelId)?.[permission])
// All management entry points must enforce hierarchy, not only the Mod View UI.
const memberRank=(communityId,userId)=>db.prepare("SELECT COALESCE(MAX(r.position),0) AS rank FROM community_roles r JOIN community_member_roles m ON m.role_id=r.id AND m.community_id=r.community_id WHERE m.community_id=? AND m.user_id=? AND r.name!='@everyone'").get(communityId,userId).rank
const mayManageMember=(community,userId,targetId)=>targetId!==community.owner_id&&targetId!==userId&&Boolean(communityMembership(community.id,targetId))&&(userId===community.owner_id||memberRank(community.id,userId)>memberRank(community.id,targetId))
const mayManageRole=(communityId,userId,role)=>{const community=db.prepare('SELECT owner_id FROM communities WHERE id=?').get(communityId);return community?.owner_id===userId||role.name==='@everyone'||role.position<memberRank(communityId,userId)}
// Kick, ban and leave all remove a member here. Roles, personal channel/category overrides and the community profile go with the
// membership; otherwise rejoining (or an unban) silently gave back everything the member held before.
// The membership row goes first so the bots' MEMBER_REMOVE event still carries the roles the member had.
const removeCommunityMember=(communityId,userId)=>db.transaction(()=>{
  db.prepare('DELETE FROM community_members WHERE community_id=? AND user_id=?').run(communityId,userId)
  db.prepare('DELETE FROM community_member_roles WHERE community_id=? AND user_id=?').run(communityId,userId)
  db.prepare('DELETE FROM community_channel_member_overrides WHERE user_id=? AND channel_id IN (SELECT id FROM community_channels WHERE community_id=?)').run(userId,communityId)
  db.prepare('DELETE FROM community_category_member_overrides WHERE user_id=? AND category_id IN (SELECT id FROM community_categories WHERE community_id=?)').run(userId,communityId)
  db.prepare('DELETE FROM community_user_preferences WHERE community_id=? AND user_id=?').run(communityId,userId)
})()
// Messages the server writes itself (welcome messages, AutoMod alerts) quote text chosen by a member: a display name of "@everyone" or a
// blocked message full of mentions. They are stored with an empty allowed-mentions list, which every mention counter and notification
// already honours for bot messages, so they can never ping anyone.
const noMentions=JSON.stringify({users:[],roles:[],everyone:false})
// "Require 2FA for moderation" was saved and shown in the settings but never checked. When the owner has turned it on,
// kicking, banning, unbanning and timing out are refused unless the moderator's own account has two-factor authentication.
// Answers the request and returns true when it is refused, so routes call it after their own permission checks.
const denyModeration2fa=(req,res,communityId)=>{
  if(req.user.totp_enabled)return false
  let required=false;try{required=Boolean(JSON.parse(db.prepare('SELECT settings_json FROM communities WHERE id=?').get(Number(communityId))?.settings_json||'{}').requireModerator2fa)}catch{}
  if(required)res.status(403).json({code:'MODERATION_2FA_REQUIRED',error:'This server requires two-factor authentication for moderation. Turn it on in your account settings first.'})
  return required
}
// New members get the community's auto roles and, unless turned off, a random welcome message in the system channel.
function welcomeNewMember(communityId,userId){
  const community=db.prepare('SELECT settings_json FROM communities WHERE id=?').get(communityId);if(!community)return
  const settings=JSON.parse(community.settings_json||'{}')
  const assign=db.prepare('INSERT OR IGNORE INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)')
  for(const roleId of Array.isArray(settings.autoRoleIds)?settings.autoRoleIds:[]){const role=db.prepare("SELECT id FROM community_roles WHERE id=? AND community_id=? AND name<>'@everyone'").get(Number(roleId),communityId);if(role)assign.run(communityId,userId,role.id)}
  if(!welcomeEnabled(settings))return
  const channel=(settings.systemChannelId&&db.prepare("SELECT id FROM community_channels WHERE id=? AND community_id=? AND kind='text'").get(Number(settings.systemChannelId),communityId))||db.prepare("SELECT id FROM community_channels WHERE community_id=? AND kind='text' AND announcement=0 ORDER BY position,id LIMIT 1").get(communityId)
  if(!channel)return
  const user=db.prepare('SELECT display_name,username FROM users WHERE id=?').get(userId),template=randomWelcomeIndex()
  db.prepare('INSERT INTO community_messages(channel_id,user_id,content,system_json,allowed_mentions_json) VALUES(?,?,?,?,?)').run(channel.id,userId,welcomeText(template,user?.display_name||user?.username),JSON.stringify({type:'join',template}),noMentions)
  notifyCommunity(communityId,{type:'community-messages-updated',communityId,channelId:channel.id})
}
// New channels inside a category start with the category's overrides, so they are synced with it.
const syncChannelWithCategory=(channelId,categoryId)=>{
  const category=db.prepare('SELECT ch.community_id FROM community_channels ch JOIN community_categories cat ON cat.id=? AND cat.community_id=ch.community_id WHERE ch.id=?').get(Number(categoryId),Number(channelId));if(!category)return
  for(const row of db.prepare('SELECT role_id,allow_json,deny_json FROM community_category_overrides WHERE category_id=?').all(Number(categoryId)))db.prepare('INSERT OR REPLACE INTO community_channel_overrides(channel_id,role_id,allow_json,deny_json) VALUES(?,?,?,?)').run(Number(channelId),row.role_id,row.allow_json,row.deny_json)
  for(const row of db.prepare('SELECT user_id,allow_json,deny_json FROM community_category_member_overrides WHERE category_id=?').all(Number(categoryId)))db.prepare('INSERT OR REPLACE INTO community_channel_member_overrides(channel_id,user_id,allow_json,deny_json) VALUES(?,?,?,?)').run(Number(channelId),row.user_id,row.allow_json,row.deny_json)
}
// What a role may store: known permission names with a literal true/false. Anything else in a request is dropped.
const cleanPermissions=value=>{const clean={};if(value&&typeof value==='object'&&!Array.isArray(value))for(const key of MOOTED_PERMISSIONS)if(Object.hasOwn(value,key)&&typeof value[key]==='boolean')clean[key]=value[key];return clean}
// Channel resolution treats any truthy override entry as set, so entries stored before overrides were validated are read the same way here.
const overrideFlags=json=>{const flags=Object.create(null);for(const [key,value] of Object.entries((typeof json==='string'?JSON.parse(json||'{}'):json)||{}))if(value)flags[key]=true;return flags}
// Compares own keys only: an inherited property (constructor, __proto__) must never count as an unchanged permission.
const mayChangePermissions=(communityId,userId,before,after,channelId=null)=>{const held=(map,key)=>Boolean(map)&&Object.hasOwn(map,key)&&map[key]===true;return [...new Set([...Object.keys(before||{}),...Object.keys(after||{})])].every(key=>held(before,key)===held(after,key)||can(communityId,userId,key,channelId))}
// Roles saved before permissions were validated may hold unknown keys or non-boolean values (including a planted __proto__).
// Rewrite those rows on startup so stored data matches what the role editor can now save.
{const scrubbed=[];for(const role of db.prepare('SELECT id,permissions_json AS permissionsJson FROM community_roles').all()){
  let stored=null;try{stored=JSON.parse(role.permissionsJson||'{}')}catch{}
  const plain=Boolean(stored)&&typeof stored==='object'&&!Array.isArray(stored),clean=cleanPermissions(stored)
  // cleanPermissions only ever removes entries, so an equal key count means the row is already valid.
  if(plain&&Object.keys(stored).length===Object.keys(clean).length)continue
  db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run(JSON.stringify(clean),role.id);scrubbed.push(role.id)}
if(scrubbed.length)console.warn(`Removed unknown or invalid permission entries from ${scrubbed.length} role(s): ${scrubbed.slice(0,50).join(', ')}`)}
// Kicks and bans used to leave the member's roles and personal overrides behind, and a rejoin picked them up again.
// Remove what is left over from people who are no longer members; this finds nothing once it has run.
{const orphaned=db.transaction(()=>db.prepare('DELETE FROM community_member_roles WHERE NOT EXISTS (SELECT 1 FROM community_members m WHERE m.community_id=community_member_roles.community_id AND m.user_id=community_member_roles.user_id)').run().changes
  +db.prepare('DELETE FROM community_channel_member_overrides WHERE NOT EXISTS (SELECT 1 FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id WHERE ch.id=community_channel_member_overrides.channel_id AND m.user_id=community_channel_member_overrides.user_id)').run().changes
  +db.prepare('DELETE FROM community_category_member_overrides WHERE NOT EXISTS (SELECT 1 FROM community_categories cat JOIN community_members m ON m.community_id=cat.community_id WHERE cat.id=community_category_member_overrides.category_id AND m.user_id=community_category_member_overrides.user_id)').run().changes)()
if(orphaned)console.warn(`Removed ${orphaned} role assignment(s) and personal permission override(s) left behind by former community members.`)}
// Member routes that the bot API runs as the bot (src/bot-extras.js).
const memberActions={}
const denyPermission=(res,permission)=>res.status(403).json({error:`You need the ${permission} permission to do that.`})
const deniedMentionPermission=(communityId,userId,channelId,content)=>{
  const value=String(content||'')
  if(everyoneMentionPattern.test(value)&&!can(communityId,userId,'mentionEveryone',channelId))return 'mentionEveryone'
  if(can(communityId,userId,'mentionRoles',channelId))return ''
  const escapePattern=text=>String(text).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
  const blocked=db.prepare("SELECT id,name,mentionable FROM community_roles WHERE community_id=? AND name<>'@everyone'").all(communityId).some(role=>!role.mentionable&&(value.includes(`<@&${role.id}>`)||new RegExp(`(^|\\s)@${escapePattern(role.name)}(?=\\s|$|[.,!?;:])`,'i').test(value)))
  return blocked?'mentionRoles':''
}
const automodRuleDefaults={id:'',name:'Block Custom Words',enabled:true,common:{insults:false,sexual:false,profanity:false},keywords:[],allowList:[],spam:false,mentionSpam:false,mentionLimit:5,blockMessage:true,customMessage:'',alertChannelId:null,timeoutEnabled:false,timeoutMinutes:10,exemptRoleIds:[],exemptChannelIds:[]}
const automodDefaults={enabled:true,rules:[]}
const automodPresets={insults:['idiot','moron','loser','stupid'],sexual:['porn','nsfw','nude','nudes'],profanity:['fuck','shit','bitch','cunt']}
// Keywords may contain * wildcards. They are matched with plain string searches in linear time and are never compiled to a
// regular expression: a keyword such as a*a*a*b used to backtrack for minutes on the single server thread.
// A keyword must start at a word boundary unless it begins with *, and end at one unless it ends with *; * never crosses a line break.
const automodLineBreak=new RegExp('['+String.fromCharCode(10,13,8232,8233)+']') // line feed, carriage return, line and paragraph separators
const automodKeywordMatch=(content,keyword)=>{
  const pattern=String(keyword||'').trim().toLowerCase();if(!pattern)return false
  const parts=pattern.split('*'),boundary=character=>character===undefined||!/[a-z0-9]/.test(character)
  const find=(line,part,from,left,right)=>{for(let at=line.indexOf(part,from);at>=0;at=line.indexOf(part,at+1))if((!left||boundary(line[at-1]))&&(!right||boundary(line[at+part.length])))return at;return -1}
  return String(content||'').toLowerCase().split(automodLineBreak).some(line=>{
    if(parts.length===1)return find(line,pattern,0,true,true)>=0
    let cursor=0
    for(let index=0;index<parts.length;index++){
      const part=parts[index];if(!part)continue
      const at=find(line,part,cursor,index===0,index===parts.length-1);if(at<0)return false
      cursor=at+part.length
    }
    return true
  })
}
const automodMatch=(content,patterns)=>patterns.some(value=>automodKeywordMatch(content,value))
const hydrateAutomodRule=(rule,index=0)=>({...automodRuleDefaults,...rule,id:String(rule?.id||`rule-${index+1}`),common:{...automodRuleDefaults.common,...(rule?.common||{})},keywords:Array.isArray(rule?.keywords)?rule.keywords:[],allowList:Array.isArray(rule?.allowList)?rule.allowList:[],exemptRoleIds:Array.isArray(rule?.exemptRoleIds)?rule.exemptRoleIds.map(Number):[],exemptChannelIds:Array.isArray(rule?.exemptChannelIds)?rule.exemptChannelIds.map(Number):[]})
const automodSettings=communityId=>{const row=db.prepare('SELECT settings_json FROM communities WHERE id=?').get(Number(communityId)),saved=JSON.parse(row?.settings_json||'{}').autoMod||{};let rules=Array.isArray(saved.rules)?saved.rules.map(hydrateAutomodRule):[];if(!rules.length&&saved.enabled&&(saved.keywords?.length||saved.spam||saved.mentionSpam||Object.values(saved.common||{}).some(Boolean)))rules=[hydrateAutomodRule({...saved,id:'legacy-rule',name:'AutoMod Protection'},0)];return {...automodDefaults,enabled:saved.enabled!==false,rules}}
const activeCommunityTimeout=(communityId,userId)=>{const row=db.prepare('SELECT timeout_until AS timeoutUntil FROM community_members WHERE community_id=? AND user_id=?').get(Number(communityId),userId);return row?.timeoutUntil&&new Date(row.timeoutUntil).getTime()>Date.now()?row.timeoutUntil:''}
// A timeout has to outlast the membership row it is stored on: leaving (or being kicked) and rejoining used to clear it.
// When a membership is deleted while a timeout is running, the database keeps the timeout here and puts it back on the next join,
// whichever route removed or added the member. Nothing is kept when the community or the account itself is being deleted.
db.exec(`CREATE TABLE IF NOT EXISTS community_left_timeouts(community_id INTEGER NOT NULL,user_id INTEGER NOT NULL,timeout_until TEXT NOT NULL,PRIMARY KEY(community_id,user_id));
  CREATE TRIGGER IF NOT EXISTS community_timeout_keep AFTER DELETE ON community_members WHEN OLD.timeout_until>strftime('%Y-%m-%dT%H:%M:%fZ','now') AND EXISTS(SELECT 1 FROM communities WHERE id=OLD.community_id) AND EXISTS(SELECT 1 FROM users WHERE id=OLD.user_id) BEGIN
    INSERT OR REPLACE INTO community_left_timeouts(community_id,user_id,timeout_until) VALUES(OLD.community_id,OLD.user_id,OLD.timeout_until);
  END;
  CREATE TRIGGER IF NOT EXISTS community_timeout_restore AFTER INSERT ON community_members BEGIN
    UPDATE community_members SET timeout_until=(SELECT timeout_until FROM community_left_timeouts WHERE community_id=NEW.community_id AND user_id=NEW.user_id) WHERE community_id=NEW.community_id AND user_id=NEW.user_id AND EXISTS(SELECT 1 FROM community_left_timeouts WHERE community_id=NEW.community_id AND user_id=NEW.user_id AND timeout_until>strftime('%Y-%m-%dT%H:%M:%fZ','now'));
    DELETE FROM community_left_timeouts WHERE community_id=NEW.community_id AND user_id=NEW.user_id;
  END;`)
db.prepare("DELETE FROM community_left_timeouts WHERE timeout_until<=strftime('%Y-%m-%dT%H:%M:%fZ','now') OR community_id NOT IN (SELECT id FROM communities) OR user_id NOT IN (SELECT id FROM users)").run()
const sendAutomodAlert=(communityId,channelId,userId,sourceChannelId,rule,content)=>{
  const target=Number(channelId);if(!target)return
  const channel=db.prepare("SELECT id FROM community_channels WHERE id=? AND community_id=? AND kind='text'").get(target,Number(communityId));if(!channel)return
  const community=db.prepare('SELECT owner_id FROM communities WHERE id=?').get(Number(communityId)),user=db.prepare('SELECT display_name FROM users WHERE id=?').get(userId),source=db.prepare('SELECT name FROM community_channels WHERE id=?').get(Number(sourceChannelId));if(!community)return
  const excerpt=String(content||'').replace(/\s+/g,' ').slice(0,180)
  db.prepare('INSERT INTO community_messages(channel_id,user_id,content,allowed_mentions_json) VALUES(?,?,?,?)').run(target,community.owner_id,`🛡️ **AutoMod blocked a message**\nRule: ${rule}\nMember: ${user?.display_name||`User ${userId}`}\nChannel: #${source?.name||sourceChannelId}\nContent: ${excerpt}`,noMentions)
  notifyCommunity(Number(communityId),{type:'community-messages-updated',communityId:Number(communityId),channelId:target})
}
const enforceAutomod=(res,{communityId,userId,channelId,content})=>{
  const timeout=activeCommunityTimeout(communityId,userId);if(timeout){res.status(403).json({code:'AUTOMOD_TIMEOUT',error:`You are timed out in this server until ${new Date(timeout).toLocaleString()}.`});return true}
  const config=automodSettings(communityId);if(!config.enabled||can(communityId,userId,'manageCommunity'))return false
  const roleIds=db.prepare('SELECT role_id AS roleId FROM community_member_roles WHERE community_id=? AND user_id=?').all(Number(communityId),userId).map(row=>row.roleId),value=String(content||'')
  const mentions=(value.match(/<@!?\d+>|<@&\d+>|(^|\s)@[\w.-]+/g)||[]).length
  for(const rule of config.rules){
    if(!rule.enabled||rule.exemptChannelIds.includes(Number(channelId))||roleIds.some(id=>rule.exemptRoleIds.includes(Number(id)))||rule.allowList.length&&automodMatch(value,rule.allowList))continue
    let reason='';if(rule.keywords.length&&automodMatch(value,rule.keywords))reason='Custom keyword';if(!reason)for(const [key,terms] of Object.entries(automodPresets))if(rule.common[key]&&automodMatch(value,terms)){reason=`Commonly flagged ${key}`;break}
    if(!reason&&rule.mentionSpam&&mentions>Math.min(50,Math.max(1,Number(rule.mentionLimit)||5)))reason='Mention spam'
    if(!reason&&rule.spam&&(/(.)\1{11,}/i.test(value)||/(https?:\/\/\S+)(?:\s+\1){2,}/i.test(value)||/(free\s+(nitro|gift)|mooted\.gg\/\S+.*mooted\.gg\/)/i.test(value)))reason='Spam content'
    if(!reason)continue
    const ruleName=rule.name||reason;sendAutomodAlert(communityId,rule.alertChannelId,userId,channelId,ruleName,value)
    if(rule.timeoutEnabled){const minutes=Math.min(10080,Math.max(1,Number(rule.timeoutMinutes)||10)),until=new Date(Date.now()+minutes*60000).toISOString();db.prepare('UPDATE community_members SET timeout_until=? WHERE community_id=? AND user_id=?').run(until,Number(communityId),userId);disconnectCommunityVoice(Number(communityId),userId)}
    auditCommunity(Number(communityId),userId,'AUTOMOD_BLOCK',ruleName,`Blocked in channel ${channelId}: ${reason}`)
    res.status(400).json({code:'AUTOMOD_BLOCKED',error:String(rule.customMessage||'Your message was blocked by AutoMod.').slice(0,150),rule:ruleName});return true
  }
  return false
}
// Resolve both legacy flat URLs and new collision-safe filename folders.
function storedMediaPath(directory,url){try{const relative=decodeURIComponent(String(url).replace(/^\/(?:community-uploads|note-uploads|uploads)\//,''));const target=path.resolve(directory,relative);return target.startsWith(path.resolve(directory)+path.sep)?target:path.join(directory,'__invalid__')}catch{return path.join(directory,'__invalid__')}};
// Forwards and announcement deliveries copy an attachment's URL, not the file, so several rows can point at one file.
// Callers delete or clear their own row first and then call removeUnreferencedMedia: the file goes only once no row
// references it any more, otherwise deleting a forwarded copy would destroy the original for everyone.
const mediaReferenceColumns=[['community_messages','image_url'],['direct_messages','image_url'],['personal_notes','image_url'],['community_forum_posts','image_url'],['community_forum_replies','image_url'],['community_expressions','image_url'],['community_channels','icon_url'],['community_roles','icon'],['communities','icon_url'],['communities','banner_url'],['communities','invite_background_url'],['community_user_preferences','avatar_url'],['community_user_preferences','banner_url'],['direct_conversations','avatar_url'],['community_webhooks','avatar_url'],['users','avatar_url'],['profile_widgets','image_url']]
for(const table of ['community_messages','direct_messages','personal_notes','community_forum_posts','community_forum_replies'])db.exec(`CREATE INDEX IF NOT EXISTS idx_${table}_image_url ON ${table}(image_url) WHERE image_url<>''`)
// A failed lookup counts as referenced: keeping an orphaned file is better than deleting one that is still shown.
const profileBannerSql=column=>`CASE WHEN json_valid(${column}) THEN json_extract(${column},'$.profileBannerUrl') END`
const storedMediaReferenced=url=>['community_messages','direct_messages'].some(table=>Boolean(db.prepare(`SELECT 1 FROM ${table},json_each(${table}.attachments_json) attachment WHERE attachment.value=? LIMIT 1`).get(url)))||mediaReferenceColumns.some(([table,column])=>Boolean(db.prepare(`SELECT 1 FROM ${table} WHERE ${column}=? AND ${column}<>'' LIMIT 1`).get(url)))||
  Boolean(db.prepare(`SELECT 1 FROM users WHERE ${profileBannerSql('settings_json')}=? LIMIT 1`).get(url))
const mediaDirectory=url=>url.startsWith('/community-uploads/')?communityUploadDir:url.startsWith('/note-uploads/')?noteUploadDir:url.startsWith('/uploads/')?uploadDir:null
const removeUnreferencedMedia=url=>{const value=String(url||''),directory=mediaDirectory(value);try{if(!directory||storedMediaReferenced(value))return false}catch{return false}fs.rm(storedMediaPath(directory,value),{force:true},()=>{});return true}

// Record discarded uploads inside the database write, including foreign-key cascades.
// A forwarded copy can keep an upload alive until the last reference disappears.
db.exec('CREATE TABLE IF NOT EXISTS discarded_uploads (url TEXT PRIMARY KEY, last_attempt INTEGER NOT NULL DEFAULT 0)')
function trackDiscardedUpload(table,column,read){
  const old=read(`OLD.${column}`),next=read(`NEW.${column}`)
  const local=`(${old} GLOB '/uploads/*' OR ${old} GLOB '/community-uploads/*' OR ${old} GLOB '/note-uploads/*')`
  const queue=`INSERT OR IGNORE INTO discarded_uploads(url) VALUES (${old});`
  db.exec(`CREATE TRIGGER IF NOT EXISTS discard_${table}_${column}_delete AFTER DELETE ON ${table}
    WHEN ${local} BEGIN ${queue} END;
    CREATE TRIGGER IF NOT EXISTS discard_${table}_${column}_update AFTER UPDATE OF ${column} ON ${table}
    WHEN ${local} AND (${old}) IS NOT (${next}) BEGIN ${queue} END;`)
}
for(const table of ['community_messages','direct_messages'])db.exec(`
 CREATE TRIGGER IF NOT EXISTS discard_${table}_attachments_delete AFTER DELETE ON ${table} BEGIN
 INSERT OR IGNORE INTO discarded_uploads(url) SELECT value FROM json_each(OLD.attachments_json); END;
 CREATE TRIGGER IF NOT EXISTS discard_${table}_attachments_update AFTER UPDATE OF attachments_json ON ${table} BEGIN
 INSERT OR IGNORE INTO discarded_uploads(url) SELECT value FROM json_each(OLD.attachments_json); END;`)
function purgeDiscardedUploads(){
  const done=db.prepare('DELETE FROM discarded_uploads WHERE url=?')
  const retry=db.prepare('UPDATE discarded_uploads SET last_attempt=? WHERE url=?')
  for(const {url} of db.prepare('SELECT url FROM discarded_uploads ORDER BY last_attempt,rowid LIMIT 250').all()){
    try{
      const directory=mediaDirectory(url)
      if(directory&&!storedMediaReferenced(url))fs.rmSync(storedMediaPath(directory,url),{force:true})
      done.run(url)
    }catch(error){
      retry.run(Date.now(),url)
      console.warn('Could not remove discarded upload:',error.code)
    }
  }
}
const imageTypes=['image/jpeg','image/png','image/webp','image/gif']
const imageExtension=mime=>mime==='image/png'?'.png':mime==='image/webp'?'.webp':mime==='image/gif'?'.gif':'.jpg'
const upload=multer({storage:multer.diskStorage({destination:uploadDir,filename:(req,file,done)=>done(null,`${req.user.id}-${Date.now()}${imageExtension(file.mimetype)}`)}),limits:{fileSize:3*1024*1024},fileFilter:(req,file,done)=>done(null,imageTypes.includes(file.mimetype))})
const chatUploadHandler=(destination,field,multiple=false)=>(req,res,next)=>{
  multer({storage:multer.diskStorage({destination:(req,file,done)=>{const folder=path.join(destination,crypto.randomBytes(16).toString('hex'));fs.mkdir(folder,{recursive:true},error=>done(error,folder))},filename:(_req,file,done)=>{const original=path.basename(file.originalname.replaceAll('\\','/')).normalize('NFC').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').replace(/[. ]+$/g,'').slice(0,160)||'attachment';const stem=path.basename(original,path.extname(original));done(null,stem+(CHAT_MEDIA_TYPES[file.mimetype]||VOICE_MESSAGE_TYPES[file.mimetype]||''))}}),limits:{fileSize:Math.max(10,mediaLimitMB(hasMootedPlus(req.user.id)))*1024*1024,files:multiple?10:1,fields:10,fieldSize:16384,parts:multiple?21:12},fileFilter:(_req,file,done)=>{file.mimetype=chatMediaType(file.mimetype,file.originalname);req.chatUploadMime=file.mimetype;const allowed=Object.hasOwn(CHAT_MEDIA_TYPES,file.mimetype)||isVoiceUpload(file.mimetype,file.originalname);done(allowed?null:new Error('Unsupported attachment type'),allowed)}})[multiple?'array':'single'](field,...(multiple?[10]:[]))(req,res,async error=>{
    const files=multiple?(req.files||[]):(req.file?[req.file]:[]);
    const cleanup=async()=>{await Promise.all(files.map(file=>fs.promises.rm(file.path,{force:true})));req.file=null;req.files=[]};
    if(error){await cleanup();return next(error)}
    res.on('finish',()=>{if(res.statusCode>=400)void cleanup()});
    for(const file of files){req.file=file;

    if(req.file.mimetype==='application/pdf'&&req.file.size>10*1024*1024){await cleanup();return next(Object.assign(new Error('PDF files must be 10 MB or smaller.'),{code:'LIMIT_FILE_SIZE'}))}
    // Images, videos and MP3s: 5 MB on Free, 20 MB with Mooted Plus (PDFs stay at 10 MB on every plan).
    if(req.file.mimetype!=='application/pdf'&&req.file.size>mediaLimitMB(hasMootedPlus(req.user.id))*1024*1024){await cleanup();return next(Object.assign(new Error('File too large.'),{code:'LIMIT_FILE_SIZE'}))}
    try{if(req.file.mimetype.startsWith('image/'))await sharp(req.file.path).metadata();else if(req.file.mimetype==='audio/mpeg'){if(!await hasMp3Frame(req.file.path,req.file.size))throw Error('Invalid MP3');}else{const handle=await fs.promises.open(req.file.path,'r');let head;try{head=Buffer.alloc(64);await handle.read(head,0,64,0)}finally{await handle.close()}const mime=req.file.mimetype,valid=Object.hasOwn(VOICE_MESSAGE_TYPES,mime)?validVoiceHeader(mime,head):mime==='application/pdf'?head.toString('ascii',0,5)==='%PDF-':mime==='video/webm'?head.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3])):mime==='video/ogg'?head.toString('ascii',0,4)==='OggS':head.toString('ascii',4,8)==='ftyp'||mime==='video/quicktime'&&['moov','mdat','wide'].includes(head.toString('ascii',4,8));if(!valid)throw Error('Invalid video');}await optimiseUploadedFile(req.file);req.file.filename=path.relative(destination,req.file.path).split(path.sep).map(encodeURIComponent).join('/');}catch{await cleanup();return next(new Error('Invalid media file'));}
    }
    for(const file of files)if(file.mimetype.startsWith('video/'))videoRetention.record(('/community-uploads/')+file.filename,hasMootedPlus(req.user.id));
    req.files=files;req.file=files[0];next();
  });
};
const chatUpload=destination=>({single:field=>chatUploadHandler(destination,field),array:field=>chatUploadHandler(destination,field,true)});
const communityMessageUpload=chatUpload(communityUploadDir);
const chatUploadError=req=>req.chatUploadMime==='application/pdf'?'Choose a valid PDF file up to 10 MB.':`Choose a supported image, video or MP3 up to ${mediaLimitMB(hasMootedPlus(req.user.id))} MB, or a PDF up to 10 MB.`;
const communityIconUpload=multer({storage:multer.diskStorage({destination:communityUploadDir,filename:(req,file,done)=>done(null,`${req.user.id}-${Date.now()}-${crypto.randomBytes(5).toString('hex')}${imageExtension(file.mimetype)}`)}),limits:{fileSize:3*1024*1024},fileFilter:(req,file,done)=>done(null,imageTypes.includes(file.mimetype))})
const communityBannerUpload=multer({storage:multer.diskStorage({destination:communityUploadDir,filename:(req,file,done)=>done(null,`banner-${req.user.id}-${Date.now()}-${crypto.randomBytes(5).toString('hex')}${imageExtension(file.mimetype)}`)}),limits:{fileSize:8*1024*1024},fileFilter:(req,file,done)=>done(null,imageTypes.includes(file.mimetype))})
const expressionUpload=multer({storage:multer.diskStorage({destination:communityUploadDir,filename:(req,file,done)=>done(null,`expression-${req.user.id}-${Date.now()}-${crypto.randomBytes(5).toString('hex')}${file.mimetype==='image/gif'?'.gif':file.mimetype==='image/webp'?'.webp':file.mimetype==='image/png'?'.png':'.jpg'}`)}),limits:{fileSize:1024*1024},fileFilter:(req,file,done)=>done(null,['image/png','image/jpeg','image/gif','image/webp'].includes(file.mimetype))})
const compressCommunityImage=async(file)=>{
  // Keep source dimensions and animation; the profile UI handles presentation.
  await sharp(await fs.promises.readFile(file.path),{animated:true}).metadata();
  return optimiseUploadedFile(file);
}

const usernameReservations=installUsernameReservations(db);

const beginRegistration=installEmailVerification({app,db,production,enabled:authEmailEnabled,setSession,createAccount:payload=>{
 const {email,username,displayName,passwordHash,birthday}=payload,publicId=makePublicId();
 const result=db.prepare('INSERT INTO users (email,username,display_name,password_hash,birthday,public_id) VALUES (?,?,?,?,?,?)').run(email,username,displayName,passwordHash,birthday,publicId);
 const id=Number(result.lastInsertRowid),avatarUrl=defaultAvatarUrl(id);
 db.prepare('UPDATE users SET avatar_url=?,email_verified_at=CASE WHEN ? THEN CURRENT_TIMESTAMP ELSE email_verified_at END WHERE id=?').run(avatarUrl,Number(authEmailEnabled),id);
 homeServer.join(id);
 // No automatic Plus: the 19 November migration revoked the beta grant, so new accounts start without it.
 return publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(id));
}});

app.post('/api/register',async(req,res)=>{
  const email=normalize(req.body.email).toLowerCase()
  const rawUsername=String(req.body.username||'')
  const username=rawUsername.trim()
  const displayName=normalize(req.body.displayName)
  const password=String(req.body.password||'')
  const birthday=normalize(req.body.birthday)
  if(email.length>254||!/^\S+@\S+\.\S+$/.test(email))return res.status(400).json({error:'Enter a valid email address.'})
  if(rawUsername!==username||username.length<2||username.length>24||!/^[a-z0-9_ ]+$/i.test(username))return res.status(400).json({error:'Username must be 2–24 letters, numbers, spaces, or underscores and cannot start or end with a space.'})
  if(offensiveName(username))return res.status(400).json({error:offensiveNameMessage})
  if(displayName.length<2||displayName.length>32)return res.status(400).json({error:'Display name must be 2–32 characters.'})
  if(offensiveName(displayName))return res.status(400).json({error:offensiveNameMessage})
  if(password.length<8||Buffer.byteLength(password,'utf8')>72)return res.status(400).json({error:'Password must be at least 8 characters and at most 72 UTF-8 bytes.'})
  if(weakPassword(password,username,email))return res.status(400).json({error:weakPasswordMessage})
  const born=new Date(`${birthday}T00:00:00Z`)
  const ageDate=new Date(Date.now()-born.getTime())
  if(!birthday||Number.isNaN(born.getTime())||ageDate.getUTCFullYear()-1970<13)return res.status(400).json({error:'You must be at least 13 years old.'})
  try{
    // Cheap checks come before the hash: a request that cannot succeed must not cost a bcrypt run.
    // Usernames are public handles, so saying that one is taken reveals nothing private. Checking a whole list of them
    // is still stopped: twenty unavailable names in an hour pause sign-up from that address for an hour.
    const address=ownAddress(req),nameThrottle=address&&'register-names:'+tokenHash(address),wait=nameThrottle?authFailures.locked(nameThrottle):0
    if(wait)return res.status(429).set('Retry-After',String(wait)).json({error:`Too many usernames tried. Try again in ${Math.ceil(wait/60)} minute${wait>60?'s':''}.`})
    const unavailable=()=>{if(nameThrottle&&authFailures.fail(nameThrottle,20,60*60000))securityEvent('register-names-paused',{network:addressPrefix(req.ip)});return res.status(409)}
    if(db.prepare('SELECT 1 FROM users WHERE username=?').get(username))return unavailable().json({error:'That username is already in use.'});
    if(usernameReservations.reservedForOther(username))return unavailable().json({error:'That username is temporarily reserved. Choose another username.'});
    const emailTaken=Boolean(db.prepare('SELECT 1 FROM users WHERE email=?').get(email))
    // Without mailed verification (local development) the account is created at once, so a taken address has to be reported.
    if(emailTaken&&!beginRegistration.enabled)return res.status(409).json({error:'That email or username is already in use.'});
    // With mailed verification the answer must not show whether the address has an account: the mail
    // budget is taken first, the password is hashed either way, and a taken address gets the same 202.
    if(!beginRegistration.reserve(req,res,email))return
    const passwordHash=await passwords.hash(password,12)
    return await beginRegistration(req,res,{email,username,displayName,passwordHash,birthday},{emailTaken,reserved:true});
  }catch(error){
    if(passwordQueueFull(error))return sendPasswordBusy(res)
    if(String(error.code).startsWith('SQLITE_CONSTRAINT'))return res.status(409).json({error:'That email or username is already in use.'})
    console.error(error);return res.status(500).json({error:'Could not create the account.'})
  }
})

// The last step of every sign-in, by password or passkey: signing in reactivates a disabled account.
const completeSignIn=(res,user)=>{
  if(user.disabled)db.prepare('UPDATE users SET disabled=0 WHERE id=?').run(user.id)
  setSession(res,user.id)
  res.json({user:publicUser(user)})
}
app.post('/api/login',async(req,res)=>{
  // Sign in with either an email address or a username.
  const identifier=normalize(req.body.identifier??req.body.email).toLowerCase().replace(/^@/,'')
  const password=String(req.body.password||'')
  const snapshot=identifier.includes('@')?db.prepare('SELECT * FROM users WHERE email=?').get(identifier):/^[a-z0-9_ .]{2,32}$/.test(identifier)?db.prepare('SELECT * FROM users WHERE username=? COLLATE NOCASE AND is_bot=0').get(identifier):null
  const account=snapshot&&!snapshot.deleted_at?snapshot:null
  // Failed sign-ins are counted per identifier, whatever address they come from: ten in 15 minutes pause sign-in
  // with that identifier for 15 minutes. The count is kept for unknown identifiers too, so it reveals nothing.
  // A browser that signed in to the account before has its own count, so strangers cannot lock the owner out.
  const device=knownDevice(req,account),throttle=device?'login-device:'+device:'login:'+tokenHash(identifier)
  // One address trying a few passwords on many accounts is paused as well: forty wrong ones in an hour, for an hour.
  const address=device?null:ownAddress(req),addressThrottle=address&&'login-address:'+tokenHash(address)
  const wait=Math.max(authFailures.locked(throttle),addressThrottle?authFailures.locked(addressThrottle):0)
  if(wait)return res.status(429).set('Retry-After',String(wait)).json({error:`Too many failed sign-in attempts. Try again in ${Math.ceil(wait/60)} minute${wait>60?'s':''}.`})
  // An unknown identifier costs one comparison as well, so response time does not show whether an account exists.
  const matches=await passwords.compare(password,account?account.password_hash:dummyPasswordHash)
  if(!account||!matches){
    if(await takeDeletedSigninNotice(identifier,password))return res.status(410).json({error:'Account deleted'});
    authFailures.fail(throttle,10,15*60000)
    if(addressThrottle&&authFailures.fail(addressThrottle,40,60*60000))securityEvent('login-address-paused',{network:addressPrefix(req.ip)})
    return res.status(401).json({error:'Email, username or password is incorrect.'});
  }
  authFailures.clear(throttle)
  const user=db.prepare('SELECT * FROM users WHERE id=? AND deleted_at IS NULL').get(snapshot.id);
  if(!user||user.email!==snapshot.email||user.password_hash!==snapshot.password_hash){
    return res.status(401).json({error:'Email, username or password is incorrect.'});
  }
  const secondFactor=req.body.totpCode||req.body.backupCode
  if(user.totp_enabled&&!secondFactor)return res.status(202).json({requiresTwoFactor:true})
  if(user.totp_enabled){const checked=checkSecondFactor(user,secondFactor);if(checked==='locked')return tooManyCodes(res,authFailures.locked('2fa:'+user.id));if(checked!=='ok')return res.status(401).json({error:'That authentication or backup code is invalid.'})}
  completeSignIn(res,user)
})

app.get('/api/me',(req,res)=>{
  const user=currentUser(req)
  if(!user)return res.status(401).json({error:'Not authenticated.'})
  res.json({user:publicUser(user)})
})

app.get('/api/friends/activity',requireUser,(req,res)=>{
 const friends=new Set(friendIds(req.user.id)),groups=new Map();
 for(const peer of voicePeers.values()){
  if(!peer.communityId||!friends.has(peer.userId)||!communityMembership(peer.communityId,req.user.id)||!can(peer.communityId,req.user.id,'viewChannel',peer.channelId))continue;
  const user=db.prepare('SELECT * FROM users WHERE id=?').get(peer.userId);
  if(!user||user.status==='invisible'||JSON.parse(user.settings_json||'{}').showActivity===false)continue;
  if(db.prepare('SELECT 1 FROM user_blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?)').get(req.user.id,user.id,user.id,req.user.id))continue;
  const channel=db.prepare('SELECT id,name FROM community_channels WHERE id=?').get(peer.channelId),community=db.prepare('SELECT id,name,icon_url AS iconUrl FROM communities WHERE id=?').get(peer.communityId);
  if(!channel||!community)continue;
  if(!groups.has(channel.id))groups.set(channel.id,{channel,community,friends:[]});
  const group=groups.get(channel.id);if(!group.friends.some(friend=>friend.id===user.id))group.friends.push({id:user.id,displayName:user.display_name,username:user.username,avatarUrl:user.avatar_url||''});
 }
 res.json({activities:[...groups.values()]});
})

app.get('/api/me/subscription',requireUser,(req,res)=>{
  res.json({subscription:subscriptionForUser(req.user.id),entitlements:plusEntitlements(req.user.id),credits:db.prepare("SELECT gift_id AS id,period,starts_at AS startsAt,ends_at AS endsAt FROM subscription_gift_credits WHERE user_id=? AND datetime(starts_at)>datetime('now') ORDER BY starts_at").all(req.user.id),recurring:false,storeUrl:plusStoreUrl(process.env.KOFI_PLUS_PRODUCT_CODE)})
})

app.post('/api/me/subscription/activate-credit',requireUser,(req,res)=>{try{db.transaction(()=>{if(hasMootedPlus(req.user.id))throw Error('Your Plus membership is already active.');const provider=db.prepare('SELECT provider_subscription_id FROM user_subscriptions WHERE user_id=?').get(req.user.id);if(provider?.provider_subscription_id)throw Error('Manage this membership through its payment provider.');const credits=db.prepare("SELECT * FROM subscription_gift_credits WHERE user_id=? AND datetime(starts_at)>datetime('now') ORDER BY starts_at,gift_id").all(req.user.id);if(!credits.length)throw Error('There is no unused gift credit to activate.');const now=new Date(),end=new Date(now);for(const credit of credits){const start=end.toISOString();end.setTime(addGiftTime(end,credit.period).getTime());db.prepare('UPDATE subscription_gift_credits SET starts_at=?,ends_at=? WHERE gift_id=? AND user_id=?').run(start,end.toISOString(),credit.gift_id,req.user.id)}db.prepare("INSERT INTO user_subscriptions(user_id,status,billing_period,started_at,ends_at,cancel_at_end) VALUES(?,'active','gift-credit',?,?,0) ON CONFLICT(user_id) DO UPDATE SET status='active',billing_period='gift-credit',started_at=excluded.started_at,ends_at=excluded.ends_at,cancel_at_end=0,updated_at=CURRENT_TIMESTAMP").run(req.user.id,now.toISOString(),end.toISOString())})();const updated=db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id);notifyUsers([...new Set([req.user.id,...friendIds(req.user.id),...communityPeerIds(req.user.id)])],{type:'profile-updated',userId:req.user.id,badges:userBadges(updated),plusSince:plusSinceForUser(req.user.id)});notifyUsers([req.user.id],{type:'state-updated'});res.json({user:publicUser(updated)})}catch(e){res.status(409).json({error:e.message})}});
app.post('/api/me/subscription/cancel',requireUser,(req,res)=>{
 const subscription=subscriptionForUser(req.user.id);
 if(!hasMootedPlus(req.user.id))return res.status(409).json({error:'There is no active subscription to cancel.'});
 const provider=db.prepare('SELECT provider_subscription_id FROM user_subscriptions WHERE user_id=?').get(req.user.id);
 if(provider?.provider_subscription_id)return res.status(409).json({error:'This subscription must be managed through its payment provider.'});
 if(!subscription.endsAt)return res.status(409).json({error:'This is a permanent grant with no renewal to cancel.'});
 db.prepare('UPDATE user_subscriptions SET cancel_at_end=1,updated_at=CURRENT_TIMESTAMP WHERE user_id=?').run(req.user.id);
 notifyUsers([req.user.id],{type:'state-updated'});
 res.json({user:publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id))});
});

app.post('/api/me/subscription/resume',requireUser,(req,res)=>{
 const subscription=subscriptionForUser(req.user.id);
 if(!hasMootedPlus(req.user.id)||!subscription.cancelAtEnd)return res.status(409).json({error:'There is no cancelled active membership to restore.'});
 const provider=db.prepare('SELECT provider_subscription_id FROM user_subscriptions WHERE user_id=?').get(req.user.id);
 if(provider?.provider_subscription_id)return res.status(409).json({error:'Manage this subscription through its payment provider.'});
 db.prepare('UPDATE user_subscriptions SET cancel_at_end=0,updated_at=CURRENT_TIMESTAMP WHERE user_id=?').run(req.user.id);
 notifyUsers([req.user.id],{type:'state-updated'});
 res.json({user:publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id))});
});

installPresenceTimers(db);
app.post('/api/me/voice-warning',requireUser,(req,res)=>{
  const settings=JSON.parse(req.user.settings_json||'{}');
  if(settings.peerVoiceWarningAcknowledged!==true){
    settings.peerVoiceWarningAcknowledged=true;
    db.prepare('UPDATE users SET settings_json=? WHERE id=?').run(JSON.stringify(settings),req.user.id);
    notifyUsers([req.user.id],{type:'state-updated'});
  }
  res.status(204).end();
});

app.patch('/api/me',(req,res)=>{
  const user=currentUser(req)
  if(!user)return res.status(401).json({error:'Not authenticated.'})
  const displayName=normalize(req.body.displayName??user.display_name)
  const pronouns=normalize(req.body.pronouns??user.pronouns)
  const customStatus=normalize(req.body.customStatus??user.custom_status)
  const status=normalize(req.body.status??user.status)
  const theme=THEMES_ENABLED?normalize(req.body.theme??user.theme):'dark'
  const settings=JSON.parse(user.settings_json||'{}')
  if(req.body.profileTimeZone!==undefined){try{if(req.body.profileTimeZone)new Intl.DateTimeFormat('en',{timeZone:req.body.profileTimeZone});settings.profileTimeZone=String(req.body.profileTimeZone||'')}catch{return res.status(400).json({error:'Choose a valid time zone.'})}}
  if(req.body.badgePreferences!==undefined)settings.badgePreferences=normaliseBadgePreferences(req.body.badgePreferences)
  if(req.body.profileTabs!==undefined)settings.profileTabs=normaliseProfileTabs(req.body.profileTabs)
  delete settings.customBadge;
  if(req.body.profileTimeEnabled!==undefined)settings.profileTimeEnabled=Boolean(req.body.profileTimeEnabled)
  if(PROFILE_THEMES_ENABLED&&req.body.profileTheme!==undefined){if(!validProfileTheme(req.body.profileTheme))return res.status(400).json({error:'Choose a valid profile theme.'});settings.profileTheme=normaliseProfileTheme(req.body.profileTheme)}
  if(PROFILE_DECORATIONS_ENABLED&&req.body.decorations!==undefined){const saved=normaliseDecorations(settings.decorations),error=decorationsError(req.body.decorations);if(error)return res.status(400).json({error});settings.decorations=normaliseDecorations({...saved,...req.body.decorations})}
  if(req.body.aboutMe!==undefined)settings.aboutMe=String(req.body.aboutMe).trim().slice(0,plusEntitlements(user.id).maxBioLength)
  if(req.body.accentColor!==undefined&&/^#[0-9a-f]{6}$/i.test(req.body.accentColor)&&req.body.accentColorMode!=='auto'){settings.accentColor=req.body.accentColor;settings.accentColorMode='manual'}
  if(displayName.length<2||displayName.length>32)return res.status(400).json({error:'Display name must be 2–32 characters.'})
  if(offensiveName(displayName))return res.status(400).json({error:offensiveNameMessage})
  if(pronouns.length>30||customStatus.length>80)return res.status(400).json({error:'Profile text is too long.'})
  if(!['online','idle','dnd','invisible'].includes(status))return res.status(400).json({error:'Invalid status.'})
  if(req.body.statusDurationSeconds!=null&&(!presenceDurations.includes(req.body.statusDurationSeconds)||status==="online"))return res.status(400).json({error:"Choose a valid status duration."})
  if(!['dark','midnight','light'].includes(theme))return res.status(400).json({error:'Invalid theme.'})
  db.prepare('UPDATE users SET display_name=?,pronouns=?,custom_status=?,status=?,theme=?,settings_json=? WHERE id=?').run(displayName,pronouns,customStatus,status,theme,JSON.stringify(settings),user.id)
  if(req.body.status!==undefined)setPresenceTimer(db,user.id,status,req.body.statusDurationSeconds??null)
  botPresenceObserver(user.id)
  const updated=db.prepare('SELECT * FROM users WHERE id=?').get(user.id)
  notifyProfileUpdated(updated)
  // Switching to/from offline mode changes online counts, so peers refresh them.
  if(req.body.status!==undefined&&status!==user.status)notifyUsers([...new Set([user.id,...friendIds(user.id),...communityPeerIds(user.id)])],{type:'presence-updated',userId:user.id,online:socketClients.has(user.id)&&status!=='invisible',mobile:onMobile(user.id,status)})
  res.json({user:publicUser(updated)})
})

db.exec('CREATE TABLE IF NOT EXISTS shared_colour_themes(code TEXT PRIMARY KEY,theme_json TEXT NOT NULL)');
// Shared theme links are bounded: 50 per account (the least recently used one makes room), 50,000 in
// total, and a link nobody has opened or re-shared for 180 days is removed. Rows from before this change count
// as used on the day the columns were added.
for(const [name,definition] of [['user_id','INTEGER'],['used_at','INTEGER NOT NULL DEFAULT 0']])if(!db.prepare('PRAGMA table_info(shared_colour_themes)').all().some(column=>column.name===name))db.exec(`ALTER TABLE shared_colour_themes ADD COLUMN ${name} ${definition}`)
db.prepare('UPDATE shared_colour_themes SET used_at=? WHERE used_at=0').run(Date.now())
const sharedThemeLimits={perUser:50,total:50000,idleMs:180*864e5}
const pruneSharedThemes=()=>{try{db.prepare('DELETE FROM shared_colour_themes WHERE used_at<?').run(Date.now()-sharedThemeLimits.idleMs);db.prepare('DELETE FROM shared_colour_themes WHERE code IN (SELECT code FROM shared_colour_themes ORDER BY used_at DESC,code LIMIT -1 OFFSET ?)').run(sharedThemeLimits.total)}catch(error){console.error('Could not prune shared themes:',error.message)}}
if(THEMES_ENABLED){pruneSharedThemes();setInterval(pruneSharedThemes,3600000).unref()}
app.post('/api/themes/share',requireUser,(req,res)=>{if(!THEMES_ENABLED)return res.sendStatus(404);if(!req.body.theme||!validColourTheme(req.body.theme))return res.status(400).json({error:'Choose a valid theme.'});const theme=cleanColourTheme(req.body.theme),json=JSON.stringify(theme),code=crypto.createHash('sha256').update(json).digest('hex').slice(0,12);db.transaction(()=>{if(!db.prepare('SELECT 1 FROM shared_colour_themes WHERE code=?').get(code))db.prepare('DELETE FROM shared_colour_themes WHERE code IN (SELECT code FROM shared_colour_themes WHERE user_id=? ORDER BY used_at DESC,code LIMIT -1 OFFSET ?)').run(req.user.id,sharedThemeLimits.perUser-1);db.prepare('INSERT INTO shared_colour_themes(code,theme_json,user_id,used_at) VALUES(?,?,?,?) ON CONFLICT(code) DO UPDATE SET used_at=excluded.used_at').run(code,json,req.user.id,Date.now())})();res.json({code})});
app.get('/api/themes/shared/:code',(req,res)=>{if(!THEMES_ENABLED)return res.sendStatus(404);if(!/^[a-f0-9]{12}$/.test(req.params.code))return res.status(404).json({error:'Theme not found.'});const row=db.prepare('SELECT theme_json,used_at FROM shared_colour_themes WHERE code=?').get(req.params.code);if(!row)return res.status(404).json({error:'Theme not found.'});if(row.used_at<Date.now()-864e5)db.prepare('UPDATE shared_colour_themes SET used_at=? WHERE code=?').run(Date.now(),req.params.code);res.json({theme:JSON.parse(row.theme_json)})});
app.patch('/api/settings',requireUser,(req,res)=>{
  if(!THEMES_ENABLED&&req.body)for(const key of ['colourTheme','customColourThemes'])delete req.body[key];
  if(!PROFILE_THEMES_ENABLED&&req.body)delete req.body.profileTheme;

  if(req.body.profileTimeZone){try{new Intl.DateTimeFormat('en',{timeZone:req.body.profileTimeZone})}catch{return res.status(400).json({error:'Choose a valid time zone.'})}}
  if(Object.hasOwn(req.body,'dateFormat')&&!['auto','iso','dayFirst','monthFirst'].includes(req.body.dateFormat))return res.status(400).json({error:'Choose a valid date format.'});
  if(Object.hasOwn(req.body,'colourTheme')&&!validColourTheme(req.body.colourTheme))return res.status(400).json({error:'Choose 2–5 valid colours, an angle from 0–360 and intensity from 0–100.'});
  if(Object.hasOwn(req.body,'customColourThemes')&&(!Array.isArray(req.body.customColourThemes)||req.body.customColourThemes.length>20||!req.body.customColourThemes.every(value=>value!==null&&validColourTheme(value))||new Set(req.body.customColourThemes.map(value=>value.id)).size!==req.body.customColourThemes.length))return res.status(400).json({error:'Save up to 20 valid, uniquely named theme entries.'});
  if(Object.hasOwn(req.body,'colourTheme'))req.body.colourTheme=cleanColourTheme(req.body.colourTheme);
  if(Object.hasOwn(req.body,'customColourThemes'))req.body.customColourThemes=req.body.customColourThemes.map(cleanColourTheme);
  if(Object.hasOwn(req.body,'profileTheme')&&!validProfileTheme(req.body.profileTheme))return res.status(400).json({error:'Choose a valid profile theme.'});
  const oldThemes=JSON.parse(req.user.settings_json||'{}').customColourThemes||[];
  const addsCustom=Array.isArray(req.body.customColourThemes)&&req.body.customColourThemes.some(theme=>!oldThemes.some(old=>JSON.stringify(old)===JSON.stringify(theme)));
  if(!hasMootedPlus(req.user.id)&&(addsCustom||(req.body.colourTheme&&!matchingColourPreset(req.body.colourTheme))))return res.status(403).json({error:'Custom colour themes require Mooted Plus.'});
  if(req.body.colourTheme){const appearance=matchingColourPreset(req.body.colourTheme)?.appearance||req.body.colourTheme.appearance;if(appearance)db.prepare('UPDATE users SET theme=? WHERE id=?').run(appearance,req.user.id)}
  if(Object.hasOwn(req.body,'accentColor')&&req.body.accentColorMode!=='auto')req.body.accentColorMode='manual'
  if(req.body.accentColorMode==='auto')delete req.body.accentColor
  if(Object.hasOwn(req.body,"chatFontSize") && ![0,12,13,14,16,18,20,22,24].includes(req.body.chatFontSize))return res.status(400).json({error:"Choose a supported chat font size."});
  if(Object.hasOwn(req.body,'groupInvites')&&!['friends','nobody'].includes(req.body.groupInvites))return res.status(400).json({error:'Choose who can add you to group chats.'});
  if(Object.hasOwn(req.body,'messageGroupSpacing')&&![null,0,4,8,12,16,24].includes(req.body.messageGroupSpacing))return res.status(400).json({error:'Choose a supported message spacing.'})
  if(Object.hasOwn(req.body,'channelTypingDisplay')&&!['avatars','dots','hidden'].includes(req.body.channelTypingDisplay))return res.status(400).json({error:'Choose a supported typing indicator.'})
  if(Object.hasOwn(req.body,'chatMediaSaturation')&&![0,25,50,75,100].includes(req.body.chatMediaSaturation))return res.status(400).json({error:'Choose a supported saturation value.'});
  // Every key is checked against the shape the client uses. The values are parsed on each profile build and
  // some (accent colour, profile theme) are shown to other users, so nothing free-form or oversized is stored.
  if(invalidSetting(req.body))return res.status(400).json({error:'That setting value is not valid.'})
  const allowed=Object.keys(defaultSettings)
  // Store only values the user has actually set, so unset keys keep following defaultSettings.
  const current=JSON.parse(req.user.settings_json||'{}')
  for(const key of allowed)if(Object.hasOwn(req.body,key))current[key]=key==='aboutMe'?String(req.body[key]).trim().slice(0,plusEntitlements(req.user.id).maxBioLength):key==='profileTheme'?normaliseProfileTheme(req.body[key]):key==='shortcuts'?Object.fromEntries(Object.entries(req.body[key])):req.body[key]
  db.prepare('UPDATE users SET settings_json=? WHERE id=?').run(JSON.stringify(current),req.user.id)
  if(req.body.showRecentGames===false)richPresence.forgetRecentGames(req.user.id)
  const updated=db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)
  if(['profileTheme','accentColor','aboutMe','profileVisibility'].some(key=>Object.hasOwn(req.body,key)))notifyProfileUpdated(updated);
  // The account's other open apps and tabs pick the change up straight away.
  notifyUsers([updated.id],{type:'settings-updated'})
  res.json({user:publicUser(updated)})
})

app.get('/api/account/standing',(req,res)=>{const user=currentUser(req);if(!user)return res.status(401).json({error:'Not authenticated.'});const moderation=moderationFor(user.id),restrictions=moderation?.restrictions||{},count=Object.values(restrictions).filter(Boolean).length,level=['suspended','banned'].includes(moderation?.status)?4:count>=2?2:count?1:0;res.json({level,restrictions,restrictionExpiries:moderation?.restrictionExpiries||{},reason:level?moderation?.reason||'':'',expiresAt:moderation?.expires_at||null,status:moderation?.status||'active',violations:db.prepare('SELECT id,action,reason,expires_at AS expiresAt,cleared_at AS clearedAt,created_at AS createdAt FROM account_violations WHERE user_id=? ORDER BY id DESC').all(user.id)})})

app.patch('/api/account',requireUser,async(req,res)=>{
  const email=req.user.email;
  if(req.body.email!==undefined&&normalize(req.body.email).toLowerCase()!==email.toLowerCase()){
    return res.status(400).json({error:'Verify both email addresses using Change email in Account settings.'});
  }
  const rawUsername=String(req.body.username??req.user.username)
  const username=rawUsername.trim()
  if(email.length>254||!/^\S+@\S+\.\S+$/.test(email))return res.status(400).json({error:'Enter a valid email address.'})
  if(rawUsername!==username||username.length<2||username.length>24||!/^[a-z0-9_ ]+$/i.test(username))return res.status(400).json({error:'Username must be 2–24 letters, numbers, spaces, or underscores and cannot start or end with a space.'})
  if(offensiveName(username))return res.status(400).json({error:offensiveNameMessage})
  const duplicate=db.prepare('SELECT id FROM users WHERE (email=? OR username=?) AND id!=?').get(email,username,req.user.id)
  if(duplicate)return res.status(409).json({error:'That email address or username is already in use.'})
  if(usernameReservations.reservedForOther(username,req.user.id))return res.status(409).json({error:'That username is temporarily reserved. Choose another username.'})
  usernameReservations.change(req.user.id,username,email)
  const updated=db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)
  notifyProfileUpdated(updated)
  res.json({user:publicUser(updated)})
})

app.patch('/api/account/password',requireUser,async(req,res)=>{
  const newPassword=String(req.body.newPassword||'')
  // Validate first: a request that cannot succeed must not cost a bcrypt run.
  if(newPassword.length<8||Buffer.byteLength(newPassword,'utf8')>72)return res.status(400).json({error:'New password must be at least 8 characters and at most 72 UTF-8 bytes.'})
  if(weakPassword(newPassword,req.user.username,req.user.email))return res.status(400).json({error:weakPasswordMessage})
  if(!await confirmPassword(req,res,req.body.currentPassword))return
  const passwordHash=await passwords.hash(newPassword,12)
  db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(passwordHash,req.user.id)
  rememberDevice(res,{id:req.user.id,password_hash:passwordHash})
  accountNotice(req.user,'Your Mooted password was changed',['The password of your Mooted account was just changed in Account settings. Your other devices were signed out.'])
  const currentHash=tokenHash(req.cookies[cookieName]||'')
  db.prepare('DELETE FROM sessions WHERE user_id=? AND token_hash!=?').run(req.user.id,currentHash)
  for(const socket of socketClients.get(req.user.id)||[])if(socket.sessionHash!==currentHash)socket.close(1008,'Password changed')
  res.status(204).end()
})

app.post('/api/account/2fa/setup',requireUser,async(req,res)=>{
  if(req.user.totp_enabled)return res.status(409).json({error:'Disable existing two-factor authentication before setting it up again.'})
  // Enrolment needs the password: otherwise a stolen session could add its own authenticator and lock the owner out.
  if(!await confirmPassword(req,res,req.body.password))return
  const secret=base32Encode(crypto.randomBytes(20))
  db.prepare('UPDATE users SET totp_secret=?,totp_enabled=0,totp_last_step=0 WHERE id=?').run(sealTotp(secret),req.user.id)
  const label=encodeURIComponent(`Mooted:${req.user.email}`),issuer=encodeURIComponent('Mooted')
  const uri=`otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`
  const qrCode=await QRCode.toDataURL(uri,{width:240,margin:1,color:{dark:'#111018',light:'#ffffff'}})
  res.json({secret,uri,qrCode})
})

app.post('/api/account/2fa/enable',requireUser,(req,res)=>{
  const fresh=db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)
  if(fresh.totp_enabled)return res.status(409).json({error:'Two-factor authentication is already enabled.'})
  // The code that confirms enrolment is spent too, so it cannot be replayed at sign-in.
  const key='2fa-enrol:'+req.user.id
  const wait=authFailures.locked(key)
  if(wait)return tooManyCodes(res,wait)
  const step=totpStep(fresh.totp_secret,req.body.code)
  if(!step){
    if(authFailures.fail(key,5,15*60000))return tooManyCodes(res,authFailures.locked(key))
    return res.status(400).json({error:'Enter a valid 6-digit authentication code.'})
  }
  const codes=db.transaction(()=>{db.prepare('UPDATE users SET totp_enabled=1,totp_last_step=? WHERE id=?').run(step,req.user.id);authFailures.clear(key);authFailures.clear('2fa:'+req.user.id);return backupCodes.generate(req.user.id)})()
  accountNotice(fresh,'Two-factor authentication was turned on for your Mooted account',['Two-factor authentication was just turned on for your Mooted account. Signing in now needs a code from your authenticator app or a backup code.'])
  res.json({user:publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)),backupCodes:codes})
})

app.post('/api/account/2fa/disable',requireUser,async(req,res)=>{
  if(!await confirmPassword(req,res,req.body.password))return
  const checked=checkSecondFactor(req.user,req.body.code)
  if(checked==='locked')return tooManyCodes(res,authFailures.locked('2fa:'+req.user.id))
  if(checked!=='ok')return res.status(400).json({error:'Authentication or backup code is invalid.'})
  db.transaction(()=>{db.prepare("UPDATE users SET totp_enabled=0,totp_secret='' WHERE id=?").run(req.user.id);backupCodes.clear(req.user.id)})()
  accountNotice(req.user,'Two-factor authentication was turned off for your Mooted account',['Two-factor authentication was just turned off for your Mooted account. Signing in now needs only your password.'])
  res.json({user:publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id))})
})

// Backup codes: remaining count, and regeneration confirmed by the current password or an authenticator code.
app.get('/api/account/2fa/backup-codes',requireUser,(req,res)=>{
  res.json({enabled:Boolean(req.user.totp_enabled),remaining:req.user.totp_enabled?backupCodes.remaining(req.user.id):0,total:backupCodes.total})
})
app.post('/api/account/2fa/backup-codes',requireUser,async(req,res)=>{
  if(!req.user.totp_enabled)return res.status(400).json({error:'Turn on two-factor authentication first.'})
  const password=String(req.body.password||''),code=String(req.body.code||'')
  if(password){if(!await confirmPassword(req,res,password))return}
  else{
    const checked=code?checkSecondFactor(req.user,code,{backup:false}):''
    if(checked==='locked')return tooManyCodes(res,authFailures.locked('2fa:'+req.user.id))
    if(checked!=='ok')return res.status(403).json({error:'Enter your current password or a valid 6-digit authentication code.'})
  }
  const codes=backupCodes.generate(req.user.id)
  res.json({backupCodes:codes,remaining:codes.length,total:backupCodes.total})
})

registerPasskeys({app,db,requireUser,confirmIdentity,confirmPassword,completeSignIn,accountNotice,production,siteOrigin})

app.get('/api/account/sessions',requireUser,(req,res)=>{
  const token=req.cookies[cookieName],hash=token?tokenHash(token):''
  const sessions=db.prepare('SELECT id,created_at,expires_at,token_hash,user_agent,last_active_at,location FROM sessions WHERE user_id=? AND expires_at>? ORDER BY COALESCE(last_active_at,created_at) DESC,id DESC').all(req.user.id,new Date().toISOString())
  res.json({sessions:sessions.map(session=>({id:session.id,createdAt:session.created_at,expiresAt:session.expires_at,lastActiveAt:session.last_active_at||null,location:session.location||'',userAgent:session.user_agent,current:session.token_hash===hash}))})
})

app.delete('/api/account/sessions',requireUser,(req,res)=>{
  db.prepare('DELETE FROM sessions WHERE user_id=?').run(req.user.id)
  res.clearCookie(cookieName,{path:'/'})
  for(const socket of socketClients.get(req.user.id)||[])socket.close(1008,'Signed out')
  res.status(204).end()
})

app.delete('/api/account/sessions/:id',requireUser,(req,res)=>{
  const token=req.cookies[cookieName],hash=token?tokenHash(token):''
  const target=db.prepare('SELECT token_hash FROM sessions WHERE id=? AND user_id=? AND token_hash!=?').get(Number(req.params.id),req.user.id,hash)
  db.prepare('DELETE FROM sessions WHERE id=? AND user_id=? AND token_hash!=?').run(Number(req.params.id),req.user.id,hash)
  if(target)for(const socket of socketClients.get(req.user.id)||[])if(socket.sessionHash===target.token_hash)socket.close(1008,'Signed out')
  res.status(204).end()
})

app.post('/api/account/disable',requireUser,async(req,res)=>{
  if(!await confirmPassword(req,res,req.body.password))return
  db.prepare('UPDATE users SET disabled=1 WHERE id=?').run(req.user.id)
  db.prepare('DELETE FROM sessions WHERE user_id=?').run(req.user.id)
  // Every session ended, so every live connection of the account ends too.
  for(const socket of [...(socketClients.get(req.user.id)||[])])socket.close(1008,'Account disabled')
  res.clearCookie(cookieName,{path:'/'});res.status(204).end()
})

// Profile pictures are served to anyone without a session, so the uploaded bytes are never stored as they are
//. Every upload is decoded and written again in its real format: that drops EXIF/GPS and other
// metadata, ignores the declared type, bounds the pixel count and refuses files that are not images. Animated
// GIF and WebP stay animated.
const avatarFormats={jpeg:['.jpg',image=>image.jpeg({quality:92,mozjpeg:true})],png:['.png',image=>image.png({compressionLevel:9})],webp:['.webp',image=>image.webp({quality:92,effort:4})],gif:['.gif',image=>image.gif()]}
const reencodeAvatar=async file=>{
  const input=await fs.promises.readFile(file.path),metadata=await sharp(input,{animated:true,limitInputPixels:64e6}).metadata(),format=avatarFormats[metadata.format],pages=metadata.pages||1
  if(!format||(metadata.width||0)*(metadata.pageHeight||metadata.height||0)*pages>96e6)throw new Error('Unsupported profile picture')
  // rotate() applies the EXIF orientation before the metadata is dropped; sharp copies no metadata unless asked to.
  const data=await format[1](sharp(input,{animated:pages>1,limitInputPixels:96e6}).rotate().resize(2048,2048,{fit:'inside',withoutEnlargement:true}).timeout({seconds:30})).toBuffer()
  const filename=`${path.basename(file.filename,path.extname(file.filename))}-${crypto.randomBytes(6).toString('hex')}${format[0]}`,destination=path.join(path.dirname(file.path),filename)
  await fs.promises.writeFile(destination,data,{flag:'wx'})
  return {filename,path:destination}
}
app.post('/api/me/avatar',requireUser,(req,res)=>upload.single('avatar')(req,res,async error=>{
  if(error?.code==='LIMIT_FILE_SIZE')return res.status(413).json({error:'Profile pictures must be 3 MB or smaller.'})
  if(error)return res.status(400).json({error:'Choose a valid JPG, PNG, WebP or GIF image.'})
  if(!req.file)return res.status(400).json({error:'Choose a JPG, PNG, WebP or GIF image.'})
  let stored
  try{stored=await reencodeAvatar(req.file)}catch{return res.status(400).json({error:'Choose a valid JPG, PNG, WebP or GIF image.'})}finally{fs.rm(req.file.path,{force:true},()=>{})}
  const avatarUrl=`/uploads/${stored.filename}`
  db.prepare('UPDATE users SET avatar_url=? WHERE id=?').run(avatarUrl,req.user.id)
  purgeDiscardedUploads()
  try{await refreshAvatarAccent(db,req.user.id,stored.path)}catch{}
  const updated=db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)
  notifyProfileUpdated(updated)
  res.json({user:publicUser(updated)})
}))

app.post('/api/me/banner',requireUser,(req,res)=>{
  if(!PROFILE_BANNERS_ENABLED)return res.status(404).json({error:'Profile banners are not available.'})
  communityBannerUpload.single('banner')(req,res,async error=>{
    if(error)return res.status(error.code==='LIMIT_FILE_SIZE'?413:400).json({error:'Choose an image up to 8 MB.'})
    if(!req.file)return res.status(400).json({error:'Choose a JPG, PNG, WebP or GIF image.'})
    try{
      const image=await compressCommunityImage(req.file,{banner:true})
      const current=db.prepare('SELECT settings_json FROM users WHERE id=?').get(req.user.id)
      const settings=JSON.parse(current?.settings_json||'{}')
      settings.profileBannerUrl=`/community-uploads/${image.filename}`
      db.prepare('UPDATE users SET settings_json=? WHERE id=?').run(JSON.stringify(settings),req.user.id)
    }catch{
      fs.rm(req.file.path,{force:true},()=>{})
      return res.status(400).json({error:'That image could not be processed.'})
    }
    purgeDiscardedUploads()
    res.json({user:publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id))})
  })
})
app.delete('/api/me/banner',requireUser,(req,res)=>{
 const current=db.prepare('SELECT settings_json FROM users WHERE id=?').get(req.user.id)
 const settings=JSON.parse(current?.settings_json||'{}')
 delete settings.profileBannerUrl
 db.prepare('UPDATE users SET settings_json=? WHERE id=?').run(JSON.stringify(settings),req.user.id)
 purgeDiscardedUploads()
 res.status(204).end()
})
app.delete('/api/me/avatar',requireUser,async(req,res)=>{
  db.prepare("UPDATE users SET avatar_url=? WHERE id=?").run(defaultAvatarUrl(req.user.id),req.user.id)
  purgeDiscardedUploads()
  await refreshAvatarAccent(db,req.user.id)
  const updated=db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id);notifyProfileUpdated(updated)
  res.status(204).end()
})

// Data export. It needs the password again (and the second factor when enabled), so it is a POST with a JSON
// body; the old GET link only explains that. One export per account and two in total run at a time, and the
// owner is told by mail.
const exportsRunning=new Set()
app.get('/api/me/data.pdf',requireUser,(req,res)=>res.status(403).json({error:'Confirm your password in Account settings to export your data.'}))
app.post('/api/me/data.pdf',requireUser,async(req,res)=>{
  const userId=req.user.id
  if(exportsRunning.has(userId)||exportsRunning.size>=2)return res.status(429).set('Retry-After','10').json({error:'Another data export is still running. Try again in a moment.'})
  exportsRunning.add(userId)
  try{
    if(!await confirmIdentity(req,res))return
    if(await sendAccountData(db,req.user,accountMediaDirectories,res,siteOrigin,typeof req.body.include==='string'?req.body.include:undefined))accountNotice(req.user,'Your Mooted account data was exported',['A copy of your Mooted account data was just downloaded from Account settings.'])
  }finally{exportsRunning.delete(userId)}
})

app.delete('/api/me',requireUser,(req,res)=>res.status(409).json({error:'Schedule account deletion in Account settings.'}));

app.get('/api/account-switch',(req,res)=>{res.set('Cache-Control','no-store');const active=currentUser(req),saved=browserSessions(req);if(saved.length)rememberBrowserSessions(res,saved);res.json({accounts:saved.map(({user})=>({id:user.id,publicId:user.public_id,username:user.username,displayName:user.display_name,avatarUrl:user.avatar_url||'',active:active?.id===user.id})),limit:8})});
app.post(['/api/account-switch/switch','/api/account-switch/remove'],(req,res)=>{res.set('Cache-Control','no-store');if(req.get('origin')){try{if(!validRequestOrigin(req.get('origin'),req.get('host'),production,siteOrigin))return res.status(403).json({error:'Invalid request origin.'})}catch{return res.status(403).json({error:'Invalid request origin.'})}}const items=browserSessions(req),target=items.find(i=>i.user.id===Number(req.body.userId));if(!target)return res.status(403).json({error:'Sign into this account before switching to it.'});const activeToken=req.cookies[cookieName];if(req.path.endsWith('/remove')){db.prepare('DELETE FROM sessions WHERE token_hash=?').run(target.tokenHash);const remaining=items.filter(i=>i!==target);rememberBrowserSessions(res,remaining);if(tokenHash(activeToken||'')===target.tokenHash){if(remaining.length)activateBrowserSession(res,remaining[0]);else res.clearCookie(cookieName,{httpOnly:true,sameSite:'lax',secure:production,path:'/'})}for(const socket of socketClients.get(target.user.id)||[])if(socket.sessionHash===target.tokenHash)socket.close(1008,'Signed out');res.json({activeRemoved:tokenHash(activeToken||'')===target.tokenHash,hasAccounts:remaining.length>0});return}activateBrowserSession(res,target);rememberBrowserSessions(res,[target,...items.filter(i=>i!==target)],{rotate:true});const old=currentUser(req);if(activeToken&&tokenHash(activeToken)!==target.tokenHash)db.prepare('DELETE FROM mobile_push_subscriptions WHERE session_id IN (SELECT id FROM sessions WHERE token_hash=?)').run(tokenHash(activeToken));for(const socket of socketClients.get(old?.id)||[])if(socket.sessionHash===tokenHash(activeToken||''))socket.close(1008,'Account switched');res.json({ok:true})});
// Passwords are hashed in a bounded worker queue (src/password-hashing.js); when it is full, ask the client to retry.
app.use('/api',(error,req,res,next)=>{if(!passwordQueueFull(error)||res.headersSent)return next(error);sendPasswordBusy(res)})
app.post('/api/logout',(req,res)=>{
  const saved=browserSessions(req);rememberBrowserSessions(res,saved.filter(i=>i.tokenHash!==tokenHash(req.cookies[cookieName]||'')));
  const token=req.cookies[cookieName]
  if(token){
    // Close the live connections of the session that ends here, so it stops receiving events at once.
    const hash=tokenHash(token),owner=db.prepare('SELECT user_id FROM sessions WHERE token_hash=?').get(hash)
    db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hash)
    if(owner)for(const socket of [...(socketClients.get(owner.user_id)||[])])if(socket.sessionHash===hash)socket.close(1008,'Signed out')
  }
  res.clearCookie(cookieName,{httpOnly:true,sameSite:'lax',secure:production,path:'/'})
  res.status(204).end()
})

const communityIdsForUser=userId=>db.prepare('SELECT community_id AS id FROM community_members WHERE user_id=?').all(userId).map(row=>row.id)
try{db.exec("ALTER TABLE communities ADD COLUMN vanity_code TEXT NOT NULL DEFAULT ''")}catch{}
// What a community object carries depends on the viewer. Managers get every setting (AutoMod word lists, auto roles);
// other members get the few the client shows them; people who are not members (Discovery, staff views) get the public flags only and no
// owner ID. The permanent invite code goes only to members who may create invites: it used to reach every member and could never be changed.
const memberCommunitySettings=['rulesChannelId','updatesChannelId','systemChannelId','welcomeMessages','hideJoinMessages','defaultNotifications','verification','requireModerator2fa','invitesPaused','hideOfflineMembers']
// From this many members, offline members are always left out of the member list. The server's own choice is kept for if it shrinks again.
const offlineMembersLocked=communityId=>db.prepare('SELECT COUNT(*) AS count FROM community_members WHERE community_id=?').get(communityId).count>=OFFLINE_MEMBERS_LIMIT
const communitySummary=(row,userId,permissions=communityPermissions(row.id,userId))=>{
  const settings=JSON.parse(row.settings_json||'{}'),member=Boolean(permissions),manager=Boolean(permissions?.manageCommunity)
  const visible=manager?settings:{...Object.fromEntries((member?memberCommunitySettings:[]).filter(key=>Object.hasOwn(settings,key)).map(key=>[key,settings[key]])),discoverable:Boolean(settings.discoverable)}
  const locked=member&&offlineMembersLocked(row.id);if(locked)visible.hideOfflineMembers=true
  return{id:row.id,publicId:row.public_id,name:row.name,description:row.description||'',iconUrl:row.icon_url,bannerUrl:row.banner_url||'',inviteBackgroundUrl:row.invite_background_url||'',inviteCode:manager||permissions?.createInvites?row.invite_code:'',vanityCode:row.vanity_code||'',ownerId:member?row.owner_id:null,owner:row.owner_id===userId,verified:Boolean(row.verified),discoverable:Boolean(settings.discoverable),createdAt:row.created_at,offlineMembersLocked:locked,settings:visible}}
// Replaces the permanent invite code; the old one stops working at once. Codes are unique across permanent, custom and ordinary invites.
// While invites are paused nobody new gets in, through a link or Discovery. Members keep access and bans still answer first.
const invitesPaused=community=>JSON.parse(community.settings_json||'{}').invitesPaused===true
const denyPausedInvites=(req,res,community)=>{if(!invitesPaused(community)||communityMembership(community.id,req.user.id))return false;res.status(403).json({error:'This server has paused invites. Try again later.',code:'INVITES_PAUSED'});return true}
const resetCommunityInviteCode=(communityId,actorId)=>{
  let code=inviteCode();while(db.prepare("SELECT 1 FROM communities WHERE invite_code=? OR (vanity_code<>'' AND vanity_code=? COLLATE NOCASE)").get(code,code)||db.prepare('SELECT 1 FROM community_invites WHERE code=?').get(code))code=inviteCode()
  db.prepare('UPDATE communities SET invite_code=? WHERE id=?').run(code,communityId);auditCommunity(communityId,actorId,'INVITE_CODE_RESET','Permanent invite code');notifyCommunity(communityId,{type:'communities-updated',communityId})
  return code
}
// Member and online counts of a community from two queries. Connected members who set themselves to offline (invisible) do not count as
// online; a bot counts while its gateway polled in the last minute. This used to ask the database about every member without an open
// socket, one query each, for every community in /api/communities, Discovery and invite previews.
const communityLiveCounts=communityId=>{
  const members=db.prepare('SELECT m.user_id AS id,u.status FROM community_members m JOIN users u ON u.id=m.user_id WHERE m.community_id=?').all(communityId)
  const online=new Set(members.filter(member=>member.status!=='invisible'&&socketClients.has(member.id)).map(member=>member.id))
  try{for(const bot of db.prepare("SELECT m.user_id AS id FROM community_members m JOIN developer_bots b ON b.user_id=m.user_id JOIN users u ON u.id=m.user_id WHERE m.community_id=? AND b.last_seen>? AND b.token_hash IS NOT NULL AND u.status IS NOT 'invisible'").all(communityId,Date.now()-60000))online.add(bot.id)}catch{}
  return{memberCount:members.length,onlineCount:online.size}}
const blockedCommunityName=value=>{const compact=String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/0/g,'o').replace(/[1!|]/g,'i').replace(/3/g,'e').replace(/4/g,'a').replace(/5/g,'s').replace(/7/g,'t');return /n[i1]gg(?:er|a)|f[a4]gg[o0]t|k[i1]ke|ch[i1]nk/.test(compact)}
// Events about one channel (new messages, typing) only reach members who can see it.
const notifyCommunity=(communityId,payload)=>notifyUsers(payload?.channelId?cachedChannelViewerIds(communityId,payload.channelId):db.prepare('SELECT user_id FROM community_members WHERE community_id=?').all(communityId).map(row=>row.user_id),payload)
const emitMessageSound=installMessageSoundEvents({app,db,notifyUsers,can,usersBlocked,isConnected:id=>socketClients.has(id)});
const auditCommunity=(communityId,actorId,action,target='',details='')=>db.prepare('INSERT INTO community_audit_log(community_id,actor_id,action,target,details) VALUES(?,?,?,?,?)').run(communityId,actorId,action,target,details)
const broadcastVoiceModeration=(communityId,userId,flags)=>{
  for(const target of voicePeers.values())if(target.communityId===communityId&&target.userId===userId){
    target.participant=effectiveVoiceState(target,voiceFlags(target,flags));target.muted=target.participant.muted;target.deafened=target.participant.deafened;
    const message=JSON.stringify({type:'voice-participant-state',peerId:target.peerId,...target.participant});
    for(const peer of voiceRooms.get(target.channelId)?.values()||[])if(peer.socket.readyState===1)peer.socket.send(message);
  }
  notifyCommunity(communityId,{type:'voice-rooms-updated',communityId});
};
registerVoiceModeration(app,{db,requireUser,can,mayManageMember,store:voiceModeration,broadcast:broadcastVoiceModeration,auditCommunity,denyModeration2fa});
// Drops a member's sockets from the community's voice rooms on the server (kick, ban, leave, timeout) instead of only asking the client to leave.
const disconnectCommunityVoice=(communityId,userId)=>{for(const client of socketClients.get(userId)||[])if(client.voicePeer?.communityId===communityId){client.send(JSON.stringify({type:'voice-force-state',action:'disconnect'}));leaveVoicePeer(client)}}
registerMemberModView(app,{db,requireUser,communityPermissions,can,defaultRolePermissions,auditCommunity,notifyCommunity,notifyUsers,disconnectMember:disconnectCommunityVoice,removeMember:removeCommunityMember,denyModeration2fa});
const ownedCommunity=(id,userId)=>db.prepare('SELECT * FROM communities WHERE id=? AND owner_id=?').get(Number(id),userId)
// What community managers may store in a community's settings. The settings route and template copies both go
// through these, so nothing else from a request or a snapshot is ever written. role and channel return the ID to store, or nothing.
const cleanAutomodSettings=(source,role,channel)=>({enabled:source.enabled!==false,rules:(Array.isArray(source.rules)?source.rules:[]).filter(rule=>rule&&typeof rule==='object').slice(0,20).map((rule,index)=>({id:String(rule.id||crypto.randomBytes(6).toString('hex')).replace(/[^a-z0-9_-]/gi,'').slice(0,40)||`rule-${index+1}`,name:String(rule.name||`Rule ${index+1}`).trim().slice(0,80),enabled:rule.enabled!==false,common:{insults:Boolean(rule.common?.insults),sexual:Boolean(rule.common?.sexual),profanity:Boolean(rule.common?.profanity)},keywords:(Array.isArray(rule.keywords)?rule.keywords:[]).map(value=>String(value).trim().slice(0,60)).filter(Boolean).slice(0,1000),allowList:(Array.isArray(rule.allowList)?rule.allowList:[]).map(value=>String(value).trim().slice(0,60)).filter(Boolean).slice(0,100),spam:Boolean(rule.spam),mentionSpam:Boolean(rule.mentionSpam),mentionLimit:Math.min(50,Math.max(1,Number(rule.mentionLimit)||5)),blockMessage:true,customMessage:String(rule.customMessage||'').trim().slice(0,150),alertChannelId:channel(rule.alertChannelId)||null,timeoutEnabled:Boolean(rule.timeoutEnabled),timeoutMinutes:Math.min(10080,Math.max(1,Number(rule.timeoutMinutes)||10)),exemptRoleIds:(Array.isArray(rule.exemptRoleIds)?rule.exemptRoleIds:[]).map(role).filter(Boolean).slice(0,100),exemptChannelIds:(Array.isArray(rule.exemptChannelIds)?rule.exemptChannelIds:[]).map(channel).filter(Boolean).slice(0,100)}))})
// What a member is notified about when they have not chosen: the server's default, and only @mentions when it has none.
const defaultNotificationLevel=settingsJson=>({all:'all',none:'nothing'})[JSON.parse(settingsJson||'{}').defaultNotifications]||'mentions'
const communityNotificationDefaults=['all','mentions','none'],communityVerificationLevels=['none','low','medium','high']
// A template copies only what a manager could have set on the settings page, with role and channel IDs translated to the new
// community. The staff flag (discoverable) and the source owner's 2FA requirement are never copied.
const copiedCommunitySettings=(source,roleIds,channelIds)=>{
  const from=source&&typeof source==='object'&&!Array.isArray(source)?source:{},settings={},role=id=>roleIds.get(Number(id)),channel=id=>channelIds.get(Number(id))
  if(typeof from.welcomeMessages==='boolean')settings.welcomeMessages=from.welcomeMessages;else if(from.hideJoinMessages)settings.welcomeMessages=false
  if(from.hideOfflineMembers===true)settings.hideOfflineMembers=true
  if(communityNotificationDefaults.includes(from.defaultNotifications))settings.defaultNotifications=from.defaultNotifications
  if(communityVerificationLevels.includes(from.verification))settings.verification=from.verification
  for(const key of ['rulesChannelId','updatesChannelId','systemChannelId'])if(channel(from[key]))settings[key]=channel(from[key])
  const autoRoleIds=[...new Set((Array.isArray(from.autoRoleIds)?from.autoRoleIds:[]).map(role).filter(Boolean))].slice(0,10);if(autoRoleIds.length)settings.autoRoleIds=autoRoleIds
  if(from.autoMod&&typeof from.autoMod==='object'&&Array.isArray(from.autoMod.rules))settings.autoMod=cleanAutomodSettings(from.autoMod,role,channel)
  return settings
}
// One emoji. The picker leaves out the variation selector on some symbols, so those are accepted too.
const validRoleEmoji=value=>typeof value==='string'&&value.length<=40&&/^(?:\p{RGI_Emoji}|\p{Extended_Pictographic}\u{FE0F}?)$/v.test(value)
const communityTemplateSnapshot=communityId=>{
  const community=db.prepare('SELECT name,description,settings_json AS settingsJson FROM communities WHERE id=?').get(communityId)
  const roles=db.prepare('SELECT id,name,color,permissions_json AS permissionsJson,position,mentionable,hoisted,icon FROM community_roles WHERE community_id=? ORDER BY position,id').all(communityId)
  const categories=db.prepare('SELECT id,name,position,parent_id AS parentId,inner_position AS innerPosition FROM community_categories WHERE community_id=? ORDER BY position,id').all(communityId)
  const channels=db.prepare('SELECT id,name,kind,position,category_id AS categoryId,topic,slowmode,mature,link_url AS linkUrl,voice_user_limit AS voiceUserLimit,voice_bitrate AS voiceBitrate FROM community_channels WHERE community_id=? ORDER BY position,id').all(communityId)
  const overrides=db.prepare('SELECT o.channel_id AS channelId,o.role_id AS roleId,o.allow_json AS allowJson,o.deny_json AS denyJson FROM community_channel_overrides o JOIN community_channels c ON c.id=o.channel_id WHERE c.community_id=?').all(communityId)
  return {version:1,community:{name:community.name,description:community.description||'',settings:JSON.parse(community.settingsJson||'{}')},roles:roles.map(role=>({...role,icon:validRoleEmoji(role.icon)?role.icon:'',permissions:JSON.parse(role.permissionsJson||'{}'),permissionsJson:undefined,mentionable:Boolean(role.mentionable),hoisted:Boolean(role.hoisted)})),categories,channels:channels.map(channel=>({...channel,mature:Boolean(channel.mature)})),overrides:overrides.map(item=>({...item,allow:JSON.parse(item.allowJson||'{}'),deny:JSON.parse(item.denyJson||'{}'),allowJson:undefined,denyJson:undefined}))}
}
const createCommunityFromSnapshot=(snapshot,userId,nameOverride='')=>db.transaction(()=>{
  const source=snapshot?.community||{},name=normalize(nameOverride||source.name||'New community').slice(0,100)
  if(name.length<2||blockedCommunityName(name))throw new Error('That template has an invalid community name.')
  const result=db.prepare('INSERT INTO communities(public_id,owner_id,name,invite_code,description,settings_json) VALUES(?,?,?,?,?,?)').run(uniquePublicId('communities'),userId,name,inviteCode(),String(source.description||'').slice(0,300),'{}'),communityId=Number(result.lastInsertRowid)
  db.prepare("INSERT INTO community_members(community_id,user_id,role) VALUES(?,?,'owner')").run(communityId,userId)
  const roleIds=new Map(),roles=Array.isArray(snapshot.roles)?snapshot.roles:[]
  for(const [index,role] of roles.slice(0,100).entries()){const id=Number(db.prepare('INSERT INTO community_roles(community_id,name,color,permissions_json,position,mentionable,hoisted,icon) VALUES(?,?,?,?,?,?,?,?)').run(communityId,String(role.name||'Role').slice(0,100),(role.name==='@everyone'||role.color==='')?'':/^#[0-9a-f]{6}$/i.test(role.color)?role.color:'#ffffff',JSON.stringify(role.permissions||{}),Number(role.position??index),Number(Boolean(role.mentionable)),Number(Boolean(role.hoisted)),role.name!=='@everyone'&&validRoleEmoji(role.icon)?role.icon:'').lastInsertRowid);roleIds.set(Number(role.id),id)}
  let everyoneId=roleIds.get(Number(roles.find(role=>role.name==='@everyone')?.id));if(!everyoneId)everyoneId=Number(db.prepare("INSERT INTO community_roles(community_id,name,color,permissions_json,position) VALUES(?,'@everyone','',?,0)").run(communityId,JSON.stringify(defaultRolePermissions)).lastInsertRowid)
  db.prepare('INSERT INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)').run(communityId,userId,everyoneId)
  const categoryIds=new Map();for(const [index,category] of (Array.isArray(snapshot.categories)?snapshot.categories:[]).slice(0,100).entries()){const id=Number(db.prepare('INSERT INTO community_categories(community_id,name,position) VALUES(?,?,?)').run(communityId,String(category.name||'Category').slice(0,100),Number(category.position??index)).lastInsertRowid);categoryIds.set(Number(category.id),id)}
  for(const category of Array.isArray(snapshot.categories)?snapshot.categories:[]){const id=categoryIds.get(Number(category?.id)),parentId=categoryIds.get(Number(category?.parentId));if(id&&parentId&&!nestingProblem(db,communityId,id,parentId))db.prepare('UPDATE community_categories SET parent_id=?,inner_position=? WHERE id=?').run(parentId,Number.isFinite(category.innerPosition)?category.innerPosition:null,id)}
  const channelIds=new Map();for(const [index,channel] of (Array.isArray(snapshot.channels)?snapshot.channels:[]).slice(0,250).entries()){const kind=['text','voice','link'].includes(channel.kind)?channel.kind:'text',id=Number(db.prepare('INSERT INTO community_channels(public_id,community_id,name,kind,position,category_id,topic,slowmode,mature,link_url,voice_user_limit,voice_bitrate) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run(uniquePublicId('community_channels'),communityId,String(channel.name||'channel').slice(0,100),kind,Number(channel.position??index),categoryIds.get(Number(channel.categoryId))||null,String(channel.topic||'').slice(0,1024),Math.max(0,Math.min(21600,Number(channel.slowmode)||0)),Number(Boolean(channel.mature)),String(channel.linkUrl||'').slice(0,1000),Math.max(0,Math.min(99,Number(channel.voiceUserLimit)||0)),Math.max(32,Math.min(384,Number(channel.voiceBitrate)||96))).lastInsertRowid);channelIds.set(Number(channel.id),id)}
  if(!channelIds.size)db.prepare("INSERT INTO community_channels(public_id,community_id,name,kind,position) VALUES(?,?,'general','text',0)").run(uniquePublicId('community_channels'),communityId)
  const textChannelIds=new Map((Array.isArray(snapshot.channels)?snapshot.channels:[]).filter(channel=>!['voice','link'].includes(channel.kind)&&channelIds.has(Number(channel.id))).map(channel=>[Number(channel.id),channelIds.get(Number(channel.id))])),assignableRoleIds=new Map([...roleIds].filter(([,id])=>id!==everyoneId))
  db.prepare('UPDATE communities SET settings_json=? WHERE id=?').run(JSON.stringify(copiedCommunitySettings(source.settings,assignableRoleIds,textChannelIds)),communityId)
  for(const override of Array.isArray(snapshot.overrides)?snapshot.overrides:[]){const channelId=channelIds.get(Number(override.channelId)),roleId=roleIds.get(Number(override.roleId));if(channelId&&roleId)db.prepare('INSERT INTO community_channel_overrides(channel_id,role_id,allow_json,deny_json) VALUES(?,?,?,?)').run(channelId,roleId,JSON.stringify(override.allow||{}),JSON.stringify(override.deny||{}))}
  return db.prepare('SELECT * FROM communities WHERE id=?').get(communityId)
})()

// When a bot sent allowed_mentions, only the stored targets are notified: {users:[ids],roles:[ids],everyone:bool}.
// The SQL takes the user id twice (users list, then role membership).
const allowedMentionSql=(alias,user)=>`(EXISTS(SELECT 1 FROM json_each(${alias}.allowed_mentions_json,'$.users') WHERE value=${user}) OR EXISTS(SELECT 1 FROM json_each(${alias}.allowed_mentions_json,'$.roles') r JOIN community_member_roles mr ON mr.role_id=r.value WHERE mr.user_id=${user}) OR (json_extract(${alias}.allowed_mentions_json,'$.everyone')=1 AND mentions_everyone(${alias}.content)))`
const channelMentionCount=(channelId,userId)=>{const publicId=db.prepare('SELECT public_id AS publicId FROM users WHERE id=?').get(userId)?.publicId;return db.prepare(`SELECT COUNT(*) AS count FROM community_messages message
  LEFT JOIN community_messages replied ON replied.id=message.reply_to_id
  WHERE message.channel_id=? AND message.id>COALESCE((SELECT last_read_message_id FROM community_channel_reads WHERE channel_id=? AND user_id=?),0)
  AND (CASE WHEN message.allowed_mentions_json<>'' THEN ${allowedMentionSql('message','?')} ELSE (message.content LIKE ? OR message.content LIKE ? OR mentions_everyone(message.content) OR EXISTS(SELECT 1 FROM community_member_roles mr JOIN community_channels mc ON mc.id=message.channel_id AND mc.community_id=mr.community_id WHERE mr.user_id=? AND message.content LIKE '%<@&'||mr.role_id||'>%')) END OR (message.reply_ping=1 AND replied.user_id=?))`).get(channelId,channelId,userId,userId,userId,`%<@${publicId}>%`,`%<@${userId}>%`,userId,userId).count}
const channelUnreadCount=(channelId,userId)=>db.prepare(`SELECT COUNT(*) AS count FROM community_messages message
  LEFT JOIN community_channel_reads reading ON reading.channel_id=message.channel_id AND reading.user_id=?
  WHERE message.channel_id=? AND message.id>COALESCE(reading.last_read_message_id,0)
  AND (message.user_id<>? OR COALESCE(reading.manual_unread,0)=1)`).get(userId,channelId,userId).count

const discordTemplateCode=value=>{const input=String(value||'').trim();const match=input.match(/(?:discord\.new\/|discord(?:app)?\.com\/template\/)([A-Za-z0-9_-]+)/i);return (match?.[1]||(/^[A-Za-z0-9_-]{2,100}$/.test(input)?input:'')).slice(0,100)}
const fetchDiscordTemplate=async value=>{const code=discordTemplateCode(value);if(!code)throw new Error('Enter a valid Discord template link or code.');const response=await fetch(`https://discord.com/api/v10/guilds/templates/${encodeURIComponent(code)}`,{headers:{'User-Agent':'Mooted/1.0 (Discord template importer)'},signal:AbortSignal.timeout(10000)});if(!response.ok)throw new Error(response.status===404?'That Discord template could not be found.':'Discord could not provide that template right now.');return response.json()}
const discordPermissionMap=[[0n,'createInvites'],[1n,'kickMembers'],[2n,'banMembers'],[3n,'administrator'],[4n,'manageChannels'],[5n,'manageCommunity'],[6n,'addReactions'],[7n,'viewAuditLog'],[9n,'stream'],[10n,'viewChannel'],[11n,'sendMessages'],[13n,'manageMessages'],[14n,'embedLinks'],[15n,'attachFiles'],[16n,'readHistory'],[17n,'mentionEveryone'],[18n,'useExternalEmoji'],[20n,'connect'],[21n,'speak'],[22n,'muteMembers'],[23n,'deafenMembers'],[24n,'moveMembers'],[25n,'useVoiceActivity'],[26n,'changeNickname'],[27n,'manageNicknames'],[28n,'manageRoles'],[29n,'manageWebhooks'],[30n,'manageExpressions'],[40n,'moderateMembers']]
const translateDiscordPermissions=value=>{let bits=0n;try{bits=BigInt(String(value||0))}catch{}return Object.fromEntries(discordPermissionMap.filter(([bit])=>(bits&(1n<<bit))!==0n).map(([,name])=>[name,true]))}
const discordTemplateSummary=template=>{const guild=template.serialized_source_guild||{},channels=Array.isArray(guild.channels)?guild.channels:[],categories=channels.filter(channel=>channel.type===4),supported=channels.filter(channel=>[0,2,5,13,15,16].includes(channel.type));return {code:template.code,name:guild.name||template.name||'Imported community',description:template.description||guild.description||'',creator:template.creator?.global_name||template.creator?.username||'',categoryCount:categories.length,channelCount:supported.length,textCount:supported.filter(channel=>[0,5,15,16].includes(channel.type)).length,voiceCount:supported.filter(channel=>[2,13].includes(channel.type)).length,roleCount:Math.max(0,(guild.roles||[]).filter(role=>role.name!=='@everyone').length)}}
app.post('/api/discord-templates/preview',requireUser,async(req,res)=>{try{const template=await fetchDiscordTemplate(req.body.template);res.json({template:discordTemplateSummary(template)})}catch(error){res.status(400).json({error:error.message||'Could not read that Discord template.'})}})
app.post('/api/communities/import-discord-template',requireUser,async(req,res)=>{
  if(denyRestricted(req,res,'communities'))return
  const entitlements=plusEntitlements(req.user.id),communityCount=db.prepare('SELECT COUNT(*) AS count FROM community_members WHERE user_id=?').get(req.user.id).count
  if(communityCount>=entitlements.maxCommunities)return res.status(403).json({error:`You can be in up to ${entitlements.maxCommunities} servers${entitlements.active?'':' on Free (20 with Mooted Plus)'}. Leave a server to join or create another.`,code:'SERVER_LIMIT',limit:entitlements.maxCommunities})
  let template;try{template=await fetchDiscordTemplate(req.body.template)}catch(error){return res.status(400).json({error:error.message||'Could not import that Discord template.'})}
  // The limit above was checked before waiting for Discord, so parallel imports could all pass it. Check again: nothing else runs from here to the insert.
  if(db.prepare('SELECT COUNT(*) AS count FROM community_members WHERE user_id=?').get(req.user.id).count>=entitlements.maxCommunities)return res.status(403).json({error:`You can be in up to ${entitlements.maxCommunities} servers${entitlements.active?'':' on Free (20 with Mooted Plus)'}. Leave a server to join or create another.`,code:'SERVER_LIMIT',limit:entitlements.maxCommunities})
  const guild=template.serialized_source_guild||{},name=normalize(guild.name||template.name||'Imported community').slice(0,100)
  if(name.length<2||blockedCommunityName(name))return res.status(400).json({error:'That template has a community name Mooted cannot use.'})
  const sourceChannels=Array.isArray(guild.channels)?guild.channels:[],sourceRoles=Array.isArray(guild.roles)?guild.roles:[],publicId=uniquePublicId('communities'),inviteCodeValue=inviteCode(),iconUrl=guild.icon_hash&&guild.id?`https://cdn.discordapp.com/icons/${guild.id}/${guild.icon_hash}.png?size=256`:''
  const created=db.transaction(()=>{
    const result=db.prepare('INSERT INTO communities (public_id,owner_id,name,icon_url,invite_code,description) VALUES (?,?,?,?,?,?)').run(publicId,req.user.id,name,iconUrl,inviteCodeValue,String(template.description||guild.description||'').slice(0,1000)),communityId=Number(result.lastInsertRowid)
    db.prepare("INSERT INTO community_members (community_id,user_id,role) VALUES (?,?,'owner')").run(communityId,req.user.id)
    const sourceEveryone=sourceRoles.find(role=>role.name==='@everyone'),everyonePermissions=sourceEveryone?translateDiscordPermissions(sourceEveryone.permissions):defaultRolePermissions,everyoneId=Number(db.prepare("INSERT INTO community_roles(community_id,name,color,permissions_json,position) VALUES(?,'@everyone','',?,0)").run(communityId,JSON.stringify(everyonePermissions)).lastInsertRowid),roleIds=new Map();if(sourceEveryone)roleIds.set(String(sourceEveryone.id),everyoneId)
    sourceRoles.filter(role=>role.name!=='@everyone').sort((a,b)=>(a.position||0)-(b.position||0)).slice(0,100).forEach((role,index)=>{const colour=Number(role.color)>0?`#${Number(role.color).toString(16).padStart(6,'0').slice(-6)}`:'',id=Number(db.prepare('INSERT INTO community_roles(community_id,name,color,permissions_json,position,mentionable,hoisted) VALUES(?,?,?,?,?,?,?)').run(communityId,String(role.name||'Role').slice(0,100),colour,JSON.stringify(translateDiscordPermissions(role.permissions)),index+1,Number(Boolean(role.mentionable)),Number(Boolean(role.hoist))).lastInsertRowid);roleIds.set(String(role.id),id)})
    const categoryIds=new Map();sourceChannels.filter(channel=>channel.type===4).sort((a,b)=>(a.position||0)-(b.position||0)).slice(0,100).forEach((category,index)=>{const id=Number(db.prepare('INSERT INTO community_categories(community_id,name,position) VALUES(?,?,?)').run(communityId,String(category.name||'Category').slice(0,100),index).lastInsertRowid);categoryIds.set(String(category.id),id)})
    const supported=sourceChannels.filter(channel=>[0,2,5,13,15,16].includes(channel.type)).sort((a,b)=>(a.position||0)-(b.position||0)).slice(0,250),insertChannel=db.prepare('INSERT INTO community_channels(public_id,community_id,name,kind,position,category_id,topic,slowmode,mature,voice_user_limit,voice_bitrate) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
    supported.forEach((channel,index)=>{const voice=[2,13].includes(channel.type),kind=voice?'voice':'text',channelName=String(channel.name||(voice?'Voice':'channel')).slice(0,100),channelId=Number(insertChannel.run(uniquePublicId('community_channels'),communityId,channelName,kind,index,categoryIds.get(String(channel.parent_id))||null,String(channel.topic||'').slice(0,1024),Math.max(0,Math.min(21600,Number(channel.rate_limit_per_user)||0)),Number(Boolean(channel.nsfw)),voice?Math.max(0,Math.min(99,Number(channel.user_limit)||0)):0,voice?Math.max(32,Math.min(384,Math.round((Number(channel.bitrate)||96000)/1000))):96).lastInsertRowid);for(const overwrite of (Array.isArray(channel.permission_overwrites)?channel.permission_overwrites:sourceChannels.find(parent=>String(parent.id)===String(channel.parent_id)&&parent.type===4)?.permission_overwrites)||[]){if(Number(overwrite.type)!==0)continue;const roleId=roleIds.get(String(overwrite.id));if(!roleId)continue;db.prepare('INSERT OR REPLACE INTO community_channel_overrides(channel_id,role_id,allow_json,deny_json) VALUES(?,?,?,?)').run(channelId,roleId,JSON.stringify(translateDiscordPermissions(overwrite.allow)),JSON.stringify(translateDiscordPermissions(overwrite.deny)))}})
    if(!supported.length)insertChannel.run(uniquePublicId('community_channels'),communityId,'general','text',0,null,'',0,0,0,96)
    db.prepare('INSERT OR IGNORE INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)').run(communityId,req.user.id,everyoneId);auditCommunity(communityId,req.user.id,'COMMUNITY_CREATE',name,`Imported Discord template ${template.code}`);return db.prepare('SELECT * FROM communities WHERE id=?').get(communityId)
  })()
  notifyUsers([req.user.id],{type:'communities-updated'});res.status(201).json({community:communitySummary(created,req.user.id),imported:discordTemplateSummary(template)})
})

app.get('/api/communities',requireUser,(req,res)=>{
  const rows=db.prepare('SELECT c.* FROM communities c JOIN community_members m ON m.community_id=c.id LEFT JOIN community_user_order o ON o.user_id=m.user_id AND o.community_id=c.id WHERE m.user_id=? ORDER BY COALESCE(o.position,1000000),m.joined_at,c.id').all(req.user.id)
  // One grouped query per community finds the text channels with messages after the viewer's read marker; only those are then checked
  // for access and counted for mentions. Every text channel used to cost two permission resolutions and two counts per request.
  const pending=db.prepare(`SELECT channel.id,SUM(CASE WHEN message.user_id<>? OR COALESCE(reading.manual_unread,0)=1 THEN 1 ELSE 0 END) AS count FROM community_channels channel
    LEFT JOIN community_channel_reads reading ON reading.channel_id=channel.id AND reading.user_id=?
    JOIN community_messages message ON message.channel_id=channel.id AND message.id>COALESCE(reading.last_read_message_id,0)
    WHERE channel.community_id=? AND channel.kind='text' GROUP BY channel.id
    UNION ALL SELECT channel.id,SUM(CASE WHEN activity.user_id<>? OR COALESCE(reading.manual_unread,0)=1 THEN 1 ELSE 0 END) AS count
    FROM community_channels channel
    LEFT JOIN community_channel_reads reading ON reading.channel_id=channel.id AND reading.user_id=?
    JOIN forum_channel_activity activity ON activity.channel_id=channel.id AND activity.id>COALESCE(reading.last_read_message_id,0)
    WHERE channel.community_id=? AND channel.kind='forum' GROUP BY channel.id ORDER BY 1`)
  const voicePeersNow=[...voiceRooms.values()].flatMap(room=>[...room.values()])
  const communities=rows.map(row=>{
    const voiceMembers=[...new Map(voicePeersNow.filter(peer=>peer.communityId===row.id&&can(row.id,req.user.id,'viewChannel',peer.channelId)).map(peer=>[peer.userId,{...peer.participant,peerId:undefined}])).values()].slice(0,12) // Only rooms the viewer can see, and no peer IDs outside the room.
    const readableChannels=pending.all(req.user.id,req.user.id,row.id,req.user.id,req.user.id,row.id).filter(channel=>{const permissions=communityPermissions(row.id,req.user.id,channel.id);return Boolean(permissions?.viewChannel&&permissions.readHistory)})
    // Each channel's pings go along with the server's total, so both numbers change together (client: src/channel-pings.js).
    const channelMentions=Object.fromEntries(readableChannels.map(channel=>[channel.id,channelMentionCount(channel.id,req.user.id)]).filter(([,count])=>count>0))
    const mentionCount=Object.values(channelMentions).reduce((total,count)=>total+count,0)
    const unreadChannels=readableChannels.filter(channel=>channel.count>0)
    const unreadCount=unreadChannels.reduce((total,channel)=>total+channel.count,0)
    return {...communitySummary(row,req.user.id),...communityLiveCounts(row.id),voiceMembers,mentionCount,channelMentions,unreadCount,unreadChannelIds:unreadChannels.map(channel=>channel.id)}
  })
  res.json({communities,folders:serverFolders(req.user.id)})
})

// Tells every device of an account how far it has read, so that nothing has to be read twice (client: src/channel-reads.js).
const channelPosition=db.prepare(`SELECT reading.channel_id AS channelId,reading.last_read_message_id AS messageId,reading.manual_unread AS manual,
  reading.last_read_message_id>=CASE WHEN channel.kind='forum' THEN (SELECT COALESCE(MAX(id),0) FROM forum_channel_activity WHERE channel_id=channel.id) ELSE (SELECT COALESCE(MAX(id),0) FROM community_messages WHERE channel_id=channel.id) END AS caughtUp
  FROM community_channel_reads reading JOIN community_channels channel ON channel.id=reading.channel_id WHERE reading.user_id=? AND reading.channel_id=?`)
const notifyChannelReads=(userId,channelIds)=>{const reads=channelIds.map(id=>channelPosition.get(userId,id)).filter(Boolean).map(read=>({...read,manual:Boolean(read.manual),caughtUp:Boolean(read.caughtUp)}));if(reads.length)notifyUsers([userId],{type:'channels-read',reads})}
app.put('/api/communities/:id/read',requireUser,(req,res)=>{
  const communityId=Number(req.params.id)
  if(!communityMembership(communityId,req.user.id))return res.status(404).json({error:'Community not found.'})
  const channels=db.prepare("SELECT id,kind FROM community_channels WHERE community_id=? AND kind IN ('text','forum')").all(communityId).filter(channel=>can(communityId,req.user.id,'viewChannel',channel.id)&&can(communityId,req.user.id,'readHistory',channel.id))
  const latest=db.prepare('SELECT COALESCE(MAX(id),0) AS messageId FROM community_messages WHERE channel_id=?')
  const save=db.prepare(`INSERT INTO community_channel_reads(user_id,channel_id,last_read_message_id,manual_unread,updated_at) VALUES(?,?,?,?,CURRENT_TIMESTAMP)
    ON CONFLICT(user_id,channel_id) DO UPDATE SET last_read_message_id=excluded.last_read_message_id,manual_unread=0,updated_at=CURRENT_TIMESTAMP`)
  const reads=channels.map(channel=>({channelId:channel.id,messageId:channel.kind==='forum'?db.prepare('SELECT COALESCE(MAX(id),0) AS id FROM forum_channel_activity WHERE channel_id=?').get(channel.id).id:latest.get(channel.id).messageId}))
  db.transaction(()=>reads.forEach(read=>save.run(req.user.id,read.channelId,read.messageId,0)))()
  notifyChannelReads(req.user.id,reads.map(read=>read.channelId))
  res.json({reads})
})

const validCommunityOrderIds=(userId,values)=>[...new Set((Array.isArray(values)?values:[]).map(Number).filter(Number.isFinite))].filter(id=>db.prepare('SELECT 1 FROM community_members WHERE user_id=? AND community_id=?').get(userId,id))
const saveCommunityPosition=db.prepare('INSERT INTO community_user_order(user_id,community_id,position) VALUES(?,?,?) ON CONFLICT(user_id,community_id) DO UPDATE SET position=excluded.position')
const serverFolders=registerServerFolders({app,db,requireUser,saveOrder:saveCommunityPosition,notifyUsers:(...args)=>notifyUsers(...args)});
// Folders used to be kept with the other settings.
db.transaction(()=>{
  for(const user of db.prepare("SELECT id,settings_json FROM users WHERE CASE WHEN json_valid(settings_json) THEN json_type(settings_json,'$.serverFolders') IS NOT NULL ELSE 0 END").all()){
    const {serverFolders:layout,...settings}=JSON.parse(user.settings_json)
    if(Array.isArray(layout))db.prepare('INSERT OR IGNORE INTO user_server_folders(user_id,layout_json) VALUES(?,?)').run(user.id,JSON.stringify(layout))
    db.prepare('UPDATE users SET settings_json=? WHERE id=?').run(JSON.stringify(settings),user.id)
  }
})()
app.put('/api/communities/reorder',requireUser,(req,res)=>{const ids=validCommunityOrderIds(req.user.id,req.body.communityIds);if(!ids.length)return res.status(400).json({error:'Choose communities to reorder.'});db.transaction(()=>ids.forEach((id,index)=>saveCommunityPosition.run(req.user.id,id,index)))();res.status(204).end()})

app.get('/api/discovery',requireUser,(req,res)=>{
  const joined=new Set(communityIdsForUser(req.user.id))
  const rows=db.prepare(`SELECT c.*,da.community_type AS communityType,da.description AS discoveryDescription,da.primary_language AS primaryLanguage,da.tags_json AS tagsJson FROM discovery_applications da JOIN communities c ON c.id=da.community_id WHERE da.status='approved' AND da.id=(SELECT MAX(latest.id) FROM discovery_applications latest WHERE latest.community_id=da.community_id) ORDER BY da.reviewed_at DESC,da.id DESC`).all()
  const communities=rows.filter(row=>JSON.parse(row.settings_json||'{}').discoverable).map(row=>{
    return {...communitySummary(row,req.user.id),description:row.description||row.discoveryDescription||'',serverTag:db.prepare('SELECT name,badge,color FROM server_tags WHERE community_id=?').get(row.id)||null,category:row.communityType||'other',primaryLanguage:row.primaryLanguage||'English',tags:JSON.parse(row.tagsJson||'[]'),...communityLiveCounts(row.id),joined:joined.has(row.id)}
  })
  res.json({communities})
})

// Listed in Discovery right now: switched on, and the newest application is approved. Anyone may join these.
function inDiscovery(community){return Boolean(JSON.parse(community.settings_json||'{}').discoverable)&&db.prepare('SELECT status FROM discovery_applications WHERE community_id=? ORDER BY id DESC LIMIT 1').get(community.id)?.status==='approved'}
app.post('/api/discovery/:id/join',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
  if(!community||!inDiscovery(community))return res.status(404).json({error:'This community is not available in Discovery.'})
  if(db.prepare('SELECT 1 FROM community_bans WHERE community_id=? AND user_id=?').get(community.id,req.user.id))return res.status(403).json({error:'You are banned from this community.'})
  if(denyPausedInvites(req,res,community))return
  if(!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(community.id,req.user.id)){const entitlements=plusEntitlements(req.user.id),communityCount=db.prepare('SELECT COUNT(*) AS count FROM community_members WHERE user_id=?').get(req.user.id).count;if(communityCount>=entitlements.maxCommunities)return res.status(403).json({error:`You can be in up to ${entitlements.maxCommunities} servers${entitlements.active?'':' on Free (20 with Mooted Plus)'}. Leave a server to join or create another.`,code:'SERVER_LIMIT',limit:entitlements.maxCommunities})}
  const joinedNow=db.prepare("INSERT OR IGNORE INTO community_members (community_id,user_id,role) VALUES (?,?,'member')").run(community.id,req.user.id).changes>0
  const everyone=db.prepare("SELECT id FROM community_roles WHERE community_id=? AND name='@everyone'").get(community.id)
  if(everyone)db.prepare('INSERT OR IGNORE INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)').run(community.id,req.user.id,everyone.id)
  if(joinedNow)welcomeNewMember(community.id,req.user.id)
  if(joinedNow)auditCommunity(community.id,req.user.id,'MEMBER_JOIN',req.user.username,'Joined through Discovery')
  notifyCommunity(community.id,{type:'communities-updated',communityId:community.id})
  res.json({community:communitySummary(community,req.user.id)})
})

app.post('/api/communities',requireUser,(req,res)=>communityIconUpload.single('icon')(req,res,async error=>{
  if(denyRestricted(req,res,'communities')){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return}
  const entitlements=plusEntitlements(req.user.id),communityCount=db.prepare('SELECT COUNT(*) AS count FROM community_members WHERE user_id=?').get(req.user.id).count
  if(communityCount>=entitlements.maxCommunities){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return res.status(403).json({error:`You can be in up to ${entitlements.maxCommunities} servers${entitlements.active?'':' on Free (20 with Mooted Plus)'}. Leave a server to join or create another.`,code:'SERVER_LIMIT',limit:entitlements.maxCommunities})}
  if(error?.code==='LIMIT_FILE_SIZE')return res.status(413).json({error:'Community icons must be 3 MB or smaller.'})
  if(error)return res.status(400).json({error:'Choose a JPG, JPEG, or PNG icon.'})
  const name=normalize(req.body.name)
  if(name.length<2||name.length>100){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'Community names must be 2–100 characters.'})}
  if(blockedCommunityName(name)){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'That community name contains language that is not allowed.'})}
  const publicId=uniquePublicId('communities')
  const inviteCodeValue=inviteCode()
  let iconUrl='';if(req.file){try{const compressed=await compressCommunityImage(req.file);iconUrl=`/community-uploads/${compressed.filename}`}catch{fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'That image could not be processed.'})}}
  const created=db.transaction(()=>{
    const result=db.prepare('INSERT INTO communities (public_id,owner_id,name,icon_url,invite_code) VALUES (?,?,?,?,?)').run(publicId,req.user.id,name,iconUrl,inviteCodeValue)
    const communityId=Number(result.lastInsertRowid)
    db.prepare("INSERT INTO community_members (community_id,user_id,role) VALUES (?,?,'owner')").run(communityId,req.user.id)
    const everyoneId=Number(db.prepare("INSERT INTO community_roles(community_id,name,color,permissions_json,position) VALUES(?,'@everyone','',?,0)").run(communityId,JSON.stringify(defaultRolePermissions)).lastInsertRowid)
    const textCategory=Number(db.prepare("INSERT INTO community_categories(community_id,name,position) VALUES(?,'Text Channels',0)").run(communityId).lastInsertRowid)
    const voiceCategory=Number(db.prepare("INSERT INTO community_categories(community_id,name,position) VALUES(?,'Voice Channels',1)").run(communityId).lastInsertRowid)
    db.prepare("INSERT INTO community_channels (public_id,community_id,name,kind,position,category_id) VALUES (?,?,?,'text',0,?)").run(uniquePublicId('community_channels'),communityId,'general',textCategory)
    db.prepare("INSERT INTO community_channels (public_id,community_id,name,kind,position,category_id) VALUES (?,?,?,'voice',1,?)").run(uniquePublicId('community_channels'),communityId,'General',voiceCategory)
    db.prepare('INSERT OR IGNORE INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)').run(communityId,req.user.id,everyoneId)
    auditCommunity(communityId,req.user.id,'COMMUNITY_CREATE',name,'Community created')
    return db.prepare('SELECT * FROM communities WHERE id=?').get(communityId)
  })()
  notifyUsers([req.user.id],{type:'communities-updated'})
  res.status(201).json({community:communitySummary(created,req.user.id)})
}))

// ---- Voice activities -------------------------------------------------------------
// `activity` (the oldest running one) is kept for older clients; `activities` lists all of them.
const activitySummary=channelId=>voiceActivities.summaries(channelId)[0]||null
const activitiesPayload=(channelId,viewerId,activityId)=>{const activities=voiceActivities.views(channelId,viewerId);return {activity:(activityId&&activities.find(item=>item.id===activityId))||activities[0]||null,activities,maxActivities:voiceActivities.max}}
const voiceRoomUserIds=channelId=>[...new Set([...(voiceRooms.get(channelId)?.values()||[])].map(peer=>peer.userId))]
const inVoiceRoom=(channelId,userId)=>voiceRoomUserIds(channelId).includes(userId)
// Each participant gets their own view (WordGuess hides other players' letters and the answer).
const broadcastActivity=(channelId,communityId,activityId)=>{for(const userId of voiceRoomUserIds(channelId))notifyUsers([userId],{type:'voice-activity',channelId,activityId:activityId||null,...activitiesPayload(channelId,userId,activityId)});if(communityId)notifyCommunity(communityId,{type:'voice-rooms-updated',communityId})}
const requestedActivityId=req=>{const value=req.body?.activityId??req.query?.activityId;return value?String(value).slice(0,64):''}
const activityError=(res,error)=>res.status(error.status||400).json({error:error.message||'That move isn’t allowed.'})
// DM calls run activities too: the same people who may join the call may open them, and only the one who started it can end it.
const dmActivityChannel=(req,res)=>{const dmId=Number(/^dm:(\d+)$/.exec(req.params.id)?.[1]);if(!dmId)return null;if(!dmMembership(dmId,req.user.id)||!messageRequests.canSend(dmId,req.user.id)||deletedDm(dmId)||personalNotes.is(dmId)||dmBlocked(db,dmId,req.user.id)){res.status(404).json({error:'Conversation not found.'});return null}return {id:`dm:${dmId}`,community_id:null}}
const activityChannel=(req,res)=>{if(String(req.params.id).startsWith('dm:'))return dmActivityChannel(req,res)||(res.headersSent||res.status(404).json({error:'Conversation not found.'}),null);const channel=db.prepare("SELECT * FROM community_channels WHERE id=? AND kind='voice'").get(Number(req.params.id));if(!channel||!can(channel.community_id,req.user.id,'viewChannel',channel.id)){res.status(404).json({error:'Voice channel not found.'});return null}return channel}
mountChessGames({app,requireUser,games:chessGames,ratings:chessRatings,activityChannel})
if(ONLINE_PLAY)mountChessOnline({app,requireUser,online:chessOnline,ratings:chessRatings,activityChannel,inVoiceRoom,reply:(req,res,channel,activityId)=>{broadcastActivity(channel.id,channel.community_id,activityId);res.json(activitiesPayload(channel.id,req.user.id,activityId))}})
app.get('/api/channels/:id/activity',requireUser,(req,res)=>{const channel=activityChannel(req,res);if(!channel)return;res.json(activitiesPayload(channel.id,req.user.id,requestedActivityId(req)))})
// Starting another activity never replaces the running ones (up to voiceActivities.max per channel).
app.post('/api/channels/:id/activity',requireUser,(req,res)=>{
  const channel=activityChannel(req,res);if(!channel)return
  if(!inVoiceRoom(channel.id,req.user.id))return res.status(403).json({error:'Join the voice channel to start an activity.'})
  let activity;try{activity=voiceActivities.start(channel.id,req.body.game,req.user.id)}catch(error){return activityError(res,error)}
  broadcastActivity(channel.id,channel.community_id,activity.id);res.status(201).json(activitiesPayload(channel.id,req.user.id,activity.id))
})
// `activityId` picks the activity; without it the oldest one is used (older clients).
app.post('/api/channels/:id/activity/action',requireUser,(req,res)=>{
  const channel=activityChannel(req,res);if(!channel)return
  const activityId=requestedActivityId(req)
  if(!voiceActivities.find(channel.id,activityId))return activityId?res.status(409).json({error:'That activity has ended.'}):res.status(404).json({error:'No activity is running.'})
  if(!inVoiceRoom(channel.id,req.user.id))return res.status(403).json({error:'Join the voice channel to play.'})
  const action=req.body.action&&typeof req.body.action==='object'?req.body.action:null;if(!action)return res.status(400).json({error:'Invalid action.'})
  let activity;try{activity=voiceActivities.act(channel.id,activityId,req.user.id,action)}catch(error){return activityError(res,error)}
  broadcastActivity(channel.id,channel.community_id,activity.id);res.json(activitiesPayload(channel.id,req.user.id,activity.id))
})
app.post('/api/channels/:id/activity/join',requireUser,(req,res)=>{
  const channel=activityChannel(req,res);if(!channel)return
  if(!inVoiceRoom(channel.id,req.user.id))return res.status(403).json({error:'Join the voice channel to play.'})
  let activity;try{activity=voiceActivities.join(channel.id,requestedActivityId(req),req.user.id)}catch(error){return activityError(res,error)}
  broadcastActivity(channel.id,channel.community_id,activity.id);res.json(activitiesPayload(channel.id,req.user.id,activity.id))
})
// Leaving one activity leaves the others alone; the activity ends when its last member leaves.
app.post('/api/channels/:id/activity/leave',requireUser,(req,res)=>{
  const channel=activityChannel(req,res);if(!channel)return
  const {activity,ended}=voiceActivities.leave(channel.id,requestedActivityId(req),req.user.id)
  if(activity)broadcastActivity(channel.id,channel.community_id,ended?null:activity.id)
  res.json({...activitiesPayload(channel.id,req.user.id),ended})
})
app.delete('/api/channels/:id/activity',requireUser,(req,res)=>{
  const channel=activityChannel(req,res);if(!channel)return
  const activity=voiceActivities.find(channel.id,requestedActivityId(req));if(!activity)return res.status(204).end()
  if(activity.startedBy!==req.user.id&&!can(channel.community_id,req.user.id,'manageChannels',channel.id))return res.status(403).json({error:'Only the person who started the activity can end it.'})
  voiceActivities.end(channel.id,activity.id,req.user.id);broadcastActivity(channel.id,channel.community_id);res.status(204).end()
})

// Card data for app/bot install links posted in chat (public apps, or your own).
app.get('/api/app-card/:id',requireUser,(req,res)=>{
  const row=db.prepare("SELECT a.id,a.name,a.description,a.icon_url AS iconUrl,a.tags_json AS tagsJson,a.owner_id AS ownerId,b.discovery_json AS listingJson,b.public,u.avatar_url AS avatarUrl,u.bot_verified AS verified FROM developer_applications a JOIN developer_bots b ON b.application_id=a.id JOIN users u ON u.id=b.user_id WHERE a.id=? AND a.deleted_at IS NULL").get(String(req.params.id||''))
  if(!row||(!row.public&&row.ownerId!==req.user.id))return res.status(404).json({error:'App not found.'})
  let listing={};try{listing=JSON.parse(row.listingJson||'{}')}catch{}
  let tags=[];try{tags=listing.tags??JSON.parse(row.tagsJson||'[]')}catch{}
  res.json({app:{id:row.id,name:row.name,description:listing.description??row.description??'',tags:Array.isArray(tags)?tags.slice(0,8):[],bannerUrl:listing.bannerUrl||'',iconUrl:row.iconUrl||'',avatarUrl:row.avatarUrl||'',verified:Boolean(row.verified)}})
})

// Custom invite links (Engagement page): 2-32 characters, "mooted" reserved for staff and verified communities, no profanity, unique across all invite codes.
app.put('/api/communities/:id/vanity-invite',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
  if(!community||!can(community.id,req.user.id,'manageCommunity'))return denyPermission(res,'manageCommunity')
  const code=String(req.body.code??'').trim().replace(/^https?:\/\/[^/]+\/invite\//i,'').replace(/\/+$/,'').toLowerCase()
  if(!code){db.prepare("UPDATE communities SET vanity_code='' WHERE id=?").run(community.id);auditCommunity(community.id,req.user.id,'VANITY_INVITE_UPDATE','');notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});return res.json({vanityCode:''})}
  if(code.length<2)return res.status(400).json({error:'Your custom invite link must be at least 2 characters long.'})
  if(code.length>32)return res.status(400).json({error:'Your custom invite link can be up to 32 characters long.'})
  if(!/^[a-z0-9_-]+$/.test(code))return res.status(400).json({error:'Use only letters, numbers, dashes and underscores.'})
  if(!community.verified&&/m[o0]{2}t[e3]d/i.test(code)&&!hasStaffAccess(req.user))return res.status(400).json({error:'Only staff and verified servers can use “mooted” in custom invite links.'})
  if(offensiveName(code)||blockedCommunityName(code))return res.status(400).json({error:'That invite link contains language that isn’t allowed.'})
  const taken=db.prepare("SELECT 1 FROM communities WHERE id<>? AND (vanity_code=? COLLATE NOCASE OR invite_code=? COLLATE NOCASE)").get(community.id,code,code)||db.prepare('SELECT 1 FROM community_invites WHERE code=? COLLATE NOCASE').get(code)
  if(taken)return res.status(409).json({error:'That invite link is already taken.'})
  db.prepare('UPDATE communities SET vanity_code=? WHERE id=?').run(code,community.id)
  auditCommunity(community.id,req.user.id,'VANITY_INVITE_UPDATE',code)
  notifyCommunity(community.id,{type:'communities-updated',communityId:community.id})
  res.json({vanityCode:code})
})

app.post('/api/communities/join',requireUser,(req,res)=>{
  const supplied=normalize(req.body.invite)
  const code=supplied.split('/').filter(Boolean).pop()||''
  const invite=db.prepare("SELECT * FROM community_invites WHERE code=? AND (expires_at='' OR expires_at>?) AND (max_uses=0 OR uses<max_uses)").get(code,new Date().toISOString())
  const community=invite?db.prepare('SELECT * FROM communities WHERE id=?').get(invite.community_id):(db.prepare('SELECT * FROM communities WHERE invite_code=?').get(code)||(code?db.prepare("SELECT * FROM communities WHERE vanity_code<>'' AND vanity_code=? COLLATE NOCASE").get(code):null))
  if(!community)return res.status(404).json({error:'That invite is invalid or has expired.'})
  if(db.prepare('SELECT 1 FROM community_bans WHERE community_id=? AND user_id=?').get(community.id,req.user.id))return res.status(403).json({error:'You are banned from this community.'})
  if(denyPausedInvites(req,res,community))return
  if(!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(community.id,req.user.id)){const entitlements=plusEntitlements(req.user.id),communityCount=db.prepare('SELECT COUNT(*) AS count FROM community_members WHERE user_id=?').get(req.user.id).count;if(communityCount>=entitlements.maxCommunities)return res.status(403).json({error:`You can be in up to ${entitlements.maxCommunities} servers${entitlements.active?'':' on Free (20 with Mooted Plus)'}. Leave a server to join or create another.`,code:'SERVER_LIMIT',limit:entitlements.maxCommunities})}
  const joinedNow=db.prepare("INSERT OR IGNORE INTO community_members (community_id,user_id,role) VALUES (?,?,'member')").run(community.id,req.user.id).changes>0
  const everyone=db.prepare("SELECT id FROM community_roles WHERE community_id=? AND name='@everyone'").get(community.id)
  if(everyone)db.prepare('INSERT OR IGNORE INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)').run(community.id,req.user.id,everyone.id)
  if(joinedNow)welcomeNewMember(community.id,req.user.id)
  // Only a real join uses up an invite or is logged: an existing member could otherwise exhaust a limited invite by re-submitting it.
  if(invite&&joinedNow)db.prepare('UPDATE community_invites SET uses=uses+1 WHERE id=?').run(invite.id)
  if(joinedNow)auditCommunity(community.id,req.user.id,'MEMBER_JOIN',req.user.username,invite?`Invite ${invite.code}`:'Legacy invite')
  notifyCommunity(community.id,{type:'communities-updated',communityId:community.id})
  res.json({community:communitySummary(community,req.user.id)})
})

// Public so the /invite/<code> landing page can show the server to signed-out visitors (rate limited in api-protection.js).
app.get('/api/invites/:code/preview',(req,res,next)=>currentUser(req)?requireUser(req,res,next):next(),(req,res)=>{
  const code=String(req.params.code||'').trim().slice(0,100),now=new Date().toISOString()
  const invite=db.prepare("SELECT community_id AS communityId FROM community_invites WHERE code=? AND (expires_at='' OR expires_at>?) AND (max_uses=0 OR uses<max_uses)").get(code,now)
  const community=invite
    ?db.prepare('SELECT * FROM communities WHERE id=?').get(invite.communityId)
    :(db.prepare('SELECT * FROM communities WHERE invite_code=?').get(code)||(code?db.prepare("SELECT * FROM communities WHERE vanity_code<>'' AND vanity_code=? COLLATE NOCASE").get(code):null))
  if(!community)return res.status(404).json({error:'This invite is invalid or has expired.'})
  const counts=communityLiveCounts(community.id)
  res.json({
    code,
    community:{
      id:community.id,
      publicId:community.public_id,
      name:community.name,
      iconUrl:community.icon_url||'',
      bannerUrl:community.banner_url||'',
      inviteBackgroundUrl:community.invite_background_url||'',
      createdAt:community.created_at,
      description:community.description||'',
      verified:Boolean(community.verified),
      discoverable:Boolean(JSON.parse(community.settings_json||'{}').discoverable),
      invitesPaused:invitesPaused(community),
      ...counts,
      joined:Boolean(req.user&&communityMembership(community.id,req.user.id)),
    },
  })
})

app.get('/api/communities/:id',requireUser,(req,res)=>{
  const community=db.prepare('SELECT c.* FROM communities c JOIN community_members m ON m.community_id=c.id WHERE c.id=? AND m.user_id=?').get(Number(req.params.id),req.user.id)
  if(!community)return res.status(404).json({error:'Community not found.'})
  const permissions=communityPermissions(community.id,req.user.id)
  const previewRoleId=Math.max(0,Number(req.query.previewRoleId)||0),mayPreview=community.owner_id===req.user.id||Boolean(permissions?.administrator),previewRole=previewRoleId&&mayPreview?db.prepare('SELECT id,name,color FROM community_roles WHERE id=? AND community_id=?').get(previewRoleId,community.id):null
  if(previewRoleId&&!previewRole)return res.status(403).json({error:'You cannot preview that role.'})
  const permissionCache=new Map();
  const permissionsFor=channelId=>{if(!permissionCache.has(channelId))permissionCache.set(channelId,previewRole?communityRolePreviewPermissions(community.id,previewRole.id,channelId):communityPermissions(community.id,req.user.id,channelId));return permissionCache.get(channelId)}
  const channelOptions=JSON.parse(db.prepare('SELECT settings_json FROM community_user_preferences WHERE community_id=? AND user_id=?').get(community.id,req.user.id)?.settings_json||'{}').channelOptions||{}
  const channels=db.prepare("SELECT ch.id,ch.public_id AS publicId,ch.icon_url AS iconUrl,ch.name,ch.kind,ch.position,ch.category_id AS categoryId,ch.topic,ch.slowmode,ch.mature,ch.announcement,ch.stage,ch.media,ch.link_url AS linkUrl,ch.voice_user_limit AS voiceUserLimit,ch.voice_bitrate AS voiceBitrate,EXISTS(SELECT 1 FROM community_channel_overrides o JOIN community_roles r ON r.id=o.role_id WHERE o.channel_id=ch.id AND r.community_id=ch.community_id AND r.name='@everyone' AND json_extract(o.deny_json,'$.viewChannel')=1) AS private FROM community_channels ch WHERE ch.community_id=? ORDER BY ch.position,ch.id").all(community.id).filter(channel=>Boolean(permissionsFor(channel.id)?.viewChannel)).map(channel=>{const forum=channel.kind==='forum'?db.prepare('SELECT guidelines,tags_json AS tagsJson,require_tag AS requireTag,default_layout AS defaultLayout,hide_after_hours AS hideAfterHours,default_reaction AS defaultReaction,post_slowmode AS postSlowmode,message_slowmode AS messageSlowmode FROM community_forum_settings WHERE channel_id=?').get(channel.id):null;const effective=permissionsFor(channel.id);return {...channel,favourite:channelOptions[channel.id]?.favourite===true,pinned:channelOptions[channel.id]?.pinned===true,notificationLevel:channelOptions[channel.id]?.notificationLevel||'inherit',muted:Number(channelOptions[channel.id]?.muteUntil)===1||Number(channelOptions[channel.id]?.muteUntil)>Date.now(),permissions:Object.fromEntries([...new Set([...Object.keys(defaultRolePermissions),...Object.keys(effective||{})])].map(key=>[key,Boolean(effective?.[key])])),mature:Boolean(channel.mature),announcement:Boolean(channel.announcement),private:Boolean(channel.private),mentionCount:channel.kind==='text'?channelMentionCount(channel.id,req.user.id):0,voiceParticipants:channel.kind==='voice'?[...(voiceRooms.get(channel.id)?.values()||[])].map(peer=>peer.participant):[],activity:channel.kind==='voice'?activitySummary(channel.id):null,activities:channel.kind==='voice'?voiceActivities.summaries(channel.id):[],stage:Boolean(channel.stage),media:Boolean(channel.media),stageState:channel.stage?stages.view(channel.id):null,forum:forum?{...forum,tags:JSON.parse(forum.tagsJson||'[]'),tagsJson:undefined,requireTag:Boolean(forum.requireTag)}:null}})
  // A category's own overrides decide whether its heading is shown; empty categories stay hidden from regular members.
  const categories=visibleCategories(db.prepare('SELECT id,name,position,parent_id AS parentId,inner_position AS innerPosition FROM community_categories WHERE community_id=? ORDER BY position,id').all(community.id).filter(category=>previewRole||Boolean(categoryPermissions(community.id,req.user.id,category.id)?.viewChannel)),channels,permissionsFor(null)||{})
  const roles=db.prepare('SELECT id,name,color,permissions_json AS permissionsJson,position,mentionable,hoisted,icon,(SELECT b.user_id FROM bot_installations i JOIN developer_bots b ON b.application_id=i.application_id WHERE i.role_id=community_roles.id AND i.community_id=community_roles.community_id LIMIT 1) AS botUserId FROM community_roles WHERE community_id=? ORDER BY position DESC,id').all(community.id).map(role=>({...role,permissions:JSON.parse(role.permissionsJson||'{}'),mentionable:Boolean(role.mentionable),hoisted:Boolean(role.hoisted)}))
  const memberRoleIds=new Map();for(const row of db.prepare('SELECT user_id AS userId,role_id AS roleId FROM community_member_roles WHERE community_id=? ORDER BY user_id,role_id').all(community.id))memberRoleIds.get(row.userId)?.push(row.roleId)??memberRoleIds.set(row.userId,[row.roleId])
  // Other people's timeouts are only for members who may give them; everyone can see their own.
  const mayTimeout=Boolean((previewRole?permissionsFor(null):permissions)?.moderateMembers||(previewRole?permissionsFor(null):permissions)?.administrator),seesTimeout=member=>member.timeoutUntil&&Date.parse(member.timeoutUntil)>Date.now()&&(mayTimeout||member.id===req.user.id)
  const viewerFriends=new Set(friendIds(req.user.id)),viewerSmallPeers=new Set(smallCommunityPeerIds(req.user.id))
  const limitMember=(source,member)=>{const visibility=source.bot||source.id===req.user.id||viewerFriends.has(source.id)?'communities':profileVisibility(source);return visibility==='friends'||visibility==='small-communities'&&!viewerSmallPeers.has(source.id)?withoutLimitedDetails(member):{...member,profileLimited:false}}
  const members=db.prepare(`SELECT u.id,u.is_bot AS bot,u.bot_verified AS botVerified,u.public_id AS publicId,u.username,COALESCE(NULLIF(p.nickname,''),u.display_name) AS displayName,u.display_name AS accountDisplayName,COALESCE(NULLIF(p.avatar_url,''),u.avatar_url) AS avatarUrl,p.banner_url AS communityBannerUrl,p.bio AS communityBio,u.badges_json AS badgesJson,u.status,u.custom_status AS customStatus,u.pronouns,u.created_at AS createdAt,u.settings_json AS settingsJson,m.role,m.joined_at AS joinedAt,m.timeout_until AS timeoutUntil FROM community_members m JOIN users u ON u.id=m.user_id LEFT JOIN community_user_preferences p ON p.community_id=m.community_id AND p.user_id=m.user_id WHERE m.community_id=? ORDER BY CASE m.role WHEN 'owner' THEN 0 ELSE 1 END,COALESCE(NULLIF(p.nickname,''),u.display_name) COLLATE NOCASE`).all(community.id).map(member=>limitMember(member,{...member,timeoutUntil:seesTimeout(member)?member.timeoutUntil:undefined,badges:userBadges(member),plusSince:plusSinceForUser(member.id),decorations:member.bot?normaliseDecorations(null):decorationsFor(member),bannerUrl:PROFILE_BANNERS_ENABLED?member.communityBannerUrl||profileBannerFor(member):'',communityBannerUrl:undefined,communityBio:undefined,localTimeOffset:profileLocalTimeFor(member),badgesJson:undefined,online:(socketClients.has(member.id)||Boolean(member.bot&&db.prepare('SELECT 1 FROM developer_bots WHERE user_id=? AND last_seen>?').get(member.id,Date.now()-60000)))&&member.status!=='invisible',status:member.status==='invisible'?'offline':member.status,mobile:onMobile(member.id,member.status),settings:((settings)=>({badgePreferences:normaliseBadgePreferences(settings.badgePreferences),profileTheme:PROFILE_THEMES_ENABLED?normaliseProfileTheme(settings.profileTheme):defaultProfileTheme,aboutMe:(member.bot&&member.communityBio)||settings.aboutMe||'',accentColor:settings.accentColor||defaultSettings.accentColor}))(JSON.parse(member.settingsJson||'{}')),settingsJson:undefined,roleIds:memberRoleIds.get(member.id)||[]}))
  const elevatedPermissions={...Object.fromEntries(Object.keys(defaultRolePermissions).map(key=>[key,true])),administrator:true,createInvites:true,sendMessages:true,createForumPosts:true,sendForumMessages:true,manageForumPosts:true,manageChannels:true,manageRoles:true,manageCommunity:true,manageMessages:true,pinMessages:true,kickMembers:true,banMembers:true,manageExpressions:true,manageWebhooks:true,viewAuditLog:true,manageTemplates:true,createEvents:true,manageEvents:true,createPolls:true},previewPermissions=previewRole?permissionsFor(null):null
  const visiblePermissions=previewRole?(previewPermissions?.administrator?elevatedPermissions:previewPermissions):permissions?.administrator?elevatedPermissions:permissions
  const summary=communitySummary(community,req.user.id,permissions)
  res.json({community:previewRole?{...summary,owner:false}:summary,channels,categories,roles,members,permissions:visiblePermissions,rolePreview:previewRole?{id:previewRole.id,name:previewRole.name,color:previewRole.color}:null,currentUserTwoFactorEnabled:Boolean(req.user.totp_enabled),viewerRank:community.owner_id===req.user.id?Number.MAX_SAFE_INTEGER:memberRank(community.id,req.user.id)})
})

const timeoutDetails=details=>{
  let data;try{data=JSON.parse(details)}catch{return details}
  if(!data||typeof data!=='object')return details
  const minutes=Number(data.minutes),unit=(count,name)=>`${count} ${name}${count===1?'':'s'}`
  const length=!(minutes>0)?'':minutes%10080===0?unit(minutes/10080,'week'):minutes%1440===0?unit(minutes/1440,'day'):minutes%60===0?unit(minutes/60,'hour'):minutes===1?'60 seconds':unit(minutes,'minute')
  return [length||(data.until?`Until ${new Date(data.until).toUTCString()}`:''),data.reason?`Reason: ${data.reason}`:'',data.source?`From: ${data.source}`:''].filter(Boolean).join(' · ')
}
app.get('/api/communities/:id/audit-log',requireUser,(req,res)=>{
  const communityId=Number(req.params.id);if(!can(communityId,req.user.id,'viewAuditLog')&&!can(communityId,req.user.id,'manageCommunity'))return denyPermission(res,'viewAuditLog')
  const limit=Math.max(10,Math.min(100,Number(req.query.limit)||50)),before=Math.max(0,Number(req.query.before)||0),action=String(req.query.action||'').trim(),actorId=Math.max(0,Number(req.query.actorId)||0),search=String(req.query.search||'').trim().slice(0,100)
  const where=['l.community_id=?'],values=[communityId];if(before){where.push('l.id<?');values.push(before)}if(action){where.push('l.action=?');values.push(action)}if(actorId){where.push('l.actor_id=?');values.push(actorId)}if(search){where.push('(l.target LIKE ? OR l.details LIKE ? OR u.username LIKE ? OR u.display_name LIKE ?)');values.push(...Array(4).fill(`%${search}%`))}
  const entries=db.prepare(`SELECT l.id,l.action,l.target,l.details,l.created_at AS createdAt,u.id AS actorId,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl FROM community_audit_log l JOIN users u ON u.id=l.actor_id WHERE ${where.join(' AND ')} ORDER BY l.id DESC LIMIT ?`).all(...values,limit+1),hasMore=entries.length>limit
  // Timeouts are stored as ids and data; show who and how long instead.
  for(const entry of entries)if(/^MEMBER_TIMEOUT/.test(entry.action)){
    if(/^\d+$/.test(entry.target))entry.target=db.prepare('SELECT display_name AS name FROM users WHERE id=?').get(Number(entry.target))?.name||entry.target
    entry.details=timeoutDetails(entry.details)
  }
  res.json({entries:entries.slice(0,limit),hasMore,actions:db.prepare('SELECT DISTINCT action FROM community_audit_log WHERE community_id=? ORDER BY action').all(communityId).map(row=>row.action)})
})

const advanceRecurringEvents=communityId=>{
  const rows=db.prepare("SELECT id,scheduled_start AS scheduledStart,scheduled_end AS scheduledEnd,frequency FROM community_events WHERE community_id=? AND frequency<>'none' AND scheduled_end IS NOT NULL AND datetime(scheduled_end)<=datetime('now')").all(Number(communityId))
  for(const event of rows){let start=new Date(event.scheduledStart),end=new Date(event.scheduledEnd);while(end<=new Date()){if(event.frequency==='daily'){start.setDate(start.getDate()+1);end.setDate(end.getDate()+1)}else if(event.frequency==='weekly'){start.setDate(start.getDate()+7);end.setDate(end.getDate()+7)}else if(event.frequency==='monthly'){start.setMonth(start.getMonth()+1);end.setMonth(end.getMonth()+1)}else break}db.prepare("UPDATE community_events SET scheduled_start=?,scheduled_end=?,status='scheduled',updated_at=CURRENT_TIMESTAMP WHERE id=?").run(start.toISOString(),end.toISOString(),event.id);db.prepare('DELETE FROM community_event_responses WHERE event_id=?').run(event.id)}
}
app.get('/api/communities/:id/events',requireUser,memberActions.listEvents=(req,res)=>{
  const communityId=Number(req.params.id);if(!communityMembership(communityId,req.user.id))return res.status(404).json({error:'Community not found.'})
  advanceRecurringEvents(communityId)
  db.prepare("UPDATE community_events SET status='active',updated_at=CURRENT_TIMESTAMP WHERE community_id=? AND status='scheduled' AND datetime(scheduled_start)<=datetime('now') AND (scheduled_end IS NULL OR datetime(scheduled_end)>datetime('now'))").run(communityId)
  db.prepare("DELETE FROM community_events WHERE community_id=? AND frequency='none' AND (status IN ('completed','cancelled') OR (scheduled_end IS NOT NULL AND datetime(scheduled_end)<=datetime('now')))").run(communityId)
  const events=db.prepare(`SELECT event.id,event.name,event.description,event.location_type AS locationType,event.channel_id AS channelId,event.location,event.scheduled_start AS scheduledStart,event.scheduled_end AS scheduledEnd,event.frequency,event.status,event.creator_id AS creatorId,event.created_at AS createdAt,event.updated_at AS updatedAt,creator.display_name AS creatorName,creator.avatar_url AS creatorAvatarUrl,channel.name AS channelName,(SELECT COUNT(*) FROM community_event_responses response WHERE response.event_id=event.id AND response.response='interested') AS interestedCount,EXISTS(SELECT 1 FROM community_event_responses response WHERE response.event_id=event.id AND response.user_id=? AND response.response='interested') AS interested FROM community_events event JOIN users creator ON creator.id=event.creator_id LEFT JOIN community_channels channel ON channel.id=event.channel_id WHERE event.community_id=? ORDER BY CASE WHEN event.status IN ('completed','cancelled') OR event.scheduled_start<CURRENT_TIMESTAMP THEN 1 ELSE 0 END,event.scheduled_start,event.id`).all(req.user.id,communityId).map(event=>({...event,channelName:event.channelId&&!can(communityId,req.user.id,'viewChannel',event.channelId)?null:event.channelName,interested:Boolean(event.interested),canManage:event.creatorId===req.user.id||can(communityId,req.user.id,'manageEvents')}))
  res.json({events,canCreate:can(communityId,req.user.id,'createEvents')||can(communityId,req.user.id,'manageEvents'),canManage:can(communityId,req.user.id,'manageEvents')})
})

app.get('/api/community-events/:id/preview',requireUser,(req,res)=>{
  db.prepare("DELETE FROM community_events WHERE id=? AND frequency='none' AND (status IN ('completed','cancelled') OR (scheduled_end IS NOT NULL AND datetime(scheduled_end)<=datetime('now')))").run(Number(req.params.id))
  const event=db.prepare(`SELECT event.id,event.name,event.description,event.location_type AS locationType,event.channel_id AS channelId,event.location,event.scheduled_start AS scheduledStart,event.scheduled_end AS scheduledEnd,event.frequency,event.status,event.community_id AS communityId,community.name AS communityName,community.icon_url AS communityIconUrl,channel.name AS channelName,creator.display_name AS creatorName,creator.avatar_url AS creatorAvatarUrl,(SELECT COUNT(*) FROM community_event_responses response WHERE response.event_id=event.id AND response.response='interested') AS interestedCount,EXISTS(SELECT 1 FROM community_event_responses response WHERE response.event_id=event.id AND response.user_id=? AND response.response='interested') AS interested FROM community_events event JOIN communities community ON community.id=event.community_id JOIN users creator ON creator.id=event.creator_id LEFT JOIN community_channels channel ON channel.id=event.channel_id WHERE event.id=?`).get(req.user.id,Number(req.params.id))
  if(!event||!communityMembership(event.communityId,req.user.id))return res.status(404).json({error:'Event not found.'})
  res.json({event:{...event,channelName:event.channelId&&!can(event.communityId,req.user.id,'viewChannel',event.channelId)?null:event.channelName,interested:Boolean(event.interested)}})
})

app.post('/api/communities/:id/events',requireUser,memberActions.createEvent=(req,res)=>{
  const communityId=Number(req.params.id);if(!can(communityId,req.user.id,'createEvents')&&!can(communityId,req.user.id,'manageEvents'))return denyPermission(res,'createEvents')
  const name=String(req.body.name||'').trim().slice(0,100),description=String(req.body.description||'').trim().slice(0,1000),locationType=['voice','external'].includes(req.body.locationType)?req.body.locationType:'external',channelId=locationType==='voice'?Number(req.body.channelId)||null:null,location=locationType==='external'?String(req.body.location||'').trim().slice(0,200):'',scheduledStart=new Date(req.body.scheduledStart),scheduledEnd=req.body.scheduledEnd?new Date(req.body.scheduledEnd):null,frequency=['none','daily','weekly','monthly'].includes(req.body.frequency)?req.body.frequency:'none'
  if(!name||Number.isNaN(scheduledStart.getTime())||scheduledStart.getTime()<=Date.now())return res.status(400).json({error:'Add an event name and a future start time.'})
  if(locationType==='voice'&&(!channelId||!db.prepare("SELECT 1 FROM community_channels WHERE id=? AND community_id=? AND kind='voice'").get(channelId,communityId)||!can(communityId,req.user.id,'viewChannel',channelId)))return res.status(400).json({error:'Choose a voice channel.'})
  if(locationType==='external'&&!location)return res.status(400).json({error:'Add a location.'})
  if(scheduledEnd&&scheduledEnd<=scheduledStart)return res.status(400).json({error:'The end time must be after the start time.'})
  const result=db.prepare('INSERT INTO community_events(community_id,creator_id,name,description,location_type,channel_id,location,scheduled_start,scheduled_end,frequency) VALUES(?,?,?,?,?,?,?,?,?,?)').run(communityId,req.user.id,name,description,locationType,channelId,location,scheduledStart.toISOString(),scheduledEnd?.toISOString()||null,frequency);auditCommunity(communityId,req.user.id,'EVENT_CREATE',name,String(result.lastInsertRowid));notifyCommunity(communityId,{type:'community-events-updated',communityId});res.status(201).json({id:Number(result.lastInsertRowid)})
})

app.patch('/api/community-events/:id',requireUser,memberActions.updateEvent=(req,res)=>{
  // The creator may manage their event only while they are still a member: a kicked or banned creator could keep rewriting it.
  const event=db.prepare('SELECT * FROM community_events WHERE id=?').get(Number(req.params.id));if(!event||!communityMembership(event.community_id,req.user.id))return res.status(404).json({error:'Event not found.'});if(event.creator_id!==req.user.id&&!can(event.community_id,req.user.id,'manageEvents'))return denyPermission(res,'manageEvents')
  if(req.body.status!==undefined){const status=['scheduled','active','completed','cancelled'].includes(req.body.status)?req.body.status:null;if(!status)return res.status(400).json({error:'Invalid event status.'});db.prepare('UPDATE community_events SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(status,event.id)}
  if(req.body.name!==undefined){
    const name=String(req.body.name||'').trim().slice(0,100),description=String(req.body.description||'').trim().slice(0,1000),locationType=['voice','external'].includes(req.body.locationType)?req.body.locationType:event.location_type,channelId=locationType==='voice'?Number(req.body.channelId)||null:null,location=locationType==='external'?String(req.body.location||'').trim().slice(0,200):'',scheduledStart=new Date(req.body.scheduledStart||event.scheduled_start),scheduledEnd=req.body.scheduledEnd?new Date(req.body.scheduledEnd):null,frequency=['none','daily','weekly','monthly'].includes(req.body.frequency)?req.body.frequency:(event.frequency||'none')
    if(!name||Number.isNaN(scheduledStart.getTime()))return res.status(400).json({error:'Add an event name and a valid start time.'})
    if(locationType==='voice'&&(!channelId||!db.prepare("SELECT 1 FROM community_channels WHERE id=? AND community_id=? AND kind='voice'").get(channelId,event.community_id)||channelId!==event.channel_id&&!can(event.community_id,req.user.id,'viewChannel',channelId)))return res.status(400).json({error:'Choose a voice channel.'})
    if(locationType==='external'&&!location)return res.status(400).json({error:'Add a location.'})
    if(scheduledEnd&&(Number.isNaN(scheduledEnd.getTime())||scheduledEnd<=scheduledStart||scheduledEnd<=new Date()))return res.status(400).json({error:'The end time must be after the start time and in the future.'})
    db.prepare('UPDATE community_events SET name=?,description=?,location_type=?,channel_id=?,location=?,scheduled_start=?,scheduled_end=?,frequency=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(name,description,locationType,channelId,location,scheduledStart.toISOString(),scheduledEnd?.toISOString()||null,frequency,event.id)
  }
  auditCommunity(event.community_id,req.user.id,'EVENT_UPDATE',event.name,String(event.id));notifyCommunity(event.community_id,{type:'community-events-updated',communityId:event.community_id});res.status(204).end()
})

app.delete('/api/community-events/:id',requireUser,memberActions.deleteEvent=(req,res)=>{const event=db.prepare('SELECT * FROM community_events WHERE id=?').get(Number(req.params.id));if(!event||!communityMembership(event.community_id,req.user.id))return res.status(404).json({error:'Event not found.'});if(event.creator_id!==req.user.id&&!can(event.community_id,req.user.id,'manageEvents'))return denyPermission(res,'manageEvents');db.prepare('DELETE FROM community_events WHERE id=?').run(event.id);auditCommunity(event.community_id,req.user.id,'EVENT_DELETE',event.name,String(event.id));notifyCommunity(event.community_id,{type:'community-events-updated',communityId:event.community_id});res.status(204).end()})

app.put('/api/community-events/:id/response',requireUser,(req,res)=>{const event=db.prepare('SELECT * FROM community_events WHERE id=?').get(Number(req.params.id));if(!event||!communityMembership(event.community_id,req.user.id))return res.status(404).json({error:'Event not found.'});if(req.body.interested)db.prepare("INSERT INTO community_event_responses(event_id,user_id,response) VALUES(?,?,'interested') ON CONFLICT(event_id,user_id) DO UPDATE SET response='interested'").run(event.id,req.user.id);else db.prepare('DELETE FROM community_event_responses WHERE event_id=? AND user_id=?').run(event.id,req.user.id);notifyCommunity(event.community_id,{type:'community-events-updated',communityId:event.community_id});res.status(204).end()})

app.get('/api/communities/:id/templates',requireUser,(req,res)=>{
  const communityId=Number(req.params.id);if(!can(communityId,req.user.id,'manageTemplates')&&!can(communityId,req.user.id,'manageCommunity'))return denyPermission(res,'manageTemplates')
  const templates=db.prepare('SELECT id,code,name,description,usage_count AS usageCount,created_at AS createdAt,updated_at AS updatedAt FROM community_templates WHERE community_id=? ORDER BY updated_at DESC,id DESC').all(communityId)
  res.json({templates})
})
app.post('/api/communities/:id/templates',requireUser,(req,res)=>{
  const communityId=Number(req.params.id);if(!can(communityId,req.user.id,'manageTemplates')&&!can(communityId,req.user.id,'manageCommunity'))return denyPermission(res,'manageTemplates')
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(communityId),name=normalize(req.body.name||`${community.name} template`).slice(0,100),description=String(req.body.description||'').trim().slice(0,300);if(name.length<2)return res.status(400).json({error:'Template names must be at least 2 characters.'})
  let code;do{code=crypto.randomBytes(6).toString('base64url')}while(db.prepare('SELECT 1 FROM community_templates WHERE code=?').get(code))
  const result=db.prepare('INSERT INTO community_templates(community_id,creator_id,code,name,description,snapshot_json) SELECT ?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM community_templates WHERE community_id=?)').run(communityId,req.user.id,code,name,description,JSON.stringify(communityTemplateSnapshot(communityId)),communityId)
  if(!result.changes)return res.status(409).json({error:'This server already has a template. Delete it before creating another.'})
  auditCommunity(communityId,req.user.id,'TEMPLATE_CREATE',name,code)
  res.status(201).json({template:db.prepare('SELECT id,code,name,description,usage_count AS usageCount,created_at AS createdAt,updated_at AS updatedAt FROM community_templates WHERE id=?').get(result.lastInsertRowid)})
})
app.patch('/api/communities/:id/templates/:templateId',requireUser,(req,res)=>{
  const communityId=Number(req.params.id);if(!can(communityId,req.user.id,'manageTemplates')&&!can(communityId,req.user.id,'manageCommunity'))return denyPermission(res,'manageTemplates')
  const template=db.prepare('SELECT * FROM community_templates WHERE id=? AND community_id=?').get(Number(req.params.templateId),communityId);if(!template)return res.status(404).json({error:'Template not found.'})
  const name=normalize(req.body.name??template.name).slice(0,100),description=String(req.body.description??template.description).trim().slice(0,300),snapshot=req.body.sync?JSON.stringify(communityTemplateSnapshot(communityId)):template.snapshot_json;if(name.length<2)return res.status(400).json({error:'Template names must be at least 2 characters.'})
  db.prepare('UPDATE community_templates SET name=?,description=?,snapshot_json=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(name,description,snapshot,template.id);auditCommunity(communityId,req.user.id,req.body.sync?'TEMPLATE_SYNC':'TEMPLATE_UPDATE',name,template.code);res.json({ok:true})
})
app.delete('/api/communities/:id/templates/:templateId',requireUser,(req,res)=>{
  const communityId=Number(req.params.id);if(!can(communityId,req.user.id,'manageTemplates')&&!can(communityId,req.user.id,'manageCommunity'))return denyPermission(res,'manageTemplates')
  const template=db.prepare('SELECT * FROM community_templates WHERE id=? AND community_id=?').get(Number(req.params.templateId),communityId);if(!template)return res.status(404).json({error:'Template not found.'});db.prepare('DELETE FROM community_templates WHERE id=?').run(template.id);auditCommunity(communityId,req.user.id,'TEMPLATE_DELETE',template.name,template.code);res.status(204).end()
})
app.get('/api/community-templates/:code',requireUser,(req,res)=>{
  const record=db.prepare('SELECT t.code,t.name,t.description,t.usage_count AS usageCount,t.updated_at AS updatedAt,t.snapshot_json AS snapshotJson,c.name AS sourceName FROM community_templates t JOIN communities c ON c.id=t.community_id WHERE t.code=?').get(String(req.params.code))
  if(!record)return res.status(404).json({error:'Template not found.'})
  const {snapshotJson,...template}=record
  const snapshot=JSON.parse(snapshotJson||'{}')
  const channels=(Array.isArray(snapshot.channels)?snapshot.channels:[]).slice(0,250).map(({id,name,kind})=>({id,name,kind}))
  res.json({template:{...template,channels}})
})
app.post('/api/community-templates/:code/use',requireUser,(req,res)=>{
  if(denyRestricted(req,res,'communities'))return;const template=db.prepare('SELECT * FROM community_templates WHERE code=?').get(String(req.params.code));if(!template)return res.status(404).json({error:'Template not found.'});const entitlements=plusEntitlements(req.user.id),count=db.prepare('SELECT COUNT(*) AS count FROM community_members WHERE user_id=?').get(req.user.id).count;if(count>=entitlements.maxCommunities)return res.status(403).json({error:`You can be in up to ${entitlements.maxCommunities} servers${entitlements.active?'':' on Free (20 with Mooted Plus)'}. Leave a server to join or create another.`,code:'SERVER_LIMIT',limit:entitlements.maxCommunities})
  let created;try{created=createCommunityFromSnapshot(JSON.parse(template.snapshot_json||'{}'),req.user.id,req.body.name)}catch(error){return res.status(400).json({error:error.message||'Could not use this template.'})}db.prepare('UPDATE community_templates SET usage_count=usage_count+1 WHERE id=?').run(template.id);auditCommunity(created.id,req.user.id,'COMMUNITY_CREATE',created.name,`Created from template ${template.code}`);notifyUsers([req.user.id],{type:'communities-updated'});res.status(201).json({community:communitySummary(created,req.user.id)})
})

app.patch('/api/communities/:id',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
  if(!community||!can(community.id,req.user.id,'manageCommunity'))return denyPermission(res,'manageCommunity')
  const name=normalize(req.body.name??community.name),description=String(req.body.description??community.description).trim().slice(0,300)
  if(name.length<2||name.length>100)return res.status(400).json({error:'Community names must be 2–100 characters.'})
  if(blockedCommunityName(name))return res.status(400).json({error:'That community name contains language that is not allowed.'})
  // Managers may write only the keys handled below, each validated; anything else in the request is ignored and the stored value kept.
  // discoverable in particular is set by staff and is never taken from this body.
  const incomingSettings=req.body.settings&&typeof req.body.settings==='object'&&!Array.isArray(req.body.settings)?req.body.settings:{},storedSettings=JSON.parse(community.settings_json||'{}'),settings={...storedSettings},sent=key=>Object.hasOwn(incomingSettings,key)
  if(sent('autoMod')&&incomingSettings.autoMod&&typeof incomingSettings.autoMod==='object'&&!Array.isArray(incomingSettings.autoMod)){
    const validRole=id=>db.prepare('SELECT 1 FROM community_roles WHERE id=? AND community_id=?').get(Number(id),community.id)?Number(id):null,validChannel=id=>db.prepare("SELECT 1 FROM community_channels WHERE id=? AND community_id=? AND kind IN ('text','forum')").get(Number(id),community.id)?Number(id):null
    settings.autoMod=cleanAutomodSettings(incomingSettings.autoMod,validRole,validChannel)
  }
  if(Object.prototype.hasOwnProperty.call(incomingSettings,'autoRoleIds')){
    // Auto roles can only be added or removed by members who could assign those roles themselves.
    const before=new Set((Array.isArray(storedSettings.autoRoleIds)?storedSettings.autoRoleIds:[]).map(Number)),ids=[...new Set((Array.isArray(incomingSettings.autoRoleIds)?incomingSettings.autoRoleIds:[]).map(Number).filter(id=>Number.isInteger(id)&&id>0))]
    if(ids.length>10)return res.status(400).json({error:'Choose up to 10 auto roles.'})
    const changed=[...ids.filter(id=>!before.has(id)),...[...before].filter(id=>!ids.includes(id))]
    if(changed.length&&!can(community.id,req.user.id,'manageRoles'))return denyPermission(res,'manageRoles')
    for(const id of changed){const role=db.prepare('SELECT * FROM community_roles WHERE id=? AND community_id=?').get(id,community.id);if(!role){if(ids.includes(id))return res.status(400).json({error:'Choose roles from this community.'});continue}if(role.name==='@everyone')return res.status(400).json({error:'Everyone already has the @everyone role.'});if(!mayManageRole(community.id,req.user.id,role))return res.status(403).json({error:'You can only auto-assign roles below your highest role.'})}
    settings.autoRoleIds=ids.filter(id=>db.prepare("SELECT 1 FROM community_roles WHERE id=? AND community_id=? AND name<>'@everyone'").get(id,community.id))
  }
  if(sent('welcomeMessages')){settings.welcomeMessages=Boolean(incomingSettings.welcomeMessages);delete settings.hideJoinMessages}
  if(sent('hideOfflineMembers')&&!offlineMembersLocked(community.id))settings.hideOfflineMembers=Boolean(incomingSettings.hideOfflineMembers)
  if(sent('defaultNotifications')&&communityNotificationDefaults.includes(incomingSettings.defaultNotifications))settings.defaultNotifications=incomingSettings.defaultNotifications
  if(sent('verification')&&communityVerificationLevels.includes(incomingSettings.verification))settings.verification=incomingSettings.verification
  // The settings page sends every stored value back, so a channel is only checked when it changes.
  for(const key of ['rulesChannelId','updatesChannelId','systemChannelId'])if(sent(key)){
    const channelId=Number(incomingSettings[key])||null
    if(channelId!==(Number(storedSettings[key])||null)){
      const selectedChannel=channelId?db.prepare("SELECT announcement FROM community_channels WHERE id=? AND community_id=? AND kind='text'").get(channelId,community.id):null
      if(channelId&&!selectedChannel)return res.status(400).json({error:'Choose a text channel from this community.'})
      if(key==='rulesChannelId'&&selectedChannel?.announcement)return res.status(400).json({error:'Announcement channels cannot be used as the rules channel.'})
    }
    settings[key]=channelId
  }
  if(sent('requireModerator2fa'))settings.requireModerator2fa=Boolean(incomingSettings.requireModerator2fa)
  if(Boolean(settings.requireModerator2fa)!==Boolean(storedSettings.requireModerator2fa)){
    if(community.owner_id!==req.user.id)return res.status(403).json({error:'Only the community owner can change the moderation 2FA requirement.'})
    if(settings.requireModerator2fa&&!req.user.totp_enabled)return res.status(400).json({error:'Enable two-factor authentication on your account first.'})
  }
  db.prepare('UPDATE communities SET name=?,description=?,settings_json=? WHERE id=?').run(name,description,JSON.stringify(settings),community.id)
  auditCommunity(community.id,req.user.id,'COMMUNITY_UPDATE',name,'Updated community overview or moderation settings')
  notifyCommunity(community.id,{type:'communities-updated',communityId:community.id})
  res.json({community:communitySummary(db.prepare('SELECT * FROM communities WHERE id=?').get(community.id),req.user.id)})
})

const discoveryEligibility=community=>{
  const memberCount=db.prepare('SELECT COUNT(*) AS count FROM community_members WHERE community_id=?').get(community.id).count
  const entitlements=plusEntitlements(community.owner_id),settings=JSON.parse(community.settings_json||'{}'),ageReady=Date.now()-new Date(`${community.created_at}Z`).getTime()>=entitlements.discoveryAgeRequirementDays*24*60*60*1000
  return {memberCount,memberRequirement:entitlements.discoveryMemberRequirement,memberReady:memberCount>=entitlements.discoveryMemberRequirement,ageRequirementDays:entitlements.discoveryAgeRequirementDays,ageReady,twoFactorReady:Boolean(settings.requireModerator2fa),safeEnvironment:true,contentReady:!blockedCommunityName(community.name),plus:Boolean(entitlements.active)}
}

app.get('/api/communities/:id/discovery-application',requireUser,(req,res)=>{
  const community=ownedCommunity(req.params.id,req.user.id)
  if(!community)return res.status(403).json({error:'Only the community owner can manage its Discovery application.'})
  const application=db.prepare('SELECT id,community_type AS communityType,description,primary_language AS primaryLanguage,tags_json AS tagsJson,accepted_terms AS acceptedTerms,status,staff_note AS staffNote,created_at AS createdAt,reviewed_at AS reviewedAt FROM discovery_applications WHERE community_id=? ORDER BY id DESC LIMIT 1').get(community.id)
  const cooldownUntil=application?.status==='denied'&&application.reviewedAt?new Date(new Date(`${application.reviewedAt}Z`).getTime()+21*24*60*60*1000).toISOString():null
  res.json({eligibility:discoveryEligibility(community),application:application?{...application,acceptedTerms:Boolean(application.acceptedTerms),tags:JSON.parse(application.tagsJson||'[]'),tagsJson:undefined}:null,cooldownUntil})
})

app.post('/api/communities/:id/discovery-application',requireUser,(req,res)=>{
  const community=ownedCommunity(req.params.id,req.user.id)
  if(!community)return res.status(403).json({error:'Only the community owner can apply for Discovery.'})
  const eligibility=discoveryEligibility(community)
  if(!eligibility.memberReady||!eligibility.ageReady||!eligibility.contentReady)return res.status(400).json({error:'This community does not yet meet every Discovery requirement.'})
  const previous=db.prepare('SELECT * FROM discovery_applications WHERE community_id=? ORDER BY id DESC LIMIT 1').get(community.id)
  if(previous?.status==='pending')return res.status(409).json({error:'An application is already awaiting review.'})
  if(previous?.status==='approved')return res.status(409).json({error:'This community is already approved for Discovery.'})
  if(previous?.status==='denied'&&previous.reviewed_at&&Date.now()-new Date(`${previous.reviewed_at}Z`).getTime()<21*24*60*60*1000)return res.status(429).json({error:'You must wait three weeks after a denial before applying again.'})
  const communityType=String(req.body.communityType||'').toLowerCase(),description=String(req.body.description||'').trim(),acceptedTerms=req.body.acceptedTerms===true,primaryLanguage=String(req.body.primaryLanguage||'English').trim().slice(0,40),tags=[...new Set((Array.isArray(req.body.tags)?req.body.tags:[]).map(tag=>String(tag).trim().toLowerCase()).filter(Boolean))].slice(0,10)
  if(!['gaming','social','entertainment','education','technology','other'].includes(communityType))return res.status(400).json({error:'Choose a valid community type.'})
  if(description.length<150||description.length>1000)return res.status(400).json({error:'Your community description must be between 150 and 1,000 characters.'})
  if(!acceptedTerms)return res.status(400).json({error:'You must accept the Mooted Guidelines and Terms of Service.'})
  const result=db.prepare('INSERT INTO discovery_applications(community_id,applicant_id,community_type,description,primary_language,tags_json,accepted_terms) VALUES(?,?,?,?,?,?,1)').run(community.id,req.user.id,communityType,description,primaryLanguage||'English',JSON.stringify(tags))
  res.status(201).json({id:Number(result.lastInsertRowid),status:'pending'})
})

app.post('/api/communities/:id/icon',requireUser,(req,res)=>communityIconUpload.single('icon')(req,res,async error=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
  if(!community||!can(community.id,req.user.id,'manageCommunity')){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return denyPermission(res,'manageCommunity')}
  if(error?.code==='LIMIT_FILE_SIZE')return res.status(413).json({error:'Community icons must be 3 MB or smaller.'})
  if(error||!req.file)return res.status(400).json({error:'Choose a JPG, JPEG, or PNG icon.'})
  let compressed;try{compressed=await compressCommunityImage(req.file)}catch{if(req.file)fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'That image could not be processed.'})}
  const iconUrl=`/community-uploads/${compressed.filename}`
  if(community.icon_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,community.icon_url),{force:true},()=>{})
  db.prepare('UPDATE communities SET icon_url=? WHERE id=?').run(iconUrl,community.id);auditCommunity(community.id,req.user.id,'COMMUNITY_ICON_UPDATE',community.name);notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});res.json({iconUrl})
}))

app.delete('/api/communities/:id/icon',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
  if(!community||!can(community.id,req.user.id,'manageCommunity'))return denyPermission(res,'manageCommunity')
  if(community.icon_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,community.icon_url),{force:true},()=>{})
  db.prepare("UPDATE communities SET icon_url='' WHERE id=?").run(community.id)
  auditCommunity(community.id,req.user.id,'COMMUNITY_ICON_REMOVE',community.name)
  notifyCommunity(community.id,{type:'communities-updated',communityId:community.id})
  res.status(204).end()
})

app.post('/api/communities/:id/banner',requireUser,(req,res)=>communityBannerUpload.single('banner')(req,res,async error=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
  if(!community||!can(community.id,req.user.id,'manageCommunity')){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return denyPermission(res,'manageCommunity')}
  if(error?.code==='LIMIT_FILE_SIZE')return res.status(413).json({error:'Community banners must be 8 MB or smaller.'})
  if(error||!req.file)return res.status(400).json({error:'Choose a JPG, JPEG, PNG, WebP, or GIF banner.'})
  let compressed;try{compressed=await compressCommunityImage(req.file,{banner:true})}catch{if(req.file)fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'That banner could not be processed.'})}
  const bannerUrl=`/community-uploads/${compressed.filename}`
  if(community.banner_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,community.banner_url),{force:true},()=>{})
  db.prepare('UPDATE communities SET banner_url=? WHERE id=?').run(bannerUrl,community.id);auditCommunity(community.id,req.user.id,'COMMUNITY_BANNER_UPDATE',community.name);notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});res.json({bannerUrl})
}))

app.delete('/api/communities/:id/banner',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
  if(!community||!can(community.id,req.user.id,'manageCommunity'))return denyPermission(res,'manageCommunity')
  if(community.banner_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,community.banner_url),{force:true},()=>{})
  db.prepare("UPDATE communities SET banner_url='' WHERE id=?").run(community.id);auditCommunity(community.id,req.user.id,'COMMUNITY_BANNER_REMOVE',community.name);notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});res.status(204).end()
})

// Shown behind the invite page and the Discovery preview; the banner is used when this is empty.
app.post('/api/communities/:id/invite-background/image',requireUser,(req,res)=>communityBannerUpload.single('image')(req,res,async error=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
  if(!community||!can(community.id,req.user.id,'manageCommunity')){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return denyPermission(res,'manageCommunity')}
  if(error?.code==='LIMIT_FILE_SIZE')return res.status(413).json({error:'Invite backgrounds must be 8 MB or smaller.'})
  if(error||!req.file)return res.status(400).json({error:'Choose a JPG, JPEG, PNG, WebP, or GIF image.'})
  let compressed;try{compressed=await compressCommunityImage(req.file)}catch{fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'That image could not be processed.'})}
  const inviteBackgroundUrl=`/community-uploads/${compressed.filename}`
  if(community.invite_background_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,community.invite_background_url),{force:true},()=>{})
  db.prepare('UPDATE communities SET invite_background_url=? WHERE id=?').run(inviteBackgroundUrl,community.id);auditCommunity(community.id,req.user.id,'COMMUNITY_INVITE_BACKGROUND_UPDATE',community.name);notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});res.json({inviteBackgroundUrl})
}))

app.delete('/api/communities/:id/invite-background/image',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
  if(!community||!can(community.id,req.user.id,'manageCommunity'))return denyPermission(res,'manageCommunity')
  if(community.invite_background_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,community.invite_background_url),{force:true},()=>{})
  db.prepare("UPDATE communities SET invite_background_url='' WHERE id=?").run(community.id);auditCommunity(community.id,req.user.id,'COMMUNITY_INVITE_BACKGROUND_REMOVE',community.name);notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});res.status(204).end()
})

app.delete('/api/communities/:id',requireUser,(req,res)=>{
  const community=ownedCommunity(req.params.id,req.user.id);if(!community)return res.status(403).json({error:'Only the owner can delete this community.'})
  if(!currentCode(req,res))return
  db.prepare('DELETE FROM communities WHERE id=?').run(community.id)
  evictVoice(community.id,null,null,'community-deleted')
  purgeDiscardedUploads()
  notifyUsers([req.user.id],{type:'communities-updated'});res.status(204).end()
})

app.post('/api/communities/:id/leave',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
  if(!community)return res.status(404).json({error:'Community not found.'})
  if(community.owner_id===req.user.id)return res.status(400).json({error:'Community owners cannot leave their own community.'})
  if(!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(community.id,req.user.id))return res.status(404).json({error:'You are not a member of this community.'})
  removeCommunityMember(community.id,req.user.id)
  disconnectCommunityVoice(community.id,req.user.id)
  notifyCommunity(community.id,{type:'communities-updated',communityId:community.id})
  notifyUsers([req.user.id],{type:'communities-updated',communityId:community.id})
  res.status(204).end()
})

// Owner-only ownership transfer. The previous owner stays a member and keeps their roles.
const ownershipTransferAttempts=new Map()
app.post('/api/communities/:id/transfer-ownership',requireUser,(req,res)=>{
  const now=Date.now(),recent=(ownershipTransferAttempts.get(req.user.id)||[]).filter(time=>now-time<10*60*1000)
  if(recent.length>=10){ownershipTransferAttempts.set(req.user.id,recent);res.set('Retry-After',String(Math.ceil((recent[0]+10*60*1000-now)/1000)));return res.status(429).json({error:'Too many ownership transfers. Try again later.'})}
  recent.push(now);ownershipTransferAttempts.set(req.user.id,recent)
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id)),targetId=Number(req.body?.userId)
  if(!community||!communityMembership(community.id,req.user.id))return res.status(404).json({error:'Community not found.'})
  if(community.owner_id!==req.user.id)return res.status(403).json({error:'Only the server owner can transfer ownership.'})
  if(!Number.isSafeInteger(targetId)||targetId<=0||targetId===req.user.id)return res.status(400).json({error:'Choose another member to transfer ownership to.'})
  const target=db.prepare('SELECT id,username,is_bot FROM users WHERE id=? AND deleted_at IS NULL').get(targetId)
  if(!target||!communityMembership(community.id,targetId))return res.status(404).json({error:'That member is not in this server.'})
  if(target.is_bot)return res.status(400).json({error:'Ownership cannot be transferred to a bot.'})
  // Handing a community over is as final as deleting it, so it asks for the same confirmation: a current code when the owner has 2FA.
  if(!currentCode(req,res,{code:'TWO_FACTOR_REQUIRED'}))return
  const changed=db.transaction(()=>{
    const result=db.prepare('UPDATE communities SET owner_id=? WHERE id=? AND owner_id=?').run(targetId,community.id,req.user.id)
    if(!result.changes)return 0
    db.prepare("UPDATE community_members SET role=CASE WHEN user_id=? THEN 'owner' ELSE 'member' END WHERE community_id=? AND user_id IN (?,?)").run(targetId,community.id,targetId,req.user.id)
    auditCommunity(community.id,req.user.id,'OWNERSHIP_TRANSFER',target.username,`Ownership transferred from ${req.user.username} to ${target.username}`)
    return result.changes
  })()
  if(!changed)return res.status(409).json({error:'Ownership of this server has already changed.'})
  notifyCommunity(community.id,{type:'communities-updated',communityId:community.id})
  res.json({community:communitySummary(db.prepare('SELECT * FROM communities WHERE id=?').get(community.id),req.user.id)})
})

app.get('/api/communities/:id/preferences',requireUser,(req,res)=>{
  if(!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(Number(req.params.id),req.user.id))return res.status(403).json({error:'Not a member.'})
  const row=db.prepare('SELECT * FROM community_user_preferences WHERE community_id=? AND user_id=?').get(Number(req.params.id),req.user.id)
  const fallback=defaultNotificationLevel(db.prepare('SELECT settings_json FROM communities WHERE id=?').get(Number(req.params.id))?.settings_json)
  res.json({preferences:{notificationLevel:fallback,...JSON.parse(row?.settings_json||'{}')},profile:{nickname:row?.nickname||'',bio:row?.bio||''}})
})

app.patch('/api/communities/:id/preferences',requireUser,(req,res)=>{
  const communityId=Number(req.params.id)
  if(!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(communityId,req.user.id))return res.status(403).json({error:'Not a member.'})
  const current=db.prepare('SELECT * FROM community_user_preferences WHERE community_id=? AND user_id=?').get(communityId,req.user.id)
  // Changing your own nickname needs Change Nickname here too, as on the nickname route. Without it the stored nickname is kept:
  // the profile dialog always sends the nickname back, so the request is not refused.
  const mayRename=can(communityId,req.user.id,'changeNickname')
  const preferences={...JSON.parse(current?.settings_json||'{}'),...(req.body.preferences&&typeof req.body.preferences==='object'?req.body.preferences:{})},nickname=mayRename?String(req.body.nickname??current?.nickname??'').trim().slice(0,32):current?.nickname||'',bio=String(req.body.bio??current?.bio??'').trim().slice(0,300)
  if(nickname&&blockedCommunityName(nickname))return res.status(400).json({error:'That community profile name contains language that is not allowed.'})
  db.prepare('INSERT INTO community_user_preferences(community_id,user_id,settings_json,nickname,bio) VALUES(?,?,?,?,?) ON CONFLICT(community_id,user_id) DO UPDATE SET settings_json=excluded.settings_json,nickname=excluded.nickname,bio=excluded.bio').run(communityId,req.user.id,JSON.stringify(preferences),nickname,bio)
  res.json({preferences,profile:{nickname,bio}})
})

// Favourite channels across every server you are in, for the Favourites view in the server rail.
app.get('/api/me/favourite-channels',requireUser,(req,res)=>{
  const channels=[]
  for(const row of db.prepare('SELECT p.community_id AS communityId,p.settings_json AS settingsJson FROM community_user_preferences p JOIN community_members m ON m.community_id=p.community_id AND m.user_id=p.user_id WHERE p.user_id=?').all(req.user.id)){
    const options=JSON.parse(row.settingsJson||'{}').channelOptions||{},ids=Object.keys(options).filter(id=>options[id]?.favourite===true).map(Number)
    if(!ids.length)continue
    const community=db.prepare('SELECT id,public_id AS publicId,name,icon_url AS iconUrl FROM communities WHERE id=?').get(row.communityId)
    if(!community)continue
    for(const channel of db.prepare(`SELECT id,public_id AS publicId,name,kind,announcement,stage,media,position FROM community_channels WHERE community_id=? AND id IN (${ids.map(()=>'?').join(',')}) ORDER BY position,id`).all(community.id,...ids))
      if(can(community.id,req.user.id,'viewChannel',channel.id))channels.push({...channel,announcement:Boolean(channel.announcement),stage:Boolean(channel.stage),media:Boolean(channel.media),community})
  }
  res.json({channels})
})
app.patch('/api/channels/:id/preferences',requireUser,(req,res)=>{
  const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id))
  if(!channel||!can(channel.community_id,req.user.id,'viewChannel',channel.id))return res.status(404).json({error:'Channel not found.'})
  const row=db.prepare('SELECT * FROM community_user_preferences WHERE community_id=? AND user_id=?').get(channel.community_id,req.user.id),settings=JSON.parse(row?.settings_json||'{}'),options={...(settings.channelOptions?.[channel.id]||{})}
  for(const key of ['favourite','pinned'])if(Object.hasOwn(req.body,key)){if(typeof req.body[key]!=='boolean')return res.status(400).json({error:'Invalid channel preference.'});options[key]=req.body[key]}
  if(Object.hasOwn(req.body,'notificationLevel')){if(!['inherit','all','mentions','nothing'].includes(req.body.notificationLevel))return res.status(400).json({error:'Choose a notification level.'});options.notificationLevel=req.body.notificationLevel}
  if(Object.hasOwn(req.body,'muteUntil')){const value=Number(req.body.muteUntil);if(!Number.isFinite(value)||value<0||value>Date.now()+366*86400000)return res.status(400).json({error:'Choose a valid mute duration.'});options.muteUntil=value}
  settings.channelOptions={...settings.channelOptions,[channel.id]:options}
  db.prepare('INSERT INTO community_user_preferences(community_id,user_id,settings_json,nickname,bio) VALUES(?,?,?,?,?) ON CONFLICT(community_id,user_id) DO UPDATE SET settings_json=excluded.settings_json').run(channel.community_id,req.user.id,JSON.stringify(settings),row?.nickname||'',row?.bio||'')
  notifyUsers([req.user.id],{type:'communities-updated',communityId:channel.community_id});res.json({preferences:options})
})

app.post('/api/communities/:id/categories',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id)),name=normalize(req.body.name)
  if(!community||!can(community.id,req.user.id,'manageChannels'))return denyPermission(res,'manageChannels')
  if(name.length<1||name.length>100)return res.status(400).json({error:'Category names must be 1–100 characters.'})
  const parentId=Number(req.body.parentId)||null,problem=nestingProblem(db,community.id,null,parentId)
  if(problem)return res.status(400).json({error:problem})
  const position=(db.prepare('SELECT COALESCE(MAX(position),-1)+1 AS value FROM community_categories WHERE community_id=?').get(community.id).value)
  // Private: hidden from @everyone, open to its creator and to the chosen roles. Channels made inside start with the same settings.
  const everyone=req.body.private===true?db.prepare("SELECT id FROM community_roles WHERE community_id=? AND name='@everyone'").get(community.id):null
  const roles=[...new Set(everyone&&Array.isArray(req.body.roleIds)?req.body.roleIds.map(Number):[])].filter(id=>id!==everyone.id).map(id=>db.prepare('SELECT * FROM community_roles WHERE id=? AND community_id=?').get(id,community.id))
  if(roles.some(role=>!role))return res.status(400).json({error:'Choose a valid role.'})
  if(roles.length&&(!can(community.id,req.user.id,'manageRoles')||!can(community.id,req.user.id,'viewChannel')||roles.some(role=>!mayManageRole(community.id,req.user.id,role))))return res.status(403).json({error:'You cannot change these role permissions.'})
  const result=db.transaction(()=>{
    const created=db.prepare('INSERT INTO community_categories(community_id,name,position) VALUES(?,?,?)').run(community.id,name,position),view=JSON.stringify({viewChannel:true})
    // Inside another category it starts with that one's permissions, unless it was made private with its own.
    if(parentId){db.prepare('UPDATE community_categories SET parent_id=? WHERE id=?').run(parentId,created.lastInsertRowid);if(!everyone)copyCategoryPermissions(db,parentId,Number(created.lastInsertRowid))}
    if(everyone){
      const override=db.prepare('INSERT INTO community_category_overrides(category_id,role_id,allow_json,deny_json) VALUES(?,?,?,?)')
      override.run(created.lastInsertRowid,everyone.id,'{}',view);for(const role of roles)override.run(created.lastInsertRowid,role.id,view,'{}')
      db.prepare('INSERT INTO community_category_member_overrides(category_id,user_id,allow_json,deny_json) VALUES(?,?,?,?)').run(created.lastInsertRowid,req.user.id,view,'{}')
    }
    return created
  })()
  auditCommunity(community.id,req.user.id,'CATEGORY_CREATE',name)
  notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});res.status(201).json({id:Number(result.lastInsertRowid),name,position,parentId})
})

app.patch('/api/categories/:id',requireUser,(req,res)=>{
  const category=db.prepare('SELECT * FROM community_categories WHERE id=?').get(Number(req.params.id)),name=normalize(req.body.name??category?.name)
  if(!category||!can(category.community_id,req.user.id,'manageChannels'))return denyPermission(res,'manageChannels')
  if(!name||name.length>100)return res.status(400).json({error:'Enter a valid category name.'})
  const parentId=req.body.parentId===undefined?category.parent_id:Number(req.body.parentId)||null,problem=parentId===category.parent_id?'':nestingProblem(db,category.community_id,category.id,parentId)
  if(problem)return res.status(400).json({error:problem})
  db.prepare('UPDATE community_categories SET name=?,parent_id=?,inner_position=? WHERE id=?').run(name,parentId,parentId===category.parent_id?category.inner_position:null,category.id);auditCommunity(category.community_id,req.user.id,'CATEGORY_UPDATE',name);notifyCommunity(category.community_id,{type:'communities-updated',communityId:category.community_id});res.status(204).end()
})

app.put('/api/communities/:id/categories/reorder',requireUser,(req,res)=>{
  const communityId=Number(req.params.id)
  if(!can(communityId,req.user.id,'manageChannels'))return denyPermission(res,'manageChannels')
  const orderedIds=Array.isArray(req.body.orderedIds)?req.body.orderedIds.map(Number).filter(Number.isFinite):[]
  const valid=db.prepare('SELECT id FROM community_categories WHERE community_id=?').all(communityId).map(row=>row.id)
  if(orderedIds.length!==valid.length||orderedIds.some(id=>!valid.includes(id)))return res.status(400).json({error:'Invalid category order.'})
  const update=db.prepare('UPDATE community_categories SET position=? WHERE id=? AND community_id=?')
  db.transaction(()=>orderedIds.forEach((id,index)=>update.run(index,id,communityId)))()
  notifyCommunity(communityId,{type:'communities-updated',communityId});res.status(204).end()
})

// The shared order of a category's channels and the categories inside it. Dragging something in from elsewhere uses it too.
app.put('/api/categories/:id/order',requireUser,(req,res)=>{
  const category=db.prepare('SELECT * FROM community_categories WHERE id=?').get(Number(req.params.id))
  if(!category||!can(category.community_id,req.user.id,'manageChannels'))return denyPermission(res,'manageChannels')
  const problem=arrangeCategory(db,category,req.body.items)
  if(problem)return res.status(400).json({error:problem})
  notifyCommunity(category.community_id,{type:'communities-updated',communityId:category.community_id});res.status(204).end()
})

app.delete('/api/categories/:id',requireUser,(req,res)=>{
  const category=db.prepare('SELECT * FROM community_categories WHERE id=?').get(Number(req.params.id))
  if(!category||!can(category.community_id,req.user.id,'manageChannels'))return denyPermission(res,'manageChannels')
  db.transaction(()=>{db.prepare('UPDATE community_channels SET category_id=NULL WHERE category_id=?').run(category.id);db.prepare('DELETE FROM community_categories WHERE id=?').run(category.id)})();auditCommunity(category.community_id,req.user.id,'CATEGORY_DELETE',category.name);notifyCommunity(category.community_id,{type:'communities-updated',communityId:category.community_id});res.status(204).end()
})

app.post('/api/communities/:id/channels',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id)),name=normalize(req.body.name),requestedKind=normalize(req.body.kind||'text'),kind=({announcement:'text',stage:'voice',media:'forum'})[requestedKind]||requestedKind,announcement=Number(requestedKind==='announcement'||Boolean(req.body.announcement)),stage=Number(requestedKind==='stage'),media=Number(requestedKind==='media')
  if(!community||!can(community.id,req.user.id,'manageChannels'))return denyPermission(res,'manageChannels')
  if(name.length<1||name.length>100||!['text','voice','link','forum'].includes(kind))return res.status(400).json({error:'Enter a valid channel name and type.'})
  const linkUrl=kind==='link'?normalize(req.body.linkUrl):''
  if(kind==='link'&&!/^https?:\/\//i.test(linkUrl))return res.status(400).json({error:'Link channels require a valid http or https URL.'})
  const categoryId=Number(req.body.categoryId)||null,position=db.prepare('SELECT COALESCE(MAX(position),-1)+1 AS value FROM community_channels WHERE community_id=?').get(community.id).value
  // A channel can only be placed in a category of its own community; the same check guards moving a channel below.
  if(categoryId&&!db.prepare('SELECT 1 FROM community_categories WHERE id=? AND community_id=?').get(categoryId,community.id))return res.status(400).json({error:'Choose a category in this server.'})
  const publicId=uniquePublicId('community_channels')
  const result=db.prepare('INSERT INTO community_channels(public_id,community_id,name,kind,position,category_id,link_url,announcement,stage,media) VALUES(?,?,?,?,?,?,?,?,?,?)').run(publicId,community.id,name,kind,position,categoryId,linkUrl,announcement,stage,media)
  if(kind==='forum')db.prepare('INSERT INTO community_forum_settings(channel_id) VALUES(?)').run(result.lastInsertRowid)
  if(categoryId)syncChannelWithCategory(Number(result.lastInsertRowid),categoryId)
  // Private: hide from @everyone; the creator keeps access through a member override.
  if(req.body.private===true){const everyone=db.prepare("SELECT id FROM community_roles WHERE community_id=? AND name='@everyone'").get(community.id);if(everyone){db.prepare('INSERT INTO community_channel_overrides(channel_id,role_id,allow_json,deny_json) VALUES(?,?,?,?) ON CONFLICT(channel_id,role_id) DO UPDATE SET deny_json=excluded.deny_json').run(Number(result.lastInsertRowid),everyone.id,'{}',JSON.stringify({viewChannel:true}));db.prepare('INSERT OR REPLACE INTO community_channel_member_overrides(channel_id,user_id,allow_json,deny_json) VALUES(?,?,?,?)').run(Number(result.lastInsertRowid),req.user.id,JSON.stringify({viewChannel:true}),'{}')}}
  auditCommunity(community.id,req.user.id,'CHANNEL_CREATE',name,requestedKind)
  notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});res.status(201).json({id:Number(result.lastInsertRowid),publicId})
})

app.post('/api/channels/:id/duplicate',requireUser,(req,res)=>{
  const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id))
  if(!channel||!can(channel.community_id,req.user.id,'viewChannel',channel.id))return res.status(404).json({error:'Channel not found.'})
  // Creating a sibling requires server-level access, not just a channel override.
  if(!can(channel.community_id,req.user.id,'manageChannels')||!can(channel.community_id,req.user.id,'manageChannels',channel.id))return denyPermission(res,'manageChannels')
  const name=normalize(req.body.name??`${channel.name.slice(0,95)}-copy`)
  if(!name||name.length>100)return res.status(400).json({error:'Enter a channel name up to 100 characters.'})
  const publicId=uniquePublicId('community_channels')
  const id=db.transaction(()=>{
    db.prepare('UPDATE community_channels SET position=position+1 WHERE community_id=? AND position>?').run(channel.community_id,channel.position)
    const result=db.prepare('INSERT INTO community_channels(public_id,community_id,name,kind,position,category_id,topic,slowmode,mature,link_url,voice_user_limit,voice_bitrate,announcement) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(publicId,channel.community_id,name,channel.kind,channel.position+1,channel.category_id,channel.topic,channel.slowmode,channel.mature,channel.link_url,channel.voice_user_limit,channel.voice_bitrate,channel.announcement)
    const id=Number(result.lastInsertRowid)
    db.prepare('INSERT INTO community_channel_overrides(channel_id,role_id,allow_json,deny_json) SELECT ?,role_id,allow_json,deny_json FROM community_channel_overrides WHERE channel_id=?').run(id,channel.id);db.prepare('INSERT INTO community_channel_member_overrides(channel_id,user_id,allow_json,deny_json) SELECT ?,user_id,allow_json,deny_json FROM community_channel_member_overrides WHERE channel_id=?').run(id,channel.id)
    if(channel.kind==='forum'){
      db.prepare('INSERT INTO community_forum_settings(channel_id,guidelines,tags_json,require_tag,default_layout,hide_after_hours,default_reaction,post_slowmode,message_slowmode) SELECT ?,guidelines,tags_json,require_tag,default_layout,hide_after_hours,default_reaction,post_slowmode,message_slowmode FROM community_forum_settings WHERE channel_id=?').run(id,channel.id)
      db.prepare('INSERT OR IGNORE INTO community_forum_settings(channel_id) VALUES(?)').run(id)
    }
    auditCommunity(channel.community_id,req.user.id,'CHANNEL_DUPLICATE',name,String(channel.id))
    return id
  })()
  notifyCommunity(channel.community_id,{type:'communities-updated',communityId:channel.community_id})
  res.status(201).json({id,publicId})
})

function mayToggleChannelReaction(req,communityId,channelId,alreadyOnMessage){
  const member=communityMembership(communityId,req.user.id);
  return member && !(new Date(member.timeout_until)>new Date()) &&
    can(communityId,req.user.id,'viewChannel',channelId) &&
    (alreadyOnMessage || can(communityId,req.user.id,'addReactions',channelId));
}
const forumChannel=(id,userId)=>{const channel=db.prepare("SELECT * FROM community_channels WHERE id=? AND kind='forum'").get(Number(id));return channel&&communityMembership(channel.community_id,userId)&&can(channel.community_id,userId,'viewChannel',channel.id)?channel:null}

for(const table of ['community_forum_posts','community_forum_replies']){
  if(!db.prepare('PRAGMA table_info('+table+')').all().some(column=>column.name==='image_expires_at'))db.exec('ALTER TABLE '+table+" ADD COLUMN image_expires_at TEXT NOT NULL DEFAULT ''");
  db.prepare("UPDATE "+table+" SET image_expires_at=datetime(created_at,'+7 days') WHERE image_url LIKE '/community-uploads/%' AND lower(image_url) NOT LIKE '%.gif' AND image_expires_at=''").run();
  db.prepare("UPDATE "+table+" SET content='' WHERE content='Image attachment' AND image_url<>''").run();
}
const forumPostJson=(row,userId)=>{const author=db.prepare('SELECT id,public_id AS publicId,username,display_name AS displayName,avatar_url AS avatarUrl FROM users WHERE id=?').get(row.user_id),communityId=db.prepare('SELECT community_id FROM community_channels WHERE id=?').get(row.channel_id)?.community_id,moderator=can(communityId,userId,'manageForumPosts',row.channel_id),replies=db.prepare(`SELECT r.id,r.content,r.image_url AS imageUrl,r.image_expires_at AS imageExpiresAt,r.suppress_embeds AS suppressEmbeds,COALESCE(NULLIF(r.content_updated_at,''),r.created_at) AS updatedAt,r.pinned,r.reply_to_id AS replyToId,r.created_at AS createdAt,u.id AS userId,u.display_name AS displayName,u.username,u.avatar_url AS avatarUrl FROM community_forum_replies r JOIN users u ON u.id=r.user_id WHERE r.post_id=? ORDER BY r.id`).all(row.id).map(reply=>({...reply,pinned:Boolean(reply.pinned),suppressEmbeds:Boolean(reply.suppressEmbeds),canEdit:reply.userId===userId||moderator,canDelete:reply.userId===userId||moderator,reactions:db.prepare('SELECT emoji,COUNT(*) AS count,MAX(CASE WHEN user_id=? THEN 1 ELSE 0 END) AS reacted FROM community_forum_reply_reactions WHERE reply_id=? GROUP BY emoji').all(userId,reply.id).map(reaction=>({...reaction,reacted:Boolean(reaction.reacted),reactors:db.prepare('SELECT u.id,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl FROM community_forum_reply_reactions r JOIN users u ON u.id=r.user_id WHERE r.reply_id=? AND r.emoji=?').all(reply.id,reaction.emoji)})),...(reply.replyToId?db.prepare('SELECT r.user_id AS replyUserId,r.content AS replyContent,r.image_url AS replyImageUrl,u.display_name AS replyDisplayName,u.username AS replyUsername,u.avatar_url AS replyAvatarUrl FROM community_forum_replies r JOIN users u ON u.id=r.user_id WHERE r.id=?').get(reply.replyToId):{})})),reactions=db.prepare('SELECT emoji,COUNT(*) AS count,MAX(CASE WHEN user_id=? THEN 1 ELSE 0 END) AS reacted FROM community_forum_reactions WHERE post_id=? GROUP BY emoji ORDER BY MIN(created_at)').all(userId,row.id).map(item=>({...item,reacted:Boolean(item.reacted),reactors:db.prepare('SELECT u.id,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl FROM community_forum_reactions r JOIN users u ON u.id=r.user_id WHERE r.post_id=? AND r.emoji=?').all(row.id,item.emoji)})),reaction=reactions[0];return {id:row.id,title:row.title,content:row.content,imageUrl:row.image_url||'',imageExpiresAt:row.image_expires_at||'',suppressEmbeds:Boolean(row.suppress_embeds),updatedAt:row.content_updated_at||row.created_at,tags:JSON.parse(row.tags_json||'[]'),pinned:Boolean(row.pinned),locked:Boolean(row.locked),createdAt:row.created_at,lastActivityAt:row.last_activity_at,author,replies,replyCount:replies.length,canEdit:row.user_id===userId||moderator,canManage:moderator,muted:Boolean(db.prepare('SELECT muted FROM community_forum_preferences WHERE post_id=? AND user_id=?').get(row.id,userId)?.muted),following:Boolean(db.prepare('SELECT 1 FROM community_forum_follows WHERE post_id=? AND user_id=?').get(row.id,userId)),reactions,reaction:reaction?{...reaction,reacted:Boolean(reaction.reacted)}:null}}
app.get('/api/channels/:id/forum-posts',requireUser,(req,res)=>{const channel=forumChannel(req.params.id,req.user.id);if(!channel||!can(channel.community_id,req.user.id,'readHistory',channel.id))return res.status(404).json({error:'Forum not found.'});const settings=db.prepare('SELECT guidelines,tags_json AS tagsJson,require_tag AS requireTag,default_layout AS defaultLayout,hide_after_hours AS hideAfterHours,default_reaction AS defaultReaction,post_slowmode AS postSlowmode,message_slowmode AS messageSlowmode FROM community_forum_settings WHERE channel_id=?').get(channel.id),rows=db.prepare('SELECT * FROM community_forum_posts WHERE channel_id=? ORDER BY pinned DESC,last_activity_at DESC').all(channel.id);res.json({readMessageId:db.prepare('SELECT COALESCE(MAX(id),0) AS id FROM forum_channel_activity WHERE channel_id=?').get(channel.id).id,permissions:{createForumPosts:can(channel.community_id,req.user.id,'createForumPosts',channel.id),sendForumMessages:can(channel.community_id,req.user.id,'sendForumMessages',channel.id),addReactions:can(channel.community_id,req.user.id,'addReactions',channel.id)},settings:{...settings,tags:JSON.parse(settings.tagsJson||'[]'),tagsJson:undefined,requireTag:Boolean(settings.requireTag)},posts:rows.map(row=>forumPostJson(row,req.user.id))})})
const createForumPost=(req,res)=>{if(denyRestricted(req,res,'messaging'))return;const channel=forumChannel(req.params.id,req.user.id);if(!channel||!can(channel.community_id,req.user.id,'createForumPosts',channel.id))return denyPermission(res,'createForumPosts');const title=String(req.body.title||'').trim().slice(0,100),content=String(req.body.content||'').trim().slice(0,4000),settings=db.prepare('SELECT tags_json AS tagsJson,require_tag AS requireTag,post_slowmode AS postSlowmode FROM community_forum_settings WHERE channel_id=?').get(channel.id),allowed=JSON.parse(settings.tagsJson||'[]'),tags=[...new Set((Array.isArray(req.body.tags)?req.body.tags:[]).map(String))].filter(tag=>allowed.includes(tag)).slice(0,5);if(settings.postSlowmode&&!can(channel.community_id,req.user.id,'bypassSlowmode',channel.id)){const previous=db.prepare('SELECT created_at AS createdAt FROM community_forum_posts WHERE channel_id=? AND user_id=? ORDER BY id DESC LIMIT 1').get(channel.id,req.user.id),remaining=previous?Math.ceil((new Date(previous.createdAt.endsWith('Z')?previous.createdAt:previous.createdAt+'Z').getTime()+settings.postSlowmode*1000-Date.now())/1000):0;if(remaining>0)return res.status(429).json({error:`Post slowmode is enabled. Try again in ${remaining} second${remaining===1?'':'s'}.`,retryAfter:remaining})}if(channel.media&&!req.forumImage)return res.status(400).json({error:'Media posts need an image or video.'});if((!title&&!channel.media)||(!content&&!req.forumImage)||settings.requireTag&&!tags.length)return res.status(400).json({error:settings.requireTag&&!tags.length?'Choose at least one tag.':'Add a title and message.'});if(enforceAutomod(res,{communityId:channel.community_id,userId:req.user.id,channelId:channel.id,content:`${title}\n${content}`}))return;const result=db.prepare('INSERT INTO community_forum_posts(channel_id,user_id,title,content,tags_json,image_url,image_expires_at) VALUES(?,?,?,?,?,?,?)').run(channel.id,req.user.id,title,content,JSON.stringify(tags),req.forumImage||'',req.forumImageExpiry||'');db.prepare('INSERT OR IGNORE INTO community_forum_follows(post_id,user_id) VALUES(?,?)').run(result.lastInsertRowid,req.user.id);notifyCommunity(channel.community_id,{type:'communities-updated',communityId:channel.community_id});emitMessageSound('mention',Number(result.lastInsertRowid),'forum-post');res.status(201).json({post:forumPostJson(db.prepare('SELECT * FROM community_forum_posts WHERE id=?').get(result.lastInsertRowid),req.user.id)})}
app.post('/api/channels/:id/forum-posts',requireUser,createForumPost)
const createForumReply=async(req,res)=>{if(denyRestricted(req,res,'messaging'))return;const post=db.prepare('SELECT p.*,ch.community_id FROM community_forum_posts p JOIN community_channels ch ON ch.id=p.channel_id WHERE p.id=?').get(Number(req.params.id));if(!post||!forumChannel(post.channel_id,req.user.id)||!can(post.community_id,req.user.id,'sendForumMessages',post.channel_id))return denyPermission(res,'sendForumMessages');if(post.locked&&!can(post.community_id,req.user.id,'manageForumPosts',post.channel_id))return res.status(403).json({error:'This post is closed.'});const settings=db.prepare('SELECT message_slowmode AS messageSlowmode FROM community_forum_settings WHERE channel_id=?').get(post.channel_id);if(settings.messageSlowmode&&!can(post.community_id,req.user.id,'bypassSlowmode',post.channel_id)){const previous=db.prepare('SELECT created_at AS createdAt FROM community_forum_replies WHERE post_id=? AND user_id=? ORDER BY id DESC LIMIT 1').get(post.id,req.user.id),remaining=previous?Math.ceil((new Date(previous.createdAt.endsWith('Z')?previous.createdAt:previous.createdAt+'Z').getTime()+settings.messageSlowmode*1000-Date.now())/1000):0;if(remaining>0)return res.status(429).json({error:`Message slowmode is enabled. Try again in ${remaining} second${remaining===1?'':'s'}.`,retryAfter:remaining})}const content=String(req.body.content||'').trim().slice(0,4000);if(!content&&!req.forumImage)return res.status(400).json({error:'Write a reply.'});if(enforceAutomod(res,{communityId:post.community_id,userId:req.user.id,channelId:post.channel_id,content}))return;const replyToId=Math.max(0,Number(req.body.replyToId)||0);if(replyToId&&!db.prepare('SELECT 1 FROM community_forum_replies WHERE id=? AND post_id=?').get(replyToId,post.id))return res.status(400).json({error:'That reply is no longer available.'});const mediaUrl=req.forumImage||await gifEmbedFromText(content);db.transaction(()=>{db.prepare('INSERT INTO community_forum_replies(post_id,user_id,content,image_url,reply_to_id,image_expires_at) VALUES(?,?,?,?,?,?)').run(post.id,req.user.id,content,mediaUrl,replyToId||null,req.forumImageExpiry||'');db.prepare('UPDATE community_forum_posts SET last_activity_at=CURRENT_TIMESTAMP WHERE id=?').run(post.id)})();notifyCommunity(post.community_id,{type:'communities-updated',communityId:post.community_id});const followers=db.prepare('SELECT f.user_id FROM community_forum_follows f LEFT JOIN community_forum_preferences pref ON pref.post_id=f.post_id AND pref.user_id=f.user_id WHERE f.post_id=? AND f.user_id<>? AND COALESCE(pref.muted,0)=0').all(post.id,req.user.id).map(row=>row.user_id).filter(id=>forumChannel(post.channel_id,id)&&can(post.community_id,id,'readHistory',post.channel_id));notifyUsers(followers,{type:'forum-reply',postId:post.id,channelId:post.channel_id,communityId:post.community_id,title:post.title});emitMessageSound('mention',db.prepare('SELECT id FROM community_forum_replies WHERE post_id=? AND user_id=? ORDER BY id DESC LIMIT 1').get(post.id,req.user.id).id,'forum-reply');res.status(201).json({post:forumPostJson(db.prepare('SELECT * FROM community_forum_posts WHERE id=?').get(post.id),req.user.id)})}
app.post('/api/forum-posts/:id/replies',requireUser,createForumReply)
const forumImageUpload=(reply=false)=>(req,res)=>{const post=reply?db.prepare('SELECT channel_id FROM community_forum_posts WHERE id=?').get(Number(req.params.id)):null,channel=forumChannel(reply?post?.channel_id:req.params.id,req.user.id);if(!channel||!can(channel.community_id,req.user.id,'attachFiles',channel.id))return denyPermission(res,'attachFiles');communityMessageUpload.single('image')(req,res,async error=>{if(error||!req.file)return res.status(error?.code==='LIMIT_FILE_SIZE'?413:400).json({error:chatUploadError(req)});res.on('finish',()=>{if(res.statusCode>=400)fs.rm(req.file.path,{force:true},()=>{})});try{if(req.file.mimetype.startsWith('image/'))await sharp(req.file.path).metadata()}catch{fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'That image could not be processed.'})}// Media channel posts take only images and videos (replies can carry any chat attachment).
if(!reply&&channel.media&&!/^(image|video)\//.test(req.file.mimetype)){fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'Media posts take an image or a video.'})}req.forumImage='/community-uploads/'+req.file.filename;req.forumImageExpiry=imageExpiryForUser(req.user.id,req.files||[req.file].filter(Boolean));req.body.content=String(req.body.content||'').trim();if(!reply){try{req.body.tags=JSON.parse(req.body.tags||'[]')}catch{req.body.tags=[]}}(reply?createForumReply:createForumPost)(req,res)})}
app.post('/api/channels/:id/forum-posts/image',requireUser,forumImageUpload(false))
app.post('/api/forum-posts/:id/replies/image',requireUser,forumImageUpload(true))
app.put('/api/forum-replies/:id/reactions',requireUser,(req,res)=>{const reply=db.prepare('SELECT r.id,p.channel_id,ch.community_id FROM community_forum_replies r JOIN community_forum_posts p ON p.id=r.post_id JOIN community_channels ch ON ch.id=p.channel_id WHERE r.id=?').get(Number(req.params.id));if(denyRestricted(req,res,'messaging'))return;if(!reply||!forumChannel(reply.channel_id,req.user.id))return res.status(404).end();const emoji=String(req.body?.emoji||'').trim();const alreadyOnMessage=db.prepare('SELECT 1 FROM community_forum_reply_reactions WHERE reply_id=? AND emoji=?').get(reply.id,emoji);if(!mayToggleChannelReaction(req,reply.community_id,reply.channel_id,alreadyOnMessage))return denyPermission(res,'addReactions');if(!emoji||emoji.length>80)return res.status(400).json({error:'Choose an emoji.'});const existing=db.prepare('SELECT 1 FROM community_forum_reply_reactions WHERE reply_id=? AND user_id=? AND emoji=?').get(reply.id,req.user.id,emoji);if(existing)db.prepare('DELETE FROM community_forum_reply_reactions WHERE reply_id=? AND user_id=? AND emoji=?').run(reply.id,req.user.id,emoji);else db.prepare('INSERT INTO community_forum_reply_reactions(reply_id,user_id,emoji) VALUES(?,?,?)').run(reply.id,req.user.id,emoji);notifyCommunity(reply.community_id,{type:'communities-updated',communityId:reply.community_id});res.status(204).end()})
app.patch('/api/forum-replies/:id',requireUser,(req,res)=>{if(denyRestricted(req,res,'messaging'))return;const reply=db.prepare('SELECT r.*,p.channel_id,ch.community_id FROM community_forum_replies r JOIN community_forum_posts p ON p.id=r.post_id JOIN community_channels ch ON ch.id=p.channel_id WHERE r.id=?').get(Number(req.params.id));if(!reply||!forumChannel(reply.channel_id,req.user.id))return res.status(404).end();if(reply.user_id!==req.user.id&&!can(reply.community_id,req.user.id,'manageForumPosts',reply.channel_id))return denyPermission(res,'manageForumPosts');if(req.body.pinned!==undefined){if(!can(reply.community_id,req.user.id,'manageForumPosts',reply.channel_id))return denyPermission(res,'manageForumPosts');db.prepare('UPDATE community_forum_replies SET pinned=? WHERE id=?').run(Number(Boolean(req.body.pinned)),reply.id)}if(req.body.suppressEmbeds!==undefined)db.prepare('UPDATE community_forum_replies SET suppress_embeds=? WHERE id=?').run(Number(Boolean(req.body.suppressEmbeds)),reply.id);const content=String(req.body.content??reply.content).trim().slice(0,4000);if(!content)return res.status(400).json({error:'Messages cannot be empty.'});if(enforceAutomod(res,{communityId:reply.community_id,userId:req.user.id,channelId:reply.channel_id,content}))return;db.prepare('UPDATE community_forum_replies SET content_updated_at=CASE WHEN content<>? THEN CURRENT_TIMESTAMP ELSE content_updated_at END,content=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(content,content,reply.id);notifyCommunity(reply.community_id,{type:'communities-updated',communityId:reply.community_id});res.json({post:forumPostJson(db.prepare('SELECT * FROM community_forum_posts WHERE id=?').get(reply.post_id),req.user.id)})})
app.delete('/api/forum-replies/:id',requireUser,memberActions.deleteForumReply=(req,res)=>{const reply=db.prepare('SELECT r.*,p.channel_id,ch.community_id FROM community_forum_replies r JOIN community_forum_posts p ON p.id=r.post_id JOIN community_channels ch ON ch.id=p.channel_id WHERE r.id=?').get(Number(req.params.id));if(!reply||!forumChannel(reply.channel_id,req.user.id))return res.status(404).end();if(reply.user_id!==req.user.id&&!can(reply.community_id,req.user.id,'manageForumPosts',reply.channel_id))return denyPermission(res,'manageForumPosts');db.prepare('DELETE FROM community_forum_replies WHERE id=?').run(reply.id);notifyCommunity(reply.community_id,{type:'communities-updated',communityId:reply.community_id});res.json({post:forumPostJson(db.prepare('SELECT * FROM community_forum_posts WHERE id=?').get(reply.post_id),req.user.id)})})
app.patch('/api/forum-posts/:id',requireUser,memberActions.editForumPost=(req,res)=>{const post=db.prepare('SELECT p.*,ch.community_id FROM community_forum_posts p JOIN community_channels ch ON ch.id=p.channel_id WHERE p.id=?').get(Number(req.params.id));if(!post||!forumChannel(post.channel_id,req.user.id))return res.status(404).end();const moderator=can(post.community_id,req.user.id,'manageForumPosts',post.channel_id),mayEdit=post.user_id===req.user.id||moderator;if(!mayEdit)return denyPermission(res,'manageForumPosts');if(req.body.suppressEmbeds!==undefined)db.prepare('UPDATE community_forum_posts SET suppress_embeds=? WHERE id=?').run(Number(Boolean(req.body.suppressEmbeds)),post.id);let pinned=post.pinned,locked=post.locked,tags=JSON.parse(post.tags_json||'[]'),title=post.title,content=post.content;if(req.body.pinned!==undefined){if(!moderator)return denyPermission(res,'manageForumPosts');pinned=Number(Boolean(req.body.pinned));if(pinned)db.prepare('UPDATE community_forum_posts SET pinned=0 WHERE channel_id=?').run(post.channel_id)}if(req.body.locked!==undefined){if(!moderator)return denyPermission(res,'manageForumPosts');locked=Number(Boolean(req.body.locked))}const settings=db.prepare('SELECT tags_json AS tagsJson,require_tag AS requireTag FROM community_forum_settings WHERE channel_id=?').get(post.channel_id),allowed=JSON.parse(settings.tagsJson||'[]');if(Array.isArray(req.body.tags))tags=[...new Set(req.body.tags.map(String))].filter(tag=>allowed.includes(tag)).slice(0,5);if(settings.requireTag&&!tags.length)return res.status(400).json({error:'Choose at least one tag.'});if(req.body.title!==undefined)title=String(req.body.title).trim().slice(0,100)||post.title;if(req.body.content!==undefined)content=String(req.body.content).trim().slice(0,4000)||post.content;if((req.body.title!==undefined||req.body.content!==undefined)&&enforceAutomod(res,{communityId:post.community_id,userId:req.user.id,channelId:post.channel_id,content:`${title}\n${content}`}))return;if(content!==post.content)db.prepare('UPDATE community_forum_posts SET content_updated_at=CURRENT_TIMESTAMP WHERE id=?').run(post.id);db.prepare('UPDATE community_forum_posts SET title=?,content=?,pinned=?,locked=?,tags_json=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(title,content,pinned,locked,JSON.stringify(tags),post.id);notifyCommunity(post.community_id,{type:'communities-updated',communityId:post.community_id});res.json({post:forumPostJson(db.prepare('SELECT * FROM community_forum_posts WHERE id=?').get(post.id),req.user.id)})})
app.patch('/api/forum-posts/:id/preferences',requireUser,(req,res)=>{const post=db.prepare('SELECT channel_id FROM community_forum_posts WHERE id=?').get(Number(req.params.id));if(!post||!forumChannel(post.channel_id,req.user.id))return res.status(404).json({error:'Post not found.'});if(typeof req.body.muted!=='boolean')return res.status(400).json({error:'Choose a notification setting.'});db.prepare('INSERT INTO community_forum_preferences(post_id,user_id,muted) VALUES(?,?,?) ON CONFLICT(post_id,user_id) DO UPDATE SET muted=excluded.muted').run(Number(req.params.id),req.user.id,Number(req.body.muted));res.json({muted:req.body.muted})})
app.post('/api/forum-posts/:id/follow',requireUser,(req,res)=>{const post=db.prepare('SELECT p.id,p.channel_id AS channelId FROM community_forum_posts p WHERE p.id=?').get(Number(req.params.id));if(!post||!forumChannel(post.channelId,req.user.id))return res.status(404).end();const existing=db.prepare('SELECT 1 FROM community_forum_follows WHERE post_id=? AND user_id=?').get(post.id,req.user.id);if(existing)db.prepare('DELETE FROM community_forum_follows WHERE post_id=? AND user_id=?').run(post.id,req.user.id);else db.prepare('INSERT INTO community_forum_follows(post_id,user_id) VALUES(?,?)').run(post.id,req.user.id);res.json({following:!existing})})
const forumPostReact=(req,res)=>{const post=db.prepare('SELECT p.*,ch.community_id FROM community_forum_posts p JOIN community_channels ch ON ch.id=p.channel_id WHERE p.id=?').get(Number(req.params.id));if(denyRestricted(req,res,'messaging'))return;if(!post||!forumChannel(post.channel_id,req.user.id))return res.status(404).end();const settings=db.prepare('SELECT default_reaction AS emoji FROM community_forum_settings WHERE channel_id=?').get(post.channel_id),emoji=String(req.body?.emoji??settings.emoji??'').trim();if(!emoji||emoji.length>80||(!/\p{Extended_Pictographic}|\p{Regional_Indicator}|[0-9#*]\uFE0F?\u20E3/u.test(emoji)&&emoji!==settings.emoji&&!/^:\d+_[a-zA-Z0-9_]+:$/.test(emoji)))return res.status(400).json({error:'Choose a valid emoji reaction.'});const alreadyOnMessage=db.prepare('SELECT 1 FROM community_forum_reactions WHERE post_id=? AND emoji=?').get(post.id,emoji);if(!mayToggleChannelReaction(req,post.community_id,post.channel_id,alreadyOnMessage))return denyPermission(res,'addReactions');const custom=emoji.match(/^:(\d+)_([a-zA-Z0-9_]+):$/);if(custom&&!alreadyOnMessage){const expression=db.prepare("SELECT id FROM community_expressions WHERE community_id=? AND name=? AND kind='emoji'").get(Number(custom[1]),custom[2]);if(!expression||!communityMembership(Number(custom[1]),req.user.id)||(Number(custom[1])!==post.community_id&&!can(post.community_id,req.user.id,'useExternalEmoji',post.channel_id)))return res.status(403).json({error:'You cannot use that custom emoji here.'})}const existing=db.prepare('SELECT 1 FROM community_forum_reactions WHERE post_id=? AND user_id=? AND emoji=?').get(post.id,req.user.id,emoji);if(existing)db.prepare('DELETE FROM community_forum_reactions WHERE post_id=? AND user_id=? AND emoji=?').run(post.id,req.user.id,emoji);else db.prepare('INSERT INTO community_forum_reactions(post_id,user_id,emoji) VALUES(?,?,?)').run(post.id,req.user.id,emoji);res.json({post:forumPostJson(post,req.user.id)})}
app.post('/api/forum-posts/:id/react',requireUser,forumPostReact)
app.put('/api/forum-posts/:id/reactions',requireUser,forumPostReact)
app.delete('/api/forum-posts/:id',requireUser,memberActions.deleteForumPost=(req,res)=>{const post=db.prepare('SELECT p.*,ch.community_id FROM community_forum_posts p JOIN community_channels ch ON ch.id=p.channel_id WHERE p.id=?').get(Number(req.params.id));if(!post||!forumChannel(post.channel_id,req.user.id))return res.status(404).end();if(post.user_id!==req.user.id&&!can(post.community_id,req.user.id,'manageForumPosts',post.channel_id))return denyPermission(res,'manageForumPosts');db.prepare('DELETE FROM community_forum_posts WHERE id=?').run(post.id);notifyCommunity(post.community_id,{type:'communities-updated',communityId:post.community_id});res.status(204).end()})
app.patch('/api/channels/:id/forum-settings',requireUser,(req,res)=>{const channel=forumChannel(req.params.id,req.user.id);if(!channel||!can(channel.community_id,req.user.id,'manageChannels',channel.id))return denyPermission(res,'manageChannels');const current=db.prepare('SELECT * FROM community_forum_settings WHERE channel_id=?').get(channel.id),guidelines=String(req.body.guidelines??current.guidelines).slice(0,4096),tags=Array.isArray(req.body.tags)?[...new Set(req.body.tags.map(tag=>String(tag).trim()).filter(Boolean))].slice(0,20):JSON.parse(current.tags_json||'[]'),layout=['list','gallery'].includes(req.body.defaultLayout)?req.body.defaultLayout:current.default_layout,hours=[1,24,72,168].includes(Number(req.body.hideAfterHours))?Number(req.body.hideAfterHours):current.hide_after_hours,requireTag=Number(Boolean(req.body.requireTag??current.require_tag)),defaultReaction=String(req.body.defaultReaction??current.default_reaction).trim().slice(0,32),postSlowmode=Math.max(0,Math.min(21600,Number(req.body.postSlowmode??current.post_slowmode)||0)),messageSlowmode=Math.max(0,Math.min(21600,Number(req.body.messageSlowmode??current.message_slowmode)||0));db.prepare('UPDATE community_forum_settings SET guidelines=?,tags_json=?,require_tag=?,default_layout=?,hide_after_hours=?,default_reaction=?,post_slowmode=?,message_slowmode=? WHERE channel_id=?').run(guidelines,JSON.stringify(tags),requireTag,layout,hours,defaultReaction,postSlowmode,messageSlowmode,channel.id);notifyCommunity(channel.community_id,{type:'communities-updated',communityId:channel.community_id});res.status(204).end()})

app.patch('/api/channels/:id',requireUser,(req,res)=>{
  const channel=db.prepare('SELECT ch.*,c.owner_id FROM community_channels ch JOIN communities c ON c.id=ch.community_id WHERE ch.id=?').get(Number(req.params.id))
  if(!channel||!can(channel.community_id,req.user.id,'manageChannels',channel.id))return denyPermission(res,'manageChannels')
  const name=normalize(req.body.name??channel.name),topic=String(req.body.topic??channel.topic).trim().slice(0,1024),slowmode=Math.max(0,Math.min(21600,Number(req.body.slowmode??channel.slowmode)||0)),mature=Number(Boolean(req.body.mature??channel.mature)),announcement=channel.kind==='text'?Number(Boolean(req.body.announcement??channel.announcement)):0,categoryId=req.body.categoryId===undefined?channel.category_id:(Number(req.body.categoryId)||null),voiceUserLimit=Math.max(0,Math.min(99,Number(req.body.voiceUserLimit??channel.voice_user_limit)||0)),voiceBitrate=Math.max(32,Math.min(384,Number(req.body.voiceBitrate??channel.voice_bitrate)||96)),linkUrl=channel.kind==='link'?normalize(req.body.linkUrl??channel.link_url):channel.link_url
  if(!name||name.length>100)return res.status(400).json({error:'Enter a valid channel name.'})
  if(channel.kind==='link'&&!/^https?:\/\//i.test(linkUrl))return res.status(400).json({error:'Link channels require a valid http or https URL.'})
  if(categoryId&&!db.prepare('SELECT 1 FROM community_categories WHERE id=? AND community_id=?').get(categoryId,channel.community_id))return res.status(400).json({error:'Choose a category in this server.'})
  const communitySettings=JSON.parse(db.prepare('SELECT settings_json FROM communities WHERE id=?').get(channel.community_id)?.settings_json||'{}')
  if(announcement&&Number(communitySettings.rulesChannelId)===channel.id)return res.status(400).json({error:'Rules channels cannot be made into announcement channels.'})
  db.prepare('UPDATE community_channels SET name=?,topic=?,slowmode=?,mature=?,announcement=?,category_id=?,voice_user_limit=?,voice_bitrate=?,link_url=? WHERE id=?').run(name,topic,slowmode,mature,announcement,categoryId,voiceUserLimit,voiceBitrate,linkUrl,channel.id)
  auditCommunity(channel.community_id,req.user.id,'CHANNEL_UPDATE',name)
  notifyCommunity(channel.community_id,{type:'communities-updated',communityId:channel.community_id});res.status(204).end()
})

app.put('/api/communities/:id/channels/reorder',requireUser,(req,res)=>{
  const communityId=Number(req.params.id)
  if(!can(communityId,req.user.id,'manageChannels'))return denyPermission(res,'manageChannels')
  const orderedIds=Array.isArray(req.body.orderedIds)?req.body.orderedIds.map(Number).filter(Number.isFinite):[]
  const categoryId=Number(req.body.categoryId)||null
  if(categoryId&&!db.prepare('SELECT 1 FROM community_categories WHERE id=? AND community_id=?').get(categoryId,communityId))return res.status(400).json({error:'Choose a category in this server.'})
  const draggedId=Number(req.body.draggedId)
  const valid=db.prepare('SELECT id FROM community_channels WHERE community_id=?').all(communityId).map(row=>row.id)
  if(!draggedId||!valid.includes(draggedId)||orderedIds.some(id=>!valid.includes(id)))return res.status(400).json({error:'Invalid channel order.'})
  keepInnerPlaces(db,communityId,()=>{
    db.prepare('UPDATE community_channels SET category_id=? WHERE id=? AND community_id=?').run(categoryId,draggedId,communityId)
    const update=db.prepare('UPDATE community_channels SET position=? WHERE id=? AND community_id=?')
    orderedIds.forEach((id,index)=>update.run(index,id,communityId))
  })
  notifyCommunity(communityId,{type:'communities-updated',communityId});res.status(204).end()
})

app.post('/api/voice/move',requireUser,memberActions.moveVoice=(req,res)=>{
  const targetPeer=voicePeers.get(String(req.body.peerId||'')),targetChannel=db.prepare("SELECT id,community_id AS communityId,name FROM community_channels WHERE id=? AND kind='voice'").get(Number(req.body.channelId))
  if(!targetPeer||!targetChannel||targetPeer.communityId!==targetChannel.communityId)return res.status(404).json({error:'Voice member or channel not found.'})
  if(!can(targetChannel.communityId,req.user.id,'moveMembers',targetPeer.channelId)||!can(targetChannel.communityId,req.user.id,'moveMembers',targetChannel.id))return denyPermission(res,'moveMembers')
  // Moving someone else needs a higher role, and the member must be allowed to connect to the destination.
  if(targetPeer.userId!==req.user.id&&!mayManageMember(db.prepare('SELECT * FROM communities WHERE id=?').get(targetChannel.communityId),req.user.id,targetPeer.userId))return res.status(403).json({error:'You cannot move this member.'})
  if(!can(targetChannel.communityId,targetPeer.userId,'connect',targetChannel.id))return res.status(403).json({error:'That member cannot join this voice channel.'})
  if(targetPeer.socket.readyState!==1)return res.status(409).json({error:'That member is no longer connected.'})
  if(targetPeer.channelId===targetChannel.id)return res.status(204).end()
  const room=voiceRooms.get(targetChannel.id),limit=db.prepare('SELECT voice_user_limit AS value FROM community_channels WHERE id=?').get(targetChannel.id)?.value||0
  if(limit>0&&(room?.size||0)>=limit)return res.status(409).json({error:'That voice channel is full.'})
  targetPeer.socket.send(JSON.stringify({type:'voice-force-state',action:'move',channelId:targetChannel.id,channelName:targetChannel.name}))
  // The server takes the member out of the old room itself; the notice lets their client join the new one.
  leaveVoicePeer(targetPeer.socket);securityEvent('voice-evicted',{userId:targetPeer.userId,communityId:targetPeer.communityId,channelId:targetPeer.channelId,reason:'moved',actorId:req.user.id})
  res.status(204).end()
})

app.delete('/api/channels/:id',requireUser,(req,res)=>{
  const channel=db.prepare('SELECT ch.*,c.owner_id FROM community_channels ch JOIN communities c ON c.id=ch.community_id WHERE ch.id=?').get(Number(req.params.id))
  if(!channel||!can(channel.community_id,req.user.id,'manageChannels',channel.id))return denyPermission(res,'manageChannels')
  if(channel.kind==='text'&&db.prepare("SELECT COUNT(*) AS count FROM community_channels WHERE community_id=? AND kind='text'").get(channel.community_id).count<=1)return res.status(400).json({error:'A community must keep at least one text channel.'})
  db.prepare('DELETE FROM community_channels WHERE id=?').run(channel.id);evictVoice(channel.community_id,null,channel.id,'channel-deleted');auditCommunity(channel.community_id,req.user.id,'CHANNEL_DELETE',channel.name);notifyCommunity(channel.community_id,{type:'communities-updated',communityId:channel.community_id});res.status(204).end()
})

app.post('/api/channels/:id/icon',requireUser,(req,res)=>{
  if(!CHANNEL_ICONS_ENABLED)return res.status(404).json({error:'Custom channel icons are not available.'})
 const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id));
 if(!channel||!can(channel.community_id,req.user.id,'manageChannels',channel.id))return denyPermission(res,'manageChannels');
 communityIconUpload.single('icon')(req,res,async error=>{
  if(error||!req.file)return res.status(error?.code==='LIMIT_FILE_SIZE'?413:400).json({error:'Choose a PNG, JPG, WebP or GIF up to 3 MB.'});
  try{const image=await compressCommunityImage(req.file),iconUrl='/community-uploads/'+image.filename;db.prepare('UPDATE community_channels SET icon_url=? WHERE id=?').run(iconUrl,channel.id);if(channel.icon_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,channel.icon_url),{force:true},()=>{});notifyCommunity(channel.community_id,{type:'communities-updated',communityId:channel.community_id});res.json({iconUrl})}catch{fs.rm(req.file.path,{force:true},()=>{});res.status(400).json({error:'That image could not be processed.'})}
 });
});
app.delete('/api/channels/:id/icon',requireUser,(req,res)=>{
 const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id));if(!channel||!can(channel.community_id,req.user.id,'manageChannels',channel.id))return denyPermission(res,'manageChannels');db.prepare("UPDATE community_channels SET icon_url='' WHERE id=?").run(channel.id);if(channel.icon_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,channel.icon_url),{force:true},()=>{});notifyCommunity(channel.community_id,{type:'communities-updated',communityId:channel.community_id});res.json({iconUrl:''});
});

// Category permission overwrites. Channels that match their category follow every change to it; a channel with permissions of its own
// keeps them until someone presses "Sync now".
const truthyKeys=json=>Object.entries(typeof json==='string'?JSON.parse(json||'{}'):json||{}).filter(([,value])=>Boolean(value)).map(([key])=>key).sort()
const overwriteSignature=rows=>rows.map(row=>({id:String(row.id),allow:truthyKeys(row.allow),deny:truthyKeys(row.deny)})).filter(row=>row.allow.length||row.deny.length).sort((a,b)=>a.id.localeCompare(b.id)).map(row=>`${row.id}:${row.allow.join(',')}|${row.deny.join(',')}`).join(';')
const channelSyncState=channel=>{
  if(!channel?.category_id)return {category:null,synced:false}
  const category=db.prepare('SELECT id,name FROM community_categories WHERE id=? AND community_id=?').get(channel.category_id,channel.community_id)
  if(!category)return {category:null,synced:false}
  const channelRoles=overwriteSignature(db.prepare('SELECT role_id AS id,allow_json AS allow,deny_json AS deny FROM community_channel_overrides WHERE channel_id=?').all(channel.id))
  const categoryRoles=overwriteSignature(db.prepare('SELECT role_id AS id,allow_json AS allow,deny_json AS deny FROM community_category_overrides WHERE category_id=?').all(category.id))
  const channelMembers=overwriteSignature(db.prepare('SELECT user_id AS id,allow_json AS allow,deny_json AS deny FROM community_channel_member_overrides WHERE channel_id=?').all(channel.id))
  const categoryMembers=overwriteSignature(db.prepare('SELECT user_id AS id,allow_json AS allow,deny_json AS deny FROM community_category_member_overrides WHERE category_id=?').all(category.id))
  return {category:{id:category.id,name:category.name},synced:channelRoles===categoryRoles&&channelMembers===categoryMembers}
}

// Runs a write to a category's overwrites and copies the result to the channels that matched it before the write.
// Categories inside it that matched follow too, and so do their channels.
const categorySignature=id=>[['community_category_overrides','role_id'],['community_category_member_overrides','user_id']].map(([table,key])=>overwriteSignature(db.prepare(`SELECT ${key} AS id,allow_json AS allow,deny_json AS deny FROM ${table} WHERE category_id=?`).all(Number(id)))).join('|')
const keepChannelsSynced=(categoryId,write)=>db.transaction(()=>{
  const inner=db.prepare('SELECT id FROM community_categories WHERE parent_id=?').all(Number(categoryId)).map(row=>row.id).filter(id=>categorySignature(id)===categorySignature(categoryId))
  const synced=db.prepare('SELECT id,community_id,category_id FROM community_channels WHERE category_id=?').all(Number(categoryId)).filter(channel=>channelSyncState(channel).synced)
  const result=write()
  for(const channel of synced){
    db.prepare('DELETE FROM community_channel_overrides WHERE channel_id=?').run(channel.id)
    db.prepare('DELETE FROM community_channel_member_overrides WHERE channel_id=?').run(channel.id)
    syncChannelWithCategory(channel.id,channel.category_id)
  }
  for(const id of inner)keepChannelsSynced(id,()=>copyCategoryPermissions(db,Number(categoryId),id))
  return result
})()

app.get('/api/channels/:id/permission-sync',requireUser,(req,res)=>{
  const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id))
  // Overrides and the category of a channel are for the people who can edit them; membership alone used to be enough, also for channels
  // hidden from the member. The same check guards the two override lists below.
  if(!channel||!can(channel.community_id,req.user.id,'viewChannel',channel.id)||!can(channel.community_id,req.user.id,'manageChannels',channel.id)&&!can(channel.community_id,req.user.id,'manageRoles',channel.id))return res.status(404).json({error:'Channel not found.'})
  res.json(channelSyncState(channel))
})

app.post('/api/channels/:id/permission-sync',requireUser,(req,res)=>{
  const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id))
  if(!channel||!can(channel.community_id,req.user.id,'manageChannels',channel.id))return denyPermission(res,'manageChannels')
  if(!can(channel.community_id,req.user.id,'manageRoles',channel.id))return denyPermission(res,'manageRoles')
  if(!channel.category_id||!db.prepare('SELECT 1 FROM community_categories WHERE id=? AND community_id=?').get(channel.category_id,channel.community_id))return res.status(400).json({error:'This channel is not in a category.'})
  // Syncing replaces every override on the channel with the category's. Each entry that would change is checked like a direct edit:
  // the role must be below the caller, and the caller must hold every permission that is switched.
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(channel.community_id),same=(a,b)=>truthyKeys(a).join()===truthyKeys(b).join()
  const changes=(current,next)=>{const before=new Map(current.map(row=>[row.id,row])),after=new Map(next.map(row=>[row.id,row]));return [...new Set([...before.keys(),...after.keys()])].map(id=>({id,before:before.get(id)||{},after:after.get(id)||{}})).filter(item=>!same(item.before.allow,item.after.allow)||!same(item.before.deny,item.after.deny))}
  const mayChange=item=>mayChangePermissions(channel.community_id,req.user.id,overrideFlags(item.before.allow),overrideFlags(item.after.allow),channel.id)&&mayChangePermissions(channel.community_id,req.user.id,overrideFlags(item.before.deny),overrideFlags(item.after.deny),channel.id)
  for(const item of changes(db.prepare('SELECT role_id AS id,allow_json AS allow,deny_json AS deny FROM community_channel_overrides WHERE channel_id=?').all(channel.id),db.prepare('SELECT role_id AS id,allow_json AS allow,deny_json AS deny FROM community_category_overrides WHERE category_id=?').all(channel.category_id))){
    const role=db.prepare('SELECT * FROM community_roles WHERE id=? AND community_id=?').get(item.id,channel.community_id)
    if(role&&(!mayManageRole(channel.community_id,req.user.id,role)||!mayChange(item)))return res.status(403).json({error:'You cannot change these role permissions.'})
  }
  for(const item of changes(db.prepare('SELECT user_id AS id,allow_json AS allow,deny_json AS deny FROM community_channel_member_overrides WHERE channel_id=?').all(channel.id),db.prepare('SELECT user_id AS id,allow_json AS allow,deny_json AS deny FROM community_category_member_overrides WHERE category_id=?').all(channel.category_id))){
    const manageable=community.owner_id===req.user.id||item.id===req.user.id||!communityMembership(channel.community_id,item.id)||mayManageMember(community,req.user.id,item.id)
    if(!manageable||!mayChange(item))return res.status(403).json({error:'You cannot change these role permissions.'})
  }
  db.transaction(()=>{
    db.prepare('DELETE FROM community_channel_overrides WHERE channel_id=?').run(channel.id)
    db.prepare('DELETE FROM community_channel_member_overrides WHERE channel_id=?').run(channel.id)
    syncChannelWithCategory(channel.id,channel.category_id)
  })()
  auditCommunity(channel.community_id,req.user.id,'CHANNEL_PERMISSIONS_SYNC',channel.name)
  notifyCommunity(channel.community_id,{type:'communities-updated',communityId:channel.community_id})
  res.json(channelSyncState(channel))
})

registerMemberOverrides(app,{db,keepChannelsSynced,requireUser,can,denyPermission,communityMembership,mayManageMember,mayChangePermissions,cleanPermissions,overrideFlags,auditCommunity,notifyCommunity})

app.get('/api/categories/:id/overrides',requireUser,(req,res)=>{
  const category=db.prepare('SELECT * FROM community_categories WHERE id=?').get(Number(req.params.id))
  if(!category||!can(category.community_id,req.user.id,'manageChannels')&&!can(category.community_id,req.user.id,'manageRoles'))return res.status(404).json({error:'Category not found.'})
  const overrides=db.prepare('SELECT role_id AS roleId,allow_json AS allowJson,deny_json AS denyJson FROM community_category_overrides WHERE category_id=?').all(category.id).map(row=>({roleId:row.roleId,allow:JSON.parse(row.allowJson||'{}'),deny:JSON.parse(row.denyJson||'{}')}))
  res.json({overrides})
})

app.put('/api/categories/:id/overrides/:roleId',requireUser,(req,res)=>{
  const category=db.prepare('SELECT * FROM community_categories WHERE id=?').get(Number(req.params.id)),roleId=Number(req.params.roleId)
  if(!category||!can(category.community_id,req.user.id,'manageChannels'))return denyPermission(res,'manageChannels')
  const overrideRole=db.prepare('SELECT * FROM community_roles WHERE id=? AND community_id=?').get(roleId,category.community_id)
  if(!overrideRole)return res.status(400).json({error:'Choose a valid role.'})
  // Only known permission names with a literal true/false are stored: the escalation check below compares literal true, while channel
  // resolution accepts any truthy value, so an unvalidated entry such as {"manageMessages":1} would pass the check and still apply.
  const allow=cleanPermissions(req.body.allow),deny=cleanPermissions(req.body.deny)
  const previous=db.prepare('SELECT allow_json,deny_json FROM community_category_overrides WHERE category_id=? AND role_id=?').get(category.id,roleId)
  if(!can(category.community_id,req.user.id,'manageRoles')||!mayManageRole(category.community_id,req.user.id,overrideRole)||!mayChangePermissions(category.community_id,req.user.id,overrideFlags(previous?.allow_json),allow)||!mayChangePermissions(category.community_id,req.user.id,overrideFlags(previous?.deny_json),deny))return res.status(403).json({error:'You cannot change these role permissions.'})
  keepChannelsSynced(category.id,()=>db.prepare('INSERT INTO community_category_overrides(category_id,role_id,allow_json,deny_json) VALUES(?,?,?,?) ON CONFLICT(category_id,role_id) DO UPDATE SET allow_json=excluded.allow_json,deny_json=excluded.deny_json').run(category.id,roleId,JSON.stringify(allow),JSON.stringify(deny)))
  auditCommunity(category.community_id,req.user.id,'CATEGORY_PERMISSIONS_UPDATE',category.name,String(roleId))
  notifyCommunity(category.community_id,{type:'communities-updated',communityId:category.community_id})
  res.status(204).end()
})

app.get('/api/channels/:id/overrides',requireUser,(req,res)=>{
  const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id))
  if(!channel||!can(channel.community_id,req.user.id,'viewChannel',channel.id)||!can(channel.community_id,req.user.id,'manageChannels',channel.id)&&!can(channel.community_id,req.user.id,'manageRoles',channel.id))return res.status(404).json({error:'Channel not found.'})
  const overrides=db.prepare('SELECT role_id AS roleId,allow_json AS allowJson,deny_json AS denyJson FROM community_channel_overrides WHERE channel_id=?').all(channel.id).map(row=>({roleId:row.roleId,allow:JSON.parse(row.allowJson||'{}'),deny:JSON.parse(row.denyJson||'{}')}))
  res.json({overrides})
})

app.put('/api/channels/:id/overrides/:roleId',requireUser,(req,res)=>{
  const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id)),roleId=Number(req.params.roleId)
  if(!channel||!can(channel.community_id,req.user.id,'manageChannels',channel.id))return denyPermission(res,'manageChannels')
  if(!db.prepare('SELECT 1 FROM community_roles WHERE id=? AND community_id=?').get(roleId,channel.community_id))return res.status(400).json({error:'Choose a valid role.'})
  // Validated like the category route above: known permission names with a literal true/false only.
  const allow=cleanPermissions(req.body.allow),deny=cleanPermissions(req.body.deny)
  const overrideRole=db.prepare('SELECT * FROM community_roles WHERE id=?').get(roleId),previous=db.prepare('SELECT allow_json,deny_json FROM community_channel_overrides WHERE channel_id=? AND role_id=?').get(channel.id,roleId)
  if(!can(channel.community_id,req.user.id,'manageRoles',channel.id)||!mayManageRole(channel.community_id,req.user.id,overrideRole)||!mayChangePermissions(channel.community_id,req.user.id,overrideFlags(previous?.allow_json),allow,channel.id)||!mayChangePermissions(channel.community_id,req.user.id,overrideFlags(previous?.deny_json),deny,channel.id))return res.status(403).json({error:'You cannot change these role permissions.'})
  db.prepare('INSERT INTO community_channel_overrides(channel_id,role_id,allow_json,deny_json) VALUES(?,?,?,?) ON CONFLICT(channel_id,role_id) DO UPDATE SET allow_json=excluded.allow_json,deny_json=excluded.deny_json').run(channel.id,roleId,JSON.stringify(allow),JSON.stringify(deny))
  auditCommunity(channel.community_id,req.user.id,'CHANNEL_PERMISSIONS_UPDATE',channel.name,String(roleId));notifyCommunity(channel.community_id,{type:'communities-updated',communityId:channel.community_id});res.status(204).end()
})

app.post('/api/communities/:id/roles',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id)),name=normalize(req.body.name||'New role')
  if(!community||!can(community.id,req.user.id,'manageRoles'))return denyPermission(res,'manageRoles')
  if(!name||name.length>100||name.toLowerCase()==='@everyone')return res.status(400).json({error:'Choose a role name other than @everyone, up to 100 characters.'})
  if(community.owner_id!==req.user.id&&memberRank(community.id,req.user.id)<1)return res.status(403).json({error:'New roles must be below your highest role.'})
  // New roles start at the bottom, just above @everyone; every other role moves up one.
  const result=db.transaction(()=>{db.prepare("UPDATE community_roles SET position=position+1 WHERE community_id=? AND name<>'@everyone'").run(community.id);return db.prepare('INSERT INTO community_roles(community_id,name,color,permissions_json,position) VALUES(?,?,?,?,1)').run(community.id,name,'#ffffff','{}')})()
  auditCommunity(community.id,req.user.id,'ROLE_CREATE',name);notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});res.status(201).json({id:Number(result.lastInsertRowid)})
})

app.post('/api/communities/:id/roles/reorder',requireUser,(req,res)=>{
 const communityId=Number(req.params.id);
 if(!can(communityId,req.user.id,'manageRoles'))return denyPermission(res,'manageRoles');
 const roles=db.prepare("SELECT * FROM community_roles WHERE community_id=? AND name<>'@everyone' ORDER BY position DESC,id").all(communityId),ids=req.body.roleIds;
 if(!Array.isArray(ids)||ids.length!==roles.length||new Set(ids).size!==roles.length||ids.some(id=>!roles.some(role=>role.id===id)))return res.status(400).json({error:'Provide every server role exactly once, excluding @everyone.'});
 const owner=db.prepare('SELECT owner_id FROM communities WHERE id=?').get(communityId)?.owner_id===req.user.id,rank=memberRank(communityId,req.user.id);
 for(const role of roles){const position=ids.length-ids.indexOf(role.id);if(!owner&&position!==role.position&&(!mayManageRole(communityId,req.user.id,role)||position>=rank))return res.status(403).json({error:'Roles must stay below your highest role.'})}
 db.transaction(()=>{ids.forEach((id,index)=>db.prepare('UPDATE community_roles SET position=? WHERE id=?').run(ids.length-index,id));db.prepare("UPDATE community_roles SET position=0 WHERE community_id=? AND name='@everyone'").run(communityId)})();
 auditCommunity(communityId,req.user.id,'ROLE_REORDER','Roles',JSON.stringify(ids));notifyCommunity(communityId,{type:'communities-updated',communityId});res.status(204).end();
});

function prepareRoleEdit(role,userId,changes){
  const name=role.name==='@everyone'?'@everyone':normalize(changes.name??role.name)
  const color=role.name==='@everyone'?'':validRoleColour(changes.color)?changes.color:role.color
  const previous=cleanPermissions(JSON.parse(role.permissions_json||'{}'))
  const permissions=changes.permissions&&typeof changes.permissions==='object'?cleanPermissions(changes.permissions):previous
  if(!name||name.length>100||role.name!=='@everyone'&&name.toLowerCase()==='@everyone')return {status:400,error:'Choose a valid role name; @everyone is reserved.'}
  if(!mayManageRole(role.community_id,userId,role)||!mayChangePermissions(role.community_id,userId,previous,permissions))return {status:403,error:'You cannot edit this role or grant these permissions.'}
  // A picture is uploaded through /api/roles/:id/icon; here an icon can only be kept, cleared or set to an emoji.
  const icon=role.name==='@everyone'?'':changes.icon??role.icon
  if(icon!==''&&icon!==role.icon&&!validRoleEmoji(icon))return {status:400,error:'Choose one emoji or upload a picture for the role icon.'}
  return {id:role.id,name,color,icon,permissions,mentionable:Number(Boolean(changes.mentionable??role.mentionable)),hoisted:Number(Boolean(changes.hoisted??role.hoisted))}
}
function saveRoleEdits(communityId,userId,edits){
  const update=db.prepare('UPDATE community_roles SET name=?,color=?,permissions_json=?,mentionable=?,hoisted=?,icon=? WHERE id=?')
  db.transaction(()=>{
    for(const role of edits){
      update.run(role.name,role.color,JSON.stringify(role.permissions),role.mentionable,role.hoisted,role.icon,role.id)
      auditCommunity(communityId,userId,'ROLE_UPDATE',role.name)
    }
  })()
  purgeDiscardedUploads()
  notifyCommunity(communityId,{type:'communities-updated',communityId})
}
app.patch('/api/roles/:id',requireUser,(req,res)=>{
  const role=db.prepare('SELECT * FROM community_roles WHERE id=?').get(Number(req.params.id))
  if(!role||!can(role.community_id,req.user.id,'manageRoles'))return denyPermission(res,'manageRoles')
  const edit=prepareRoleEdit(role,req.user.id,req.body)
  if(edit.error)return res.status(edit.status).json({error:edit.error})
  saveRoleEdits(role.community_id,req.user.id,[edit])
  res.status(204).end()
})
app.patch('/api/communities/:id/roles',requireUser,(req,res)=>{
  const communityId=Number(req.params.id),userId=req.user.id
  if(!can(communityId,userId,'manageRoles'))return denyPermission(res,'manageRoles')
  const changes=req.body?.roles
  if(!Array.isArray(changes)||!changes.length||changes.length>250||changes.some(change=>!Number.isSafeInteger(change?.id)||change.id<1)||new Set(changes.map(change=>change.id)).size!==changes.length)return res.status(400).json({error:'Provide a list of distinct roles to save.'})
  const lookup=db.prepare('SELECT * FROM community_roles WHERE id=? AND community_id=?')
  const edits=[]
  for(const change of changes){
    const role=lookup.get(change.id,communityId)
    if(!role)return res.status(404).json({error:'One of the edited roles no longer exists.'})
    const edit=prepareRoleEdit(role,userId,change)
    if(edit.error)return res.status(edit.status).json({error:`${role.name}: ${edit.error}`})
    edits.push(edit)
  }
  saveRoleEdits(communityId,userId,edits)
  res.status(204).end()
})

app.post('/api/roles/:id/icon',requireUser,(req,res)=>{
  const editable=()=>{const role=db.prepare('SELECT * FROM community_roles WHERE id=?').get(Number(req.params.id));return role&&role.name!=='@everyone'&&can(role.community_id,req.user.id,'manageRoles')&&mayManageRole(role.community_id,req.user.id,role)?role:null}
  if(!editable())return denyPermission(res,'manageRoles')
  communityIconUpload.single('icon')(req,res,async error=>{
    if(error||!req.file)return res.status(error?.code==='LIMIT_FILE_SIZE'?413:400).json({error:'Choose a PNG, JPG, WebP or GIF up to 3 MB.'})
    const discard=file=>fs.rm(file,{force:true},()=>{}),filename='role-'+path.parse(req.file.filename).name+'.webp',target=path.join(communityUploadDir,filename)
    // Icons are shown at about 20 pixels, so a small still picture is enough.
    try{await sharp(await fs.promises.readFile(req.file.path)).rotate().resize(128,128,{fit:'inside',withoutEnlargement:true}).webp({quality:90}).toFile(target)}
    catch{discard(target);return res.status(400).json({error:'That image could not be processed.'})}
    finally{discard(req.file.path)}
    const role=editable();if(!role){discard(target);return denyPermission(res,'manageRoles')}
    const icon='/community-uploads/'+filename
    db.prepare('UPDATE community_roles SET icon=? WHERE id=?').run(icon,role.id);purgeDiscardedUploads()
    auditCommunity(role.community_id,req.user.id,'ROLE_UPDATE',role.name);notifyCommunity(role.community_id,{type:'communities-updated',communityId:role.community_id});res.json({icon})
  })
})

app.delete('/api/roles/:id',requireUser,(req,res)=>{
  const role=db.prepare('SELECT r.*,c.owner_id FROM community_roles r JOIN communities c ON c.id=r.community_id WHERE r.id=?').get(Number(req.params.id))
  if(!role||!can(role.community_id,req.user.id,'manageRoles')||role.name==='@everyone')return res.status(403).json({error:'This role cannot be deleted.'})
  if(!mayManageRole(role.community_id,req.user.id,role))return res.status(403).json({error:'You cannot delete a role at or above your highest role.'})
  // A bot's managed role can be deleted like any other role; detach it from the installation first (role_id has no ON DELETE action).
  db.transaction(()=>{try{db.prepare('UPDATE bot_installations SET role_id=NULL WHERE role_id=?').run(role.id)}catch{}db.prepare('DELETE FROM community_roles WHERE id=?').run(role.id)})();auditCommunity(role.community_id,req.user.id,'ROLE_DELETE',role.name);purgeDiscardedUploads();notifyCommunity(role.community_id,{type:'communities-updated',communityId:role.community_id});res.status(204).end()
})

app.get('/api/communities/:id/members/:userId/edit-options',requireUser,(req,res)=>{
  const communityId=Number(req.params.id),targetId=Number(req.params.userId),community=db.prepare('SELECT * FROM communities WHERE id=?').get(communityId);
  if(!community||!communityMembership(communityId,req.user.id)||!communityMembership(communityId,targetId))return res.status(404).json({error:'Member not found.'});
  const self=targetId===req.user.id,hierarchy=mayManageMember(community,req.user.id,targetId),mayRoles=(hierarchy||req.user.id===community.owner_id)&&can(communityId,req.user.id,'manageRoles'),mayNickname=(self?can(communityId,req.user.id,'changeNickname'):hierarchy&&targetId!==community.owner_id&&can(communityId,req.user.id,'manageNicknames'));
  const mayTimeout=!self&&hierarchy&&targetId!==community.owner_id&&can(communityId,req.user.id,'moderateMembers')&&!communityPermissions(communityId,targetId)?.administrator;
  if(!mayRoles&&!mayNickname&&!mayTimeout)return res.status(403).json({error:'You cannot edit this member.'});
  // A bot's own role is left out while the bot has it (it can't be removed), and offered again if the bot lost it earlier.
  const ownRole=botOwnRole(db,communityId,targetId),heldOwnRole=ownRole&&db.prepare('SELECT 1 FROM community_member_roles WHERE community_id=? AND user_id=? AND role_id=?').get(communityId,targetId,ownRole)?ownRole:null;
  const roles=mayRoles?db.prepare("SELECT * FROM community_roles WHERE community_id=? AND name<>'@everyone' ORDER BY position DESC,id").all(communityId).filter(role=>role.id!==heldOwnRole&&mayManageRole(communityId,req.user.id,role)&&mayChangePermissions(communityId,req.user.id,{},JSON.parse(role.permissions_json||'{}'))).map(role=>({id:role.id,name:role.name,color:role.color})):[];
  const roleIds=db.prepare('SELECT role_id FROM community_member_roles WHERE community_id=? AND user_id=?').all(communityId,targetId).map(row=>row.role_id),preference=db.prepare('SELECT nickname FROM community_user_preferences WHERE community_id=? AND user_id=?').get(communityId,targetId);
  res.json({mayRoles:Boolean(mayRoles),mayNickname:Boolean(mayNickname),mayTimeout:Boolean(mayTimeout),timeoutUntil:mayTimeout?activeCommunityTimeout(communityId,targetId):'',roles,roleIds,nickname:preference?.nickname||''});
})

app.patch('/api/communities/:id/members/:userId',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id)),userId=Number(req.params.userId)
  if(!community||!can(community.id,req.user.id,'manageRoles'))return denyPermission(res,'manageRoles')
  const roleIds=Array.isArray(req.body.roleIds)?req.body.roleIds.map(Number):[]
  if(!mayManageMember(community,req.user.id,userId)&&!(req.user.id===community.owner_id&&communityMembership(community.id,userId)))return res.status(403).json({error:'You cannot manage this member.'})
  const currentRoleIds=db.prepare('SELECT role_id FROM community_member_roles WHERE community_id=? AND user_id=?').all(community.id,userId).map(row=>row.role_id)
  const ownRole=botOwnRole(db,community.id,userId)
  if(ownRole&&currentRoleIds.includes(ownRole)&&!roleIds.includes(ownRole))return res.status(400).json({error:BOT_OWN_ROLE_ERROR})
  for(const roleId of new Set([...currentRoleIds,...roleIds])){
    const role=db.prepare('SELECT * FROM community_roles WHERE id=? AND community_id=?').get(roleId,community.id)
    if(!role)return res.status(400).json({error:'Choose valid roles from this community.'})
    if(role.name==='@everyone'||currentRoleIds.includes(roleId)===roleIds.includes(roleId))continue
    if(!mayManageRole(community.id,req.user.id,role)||!mayChangePermissions(community.id,req.user.id,{},JSON.parse(role.permissions_json||'{}')))return res.status(403).json({error:'You cannot assign or remove this role.'})
  }
  db.transaction(()=>{db.prepare('DELETE FROM community_member_roles WHERE community_id=? AND user_id=?').run(community.id,userId);const insert=db.prepare('INSERT OR IGNORE INTO community_member_roles(community_id,user_id,role_id) SELECT ?,?,id FROM community_roles WHERE id=? AND community_id=?');const everyone=db.prepare("SELECT id FROM community_roles WHERE community_id=? AND name='@everyone' ORDER BY id LIMIT 1").get(community.id);for(const roleId of new Set([everyone?.id,...roleIds].filter(Boolean)))insert.run(community.id,userId,roleId,community.id)})()
  auditCommunity(community.id,req.user.id,'MEMBER_ROLES_UPDATE',String(userId));notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});res.status(204).end()
})

app.patch('/api/communities/:id/members/:userId/nickname',requireUser,(req,res)=>{
  const communityId=Number(req.params.id),userId=Number(req.params.userId),community=db.prepare('SELECT * FROM communities WHERE id=?').get(communityId)
  if(!community)return res.status(404).json({error:'Community not found.'})
  const self=userId===req.user.id,allowed=self?can(communityId,req.user.id,'changeNickname'):can(communityId,req.user.id,'manageNicknames')
  if(!allowed)return denyPermission(res,self?'changeNickname':'manageNicknames')
  if(userId===community.owner_id&&!self)return res.status(403).json({error:"The owner's nickname cannot be changed by another member."})
  if(!communityMembership(communityId,userId)||!self&&!mayManageMember(community,req.user.id,userId))return res.status(403).json({error:'You cannot change this member’s nickname.'})
  const nickname=String(req.body.nickname||'').trim().slice(0,32),current=db.prepare('SELECT settings_json,bio FROM community_user_preferences WHERE community_id=? AND user_id=?').get(communityId,userId)
  if(nickname&&blockedCommunityName(nickname))return res.status(400).json({error:'That community profile name contains language that is not allowed.'})
  db.prepare('INSERT INTO community_user_preferences(community_id,user_id,settings_json,nickname,bio) VALUES(?,?,?,?,?) ON CONFLICT(community_id,user_id) DO UPDATE SET nickname=excluded.nickname').run(communityId,userId,current?.settings_json||'{}',nickname,current?.bio||'')
  notifyCommunity(communityId,{type:'communities-updated',communityId});res.json({nickname})
})

seen||=trackLastSeen(db);
registerPrune({app,db,requireUser,can,denyPermission,denyModeration2fa,mayManageMember,removeMember:removeCommunityMember,disconnectVoice:disconnectCommunityVoice,auditCommunity,notifyCommunity,notifyUsers});
app.delete('/api/communities/:id/members/:userId',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id)),userId=Number(req.params.userId)
  if(!community||!can(community.id,req.user.id,'kickMembers'))return denyPermission(res,'kickMembers')
  if(userId===community.owner_id)return res.status(400).json({error:'The community owner cannot be removed.'})
  if(!mayManageMember(community,req.user.id,userId))return res.status(403).json({error:'You cannot remove this member.'})
  if(denyModeration2fa(req,res,community.id))return
  db.transaction(()=>{db.prepare('INSERT OR REPLACE INTO community_member_kicks(community_id,user_id) VALUES(?,?)').run(community.id,userId);removeCommunityMember(community.id,userId)})();disconnectCommunityVoice(community.id,userId);auditCommunity(community.id,req.user.id,'MEMBER_KICK',String(userId));notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});notifyUsers([userId],{type:'communities-updated',communityId:community.id});res.status(204).end()
})

// Members with Create Invites see and revoke their own invites; everyone else's need Manage Community.
app.get('/api/communities/:id/invites',requireUser,(req,res)=>{
  const communityId=Number(req.params.id),manager=can(communityId,req.user.id,'manageCommunity')
  if(!manager&&!can(communityId,req.user.id,'createInvites'))return denyPermission(res,'createInvites')
  const invites=db.prepare("SELECT i.id,i.code,i.max_uses AS maxUses,i.uses,i.expires_at AS expiresAt,i.temporary,i.created_at AS createdAt,i.channel_id AS channelId,c.name AS channelName,u.display_name AS inviterName,u.avatar_url AS inviterAvatar FROM community_invites i LEFT JOIN community_channels c ON c.id=i.channel_id LEFT JOIN users u ON u.id=i.creator_id WHERE i.community_id=? AND (?=1 OR i.creator_id=?) AND (i.expires_at='' OR i.expires_at>?) AND (i.max_uses=0 OR i.uses<i.max_uses) ORDER BY i.id DESC").all(communityId,Number(manager),req.user.id,new Date().toISOString()).map(invite=>({...invite,temporary:Boolean(invite.temporary)}))
  // Managers also see the community's permanent code as the last row, so it can be copied and, with the row's revoke button, replaced.
  const permanent=manager?db.prepare('SELECT c.invite_code AS code,c.created_at AS createdAt,u.display_name AS inviterName,u.avatar_url AS inviterAvatar FROM communities c LEFT JOIN users u ON u.id=c.owner_id WHERE c.id=?').get(communityId):null
  if(permanent)invites.push({id:`permanent-${permanent.code}`,code:permanent.code,maxUses:0,uses:0,expiresAt:'',temporary:false,createdAt:permanent.createdAt,channelName:null,inviterName:permanent.inviterName,inviterAvatar:permanent.inviterAvatar,permanent:true})
  res.json({invites})
})

app.delete('/api/communities/:id/invites/:inviteId',requireUser,(req,res)=>{
  const communityId=Number(req.params.id),manager=can(communityId,req.user.id,'manageCommunity')
  if(!manager&&!communityMembership(communityId,req.user.id))return denyPermission(res,'createInvites')
  // "Revoking" the permanent row replaces the code.
  if(String(req.params.inviteId).startsWith('permanent-')){if(!manager)return denyPermission(res,'manageCommunity');if(db.prepare('SELECT 1 FROM communities WHERE id=? AND invite_code=?').get(communityId,String(req.params.inviteId).slice(10)))resetCommunityInviteCode(communityId,req.user.id);return res.status(204).end()}
  const invite=db.prepare('SELECT id,creator_id AS creatorId FROM community_invites WHERE id=? AND community_id=?').get(Number(req.params.inviteId),communityId)
  if(invite&&!manager&&invite.creatorId!==req.user.id)return denyPermission(res,'manageCommunity')
  if(invite){db.prepare('DELETE FROM community_invites WHERE id=?').run(invite.id);auditCommunity(communityId,req.user.id,'INVITE_REVOKE',String(invite.id))}
  res.status(204).end()
})

app.put('/api/communities/:id/invites-paused',requireUser,(req,res)=>{
  const communityId=Number(req.params.id);if(!can(communityId,req.user.id,'manageCommunity'))return denyPermission(res,'manageCommunity')
  if(typeof req.body?.paused!=='boolean')return res.status(400).json({error:'Choose whether invites are paused.'})
  const paused=req.body.paused,row=db.prepare('SELECT * FROM communities WHERE id=?').get(communityId)
  if(invitesPaused(row)!==paused){
    const settings=JSON.parse(row.settings_json||'{}');if(paused)settings.invitesPaused=true;else delete settings.invitesPaused
    db.prepare('UPDATE communities SET settings_json=? WHERE id=?').run(JSON.stringify(settings),communityId)
    auditCommunity(communityId,req.user.id,paused?'INVITES_PAUSE':'INVITES_RESUME',row.name);notifyCommunity(communityId,{type:'communities-updated',communityId})
  }
  res.json({paused})
})

// Replaces the community's permanent invite code (the one it was created with) for managers who never use the invites page.
app.post('/api/communities/:id/invite-code/reset',requireUser,(req,res)=>{
  const communityId=Number(req.params.id);if(!can(communityId,req.user.id,'manageCommunity'))return denyPermission(res,'manageCommunity')
  res.json({inviteCode:resetCommunityInviteCode(communityId,req.user.id)})
})

app.get('/api/communities/:id/bans',requireUser,(req,res)=>{
  const community=ownedCommunity(req.params.id,req.user.id);if(!community)return res.status(403).json({error:'Only the owner can view bans.'})
  const bans=db.prepare('SELECT b.user_id AS userId,b.reason,b.created_at AS createdAt,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl FROM community_bans b JOIN users u ON u.id=b.user_id WHERE b.community_id=? ORDER BY b.created_at DESC').all(community.id);res.json({bans})
})

app.post('/api/communities/:id/bans',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id)),target=db.prepare('SELECT id,username FROM users WHERE username=? COLLATE NOCASE').get(normalize(req.body.username))
  if(!community||!can(community.id,req.user.id,'banMembers'))return denyPermission(res,'banMembers')
  if(!target||target.id===req.user.id)return res.status(400).json({error:'Choose a valid member.'})
  // Someone who is not (or no longer) a member can be banned too, so leaving right after misbehaving does not avoid the ban.
  // The role hierarchy only applies to members; the owner can never be banned.
  const outsider=target.id!==community.owner_id&&!communityMembership(community.id,target.id)
  if(!outsider&&!mayManageMember(community,req.user.id,target.id))return res.status(403).json({error:'You cannot ban this member.'})
  if(denyModeration2fa(req,res,community.id))return
  const history=String(req.body.deleteMessageHistory||'none'),cutoffs={hour:60*60*1000,day:24*60*60*1000,week:7*24*60*60*1000}
  db.transaction(()=>{db.prepare('INSERT OR REPLACE INTO community_bans(community_id,user_id,moderator_id,reason) VALUES(?,?,?,?)').run(community.id,target.id,req.user.id,String(req.body.reason||'').slice(0,300));if(cutoffs[history])db.prepare('DELETE FROM community_messages WHERE user_id=? AND channel_id IN (SELECT id FROM community_channels WHERE community_id=?) AND created_at>=?').run(target.id,community.id,new Date(Date.now()-cutoffs[history]).toISOString());removeCommunityMember(community.id,target.id)})();disconnectCommunityVoice(community.id,target.id);auditCommunity(community.id,req.user.id,'MEMBER_BAN',target.username,String(req.body.reason||''));notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});notifyUsers([target.id],{type:'communities-updated',communityId:community.id});res.status(201).json({ok:true})
})

app.delete('/api/communities/:id/bans/:userId',requireUser,(req,res)=>{
  const community=ownedCommunity(req.params.id,req.user.id);if(!community)return res.status(403).json({error:'Only the owner can remove bans.'})
  if(denyModeration2fa(req,res,community.id))return
  db.prepare('DELETE FROM community_bans WHERE community_id=? AND user_id=?').run(community.id,Number(req.params.userId));auditCommunity(community.id,req.user.id,'MEMBER_UNBAN',String(req.params.userId));res.status(204).end()
})

app.get('/api/communities/:id/expressions',requireUser,(req,res)=>{
  if(!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(Number(req.params.id),req.user.id))return res.status(403).json({error:'Not a member.'})
  res.json({expressions:db.prepare('SELECT id,kind,name,image_url AS imageUrl,created_at AS createdAt FROM community_expressions WHERE community_id=? ORDER BY id DESC').all(Number(req.params.id))})
})

function hydrateMessageEmojis(req,res,next){
 const json=res.json.bind(res);res.json=payload=>{if(Array.isArray(payload?.messages)){const resolved=new Map();const lookup=db.prepare("SELECT e.id,e.name,e.image_url AS imageUrl,e.community_id AS communityId,c.name AS communityName,c.icon_url AS communityIcon,c.verified AS communityVerified,c.settings_json AS communitySettingsJson FROM community_expressions e JOIN communities c ON c.id=e.community_id WHERE e.community_id=? AND e.name=? AND e.kind='emoji'");payload={...payload,messages:payload.messages.map(message=>{const tokens=[String(message.content||''),String(message.replyContent||''),...(message.reactions||[]).map(item=>item.emoji)].join(' ');const emojis=[];for(const match of tokens.matchAll(/:(\d+)_([a-z0-9_]+):/gi)){const key=match[0];if(!resolved.has(key))resolved.set(key,lookup.get(Number(match[1]),match[2])||null);const emoji=resolved.get(key);if(emoji&&!emojis.some(item=>item.id===emoji.id)){const member=Boolean(communityMembership(emoji.communityId,req.user.id));let discoverable=false;try{discoverable=Boolean(JSON.parse(emoji.communitySettingsJson||'{}').discoverable)}catch{}/* Private communities: hide their name and icon from non-members. */emojis.push(member||discoverable?{...emoji,communitySettingsJson:undefined,communityVerified:Boolean(emoji.communityVerified),communityDiscoverable:discoverable,communityMember:member,canUse:member}:{id:emoji.id,name:emoji.name,imageUrl:emoji.imageUrl,communityId:emoji.communityId,communityName:'',communityIcon:'',communityVerified:false,communityDiscoverable:false,communityMember:false,communityPrivate:true,canUse:false})}}return {...message,customEmojis:emojis}})}}return json(payload)};next();
}
function validateSentEmojis(req,res,next){
 // Lower-cased because routing ignores case: /API/channels/… must not skip the external-emoji check.
 const path=String(req.path||'').toLowerCase();const target=path.startsWith('/api/channels/')?db.prepare('SELECT id,community_id AS communityId FROM community_channels WHERE id=?').get(Number(req.params.id)):path.startsWith('/api/community-messages/')?db.prepare('SELECT ch.id,ch.community_id AS communityId FROM community_messages m JOIN community_channels ch ON ch.id=m.channel_id WHERE m.id=?').get(Number(req.params.id)):null;
 const text=[req.body?.content,req.body?.caption,req.body?.emoji].filter(Boolean).join(' ');for(const match of text.matchAll(/:(\d+)_([a-z0-9_]+):/gi)){const communityId=Number(match[1]);if(target&&communityId!==target.communityId&&!can(target.communityId,req.user.id,'useExternalEmoji',target.id))return res.status(403).json({error:'External emojis are not allowed in this channel.'});if(!communityMembership(communityId,req.user.id)||!db.prepare("SELECT 1 FROM community_expressions WHERE community_id=? AND name=? AND kind='emoji'").get(communityId,match[2]))return res.status(403).json({error:'You do not have access to send that custom emoji.'})}next();
}
app.post(['/api/dms/:id/messages','/api/dms/:id/messages/gif','/api/channels/:id/messages','/api/channels/:id/messages/gif','/api/dm-messages/:id/reactions','/api/community-messages/:id/reactions'],requireUser,validateSentEmojis);
app.patch(['/api/dm-messages/:id','/api/community-messages/:id'],requireUser,validateSentEmojis);
// As in servers, anyone in the chat can join in with (or take back) a reaction that is already on the message, even with an
// emoji from a server they are not in. The route below checks they belong to the conversation.
app.put('/api/dm-messages/:id/reactions',requireUser,(req,res,next)=>db.prepare('SELECT 1 FROM direct_message_reactions WHERE message_id=? AND emoji=?').get(Number(req.params.id),String(req.body?.emoji||'').trim())?next():validateSentEmojis(req,res,next));

app.get('/api/communities/:id/emoji-picker',requireUser,(req,res)=>{
  const communityId=Number(req.params.id)
  if(!communityMembership(communityId,req.user.id))return res.status(403).json({error:'Not a member.'})
  const allowExternal=can(communityId,req.user.id,'useExternalEmoji')
  const rows=db.prepare(`SELECT e.id,e.name,e.image_url AS imageUrl,e.community_id AS communityId,c.name AS communityName,c.icon_url AS communityIcon,c.verified AS communityVerified,c.settings_json AS communitySettingsJson FROM community_expressions e JOIN communities c ON c.id=e.community_id JOIN community_members m ON m.community_id=e.community_id AND m.user_id=? WHERE e.kind='emoji' AND (e.community_id=? OR ?=1) ORDER BY CASE WHEN e.community_id=? THEN 0 ELSE 1 END,c.name COLLATE NOCASE,e.name COLLATE NOCASE`).all(req.user.id,communityId,Number(allowExternal),communityId).map(emoji=>({...emoji,communityVerified:Boolean(emoji.communityVerified),communityDiscoverable:Boolean(JSON.parse(emoji.communitySettingsJson||'{}').discoverable),communitySettingsJson:undefined}))
  const groups=[];for(const emoji of rows){let group=groups.find(item=>item.communityId===emoji.communityId);if(!group){group={communityId:emoji.communityId,communityName:emoji.communityName,communityIcon:emoji.communityIcon,communityVerified:emoji.communityVerified,communityDiscoverable:emoji.communityDiscoverable,emojis:[]};groups.push(group)}group.emojis.push(emoji)}
  res.json({groups,allowExternal})
})

app.get('/api/status-emoji/:communityId/:name',requireUser,(req,res)=>{
  const communityId=Number(req.params.communityId),name=String(req.params.name)
  if(!Number.isSafeInteger(communityId)||communityId<=0||!/^\w{1,100}$/.test(name))return res.status(400).json({error:'Invalid emoji.'})
  const token=`:${communityId}_${name}:`
  const emoji=db.prepare("SELECT e.image_url AS imageUrl,e.name FROM community_expressions e WHERE e.community_id=? AND e.name=? AND e.kind='emoji' AND EXISTS(SELECT 1 FROM users WHERE instr(custom_status,?)>0)").get(communityId,name,token)
  if(!emoji)return res.status(404).json({error:'Status emoji unavailable.'})
  res.json(emoji)
})

// Resolve custom emoji shortcodes (":<communityId>_<name>:") for places like profile bios, where the viewer
// may not share the emoji's server. Only the emoji's name and image are returned.
app.get('/api/custom-emojis/lookup',requireUser,(req,res)=>{
  const keys=[...new Set(String(req.query.keys||'').split(',').map(key=>key.trim().toLowerCase()).filter(Boolean))].slice(0,50)
  const find=db.prepare("SELECT e.id,e.name,e.image_url AS imageUrl,e.community_id AS communityId,c.name AS communityName,c.icon_url AS communityIcon,c.verified AS communityVerified,c.settings_json AS communitySettingsJson FROM community_expressions e JOIN communities c ON c.id=e.community_id WHERE e.kind='emoji' AND e.community_id=? AND LOWER(e.name)=?")
  const emojis=[]
  const memberOf=db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?')
  // A private community (not discoverable, viewer not a member) only reveals the emoji itself, never its name or icon.
  for(const key of keys){const match=key.match(/^:(\d+)_([a-z0-9_]+):$/);if(!match)continue;const emoji=find.get(Number(match[1]),match[2]);if(emoji){let settings={};try{settings=JSON.parse(emoji.communitySettingsJson||'{}')}catch{}const member=Boolean(memberOf.get(emoji.communityId,req.user.id)),discoverable=Boolean(settings.discoverable);emojis.push(member||discoverable?{...emoji,communityVerified:Boolean(emoji.communityVerified),communityDiscoverable:discoverable,communityMember:member,communitySettingsJson:undefined}:{id:emoji.id,name:emoji.name,imageUrl:emoji.imageUrl,communityId:emoji.communityId,communityName:'',communityIcon:'',communityVerified:false,communityDiscoverable:false,communityMember:false,communityPrivate:true})}}
  res.set('Cache-Control','private, max-age=300').json({emojis})
})
app.get('/api/emoji-picker',requireUser,(req,res)=>{
  const rows=db.prepare(`SELECT e.id,e.name,e.image_url AS imageUrl,e.community_id AS communityId,c.name AS communityName,c.icon_url AS communityIcon,c.verified AS communityVerified,c.settings_json AS communitySettingsJson FROM community_expressions e JOIN communities c ON c.id=e.community_id JOIN community_members m ON m.community_id=e.community_id AND m.user_id=? WHERE e.kind='emoji' ORDER BY c.name COLLATE NOCASE,e.name COLLATE NOCASE`).all(req.user.id).map(emoji=>({...emoji,communityVerified:Boolean(emoji.communityVerified),communityDiscoverable:Boolean(JSON.parse(emoji.communitySettingsJson||'{}').discoverable),communitySettingsJson:undefined}))
  const groups=[];for(const emoji of rows){let group=groups.find(item=>item.communityId===emoji.communityId);if(!group){group={communityId:emoji.communityId,communityName:emoji.communityName,communityIcon:emoji.communityIcon,communityVerified:emoji.communityVerified,communityDiscoverable:emoji.communityDiscoverable,emojis:[]};groups.push(group)}group.emojis.push(emoji)}
  res.json({groups})
})

memberActions.saveExpression=async(req,res,error)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id)),kind=req.body?.kind==='sticker'?'sticker':'emoji',limit=kind==='sticker'?STICKER_LIMIT:75,name=normalize(req.body?.name).toLowerCase().replace(/[^a-z0-9_]/g,'_')
  // Same 2-32 character rule as renaming an emoji.
  if(name.length>32){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'Use 2–32 letters, numbers or underscores.'})}
  if(!community||!can(community.id,req.user.id,'manageExpressions')){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return denyPermission(res,'manageExpressions')}
  if(error?.code==='LIMIT_FILE_SIZE')return res.status(413).json({error:'Expression images must be 1 MB or smaller.'})
  if(error||!req.file||name.length<2)return res.status(400).json({error:'Choose an image and a valid '+kind+' name.'})
  const emojiLimit=()=>{fs.rm(req.file.path,{force:true},()=>{});return res.status(409).json({code:'EMOJI_LIMIT',error:`This community already has the maximum of ${limit} ${kind==='sticker'?'stickers':'custom emojis'}.`})}
  if(db.prepare("SELECT COUNT(*) AS count FROM community_expressions WHERE community_id=? AND kind=?").get(community.id,kind).count>=limit)return emojiLimit();
  let compressed;try{compressed=await compressCommunityImage(req.file,{emoji:true})}catch{fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'That image could not be processed.'})}
  // Sticker messages are recognised by their file name (src/stickers.js).
  if(kind==='sticker')try{const filename=stickerFileName(name,crypto.randomBytes(8).toString('hex'),path.extname(compressed.filename).toLowerCase()),target=path.join(communityUploadDir,filename);await fs.promises.rename(compressed.path,target);Object.assign(compressed,{filename,path:target});Object.assign(req.file,{path:target})}catch{fs.rm(compressed.path,{force:true},()=>{});return res.status(500).json({error:'That image could not be saved. Please try again.'})}
  const imageUrl=`/community-uploads/${compressed.filename}`
  try{
    const result=db.prepare(`INSERT INTO community_expressions(community_id,creator_id,kind,name,image_url)
      SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM community_expressions WHERE community_id=? AND kind=?)<?`)
      .run(community.id,req.user.id,kind,name,imageUrl,community.id,kind,limit);
    if(!result.changes)return emojiLimit();
    auditCommunity(community.id,req.user.id,'EXPRESSION_CREATE',name,kind);
    res.status(201).json({id:Number(result.lastInsertRowid),kind,name,imageUrl});
  }catch(error){fs.rm(req.file.path,{force:true},()=>{});res.status(409).json({error:`${kind==='sticker'?'A sticker':'An emoji'} with that name already exists.`})}
}
app.post('/api/communities/:id/expressions',requireUser,(req,res)=>expressionUpload.single('image')(req,res,error=>memberActions.saveExpression(req,res,error)))

app.patch('/api/communities/:id/expressions/:expressionId',requireUser,memberActions.renameExpression=(req,res)=>{
 const communityId=Number(req.params.id);if(!can(communityId,req.user.id,'manageExpressions'))return denyPermission(res,'manageExpressions');
 const expression=db.prepare('SELECT * FROM community_expressions WHERE id=? AND community_id=?').get(Number(req.params.expressionId),communityId);
 if(!expression)return res.status(404).json({error:'That is no longer available.'});
 const name=String(req.body.name||'').trim().toLowerCase();if(!/^[a-z0-9_]{2,32}$/.test(name))return res.status(400).json({error:'Use 2–32 letters, numbers or underscores.'});
 if(db.prepare('SELECT id FROM community_expressions WHERE community_id=? AND kind=? AND name=? AND id<>?').get(communityId,expression.kind,name,expression.id))return res.status(409).json({error:`${expression.kind==='sticker'?'A sticker':'An emoji'} with that name already exists.`});
 db.prepare('UPDATE community_expressions SET name=? WHERE id=?').run(name,expression.id);auditCommunity(communityId,req.user.id,'EXPRESSION_RENAME',name,expression.name);notifyCommunity(communityId,{type:'communities-updated',communityId});res.json({name});
});

app.delete('/api/communities/:id/expressions/:expressionId',requireUser,memberActions.deleteExpression=(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id));if(!community||!can(community.id,req.user.id,'manageExpressions'))return denyPermission(res,'manageExpressions')
  const expression=db.prepare('SELECT * FROM community_expressions WHERE id=? AND community_id=?').get(Number(req.params.expressionId),community.id);db.prepare('DELETE FROM community_expressions WHERE id=? AND community_id=?').run(Number(req.params.expressionId),community.id);/* Messages that already used a sticker keep its picture. */if(expression?.image_url)removeUnreferencedMedia(expression.image_url);res.status(204).end()
})

// Webhooks: each posts as its own bot account (never as a member), only into text-type channels the
// creator can post in, through automod, with permission-checked mass mentions and a per-webhook rate limit.
try{db.exec('ALTER TABLE community_webhooks ADD COLUMN user_id INTEGER REFERENCES users(id)')}catch{}
try{db.exec('ALTER TABLE community_webhooks ADD COLUMN creator_id INTEGER REFERENCES users(id) ON DELETE SET NULL')}catch{}
try{db.exec("ALTER TABLE community_webhooks ADD COLUMN avatar_url TEXT NOT NULL DEFAULT ''")}catch{}
// Internal webhook handles never reserve a human username. Public payloads use display_name.
db.prepare("UPDATE users SET username='_webhook_'||public_id WHERE email LIKE 'webhook-%@webhooks.mooted.invalid'").run();
for(const hook of db.prepare("SELECT id,avatar_url FROM users WHERE email LIKE 'webhook-%@webhooks.mooted.invalid' AND avatar_url LIKE '/community-uploads/%'").all()){
  try{await refreshAvatarAccent(db,hook.id,storedMediaPath(communityUploadDir,hook.avatar_url))}catch{}
}
const WEBHOOK_CHANNEL_KINDS=['text','rules','announcement'],MAX_WEBHOOKS_PER_COMMUNITY=15,WEBHOOK_MESSAGES_PER_MINUTE=30
const webhookUrl=token=>`${siteOrigin}/api/webhooks/${token}`
const webhookTarget=(communityId,userId,channelId)=>{const channel=db.prepare(`SELECT id FROM community_channels WHERE id=? AND community_id=? AND kind IN (${WEBHOOK_CHANNEL_KINDS.map(()=>'?').join(',')})`).get(Number(channelId),communityId,...WEBHOOK_CHANNEL_KINDS);return channel&&can(communityId,userId,'viewChannel',channel.id)&&can(communityId,userId,'sendMessages',channel.id)?channel:null}
const visibleWebhooks=(communityId,userId,channelId=null)=>db.prepare(`SELECT w.id,w.name,w.channel_id AS channelId,w.token,w.created_at AS createdAt,w.avatar_url AS avatarUrl,u.display_name AS creatorName FROM community_webhooks w LEFT JOIN users u ON u.id=w.creator_id WHERE w.community_id=?${channelId?' AND w.channel_id=?':''} ORDER BY w.id DESC`).all(...(channelId?[communityId,channelId]:[communityId])).filter(hook=>can(communityId,userId,'viewChannel',hook.channelId)).map(hook=>({...hook,url:webhookUrl(hook.token)}))
const webhookUser=webhook=>{
  if(webhook.user_id&&db.prepare('SELECT 1 FROM users WHERE id=? AND is_bot=1').get(webhook.user_id))return webhook.user_id
  const id=Number(db.prepare('INSERT INTO users(email,username,display_name,password_hash,birthday,public_id,is_bot,avatar_url,settings_json) VALUES(?,?,?,?,?,?,1,?,?)').run(`webhook-${webhook.id}-${crypto.randomBytes(6).toString('hex')}@webhooks.mooted.invalid`,'_webhook_'+crypto.randomBytes(10).toString('hex'),webhook.name,'!webhook-account-no-interactive-login!','2000-01-01',uniquePublicId('users'),'','{}').lastInsertRowid)
  db.prepare('UPDATE community_webhooks SET user_id=? WHERE id=?').run(id,webhook.id);if(webhook.avatar_url)db.prepare('UPDATE users SET avatar_url=? WHERE id=?').run(webhook.avatar_url,id);return id
}
const webhookHits=new Map()
const webhookLimited=id=>{const now=Date.now(),recent=(webhookHits.get(id)||[]).filter(time=>now-time<60000);const limited=recent.length>=WEBHOOK_MESSAGES_PER_MINUTE;if(!limited)recent.push(now);webhookHits.delete(id);webhookHits.set(id,recent);while(webhookHits.size>5000)webhookHits.delete(webhookHits.keys().next().value);return limited}
const neutraliseMassMentions=text=>String(text).replace(/@(everyone|here)\b/gi,'@​$1').replace(/<@&(\d+)>/g,'@​role')

app.get('/api/communities/:id/webhooks',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id));if(!community||!can(community.id,req.user.id,'manageWebhooks'))return denyPermission(res,'manageWebhooks')
  res.json({webhooks:visibleWebhooks(community.id,req.user.id)})
})

app.post('/api/communities/:id/webhooks',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id)),name=normalize(req.body.name||'Mooted webhook').slice(0,80),channelId=Number(req.body.channelId)
  if(!community||!can(community.id,req.user.id,'manageWebhooks'))return denyPermission(res,'manageWebhooks')
  if(!name)return res.status(400).json({error:'Give the webhook a name.'})
  if(!webhookTarget(community.id,req.user.id,channelId))return res.status(400).json({error:'Choose a text channel you can view and post in.'})
  if(db.prepare('SELECT COUNT(*) AS count FROM community_webhooks WHERE community_id=?').get(community.id).count>=MAX_WEBHOOKS_PER_COMMUNITY)return res.status(400).json({error:`A server can have up to ${MAX_WEBHOOKS_PER_COMMUNITY} webhooks.`})
  const token=crypto.randomBytes(32).toString('base64url'),result=db.prepare('INSERT INTO community_webhooks(community_id,channel_id,name,token,creator_id) VALUES(?,?,?,?,?)').run(community.id,channelId,name,token,req.user.id);auditCommunity(community.id,req.user.id,'WEBHOOK_CREATE',name);res.status(201).json({id:Number(result.lastInsertRowid),name,channelId,token,url:webhookUrl(token)})
})

app.delete('/api/communities/:id/webhooks/:webhookId',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id));if(!community||!can(community.id,req.user.id,'manageWebhooks'))return denyPermission(res,'manageWebhooks')
  const webhook=db.prepare('SELECT * FROM community_webhooks WHERE id=? AND community_id=?').get(Number(req.params.webhookId),community.id);if(!webhook||!can(community.id,req.user.id,'viewChannel',webhook.channel_id))return res.status(404).json({error:'Webhook not found.'})
  db.prepare('DELETE FROM community_webhooks WHERE id=?').run(webhook.id);auditCommunity(community.id,req.user.id,'WEBHOOK_DELETE',webhook.name);res.status(204).end()
})

app.get('/api/channels/:id/integrations',requireUser,(req,res)=>{
  const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id));if(!channel||!can(channel.community_id,req.user.id,'manageWebhooks')||!can(channel.community_id,req.user.id,'viewChannel',channel.id))return denyPermission(res,'manageWebhooks')
  const webhooks=visibleWebhooks(channel.community_id,req.user.id,channel.id)
  const follows=db.prepare(`SELECT follow.source_channel_id AS sourceChannelId,follow.created_at AS createdAt,source.name AS sourceChannelName,community.id AS sourceCommunityId,community.name AS sourceCommunityName,community.icon_url AS sourceCommunityIconUrl FROM announcement_follows follow JOIN community_channels source ON source.id=follow.source_channel_id JOIN communities community ON community.id=source.community_id WHERE follow.target_channel_id=? ORDER BY follow.created_at DESC`).all(channel.id)
  res.json({webhooks,follows,followedCount:follows.length})
})

app.delete('/api/channels/:id/integrations/follows/:sourceChannelId',requireUser,(req,res)=>{
  // Same checks as listing the channel's integrations: Manage Webhooks and access to this channel.
  const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id));if(!channel||!can(channel.community_id,req.user.id,'manageWebhooks')||!can(channel.community_id,req.user.id,'viewChannel',channel.id))return denyPermission(res,'manageWebhooks')
  db.prepare('DELETE FROM announcement_follows WHERE target_channel_id=? AND source_channel_id=?').run(channel.id,Number(req.params.sourceChannelId));auditCommunity(channel.community_id,req.user.id,'CHANNEL_UNFOLLOW',channel.name,String(req.params.sourceChannelId));res.status(204).end()
})

app.post('/api/communities/:id/webhooks/:webhookId/avatar',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id));if(!community||!can(community.id,req.user.id,'manageWebhooks'))return denyPermission(res,'manageWebhooks')
  const webhook=db.prepare('SELECT * FROM community_webhooks WHERE id=? AND community_id=?').get(Number(req.params.webhookId),community.id);if(!webhook||!can(community.id,req.user.id,'viewChannel',webhook.channel_id))return res.status(404).json({error:'Webhook not found.'})
  communityIconUpload.single('avatar')(req,res,async error=>{
    if(error||!req.file)return res.status(error?.code==='LIMIT_FILE_SIZE'?413:400).json({error:'Choose a PNG, JPG, WebP or GIF up to 3 MB.'})
    try{const image=await compressCommunityImage(req.file),avatarUrl='/community-uploads/'+image.filename;db.prepare('UPDATE community_webhooks SET avatar_url=? WHERE id=?').run(avatarUrl,webhook.id);if(webhook.user_id)db.prepare('UPDATE users SET avatar_url=? WHERE id=? AND is_bot=1').run(avatarUrl,webhook.user_id);if(webhook.user_id)await refreshAvatarAccent(db,webhook.user_id,storedMediaPath(communityUploadDir,avatarUrl));if(webhook.avatar_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,webhook.avatar_url),{force:true},()=>{});auditCommunity(community.id,req.user.id,'WEBHOOK_UPDATE',webhook.name);res.json({avatarUrl})}
    catch{fs.rm(req.file.path,{force:true},()=>{});res.status(400).json({error:'That image could not be processed.'})}
  })
})

app.patch('/api/communities/:id/webhooks/:webhookId',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id));if(!community||!can(community.id,req.user.id,'manageWebhooks'))return denyPermission(res,'manageWebhooks')
  const webhook=db.prepare('SELECT * FROM community_webhooks WHERE id=? AND community_id=?').get(Number(req.params.webhookId),community.id);if(!webhook||!can(community.id,req.user.id,'viewChannel',webhook.channel_id))return res.status(404).json({error:'Webhook not found.'})
  const name=normalize(req.body.name||webhook.name).slice(0,80),channelId=Number(req.body.channelId||webhook.channel_id),channel=webhookTarget(community.id,req.user.id,channelId)
  if(!name||!channel)return res.status(400).json({error:'Choose a valid name and a text channel you can post in.'})
  db.prepare('UPDATE community_webhooks SET name=?,channel_id=? WHERE id=?').run(name,channelId,webhook.id);if(webhook.user_id)db.prepare('UPDATE users SET display_name=? WHERE id=? AND is_bot=1').run(name,webhook.user_id);auditCommunity(community.id,req.user.id,'WEBHOOK_UPDATE',name);res.status(204).end()
})

// Replace a webhook's token so a leaked URL stops working. Tokens stay stored in plaintext because the webhook
// list shows and copies the URL; the old URL fails as soon as this returns.
app.post('/api/communities/:id/webhooks/:webhookId/token',requireUser,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id));if(!community||!can(community.id,req.user.id,'manageWebhooks'))return denyPermission(res,'manageWebhooks')
  const webhook=db.prepare('SELECT * FROM community_webhooks WHERE id=? AND community_id=?').get(Number(req.params.webhookId),community.id);if(!webhook||!can(community.id,req.user.id,'viewChannel',webhook.channel_id))return res.status(404).json({error:'Webhook not found.'})
  const token=crypto.randomBytes(32).toString('base64url');db.prepare('UPDATE community_webhooks SET token=? WHERE id=?').run(token,webhook.id);auditCommunity(community.id,req.user.id,'WEBHOOK_UPDATE',webhook.name,'Token regenerated');res.json({token,url:webhookUrl(token)})
})

// Attached to the send routes themselves so it matches exactly what they match: a path regex missed /API/… and a trailing slash.
app.post(['/api/channels/:id/messages','/api/channels/:id/messages/image','/api/channels/:id/messages/gif','/api/channels/:id/messages/sticker','/api/dms/:id/messages/sticker','/api/channels/:id/interactions','/api/community-messages/:id/forward','/api/dm-messages/:id/forward','/api/dms/:id/messages','/api/dms/:id/messages/image','/api/dms/:id/messages/gif'],(req,res,next)=>{const user=currentUser(req);if(!user)return next();req.user=user;if(enforceMessageRateLimit(req,res))return;next()})

// Posting through a webhook URL lives in src/webhook-messages.js (registered with the bot routes).

function readChannelMessages(req,res){
  const channel=db.prepare('SELECT ch.* FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id WHERE ch.id=? AND m.user_id=?').get(Number(req.params.id),req.user.id)
  if(!channel||!can(channel.community_id,req.user.id,'viewChannel',channel.id)||!can(channel.community_id,req.user.id,'readHistory',channel.id))return res.status(404).json({error:'Channel not found.'})
  const fields=`cm.id,cm.content,cm.system_json AS systemJson,cm.image_url AS imageUrl,cm.attachments_json AS attachmentsJson,cm.image_expires_at AS imageExpiresAt,cm.suppress_embeds AS suppressEmbeds,cm.embeds_json AS embedsJson,cm.pinned,cm.published_at AS publishedAt,cm.announcement_source_id AS announcementSourceId,cm.reply_to_id AS replyToId,cm.reply_ping AS replyPing,reply.content AS replyContent,reply.image_url AS replyImageUrl,reply_user.id AS replyUserId,reply_user.display_name AS replyDisplayName,reply_user.username AS replyUsername,reply_user.avatar_url AS replyAvatarUrl,cm.forwarded_from_id AS forwardedFromId,COALESCE(NULLIF(cm.forwarded_author,''),forwarded_user.display_name) AS forwardedDisplayName,cm.forwarded_author AS forwardedAuthor,cm.interaction_name AS interactionName,cm.interaction_user_id AS interactionUserId,COALESCE(NULLIF(interaction_profile.nickname,''),interaction_user.display_name) AS interactionDisplayName,COALESCE(NULLIF(interaction_profile.avatar_url,''),interaction_user.avatar_url) AS interactionAvatarUrl,forwarded_user.username AS forwardedUsername,ch.announcement,cm.created_at AS createdAt,cm.updated_at AS updatedAt,u.id AS userId,u.is_bot AS bot,u.bot_verified AS botVerified,u.username,u.display_name AS displayName,COALESCE(NULLIF((SELECT avatar_url FROM community_user_preferences WHERE community_id=ch.community_id AND user_id=u.id),''),u.avatar_url) AS avatarUrl,cm.components_json AS componentsJson,source_ch.name AS sourceChannelName,source_community.name AS sourceCommunityName,source_community.icon_url AS sourceCommunityIconUrl`,joins=`community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id JOIN users u ON u.id=cm.user_id LEFT JOIN community_messages source_message ON source_message.id=cm.announcement_source_id LEFT JOIN community_channels source_ch ON source_ch.id=source_message.channel_id LEFT JOIN communities source_community ON source_community.id=source_ch.community_id LEFT JOIN community_messages reply ON reply.id=cm.reply_to_id LEFT JOIN users reply_user ON reply_user.id=reply.user_id LEFT JOIN community_messages forwarded ON forwarded.id=cm.forwarded_from_id LEFT JOIN users forwarded_user ON forwarded_user.id=forwarded.user_id LEFT JOIN users interaction_user ON interaction_user.id=cm.interaction_user_id LEFT JOIN community_user_preferences interaction_profile ON interaction_profile.community_id=ch.community_id AND interaction_profile.user_id=cm.interaction_user_id`,before=Math.max(0,Number(req.query.before)||0),after=Math.max(0,Number(req.query.after)||0),around=Math.max(0,Math.floor(Number(req.query.around)||0)),reading=db.prepare('SELECT last_read_message_id AS lastReadMessageId,manual_unread AS manualUnread FROM community_channel_reads WHERE user_id=? AND channel_id=?').get(req.user.id,channel.id)
  let messages
  if(before)messages=db.prepare(`SELECT ${fields} FROM ${joins} WHERE cm.channel_id=? AND cm.id<? ORDER BY cm.id DESC LIMIT 50`).all(channel.id,before).reverse()
  else if(after)messages=db.prepare(`SELECT ${fields} FROM ${joins} WHERE cm.channel_id=? AND cm.id>? ORDER BY cm.id ASC LIMIT 50`).all(channel.id,after)
  else if(around)messages=[...db.prepare(`SELECT ${fields} FROM ${joins} WHERE cm.channel_id=? AND cm.id<? ORDER BY cm.id DESC LIMIT 25`).all(channel.id,around).reverse(),...db.prepare(`SELECT ${fields} FROM ${joins} WHERE cm.channel_id=? AND cm.id>=? ORDER BY cm.id ASC LIMIT 25`).all(channel.id,around)]
  else if(!reading||req.query.latest==='1')messages=db.prepare(`SELECT ${fields} FROM ${joins} WHERE cm.channel_id=? ORDER BY cm.id DESC LIMIT 50`).all(channel.id).reverse();
  else{const firstUnread=db.prepare(`SELECT MIN(id) AS id FROM community_messages WHERE channel_id=? AND id>? AND (user_id<>? OR ?=1)`).get(channel.id,reading.lastReadMessageId,req.user.id,reading.manualUnread).id;if(firstUnread){const older=db.prepare(`SELECT ${fields} FROM ${joins} WHERE cm.channel_id=? AND cm.id<? ORDER BY cm.id DESC LIMIT 15`).all(channel.id,firstUnread).reverse(),newer=db.prepare(`SELECT ${fields} FROM ${joins} WHERE cm.channel_id=? AND cm.id>=? ORDER BY cm.id ASC LIMIT 11`).all(channel.id,firstUnread);messages=[...older,...newer]}else messages=db.prepare(`SELECT ${fields} FROM ${joins} WHERE cm.channel_id=? ORDER BY cm.id DESC LIMIT 50`).all(channel.id).reverse()}
  const reactions=db.prepare('SELECT emoji,COUNT(*) AS count,MAX(CASE WHEN user_id=? THEN 1 ELSE 0 END) AS reacted FROM community_message_reactions WHERE message_id=? GROUP BY emoji ORDER BY MIN(rowid)')
  const reactionUsers=db.prepare('SELECT u.id,u.display_name AS displayName,u.username,u.avatar_url AS avatarUrl FROM community_message_reactions r JOIN users u ON u.id=r.user_id WHERE r.message_id=? AND r.emoji=? ORDER BY r.rowid')
  const firstId=messages[0]?.id||0,lastId=messages.at(-1)?.id||0,hasMoreBefore=firstId?Boolean(db.prepare('SELECT 1 FROM community_messages WHERE channel_id=? AND id<? LIMIT 1').get(channel.id,firstId)):false,hasMoreAfter=lastId?Boolean(db.prepare('SELECT 1 FROM community_messages WHERE channel_id=? AND id>? LIMIT 1').get(channel.id,lastId)):false
  res.json({messages:messages.map(message=>({...message,system:message.systemJson?JSON.parse(message.systemJson):undefined,systemJson:undefined,embeds:readEmbeds(message.embedsJson),embedsJson:undefined,components:readComponents(message.componentsJson),componentsJson:undefined,pinned:Boolean(message.pinned),suppressEmbeds:Boolean(message.suppressEmbeds),poll:polls.pollFor(message.id,req.user.id)||undefined,reactions:reactions.all(req.user.id,message.id).map(reaction=>({...reaction,reacted:Boolean(reaction.reacted),reactors:reactionUsers.all(message.id,reaction.emoji)}))})),hasMoreBefore,hasMoreAfter,read:reading?{messageId:reading.lastReadMessageId,manual:Boolean(reading.manualUnread)}:null})
}
// Only members who can actually view this channel belong in its member rail.
// Who can see a channel, for every member at once. Calling can() per member cost about 0.1 ms each, so one request for a
// community of 20,000 members blocked the server for two seconds. This reads the roles and overrides once (five
// queries) and applies the same rules as communityPermissions in the same order: owner, Administrator on any role, View
// Channel on @everyone or any role, then @everyone overrides, all role denies, all role allows, and the member override last.
// scripts/test-audit-messages.mjs checks that it gives the same answer as can() on randomised fixtures.
const channelViewerIds=(communityId,channelId)=>{
  const parse=json=>JSON.parse(json||'{}'),flag=(value,key)=>Boolean(value!==null&&value!==undefined&&Object.hasOwn(Object(value),key)&&value[key])
  const roles=new Map(db.prepare('SELECT id,name,permissions_json AS permissionsJson FROM community_roles WHERE community_id=? ORDER BY id').all(Number(communityId)).map(role=>{const granted=parse(role.permissionsJson)||{};return [role.id,{everyone:role.name==='@everyone',view:granted.viewChannel===true,admin:granted.administrator===true}]}))
  const roleOverrides=new Map(db.prepare('SELECT role_id AS roleId,allow_json AS allowJson,deny_json AS denyJson FROM community_channel_overrides WHERE channel_id=?').all(Number(channelId)).map(row=>[row.roleId,{allow:flag(parse(row.allowJson),'viewChannel'),deny:flag(parse(row.denyJson),'viewChannel')}]))
  const memberOverrides=new Map(db.prepare('SELECT user_id AS userId,allow_json AS allowJson,deny_json AS denyJson FROM community_channel_member_overrides WHERE channel_id=?').all(Number(channelId)).map(row=>[row.userId,{allow:flag(parse(row.allowJson),'viewChannel'),deny:flag(parse(row.denyJson),'viewChannel')}]))
  const memberRoles=new Map();for(const row of db.prepare('SELECT user_id AS userId,role_id AS roleId FROM community_member_roles WHERE community_id=?').all(Number(communityId))){if(!roles.has(row.roleId))continue;if(!memberRoles.has(row.userId))memberRoles.set(row.userId,new Set());memberRoles.get(row.userId).add(row.roleId)}
  const everyoneRoles=[...roles].filter(([,role])=>role.everyone)
  return db.prepare('SELECT m.user_id AS id,c.owner_id AS ownerId FROM community_members m JOIN communities c ON c.id=m.community_id WHERE m.community_id=?').all(Number(communityId)).filter(member=>{
    if(member.id===member.ownerId)return true
    const assigned=[...(memberRoles.get(member.id)||[])].filter(id=>!roles.get(id).everyone).sort((a,b)=>a-b).map(id=>[id,roles.get(id)]),held=[...everyoneRoles,...assigned]
    if(held.some(([,role])=>role.admin))return true
    let visible=held.some(([,role])=>role.view)
    for(const [id] of everyoneRoles){const override=roleOverrides.get(id);if(override?.deny)visible=false;if(override?.allow)visible=true}
    if(assigned.some(([id])=>roleOverrides.get(id)?.deny))visible=false
    if(assigned.some(([id])=>roleOverrides.get(id)?.allow))visible=true
    const own=memberOverrides.get(member.id);if(own?.deny)visible=false;if(own?.allow)visible=true
    return visible
  }).map(member=>member.id)
}
app.get('/api/channels/:id/members',requireUser,(req,res)=>{
  const channel=db.prepare('SELECT id,community_id AS communityId FROM community_channels WHERE id=?').get(Number(req.params.id));
  if(!channel||!can(channel.communityId,req.user.id,'viewChannel',channel.id))return res.status(404).json({error:'Channel not found.'});
  const memberIds=channelViewerIds(channel.communityId,channel.id);
  res.json({memberIds});
});

app.get('/api/channels/:id/messages',requireUser,chatSnapshotResponse,hydrateMessageEmojis,readChannelMessages);
app.post('/api/channels/:id/messages/sync',requireUser,chatSnapshotResponse,hydrateMessageEmojis,readChannelMessages);

app.put('/api/channels/:id/read',requireUser,(req,res)=>{
  const channel=db.prepare('SELECT ch.* FROM community_channels ch JOIN community_members member ON member.community_id=ch.community_id WHERE ch.id=? AND member.user_id=?').get(Number(req.params.id),req.user.id)
  if(!channel||!can(channel.community_id,req.user.id,'viewChannel',channel.id))return res.status(404).json({error:'Channel not found.'})
  const latest=db.prepare('SELECT COALESCE(MAX(id),0) AS id FROM '+(channel.kind==='forum'?'forum_channel_activity':'community_messages')+' WHERE channel_id=?').get(channel.id).id,requested=req.body.messageId===undefined?latest:Math.max(0,Number(req.body.messageId)||0),before=channelPosition.get(req.user.id,channel.id)
  const manualUnread=req.body.manual===true?1:0
  // Reading only moves forward: a device that was behind cannot undo what another one has read.
  const messageId=Math.min(manualUnread?requested:Math.max(requested,before?.messageId||0),latest)
  db.prepare(`INSERT INTO community_channel_reads(user_id,channel_id,last_read_message_id,manual_unread,updated_at) VALUES(?,?,?,?,CURRENT_TIMESTAMP)
    ON CONFLICT(user_id,channel_id) DO UPDATE SET last_read_message_id=excluded.last_read_message_id,manual_unread=excluded.manual_unread,updated_at=CURRENT_TIMESTAMP`).run(req.user.id,channel.id,messageId,manualUnread)
  if(before?.messageId!==messageId||before.manual!==manualUnread)notifyChannelReads(req.user.id,[channel.id])
  res.json({messageId})
})

app.get('/api/communities/:id/messages',requireUser,(req,res)=>{
  const communityId=Number(req.params.id)
  if(!communityMembership(communityId,req.user.id))return res.status(404).json({error:'Community not found.'})
  const channelIds=db.prepare("SELECT id FROM community_channels WHERE community_id=? AND kind='text' ORDER BY position,id").all(communityId).filter(channel=>can(communityId,req.user.id,'viewChannel',channel.id)&&can(communityId,req.user.id,'readHistory',channel.id)).map(channel=>channel.id).filter(id=>!req.query.channelId||String(id)===String(req.query.channelId))
  if(!channelIds.length)return res.json({messages:[]})
  const placeholders=channelIds.map(()=>'?').join(',')
  const messages=db.prepare(`SELECT cm.id,cm.channel_id AS channelId,ch.name AS channelName,cm.content,cm.updated_at AS updatedAt,cm.image_url AS imageUrl,cm.attachments_json AS attachmentsJson,cm.image_expires_at AS imageExpiresAt,cm.pinned,cm.reply_to_id AS replyToId,cm.forwarded_from_id AS forwardedFromId,cm.forwarded_author AS forwardedDisplayName,cm.embeds_json AS embedsJson,cm.announcement_source_id AS announcementSourceId,cm.created_at AS createdAt,cm.updated_at AS updatedAt,u.id AS userId,u.is_bot AS bot,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl,source_ch.name AS sourceChannelName,source_community.name AS sourceCommunityName,source_community.icon_url AS sourceCommunityIconUrl FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id JOIN users u ON u.id=cm.user_id LEFT JOIN community_messages source_message ON source_message.id=cm.announcement_source_id LEFT JOIN community_channels source_ch ON source_ch.id=source_message.channel_id LEFT JOIN communities source_community ON source_community.id=source_ch.community_id WHERE cm.channel_id IN (${placeholders}) ORDER BY cm.created_at DESC,cm.id DESC ${req.query.q!==undefined?'':'LIMIT 500'}`).all(...channelIds)
  const hydrated=messages.map(({embedsJson,...message})=>({...message,embeds:readEmbeds(embedsJson),pinned:Boolean(message.pinned)}));
  const members=req.query.q!==undefined?db.prepare('SELECT u.id,u.public_id AS publicId,u.username,u.display_name AS displayName FROM users u JOIN community_members m ON m.user_id=u.id WHERE m.community_id=?').all(communityId):[];
  res.json({messages:req.query.q!==undefined?findMessageMatches(hydrated,parseMessageSearch(String(req.query.q).slice(0,2000)),{members,user:req.user}):hydrated})
})

app.post('/api/channels/:id/messages',requireUser,async(req,res)=>{
  if(denyRestricted(req,res,'messaging'))return
  const channel=db.prepare('SELECT ch.* FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id WHERE ch.id=? AND m.user_id=?').get(Number(req.params.id),req.user.id)
  if(!channel||channel.kind!=='text'||!can(channel.community_id,req.user.id,'sendMessages',channel.id))return denyPermission(res,'sendMessages')
  if(channel.slowmode&&!can(channel.community_id,req.user.id,'bypassSlowmode',channel.id)){
    const previous=db.prepare('SELECT created_at AS createdAt FROM community_messages WHERE channel_id=? AND user_id=? ORDER BY id DESC LIMIT 1').get(channel.id,req.user.id)
    const remaining=previous?Math.ceil((new Date(previous.createdAt.endsWith('Z')?previous.createdAt:previous.createdAt+'Z').getTime()+channel.slowmode*1000-Date.now())/1000):0
    if(remaining>0)return res.status(429).json({error:`Slowmode is enabled. Try again in ${remaining} second${remaining===1?'':'s'}.`,retryAfter:remaining})
  }
  const content=String(req.body.content||'').trim()
  if(!content)return res.status(400).json({error:'Write a message.'})
  {const tooLong=messageLengthError(req.user,content);if(tooLong)return res.status(400).json({error:tooLong,code:'MESSAGE_TOO_LONG',limit:messageLimitForUser(req.user)})}
  if(enforceAutomod(res,{communityId:channel.community_id,userId:req.user.id,channelId:channel.id,content}))return
  const deniedMention=deniedMentionPermission(channel.community_id,req.user.id,channel.id,content)
  if(deniedMention)return denyPermission(res,deniedMention)
  const replyToId=Math.max(0,Number(req.body.replyToId)||0),reply=replyToId?db.prepare('SELECT id FROM community_messages WHERE id=? AND channel_id=?').get(replyToId,channel.id):null
  if(replyToId&&!reply)return res.status(400).json({error:'The message you are replying to is no longer available.'})
  const replyPing=Boolean(reply&&req.body.replyPing!==false),imageUrl=await gifEmbedFromText(content),imageExpiresAt='',result=db.prepare('INSERT INTO community_messages (channel_id,user_id,content,image_url,image_expires_at,reply_to_id,reply_ping) VALUES (?,?,?,?,?,?,?)').run(channel.id,req.user.id,content,imageUrl,imageExpiresAt,reply?.id||null,Number(replyPing))
  notifyCommunity(channel.community_id,{type:'community-messages-updated',communityId:channel.community_id,channelId:channel.id,clientMessageId:String(req.body.clientMessageId||'').slice(0,80)})
  res.status(201).json({id:Number(result.lastInsertRowid),imageUrl,createdAt:db.prepare('SELECT created_at FROM community_messages WHERE id=?').get(Number(result.lastInsertRowid)).created_at})
})

registerMessageSearch({app,db,requireUser,can,communityMembership,readEmbeds});
const polls=registerPolls({app,db,requireUser,can,denyPermission,denyRestricted,enforceAutomod,notifyCommunity,actions:memberActions});
registerStages({app,db,requireUser,can,communityMembership,denyPermission,store:stages,roomUserIds:id=>voiceRoomUserIds(id),notifyRoom:notifyVoiceRooms,
  refreshVoice:(communityId,userId)=>broadcastVoiceModeration(communityId,userId,voiceModeration.get(communityId,userId))});

// Enforce blocks for existing direct conversations, including attachments and forwards.
// The conversation comes from the matched route, never from a string test on req.path: routing ignores case and a trailing
// slash, so /API/dms/1/messages reached the send handler while a path test skipped the block check.
const dmSendGuard=fromParams=>(req,res,next)=>{
  const conversationId=fromParams?Number(req.params.id):Number(req.body.conversationId);
  if(conversationId&&(deletedDm(conversationId)||dmBlocked(db,conversationId,req.user.id)))return res.status(403).json({error:'Messages cannot be sent in this conversation.'});
  next();
};
app.post(['/api/dms/:id/messages','/api/dms/:id/messages/image','/api/dms/:id/messages/gif','/api/dms/:id/interactions'],requireUser,dmSendGuard(true));
registerStickers(app,{db,requireUser,can,denyPermission,denyRestricted,communityMembership,dmMembership,dmGuard:dmSendGuard(true),notifyCommunity,notifyDm});
app.post(['/api/dm-messages/:id/forward','/api/community-messages/:id/forward'],requireUser,dmSendGuard(false));
// Forward a DM or personal note into a community text channel. Uses the same checks as community forwards:
// the sender must be a member who can send and forward in the target channel, and slowmode applies.
function forwardIntoChannel(req,res,{content,imageUrl='',imageExpiresAt='',attachmentsJson='[]',author}){
  const target=db.prepare("SELECT target.* FROM community_channels target JOIN community_members member ON member.community_id=target.community_id AND member.user_id=? WHERE target.id=? AND target.kind='text'").get(req.user.id,Number(req.body.channelId))
  if(!target)return res.status(404).json({error:'Destination channel not found.'})
  if(!can(target.community_id,req.user.id,'viewChannel',target.id)||!can(target.community_id,req.user.id,'sendMessages',target.id)||!can(target.community_id,req.user.id,'forwardMessages',target.id))return denyPermission(res,'forwardMessages')
  if(imageUrl&&!can(target.community_id,req.user.id,'attachFiles',target.id))return denyPermission(res,'attachFiles')
  if(target.slowmode&&!can(target.community_id,req.user.id,'bypassSlowmode',target.id)){
    const previous=db.prepare('SELECT created_at AS createdAt FROM community_messages WHERE channel_id=? AND user_id=? ORDER BY id DESC LIMIT 1').get(target.id,req.user.id),remaining=previous?Math.ceil((new Date(previous.createdAt.endsWith('Z')?previous.createdAt:previous.createdAt+'Z').getTime()+target.slowmode*1000-Date.now())/1000):0
    if(remaining>0)return res.status(429).json({error:`Slowmode is enabled. Try again in ${remaining} second${remaining===1?'':'s'}.`,retryAfter:remaining})
  }
  // Forwarded text goes through AutoMod and the mention permissions like a normal send, and @everyone in it never pings.
  const forwarded=neutraliseEveryone(String(content||'').slice(0,5000))
  if(enforceAutomod(res,{communityId:target.community_id,userId:req.user.id,channelId:target.id,content:forwarded}))return
  const deniedMention=deniedMentionPermission(target.community_id,req.user.id,target.id,forwarded);if(deniedMention)return denyPermission(res,deniedMention)
  const result=db.prepare('INSERT INTO community_messages(channel_id,user_id,content,image_url,image_expires_at,forwarded_author) VALUES(?,?,?,?,?,?)').run(target.id,req.user.id,forwarded,imageUrl||'',imageExpiresAt||'',String(author||'a member').slice(0,80))
  db.prepare('UPDATE community_messages SET attachments_json=? WHERE id=?').run(attachmentsJson||'[]',Number(result.lastInsertRowid))
  notifyCommunity(target.community_id,{type:'community-messages-updated',communityId:target.community_id,channelId:target.id})
  return res.status(201).json({id:Number(result.lastInsertRowid)})
}
app.post('/api/community-messages/:id/forward',requireUser,(req,res)=>{
  if(denyRestricted(req,res,'messaging'))return
  const source=db.prepare("SELECT cm.*,source_channel.community_id,COALESCE(NULLIF(cm.webhook_name,''),u.display_name) AS sourceAuthor FROM community_messages cm JOIN community_channels source_channel ON source_channel.id=cm.channel_id JOIN users u ON u.id=cm.user_id WHERE cm.id=?").get(Number(req.params.id))
  if(!source||!can(source.community_id,req.user.id,'viewChannel',source.channel_id)||!can(source.community_id,req.user.id,'readHistory',source.channel_id))return res.status(404).json({error:'Message not found.'})
  const comment=String(req.body.comment||'').trim().slice(0,1000),content=comment?`${comment}\n\n${source.content}`:source.content
  if(req.body.destinationType==='dm'){
    const conversationId=Number(req.body.conversationId);if(!dmMembership(conversationId,req.user.id))return res.status(404).json({error:'Conversation not found.'})
    if(!messageRequests.canSend(conversationId,req.user.id))return res.status(403).json({error:'Wait for your message request to be accepted.'});const result=db.prepare('INSERT INTO direct_messages(conversation_id,user_id,content,image_url,image_expires_at,forwarded_author,forwarded_user_id,attachments_json) VALUES(?,?,?,?,?,?,?,?)').run(conversationId,req.user.id,content,source.image_url,source.image_expires_at,source.sourceAuthor,source.user_id,source.attachments_json||'[]');db.prepare('UPDATE direct_conversations SET updated_at=CURRENT_TIMESTAMP WHERE id=?').run(conversationId);db.prepare('UPDATE direct_conversation_members SET hidden=0 WHERE conversation_id=?').run(conversationId);notifyDm(conversationId);return res.status(201).json({id:Number(result.lastInsertRowid)})
  }
  const target=db.prepare("SELECT target.*,member.user_id AS memberId FROM community_channels target JOIN community_members member ON member.community_id=target.community_id AND member.user_id=? WHERE target.id=? AND target.kind='text'").get(req.user.id,Number(req.body.channelId))
  if(!target)return res.status(404).json({error:'Destination channel not found.'})
  if(!can(source.community_id,req.user.id,'viewChannel',source.channel_id)||!can(source.community_id,req.user.id,'readHistory',source.channel_id)||!can(target.community_id,req.user.id,'viewChannel',target.id)||!can(target.community_id,req.user.id,'sendMessages',target.id)||!can(target.community_id,req.user.id,'forwardMessages',target.id))return denyPermission(res,'forwardMessages')
  // Same rule as a direct upload and as forwardIntoChannel: no attachments where Attach Files is denied.
  if(source.image_url&&!can(target.community_id,req.user.id,'attachFiles',target.id))return denyPermission(res,'attachFiles')
  if(target.slowmode&&!can(target.community_id,req.user.id,'bypassSlowmode',target.id)){
    const previous=db.prepare('SELECT created_at AS createdAt FROM community_messages WHERE channel_id=? AND user_id=? ORDER BY id DESC LIMIT 1').get(target.id,req.user.id),remaining=previous?Math.ceil((new Date(previous.createdAt.endsWith('Z')?previous.createdAt:previous.createdAt+'Z').getTime()+target.slowmode*1000-Date.now())/1000):0
    if(remaining>0)return res.status(429).json({error:`Slowmode is enabled. Try again in ${remaining} second${remaining===1?'':'s'}.`,retryAfter:remaining})
  }
  // AutoMod and the mention permissions apply to the whole forward. The comment is the forwarder's own text; @everyone in the
  // forwarded message is someone else's and never pings again.
  const forwarded=comment?`${comment}\n\n${neutraliseEveryone(source.content)}`:neutraliseEveryone(source.content)
  if(enforceAutomod(res,{communityId:target.community_id,userId:req.user.id,channelId:target.id,content:forwarded}))return
  const deniedMention=deniedMentionPermission(target.community_id,req.user.id,target.id,forwarded);if(deniedMention)return denyPermission(res,deniedMention)
  const result=db.prepare('INSERT INTO community_messages(channel_id,user_id,content,image_url,image_expires_at,forwarded_from_id,attachments_json) VALUES(?,?,?,?,?,?,?)').run(target.id,req.user.id,forwarded,source.image_url,source.image_expires_at,source.id,source.attachments_json||'[]')
  notifyCommunity(target.community_id,{type:'community-messages-updated',communityId:target.community_id,channelId:target.id})
  res.status(201).json({id:Number(result.lastInsertRowid)})
})


app.get('/api/forward-destinations',requireUser,(req,res)=>{
  const channels=db.prepare("SELECT ch.id,ch.name,c.name AS communityName,c.icon_url AS iconUrl,c.id AS communityId FROM community_channels ch JOIN communities c ON c.id=ch.community_id JOIN community_members m ON m.community_id=c.id AND m.user_id=? WHERE ch.kind='text' ORDER BY c.name COLLATE NOCASE,ch.position,ch.id").all(req.user.id).filter(channel=>can(channel.communityId,req.user.id,'sendMessages',channel.id)&&can(channel.communityId,req.user.id,'forwardMessages',channel.id)).map(channel=>({...channel,type:'channel'}))
  const conversations=db.prepare("SELECT dc.id,dc.name,dc.avatar_url AS avatarUrl,dc.is_group AS isGroup,dc.is_notes AS isNotes FROM direct_conversations dc JOIN direct_conversation_members mine ON mine.conversation_id=dc.id AND mine.user_id=? WHERE mine.hidden=0 ORDER BY dc.updated_at DESC").all(req.user.id).map(conversation=>{const members=db.prepare('SELECT u.id,u.display_name AS displayName,u.username,u.avatar_url AS avatarUrl FROM direct_conversation_members member JOIN users u ON u.id=member.user_id WHERE member.conversation_id=? ORDER BY member.joined_at,u.id').all(conversation.id),others=members.filter(member=>member.id!==req.user.id),name=conversation.isGroup||conversation.isNotes?(conversation.name||others.map(member=>member.displayName).join(', ')):(others[0]?.displayName||'Direct message');return{id:conversation.id,type:'dm',name,subtitle:conversation.isNotes?'Only you can see these':conversation.isGroup?`${members.length} members`:`@${others[0]?.username||''}`,iconUrl:conversation.avatarUrl||others[0]?.avatarUrl||''}})
  res.json({destinations:[...channels,...conversations]})
})

app.post('/api/channels/:id/follow',requireUser,(req,res)=>{
  const source=db.prepare('SELECT * FROM community_channels WHERE id=? AND announcement=1').get(Number(req.params.id)),target=db.prepare("SELECT * FROM community_channels WHERE id=? AND kind='text'").get(Number(req.body.targetChannelId))
  if(!source||!target)return res.status(404).json({error:'Choose valid announcement and destination channels.'})
  if(source.community_id===target.community_id)return res.status(400).json({error:'Follow announcements into a different server.'})
  if(!can(source.community_id,req.user.id,'viewChannel',source.id)||!can(target.community_id,req.user.id,'manageChannels',target.id))return denyPermission(res,'manageChannels')
  if(target.announcement)return res.status(400).json({error:'Announcement channels cannot receive followed announcements.'})
  db.prepare('INSERT INTO announcement_follows(source_channel_id,target_channel_id,creator_id) VALUES(?,?,?) ON CONFLICT(target_channel_id) DO UPDATE SET source_channel_id=excluded.source_channel_id,creator_id=excluded.creator_id,created_at=CURRENT_TIMESTAMP').run(source.id,target.id,req.user.id)
  res.status(201).json({followed:true})
})

app.get('/api/channels/:id/follow-destinations',requireUser,(req,res)=>{
  const source=db.prepare('SELECT ch.*,community.name AS community_name,community.icon_url AS community_icon_url FROM community_channels ch JOIN communities community ON community.id=ch.community_id WHERE ch.id=? AND ch.announcement=1').get(Number(req.params.id))
  if(!source||!can(source.community_id,req.user.id,'viewChannel',source.id))return res.status(404).json({error:'Announcement channel not found.'})
  const communities=db.prepare('SELECT c.id,c.name,c.icon_url AS iconUrl FROM communities c JOIN community_members member ON member.community_id=c.id WHERE member.user_id=? AND c.id<>? ORDER BY c.name COLLATE NOCASE').all(req.user.id,source.community_id).map(community=>({...community,channels:db.prepare("SELECT id,name FROM community_channels WHERE community_id=? AND kind='text' AND announcement=0 ORDER BY position,id").all(community.id).filter(channel=>can(community.id,req.user.id,'manageChannels',channel.id))})).filter(community=>community.channels.length)
  res.json({source:{id:source.id,name:source.name,communityId:source.community_id,communityName:source.community_name,communityIconUrl:source.community_icon_url},communities})
})

app.post('/api/community-messages/:id/publish',requireUser,(req,res)=>{
  const message=db.prepare('SELECT cm.*,ch.community_id,ch.announcement FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id WHERE cm.id=?').get(Number(req.params.id))
  if(!message||!message.announcement)return res.status(404).json({error:'Announcement message not found.'})
  if(!can(message.community_id,req.user.id,'manageMessages',message.channel_id))return denyPermission(res,'manageMessages')
  if(message.published_at)return res.status(409).json({error:'This message has already been published.'})
  const publishes=db.prepare("SELECT COUNT(*) AS count FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id WHERE ch.community_id=? AND cm.published_at!='' AND datetime(cm.published_at)>=datetime('now','-1 hour')").get(message.community_id).count
  if(publishes>=10)return res.status(429).json({error:'This server has reached the limit of 10 announcement publishes per hour.'})
  const follows=db.prepare('SELECT target_channel_id AS targetChannelId FROM announcement_follows WHERE source_channel_id=?').all(message.channel_id),safeContent=neutraliseEveryone(message.content)
  db.transaction(()=>{const insert=db.prepare('INSERT INTO community_messages(channel_id,user_id,content,image_url,image_expires_at,announcement_source_id,attachments_json) VALUES(?,?,?,?,?,?,?)');for(const follow of follows){const delivered=insert.run(follow.targetChannelId,message.user_id,safeContent,message.image_url,message.image_expires_at,message.id,message.attachments_json||'[]');db.prepare('INSERT INTO announcement_deliveries(source_message_id,target_message_id,target_channel_id) VALUES(?,?,?)').run(message.id,Number(delivered.lastInsertRowid),follow.targetChannelId)}db.prepare("UPDATE community_messages SET published_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").run(message.id)})()
  for(const follow of follows){const target=db.prepare('SELECT community_id FROM community_channels WHERE id=?').get(follow.targetChannelId);if(target)notifyCommunity(target.community_id,{type:'community-messages-updated',communityId:target.community_id,channelId:follow.targetChannelId})}
  notifyCommunity(message.community_id,{type:'community-messages-updated',communityId:message.community_id,channelId:message.channel_id});res.json({deliveredCount:follows.length})
})

// Access is checked before multer stores, validates and re-encodes anything; the handler checks again afterwards.
app.post('/api/channels/:id/messages/image',requireUser,(req,res,next)=>{if(denyRestricted(req,res,'messaging'))return;const channel=db.prepare('SELECT ch.* FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id WHERE ch.id=? AND m.user_id=?').get(Number(req.params.id),req.user.id);if(!channel||channel.kind!=='text'||!can(channel.community_id,req.user.id,'sendMessages',channel.id)||!can(channel.community_id,req.user.id,'attachFiles',channel.id))return denyPermission(res,'attachFiles');next()},(req,res)=>communityMessageUpload.array('image')(req,res,error=>{validateSentEmojis(req,res,()=>{});if(res.headersSent){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return}
  if(denyRestricted(req,res,'messaging')){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return}
  const channel=db.prepare('SELECT ch.* FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id WHERE ch.id=? AND m.user_id=?').get(Number(req.params.id),req.user.id)
  if(!channel||channel.kind!=='text'||!can(channel.community_id,req.user.id,'sendMessages',channel.id)||!can(channel.community_id,req.user.id,'attachFiles',channel.id)){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return denyPermission(res,'attachFiles')}
  if(error||!req.file)return res.status(error?.code==='LIMIT_FILE_SIZE'?413:400).json({error:chatUploadError(req)})
  const imageUrl=`/community-uploads/${req.file.filename}`,content=String(req.body.caption||'').trim(),imageExpiresAt=imageExpiryForUser(req.user.id,req.files||[req.file].filter(Boolean)),deniedMention=deniedMentionPermission(channel.community_id,req.user.id,channel.id,content)
  {const tooLong=messageLengthError(req.user,content);if(tooLong){fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:tooLong,code:'MESSAGE_TOO_LONG',limit:messageLimitForUser(req.user)})}}
  if(enforceAutomod(res,{communityId:channel.community_id,userId:req.user.id,channelId:channel.id,content})){fs.rm(req.file.path,{force:true},()=>{});return}
  if(deniedMention){fs.rm(req.file.path,{force:true},()=>{});return denyPermission(res,deniedMention)}
  const replyToId=Math.max(0,Number(req.body.replyToId)||0),reply=replyToId?db.prepare('SELECT id FROM community_messages WHERE id=? AND channel_id=?').get(replyToId,channel.id):null
  if(replyToId&&!reply){fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'The message you are replying to is no longer available.'})}
  const replyPing=Boolean(reply&&String(req.body.replyPing).toLowerCase()!=='false'),result=db.prepare('INSERT INTO community_messages(channel_id,user_id,content,image_url,image_expires_at,reply_to_id,reply_ping) VALUES(?,?,?,?,?,?,?)').run(channel.id,req.user.id,content,imageUrl,imageExpiresAt,reply?.id||null,Number(replyPing))
  db.prepare('UPDATE community_messages SET attachments_json=? WHERE id=?').run(JSON.stringify(req.files.map(file=>'/community-uploads/'+file.filename)),Number(result.lastInsertRowid));notifyCommunity(channel.community_id,{type:'community-messages-updated',communityId:channel.community_id,channelId:channel.id});res.status(201).json({id:Number(result.lastInsertRowid),imageUrl,imageExpiresAt,attachmentsJson:JSON.stringify(req.files.map(file=>'/community-uploads/'+file.filename))})
}))

app.post('/api/channels/:id/messages/gif',requireUser,(req,res)=>{if(denyRestricted(req,res,'messaging'))return;const channel=db.prepare('SELECT ch.* FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id WHERE ch.id=? AND m.user_id=?').get(Number(req.params.id),req.user.id);if(!channel||channel.kind!=='text'||!can(channel.community_id,req.user.id,'sendMessages',channel.id)||!can(channel.community_id,req.user.id,'attachFiles',channel.id))return denyPermission(res,'attachFiles');const imageUrl=safeKlipyUrl(req.body.url);if(!imageUrl)return res.status(400).json({error:'Choose a valid KLIPY GIF.'});const content=String(req.body.caption||'').trim(),deniedMention=deniedMentionPermission(channel.community_id,req.user.id,channel.id,content);{const tooLong=messageLengthError(req.user,content);if(tooLong)return res.status(400).json({error:tooLong,code:'MESSAGE_TOO_LONG',limit:messageLimitForUser(req.user)})}if(enforceAutomod(res,{communityId:channel.community_id,userId:req.user.id,channelId:channel.id,content}))return;if(deniedMention)return denyPermission(res,deniedMention);const replyToId=Math.max(0,Number(req.body.replyToId)||0),reply=replyToId?db.prepare('SELECT id FROM community_messages WHERE id=? AND channel_id=?').get(replyToId,channel.id):null;if(replyToId&&!reply)return res.status(400).json({error:'The message you are replying to is no longer available.'});const replyPing=Boolean(reply&&req.body.replyPing!==false),imageExpiresAt='',result=db.prepare('INSERT INTO community_messages(channel_id,user_id,content,image_url,image_expires_at,reply_to_id,reply_ping) VALUES(?,?,?,?,?,?,?)').run(channel.id,req.user.id,content,imageUrl,imageExpiresAt,reply?.id||null,Number(replyPing));notifyCommunity(channel.community_id,{type:'community-messages-updated',communityId:channel.community_id,channelId:channel.id});res.status(201).json({id:Number(result.lastInsertRowid),imageUrl,imageExpiresAt})})

app.patch('/api/community-messages/:id',requireUser,(req,res)=>{
  const message=db.prepare('SELECT cm.*,ch.community_id FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id WHERE cm.id=?').get(Number(req.params.id))
  // Only people who can see the channel learn that the message exists or change it; authors who were kicked,
  // banned or lost access to the channel can no longer rewrite what they said there.
  if(!message||!can(message.community_id,req.user.id,'viewChannel',message.channel_id))return res.status(404).json({error:'Message not found.'})
  const own=message.user_id===req.user.id,mayManage=can(message.community_id,req.user.id,'manageMessages',message.channel_id)
  if(req.body.content!==undefined){if(!own)return denyPermission(res,'editOwnMessages');if(!can(message.community_id,req.user.id,'sendMessages',message.channel_id))return denyPermission(res,'sendMessages');if(message.system_json)return res.status(400).json({error:'System messages cannot be edited.'});const content=String(req.body.content).trim();if(!content)return res.status(400).json({error:'Write a message.'});const tooLong=messageLengthError(req.user,content);if(tooLong)return res.status(400).json({error:tooLong,code:'MESSAGE_TOO_LONG',limit:messageLimitForUser(req.user)});if(content!==String(message.content||'').trim()){if(enforceAutomod(res,{communityId:message.community_id,userId:req.user.id,channelId:message.channel_id,content}))return;const deniedMention=deniedMentionPermission(message.community_id,req.user.id,message.channel_id,content);if(deniedMention)return denyPermission(res,deniedMention);db.prepare("UPDATE community_messages SET content=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").run(content,message.id);if(message.published_at)db.prepare("UPDATE community_messages SET content=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE announcement_source_id=?").run(neutraliseEveryone(content),message.id)}}
  if(req.body.pinned!==undefined){
    if(!mayManage)return denyPermission(res,'manageMessages')
    if(message.system_json&&JSON.parse(message.system_json).type==='pin')return res.status(400).json({error:'Pin notices cannot be pinned.'})
    db.transaction(()=>{
      const pinned=Number(Boolean(req.body.pinned))
      const changed=db.prepare('UPDATE community_messages SET pinned=? WHERE id=? AND pinned<>?').run(pinned,message.id,pinned)
      if(pinned&&changed.changes)db.prepare('INSERT INTO community_messages(channel_id,user_id,content,system_json,allowed_mentions_json) VALUES(?,?,?,?,?)').run(message.channel_id,req.user.id,'Pinned a message.',JSON.stringify({type:'pin',targetId:message.id}),'[]')
    })()
  }
  if(req.body.suppressEmbeds!==undefined){if(!own&&!mayManage)return denyPermission(res,'manageMessages');db.prepare('UPDATE community_messages SET suppress_embeds=? WHERE id=?').run(Number(Boolean(req.body.suppressEmbeds)),message.id)}
  notifyCommunity(message.community_id,{type:'community-messages-updated',communityId:message.community_id,channelId:message.channel_id});res.status(204).end()
})

app.delete('/api/community-messages/:id',requireUser,(req,res)=>{
  const message=db.prepare('SELECT cm.*,ch.community_id FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id WHERE cm.id=?').get(Number(req.params.id))
  if(!message)return res.status(404).json({error:'Message not found.'})
  if(message.user_id!==req.user.id&&!can(message.community_id,req.user.id,'manageMessages',message.channel_id))return denyPermission(res,'manageMessages')
  if(message.user_id!==req.user.id&&denyModeration2fa(req,res,message.community_id))return // deleting someone else's message is moderation
  deleteCommunityMessage(message);res.status(204).end()
})
function deleteCommunityMessage(message){
  if(message.published_at)db.prepare("UPDATE community_messages SET content='[Original Message Deleted]',image_url='',attachments_json='[]',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE announcement_source_id=?").run(message.id)
  db.prepare('DELETE FROM community_messages WHERE id=?').run(message.id);removeUnreferencedMedia(message.image_url);notifyCommunity(message.community_id,{type:'community-messages-updated',communityId:message.community_id,channelId:message.channel_id});
}

// A reaction is one emoji, as the picker sends it: a single Unicode emoji (skin tones, ZWJ sequences, flags and keycaps
// included) or a custom emoji token, whose access validateSentEmojis has already checked.
const emojiGraphemes=new Intl.Segmenter('en',{granularity:'grapheme'})
const validReactionEmoji=value=>value.length<=40&&(/^:\d+_[a-z0-9_]+:$/.test(value)||[...emojiGraphemes.segment(value)].length===1&&(/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(value)||value.includes(String.fromCharCode(0x20e3))))
app.put('/api/community-messages/:id/reactions',requireUser,(req,res)=>{
  const message=db.prepare('SELECT cm.*,ch.community_id FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id WHERE cm.id=?').get(Number(req.params.id)),emoji=String(req.body.emoji||'').trim()
  if(!message)return res.status(404).json({error:'Message not found.'})
  if(denyRestricted(req,res,'messaging'))return
  const alreadyOnMessage=db.prepare('SELECT 1 FROM community_message_reactions WHERE message_id=? AND emoji=?').get(message.id,emoji)
  if(!mayToggleChannelReaction(req,message.community_id,message.channel_id,alreadyOnMessage))return denyPermission(res,'addReactions')
  if(!alreadyOnMessage){validateSentEmojis(req,res,()=>{});if(res.headersSent)return}
  if(!emoji)return res.status(400).json({error:'Choose a reaction.'})
  const exists=db.prepare('SELECT 1 FROM community_message_reactions WHERE message_id=? AND user_id=? AND emoji=?').get(message.id,req.user.id,emoji)
  // Reactions stored before this check can still be removed.
  if(!alreadyOnMessage&&!validReactionEmoji(emoji))return res.status(400).json({error:'Choose a reaction.'})
  if(exists)db.prepare('DELETE FROM community_message_reactions WHERE message_id=? AND user_id=? AND emoji=?').run(message.id,req.user.id,emoji)
  else db.prepare('INSERT INTO community_message_reactions(message_id,user_id,emoji) VALUES(?,?,?)').run(message.id,req.user.id,emoji)
  notifyCommunity(message.community_id,{type:'community-messages-updated',communityId:message.community_id,channelId:message.channel_id});res.status(204).end()
})

app.post('/api/communities/:id/invite',requireUser,(req,res)=>{
  const community=db.prepare('SELECT c.* FROM communities c JOIN community_members m ON m.community_id=c.id WHERE c.id=? AND m.user_id=?').get(Number(req.params.id),req.user.id)
  if(!community)return res.status(404).json({error:'Community not found.'})
  if(!can(community.id,req.user.id,'createInvites'))return denyPermission(res,'createInvites')
  const days=Math.max(0,Math.min(30,Number(req.body?.expiresDays??7)||0)),maxUses=Math.max(0,Math.min(100,Number(req.body?.maxUses)||0)),temporary=Number(Boolean(req.body?.temporary)),channelId=Number(req.body?.channelId)||db.prepare("SELECT id FROM community_channels WHERE community_id=? AND kind='text' ORDER BY position LIMIT 1").get(community.id)?.id||null
  if(channelId&&(!db.prepare('SELECT 1 FROM community_channels WHERE id=? AND community_id=?').get(channelId,community.id)||!can(community.id,req.user.id,'viewChannel',channelId)))return res.status(400).json({error:'Choose an accessible channel in this server.'})
  // A channel can turn invites off for a role or a person.
  if(channelId&&!can(community.id,req.user.id,'createInvites',channelId))return denyPermission(res,'createInvites')
  let code=inviteCode();while(db.prepare('SELECT 1 FROM community_invites WHERE code=?').get(code))code=inviteCode()
  const expiresAt=days?new Date(Date.now()+days*864e5).toISOString():''
  const result=db.prepare('INSERT INTO community_invites(community_id,creator_id,channel_id,code,max_uses,expires_at,temporary) VALUES(?,?,?,?,?,?,?)').run(community.id,req.user.id,channelId,code,maxUses,expiresAt,temporary)
  auditCommunity(community.id,req.user.id,'INVITE_CREATE',code,`${days||'Never'} days / ${maxUses||'Unlimited'} uses`)
  // In production the link uses the configured public origin, never the request's Host header.
  res.json({id:Number(result.lastInsertRowid),code,url:`${production?siteOrigin:`${req.protocol}://${req.get('host')}`}/invite/${code}`,expiresAt,maxUses,temporary:Boolean(temporary)})
})

app.get('/api/users/blocked',requireUser,(req,res)=>{const users=db.prepare('SELECT u.id,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl FROM user_blocks b JOIN users u ON u.id=b.blocked_id WHERE b.blocker_id=? ORDER BY u.display_name COLLATE NOCASE').all(req.user.id);res.json({userIds:users.map(user=>user.id),users})})
app.get('/api/users/:id/block',requireUser,(req,res)=>{
  const targetId=Number(req.params.id)
  res.json({self:targetId===req.user.id,blocked:Boolean(db.prepare('SELECT 1 FROM user_blocks WHERE blocker_id=? AND blocked_id=?').get(req.user.id,targetId))})
})
app.delete('/api/users/:id/block',requireUser,(req,res)=>{
  db.prepare('DELETE FROM user_blocks WHERE blocker_id=? AND blocked_id=?').run(req.user.id,Number(req.params.id))
  notifyFriendChange(req.user.id,Number(req.params.id));res.status(204).end()
})
app.post('/api/users/:id/block',requireUser,(req,res)=>{
  const targetId=Number(req.params.id)
  if(officialAccount.is(targetId))return res.status(400).json({error:'You can’t block Mooted. It only sends notices about your account.'})
  if(!targetId||targetId===req.user.id||isDeletedProfile(targetId)||isWebhookAccount(targetId)||!db.prepare('SELECT 1 FROM users WHERE id=?').get(targetId))return res.status(400).json({error:'Choose a valid user.'})
  const one=Math.min(targetId,req.user.id),two=Math.max(targetId,req.user.id)
  db.transaction(()=>{db.prepare('INSERT OR IGNORE INTO user_blocks(blocker_id,blocked_id) VALUES(?,?)').run(req.user.id,targetId);db.prepare('DELETE FROM friendships WHERE user_one_id=? AND user_two_id=?').run(one,two);db.prepare('DELETE FROM friend_requests WHERE (sender_id=? AND receiver_id=?) OR (sender_id=? AND receiver_id=?)').run(req.user.id,targetId,targetId,req.user.id)})()
  notifyFriendChange(req.user.id,targetId);notifyFriendProfiles(req.user.id,targetId);res.status(204).end()
})

const reports=registerReports({app,db,requireUser,themesEnabled:THEMES_ENABLED,blogPost:(viewer,id)=>profileBlog.reportable(viewer,id),dmMembership,communityMembership,forumChannel,can,notifyUsers,official:{id:officialAccount.id,send:(userId,text)=>notifyDm(officialAccount.send(userId,text))},supportOutcome:(ticketId,status,actorId)=>support.reportClosed(ticketId,status,actorId),siteOrigin,
 staffIds:()=>db.prepare('SELECT id,public_id,badges_json FROM users WHERE is_bot=0 AND deleted_at IS NULL').all().filter(hasStaffAccess).map(user=>user.id)});

db.exec(`CREATE TABLE IF NOT EXISTS plus_gifts(id INTEGER PRIMARY KEY AUTOINCREMENT,code TEXT UNIQUE NOT NULL,creator_id INTEGER NOT NULL REFERENCES users(id),period TEXT NOT NULL CHECK(period IN ('month','year')),created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,redeemed_by INTEGER REFERENCES users(id),redeemed_at TEXT,revoked_at TEXT)`)
const requireGiftStaff=(req,res,next)=>hasStaffAccess(req.user)?next():res.status(403).json({error:'Staff access required.'})
// Each gift is free Plus, so non-administrator staff mint a limited number per day.
const STAFF_DAILY_GIFTS=20,staffGiftCapReached=(user,quantity=1)=>!isMootedAdmin(user)&&db.prepare("SELECT COUNT(*) AS n FROM plus_gifts WHERE creator_id=? AND duration_days IS NULL AND datetime(created_at)>=datetime('now','-1 day')").get(user.id).n+quantity>STAFF_DAILY_GIFTS,giftCapError={error:'You have reached the daily gift limit. Ask an administrator for more.'}
if(!db.prepare('PRAGMA table_info(plus_gifts)').all().some(c=>c.name==='inventory_owner_id'))db.exec('ALTER TABLE plus_gifts ADD COLUMN inventory_owner_id INTEGER REFERENCES users(id)');
// Billing gifts: a free 5-day Plus gift link on every billing date for paying subscribers. Plus that came from a
// gift (or a staff grant) doesn't earn them. Idempotent per user and billing date; only billing dates after this
// perk launched count, so existing subscribers don't receive a backlog.
if(!db.prepare('PRAGMA table_info(plus_gifts)').all().some(c=>c.name==='duration_days'))db.exec('ALTER TABLE plus_gifts ADD COLUMN duration_days INTEGER');
db.exec('CREATE TABLE IF NOT EXISTS plus_billing_gifts(user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,billing_date TEXT NOT NULL,gift_id INTEGER NOT NULL REFERENCES plus_gifts(id),created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(user_id,billing_date))');
if(!db.prepare('SELECT 1 FROM app_migrations WHERE name=?').get('plus-billing-gifts-launch'))db.prepare('INSERT INTO app_migrations(name,ran_at) VALUES(?,?)').run('plus-billing-gifts-launch',new Date().toISOString());
const billingGiftsSince=new Date(db.prepare('SELECT ran_at FROM app_migrations WHERE name=?').get('plus-billing-gifts-launch').ran_at);
const giftPeriod=gift=>gift.duration_days?`${gift.duration_days}d`:gift.period;
const addGiftTime=(date,period)=>{const end=new Date(date),days=/^(\d+)d$/.exec(String(period||''));if(days){end.setUTCDate(end.getUTCDate()+Number(days[1]));return end}const day=end.getUTCDate();end.setUTCDate(1);end.setUTCMonth(end.getUTCMonth()+(period==='year'?12:1));end.setUTCDate(Math.min(day,new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()+1,0)).getUTCDate()));return end};
const latestBillingDate=(startedAt,billingPeriod,now=new Date())=>{const start=new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(startedAt)?startedAt:startedAt+'Z'),step=billingPeriod==='yearly'?12:1;if(Number.isNaN(start.getTime()))return null;let latest=null;for(let n=1;n<=1200;n++){const date=new Date(start),day=date.getUTCDate();date.setUTCDate(1);date.setUTCMonth(date.getUTCMonth()+n*step);date.setUTCDate(Math.min(day,new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate()));if(date>now)break;latest=date}return latest};
const grantBillingGifts=()=>{
 const subscriptions=db.prepare("SELECT user_id AS userId,billing_period AS billingPeriod,started_at AS startedAt FROM user_subscriptions WHERE status='active' AND started_at IS NOT NULL AND (provider_subscription_id<>'' OR billing_period IN ('monthly','yearly'))").all();
 for(const subscription of subscriptions){
  if(!hasMootedPlus(subscription.userId))continue;
  const date=latestBillingDate(subscription.startedAt,subscription.billingPeriod);if(!date||date<billingGiftsSince)continue;
  const billingDate=date.toISOString(),granted=db.transaction(()=>{if(db.prepare('SELECT 1 FROM plus_billing_gifts WHERE user_id=? AND billing_date=?').get(subscription.userId,billingDate))return null;const gift=db.prepare("INSERT INTO plus_gifts(code,creator_id,period,inventory_owner_id,duration_days) VALUES(?,?,'month',?,?)").run(crypto.randomBytes(16).toString('hex'),subscription.userId,subscription.userId,BILLING_GIFT_DAYS);db.prepare('INSERT INTO plus_billing_gifts(user_id,billing_date,gift_id) VALUES(?,?,?)').run(subscription.userId,billingDate,gift.lastInsertRowid);return Number(gift.lastInsertRowid)})();
  if(granted){notifyUsers([subscription.userId],{type:'plus-billing-gift',giftId:granted,days:BILLING_GIFT_DAYS});notifyUsers([subscription.userId],{type:'state-updated'})}
 }
};
setTimeout(()=>{try{grantBillingGifts()}catch(error){console.error('Billing gift check failed',error)}},0);
setInterval(()=>{try{grantBillingGifts()}catch(error){console.error('Billing gift check failed',error)}},60*1000).unref();
app.get('/api/gifts/inventory',requireUser,(req,res)=>{const before=Math.max(0,Number(req.query.before)||0),rows=db.prepare('SELECT * FROM plus_gifts WHERE COALESCE(inventory_owner_id,creator_id)=? AND redeemed_by IS NULL AND (?=0 OR id<?) ORDER BY id DESC LIMIT 101').all(req.user.id,before,before);res.json({gifts:rows.slice(0,100).map(giftJson),hasMore:rows.length>100,storeUrl:plusStoreUrl(process.env.KOFI_PLUS_PRODUCT_CODE)})});
app.delete('/api/gifts/inventory/:id',requireUser,(req,res)=>{const r=db.prepare('UPDATE plus_gifts SET revoked_at=CURRENT_TIMESTAMP WHERE id=? AND COALESCE(inventory_owner_id,creator_id)=? AND redeemed_by IS NULL AND revoked_at IS NULL').run(Number(req.params.id),req.user.id);if(!r.changes)return res.status(409).json({error:'This gift is unavailable.'});res.status(204).end()});
app.post('/api/gifts/inventory/:id/regenerate',requireUser,(req,res)=>{const gift=db.prepare('SELECT * FROM plus_gifts WHERE id=? AND COALESCE(inventory_owner_id,creator_id)=?').get(Number(req.params.id),req.user.id);if(!gift||gift.redeemed_by||!gift.revoked_at)return res.status(409).json({error:'Only revoked, unclaimed gifts can be regenerated.'});const code=crypto.randomBytes(16).toString('hex');db.transaction(()=>{db.prepare('UPDATE plus_gifts SET code=?,revoked_at=NULL WHERE id=?').run(code,gift.id)})();res.json({gift:giftJson(db.prepare('SELECT * FROM plus_gifts WHERE id=?').get(gift.id))})});
app.post('/api/staff/users/:id/gifts',requireUser,(req,res,next)=>{if(!hasStaffAccess(req.user))return res.status(403).json({error:'Staff access required.'});next()},(req,res)=>{const id=Number(req.params.id);if(!db.prepare('SELECT id FROM users WHERE id=?').get(id))return res.status(404).json({error:'Account not found.'});if(id===req.user.id&&!isMootedAdmin(req.user))return res.status(403).json({error:'Ask an administrator to add gifts to your own inventory.'});const period=req.body.period,quantity=Number(req.body.quantity??1);if(!['month','year'].includes(period)||!Number.isInteger(quantity)||quantity<1||quantity>20)return res.status(400).json({error:'Choose a month or year and 1–20 gifts.'});if(staffGiftCapReached(req.user,quantity))return res.status(429).json(giftCapError);db.transaction(()=>{for(let n=0;n<quantity;n++)db.prepare('INSERT INTO plus_gifts(code,creator_id,period,inventory_owner_id) VALUES(?,?,?,?)').run(crypto.randomBytes(16).toString('hex'),req.user.id,period,id)})();notifyUsers([id],{type:'state-updated'});res.status(201).json({added:quantity,period})});
const giftJson=row=>({id:row.id,code:row.code,period:row.duration_days?'days':row.period,durationDays:row.duration_days||null,billingGift:Boolean(row.duration_days),createdAt:row.created_at,redeemedAt:row.redeemed_at,revokedAt:row.revoked_at})
app.get('/api/staff/gifts',requireUser,requireGiftStaff,(req,res)=>{const before=Math.max(0,Number(req.query.before)||0),rows=db.prepare('SELECT * FROM plus_gifts WHERE creator_id=? AND redeemed_by IS NULL AND (?=0 OR id<?) ORDER BY id DESC LIMIT 101').all(req.user.id,before,before);res.json({gifts:rows.slice(0,100).map(giftJson),hasMore:rows.length>100})})
app.post('/api/staff/gifts',requireUser,requireGiftStaff,(req,res)=>{const period=req.body.period;if(!['month','year'].includes(period))return res.status(400).json({error:'Choose one month or one year.'});if(staffGiftCapReached(req.user))return res.status(429).json(giftCapError);const code=crypto.randomBytes(16).toString('hex'),result=db.prepare('INSERT INTO plus_gifts(code,creator_id,period) VALUES(?,?,?)').run(code,req.user.id,period);res.status(201).json({gift:giftJson(db.prepare('SELECT * FROM plus_gifts WHERE id=?').get(result.lastInsertRowid))})})
app.delete('/api/staff/gifts/:id',requireUser,requireGiftStaff,(req,res)=>{const result=db.prepare('UPDATE plus_gifts SET revoked_at=CURRENT_TIMESTAMP WHERE id=? AND creator_id=? AND redeemed_by IS NULL AND revoked_at IS NULL').run(Number(req.params.id),req.user.id);if(!result.changes)return res.status(409).json({error:'This gift is redeemed, revoked, or unavailable.'});res.status(204).end()})
app.post('/api/staff/gifts/:id/regenerate',requireUser,requireGiftStaff,(req,res)=>{
 const gift=db.prepare('SELECT * FROM plus_gifts WHERE id=? AND creator_id=?').get(Number(req.params.id),req.user.id);
 if(!gift||gift.redeemed_by||!gift.revoked_at)return res.status(409).json({error:'Only your revoked, unclaimed gifts can receive a new link.'});
 if(staffGiftCapReached(req.user))return res.status(429).json(giftCapError);
 const code=crypto.randomBytes(16).toString('hex');
 const replacement=db.transaction(()=>{
  const result=db.prepare('INSERT INTO plus_gifts(code,creator_id,period) VALUES(?,?,?)').run(code,req.user.id,gift.period);
  db.prepare('DELETE FROM plus_gifts WHERE id=? AND creator_id=? AND revoked_at IS NOT NULL AND redeemed_by IS NULL').run(gift.id,req.user.id);
  return giftJson(db.prepare('SELECT * FROM plus_gifts WHERE id=?').get(result.lastInsertRowid));
 })();res.status(201).json({gift:replacement});
});
const kofiGiftQuantity=registerKofiPlus({app,db,siteOrigin});
const giftCode=value=>String(value||'').trim().split(/[?&]gift=|\/gift\//).at(-1).split(/[&#\s)\]]/)[0]
app.get('/api/gifts/:code',(req,res)=>{const gift=db.prepare('SELECT g.id,g.period,g.duration_days,g.redeemed_at,g.revoked_at,u.display_name FROM plus_gifts g JOIN users u ON u.id=g.creator_id WHERE g.code=?').get(String(req.params.code));if(!gift||gift.revoked_at)return res.status(404).json({error:'This gift is unavailable.'});res.json({period:gift.duration_days?'days':gift.period,durationDays:gift.duration_days||null,sender:kofiGiftQuantity(gift.id)?'Mooted':gift.display_name,purchasedMonths:kofiGiftQuantity(gift.id)||undefined,redeemed:Boolean(gift.redeemed_at)})})
app.post('/api/gifts/redeem',requireUser,(req,res)=>{const code=giftCode(req.body.code);if(!/^(?:[A-Za-z0-9]{32}|[A-Za-z0-9_-]{24})$/.test(code))return res.status(400).json({error:'Enter a valid gift code or link.'});try{const redeemed=db.transaction(()=>{const gift=db.prepare('SELECT * FROM plus_gifts WHERE code=?').get(code);if(!gift||gift.redeemed_by||gift.revoked_at)throw Error('This gift is invalid, already redeemed, or revoked.');if(gift.duration_days&&gift.creator_id===req.user.id)throw Error('This is your billing gift. Share the link with a friend; it can’t be redeemed on your own account.');const purchasedMonths=kofiGiftQuantity?.(gift.id)||0;if(!purchasedMonths&&!gift.duration_days&&gift.creator_id===req.user.id&&!isMootedAdmin(req.user))throw Error('Staff gifts you created must be redeemed by someone else.');const subscription=subscriptionForUser(req.user.id);if(hasMootedPlus(req.user.id)&&!subscription.endsAt)throw Error('Your account already has unlimited Plus.');const now=new Date(),base=hasMootedPlus(req.user.id)?new Date(subscription.endsAt):new Date(now),day=base.getUTCDate(),creditStartsAt=base.toISOString();for(let period=0;period<(purchasedMonths||1);period++)base.setTime(addGiftTime(base,giftPeriod(gift)).getTime());db.prepare('UPDATE plus_gifts SET redeemed_by=?,redeemed_at=CURRENT_TIMESTAMP WHERE id=? AND redeemed_by IS NULL').run(req.user.id,gift.id);db.prepare("INSERT INTO user_subscriptions(user_id,status,billing_period,started_at,ends_at) VALUES(?,'active',?,?,?) ON CONFLICT(user_id) DO UPDATE SET status='active',billing_period=CASE WHEN user_subscriptions.status='active' AND (user_subscriptions.provider_subscription_id<>'' OR user_subscriptions.billing_period IN ('monthly','yearly')) THEN user_subscriptions.billing_period ELSE excluded.billing_period END,started_at=excluded.started_at,ends_at=excluded.ends_at,updated_at=CURRENT_TIMESTAMP").run(req.user.id,'gift-'+giftPeriod(gift),hasMootedPlus(req.user.id)?subscription.startedAt:now.toISOString(),base.toISOString());db.prepare('INSERT INTO subscription_gift_credits(gift_id,user_id,period,starts_at,ends_at) VALUES(?,?,?,?,?)').run(gift.id,req.user.id,giftPeriod(gift),creditStartsAt,base.toISOString());return {period:giftPeriod(gift),endsAt:base.toISOString(),creatorId:gift.creator_id}})();const updated=db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id);notifyUsers([...new Set([req.user.id,...friendIds(req.user.id),...communityPeerIds(req.user.id)])],{type:'profile-updated',userId:updated.id,badges:userBadges(updated),plusSince:plusSinceForUser(updated.id),bannerUrl:profileBannerFor(updated)});notifyUsers([redeemed.creatorId],{type:'state-updated'});res.json({period:redeemed.period,endsAt:redeemed.endsAt,user:publicUser(updated)})}catch(error){res.status(409).json({error:error.message})}})

const requireStaff=(req,res,next)=>hasStaffAccess(req.user)?next():res.status(403).json({error:'Staff access required.'})
if (production) {
  app.get('/status', (_req, res) => res.redirect(302, publicStatusOrigin));
  app.get('/api/status', (req, res) => relayStatus(req, res, '/api/status'));
  app.post('/api/staff/status/incidents', requireUser, requireStaff, (req, res) =>
    relayStatus(req, res, '/api/staff/status/incidents'));
  app.post('/api/staff/status/incidents/:id/updates', requireUser, requireStaff, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(404).json({ error: 'Incident not found.' });
    return relayStatus(req, res, '/api/staff/status/incidents/' + id + '/updates');
  });
}

const staffTools=registerStaffTools({app,db,requireUser,requireStaff,moderationFor,reportsClosed:reports.closed});registerStaffStatistics({app,db,requireUser,requireStaff});
registerStaffDashboard({app,db,describeAction:staffTools.describe,currentUser,hasStaffAccess,requireUser,requireStaff,root,moderationFor,notifyUsers,socketClients,retireAccount,clearPasskeys:passkeys.clear,mailEnabled:authEmailEnabled,siteOrigin});
registerDataBackup({app,db,dataDir,requireUser,requireStaff,confirmIdentity,accountNotice,sealsTwoFactor:Boolean(totpKey)});
registerDesktopReleases({app,requireUser,requireStaff,releaseDir:desktopReleaseDir});
// Support requests (/support) and the public bug board (/bugs).
const caseFiles=installCaseFiles({db,dataDir});
const support=registerSupport({app,db,fileReport:reports.fromSupport,currentUser,requireUser,requireStaff,moderationFor,notifyUsers,files:caseFiles,sendEmail:sendAccountEmail,mailEnabled:authEmailEnabled||!production&&Boolean(process.env.MOOTED_RESEND_URL)/* a stand-in, in tests */,siteOrigin,production});
registerBugs({app,db,currentUser,requireUser,requireStaff,denyRestricted,notifyUsers,files:caseFiles,onStatus:support.bugChanged});
// Applying for the Verified Moderator badge (/moderators).
registerModeratorApplications({app,db,requireUser,requireStaff,moderationFor,siteOrigin,isAdmin:isMootedAdmin,
 badgesOf:id=>userBadges(db.prepare('SELECT * FROM users WHERE id=?').get(id)),send:(userId,text)=>notifyDm(officialAccount.send(userId,text)),
 giveBadge:id=>{let badges=[];try{badges=JSON.parse(db.prepare('SELECT badges_json FROM users WHERE id=?').pluck().get(id)||'[]')}catch{}db.prepare('UPDATE users SET badges_json=? WHERE id=?').run(JSON.stringify([...new Set([...badges,'moderator'])]),id);notifyProfileUpdated(db.prepare('SELECT * FROM users WHERE id=?').get(id))}});
const tidyCases=()=>{try{support.tidy();caseFiles.sweep()}catch(error){console.warn('Support upkeep failed:',error.message)}};
tidyCases();setInterval(tidyCases,15*60_000).unref();
const mayViewDetails=(viewerId,id)=>{const row=db.prepare('SELECT * FROM users WHERE id=? AND deleted_at IS NULL').get(id);return Boolean(row)&&!usersBlocked(db,viewerId,id)&&knownUser(viewerId,id)&&maySeeDetails(row,viewerId)};
const twitch=registerTwitchConnections({app,db,requireUser,siteOrigin,sessionKey:req=>tokenHash(req.cookies[cookieName]),notifyUsers,audience:id=>[...new Set([id,...friendIds(id),...communityPeerIds(id)])],isOnline:id=>socketClients.has(id),isInvisible:id=>db.prepare('SELECT status FROM users WHERE id=?').get(id)?.status==='invisible'});
const richPresence=registerRichPresence({app,db,streamFor:twitch.streamFor,requireUser,notifyUsers,friendIds,communityPeerIds,socketClients,mayView:mayViewDetails});
const profileBlog=registerProfileBlog({app,db,requireUser,requireStaff,isStaff:hasStaffAccess,mayView:mayViewDetails,denyRestricted});
registerProfileWidgets({app,db,requireUser,upload:communityBannerUpload,compress:compressCommunityImage,discard:file=>fs.rm(file.path,{force:true},()=>{}),purge:purgeDiscardedUploads,mayView:mayViewDetails,github:githubProfile,games:registerIgdb({app,requireUser,recentNames:id=>db.prepare('SELECT name FROM recent_games WHERE user_id=? ORDER BY last_played DESC LIMIT 5').all(id).map(row=>row.name)})});
setInterval(()=>{
  const expired=db.prepare("SELECT user_id FROM user_subscriptions WHERE status='active' AND ends_at IS NOT NULL AND datetime(ends_at)<=datetime('now')").all()
  for(const row of expired){
    db.prepare("UPDATE user_subscriptions SET status='expired',updated_at=CURRENT_TIMESTAMP WHERE user_id=?").run(row.user_id)
    const user=db.prepare('SELECT * FROM users WHERE id=?').get(row.user_id)
    const peers=[...new Set([user.id,...friendIds(user.id),...communityPeerIds(user.id)])]
    notifyUsers(peers,{type:'profile-updated',userId:user.id,badges:userBadges(user),plusSince:plusSinceForUser(user.id),bannerUrl:profileBannerFor(user)})
    notifyUsers(peers,{type:'state-updated'})
  }
},30000).unref()
app.get('/api/staff/users',requireUser,requireStaff,(req,res)=>{
  const users=db.prepare('SELECT id,public_id AS publicId,username,display_name AS displayName,avatar_url AS avatarUrl,badges_json AS badgesJson,is_bot AS bot,created_at AS createdAt FROM users WHERE deleted_at IS NULL AND bot_verified<>2 AND email NOT LIKE \'webhook-%@webhooks.mooted.invalid\' ORDER BY display_name COLLATE NOCASE,id').all().map(user=>({...user,bot:Boolean(user.bot),staff:hasStaffAccess(user),standing:staffTools.standing(user.id),badges:userBadges(user),plusSince:plusSinceForUser(user.id),subscription:subscriptionForUser(user.id),entitlements:plusEntitlements(user.id),badgesJson:undefined}))
  res.json({users})
})
// Staff cannot grant themselves Plus and get only the public profile of the target back.
app.post('/api/staff/users/:id/plus',requireUser,requireStaff,(req,res)=>{const id=Number(req.params.id),user=db.prepare('SELECT * FROM users WHERE id=?').get(id);if(!user)return res.status(404).json({error:'Account not found.'});if(id===req.user.id&&!isMootedAdmin(req.user))return res.status(403).json({error:'Ask an administrator to change your own Plus membership.'});const provider=db.prepare('SELECT provider_subscription_id FROM user_subscriptions WHERE user_id=?').get(id);if(provider?.provider_subscription_id)return res.status(409).json({error:'This membership must be managed through its payment provider.'});const action=req.body.action,subscription=subscriptionForUser(id),active=hasMootedPlus(id);if(['cancel','resume'].includes(action)){if(!active||!subscription.endsAt)return res.status(409).json({error:'There is no finite active membership to update.'});db.prepare('UPDATE user_subscriptions SET cancel_at_end=?,updated_at=CURRENT_TIMESTAMP WHERE user_id=?').run(action==='cancel'?1:0,id)}else if(action==='remove'){db.prepare("UPDATE user_subscriptions SET status='inactive',cancel_at_end=0,updated_at=CURRENT_TIMESTAMP WHERE user_id=?").run(id)}else if(['month','year'].includes(action)){if(active&&!subscription.endsAt)return res.status(409).json({error:'This account already has permanent Plus.'});const now=new Date(),end=active?new Date(subscription.endsAt):new Date(now),day=end.getUTCDate();end.setUTCDate(1);end.setUTCMonth(end.getUTCMonth()+(action==='year'?12:1));end.setUTCDate(Math.min(day,new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()+1,0)).getUTCDate()));db.prepare("INSERT INTO user_subscriptions(user_id,status,billing_period,started_at,ends_at,cancel_at_end) VALUES(?,'active','staff-grant',?,?,0) ON CONFLICT(user_id) DO UPDATE SET status='active',billing_period='staff-grant',started_at=excluded.started_at,ends_at=excluded.ends_at,cancel_at_end=0,updated_at=CURRENT_TIMESTAMP").run(id,active?subscription.startedAt:now.toISOString(),end.toISOString())}else return res.status(400).json({error:'Choose a valid Plus action.'});const updated=db.prepare('SELECT * FROM users WHERE id=?').get(id);notifyUsers([...new Set([id,...friendIds(id),...communityPeerIds(id)])],{type:'profile-updated',userId:id,badges:userBadges(updated),plusSince:plusSinceForUser(id)});notifyUsers([id],{type:'state-updated'});res.json({subscription:subscriptionForUser(id),user:fullDmUser(updated)})});
app.patch('/api/staff/users/:id/subscription',requireUser,requireStaff,(req,res)=>{
  const user=db.prepare('SELECT * FROM users WHERE id=?').get(Number(req.params.id));if(!user)return res.status(404).json({error:'User not found.'})
  if(user.id===req.user.id&&!isMootedAdmin(req.user))return res.status(403).json({error:'Ask an administrator to change your own Plus membership.'})
  if(db.prepare('SELECT provider_subscription_id FROM user_subscriptions WHERE user_id=?').get(user.id)?.provider_subscription_id)return res.status(409).json({error:'This membership must be managed through its payment provider.'})
  if(typeof req.body.active!=='boolean')return res.status(400).json({error:'Choose whether Plus is active.'})
  const days=req.body.days===undefined?null:Number(req.body.days)
  if(days!==null&&(!Number.isInteger(days)||days<1||days>3650))return res.status(400).json({error:'Duration must be 1–3650 days.'})
  const startedAt=new Date().toISOString(),endsAt=req.body.active&&days?new Date(Date.now()+days*864e5).toISOString():null
  db.prepare("INSERT INTO user_subscriptions(user_id,status,billing_period,started_at,ends_at) VALUES(?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET status=excluded.status,billing_period=excluded.billing_period,started_at=excluded.started_at,ends_at=excluded.ends_at,updated_at=CURRENT_TIMESTAMP").run(user.id,req.body.active?'active':'inactive','staff-grant',startedAt,endsAt)
  notifyUsers([...new Set([user.id,...friendIds(user.id),...communityPeerIds(user.id)])],{type:'profile-updated',userId:user.id,badges:userBadges(user),plusSince:plusSinceForUser(user.id),bannerUrl:profileBannerFor(user)})
  res.json({user:fullDmUser(user),subscription:subscriptionForUser(user.id)})
})
app.patch('/api/staff/users/:id/badges',requireUser,requireStaff,(req,res)=>{
  const user=db.prepare('SELECT id,public_id,badges_json AS badgesJson FROM users WHERE id=?').get(Number(req.params.id));if(!user)return res.status(404).json({error:'User not found.'})
  if(!Array.isArray(req.body.badges)||req.body.badges.some(b=>![...givenBadges,'bot-developer','plus','staff'].includes(b)))return res.status(400).json({error:'Choose valid profile badges.'});const requested=req.body.badges,badges=[...new Set(requested.filter(badge=>givenBadges.includes(badge)))]
  // Only administrators may edit their own badges.
  if(user.id===req.user.id&&!isMootedAdmin(req.user))return res.status(403).json({error:'Ask an administrator to change your own badges.'})
  // The staff badge given here is only a picture on the profile. Real staff wear it anyway, so theirs is left as it is.
  const hadStaffBadge=savedBadges(user).includes(staffBadgeForShow),wantsStaffBadge=hasStaffAccess(user)?hadStaffBadge:requested.includes('staff')
  if(wantsStaffBadge!==hadStaffBadge&&!isMootedAdmin(req.user))return res.status(403).json({error:'Only an administrator can give or remove the staff badge.'})
  if(wantsStaffBadge)badges.push(staffBadgeForShow)
  db.transaction(()=>{db.prepare('UPDATE users SET badges_json=? WHERE id=?').run(JSON.stringify(badges),user.id);const developer=requested.includes('bot-developer');if(developer!==isBotDeveloper(user.id))db.prepare("INSERT INTO user_badge_overrides(user_id,badge,enabled) VALUES(?,'bot-developer',?) ON CONFLICT(user_id,badge) DO UPDATE SET enabled=excluded.enabled").run(user.id,Number(developer))})();purgeDiscardedUploads();const effective=userBadges({...user,badgesJson:JSON.stringify(badges)});notifyUsers([...new Set([user.id,...friendIds(user.id),...communityPeerIds(user.id)])],{type:'profile-updated',userId:user.id,badges:effective});res.json({badges:effective})
})
app.get('/api/staff/community-updates',requireUser,requireStaff,(req,res)=>{
  const updates=db.prepare(`SELECT update_log.id,update_log.content,update_log.delivered_count AS deliveredCount,update_log.created_at AS createdAt,user.display_name AS authorName
    FROM staff_community_updates update_log JOIN users user ON user.id=update_log.author_id ORDER BY update_log.id DESC LIMIT 30`).all()
  const reach=db.prepare("SELECT COUNT(*) AS n FROM communities c JOIN community_channels ch ON ch.id=CAST(json_extract(c.settings_json,'$.updatesChannelId') AS INTEGER) AND ch.community_id=c.id AND ch.kind='text'").get().n
  res.json({updates,reach})
})
app.post('/api/staff/community-updates',requireUser,requireStaff,(req,res)=>{
  const content=String(req.body.content||'').trim()
  if(!content||content.length>2000)return res.status(400).json({error:'Updates must be between 1 and 2,000 characters.'})
  const destinations=db.prepare("SELECT c.id AS communityId,ch.id AS channelId FROM communities c JOIN community_channels ch ON ch.id=CAST(json_extract(c.settings_json,'$.updatesChannelId') AS INTEGER) AND ch.community_id=c.id AND ch.kind='text'").all()
  db.transaction(()=>{
    const insert=db.prepare('INSERT INTO community_messages(channel_id,user_id,content) VALUES(?,?,?)')
    for(const destination of destinations){insert.run(destination.channelId,req.user.id,content);auditCommunity(destination.communityId,req.user.id,'COMMUNITY_SYSTEM_UPDATE','Mooted Community Update')}
    db.prepare('INSERT INTO staff_community_updates(author_id,content,delivered_count) VALUES(?,?,?)').run(req.user.id,content,destinations.length)
  })()
  for(const destination of destinations)notifyCommunity(destination.communityId,{type:'community-messages-updated',communityId:destination.communityId,channelId:destination.channelId})
  res.status(201).json({deliveredCount:destinations.length})
})
app.get('/api/staff/communities',requireUser,requireStaff,(req,res)=>{
  const communities=db.prepare(`SELECT c.id,c.public_id AS publicId,c.name,c.icon_url AS iconUrl,c.verified,c.settings_json AS settingsJson,c.created_at AS createdAt,
    u.display_name AS ownerName,u.username AS ownerUsername,COUNT(m.user_id) AS memberCount
    FROM communities c JOIN users u ON u.id=c.owner_id LEFT JOIN community_members m ON m.community_id=c.id
    GROUP BY c.id ORDER BY c.verified DESC,c.name COLLATE NOCASE`).all().map(community=>{const settings=JSON.parse(community.settingsJson||'{}');return{...community,settingsJson:undefined,verified:Boolean(community.verified),discoverable:Boolean(settings.discoverable)}})
  res.json({communities})
})
app.patch('/api/staff/communities/:id',requireUser,requireStaff,(req,res)=>{
  const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
  if(!community)return res.status(404).json({error:'Community not found.'})
  const verified=req.body.verified===undefined?Boolean(community.verified):Boolean(req.body.verified),settings={...JSON.parse(community.settings_json||'{}')}
  if(req.body.discoverable!==undefined)settings.discoverable=Boolean(req.body.discoverable)
  // Staff can stop new people joining during a raid. The server's own managers can start invites again.
  const pause=typeof req.body.invitesPaused==='boolean'&&req.body.invitesPaused!==invitesPaused(community)?req.body.invitesPaused:null
  if(pause)settings.invitesPaused=true;else if(pause===false)delete settings.invitesPaused
  db.transaction(()=>{
    if(pause!==null)auditCommunity(community.id,req.user.id,pause?'INVITES_PAUSE':'INVITES_RESUME',community.name)
    db.prepare('UPDATE communities SET verified=?,settings_json=? WHERE id=?').run(Number(verified),JSON.stringify(settings),community.id)
    // Discovery listing follows the latest application, which only staff can approve, not the owner-writable settings flag.
    if(req.body.discoverable===false){const latest=db.prepare('SELECT id,status FROM discovery_applications WHERE community_id=? ORDER BY id DESC LIMIT 1').get(community.id);if(latest&&latest.status!=='denied')db.prepare("UPDATE discovery_applications SET status='denied',staff_note=?,reviewer_id=?,reviewed_at=CURRENT_TIMESTAMP WHERE id=?").run('Removed from Discovery by staff',req.user.id,latest.id)}
    if(settings.discoverable&&db.prepare('SELECT status FROM discovery_applications WHERE community_id=? ORDER BY id DESC LIMIT 1').get(community.id)?.status!=='approved')db.prepare("INSERT INTO discovery_applications(community_id,applicant_id,community_type,description,primary_language,tags_json,accepted_terms,status,staff_note,reviewer_id,reviewed_at) VALUES(?,?,? ,?,?,?,1,'approved','Granted directly through Server Management',?,CURRENT_TIMESTAMP)").run(community.id,community.owner_id,'other',community.description||`${community.name} community`,'English','[]',req.user.id)
  })()
  notifyCommunity(community.id,{type:'communities-updated',communityId:community.id})
  res.json({community:communitySummary(db.prepare('SELECT * FROM communities WHERE id=?').get(community.id),req.user.id)})
})
app.get('/api/staff/discovery-applications',requireUser,requireStaff,(req,res)=>{
  const applications=db.prepare(`SELECT da.id,da.community_id AS communityId,da.community_type AS communityType,da.description,da.primary_language AS primaryLanguage,da.tags_json AS tagsJson,da.status,da.staff_note AS staffNote,da.created_at AS createdAt,da.reviewed_at AS reviewedAt,c.public_id AS communityPublicId,c.name AS communityName,c.icon_url AS communityIcon,u.display_name AS applicantName,u.username AS applicantUsername,(SELECT COUNT(*) FROM community_members cm WHERE cm.community_id=c.id) AS memberCount FROM discovery_applications da JOIN communities c ON c.id=da.community_id JOIN users u ON u.id=da.applicant_id ORDER BY CASE da.status WHEN 'pending' THEN 0 ELSE 1 END,da.id DESC`).all().map(application=>({...application,tags:JSON.parse(application.tagsJson||'[]'),tagsJson:undefined}))
  res.json({applications})
})
app.patch('/api/staff/discovery-applications/:id',requireUser,requireStaff,(req,res)=>{
  const application=db.prepare('SELECT da.*,c.settings_json FROM discovery_applications da JOIN communities c ON c.id=da.community_id WHERE da.id=?').get(Number(req.params.id))
  if(!application)return res.status(404).json({error:'Discovery application not found.'})
  const latest=db.prepare('SELECT id FROM discovery_applications WHERE community_id=? ORDER BY id DESC LIMIT 1').get(application.community_id);if(latest.id!==application.id)return res.status(409).json({error:'A newer application exists. Manage the latest application for this community.'})
  const status=String(req.body.status||''),staffNote=String(req.body.staffNote||'').trim().slice(0,1000)
  if(!['approved','denied'].includes(status))return res.status(400).json({error:'Choose approve or deny.'})
  db.transaction(()=>{db.prepare('UPDATE discovery_applications SET status=?,staff_note=?,reviewer_id=?,reviewed_at=CURRENT_TIMESTAMP WHERE id=?').run(status,staffNote,req.user.id,application.id);const settings={...JSON.parse(application.settings_json||'{}'),discoverable:status==='approved'};db.prepare('UPDATE communities SET settings_json=? WHERE id=?').run(JSON.stringify(settings),application.community_id)})()
  notifyCommunity(application.community_id,{type:'communities-updated',communityId:application.community_id})
  res.json({status})
})
app.get('/api/staff/reports',requireUser,requireStaff,(req,res)=>{
  const rows=db.prepare(`SELECT ${reports.kindSql} AS reportType,r.reporter_id AS reporterId,r.category,r.detail,r.priority,r.subject_key AS subjectKey,r.context_json AS contextJson,r.support_ticket_id AS supportTicketId,r.message_snapshot AS snapshot,COALESCE(cm.content,dm.content) AS currentContent,r.id,r.reason,r.details,r.status,r.created_at AS createdAt,r.message_id AS messageId,r.community_id AS communityId,c.name AS communityName,reporter.display_name AS reporterName,target.id AS targetId,target.public_id AS targetPublicId,target.username AS targetUsername,target.display_name AS targetName,COALESCE(NULLIF(r.message_snapshot,''),cm.content,dm.content) AS messageContent,r.direct_message_id AS directMessageId,um.status AS accountStatus,um.restrictions_json AS restrictionsJson,um.reason AS moderationReason,um.expires_at AS moderationExpiresAt FROM reports r JOIN users reporter ON reporter.id=r.reporter_id LEFT JOIN communities c ON c.id=r.community_id LEFT JOIN users target ON target.id=r.reported_user_id LEFT JOIN community_messages cm ON cm.id=r.message_id LEFT JOIN direct_messages dm ON dm.id=r.direct_message_id LEFT JOIN user_moderation um ON um.user_id=target.id ORDER BY CASE r.status WHEN 'open' THEN 0 ELSE 1 END,r.id DESC LIMIT 500`).all().map(report=>{const target=report.reportType==='profile'&&report.targetId?db.prepare('SELECT * FROM users WHERE id=?').get(report.targetId):null;return {...report,...reports.staffRow(report),...staffTools.reportWork(report),targetProfile:target?fullDmUser(target):null,restrictions:JSON.parse(report.restrictionsJson||'{}'),restrictionsJson:undefined}})
  res.json({reports:rows})
})
// Staff take down the message a report is about. The report keeps its copy.
app.post('/api/staff/reports/:id/remove-message',requireUser,requireStaff,(req,res)=>{
  const report=db.prepare('SELECT message_id,direct_message_id FROM reports WHERE id=?').get(Number(req.params.id));if(!report)return res.status(404).json({error:'Report not found.'})
  const community=report.message_id&&db.prepare('SELECT cm.*,ch.community_id FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id WHERE cm.id=?').get(report.message_id),direct=report.direct_message_id&&db.prepare('SELECT * FROM direct_messages WHERE id=?').get(report.direct_message_id)
  if(!community&&!direct)return res.status(409).json({error:'This message has already been deleted.'})
  if(community)deleteCommunityMessage(community);else deleteDirectMessage(direct)
  res.status(204).end()
})
app.patch('/api/staff/reports/:id',requireUser,requireStaff,(req,res)=>{const status=req.body.status;if(!['open','resolved','dismissed'].includes(status))return res.status(400).json({error:'Choose a valid report status.'});const result=db.prepare('UPDATE reports SET status=? WHERE id=?').run(status,Number(req.params.id));if(!result.changes)return res.status(404).json({error:'Report not found.'});res.status(204).end()})
app.post('/api/staff/users/:id/moderation',requireUser,requireStaff,(req,res)=>{
  const userId=Number(req.params.id),target=db.prepare('SELECT id,public_id,username,badges_json FROM users WHERE id=?').get(userId)
  if(!target)return res.status(404).json({error:'Account not found.'});if(hasStaffAccess(target))return res.status(403).json({error:'Staff accounts are protected from moderation. Choose a non-staff account.'})
  const action=String(req.body.action||''),reason=String(req.body.reason||'Staff moderation action').trim().slice(0,500),hours=Math.max(1,Math.min(8760,Number(req.body.hours)||24)),current=moderationFor(userId)||{status:'active',restrictions:{}}
  let status=current.status||'active',restrictions={...current.restrictions},expiresAt=current.expires_at||null
  const restrictionExpiries={...(current.restrictionExpiries||{})};
  const duration=req.body.durationSeconds;
  if(duration!=null&&(!Number.isInteger(duration)||duration<60||duration>31536000))return res.status(400).json({error:'Restriction duration must be between 1 minute and 365 days.'});
  if(action==='restrictMessaging')restrictions.messaging=true
  else if(action==='restrictCommunities')restrictions.communities=true
  else if(action==='unrestrictMessaging'){delete restrictions.messaging;delete restrictionExpiries.messaging}
  else if(action==='unrestrictCommunities'){delete restrictions.communities;delete restrictionExpiries.communities}
  else if(action==='unrestrict'){restrictions={};for(const key of Object.keys(restrictionExpiries))delete restrictionExpiries[key]}
  else if(action==='suspend'){status='suspended';expiresAt=new Date(Date.now()+hours*3600000).toISOString()}
  else if(action==='ban'){status='banned';expiresAt=null}
  else if(action==='clear'){status='active';restrictions={};expiresAt=null}
  else return res.status(400).json({error:'Unknown moderation action.'})
  if(action==='clear')for(const key of Object.keys(restrictionExpiries))delete restrictionExpiries[key];
  if(['restrictMessaging','restrictCommunities'].includes(action))restrictionExpiries[action==='restrictMessaging'?'messaging':'communities']=duration==null?null:new Date(Date.now()+duration*1000).toISOString();
  db.prepare(`INSERT INTO user_moderation(user_id,status,restrictions_json,reason,expires_at,moderator_id,updated_at,banned_at) VALUES(?,?,?,?,?,?,CURRENT_TIMESTAMP,?) ON CONFLICT(user_id) DO UPDATE SET status=excluded.status,restrictions_json=excluded.restrictions_json,reason=excluded.reason,expires_at=excluded.expires_at,moderator_id=excluded.moderator_id,updated_at=CURRENT_TIMESTAMP,banned_at=excluded.banned_at`).run(userId,status,JSON.stringify(restrictions),reason,expiresAt,req.user.id,status==='banned'?(current.status==='banned'?(current.banned_at||current.updated_at):new Date().toISOString()):null)
  db.prepare('UPDATE user_moderation SET restriction_expiries_json=? WHERE user_id=?').run(JSON.stringify(restrictionExpiries),userId);
  if(['suspended','banned'].includes(status)){db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId);for(const socket of socketClients.get(userId)||[])socket.close(1008,'Account access revoked')}
  if(action==='clear'||action==='unrestrict')db.prepare('UPDATE account_violations SET cleared_at=CURRENT_TIMESTAMP WHERE user_id=? AND cleared_at IS NULL').run(userId);else if(['unrestrictMessaging','unrestrictCommunities'].includes(action))db.prepare('UPDATE account_violations SET cleared_at=CURRENT_TIMESTAMP WHERE user_id=? AND action=? AND cleared_at IS NULL').run(userId,action==='unrestrictMessaging'?'restrictMessaging':'restrictCommunities');else db.prepare('INSERT INTO account_violations(user_id,action,reason,expires_at) VALUES(?,?,?,?)').run(userId,action,reason,['restrictMessaging','restrictCommunities'].includes(action)?restrictionExpiries[action==='restrictMessaging'?'messaging':'communities']:expiresAt);
  notifyUsers([userId],{type:'state-updated'});notifyUsers([userId],{type:'account-standing-updated'});
  res.json({status,restrictions,restrictionExpiries,expiresAt,level:['suspended','banned'].includes(status)?4:Object.values(restrictions).filter(Boolean).length})
})

// Text channels that may notify this user, each with the level that applies: their own choice, or the server's default.
const inboxLevels=userId=>db.prepare("SELECT ch.id,ch.community_id,p.settings_json AS prefs,community.settings_json AS serverSettings FROM community_channels ch JOIN communities community ON community.id=ch.community_id JOIN community_members m ON m.community_id=ch.community_id LEFT JOIN community_user_preferences p ON p.community_id=ch.community_id AND p.user_id=m.user_id WHERE m.user_id=? AND ch.kind='text'").all(userId).filter(ch=>{const prefs=JSON.parse(ch.prefs||'{}'),options=prefs.channelOptions?.[ch.id]||{};ch.level=options.notificationLevel&&options.notificationLevel!=='inherit'?options.notificationLevel:prefs.notificationLevel||defaultNotificationLevel(ch.serverSettings);return !prefs.mute&&Number(options.muteUntil)!==1&&Number(options.muteUntil||0)<=Date.now()&&ch.level!=='nothing'&&can(ch.community_id,userId,'viewChannel',ch.id)&&can(ch.community_id,userId,'readHistory',ch.id)})
const inboxChannels=userId=>inboxLevels(userId).map(ch=>ch.id)
const inboxRows=(req,kind,offset=0)=>{const levels=inboxLevels(req.user.id),channels=levels.map(ch=>ch.id),everyMessage=levels.filter(ch=>ch.level==='all').map(ch=>ch.id),publicId=req.user.public_id;
  return db.prepare(`SELECT *,COUNT(*) OVER() AS total FROM (
    SELECT 'dm' AS kind,dm.id,dm.content,dm.image_url AS imageUrl,dm.attachments_json AS attachmentsJson,dm.created_at AS createdAt,dm.conversation_id AS dmId,NULL AS communityId,NULL AS channelId,'' AS channelName,'' AS communityName,author.display_name AS authorName,author.avatar_url AS icon,dm.id>member.last_read_message_id AS unread
    FROM direct_messages dm JOIN direct_conversation_members member ON member.conversation_id=dm.conversation_id AND member.user_id=@userId AND member.hidden=0 AND member.request_state='accepted' JOIN users author ON author.id=dm.user_id
    WHERE 1=1 AND dm.user_id<>@userId AND dm.id>member.last_read_message_id AND member.muted=0 AND dm.user_id NOT IN (SELECT blocked_id FROM user_blocks WHERE blocker_id=@userId)
    UNION ALL
    SELECT 'mention',message.id,message.content,message.image_url,message.attachments_json,message.created_at,NULL,ch.community_id,ch.id,ch.name,community.name,author.display_name,author.avatar_url,message.id>COALESCE(reading.last_read_message_id,0)
    FROM community_messages message JOIN community_channels ch ON ch.id=message.channel_id JOIN communities community ON community.id=ch.community_id JOIN users author ON author.id=message.user_id LEFT JOIN community_messages replied ON replied.id=message.reply_to_id LEFT JOIN community_channel_reads reading ON reading.channel_id=ch.id AND reading.user_id=@userId
    WHERE 1=1 AND ch.id IN (SELECT value FROM json_each(@channels)) AND message.user_id<>@userId AND message.id>COALESCE(reading.last_read_message_id,0) AND message.user_id NOT IN (SELECT blocked_id FROM user_blocks WHERE blocker_id=@userId) AND datetime(message.created_at)>=datetime((SELECT joined_at FROM community_members WHERE community_id=ch.community_id AND user_id=@userId))
    AND ((@kind='unreads' AND ch.id IN (SELECT value FROM json_each(@everyMessage))) OR (message.allowed_mentions_json<>'' AND ${allowedMentionSql('message','@userId')}) OR (message.reply_ping=1 AND replied.user_id=@userId) OR message.allowed_mentions_json='' AND (message.content LIKE @publicMention OR message.content LIKE @mention OR (mentions_everyone(message.content) AND COALESCE((SELECT json_extract(settings_json,'$.suppressEveryone') FROM community_user_preferences WHERE community_id=ch.community_id AND user_id=@userId),0)=0) OR (EXISTS(SELECT 1 FROM community_member_roles mr WHERE mr.community_id=ch.community_id AND mr.user_id=@userId AND message.content LIKE '%<@&'||mr.role_id||'>%') AND COALESCE((SELECT json_extract(settings_json,'$.suppressRoles') FROM community_user_preferences WHERE community_id=ch.community_id AND user_id=@userId),0)=0)))
  ) ORDER BY datetime(createdAt) DESC,kind,id DESC LIMIT 51 OFFSET @offset`).all({userId:req.user.id,kind,channels:JSON.stringify(channels),everyMessage:JSON.stringify(everyMessage),publicMention:`%<@${publicId}>%`,mention:`%<@${req.user.id}>%`,offset});
}
app.get('/api/inbox',requireUser,(req,res)=>{const kind=req.query.tab==='mentions'?'mentions':'unreads',offset=Math.min(100000,Math.max(0,Math.floor(Number(req.query.offset)||0))),rows=inboxRows(req,kind,offset);res.json({items:rows.slice(0,50).map(({total,...row})=>({...row,unread:Boolean(row.unread)})),total:rows[0]?.total||0,nextOffset:rows.length>50?offset+50:null})})
app.post('/api/inbox/read',requireUser,(req,res)=>{const all=req.body.all===true,items=all?null:Array.isArray(req.body.items)?req.body.items.slice(0,100):[];if(!all&&!items.length)return res.status(400).json({error:'Choose messages to mark read.'});const channels=inboxChannels(req.user.id),readChannels=new Set(all?channels:[]);db.transaction(()=>{if(all){for(const id of channels)db.prepare('INSERT INTO community_channel_reads(user_id,channel_id,last_read_message_id) VALUES(?,?,COALESCE((SELECT MAX(id) FROM community_messages WHERE channel_id=?),0)) ON CONFLICT(user_id,channel_id) DO UPDATE SET last_read_message_id=MAX(last_read_message_id,excluded.last_read_message_id)').run(req.user.id,id,id);db.prepare('UPDATE direct_conversation_members SET last_read_message_id=COALESCE((SELECT MAX(id) FROM direct_messages WHERE conversation_id=direct_conversation_members.conversation_id),0) WHERE user_id=? AND hidden=0 AND muted=0').run(req.user.id)}else for(const item of items){if(item.kind==='dm'){const m=db.prepare('SELECT conversation_id FROM direct_messages WHERE id=?').get(Number(item.id));if(m)db.prepare('UPDATE direct_conversation_members SET last_read_message_id=MAX(last_read_message_id,?) WHERE user_id=? AND conversation_id=?').run(Number(item.id),req.user.id,m.conversation_id)}else{const m=db.prepare('SELECT channel_id FROM community_messages WHERE id=?').get(Number(item.id));if(m&&channels.includes(m.channel_id))readChannels.add(m.channel_id),db.prepare('INSERT INTO community_channel_reads(user_id,channel_id,last_read_message_id) VALUES(?,?,?) ON CONFLICT(user_id,channel_id) DO UPDATE SET last_read_message_id=MAX(last_read_message_id,excluded.last_read_message_id)').run(req.user.id,m.channel_id,Number(item.id))}}})();notifyChannelReads(req.user.id,[...readChannels]);notifyUsers([req.user.id],{type:'inbox-updated'});notifyUsers([req.user.id],{type:'communities-updated'});notifyUsers([req.user.id],{type:'dms-updated'});res.status(204).end()})

app.get('/api/calendar/notifications',requireUser,(req,res)=>{
  const start=new Date(String(req.query.start||'')),end=new Date(String(req.query.end||''));
  if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<=start||end-start>26*3600000)return res.status(400).json({error:'Choose a valid calendar day.'});
  const offset=Math.min(100000,Math.max(0,Math.floor(Number(req.query.offset)||0))),kind=['dm','mentions'].includes(req.query.kind)?req.query.kind:'all';
  const channels=db.prepare('SELECT ch.id,ch.community_id FROM community_channels ch JOIN community_members member ON member.community_id=ch.community_id WHERE member.user_id=? AND ch.kind=\'text\'').all(req.user.id).filter(ch=>can(ch.community_id,req.user.id,'viewChannel',ch.id)&&can(ch.community_id,req.user.id,'readHistory',ch.id)).map(ch=>ch.id);
  const publicId=db.prepare('SELECT public_id FROM users WHERE id=?').get(req.user.id)?.public_id;
  const rows=db.prepare(`SELECT * FROM (
    SELECT 'dm' AS kind,dm.id,dm.content,dm.image_url AS imageUrl,dm.attachments_json AS attachmentsJson,dm.created_at AS createdAt,dm.conversation_id AS dmId,NULL AS communityId,NULL AS channelId,'' AS channelName,'' AS communityName,author.display_name AS authorName,author.avatar_url AS icon,dm.id>member.last_read_message_id AS unread
    FROM direct_messages dm JOIN direct_conversation_members member ON member.conversation_id=dm.conversation_id AND member.user_id=@userId AND member.hidden=0 AND member.request_state='accepted' JOIN users author ON author.id=dm.user_id
    WHERE @kind<>'mentions' AND dm.user_id<>@userId AND datetime(dm.created_at)>=datetime(@start) AND datetime(dm.created_at)<datetime(@end)
    UNION ALL
    SELECT 'mention',message.id,message.content,message.image_url,message.attachments_json,message.created_at,NULL,ch.community_id,ch.id,ch.name,community.name,author.display_name,author.avatar_url,message.id>COALESCE(reading.last_read_message_id,0)
    FROM community_messages message JOIN community_channels ch ON ch.id=message.channel_id JOIN communities community ON community.id=ch.community_id JOIN users author ON author.id=message.user_id LEFT JOIN community_messages replied ON replied.id=message.reply_to_id LEFT JOIN community_channel_reads reading ON reading.channel_id=ch.id AND reading.user_id=@userId
    WHERE @kind<>'dm' AND ch.id IN (SELECT value FROM json_each(@channels)) AND message.user_id<>@userId AND datetime(message.created_at)>=datetime(@start) AND datetime(message.created_at)<datetime(@end)
    AND (CASE WHEN message.allowed_mentions_json<>'' THEN ${allowedMentionSql('message','@userId')} ELSE (message.content LIKE @publicMention OR message.content LIKE @mention OR mentions_everyone(message.content)) END OR (message.reply_ping=1 AND replied.user_id=@userId))
  ) ORDER BY datetime(createdAt) DESC,kind,id DESC LIMIT 51 OFFSET @offset`).all({userId:req.user.id,kind,start:start.toISOString(),end:end.toISOString(),channels:JSON.stringify(channels),publicMention:`%<@${publicId}>%`,mention:`%<@${req.user.id}>%`,offset});
  res.json({notifications:rows.slice(0,50).map(row=>({...row,unread:Boolean(row.unread)})),nextOffset:rows.length>50?offset+50:null});
});

const personalNotes=registerPersonalNotes(app,{db,requireUser,notifyDm});
const messageRequests=registerMessageRequests({app,db,requireUser,notifyDm,notifyUsers,attachmentDir:communityUploadDir})
const acceptFriendDms=()=>db.prepare("UPDATE direct_conversation_members SET request_state='accepted' WHERE request_state='pending' AND conversation_id IN (SELECT c.id FROM direct_conversations c JOIN direct_conversation_members a ON a.conversation_id=c.id JOIN direct_conversation_members b ON b.conversation_id=c.id AND b.user_id<>a.user_id JOIN friendships f ON f.user_one_id=MIN(a.user_id,b.user_id) AND f.user_two_id=MAX(a.user_id,b.user_id) WHERE c.is_group=0)").run();
acceptFriendDms();
db.exec(`CREATE TRIGGER IF NOT EXISTS accept_friend_dms AFTER INSERT ON friendships BEGIN UPDATE direct_conversation_members SET request_state='accepted' WHERE request_state='pending' AND conversation_id IN (SELECT c.id FROM direct_conversations c JOIN direct_conversation_members a ON a.conversation_id=c.id AND a.user_id=NEW.user_one_id JOIN direct_conversation_members b ON b.conversation_id=c.id AND b.user_id=NEW.user_two_id WHERE c.is_group=0); END;`);


app.get('/api/navigation/unread',requireUser,(req,res)=>{
 const channels=db.prepare("SELECT ch.id,ch.community_id AS communityId FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id WHERE m.user_id=? AND ch.kind='text' ORDER BY ch.community_id,ch.category_id,ch.position,ch.id").all(req.user.id).filter(channel=>can(channel.communityId,req.user.id,'viewChannel',channel.id)&&can(channel.communityId,req.user.id,'readHistory',channel.id)).map(channel=>({...channel,kind:'channel',unreadCount:channelUnreadCount(channel.id,req.user.id),mentionCount:channelMentionCount(channel.id,req.user.id)}));
 const memberships=db.prepare('SELECT m.conversation_id AS id,m.last_read_message_id AS lastRead,c.is_group AS isGroup FROM direct_conversation_members m JOIN direct_conversations c ON c.id=m.conversation_id WHERE m.user_id=? AND m.hidden=0 ORDER BY c.id').all(req.user.id);
 const count=db.prepare('SELECT COUNT(*) AS count FROM direct_messages WHERE conversation_id=? AND id>? AND user_id<>?'),mentions=db.prepare('SELECT COUNT(*) AS count FROM direct_messages WHERE conversation_id=? AND id>? AND user_id<>? AND (content LIKE ? OR content LIKE ?)');
 const dms=memberships.map(item=>{const unreadCount=count.get(item.id,item.lastRead||0,req.user.id).count;return {kind:'dm',id:item.id,unreadCount,mentionCount:item.isGroup?mentions.get(item.id,item.lastRead||0,req.user.id,'%<@'+req.user.id+'>%','%<@'+req.user.public_id+'>%').count:unreadCount}});res.json({items:[...channels,...dms]});
});

// Pinned conversations stay at the top of the list, in the order they were pinned. Each person has their own pins.
if(!db.prepare('PRAGMA table_info(direct_conversation_members)').all().some(column=>column.name==='pinned_at'))db.exec("ALTER TABLE direct_conversation_members ADD COLUMN pinned_at TEXT NOT NULL DEFAULT ''")
const dmFolders=registerDmFolders({app,db,requireUser,notifyUsers:(...args)=>notifyUsers(...args)});
app.get('/api/dms',requireUser,(req,res)=>{
  const memberships=db.prepare("SELECT conversation_id AS conversationId,last_read_message_id AS lastReadMessageId,muted,pinned_at AS pinnedAt FROM direct_conversation_members WHERE user_id=? AND hidden=0 AND request_state='accepted'").all(req.user.id)
  const memberQuery=db.prepare('SELECT u.id,u.is_bot,u.bot_verified,u.public_id,u.username,u.display_name,u.avatar_url,u.badges_json,u.status,u.custom_status,u.pronouns,u.created_at,u.settings_json FROM direct_conversation_members m JOIN users u ON u.id=m.user_id WHERE m.conversation_id=? ORDER BY m.joined_at,u.id')
  const conversationQuery=db.prepare('SELECT * FROM direct_conversations WHERE id=?')
  const lastQuery=db.prepare('SELECT dm.id,dm.content,dm.image_url AS imageUrl,dm.attachments_json AS attachmentsJson,dm.created_at AS createdAt,dm.user_id AS userId,u.display_name AS displayName FROM direct_messages dm JOIN users u ON u.id=dm.user_id WHERE dm.conversation_id=? ORDER BY dm.id DESC LIMIT 1')
  const unreadQuery=db.prepare('SELECT COUNT(*) AS count FROM direct_messages WHERE conversation_id=? AND id>? AND user_id<>?')
  const conversations=memberships.map(membership=>{const conversation=conversationQuery.get(membership.conversationId),members=memberQuery.all(membership.conversationId).map(row=>profileFor(row,req.user.id)),lastMessage=lastQuery.get(membership.conversationId)||null;return {id:conversation.id,name:conversation.name,avatarUrl:conversation.avatar_url||'',ownerId:conversation.owner_id,group:Boolean(conversation.is_group),notes:Boolean(conversation.is_notes),members,lastMessage,unreadCount:unreadQuery.get(conversation.id,membership.lastReadMessageId,req.user.id).count,muted:Boolean(membership.muted),pinnedAt:membership.pinnedAt,updatedAt:conversation.updated_at}}).sort((a,b)=>Number(Boolean(b.pinnedAt))-Number(Boolean(a.pinnedAt))||a.pinnedAt.localeCompare(b.pinnedAt)||new Date(b.lastMessage?.createdAt||b.updatedAt)-new Date(a.lastMessage?.createdAt||a.updatedAt))
  res.json({conversations,folders:dmFolders(req.user.id)})
})

app.post('/api/dms',requireUser,(req,res)=>{
  const requested=[...new Set((Array.isArray(req.body.userIds)?req.body.userIds:[req.body.userId]).map(Number).filter(id=>id&&id!==req.user.id))]
  if(requested.length>14)return res.status(400).json({error:'Groups can have up to 15 people, including you.'})
  const group=req.body.group===true||requested.length>1
  if(!group&&!requested.length)return res.status(400).json({error:'Choose at least one person.'})
  if(requested.some(id=>officialAccount.is(id))){const existing=group?null:officialAccount.conversationWith(req.user.id);if(!existing)return res.status(403).json({error:'You can’t message Mooted.'});db.prepare('UPDATE direct_conversation_members SET hidden=0 WHERE conversation_id=? AND user_id=?').run(existing,req.user.id);return res.json({id:existing})}
  const friends=new Set(friendIds(req.user.id)),sharedCommunity=db.prepare('SELECT 1 FROM community_members mine JOIN community_members theirs ON theirs.community_id=mine.community_id WHERE mine.user_id=? AND theirs.user_id=? LIMIT 1'),targetQuery=db.prepare('SELECT settings_json FROM users WHERE id=?')
  const pendingGroupInvites=new Set()
  for(const userId of requested){const target=targetQuery.get(userId);if(!target||isDeletedProfile(userId)||isWebhookAccount(userId))return res.status(404).json({error:'That person could not be found.'});const preferences={...defaultSettings,...JSON.parse(target.settings_json||'{}')};const privacy=preferences.directMessages;if(group&&preferences.groupInvites==='nobody')pendingGroupInvites.add(userId);if(!friends.has(userId)&&(privacy==='nobody'||privacy==='friends'||!sharedCommunity.get(req.user.id,userId)))return res.status(403).json({error:privacy==='nobody'?'This person is not accepting direct messages.':'You can only message this person if you share a community or are friends.'})}
  // A group must not put someone together with a person they blocked or who blocked them.
  if([req.user.id,...requested].some((id,index,all)=>all.slice(index+1).some(other=>usersBlocked(db,id,other))))return res.status(403).json({error:'This conversation cannot be created.'})
  // New groups must not reset the message-request allowance: wait while an earlier request to the same person is open or ignored, and limit group creation.
  if(group&&requested.some(id=>(!friends.has(id)||pendingGroupInvites.has(id))&&db.prepare("SELECT 1 FROM direct_conversation_members m JOIN direct_conversations c ON c.id=m.conversation_id WHERE c.owner_id=? AND m.user_id=? AND m.request_state IN ('pending','ignored') LIMIT 1").get(req.user.id,id)))return res.status(409).json({error:'Wait for your earlier message request to be accepted.'})
  if(group&&db.prepare("SELECT COUNT(*) AS n FROM direct_conversations WHERE owner_id=? AND is_group=1 AND datetime(created_at)>=datetime('now','-1 hour')").get(req.user.id).n>=20)return res.status(429).json({error:'You have created too many groups. Try again later.'})
  if(!group){const existing=db.prepare(`SELECT m.conversation_id AS id,m.request_state FROM direct_conversation_members m JOIN direct_conversations c ON c.id=m.conversation_id WHERE m.user_id=? AND c.is_group=0 AND (SELECT COUNT(*) FROM direct_conversation_members x WHERE x.conversation_id=m.conversation_id)=2 AND EXISTS(SELECT 1 FROM direct_conversation_members y WHERE y.conversation_id=m.conversation_id AND y.user_id=?) LIMIT 1`).get(req.user.id,requested[0]);if(existing){if(friends.has(requested[0]))db.prepare("UPDATE direct_conversation_members SET request_state='accepted',hidden=0 WHERE conversation_id=?").run(existing.id);if(existing.request_state==='pending'&&!friends.has(requested[0]))return res.status(409).json({error:'Accept this message request first.',requestId:existing.id});if(existing.request_state!=='accepted'&&!friends.has(requested[0]))return res.status(409).json({error:'You previously declined this message request.'});db.prepare('UPDATE direct_conversation_members SET hidden=0 WHERE conversation_id=? AND user_id=?').run(existing.id,req.user.id);return res.json({id:existing.id})}}
  const name=(String(req.body.name||'').trim()||(group&&!requested.length?(req.user.display_name||req.user.username)+"'s group":'')).slice(0,50)
  const create=db.transaction(()=>{const result=db.prepare('INSERT INTO direct_conversations(name,owner_id,is_group) VALUES(?,?,?)').run(name,req.user.id,group?1:0),id=Number(result.lastInsertRowid),insert=db.prepare('INSERT INTO direct_conversation_members(conversation_id,user_id) VALUES(?,?)');insert.run(id,req.user.id);for(const userId of requested){insert.run(id,userId);if(!friends.has(userId)||pendingGroupInvites.has(userId))db.prepare("UPDATE direct_conversation_members SET request_state='pending' WHERE conversation_id=? AND user_id=?").run(id,userId)}return id}),id=create();notifyDm(id);res.status(201).json({id})
})

app.post('/api/dms/:id/avatar',requireUser,(req,res)=>communityIconUpload.single('avatar')(req,res,async error=>{
  const id=Number(req.params.id),conversation=db.prepare('SELECT owner_id,is_group FROM direct_conversations WHERE id=?').get(id)
  if(error||!req.file)return res.status(error?.code==='LIMIT_FILE_SIZE'?413:400).json({error:'Choose a JPG, PNG, WebP, or GIF image no larger than 3 MB.'})
  if(!conversation||!conversation.is_group||!dmMembership(id,req.user.id)){fs.rm(req.file.path,{force:true},()=>{});return res.status(403).json({error:'Only group members can change its picture.'})}
  try{const compressed=await compressCommunityImage(req.file),avatarUrl=`/community-uploads/${compressed.filename}`,previous=db.prepare('SELECT avatar_url FROM direct_conversations WHERE id=?').get(id)?.avatar_url;db.prepare('UPDATE direct_conversations SET avatar_url=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(avatarUrl,id);if(previous?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,previous),{force:true},()=>{});notifyDm(id);res.json({avatarUrl})}catch(uploadError){if(req.file)fs.rm(req.file.path,{force:true},()=>{});console.error(uploadError);res.status(500).json({error:'Could not process that group picture.'})}
}))

app.delete('/api/dms/:id/avatar',requireUser,(req,res)=>{
  const id=Number(req.params.id),conversation=db.prepare('SELECT is_group,avatar_url FROM direct_conversations WHERE id=?').get(id)
  if(!conversation||!conversation.is_group||!dmMembership(id,req.user.id))return res.status(403).json({error:'Only group members can change its picture.'})
  db.prepare("UPDATE direct_conversations SET avatar_url='',updated_at=CURRENT_TIMESTAMP WHERE id=?").run(id)
  if(conversation.avatar_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,conversation.avatar_url),{force:true},()=>{})
  notifyDm(id);res.status(204).end()
})
app.patch('/api/dms/:id',requireUser,(req,res)=>{
  const id=Number(req.params.id),membership=dmMembership(id,req.user.id);if(!membership)return res.status(404).json({error:'Conversation not found.'})
  let changed=false
  if(req.body.read===true){const latest=db.prepare('SELECT COALESCE(MAX(id),0) AS id FROM direct_messages WHERE conversation_id=?').get(id).id;const requested=req.body.lastReadMessageId===undefined?latest:req.body.lastReadMessageId;if(!Number.isSafeInteger(requested)||requested<0)return res.status(400).json({error:'Invalid message read position.'});const position=Math.max(membership.last_read_message_id,Math.min(requested,latest));if(position>membership.last_read_message_id){db.prepare('UPDATE direct_conversation_members SET last_read_message_id=? WHERE conversation_id=? AND user_id=?').run(position,id,req.user.id);notifyUsers([req.user.id],{type:'dms-read',conversationId:id})}}
  if(req.body.muted!==undefined){db.prepare('UPDATE direct_conversation_members SET muted=? WHERE conversation_id=? AND user_id=?').run(req.body.muted?1:0,id,req.user.id);changed=true}
  if(req.body.pinned!==undefined){if(typeof req.body.pinned!=='boolean')return res.status(400).json({error:'Choose whether to pin this conversation.'});if(req.body.pinned!==Boolean(membership.pinned_at)){db.prepare('UPDATE direct_conversation_members SET pinned_at=? WHERE conversation_id=? AND user_id=?').run(req.body.pinned?new Date().toISOString():'',id,req.user.id);notifyUsers([req.user.id],{type:'dms-updated'})}}
  if(req.body.name!==undefined){const conversation=db.prepare('SELECT is_group FROM direct_conversations WHERE id=?').get(id);if(!conversation?.is_group)return res.status(403).json({error:'Only group conversations can be renamed.'});db.prepare('UPDATE direct_conversations SET name=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(String(req.body.name).trim().slice(0,50),id);changed=true}
  if(changed)notifyDm(id);res.status(204).end()
})

app.post('/api/dms/:id/owner',requireUser,(req,res)=>{
  const id=Number(req.params.id),targetId=Number(req.body.userId),conversation=db.prepare('SELECT owner_id,is_group FROM direct_conversations WHERE id=?').get(id)
  if(!conversation||!dmMembership(id,req.user.id))return res.status(404).json({error:'Group not found.'})
  if(!conversation.is_group||conversation.owner_id!==req.user.id)return res.status(403).json({error:'Only the group owner can transfer ownership.'})
  if(targetId===req.user.id||!dmMembership(id,targetId))return res.status(400).json({error:'Choose another group member.'})
  db.prepare('UPDATE direct_conversations SET owner_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(targetId,id);notifyDm(id);res.status(204).end()
})

app.post('/api/dms/:id/members',requireUser,(req,res)=>{
  const id=Number(req.params.id),targetId=Number(req.body.userId),conversation=db.prepare('SELECT is_group FROM direct_conversations WHERE id=?').get(id)
  if(!conversation||!conversation.is_group||!dmMembership(id,req.user.id))return res.status(404).json({error:'Group not found.'})
  if(!targetId||targetId===req.user.id||isDeletedProfile(targetId)||isWebhookAccount(targetId)||officialAccount.is(targetId)||!db.prepare('SELECT 1 FROM users WHERE id=?').get(targetId))return res.status(400).json({error:'Choose a valid person.'})
  if(dmMembership(id,targetId))return res.status(409).json({error:'That person is already in this group.'})
  const count=db.prepare('SELECT COUNT(*) AS count FROM direct_conversation_members WHERE conversation_id=?').get(id).count
  if(count>=15)return res.status(409).json({error:'Groups can have up to 15 people, including you.'})
  const friends=new Set(friendIds(req.user.id));if(!friends.has(targetId))return res.status(403).json({error:'You can only invite your friends.'})
  if(db.prepare('SELECT user_id FROM direct_conversation_members WHERE conversation_id=?').all(id).some(member=>usersBlocked(db,member.user_id,targetId)))return res.status(403).json({error:'This person cannot be added to this group.'})
  const privacy=db.prepare('SELECT settings_json FROM users WHERE id=?').get(targetId)
  const requestState=JSON.parse(privacy.settings_json||'{}').groupInvites==='nobody'?'pending':'accepted'
  db.prepare('INSERT INTO direct_conversation_members(conversation_id,user_id,request_state) VALUES(?,?,?)').run(id,targetId,requestState);db.prepare('UPDATE direct_conversations SET updated_at=CURRENT_TIMESTAMP WHERE id=?').run(id);notifyDm(id);notifyUsers([targetId],{type:'dms-updated'});res.status(201).end()
})

app.delete('/api/dms/:id/members/:userId',requireUser,(req,res)=>{
  const id=Number(req.params.id),targetId=Number(req.params.userId),conversation=db.prepare('SELECT owner_id,is_group FROM direct_conversations WHERE id=?').get(id)
  if(!conversation||!conversation.is_group||!dmMembership(id,req.user.id)||conversation.owner_id!==req.user.id)return res.status(403).json({error:'Only the group owner can remove members.'})
  if(targetId===req.user.id)return res.status(400).json({error:'Use Leave group to leave.'})
  if(!dmMembership(id,targetId))return res.status(404).json({error:'Member not found.'})
  db.prepare('DELETE FROM direct_conversation_members WHERE conversation_id=? AND user_id=?').run(id,targetId);notifyDm(id);notifyUsers([targetId],{type:'dms-updated'});res.status(204).end()
})

app.delete('/api/dms/:id',requireUser,(req,res)=>{const id=Number(req.params.id),conversation=db.prepare('SELECT owner_id,is_group FROM direct_conversations WHERE id=?').get(id);if(!conversation||!dmMembership(id,req.user.id))return res.status(404).end();if(conversation.is_group){const remaining=db.prepare('SELECT user_id AS id FROM direct_conversation_members WHERE conversation_id=? AND user_id<>? ORDER BY joined_at,user_id').all(id,req.user.id);db.transaction(()=>{db.prepare('DELETE FROM direct_conversation_members WHERE conversation_id=? AND user_id=?').run(id,req.user.id);if(!remaining.length)db.prepare('DELETE FROM direct_conversations WHERE id=?').run(id);else if(conversation.owner_id===req.user.id)db.prepare('UPDATE direct_conversations SET owner_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(remaining[0].id,id)})();if(remaining.length)notifyDm(id);notifyUsers([req.user.id],{type:'dms-updated'});return res.status(204).end()}db.prepare("UPDATE direct_conversation_members SET hidden=1,pinned_at='' WHERE conversation_id=? AND user_id=?").run(id,req.user.id);notifyDm(id);res.status(204).end()})

notifyDmCall=registerDmCalls(app,{db,requireUser,dmMembership,canSend:(id,userId)=>messageRequests.canSend(id,userId)&&!deletedDm(id)&&!personalNotes.is(id),calls:dmCalls,mayRing:(starterId,userId)=>{let allowed='everyone';try{allowed=JSON.parse(db.prepare('SELECT settings_json FROM users WHERE id=?').get(userId)?.settings_json||'{}').allowedCallers||'everyone'}catch{}return allowed==='everyone'||allowed==='friends'&&areFriends(starterId,userId)},participants:id=>[...(voiceRooms.get('dm:'+id)?.values()||[])].map(peer=>peer.participant),notifyUsers,dmMemberIds});
app.get('/api/dms/:id/pins',requireUser,(req,res)=>{
  const id=Number(req.params.id);if(!dmMembership(id,req.user.id))return res.status(404).json({error:'Conversation not found.'});
  const messages=db.prepare('SELECT dm.id,dm.user_id AS userId,dm.content,dm.image_url AS imageUrl,dm.attachments_json AS attachmentsJson,dm.created_at AS createdAt,u.display_name AS displayName,u.username,u.avatar_url AS avatarUrl FROM direct_messages dm JOIN users u ON u.id=dm.user_id WHERE dm.conversation_id=? AND dm.pinned=1 ORDER BY dm.id DESC LIMIT 300').all(id);res.json({messages});
})
function readDmMessages(req,res){
  const id=Number(req.params.id);if(!dmMembership(id,req.user.id))return res.status(404).json({error:'Conversation not found.'})
  const around=Math.max(0,Math.floor(Number(req.query.around)||0)),q=String(req.query.q||'').trim(),messages=db.prepare(`SELECT dm.id,dm.client_message_id AS clientMessageId,dm.user_id AS userId,dm.content,dm.image_url AS imageUrl,dm.attachments_json AS attachmentsJson,dm.image_expires_at AS imageExpiresAt,dm.suppress_embeds AS suppressEmbeds,dm.pinned,dm.pin_target_id AS pinTargetId,dm.reply_to_id AS replyToId,reply.content AS replyContent,reply.image_url AS replyImageUrl,reply_user.display_name AS replyDisplayName,reply_user.username AS replyUsername,reply_user.avatar_url AS replyAvatarUrl,dm.forwarded_from_id AS forwardedFromId,COALESCE(NULLIF(dm.forwarded_author,''),forwarded_user.display_name) AS forwardedDisplayName,forwarded_user.username AS forwardedUsername,dm.created_at AS createdAt,dm.updated_at AS updatedAt,dm.embeds_json AS embedsJson,dm.components_json AS componentsJson,dm.thinking,dm.interaction_name AS interactionName,dm.interaction_user_id AS interactionUserId,interaction_user.display_name AS interactionDisplayName,interaction_user.avatar_url AS interactionAvatarUrl,u.is_bot AS bot,u.bot_verified AS botVerified,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl FROM direct_messages dm JOIN users u ON u.id=dm.user_id LEFT JOIN users interaction_user ON interaction_user.id=dm.interaction_user_id LEFT JOIN direct_messages reply ON reply.id=dm.reply_to_id LEFT JOIN users reply_user ON reply_user.id=reply.user_id LEFT JOIN direct_messages forwarded ON forwarded.id=dm.forwarded_from_id LEFT JOIN users forwarded_user ON forwarded_user.id=forwarded.user_id WHERE dm.conversation_id=? ${q?'AND dm.content LIKE ?':''} ${around?'AND dm.id IN (SELECT id FROM direct_messages WHERE conversation_id=? ORDER BY ABS(id-?) LIMIT 300)':''} ORDER BY dm.id DESC LIMIT 300`).all(...(q?[id,`%${q}%`]:[id]),...(around?[id,around]:[])).reverse()
  const ids=messages.map(message=>message.id),reactionsByMessage=dmReactionsForMessages(db,ids,req.user.id);
  const calls=dmCalls.forMessages(ids,req.user.id);
  res.json({messages:messages.map(message=>({...message,embeds:readEmbeds(message.embedsJson),embedsJson:undefined,components:readComponents(message.componentsJson),componentsJson:undefined,thinking:Boolean(message.thinking),bot:Boolean(message.bot),call:calls.get(message.id)||null,pinned:Boolean(message.pinned),suppressEmbeds:Boolean(message.suppressEmbeds),reactions:reactionsByMessage.get(message.id)||[]}))})
}
app.get('/api/dms/:id/messages',requireUser,chatSnapshotResponse,hydrateMessageEmojis,readDmMessages);
app.post('/api/dms/:id/messages/sync',requireUser,chatSnapshotResponse,hydrateMessageEmojis,readDmMessages);

app.post('/api/dms/:id/messages',requireUser,async(req,res)=>{
 const id=Number(req.params.id);if(!dmMembership(id,req.user.id))return res.status(404).json({error:'Conversation not found.'});if(req.moderation?.restrictions?.messaging)return denyPermission(res,'messaging');
 const content=String(req.body.content||'').trim(),clientMessageId=String(req.body.clientMessageId||'').slice(0,80);if(!content)return res.status(400).json({error:'Write a message.'});{const tooLong=messageLengthError(req.user,content);if(tooLong)return res.status(400).json({error:tooLong,code:'MESSAGE_TOO_LONG',limit:messageLimitForUser(req.user)})}
 const existing=clientMessageId&&db.prepare('SELECT id,content,image_url AS imageUrl,created_at AS createdAt FROM direct_messages WHERE conversation_id=? AND user_id=? AND client_message_id=?').get(id,req.user.id,clientMessageId);if(existing){if(existing.content!==content)return res.status(409).json({error:'This message identifier has already been used.'});return res.status(200).json({...existing,clientMessageId})}
 const replyToId=Math.max(0,Number(req.body.replyToId)||0),reply=replyToId?db.prepare('SELECT id FROM direct_messages WHERE id=? AND conversation_id=?').get(replyToId,id):null;if(replyToId&&!reply)return res.status(400).json({error:'The message you are replying to is no longer available.'});
 const imageUrl=await gifEmbedFromText(content),result=db.prepare('INSERT OR IGNORE INTO direct_messages(conversation_id,user_id,content,image_url,image_expires_at,reply_to_id,client_message_id) VALUES(?,?,?,?,?,?,?)').run(id,req.user.id,content,imageUrl,'',reply?.id||null,clientMessageId);
 const saved=clientMessageId?db.prepare('SELECT id,content,image_url AS imageUrl,created_at AS createdAt FROM direct_messages WHERE conversation_id=? AND user_id=? AND client_message_id=?').get(id,req.user.id,clientMessageId):db.prepare('SELECT id,content,image_url AS imageUrl,created_at AS createdAt FROM direct_messages WHERE id=?').get(Number(result.lastInsertRowid));
 if(saved.content!==content)return res.status(409).json({error:'This message identifier has already been used.'});
 if(result.changes){db.prepare('UPDATE direct_conversations SET updated_at=CURRENT_TIMESTAMP WHERE id=?').run(id);db.prepare('UPDATE direct_conversation_members SET hidden=0 WHERE conversation_id=?').run(id);notifyDm(id)}res.status(result.changes?201:200).json({...saved,clientMessageId});
});

app.post('/api/dm-messages/:id/forward',requireUser,(req,res)=>{
  const source=db.prepare('SELECT * FROM direct_messages WHERE id=?').get(Number(req.params.id));if(!source||!dmMembership(source.conversation_id,req.user.id))return res.status(404).json({error:'Message not found.'})
  if(req.body.destinationType==='channel'){if(denyRestricted(req,res,'messaging'))return;const sourceAuthor=db.prepare('SELECT display_name AS name FROM users WHERE id=?').get(source.user_id)?.name||'a member';return forwardIntoChannel(req,res,{content:source.content,imageUrl:source.image_url,imageExpiresAt:source.image_expires_at,attachmentsJson:source.attachments_json,author:sourceAuthor})}
  const targetId=Number(req.body.conversationId);if(!dmMembership(targetId,req.user.id))return res.status(404).json({error:'Conversation not found.'});if(!messageRequests.canSend(targetId,req.user.id))return res.status(403).json({error:'Wait for your message request to be accepted.'});const sourceAuthor=db.prepare('SELECT display_name AS name FROM users WHERE id=?').get(source.user_id)?.name||'a member',result=db.prepare('INSERT INTO direct_messages(conversation_id,user_id,content,image_url,image_expires_at,forwarded_from_id,forwarded_author,forwarded_user_id,attachments_json) VALUES(?,?,?,?,?,?,?,?,?)').run(targetId,req.user.id,source.content,source.image_url,source.image_expires_at,source.id,sourceAuthor,source.user_id,source.attachments_json||'[]');db.prepare('UPDATE direct_conversations SET updated_at=CURRENT_TIMESTAMP WHERE id=?').run(targetId);notifyDm(targetId);res.status(201).json({id:Number(result.lastInsertRowid)})
})

app.post('/api/dms/:id/messages/image',requireUser,(req,res,next)=>{if(denyRestricted(req,res,'messaging'))return;if(!dmMembership(Number(req.params.id),req.user.id))return res.status(404).json({error:'Conversation not found.'});next()},(req,res)=>communityMessageUpload.array('image')(req,res,error=>{validateSentEmojis(req,res,()=>{});if(res.headersSent){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return}if(denyRestricted(req,res,'messaging')){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return}if(error||!req.file)return res.status(error?.code==='LIMIT_FILE_SIZE'?413:400).json({error:chatUploadError(req)});const id=Number(req.params.id);if(!dmMembership(id,req.user.id)){fs.rm(req.file.path,{force:true},()=>{});return res.status(404).json({error:'Conversation not found.'})}const content=String(req.body.caption||'').trim(),tooLong=messageLengthError(req.user,content);if(tooLong){fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:tooLong,code:'MESSAGE_TOO_LONG',limit:messageLimitForUser(req.user)})}const imageUrl=`/community-uploads/${req.file.filename}`,imageExpiresAt=imageExpiryForUser(req.user.id,req.files||[req.file].filter(Boolean)),replyToId=Math.max(0,Number(req.body.replyToId)||0),reply=replyToId?db.prepare('SELECT id FROM direct_messages WHERE id=? AND conversation_id=?').get(replyToId,id):null;if(replyToId&&!reply){fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'The message you are replying to is no longer available.'})}const result=db.prepare('INSERT INTO direct_messages(conversation_id,user_id,content,image_url,image_expires_at,reply_to_id) VALUES(?,?,?,?,?,?)').run(id,req.user.id,content,imageUrl,imageExpiresAt,reply?.id||null);db.prepare('UPDATE direct_messages SET attachments_json=? WHERE id=?').run(JSON.stringify(req.files.map(file=>'/community-uploads/'+file.filename)),Number(result.lastInsertRowid));db.prepare('UPDATE direct_conversations SET updated_at=CURRENT_TIMESTAMP WHERE id=?').run(id);notifyDm(id);res.status(201).json({id:Number(result.lastInsertRowid),imageUrl,imageExpiresAt,attachmentsJson:JSON.stringify(req.files.map(file=>'/community-uploads/'+file.filename))})}))

app.post('/api/dms/:id/messages/gif',requireUser,(req,res)=>{if(denyRestricted(req,res,'messaging'))return;const id=Number(req.params.id);if(!dmMembership(id,req.user.id))return res.status(404).json({error:'Conversation not found.'});const imageUrl=safeKlipyUrl(req.body.url);if(!imageUrl)return res.status(400).json({error:'Choose a valid KLIPY GIF.'});const content=String(req.body.caption||'').trim(),tooLong=messageLengthError(req.user,content);if(tooLong)return res.status(400).json({error:tooLong,code:'MESSAGE_TOO_LONG',limit:messageLimitForUser(req.user)});const replyToId=Math.max(0,Number(req.body.replyToId)||0),reply=replyToId?db.prepare('SELECT id FROM direct_messages WHERE id=? AND conversation_id=?').get(replyToId,id):null;if(replyToId&&!reply)return res.status(400).json({error:'The message you are replying to is no longer available.'});const imageExpiresAt='',result=db.prepare('INSERT INTO direct_messages(conversation_id,user_id,content,image_url,image_expires_at,reply_to_id) VALUES(?,?,?,?,?,?)').run(id,req.user.id,content,imageUrl,imageExpiresAt,reply?.id||null);db.prepare('UPDATE direct_conversations SET updated_at=CURRENT_TIMESTAMP WHERE id=?').run(id);db.prepare('UPDATE direct_conversation_members SET hidden=0 WHERE conversation_id=?').run(id);notifyDm(id);res.status(201).json({id:Number(result.lastInsertRowid),imageUrl,imageExpiresAt})})

// A block also stops edits, pins and reactions in the 1:1 conversation, not only new messages.
app.patch('/api/dm-messages/:id',requireUser,(req,res)=>{const id=Number(req.params.id),message=db.prepare('SELECT * FROM direct_messages WHERE id=?').get(id);if(!message||!dmMembership(message.conversation_id,req.user.id))return res.status(404).end();if(dmBlocked(db,message.conversation_id,req.user.id))return res.status(403).json({error:'Messages cannot be sent in this conversation.'});if(req.body.content!==undefined){if(message.pin_target_id||message.user_id!==req.user.id)return res.status(403).end();const content=String(req.body.content).trim();const tooLong=messageLengthError(req.user,content);if(tooLong)return res.status(400).json({error:tooLong,code:'MESSAGE_TOO_LONG',limit:messageLimitForUser(req.user)});if(content!==String(message.content||'').trim())db.prepare('UPDATE direct_messages SET content=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(content,id)}if(req.body.pinned!==undefined){
  if(message.pin_target_id)return res.status(400).json({error:'Pin notices cannot be pinned.'});
  db.transaction(()=>{
    const pinned=Number(Boolean(req.body.pinned));
    const changed=db.prepare('UPDATE direct_messages SET pinned=? WHERE id=? AND pinned<>?').run(pinned,id,pinned);
    if(pinned&&changed.changes)db.prepare('INSERT INTO direct_messages(conversation_id,user_id,content,pin_target_id) VALUES(?,?,?,?)').run(message.conversation_id,req.user.id,'Pinned a message.',id);
  })();
}if(req.body.suppressEmbeds!==undefined)db.prepare('UPDATE direct_messages SET suppress_embeds=? WHERE id=?').run(req.body.suppressEmbeds?1:0,id);notifyDm(message.conversation_id);res.status(204).end()})
app.delete('/api/dm-messages/:id',requireUser,(req,res)=>{const message=db.prepare('SELECT * FROM direct_messages WHERE id=? AND user_id=?').get(Number(req.params.id),req.user.id);if(!message)return res.status(404).json({error:'Message not found or you cannot delete it.'});deleteDirectMessage(message);res.status(204).end()})
function deleteDirectMessage(message){const wasLatest=!db.prepare('SELECT 1 FROM direct_messages WHERE conversation_id=? AND id>?').get(message.conversation_id,message.id);db.prepare('DELETE FROM direct_messages WHERE id=?').run(message.id);removeUnreferencedMedia(message.image_url);if(wasLatest)db.prepare('UPDATE direct_conversations SET updated_at=COALESCE((SELECT created_at FROM direct_messages WHERE conversation_id=direct_conversations.id ORDER BY id DESC LIMIT 1),created_at) WHERE id=?').run(message.conversation_id);notifyDm(message.conversation_id)}
// DM reactions are a single emoji or a custom emoji shortcode (what the client sends), at most 20 per person per message.
const reactionGraphemes=new Intl.Segmenter(undefined,{granularity:'grapheme'}),validDmReaction=value=>/^:\d{1,20}_[a-z0-9_]{2,32}:$/i.test(value)||(value.length<=32&&[...reactionGraphemes.segment(value)].length===1&&/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(value))
app.put('/api/dm-messages/:id/reactions',requireUser,(req,res)=>{const message=db.prepare('SELECT * FROM direct_messages WHERE id=?').get(Number(req.params.id));if(!message||!dmMembership(message.conversation_id,req.user.id))return res.status(404).end();if(dmBlocked(db,message.conversation_id,req.user.id))return res.status(403).json({error:'Messages cannot be sent in this conversation.'});const emoji=String(req.body.emoji||'').trim();if(!validDmReaction(emoji))return res.status(400).json({error:'Choose a reaction.'});const exists=db.prepare('SELECT 1 FROM direct_message_reactions WHERE message_id=? AND user_id=? AND emoji=?').get(message.id,req.user.id,emoji);if(!exists&&db.prepare('SELECT COUNT(*) AS n FROM direct_message_reactions WHERE message_id=? AND user_id=?').get(message.id,req.user.id).n>=20)return res.status(409).json({error:'You have added the maximum number of reactions to this message.'});if(exists)db.prepare('DELETE FROM direct_message_reactions WHERE message_id=? AND user_id=? AND emoji=?').run(message.id,req.user.id,emoji);else db.prepare('INSERT INTO direct_message_reactions(message_id,user_id,emoji) VALUES(?,?,?)').run(message.id,req.user.id,emoji);notifyDm(message.conversation_id);res.status(204).end()})

app.get('/api/friends',requireUser,(req,res)=>{
  const id=req.user.id
  const friends=db.prepare(`
    SELECT u.id,u.public_id,u.username,u.display_name,u.avatar_url,f.created_at AS friends_since,
      EXISTS(SELECT 1 FROM sessions s WHERE s.user_id=u.id AND s.expires_at>?) AS online
    FROM friendships f JOIN users u ON u.id=CASE WHEN f.user_one_id=? THEN f.user_two_id ELSE f.user_one_id END
    WHERE f.user_one_id=? OR f.user_two_id=? ORDER BY u.display_name COLLATE NOCASE
  `).all(new Date().toISOString(),id,id,id)
  const incoming=db.prepare('SELECT r.id,r.created_at,u.id AS user_id,u.username,u.display_name,u.avatar_url,u.status FROM friend_requests r JOIN users u ON u.id=r.sender_id WHERE r.receiver_id=? ORDER BY r.created_at DESC').all(id)
  const outgoing=db.prepare('SELECT r.id,r.created_at,u.id AS user_id,u.username,u.display_name,u.avatar_url FROM friend_requests r JOIN users u ON u.id=r.receiver_id WHERE r.sender_id=? ORDER BY r.created_at DESC').all(id)
  res.json({friends:friends.map(x=>{const profile=db.prepare('SELECT * FROM users WHERE id=?').get(x.id);return {...profileFor(profile,req.user.id),id:x.id,friendsSince:x.friends_since,publicId:x.public_id,username:x.username,displayName:x.display_name,avatarUrl:x.avatar_url,badges:userBadges(profile),online:isConnected(x.id)&&profile.status!=='invisible',status:profile.status==='invisible'?'offline':profile.status,customStatus:profile.custom_status,pronouns:profile.pronouns}}),incoming:incoming.map(x=>({id:x.id,userId:x.user_id,username:x.username,displayName:x.display_name,avatarUrl:x.avatar_url||defaultAvatarUrl(x.user_id),createdAt:x.created_at,online:isConnected(x.user_id)&&x.status!=='invisible',status:x.status==='invisible'?'offline':x.status})),outgoing:outgoing.map(x=>({id:x.id,userId:x.user_id,username:x.username,displayName:x.display_name,avatarUrl:x.avatar_url||defaultAvatarUrl(x.user_id),createdAt:x.created_at}))})
})

app.post('/api/friends/request',requireUser,(req,res)=>{
  const username=normalize(req.body.username).toLowerCase()
  const target=db.prepare('SELECT id,username,display_name,is_bot,settings_json FROM users WHERE username=? COLLATE NOCASE').get(username)
  if(!target||isDeletedProfile(target.id))return res.status(404).json({error:'No Mooted user has that username.'})
  if(target.is_bot||req.user.is_bot)return res.status(400).json({error:'Bots cannot send or receive friend requests.'})
  if(target.id===req.user.id)return res.status(400).json({error:'You cannot add yourself.'})
  if(usersBlocked(db,req.user.id,target.id))return res.status(403).json({error:'A friend request cannot be sent to this user.'})
  const one=Math.min(target.id,req.user.id),two=Math.max(target.id,req.user.id)
  if(db.prepare('SELECT 1 FROM friendships WHERE user_one_id=? AND user_two_id=?').get(one,two))return res.status(409).json({error:'You are already friends.'})
  const reverse=db.prepare('SELECT id FROM friend_requests WHERE sender_id=? AND receiver_id=?').get(target.id,req.user.id)
  if(reverse){
    db.transaction(()=>{db.prepare('DELETE FROM friend_requests WHERE id=?').run(reverse.id);db.prepare('INSERT INTO friendships (user_one_id,user_two_id) VALUES (?,?)').run(one,two)})()
    notifyFriendChange(req.user.id,target.id);notifyFriendProfiles(req.user.id,target.id);return res.status(201).json({accepted:true,userId:target.id})
  }
  const requestPrivacy=JSON.parse(target.settings_json||'{}').friendRequests||'everyone'
  if(requestPrivacy!=='everyone'){
    const allowsMutuals=requestPrivacy==='friends of friends'||requestPrivacy==='friends of friends and community members'
    const allowsCommunity=requestPrivacy==='community members'||requestPrivacy==='friends of friends and community members'
    const senderFriends=new Set(allowsMutuals?friendIds(req.user.id):[]);
    const mutual=allowsMutuals&&friendIds(target.id).some(id=>senderFriends.has(id))
    const shared=allowsCommunity&&db.prepare('SELECT 1 FROM community_members mine JOIN community_members theirs ON theirs.community_id=mine.community_id WHERE mine.user_id=? AND theirs.user_id=? LIMIT 1').get(req.user.id,target.id)
    if(!mutual&&!shared)return res.status(403).json({error:'This person is not accepting friend requests from you.'})
  }
  try{const result=db.prepare('INSERT INTO friend_requests (sender_id,receiver_id) VALUES (?,?)').run(req.user.id,target.id);notifyFriendChange(req.user.id,target.id);res.status(201).json({request:{id:Number(result.lastInsertRowid),userId:target.id,username:target.username,displayName:target.display_name}})}
  catch(error){if(String(error.code).startsWith('SQLITE_CONSTRAINT'))return res.status(409).json({error:'A friend request is already pending.'});throw error}
})

app.post('/api/friends/requests/:id/accept',requireUser,(req,res)=>{
  const request=db.prepare('SELECT * FROM friend_requests WHERE id=? AND receiver_id=?').get(Number(req.params.id),req.user.id)
  if(!request||isDeletedProfile(request.sender_id))return res.status(404).json({error:'Friend request not found.'})
  if(db.prepare('SELECT 1 FROM users WHERE id IN (?,?) AND is_bot=1').get(request.sender_id,request.receiver_id))return res.status(400).json({error:'Bots cannot be added as friends.'})
  const one=Math.min(request.sender_id,request.receiver_id),two=Math.max(request.sender_id,request.receiver_id)
  db.transaction(()=>{db.prepare('DELETE FROM friend_requests WHERE id=?').run(request.id);db.prepare('INSERT OR IGNORE INTO friendships (user_one_id,user_two_id) VALUES (?,?)').run(one,two)})()
  notifyFriendChange(request.sender_id,request.receiver_id)
  notifyFriendProfiles(request.sender_id,request.receiver_id)
  res.status(204).end()
})

app.delete('/api/friends/requests/:id',requireUser,(req,res)=>{
  const request=db.prepare('SELECT * FROM friend_requests WHERE id=? AND (sender_id=? OR receiver_id=?)').get(Number(req.params.id),req.user.id,req.user.id)
  db.prepare('DELETE FROM friend_requests WHERE id=? AND (sender_id=? OR receiver_id=?)').run(Number(req.params.id),req.user.id,req.user.id)
  if(request)notifyFriendChange(request.sender_id,request.receiver_id)
  res.status(204).end()
})

app.delete('/api/friends/:userId',requireUser,(req,res)=>{
  const other=Number(req.params.userId),one=Math.min(other,req.user.id),two=Math.max(other,req.user.id)
  db.prepare('DELETE FROM friendships WHERE user_one_id=? AND user_two_id=?').run(one,two)
  notifyFriendChange(req.user.id,other)
  notifyFriendProfiles(req.user.id,other)
  res.status(204).end()
})

// Personal notes were removed. Notes people already saved stay in the database: account exports include them and account deletion erases them.
// Uploaded images are kept for 7 days (14 with Mooted Plus), videos for 3 (5 with Plus), set by the uploader's plan when sent.
// Once removed, image_url is cleared but image_expires_at stays so the message can say the attachment expired.
const cleanupExpiredNoteImages=()=>{
  const expired=db.prepare("SELECT id,user_id,image_url FROM personal_notes WHERE image_url!='' AND image_expires_at!='' AND image_expires_at<=?").all(new Date().toISOString())
  for(const note of expired){db.prepare("UPDATE personal_notes SET image_url='' WHERE id=?").run(note.id);removeUnreferencedMedia(note.image_url)}
  if(expired.length)notifyUsers(expired.map(note=>note.user_id),{type:'notes-updated'})
}
const cleanupExpiredCommunityImages=()=>{
  const expired=db.prepare("SELECT cm.id,cm.image_url,ch.id AS channelId,ch.community_id AS communityId FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id WHERE cm.image_url<>'' AND cm.image_expires_at<>'' AND cm.image_expires_at<=?").all(new Date().toISOString())
  for(const message of expired){db.prepare("UPDATE community_messages SET image_url='',attachments_json='[]' WHERE id=?").run(message.id);removeUnreferencedMedia(message.image_url)}
  for(const message of new Map(expired.map(item=>[item.channelId,item])).values())notifyCommunity(message.communityId,{type:'community-messages-updated',communityId:message.communityId,channelId:message.channelId})
}
const cleanupExpiredDirectImages=()=>{
  const expired=db.prepare("SELECT id,conversation_id AS conversationId,image_url FROM direct_messages WHERE image_url<>'' AND image_expires_at<>'' AND image_expires_at<=?").all(new Date().toISOString())
  for(const message of expired){db.prepare("UPDATE direct_messages SET image_url='',attachments_json='[]' WHERE id=?").run(message.id);removeUnreferencedMedia(message.image_url);notifyDm(message.conversationId)}
}

const cleanupExpiredForumImages=()=>{
 for(const table of ['community_forum_posts','community_forum_replies']){
 const rows=db.prepare('SELECT id,image_url FROM '+table+" WHERE image_url<>'' AND image_expires_at<>'' AND datetime(image_expires_at)<=datetime(?)").all(new Date().toISOString());
 for(const row of rows){db.prepare('UPDATE '+table+" SET image_url='' WHERE id=?").run(row.id);removeUnreferencedMedia(row.image_url)}
 }
}
db.exec(`CREATE INDEX IF NOT EXISTS idx_users_profile_banner ON users(${profileBannerSql('settings_json')})`)
for(const [table,column] of mediaReferenceColumns)trackDiscardedUpload(table,column,value=>value)
trackDiscardedUpload('users','settings_json',profileBannerSql)
videoRetention.cleanup()
cleanupExpiredNoteImages()
cleanupExpiredCommunityImages()
cleanupExpiredDirectImages()
cleanupExpiredForumImages()
setInterval(()=>{videoRetention.cleanup();cleanupExpiredNoteImages();cleanupExpiredCommunityImages();cleanupExpiredDirectImages();cleanupExpiredForumImages()},60*1000).unref()

db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString())

app.get(['/developers/docs','/developers/docs/'],(req,res)=>res.redirect(302,'/docs/'+(req.originalUrl.includes('?')?'?'+req.originalUrl.split('?')[1]:'')))
// Retired website pages.
app.get('/moderator',(req,res)=>res.redirect(301,'/moderators'+new URL(req.originalUrl,'http://localhost').search))
app.get(['/roadmap','/changelog','/blog','/press','/partners'],(req,res)=>res.redirect(302,'/'))
registerDeveloperRoutes({app,db,requireUser,iconUpload:communityIconUpload,compressIcon:compressCommunityImage,onCreate:application=>botPlatform.createBot(application),onDelete:id=>{botPlatform.deleteApplication(id);oauthPlatform.revoke(id)},onChange:(id,before)=>botPlatform.syncApplication(id,before),onReplaced:url=>botPlatform.removeUnusedUpload(url)});
const oauthPlatform=registerOAuthRoutes({app,db,requireUser,moderationFor,can,communityPermissions,notifyUsers,siteOrigin});
const botPlatform=registerBotRoutes({member:{...memberActions,createForumPost,createForumReply},pollFor:polls.pollFor,voicePeers:()=>[...voicePeers.values()],webhooks:{url:webhookUrl,target:webhookTarget,max:MAX_WEBHOOKS_PER_COMMUNITY,kinds:WEBHOOK_CHANNEL_KINDS,user:webhookUser,limited:webhookLimited,picture:url=>url.startsWith(siteOrigin+'/')?url.slice(siteOrigin.length):'/api/image-proxy?url='+encodeURIComponent(url)},app,db,requireUser,can,communityPermissions,categoryPermissions,syncChannelWithCategory,keepChannelsSynced,mayManageRole,notifyCommunity,notifyUsers,notifyDm,dmMemberIds,emitMessageSound,usersBlocked,friendIds,defaultSettings,siteOrigin,uploadDir:communityUploadDir,uniquePublicId,enforceAutomod,deniedMentionPermission,moderationFor,iconUpload:communityIconUpload,compressIcon:compressCommunityImage,auditCommunity,memberRank,mayManageMember,disconnectChannel:channelId=>{for(const peer of [...voicePeers.values()])if(peer.channelId===channelId){peer.socket.send(JSON.stringify({type:'voice-force-state',action:'disconnect'}));leaveVoicePeer(peer.socket)}},disconnectVoice:(communityId,userId)=>{for(const socket of socketClients.get(userId)||[])if(socket.voicePeer?.communityId===communityId){socket.send(JSON.stringify({type:'voice-force-state',action:'disconnect'}));leaveVoicePeer(socket)}},isUserOnline:userId=>socketClients.has(userId)||Boolean(db.prepare('SELECT 1 FROM developer_bots WHERE user_id=? AND last_seen>? AND token_hash IS NOT NULL').get(userId,Date.now()-60000))});
if(THEMES_ENABLED)registerThemeGallery({app,db,requireUser,requireStaff,hasPlus:hasMootedPlus,isStaff:hasStaffAccess,badName:name=>offensiveName(name)||blockedCommunityName(name)});
registerAppDiscovery({app,db,requireUser,imageUpload:communityBannerUpload,compressImage:compressCommunityImage});
registerBotVerification({app,db,requireUser,requireStaff,notify:id=>{const row=db.prepare('SELECT * FROM users WHERE id=?').get(id);notifyProfileUpdated(row)}});
const botInactivity=installBotInactivity({db,siteOrigin,send:(userId,text)=>notifyDm(officialAccount.send(userId,text)),notify:id=>notifyProfileUpdated(db.prepare('SELECT * FROM users WHERE id=?').get(id))});
botInactivity.check();setInterval(botInactivity.check,3600000).unref();
botPresenceObserver=botPlatform.recordPresence;botVoiceObserver=botPlatform.recordVoice;

// Apply full erasure to accounts marked deleted by the earlier deletion flow.
purgeErasedMedia(db);
purgeDiscardedUploads();
for(const account of db.prepare("SELECT * FROM users WHERE deleted_at IS NOT NULL AND email<>'placeholder@deleted.invalid'").all()){
  if(!db.prepare('SELECT 1 FROM communities WHERE owner_id=?').get(account.id)){
    eraseAccountData(db,account,accountMediaDirectories,uniquePublicId);
  }
}
setInterval(()=>{purgeErasedMedia(db);purgeDiscardedUploads()},60_000).unref();

installAccountVerification({
  app,db,requireUser,currentUser,publicUser,setSession,siteOrigin,recoveryEmailEnabled:authEmailEnabled,
  sessionKey:req=>tokenHash(req.cookies[cookieName]||''),confirmIdentity,
  revokeSessions:userId=>{for(const socket of socketClients.get(userId)||[])socket.close(1008,'Account credentials changed')},
  clearPasskeys:passkeys.clear,
  deleteAccount:retireAccount,
  deletionConflict:userId=>{
    if(db.prepare('SELECT 1 FROM communities WHERE owner_id=?').get(userId))return 'Transfer ownership of your servers before deleting your account.';
    if(db.prepare("SELECT 1 FROM user_subscriptions WHERE user_id=? AND COALESCE(provider_subscription_id,'')<>''").get(userId))return 'Resolve your payment-provider subscription before deleting your account.';
    return null;
  },
});

// A chat counts as being viewed while one of the user's sockets reports it open and visible (heartbeat every 15s).
const userViewingChat=(userId,key)=>{for(const socket of socketClients.get(userId)||[])if(socket.readyState===1&&socket.activeChat?.key===key&&Date.now()-socket.activeChat.at<35000)return true;return false};
const userAppVisible=userId=>{for(const socket of socketClients.get(userId)||[])if(socket.readyState===1&&socket.appVisibleAt&&Date.now()-socket.appVisibleAt<35000)return true;return false};
installMobilePush({app,db,requireUser,can,moderationFor,viewingChat:userViewingChat,appVisible:userAppVisible,sessionHash:req=>tokenHash(req.cookies[cookieName]||''),blocked:(sender,recipient)=>usersBlocked(db,sender,recipient)});
app.use('/api',(req,res)=>res.status(404).json({error:'API route not found.'}));
if(production){
  app.get('/company',(req,res)=>res.redirect(301,'/about'+new URL(req.originalUrl,'http://localhost').search))
  // Built files carry a hash of their contents in their name, so a device can keep them for good. The page itself and
  // the service worker are checked every time, which is how a new version is picked up.
  app.use(compression({threshold:1024}))
  app.use('/assets',express.static(path.join(root,'dist','assets'),{immutable:true,maxAge:'1y',index:false,redirect:false}),(req,res)=>res.status(404).set('Cache-Control','no-store').end())
  // The site also answers on www, so every page names its main address for search engines.
  const mainAddress=req=>`<https://mooted.app${req.path==='/index.html'?'/':encodeURI(decodeURI(req.path)).replace(/(.)\/+$/,'$1')}>; rel="canonical"`;
  app.use(express.static(path.join(root,'dist'),{setHeaders:(res,file)=>{if(file===path.join(root,'dist','index.html'))res.set('Link',mainAddress(res.req));if(/(?:\.html|[\\/]sw\.js|\.webmanifest)$/.test(file))res.set('Cache-Control','no-cache')}}))
  const canonicalHeader=req=>{try{return {Link:mainAddress(req)}}catch{return {}}};
  app.use((req,res,next)=>req.method==='GET'?res.sendFile(path.join(root,'dist','index.html'),{headers:{'Cache-Control':'no-cache',...canonicalHeader(req)}}):next())
}
app.use((error,req,res,next)=>{
  if(res.headersSent)return next(error);
  const status=Number(error.status||error.statusCode)||500;
  if(status>=500)console.error('Request failed:',error.message);
  res.status(status>=400&&status<600?status:500).json({error:status===413?'Request too large.':status===400?'Invalid request.':status===415?'Unsupported request encoding.':'Request failed.'});
});
const homeServer=installHomeServer({db,welcome:welcomeNewMember,audit:auditCommunity,notify:notifyCommunity,paused:invitesPaused,invite:process.env.MOOTED_HOME_INVITE})
{const added=homeServer.addEveryoneOnce();if(added)console.log(`Added ${added} existing account(s) to the Mooted server. This only happens once.`)}
const httpServer=app.listen(port,serverHost,()=>console.log(`Mooted server listening on http://${serverHost}:${port}`))
startStatus?.(httpServer);
const wss=new WebSocketServer({server:httpServer,path:'/ws',maxPayload:64*1024})
// Connection attempts are throttled per client address and per account. The upgrade bypasses the Express limiters;
// the address is resolved like req.ip (TRUST_PROXY). Code 1013 makes clients retry with backoff instead of giving up.
const wsAttempts=new Map()
const wsClientAddress=request=>{const trust=app.get('trust proxy fn')||(()=>false),chain=[request.socket?.remoteAddress||'',...String(request.headers['x-forwarded-for']||'').split(',').map(value=>value.trim()).filter(Boolean).reverse()];let index=0;while(index<chain.length-1&&trust(chain[index],index))index++;return chain[index]}
const wsThrottled=(key,limit)=>{const now=Date.now();if(wsAttempts.size>20000)for(const [name,bucket] of wsAttempts)if(bucket.until<=now)wsAttempts.delete(name);let bucket=wsAttempts.get(key);if(!bucket||bucket.until<=now){if(wsAttempts.size>50000)return false;bucket={count:0,until:now+60000};wsAttempts.set(key,bucket)}return ++bucket.count>limit}
wss.on('connection',(socket,request)=>{
  socket.on('error',()=>socket.terminate())
  const address=wsClientAddress(request)
  if(request.headers.origin){try{if(!validRequestOrigin(request.headers.origin,request.headers.host,production,siteOrigin)){securityEvent('ws-rejected',{reason:'origin',network:addressPrefix(address)});socket.close(1008,'Invalid request origin');return}}catch{securityEvent('ws-rejected',{reason:'origin',network:addressPrefix(address)});socket.close(1008,'Invalid request origin');return}}
  if(wsThrottled('address:'+address,300)){securityEvent('ws-rejected',{reason:'address-throttled',network:addressPrefix(address)});socket.close(1013,'Too many connection attempts');return}
  // The status monitor checks the upgrade without joining the authenticated realtime gateway.
  if(request.url==='/ws?probe=status'){socket.close(1008,'Authentication required');return}
  socket.isAlive=true
  socket.on('pong',()=>{socket.isAlive=true})
  // Only the session cookie is decoded, so a malformed escape in an unrelated cookie on the domain cannot block the connection.
  let token=''
  const sessionCookie=(request.headers.cookie||'').split(';').map(part=>part.trim()).find(part=>part.startsWith(cookieName+'='))
  if(sessionCookie)try{token=decodeURIComponent(sessionCookie.slice(cookieName.length+1))}catch{securityEvent('ws-rejected',{reason:'invalid-cookie',network:addressPrefix(address)});socket.close(1008,'Invalid cookies');return}
  const session=token?db.prepare('SELECT user_id FROM sessions WHERE token_hash=? AND expires_at>?').get(tokenHash(token),new Date().toISOString()):null
  if(!session){securityEvent('ws-rejected',{reason:token?'invalid-session':'no-session',network:addressPrefix(address)});socket.close(1008,'Authentication required');return}
  if(['banned','suspended'].includes(moderationFor(session.user_id)?.status)){securityEvent('ws-rejected',{reason:'account-restricted',userId:session.user_id});socket.close(1008,'Account restricted');return}
  const userId=session.user_id
  if(wsThrottled('user:'+userId,30)){securityEvent('ws-rejected',{reason:'user-throttled',userId});socket.close(1013,'Too many connection attempts');return}
  if((socketClients.get(userId)?.size||0)>=10){securityEvent('ws-rejected',{reason:'too-many-sockets',userId});socket.close(1008,'Too many connections');return}
  socket.sessionHash=tokenHash(token);socket.userId=userId
  socket.mobile=/[?&]mobile=1(?:&|$)/.test(request.url||'')
  if(!socketClients.has(userId))socketClients.set(userId,new Set())
  socketClients.get(userId).add(socket)
  socket.send(JSON.stringify({type:'ready'}))
  let messageWindow=Date.now(),messageCount=0,voiceWindow=Date.now(),voiceFrames=0,voiceBytes=0
  const presenceStatus=()=>db.prepare('SELECT status FROM users WHERE id=?').get(userId)?.status
  const mobilePresence=()=>onMobile(userId,presenceStatus())
  // Invisible users look offline to everyone else, so their connections are never announced as online.
  if(presenceStatus()!=='invisible')notifyUsers([...friendIds(userId),...communityPeerIds(userId)],{type:'presence-updated',userId,online:true,mobile:mobilePresence()})
  socket.on('message',raw=>{try{
    if(Date.now()-messageWindow>=1000){messageWindow=Date.now();messageCount=0}
    if(++messageCount>100){securityEvent('ws-closed',{reason:'message-rate',userId});socket.close(1008,'Too many messages');return}
    if(!db.prepare('SELECT 1 FROM sessions WHERE token_hash=? AND user_id=? AND expires_at>?').get(socket.sessionHash,userId,new Date().toISOString())||['banned','suspended'].includes(moderationFor(userId)?.status)){securityEvent('ws-closed',{reason:'session-ended',userId});socket.close(1008,'Session expired or revoked');return}
    const event=JSON.parse(String(raw))
    // Voice frames have their own, lower budget per socket: 10 control frames and 256 KB of signalling a second; excess frames are dropped.
    if(typeof event?.type==='string'&&event.type.startsWith('voice-')){if(Date.now()-voiceWindow>=1000){voiceWindow=Date.now();voiceFrames=0;voiceBytes=0}if(event.type==='voice-signal'?(voiceBytes+=raw.length)>256*1024:++voiceFrames>10)return}
    if(event.type==='ping')socket.send(JSON.stringify({type:'pong'}))
    if(event.type==='client-info'&&typeof event.mobile==='boolean'&&event.mobile!==socket.mobile){const before=mobilePresence();socket.mobile=event.mobile;const after=mobilePresence();if(after!==before)notifyUsers([...friendIds(userId),...communityPeerIds(userId)],{type:'presence-updated',userId,online:true,mobile:after})}
    if(event.type==='active-chat'){const chat=typeof event.chat==='string'&&/^(dm|channel):\d{1,20}$/.test(event.chat)?event.chat:null;socket.activeChat=chat?{key:chat,at:Date.now()}:null;socket.appVisibleAt=event.visible===true?Date.now():0}
    if(event.type==='profile-draft'){const safe={displayName:String(event.draft?.displayName||'').slice(0,32),pronouns:String(event.draft?.pronouns||'').slice(0,40),customStatus:String(event.draft?.customStatus||'').slice(0,80),settings:{profileTheme:PROFILE_THEMES_ENABLED?normaliseProfileTheme(event.draft?.settings?.profileTheme):defaultProfileTheme,aboutMe:String(event.draft?.settings?.aboutMe||'').slice(0,300),accentColor:/^#[0-9a-f]{6}$/i.test(event.draft?.settings?.accentColor)?event.draft.settings.accentColor:'#6c63ff'},decorations:normaliseDecorations(event.draft?.decorations)};for(const peer of socketClients.get(userId)||[])if(peer!==socket&&peer.readyState===1)peer.send(JSON.stringify({type:'profile-draft',draft:safe}))}
    if(event.type==='dm-typing'){
      const conversationId=Number(event.conversationId);
      if(dmMembership(conversationId,userId)&&!['banned','suspended','limited_messaging'].includes(moderationFor(userId)?.status)){
        const recipients=db.prepare('SELECT user_id AS userId FROM direct_conversation_members WHERE conversation_id=? AND user_id<>?').all(conversationId,userId).map(row=>row.userId).filter(id=>!db.prepare('SELECT 1 FROM user_blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?)').get(userId,id,id,userId));
        const user=db.prepare("SELECT id,CASE WHEN status='invisible' THEN 'offline' ELSE status END AS status,display_name AS displayName,avatar_url AS avatarUrl FROM users WHERE id=?").get(userId);
        notifyUsers(recipients,{type:'dm-typing',conversationId,user,active:Boolean(event.active)});
      }
    }
    if(event.type==='community-typing'){
      const channel=db.prepare("SELECT ch.id,ch.community_id AS communityId FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id AND m.user_id=? WHERE ch.id=? AND ch.kind='text'").get(userId,Number(event.channelId))
      if(channel&&can(channel.communityId,userId,'viewChannel',channel.id)&&can(channel.communityId,userId,'sendMessages',channel.id)){
        const typingUser=db.prepare("SELECT id,username,CASE WHEN status='invisible' THEN 'offline' ELSE status END AS status,display_name AS displayName,avatar_url AS avatarUrl FROM users WHERE id=?").get(userId)
        // Only members who can see the channel learn that someone is typing in it.
        const recipients=channelViewerIds(channel.communityId,channel.id).filter(id=>id!==userId)
        notifyUsers(recipients,{type:'community-typing',communityId:channel.communityId,channelId:channel.id,user:typingUser,active:Boolean(event.active)})
      }
    }
    if(event.type==='voice-join'){
      leaveVoicePeer(socket)
      const dmMatch=String(event.channelId||'').match(/^dm:(\d+)$/),dmId=dmMatch?Number(dmMatch[1]):null
      // DM calls follow the DM text rules: no calls across a block or from a messaging-restricted account.
      const moderation=dmId?moderationFor(userId):null
      const channel=dmId?(dmMembership(dmId,userId)&&messageRequests.canSend(dmId,userId)&&!deletedDm(dmId)&&!personalNotes.is(dmId)&&!dmBlocked(db,dmId,userId)&&!moderation?.restrictions?.messaging&&moderation?.status!=='limited_messaging'?{id:`dm:${dmId}`,communityId:null,voiceUserLimit:10,dmId}:null):db.prepare("SELECT ch.id,ch.community_id AS communityId,ch.voice_user_limit AS voiceUserLimit FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id AND m.user_id=? WHERE ch.id=? AND ch.kind='voice'").get(userId,Number(event.channelId))
      if(!channel||(!dmId&&communityPermissions(channel.communityId,userId,channel.id)?.viewChannel===false)){socket.send(JSON.stringify({type:'voice-error',error:'You cannot join this voice channel.'}));return}
      if(!dmId&&activeCommunityTimeout(channel.communityId,userId)){socket.send(JSON.stringify({type:'voice-error',error:'You cannot join voice while timed out in this community.'}));return}
      // Seeing a voice channel is not enough: joining needs Connect.
      if(!dmId&&!can(channel.communityId,userId,'connect',channel.id)){socket.send(JSON.stringify({type:'voice-error',error:'You cannot join this voice channel.'}));return}
      const peerId=String(event.peerId||'').slice(0,80)
      if(!/^[a-zA-Z0-9-]{8,80}$/.test(peerId)||voicePeers.has(peerId)){socket.send(JSON.stringify({type:'voice-error',error:'Could not create a secure voice session.'}));return}
      // Peers who lost access since their last check leave before the newcomer is told who is in the room.
      for(const other of [...(voiceRooms.get(channel.id)?.values()||[])])checkVoicePeer(other,true)
      const room=voiceRooms.get(channel.id)||new Map(),existing=[...room.values()]
      if(channel.voiceUserLimit>0&&existing.length>=channel.voiceUserLimit&&!can(channel.communityId,userId,'moveMembers',channel.id)){socket.send(JSON.stringify({type:'voice-error',error:`This voice channel is full (${channel.voiceUserLimit} people).`}));return}
      if(!existing.some(peer=>peer.userId===userId))stages.drop(channel.id,userId);
      const flags=voiceFlags({communityId:channel.communityId,userId,channelId:channel.id});
      const self=effectiveVoiceState({participant:{...voiceParticipant(userId,peerId),cameraOn:false,sharingScreen:false}},flags)
      socket.voicePeer={peerId,channelId:channel.id,communityId:channel.communityId,dmId:channel.dmId||null,userId,socket,selfMuted:false,selfDeafened:false,muted:self.muted,deafened:self.deafened,participant:self}
      if(channel.dmId)dmCalls.join(channel.dmId,userId);
      socket.send(JSON.stringify({type:'voice-participants',self,participants:existing.map(item=>item.participant)}))
      for(const other of existing)if(other.socket.readyState===1)other.socket.send(JSON.stringify({type:'voice-peer-joined',participant:self}))
      room.set(peerId,socket.voicePeer);voiceRooms.set(channel.id,room);voicePeers.set(peerId,socket.voicePeer);if(channel.communityId)botVoiceObserver({communityId:channel.communityId,userId,channelId:channel.id});if(channel.communityId)notifyVoiceRooms(channel.communityId,channel.id);else {notifyDmCall(channel.dmId);notifyDm(channel.dmId);notifyUsers(dmMemberIds(channel.dmId),{type:'dm-voice-updated',conversationId:channel.dmId})}
    }
    // Both ends must still be allowed in the room (membership, Connect, DM access) before signalling is relayed.
    if(event.type==='voice-signal'&&socket.voicePeer){const self=socket.voicePeer,target=voicePeers.get(String(event.targetPeerId||''));const payload=voiceSignalPayload(event);if(payload&&target&&target.channelId===self.channelId&&checkVoicePeer(self)&&checkVoicePeer(target)&&target.socket.readyState===1)target.socket.send(JSON.stringify({type:'voice-signal',fromPeerId:self.peerId,...payload}))}
    // State frames are only broadcast when the visible state really changes.
    if(event.type==='voice-state'&&socket.voicePeer&&checkVoicePeer(socket.voicePeer)){const peer=socket.voicePeer,before=peer.participant;peer.selfMuted=Boolean(event.muted);peer.selfDeafened=Boolean(event.deafened);peer.participant=effectiveVoiceState(peer,voiceFlags(peer));peer.muted=peer.participant.muted;peer.deafened=peer.participant.deafened;if(['muted','deafened','serverMuted','serverDeafened'].every(key=>Boolean(before?.[key])===Boolean(peer.participant[key])))return;const message=JSON.stringify({type:'voice-participant-state',peerId:peer.peerId,...peer.participant});for(const other of voiceRooms.get(peer.channelId)?.values()||[])if(other.socket.readyState===1)other.socket.send(message);notifyVoiceRooms(peer.communityId,peer.channelId)}
    if(event.type==='voice-media-state'&&socket.voicePeer&&checkVoicePeer(socket.voicePeer)){if(Boolean(socket.voicePeer.participant?.cameraOn)===Boolean(event.cameraOn)&&Boolean(socket.voicePeer.participant?.sharingScreen)===Boolean(event.sharingScreen))return;socket.voicePeer.participant={...socket.voicePeer.participant,cameraOn:Boolean(event.cameraOn),sharingScreen:Boolean(event.sharingScreen)};const message=JSON.stringify({type:'voice-participant-media',peerId:socket.voicePeer.peerId,cameraOn:Boolean(event.cameraOn),sharingScreen:Boolean(event.sharingScreen)});for(const peer of voiceRooms.get(socket.voicePeer.channelId)?.values()||[])if(peer.socket.readyState===1)peer.socket.send(message);notifyVoiceRooms(socket.voicePeer.communityId,socket.voicePeer.channelId)}
    if(event.type==='voice-moderate'&&socket.voicePeer){const target=voicePeers.get(String(event.targetPeerId||'')),action=String(event.action||'');if(target&&target.channelId===socket.voicePeer.channelId&&action==='disconnect'){const permission=action==='disconnect'?'moveMembers':action==='deafen'?'deafenMembers':'muteMembers';const community=db.prepare('SELECT * FROM communities WHERE id=?').get(socket.voicePeer.communityId);if(community&&mayManageMember(community,userId,target.userId)&&can(community.id,userId,permission,socket.voicePeer.channelId))evictVoicePeer(target,'moderator-disconnect')}}
    if(event.type==='voice-leave')leaveVoicePeer(socket)
  }catch{}})
  socket.on('close',()=>{leaveVoicePeer(socket);const group=socketClients.get(userId),wasMobile=group?.has(socket)?mobilePresence():false;group?.delete(socket);if(group?.size===0){socketClients.delete(userId);if(presenceStatus()!=='invisible')notifyUsers([...friendIds(userId),...communityPeerIds(userId)],{type:'presence-updated',userId,online:false,mobile:false})}else if(group&&mobilePresence()!==wasMobile)notifyUsers([...friendIds(userId),...communityPeerIds(userId)],{type:'presence-updated',userId,online:true,mobile:!wasMobile})})
})
const expireTimedStatuses=()=>{for(const id of expirePresenceTimers(db)){botPresenceObserver(id);notifyUsers([id,...friendIds(id),...communityPeerIds(id)],{type:'profile-updated',userId:id});notifyUsers([id],{type:'state-updated'});notifyUsers([...friendIds(id),...communityPeerIds(id)],{type:'presence-updated',userId:id,online:socketClients.has(id),mobile:onMobile(id,db.prepare('SELECT status FROM users WHERE id=?').get(id)?.status)})}};
expireTimedStatuses();setInterval(expireTimedStatuses,10000).unref();
// Sockets whose session was signed out, revoked or expired, or whose account was banned or suspended, are closed here even if
// the client never sends a frame. Idle voice peers are re-checked too, so a timeout or permission change ends their voice access.
const socketSessionValid=(hash,userId,now)=>Boolean(db.prepare('SELECT 1 FROM sessions WHERE token_hash=? AND user_id=? AND expires_at>?').get(hash,userId,now))&&!['banned','suspended'].includes(moderationFor(userId)?.status)
const socketHeartbeat=setInterval(()=>{const now=new Date().toISOString(),checked=new Map();for(const socket of wss.clients){if(socket.isAlive===false){socket.terminate();continue}if(socket.sessionHash){const key=socket.sessionHash+':'+socket.userId;if(!checked.has(key))checked.set(key,socketSessionValid(socket.sessionHash,socket.userId,now));if(!checked.get(key)){securityEvent('ws-closed',{reason:'session-ended',userId:socket.userId});socket.close(1008,'Session expired or revoked');continue}}if(socket.voicePeer)checkVoicePeer(socket.voicePeer,true);socket.isAlive=false;socket.ping()}},30000)
socketHeartbeat.unref?.()
