// What every account can do. The server enforces these and the app shows them.
export const LIMITS={
 mediaUploadMB:5,
 imageRetentionDays:7,
 videoRetentionDays:3,
 maxBioLength:300,
 maxCommunities:20,
 maxMessageLength:1500,
};
export const serverLimitError={error:`You can be in up to ${LIMITS.maxCommunities} servers. Leave a server to join or create another.`,code:'SERVER_LIMIT',limit:LIMITS.maxCommunities};
