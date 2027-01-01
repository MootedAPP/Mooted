// The services behind the staff dashboard, plus support, bugs and profile extras.
import {hasStaffAccess,isMootedAdmin} from '../admin-access.js';
import {registerStaffTools} from '../staff-tools-api.js';
import {registerStaffStatistics} from '../staff-statistics-api.js';
import {registerStaffDashboard} from '../staff-dashboard-api.js';
import {registerDataBackup} from '../data-backup.js';
import {registerDesktopReleases} from '../desktop-releases-api.js';
import {registerAndroidReleases} from '../android-releases-api.js';
import {installCaseFiles} from '../case-files.js';
import {registerSupport} from '../support-api.js';
import {sendAccountEmail} from '../email-verification.js';
import {registerBugs} from '../bugs-api.js';
import {registerModeratorApplications} from '../moderator-api.js';
import {usersBlocked} from '../block-policy.js';
import {registerTwitchConnections} from '../twitch-connections-api.js';
import {registerRichPresence} from '../rich-presence-api.js';
import {registerProfileBlog} from '../profile-blog-api.js';
import {registerProfileWidgets} from '../profile-widgets-api.js';
import fs from 'node:fs';
import {registerIgdb} from '../igdb-api.js';

export function registerStaffServices({
 root,dataDir,db,app,production,authEmailEnabled,siteOrigin,cookieName,publicStatusOrigin,relayStatus,desktopReleaseDir,tokenHash,
 userBadges,profileBannerFor,publicUser,totpKey,passkeys,accountNotice,confirmIdentity,currentUser,socketClients,
 friendIds,communityPeerIds,notifyUsers,notifyDm,maySeeDetails,notifyProfileUpdated,moderationFor,officialAccount,retireAccount,requireUser,
 githubProfile,knownUser,denyRestricted,purgeDiscardedUploads,communityBannerUpload,compressCommunityImage,reports
}){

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
 registerAndroidReleases({app,requireUser,requireStaff,releaseDir:desktopReleaseDir});
 // Support requests (/support) and the public bug board (/bugs).
 const caseFiles=installCaseFiles({db,dataDir});
 const support=registerSupport({app,db,fileReport:reports.fromSupport,currentUser,requireUser,requireStaff,moderationFor,notifyUsers,files:caseFiles,sendEmail:sendAccountEmail,mailEnabled:authEmailEnabled||!production&&Boolean(process.env.MOOTED_RESEND_URL)/* a stand-in, in tests */,siteOrigin,production});
 registerBugs({app,db,currentUser,requireUser,requireStaff,denyRestricted,notifyUsers,files:caseFiles,onStatus:support.bugChanged,origin:siteOrigin,production});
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
 return {requireStaff,twitch,richPresence,profileBlog,support,staffTools};
}
