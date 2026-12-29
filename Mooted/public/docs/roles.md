# Roles

Create and edit roles and give them to members.

## List roles

`GET /api/v1/communities/{communityId}/roles`

Lists the community’s roles, highest first, with their permissions. managed is true for a bot’s installation role and everyone for @everyone.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** viewChannel
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |

### Example request

```bash
curl "https://mooted.app/api/v1/communities/42/roles" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 200

{
  "roles": [
    {
      "id": 7,
      "name": "Support",
      "color": "#447fd8",
      "position": 2,
      "permissions": {
        "viewChannel": true,
        "sendMessages": true
      },
      "mentionable": true,
      "hoist": false,
      "managed": false,
      "everyone": false
    }
  ]
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | The bot does not currently hold this permission through @everyone or its roles, or a channel overwrite denies it. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Create a role

`POST /api/v1/communities/{communityId}/roles`

Creates a role at the bottom of the list, just above @everyone. The bot can only give a role permissions it has itself.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageRoles
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| name | body | string | Yes | Role name. Cannot be @everyone. 1–100 characters |
| color | body | string | No | Hex colour such as #447fd8. Default: #ffffff |
| permissions | body | object | No | Map of permission name to true/false. See Permissions for the names. |
| mentionable | body | boolean | No | Whether anyone may mention the role. Default: false |
| hoist | body | boolean | No | Whether members are shown separately in the member list. Default: false |

### Example request

```bash
curl -X POST "https://mooted.app/api/v1/communities/42/roles" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Support","color":"#447fd8","permissions":{"viewChannel":true,"sendMessages":true},"mentionable":true}'
```

### Example response

```
HTTP 201

{
  "id": 7,
  "name": "Support",
  "color": "#447fd8",
  "permissions": {
    "viewChannel": true,
    "sendMessages": true
  },
  "mentionable": true,
  "hoist": false,
  "position": 2,
  "managed": false,
  "everyone": false
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Invalid name, colour or unknown permission names. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | Missing Manage roles, or the role would get a permission the bot does not have. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Edit a role

`PATCH /api/v1/communities/{communityId}/roles/{roleId}`

Changes a role’s name, colour or permissions. Fields you leave out keep their current value. The bot cannot edit @everyone, its own installation role, or roles at or above its highest role.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageRoles
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| roleId | path | integer | Yes | Role ID from GET /communities/{communityId}/roles. |
| name | body | string | No | Role name. 1–100 characters |
| color | body | string | No | Hex colour such as #447fd8. |
| permissions | body | object | No | Replaces the role’s permission map. |
| mentionable | body | boolean | No | Whether anyone may mention the role. |
| hoist | body | boolean | No | Whether members are shown separately in the member list. |

### Example request

```bash
curl -X PATCH "https://mooted.app/api/v1/communities/42/roles/7" \
  -H "Authorization: Bot $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Senior support"}'
```

### Example response

```
HTTP 200

{
  "id": 7,
  "name": "Senior support",
  "color": "#447fd8",
  "permissions": {
    "viewChannel": true,
    "sendMessages": true
  },
  "mentionable": true,
  "hoist": false,
  "position": 2,
  "managed": false,
  "everyone": false
}
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 400 |  | Invalid name, colour or permissions. |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | Missing Manage roles, the role is protected, or it is ranked at or above the bot. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 |  | Role not found in this community. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Delete a role

`DELETE /api/v1/communities/{communityId}/roles/{roleId}`

Deletes a role and removes it from everyone who had it. The same protections as editing apply.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageRoles
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| roleId | path | integer | Yes | Role ID from GET /communities/{communityId}/roles. |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/communities/42/roles/7" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | Missing Manage roles, the role is protected, or it is ranked at or above the bot. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 |  | Role not found in this community. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Give a member a role

`PUT /api/v1/communities/{communityId}/members/{userId}/roles/{roleId}`

Adds a role to a member. The role and the member must both rank below the bot. Giving a role the member already has does nothing.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageRoles
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| userId | path | integer | Yes | User ID of a community member (from GET /communities/{communityId}/members). |
| roleId | path | integer | Yes | Role ID from GET /communities/{communityId}/roles. |

### Example request

```bash
curl -X PUT "https://mooted.app/api/v1/communities/42/members/123/roles/7" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | Missing Manage roles, the role or member ranks at or above the bot, or the role carries permissions the bot lacks. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 |  | Role not found in this community. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

## Take a role from a member

`DELETE /api/v1/communities/{communityId}/members/{userId}/roles/{roleId}`

Removes a role from a member. The same hierarchy rules as giving a role apply.

- **Credential:** Bot token (`Authorization: Bot $TOKEN`)
- **Permission:** manageRoles
- **Rate limit:** Counts toward the bot REST budget: 120 requests per minute, or 1200 per minute for verified bots (Mooted staff can raise a bot's budget). Check the X-RateLimit-* headers and wait Retry-After seconds after a 429.

### Parameters

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| communityId | path | integer | Yes | Community ID from GET /communities (communityId). |
| userId | path | integer | Yes | User ID of a community member (from GET /communities/{communityId}/members). |
| roleId | path | integer | Yes | Role ID from GET /communities/{communityId}/roles. |

### Example request

```bash
curl -X DELETE "https://mooted.app/api/v1/communities/42/members/123/roles/7" \
  -H "Authorization: Bot $TOKEN"
```

### Example response

```
HTTP 204 No Content
```

### Errors

| Status | Code | When |
| --- | --- | --- |
| 401 | `INVALID_TOKEN` | The Authorization header is missing, malformed, or the token was reset or revoked. |
| 403 | `MISSING_PERMISSIONS` | Missing Manage roles, or the role or member ranks at or above the bot. |
| 403 | `BOT_SUSPENDED` | The bot or its owner is suspended. |
| 404 |  | Role not found in this community. |
| 429 |  | REST budget exceeded. Wait Retry-After seconds. |

