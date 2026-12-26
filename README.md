# google-calendar-client

[![npm version](https://img.shields.io/npm/v/google-calendar-client.svg)](https://www.npmjs.com/package/google-calendar-client)
[![CI](https://github.com/omhari1472/google-calendar-client/actions/workflows/ci.yml/badge.svg)](https://github.com/omhari1472/google-calendar-client/actions/workflows/ci.yml)
[![npm downloads](https://img.shields.io/npm/dm/google-calendar-client.svg)](https://www.npmjs.com/package/google-calendar-client)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A small, typed client for the Google Calendar API. It refreshes expired tokens for you, has no dependencies, and runs anywhere `fetch` does.

```bash
npm install google-calendar-client
```

## One minute to your first events

```typescript
import { GoogleCalendarAPI } from 'google-calendar-client';

const calendar = new GoogleCalendarAPI({
  clientId: process.env.GOOGLE_CLIENT_ID!,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
});

// 1. Send the user here to approve access.
const url = calendar.getAuthUrl({ redirectUri: 'https://your.app/callback' });

// 2. Google redirects back with ?code=... Swap it for tokens and store them.
const { access_token, refresh_token } = await calendar.exchangeAuthCode({
  code,
  redirectUri: 'https://your.app/callback',
});

// 3. Use the calendar.
const { events, token } = await calendar.listEvents({
  accessToken: access_token,
  refreshToken: refresh_token!,
  timeMin: Math.floor(Date.now() / 1000),
  maxResults: 10,
  singleEvents: true,
  orderBy: 'startTime',
});

// If the access token had expired, it was refreshed for you. Save the new one.
if (token) await saveAccessToken(token.access_token);
```

## Why not `googleapis`?

The official SDK covers every Google API, which makes it large and slow to install. If you only need Calendar, this is the smaller tool.

| | `google-calendar-client` | `googleapis` |
|---|---|---|
| Dependencies | none | many |
| Scope | Calendar events | every Google API |
| Token refresh | automatic on a 401, new token returned to you | you wire up an OAuth client |
| Runtime | Node.js 18+ and other runtimes with `fetch` | Node.js |
| Times | plain epoch seconds | RFC 3339 strings |

Use `googleapis` if you need other Google services, service accounts, or calendar ACLs and settings. This library covers events only.

## What you can do

| Method | What it does |
|---|---|
| `getAuthUrl` | Builds the Google sign-in URL |
| `exchangeAuthCode` | Swaps the redirect `code` for access and refresh tokens |
| `createEvent` | Creates an event, with a Google Meet link by default |
| `getEvent` | Reads one event |
| `listEvents` | Lists and searches events, with paging and sync tokens |
| `updateEvent` | Changes only the fields you pass |
| `deleteEvent` | Deletes an event |
| `moveEvent` | Moves an event to another calendar |
| `batchOperations` | Runs many creates, updates and deletes, and reports each result |

Every method takes `accessToken` and `refreshToken`. Every method except `listEvents` returns `{ event, token }`, where `token` is set only when a refresh happened.

### Create an event

```typescript
const start = Math.floor(Date.now() / 1000) + 3600;

const { event } = await calendar.createEvent({
  title: 'Design review',
  startEpoch: start,
  endEpoch: start + 1800,
  timeZone: 'Asia/Kolkata',
  attendees: [{ email: 'teammate@example.com' }],
  accessToken,
  refreshToken,
});

console.log(event.htmlLink, event.hangoutLink);
```

Defaults worth knowing: a Google Meet link is added, guests are emailed (`sendUpdates: 'all'`), and reminders are set to an email a day before and a pop-up ten minutes before. Pass `conferenceDataVersion: 0`, `sendUpdates: 'none'` or your own `reminders` to change any of these.

### Update an event

```typescript
await calendar.updateEvent({
  eventId: event.id,
  title: 'Design review (moved)',
  startEpoch: start + 86400,
  endEpoch: start + 86400 + 1800,
  accessToken,
  refreshToken,
});
```

Only the fields you pass are changed. Everything else on the event is left alone.

### Use another calendar

Events go to the user's primary calendar unless you say otherwise:

```typescript
await calendar.createEvent({ calendarId: 'team@group.calendar.google.com', /* ... */ });
```

`calendarId` works on `createEvent`, `getEvent`, `listEvents`, `updateEvent` and `deleteEvent`.

### Many changes at once

```typescript
const result = await calendar.batchOperations({
  accessToken,
  refreshToken,
  operations: [
    { type: 'create', data: { title: 'Kickoff', startEpoch: start, endEpoch: start + 3600 } },
    { type: 'update', data: { eventId: 'abc123', title: 'Renamed' } },
    { type: 'delete', data: { eventId: 'def456' } },
  ],
});

console.log(result.successCount, result.failureCount);
```

Operations run one after another. One failure does not stop the rest, and if the token is refreshed part-way, the remaining operations reuse the new one.

### Recurring events and search

```typescript
await calendar.createEvent({
  title: 'Weekly sync',
  startEpoch: start,
  endEpoch: start + 1800,
  recurrence: ['RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=10'],
  accessToken,
  refreshToken,
});

const { events } = await calendar.listEvents({ q: 'sync', accessToken, refreshToken });
```

## Errors

Failures throw a `GoogleCalendarError`. It is a normal `Error` with Google's status and reason attached.

```typescript
import { GoogleCalendarError } from 'google-calendar-client';

try {
  await calendar.getEvent({ eventId, accessToken, refreshToken });
} catch (error) {
  if (error instanceof GoogleCalendarError) {
    if (error.needsReauth) return redirectToSignIn(); // refresh token revoked or missing
    if (error.status === 404) return null;            // no such event
    if (error.status === 429) return retryLater();    // rate limited
  }
  throw error;
}
```

| Property | Meaning |
|---|---|
| `status` | HTTP status from Google, for example `403` or `404` |
| `reason` | Google's reason, for example `notFound`, `rateLimitExceeded`, `invalid_grant` |
| `details` | The parsed error body |
| `needsReauth` | `true` when the user has to sign in again |

## Good to know

- **Times are epoch seconds**, not milliseconds. `Math.floor(Date.now() / 1000)` gives you now.
- **Save refreshed tokens.** When a call returns `token`, store `token.access_token` or the next call will refresh again.
- **Getting a refresh token.** Google only returns one when the sign-in URL asks for offline access with consent. `getAuthUrl` does this by default.
- **Bring your own `fetch`.** Pass `fetch` in the config to route through a proxy or to stub the network in tests.

## Documentation

- [API reference](./API_REFERENCE.md) lists every option and type.
- [Changelog](./CHANGELOG.md) lists what changed in each release.

## Requirements

Node.js 18 or newer, or any runtime with a global `fetch`. TypeScript types are included.

## License

MIT
