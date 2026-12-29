// Edit /content/pages/*.md and /content/page-settings.json.
import {pages} from '../generated/site-content.js';
import {footer} from '../generated/site-footer.js';
// "contacts" in page-settings.json lists keys from footer.json → contacts (contact, legal, privacy).
const withContacts=page=>({...page,contacts:(page.contacts||[]).map(key=>footer.contacts?.[key]).filter(Boolean)});
export const pageData=Object.fromEntries(Object.entries(pages).filter(([id])=>!['terms','privacy'].includes(id)).map(([id,page])=>[id==='company'?'/about':'/'+id,withContacts(page)]));
export const legalPages={terms:withContacts(pages.terms),privacy:withContacts(pages.privacy)};
