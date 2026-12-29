// The browser's side of passkeys: turns the server's options into what the browser expects and its answers back into JSON.
const toBytes = value => Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
const toText = buffer => btoa(String.fromCharCode(...new Uint8Array(buffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ids = list => (list || []).map(item => ({...item, id: toBytes(item.id)}));

export const passkeysSupported = () => typeof window !== 'undefined' && Boolean(window.PublicKeyCredential && navigator.credentials?.create);

async function send(url, body, method = 'POST') {
  const response = await fetch(url, {method, headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body || {})});
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(Error(data.error || 'Something went wrong. Please try again.'), {status: response.status});
  return data;
}

// `cancelled` marks the person closing their device's prompt, which is not worth an alarming error.
function explain(error) {
  if (['NotAllowedError', 'AbortError'].includes(error?.name)) return Object.assign(Error('No passkey was used. You can try again.'), {cancelled: true});
  if (error?.name === 'InvalidStateError') return Error('This device already has a passkey for your account.');
  if (error?.name === 'SecurityError') return Error('Passkeys can’t be used on this address.');
  if (['NotSupportedError', 'ConstraintError'].includes(error?.name)) return Error('This device can’t make a passkey. Set up a screen lock or PIN first.');
  return error;
}

export async function createPasskey(confirmation) {
  const {publicKey} = await send('/api/account/passkeys/register/options', confirmation);
  let made;
  try {
    made = await navigator.credentials.create({publicKey: {...publicKey, challenge: toBytes(publicKey.challenge), user: {...publicKey.user, id: toBytes(publicKey.user.id)}, excludeCredentials: ids(publicKey.excludeCredentials)}});
  } catch (error) { throw explain(error); }
  return send('/api/account/passkeys', {credential: {id: made.id, type: made.type, response: {
    clientDataJSON: toText(made.response.clientDataJSON), attestationObject: toText(made.response.attestationObject), transports: made.response.getTransports?.() || [],
  }}});
}
export const renamePasskey = (id, name) => send('/api/account/passkeys/' + id, {name}, 'PATCH');
export const removePasskey = (id, password) => send('/api/account/passkeys/' + id, {password}, 'DELETE');

export async function signInWithPasskey() {
  const {publicKey} = await send('/api/login/passkey/options');
  let answer;
  try {
    answer = await navigator.credentials.get({publicKey: {...publicKey, challenge: toBytes(publicKey.challenge), allowCredentials: ids(publicKey.allowCredentials)}});
  } catch (error) { throw explain(error); }
  return send('/api/login/passkey', {credential: {id: answer.id, type: answer.type, response: {
    clientDataJSON: toText(answer.response.clientDataJSON), authenticatorData: toText(answer.response.authenticatorData),
    signature: toText(answer.response.signature), userHandle: answer.response.userHandle ? toText(answer.response.userHandle) : null,
  }}});
}
