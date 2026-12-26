export interface GoogleCalendarConfig {
  clientId: string;
  clientSecret: string;
  /**
   * A fetch implementation to use instead of the global one. Useful on
   * runtimes without a global `fetch`, behind a proxy, or in tests.
   */
  fetch?: typeof fetch;
}

export interface AuthUrlOptions {
  /** Where Google sends the user back to. Must match one registered on the OAuth client. */
  redirectUri: string;
  /** Defaults to full calendar access. */
  scopes?: string[];
  /** Returned to you unchanged on the redirect. Use it to guard against forged requests. */
  state?: string;
  /** `offline` (the default) is what gets you a refresh token. */
  accessType?: 'offline' | 'online';
  /** `consent` (the default) makes Google return a refresh token every time. */
  prompt?: 'consent' | 'select_account' | 'none';
  /** Pre-fills the account chooser with this email address. */
  loginHint?: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
}

// ============ EVENT STRUCTURES ============

export interface EventAttendee {
  email: string;
  displayName?: string;
  optional?: boolean;
  responseStatus?: 'needsAction' | 'declined' | 'tentative' | 'accepted';
  comment?: string;
  additionalGuests?: number;
  organizer?: boolean;
  self?: boolean;
  resource?: boolean;
}

export interface EventDateTime {
  date?: string; // For all-day events (YYYY-MM-DD)
  dateTime?: string; // For timed events (ISO 8601)
  timeZone?: string;
}

export interface EventReminder {
  method: 'email' | 'popup' | 'sms';
  minutes: number;
}

export interface EventReminders {
  useDefault: boolean;
  overrides?: EventReminder[];
}

export interface ConferenceData {
  createRequest?: {
    requestId: string;
    conferenceSolutionKey: {
      type: 'eventHangout' | 'eventNamedHangout' | 'hangoutsMeet';
    };
  };
  conferenceSolution?: {
    key: {
      type: string;
    };
    name: string;
    iconUri: string;
  };
  conferenceId?: string;
  entryPoints?: Array<{
    entryPointType: 'video' | 'phone' | 'sip' | 'more';
    uri: string;
    label?: string;
    pin?: string;
    accessCode?: string;
    password?: string;
  }>;
}

export interface EventSource {
  url: string;
  title: string;
}

export interface CalendarEvent {
  id: string;
  status?: 'confirmed' | 'tentative' | 'cancelled';
  htmlLink?: string;
  created?: string;
  updated?: string;
  summary: string;
  description?: string;
  location?: string;
  colorId?: string;
  creator?: {
    id?: string;
    email?: string;
    displayName?: string;
    self?: boolean;
  };
  organizer?: {
    id?: string;
    email?: string;
    displayName?: string;
    self?: boolean;
  };
  start: EventDateTime;
  end: EventDateTime;
  endTimeUnspecified?: boolean;
  recurrence?: string[];
  recurringEventId?: string;
  originalStartTime?: EventDateTime;
  transparency?: 'opaque' | 'transparent';
  visibility?: 'default' | 'public' | 'private' | 'confidential';
  iCalUID?: string;
  sequence?: number;
  attendees?: EventAttendee[];
  attendeesOmitted?: boolean;
  extendedProperties?: {
    private?: { [key: string]: string };
    shared?: { [key: string]: string };
  };
  hangoutLink?: string;
  conferenceData?: ConferenceData;
  gadget?: {
    type?: string;
    title?: string;
    link?: string;
    iconLink?: string;
    width?: number;
    height?: number;
    display?: string;
  };
  anyoneCanAddSelf?: boolean;
  guestsCanInviteOthers?: boolean;
  guestsCanModify?: boolean;
  guestsCanSeeOtherGuests?: boolean;
  privateCopy?: boolean;
  locked?: boolean;
  reminders?: EventReminders;
  source?: EventSource;
  attachments?: Array<{
    fileUrl: string;
    title?: string;
    mimeType?: string;
    iconLink?: string;
    fileId?: string;
  }>;
}

// ============ REQUEST PAYLOADS ============

export interface ExchangeCodePayload {
  code: string;
  redirectUri: string;
}

export interface CreateEventPayload {
  // Required
  title: string;
  startEpoch: number;
  endEpoch: number;
  accessToken: string;
  refreshToken: string;
  /** Which calendar to use. Defaults to the user's primary calendar. */
  calendarId?: string;

  // Optional - Basic Info
  description?: string;
  location?: string;
  timeZone?: string;
  colorId?: string;

  // Optional - Attendees
  attendees?: Array<{
    email: string;
    displayName?: string;
    optional?: boolean;
  }>;

  // Optional - Recurrence (RRULE format)
  recurrence?: string[];

  // Optional - Reminders
  reminders?: EventReminders;

  // Optional - Conference
  conferenceData?: ConferenceData;

  // Optional - Visibility & Access
  visibility?: 'default' | 'public' | 'private' | 'confidential';
  guestsCanModify?: boolean;
  guestsCanInviteOthers?: boolean;
  guestsCanSeeOtherGuests?: boolean;

  // Optional - Advanced
  transparency?: 'opaque' | 'transparent';
  source?: EventSource;
  attachments?: Array<{
    fileUrl: string;
    title?: string;
    mimeType?: string;
  }>;
  extendedProperties?: {
    private?: { [key: string]: string };
    shared?: { [key: string]: string };
  };

  // Query Parameters
  sendUpdates?: 'all' | 'externalOnly' | 'none';
  conferenceDataVersion?: 0 | 1;
  maxAttendees?: number;
  supportsAttachments?: boolean;
}

export interface UpdateEventPayload {
  // Required
  eventId: string;
  accessToken: string;
  refreshToken: string;
  /** Which calendar to use. Defaults to the user's primary calendar. */
  calendarId?: string;

  // Optional - Basic Info (at least one should be provided)
  title?: string;
  description?: string;
  location?: string;
  colorId?: string;

  // Optional - Time
  startEpoch?: number;
  endEpoch?: number;
  timeZone?: string;

  // Optional - Attendees
  attendees?: Array<{
    email: string;
    displayName?: string;
    optional?: boolean;
    responseStatus?: 'needsAction' | 'declined' | 'tentative' | 'accepted';
  }>;

  // Optional - Recurrence
  recurrence?: string[];

  // Optional - Reminders
  reminders?: EventReminders;

  // Optional - Conference
  conferenceData?: ConferenceData;

  // Optional - Visibility & Access
  visibility?: 'default' | 'public' | 'private' | 'confidential';
  guestsCanModify?: boolean;
  guestsCanInviteOthers?: boolean;
  guestsCanSeeOtherGuests?: boolean;

  // Optional - Advanced
  transparency?: 'opaque' | 'transparent';
  status?: 'confirmed' | 'tentative' | 'cancelled';
  source?: EventSource;
  attachments?: Array<{
    fileUrl: string;
    title?: string;
    mimeType?: string;
  }>;
  extendedProperties?: {
    private?: { [key: string]: string };
    shared?: { [key: string]: string };
  };

  // Query Parameters
  sendUpdates?: 'all' | 'externalOnly' | 'none';
  conferenceDataVersion?: 0 | 1;
  maxAttendees?: number;
  supportsAttachments?: boolean;
}

export interface DeleteEventPayload {
  eventId: string;
  accessToken: string;
  refreshToken: string;
  /** Which calendar to use. Defaults to the user's primary calendar. */
  calendarId?: string;
  sendUpdates?: 'all' | 'externalOnly' | 'none';
}

export interface GetEventPayload {
  eventId: string;
  accessToken: string;
  refreshToken: string;
  /** Which calendar to use. Defaults to the user's primary calendar. */
  calendarId?: string;
  timeZone?: string;
  maxAttendees?: number;
  alwaysIncludeEmail?: boolean;
}

export interface ListEventsPayload {
  accessToken: string;
  refreshToken: string;

  // Calendar ID (defaults to 'primary')
  calendarId?: string;

  // Time Range Filters
  timeMin?: number; // Epoch timestamp in seconds
  timeMax?: number; // Epoch timestamp in seconds

  // Search & Filtering
  q?: string; // Free text search
  orderBy?: 'startTime' | 'updated';
  showDeleted?: boolean;
  showHiddenInvitations?: boolean;
  singleEvents?: boolean; // Expand recurring events into instances
  updatedMin?: number; // Only return events updated since this time (epoch)

  // Event Type Filters
  iCalUID?: string; // Filter by iCalendar UID
  privateExtendedProperty?: string; // Filter by extended property (format: key=value)
  sharedExtendedProperty?: string; // Filter by extended property (format: key=value)

  // Pagination
  maxResults?: number; // Max number of events (1-2500, default 250)
  pageToken?: string; // Token for next page

  // Display Options
  timeZone?: string;
  maxAttendees?: number;
  alwaysIncludeEmail?: boolean;

  // Sync Options
  syncToken?: string; // Token for incremental sync
  // showHiddenInvitations?: boolean;
}

export interface MoveEventPayload {
  eventId: string;
  sourceCalendarId: string;
  destinationCalendarId: string;
  accessToken: string;
  refreshToken: string;
  sendUpdates?: 'all' | 'externalOnly' | 'none';
}

// ============ BATCH OPERATIONS ============

export interface BatchCreateEventPayload extends Omit<CreateEventPayload, 'accessToken' | 'refreshToken'> {
  // Inherits all CreateEventPayload fields except tokens
}

export interface BatchUpdateEventPayload extends Omit<UpdateEventPayload, 'accessToken' | 'refreshToken'> {
  // Inherits all UpdateEventPayload fields except tokens
}

export interface BatchDeleteEventPayload {
  eventId: string;
  sendUpdates?: 'all' | 'externalOnly' | 'none';
}

export interface BatchOperationsPayload {
  accessToken: string;
  refreshToken: string;
  operations: Array<
    | { type: 'create'; data: BatchCreateEventPayload }
    | { type: 'update'; data: BatchUpdateEventPayload }
    | { type: 'delete'; data: BatchDeleteEventPayload }
  >;
}

export interface BatchOperationResult {
  success: boolean;
  operation: 'create' | 'update' | 'delete';
  eventId?: string;
  event?: CalendarEvent;
  error?: string;
}

export interface BatchOperationsResponse {
  results: BatchOperationResult[];
  token?: TokenResponse;
  successCount: number;
  failureCount: number;
}

// ============ API RESPONSES ============

export interface ApiResponse {
  event: CalendarEvent | null;
  token?: TokenResponse;
}

export interface ListEventsResponse {
  events: CalendarEvent[];
  nextPageToken?: string;
  nextSyncToken?: string;
  token?: TokenResponse;
  summary?: string;
  description?: string;
  updated?: string;
  timeZone?: string;
}

