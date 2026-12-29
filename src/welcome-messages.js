// Random welcome lines posted when somebody joins a community.
// "{user}" is replaced with the new member's name.
export const WELCOME_MESSAGES = [
  '{user} is in. The kettle is on.',
  'Say hello to {user}, our newest member.',
  '{user} found the way here.',
  'One more seat taken: welcome, {user}!',
  '{user} pulled up a chair.',
  'The door opened and in came {user}.',
  'Lovely to have you, {user}.',
  '{user} is one of us now.',
  'You made a good choice, {user}.',
  '{user} joined the conversation.',
  'Make some room, {user} is here.',
  '{user} arrived. Make yourself at home.',
];

export const welcomeTemplate = (index) => WELCOME_MESSAGES[Math.abs(Number(index) || 0) % WELCOME_MESSAGES.length];
export const welcomeText = (index, name) => welcomeTemplate(index).replace('{user}', String(name || 'Someone'));
export const randomWelcomeIndex = () => Math.floor(Math.random() * WELCOME_MESSAGES.length);

// Welcome messages are on unless turned off (older communities used hideJoinMessages).
export const welcomeEnabled = (settings = {}) => settings.welcomeMessages !== undefined ? settings.welcomeMessages !== false : !settings.hideJoinMessages;
