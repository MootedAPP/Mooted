// A random ending for test usernames. The characters can't spell anything, so the name filter never turns one away.
import crypto from 'node:crypto';
const characters='xzqv26';
export const nameTag=(length=6)=>Array.from({length},()=>characters[crypto.randomInt(characters.length)]).join('');
