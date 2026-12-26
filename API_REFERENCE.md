# API Reference

Complete parameter reference for all methods.

## Table of Contents

- [GoogleCalendarAPI](#googlecalendarapi)
- [exchangeAuthCode()](#exchangeauthcode)
- [createEvent()](#createevent)
- [updateEvent()](#updateevent)
- [deleteEvent()](#deleteevent)
- [getEvent()](#getevent)
- [listEvents()](#listevents)
- [moveEvent()](#moveevent)
- [batchOperations()](#batchoperations)

## GoogleCalendarAPI

### Constructor

```typescript
new GoogleCalendarAPI(config: GoogleCalendarConfig)
```

**Parameters:**
- `clientId` (string, required) - Your Google OAuth2 client ID
- `clientSecret` (string, required) - Your Google OAuth2 client secret

## exchangeAuthCode()

Exchange authorization code for access and refresh tokens.

```typescript
exchangeAuthCode(payload: ExchangeCodePayload): Promise<TokenResponse>
```

**Parameters:**
- `code` (string, required) - Authorization code from OAuth redirect
- `redirectUri` (string, required) - Must match the redirect URI used in OAuth request

**Returns:** `TokenResponse`
- `access_token` (string) - Access token for API calls
- `refresh_token` (string) - Refresh token for getting new access tokens
- `expires_in` (number) - Token expiry in seconds
- `scope` (string) - Granted scopes
- `token_type` (string) - Token type (usually "Bearer")

## createEvent()

Create a new calendar event.

```typescript
createEvent(payload: CreateEventPayload): Promise<ApiResponse>
```

### Required Parameters

- `title` (string) - Event title/summary
- `startEpoch` (number) - Start time in Unix seconds
- `endEpoch` (number) - End time in Unix seconds
- `accessToken` (string) - User's access token
- `refreshToken` (string) - User's refresh token

### Optional Parameters

#### Basic Information
- `description` (string) - Event description
- `location` (string) - Event location
- `timeZone` (string) - Timezone (default: "UTC")
- `colorId` (string) - Event color (1-11)

#### Attendees
- `attendees` (array) - List of attendees
  - `email` (string, required) - Attendee email
  - `displayName` (string) - Display name
  - `optional` (boolean) - Whether attendance is optional

#### Recurrence
- `recurrence` (string[]) - RRULE format array
  - Example: `["RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR;COUNT=10"]`

#### Reminders
- `reminders` (object)
  - `useDefault` (boolean) - Use default reminders
  - `overrides` (array) - Custom reminders
    - `method` ("email" | "popup" | "sms")
    - `minutes` (number) - Minutes before event

#### Conference
- `conferenceData` (object)
  - `createRequest` (object)
    - `requestId` (string) - Unique request ID
    - `conferenceSolutionKey` (object)
      - `type` ("hangoutsMeet" | "eventHangout" | "eventNamedHangout")

#### Permissions
- `visibility` ("default" | "public" | "private" | "confidential")
- `guestsCanModify` (boolean) - Guests can modify event
- `guestsCanInviteOthers` (boolean) - Guests can invite others
- `guestsCanSeeOtherGuests` (boolean) - Guests can see other guests

#### Advanced
- `transparency` ("opaque" | "transparent") - Show as busy/free
- `source` (object) - Event source
  - `url` (string)
  - `title` (string)
- `attachments` (array) - File attachments
  - `fileUrl` (string, required)
  - `title` (string)
  - `mimeType` (string)
- `extendedProperties` (object) - Custom metadata
  - `private` (object) - Private properties
  - `shared` (object) - Shared properties

#### Query Parameters
- `sendUpdates` ("all" | "externalOnly" | "none") - Who to notify
- `conferenceDataVersion` (0 | 1) - Conference data version
- `maxAttendees` (number) - Max attendees to include
- `supportsAttachments` (boolean) - Enable attachments

**Returns:** `ApiResponse`
- `event` (CalendarEvent) - Created event
- `token` (TokenResponse, optional) - New tokens if refreshed

## updateEvent()

Update an existing calendar event.

```typescript
updateEvent(payload: UpdateEventPayload): Promise<ApiResponse>
```

### Required Parameters

- `eventId` (string) - Event ID to update
- `accessToken` (string) - User's access token
- `refreshToken` (string) - User's refresh token

### Optional Parameters

All parameters from `createEvent()` are optional here. Update only what you need.

Additional parameter:
- `status` ("confirmed" | "tentative" | "cancelled") - Event status

**Returns:** `ApiResponse`

## deleteEvent()

Delete a calendar event.

```typescript
deleteEvent(payload: DeleteEventPayload): Promise<ApiResponse>
```

**Parameters:**
- `eventId` (string, required) - Event ID to delete
- `accessToken` (string, required)
- `refreshToken` (string, required)
- `sendUpdates` ("all" | "externalOnly" | "none") - Who to notify

**Returns:** `ApiResponse` with `event: null`

## getEvent()

Get a single calendar event.

```typescript
getEvent(payload: GetEventPayload): Promise<ApiResponse>
```

**Parameters:**
- `eventId` (string, required) - Event ID
- `accessToken` (string, required)
- `refreshToken` (string, required)
- `timeZone` (string) - Timezone for times
- `maxAttendees` (number) - Max attendees to return
- `alwaysIncludeEmail` (boolean) - Always include email in results

**Returns:** `ApiResponse` with full event details

## listEvents()

List calendar events with filtering and search.

```typescript
listEvents(payload: ListEventsPayload): Promise<ListEventsResponse>
```

### Required Parameters

- `accessToken` (string)
- `refreshToken` (string)

### Optional Parameters

#### Calendar Selection
- `calendarId` (string) - Calendar ID (default: "primary")

#### Time Range
- `timeMin` (number) - Start time in Unix seconds
- `timeMax` (number) - End time in Unix seconds
- `updatedMin` (number) - Only events updated after this time

#### Search & Filtering
- `q` (string) - Free text search query
- `orderBy` ("startTime" | "updated") - Sort order
- `showDeleted` (boolean) - Include deleted/cancelled events
- `showHiddenInvitations` (boolean) - Include hidden invitations
- `singleEvents` (boolean) - Expand recurring events into instances

#### Event Filters
- `iCalUID` (string) - Filter by iCalendar UID
- `privateExtendedProperty` (string) - Filter by private property (format: "key=value")
- `sharedExtendedProperty` (string) - Filter by shared property (format: "key=value")

#### Pagination
- `maxResults` (number) - Results per page (1-2500, default: 250)
- `pageToken` (string) - Page token from previous response

#### Display Options
- `timeZone` (string) - Timezone for returned times
- `maxAttendees` (number) - Max attendees per event
- `alwaysIncludeEmail` (boolean) - Always include emails

#### Sync
- `syncToken` (string) - Token for incremental sync

**Returns:** `ListEventsResponse`
- `events` (CalendarEvent[]) - Array of events
- `nextPageToken` (string, optional) - Token for next page
- `nextSyncToken` (string, optional) - Token for incremental sync
- `token` (TokenResponse, optional) - New tokens if refreshed

## moveEvent()

Move an event between calendars.

```typescript
moveEvent(payload: MoveEventPayload): Promise<ApiResponse>
```

**Parameters:**
- `eventId` (string, required) - Event ID to move
- `sourceCalendarId` (string, required) - Source calendar ID
- `destinationCalendarId` (string, required) - Destination calendar ID
- `accessToken` (string, required)
- `refreshToken` (string, required)
- `sendUpdates` ("all" | "externalOnly" | "none") - Who to notify

**Returns:** `ApiResponse` with moved event

## batchOperations()

Perform multiple create, update, or delete operations.

```typescript
batchOperations(payload: BatchOperationsPayload): Promise<BatchOperationsResponse>
```

**Parameters:**
- `accessToken` (string, required)
- `refreshToken` (string, required)
- `operations` (array, required) - Array of operations
  - Create operation:
    - `type`: "create"
    - `data`: All parameters from `CreateEventPayload` except tokens
  - Update operation:
    - `type`: "update"
    - `data`: All parameters from `UpdateEventPayload` except tokens
  - Delete operation:
    - `type`: "delete"
    - `data`: `{ eventId: string, sendUpdates?: string }`

**Returns:** `BatchOperationsResponse`
- `results` (BatchOperationResult[]) - Results for each operation
  - `success` (boolean)
  - `operation` ("create" | "update" | "delete")
  - `eventId` (string, optional)
  - `event` (CalendarEvent, optional)
  - `error` (string, optional)
- `successCount` (number) - Number of successful operations
- `failureCount` (number) - Number of failed operations
- `token` (TokenResponse, optional) - New tokens if refreshed

## Type Definitions

### CalendarEvent

Complete event structure with all Google Calendar fields:

```typescript
interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  start: EventDateTime;
  end: EventDateTime;
  status?: "confirmed" | "tentative" | "cancelled";
  attendees?: EventAttendee[];
  creator?: { email?: string; displayName?: string };
  organizer?: { email?: string; displayName?: string };
  recurrence?: string[];
  recurringEventId?: string;
  reminders?: EventReminders;
  conferenceData?: ConferenceData;
  hangoutLink?: string;
  htmlLink?: string;
  created?: string;
  updated?: string;
  visibility?: "default" | "public" | "private" | "confidential";
  transparency?: "opaque" | "transparent";
  colorId?: string;
  extendedProperties?: {
    private?: { [key: string]: string };
    shared?: { [key: string]: string };
  };
  attachments?: Array<{
    fileUrl: string;
    title?: string;
    mimeType?: string;
  }>;
  // ... and more
}
```

### EventDateTime

```typescript
interface EventDateTime {
  date?: string;        // For all-day events (YYYY-MM-DD)
  dateTime?: string;    // For timed events (ISO 8601)
  timeZone?: string;
}
```

## Examples

### Create Recurring Event

```typescript
await calendar.createEvent({
  title: 'Daily Standup',
  startEpoch: 1698336000,
  endEpoch: 1698337800,
  recurrence: [
    'RRULE:FREQ=DAILY;BYDAY=MO,TU,WE,TH,FR;COUNT=20'
  ],
  reminders: {
    useDefault: false,
    overrides: [
      { method: 'popup', minutes: 10 }
    ]
  },
  accessToken,
  refreshToken,
});
```

### Search with Metadata

```typescript
// Create with metadata
await calendar.createEvent({
  title: 'Client Call',
  startEpoch: 1698336000,
  endEpoch: 1698339600,
  extendedProperties: {
    private: {
      clientId: '12345',
      priority: 'high'
    }
  },
  accessToken,
  refreshToken,
});

// Search by metadata
const results = await calendar.listEvents({
  accessToken,
  refreshToken,
  privateExtendedProperty: 'priority=high',
  timeMin: Math.floor(Date.now() / 1000),
});
```

### Pagination

```typescript
let allEvents = [];
let pageToken;

do {
  const result = await calendar.listEvents({
    accessToken,
    refreshToken,
    timeMin: Math.floor(Date.now() / 1000),
    maxResults: 250,
    pageToken,
  });
  
  allEvents = allEvents.concat(result.events);
  pageToken = result.nextPageToken;
} while (pageToken);
```

### Incremental Sync

```typescript
// First sync
let syncToken = await db.getSyncToken(userId);

const result = await calendar.listEvents({
  accessToken,
  refreshToken,
  syncToken, // undefined on first run
});

// Process changes
for (const event of result.events) {
  if (event.status === 'cancelled') {
    await db.deleteEvent(event.id);
  } else {
    await db.upsertEvent(event);
  }
}

// Save sync token for next time
if (result.nextSyncToken) {
  await db.saveSyncToken(userId, result.nextSyncToken);
}
```

## RRULE Examples

Recurring event patterns using RRULE format:

```typescript
// Daily for 10 days
recurrence: ['RRULE:FREQ=DAILY;COUNT=10']

// Every weekday for 2 weeks
recurrence: ['RRULE:FREQ=DAILY;BYDAY=MO,TU,WE,TH,FR;COUNT=10']

// Weekly on Mondays until end of year
recurrence: ['RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20241231T235959Z']

// Monthly on the 1st
recurrence: ['RRULE:FREQ=MONTHLY;BYMONTHDAY=1']

// First Monday of each month
recurrence: ['RRULE:FREQ=MONTHLY;BYDAY=1MO']
```

## Error Handling

All methods throw descriptive errors:

```typescript
try {
  await calendar.createEvent({...});
} catch (error) {
  if (error.message.includes('Unauthorized')) {
    // Token expired or invalid
    // User needs to re-authenticate
  } else if (error.message.includes('Failed to refresh')) {
    // Refresh token invalid
    // User needs to re-authenticate
  } else {
    // Other error
    console.error(error.message);
  }
}
```

## Token Management

Always save new tokens when returned:

```typescript
const result = await calendar.createEvent({...});

if (result.token) {
  // Token was refreshed during the call
  await database.updateTokens(userId, {
    accessToken: result.token.access_token,
    refreshToken: result.token.refresh_token || existingRefreshToken,
  });
}
```

## Best Practices

1. **Always use seconds for timestamps**, not milliseconds
2. **Save new tokens** when `result.token` is present
3. **Use batch operations** for multiple events
4. **Implement retry logic** for network errors
5. **Store refresh tokens securely**
6. **Use syncToken** for efficient incremental updates
7. **Specify timezone** explicitly to avoid confusion


---

## Added in 1.1.0

### `getAuthUrl(options): string`

Builds the Google sign-in URL.

| Option | Type | Default | Meaning |
|---|---|---|---|
| `redirectUri` | `string` | required | Where Google sends the user back to |
| `scopes` | `string[]` | full calendar access | OAuth scopes to request |
| `state` | `string` | none | Returned unchanged on the redirect |
| `accessType` | `'offline' \| 'online'` | `'offline'` | `offline` returns a refresh token |
| `prompt` | `'consent' \| 'select_account' \| 'none'` | `'consent'` | `consent` returns a refresh token every time |
| `loginHint` | `string` | none | Pre-fills the account chooser |

### `calendarId`

`createEvent`, `getEvent`, `updateEvent` and `deleteEvent` accept an optional `calendarId`. It defaults to `'primary'`.

### Client config: `fetch`

`new GoogleCalendarAPI({ clientId, clientSecret, fetch })` uses the given `fetch` instead of the global one.

### `GoogleCalendarError`

Thrown by every method on failure. Extends `Error`.

| Property | Type | Meaning |
|---|---|---|
| `status` | `number \| undefined` | HTTP status from Google |
| `reason` | `string \| undefined` | Google's reason, such as `notFound` or `invalid_grant` |
| `details` | `unknown` | The parsed error body |
| `needsReauth` | `boolean` | `true` when the user must sign in again |

### `updateEvent` behaviour

`updateEvent` sends a partial update. Fields you do not pass are left unchanged. `startEpoch` and `endEpoch` can be given independently.
