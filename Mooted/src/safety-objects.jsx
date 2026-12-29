// The big glossy pictures for the Safety Library's categories and the support page's topics.
import React from 'react';

const Fill=({id,from,to,mid})=><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop stopColor={from}/>{mid&&<stop offset=".5" stopColor={mid}/>}<stop offset="1" stopColor={to}/></linearGradient>;

const objects={
  'account-security':u=><>
    <defs><Fill id={u+'a'} from="#fff" mid="#c9c2ff" to="#8176dc"/><Fill id={u+'b'} from="#ffe7a6" mid="#ffbd5c" to="#f07a5e"/></defs>
    <path d="M72 112V76a48 48 0 0 1 96 0v36" fill="none" stroke={`url(#${u}a)`} strokeWidth="24"/>
    <rect x="42" y="104" width="172" height="130" rx="34" fill="#8f3558"/><rect x="32" y="96" width="172" height="130" rx="34" fill={`url(#${u}b)`}/>
    <rect x="46" y="107" width="144" height="30" rx="15" fill="#fff" opacity=".35"/><circle cx="118" cy="156" r="17" fill="#5b2347"/><path d="M110 162h16l7 36h-30Z" fill="#5b2347"/>
  </>,
  privacy:u=><>
    <defs><Fill id={u+'a'} from="#fff" to="#c4f3e4"/><Fill id={u+'b'} from="#8ef5d2" mid="#1fb893" to="#0a6a70"/></defs>
    <path d="M20 134Q124 14 232 134 124 254 20 134Z" fill="#075052"/><path d="M12 124Q116 4 224 124 116 244 12 124Z" fill={`url(#${u}a)`}/>
    <circle cx="118" cy="124" r="54" fill={`url(#${u}b)`}/><circle cx="118" cy="124" r="25" fill="#07363c"/><circle cx="136" cy="104" r="13" fill="#fff"/><circle cx="100" cy="144" r="6" fill="#fff" opacity=".6"/>
  </>,
  reporting:u=><>
    <defs><Fill id={u+'a'} from="#fff" mid="#ffd3d0" to="#cf7f91"/><Fill id={u+'b'} from="#fff0b0" mid="#ffc45e" to="#ff8f4e"/></defs>
    <ellipse cx="76" cy="226" rx="56" ry="13" fill="#6f1739"/><rect x="64" y="20" width="21" height="208" rx="10.5" fill={`url(#${u}a)`}/>
    <path d="M92 46c44-26 72 24 134-4l-24 52 26 48c-60 28-92-20-136 4Z" fill="#7d1b40"/><path d="M85 38c44-26 72 24 134-4l-24 52 26 48c-60 28-92-20-136 4Z" fill={`url(#${u}b)`}/>
    <path d="M85 38c44-26 72 24 134-4l-8 17c-52 24-84-24-126 2Z" fill="#fff" opacity=".4"/><rect x="133" y="62" width="17" height="44" rx="8.5" fill="#8d2247"/><circle cx="141.500" cy="122" r="9.500" fill="#8d2247"/>
  </>,
  moderation:u=><>
    <defs><Fill id={u+'a'} from="#fff" mid="#b9dcff" to="#6f8ef0"/><Fill id={u+'b'} from="#7cc0ff" to="#2a49c9"/></defs>
    <path d="M128 18 224 50v80c0 58-38 92-96 114C70 222 32 188 32 130V50Z" fill="#12327f"/><path d="M118 10 214 42v80c0 58-38 92-96 114C60 214 22 180 22 122V42Z" fill={`url(#${u}a)`}/>
    <path d="M118 32 194 57v66c0 46-30 72-76 90-46-18-76-44-76-90V57Z" fill={`url(#${u}b)`}/><path d="M118 32 42 57v66c0 46 30 72 76 90Z" fill="#fff" opacity=".14"/>
  </>,
  scams:u=><>
    <defs><Fill id={u+'a'} from="#ffd9e4" mid="#ff8fae" to="#cf3f7a"/><Fill id={u+'b'} from="#fff6cf" to="#ffc04a"/><Fill id={u+'c'} from="#fff" mid="#d5dcf5" to="#8894c4"/></defs>
    <rect x="42" y="136" width="158" height="104" rx="18" fill="#742a14"/><rect x="34" y="128" width="158" height="104" rx="18" fill={`url(#${u}a)`}/><rect x="22" y="98" width="182" height="46" rx="15" fill={`url(#${u}a)`}/><rect x="32" y="104" width="162" height="12" rx="6" fill="#fff" opacity=".35"/>
    <rect x="96" y="98" width="34" height="134" fill={`url(#${u}b)`}/><path d="M112 96C56 98 40 74 54 56s50 0 58 40c8-40 44-58 58-40s-2 42-58 40Z" fill="none" stroke={`url(#${u}b)`} strokeWidth="15" strokeLinejoin="round"/>
    <path d="M214 0v112a34 34 0 0 1-68 0v-6" fill="none" stroke={`url(#${u}c)`} strokeWidth="13" strokeLinecap="round"/><path d="m134 116 12-30 20 24Z" fill="#e3e8fa"/>
  </>,
  families:u=><>
    <defs><Fill id={u+'a'} from="#fff" mid="#ffd0f4" to="#c26fd6"/><Fill id={u+'b'} from="#fff3b8" mid="#ffc766" to="#f58a58"/></defs>
    <path d="M22 236c0-62 26-98 68-98s68 36 68 98Z" fill={`url(#${u}a)`}/><circle cx="90" cy="86" r="44" fill={`url(#${u}a)`}/><path d="M120 236c0-46 20-72 53-72s53 26 53 72Z" fill="#6d1f86"/><path d="M114 236c0-46 20-72 53-72s53 26 53 72Z" fill={`url(#${u}b)`}/><circle cx="167" cy="132" r="34" fill={`url(#${u}b)`}/>
    <path d="M190 70c-34-22-30-50-10-50 7 0 10 6 10 6s3-6 10-6c20 0 24 28-10 50Z" fill="#fff"/><ellipse cx="76" cy="68" rx="16" ry="10" fill="#fff" opacity=".7" transform="rotate(-35 76 68)"/><ellipse cx="156" cy="118" rx="12" ry="7" fill="#fff" opacity=".6" transform="rotate(-35 156 118)"/>
  </>,
  // ---- Support topics
  billing:u=><>
    <defs><Fill id={u+'a'} from="#fff" mid="#ffe1b0" to="#ff9b57"/><Fill id={u+'b'} from="#fff6cf" mid="#ffd25e" to="#ee8b2c"/></defs>
    <g transform="rotate(-12 120 130)"><rect x="24" y="72" width="196" height="130" rx="24" fill="#7a2f10"/><rect x="14" y="62" width="196" height="130" rx="24" fill={`url(#${u}a)`}/><rect x="14" y="88" width="196" height="28" fill="#7a2f10"/><rect x="28" y="70" width="168" height="9" rx="4.500" fill="#fff" opacity=".5"/><rect x="34" y="144" width="70" height="13" rx="6.500" fill="#7a2f10" opacity=".45"/><rect x="34" y="165" width="44" height="11" rx="5.500" fill="#7a2f10" opacity=".3"/></g>
    <circle cx="184" cy="188" r="46" fill="#7a2f10"/><circle cx="177" cy="181" r="46" fill={`url(#${u}b)`}/><circle cx="177" cy="181" r="33" fill="none" stroke="#fff" strokeWidth="5" opacity=".55"/><path d="m177 160 6.500 13.500 14.500 2-10.500 10.300 2.500 14.700-13-7-13 7 2.500-14.700-10.500-10.300 14.500-2Z" fill="#a34a12"/>
  </>,
  technical:u=><>
    <defs><Fill id={u+'a'} from="#fff" mid="#b6f7dc" to="#2fae8c"/><Fill id={u+'b'} from="#d9fff0" mid="#4fdcb0" to="#0b7d6b"/></defs>
    <g fill="none" stroke="#063f3a" strokeWidth="15" strokeLinecap="round"><path d="M66 112 30 86M62 152H18M70 190l-34 28M176 112l36-26M180 152h44M172 190l34 28"/><path d="M96 54 78 24M146 54l18-30"/></g>
    <ellipse cx="128" cy="158" rx="68" ry="82" fill="#063f3a"/><ellipse cx="121" cy="150" rx="68" ry="82" fill={`url(#${u}b)`}/><path d="M121 72v158" stroke="#063f3a" strokeWidth="8"/><path d="M72 94a50 46 0 0 1 98 0c-28 16-70 16-98 0Z" fill={`url(#${u}a)`}/><circle cx="101" cy="76" r="8" fill="#063f3a"/><circle cx="141" cy="76" r="8" fill="#063f3a"/>
    <circle cx="90" cy="146" r="13" fill="#063f3a" opacity=".55"/><circle cx="152" cy="146" r="13" fill="#063f3a" opacity=".55"/><circle cx="97" cy="188" r="10" fill="#063f3a" opacity=".55"/><circle cx="145" cy="188" r="10" fill="#063f3a" opacity=".55"/><path d="M66 134c4-20 12-32 22-40" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" opacity=".5"/>
  </>,
  appeal:u=><>
    <defs><Fill id={u+'a'} from="#fff" mid="#cfe6ff" to="#6a9be8"/><Fill id={u+'b'} from="#fff3b8" mid="#ffc766" to="#e98a3f"/></defs>
    <rect x="46" y="208" width="156" height="30" rx="15" fill="#0d2f63"/><rect x="38" y="200" width="156" height="30" rx="15" fill={`url(#${u}a)`}/><rect x="110" y="42" width="14" height="164" rx="7" fill={`url(#${u}a)`}/>
    <path d="M30 66q88-34 176 0" fill="none" stroke={`url(#${u}a)`} strokeWidth="14" strokeLinecap="round"/><circle cx="117" cy="40" r="19" fill={`url(#${u}b)`}/><circle cx="111" cy="34" r="6" fill="#fff" opacity=".7"/>
    <g fill="none" stroke="#dcecff" strokeWidth="5" strokeLinejoin="round"><path d="m8 138 26-66 26 66M176 138l26-66 26 66"/></g><path d="M-4 134h76a38 38 0 0 1-76 0ZM164 134h76a38 38 0 0 1-76 0Z" fill={`url(#${u}b)`}/><path d="M2 139h64M170 139h64" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".5"/>
  </>,
};
export function SafetyObject({topic}){return <svg className="sl-object" viewBox="0 0 240 250" aria-hidden="true">{objects[topic.id]?.(React.useId().replace(/\W/g,''))}</svg>}
