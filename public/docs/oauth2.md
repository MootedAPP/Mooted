# OAuth2

Let people sign in to your app with Mooted and read data they agree to share.

## Sign-in flow

- In the Developer Portal open **OAuth2**, add your exact redirect URI and generate a client secret (skip the secret for public desktop or mobile clients).
- Create a random `code_verifier` (43–128 characters) and its S256 `code_challenge`, plus a random `state`.
- Send the person to `https://mooted.app/developers/oauth2/authorize?response_type=code&client_id=CLIENT_ID&redirect_uri=REDIRECT_URI&scope=identify%20communities&state=STATE&code_challenge=CHALLENGE&code_challenge_method=S256`.
- After they approve, Mooted redirects to your URI with `code` and `state`. Check `state`, then exchange the code with `POST /api/oauth2/token` within 60 seconds.
- Call the endpoints below with the access token. Refresh it with `grant_type=refresh_token` when it expires after an hour.

## Scopes

| Scope | Lets you |
| --- | --- |
| `identify` | Read your profile |
| `email` | Read your email address |
| `communities` | See the communities you belong to |
| `communities.members.read` | Read your membership and roles in a community |
| `communities.channels.read` | List the community channels you can see |
| `relationships.read` | Read your friends list |
| `presence.read` | Read your status and activity |

A full example is available as [example-oauth.mjs](https://mooted.app/developers/example-oauth.mjs).

## Exchange a code or refresh a token

`POST /api/oauth2/token`

Turns the one-time code from the consent screen into an access token, or swaps a refresh token for a new pair. Access tokens last one hour. Refresh tokens last 30 days and rotate on every use; reusing an old refresh token revokes the whole chain, and so does sending an authorization code a second time. Send client credentials with HTTP Basic or as client_id/client_secret fields. Public clients send only client_id. Accepts JSON or form-encoded bodies.

- **Credential:** OAuth2 client credentials (`Authorization: Basic base64(client_id:client_secret)`)
- **Rate limit:** 100 requests per minute per IP address across /api/oauth2.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| grant_type | body | string | Yes | authorization_code or refresh_token. One of: authorization_code, refresh_token |
| code | body | string | No | The code from your redirect URI (authorization_code only). Valid for 60 seconds, once. |
| redirect_uri | body | string | No | Exactly the redirect URI used to get the code (authorization_code only). |
| code_verifier | body | string | No | The PKCE verifier whose S256 hash you sent as code_challenge (authorization_code only). 43–128 characters |
| refresh_token | body | string | No | Your current refresh token (refresh_token only). |
| client_id | body | string | No | Your application ID, if not using HTTP Basic. |
| client_secret | body | string | No | Your client secret, if not using HTTP Basic. Not used by public clients. |

### Example request

```bash
curl -X POST "https://mooted.app/api/oauth2/token" \
  -u "$CLIENT_ID:$CLIENT_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"grant_type":"authorization_code","code":"mcode_CODE","redirect_uri":"https://example.com/callback","code_verifier":"VERIFIER_43_TO_128_CHARACTERS"}'
```

### Example response

```
HTTP 200

{
  "access_token": "maccess_...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "refresh_token": "mrefresh_...",
  "scope": "identify communities"
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 | `invalid_grant` | The code or refresh token is wrong, expired or already used, or redirect_uri/code_verifier do not match. |
| 401 | `invalid_client` | Unknown client, wrong secret, or the client owner is suspended. |

## Revoke a token

`POST /api/oauth2/token/revoke`

Revokes an access or refresh token and every token issued from the same authorization. Always returns 200 so you cannot probe for valid tokens.

- **Credential:** OAuth2 client credentials (`Authorization: Basic base64(client_id:client_secret)`)
- **Rate limit:** 100 requests per minute per IP address across /api/oauth2.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| token | body | string | Yes | An access token or refresh token. |

### Example request

```bash
curl -X POST "https://mooted.app/api/oauth2/token/revoke" \
  -u "$CLIENT_ID:$CLIENT_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"token":"mrefresh_..."}'
```

### Example response

```
HTTP 200

{}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `invalid_client` | Unknown client, wrong secret, or the client owner is suspended. |

## Get the signed-in user

`GET /api/oauth2/users/@me`

Returns the profile of the person who authorized your app. email is only included when the token has the email scope.

- **Credential:** OAuth2 access token (`Authorization: Bearer $ACCESS_TOKEN`)
- **OAuth2 scope:** identify (email also needs email)
- **Rate limit:** 100 requests per minute per IP address across /api/oauth2.

### Example request

```bash
curl "https://mooted.app/api/oauth2/users/@me" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

### Example response

```
HTTP 200

{
  "id": 123,
  "publicId": "104857600123",
  "username": "sam#1024",
  "displayName": "Sam",
  "avatarUrl": "",
  "bannerUrl": "",
  "email": "sam@example.com"
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `invalid_token` | Missing, expired or revoked access token. |
| 403 | `insufficient_scope` | The token was not granted the scope this endpoint needs. |

## List the user’s communities

`GET /api/oauth2/users/@me/communities`

Lists the communities the person belongs to, whether they own each one and their resolved community-level permissions, so you can show the communities they can manage (for example where they have manageCommunity to install your bot).

- **Credential:** OAuth2 access token (`Authorization: Bearer $ACCESS_TOKEN`)
- **OAuth2 scope:** communities
- **Rate limit:** 100 requests per minute per IP address across /api/oauth2.

### Example request

```bash
curl "https://mooted.app/api/oauth2/users/@me/communities" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

### Example response

```
HTTP 200

{
  "communities": [
    {
      "id": 42,
      "name": "My community",
      "iconUrl": "https://mooted.app/community-uploads/icon.png",
      "owner": true,
      "permissions": [
        "administrator",
        "manageCommunity",
        "viewChannel"
      ]
    }
  ]
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `invalid_token` | Missing, expired or revoked access token. |
| 403 | `insufficient_scope` | The token was not granted the scope this endpoint needs. |

## Get the user’s status

`GET /api/oauth2/users/@me/presence`

Returns the status and activity the person has set.

- **Credential:** OAuth2 access token (`Authorization: Bearer $ACCESS_TOKEN`)
- **OAuth2 scope:** presence.read
- **Rate limit:** 100 requests per minute per IP address across /api/oauth2.

### Example request

```bash
curl "https://mooted.app/api/oauth2/users/@me/presence" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

### Example response

```
HTTP 200

{
  "status": "online",
  "activity": "Playing chess"
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `invalid_token` | Missing, expired or revoked access token. |
| 403 | `insufficient_scope` | The token was not granted the scope this endpoint needs. |

## List the user’s friends

`GET /api/oauth2/users/@me/relationships`

Lists the person’s friends.

- **Credential:** OAuth2 access token (`Authorization: Bearer $ACCESS_TOKEN`)
- **OAuth2 scope:** relationships.read
- **Rate limit:** 100 requests per minute per IP address across /api/oauth2.

### Example request

```bash
curl "https://mooted.app/api/oauth2/users/@me/relationships" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

### Example response

```
HTTP 200

{
  "friends": [
    {
      "id": 124,
      "username": "alex#2048",
      "displayName": "Alex",
      "avatarUrl": ""
    }
  ]
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `invalid_token` | Missing, expired or revoked access token. |
| 403 | `insufficient_scope` | The token was not granted the scope this endpoint needs. |

## Get the user’s membership

`GET /api/oauth2/users/@me/communities/{communityId}/member`

Returns when the person joined a community and which roles they have there.

- **Credential:** OAuth2 access token (`Authorization: Bearer $ACCESS_TOKEN`)
- **OAuth2 scope:** communities.members.read
- **Rate limit:** 100 requests per minute per IP address across /api/oauth2.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | A community ID from GET /api/oauth2/users/@me/communities. |

### Example request

```bash
curl "https://mooted.app/api/oauth2/users/@me/communities/42/member" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

### Example response

```
HTTP 200

{
  "communityId": 42,
  "userId": 123,
  "role": "member",
  "joinedAt": "2026-11-08 12:00:00",
  "roles": [
    {
      "id": 7,
      "name": "Support",
      "color": "#447fd8"
    }
  ]
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `invalid_token` | Missing, expired or revoked access token. |
| 403 | `insufficient_scope` | The token was not granted the scope this endpoint needs. |
| 404 |  | The person is not a member of that community. |

## List channels the user can see

`GET /api/oauth2/users/@me/communities/{communityId}/channels`

Lists the channels in a community that the person can view.

- **Credential:** OAuth2 access token (`Authorization: Bearer $ACCESS_TOKEN`)
- **OAuth2 scope:** communities.channels.read
- **Rate limit:** 100 requests per minute per IP address across /api/oauth2.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | A community ID from GET /api/oauth2/users/@me/communities. |

### Example request

```bash
curl "https://mooted.app/api/oauth2/users/@me/communities/42/channels" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

### Example response

```
HTTP 200

{
  "channels": [
    {
      "id": 100,
      "name": "general",
      "kind": "text",
      "topic": "",
      "categoryId": null
    }
  ]
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `invalid_token` | Missing, expired or revoked access token. |
| 403 | `insufficient_scope` | The token was not granted the scope this endpoint needs. |
| 404 |  | The person is not a member of that community. |

