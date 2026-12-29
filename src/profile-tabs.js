// The tabs on a big profile, in the order their owner chose. Shared by the server and the app.
export const PROFILE_TABS = ['overview', 'activity', 'blog', 'friends', 'communities'];
export const normaliseProfileTabs = value => [...new Set([...(Array.isArray(value) ? value.filter(id => PROFILE_TABS.includes(id)) : []), ...PROFILE_TABS])];
