import type {
    ApiResponse,
    BatchOperationResult,
    BatchOperationsPayload,
    BatchOperationsResponse,
    CalendarEvent,
    CreateEventPayload,
    DeleteEventPayload,
    ExchangeCodePayload,
    AuthUrlOptions,
    GetEventPayload,
    GoogleCalendarConfig,
    ListEventsPayload,
    ListEventsResponse,
    MoveEventPayload,
    TokenResponse,
    UpdateEventPayload,
} from './types';
import { GoogleCalendarError, withContext } from './errors';
import { generateUuid, getISODateStringFromEpoch, pathId } from './utils';

const API = 'https://www.googleapis.com/calendar/v3';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const DEFAULT_SCOPE = 'https://www.googleapis.com/auth/calendar';

export class GoogleCalendarAPI {
	private clientId: string;
	private clientSecret: string;
	private fetch: typeof fetch;

	constructor(config: GoogleCalendarConfig) {
		this.clientId = config.clientId;
		this.clientSecret = config.clientSecret;
		const impl = config.fetch ?? (globalThis as { fetch?: typeof fetch }).fetch;
		if (!impl) {
			throw new GoogleCalendarError('No fetch implementation found. Use Node.js 18 or newer, or pass `fetch` in the config.');
		}
		this.fetch = impl.bind(globalThis) as typeof fetch;
	}

	/**
	 * Build the Google sign-in URL to send a user to. After they approve,
	 * Google redirects to `redirectUri` with a `code` for `exchangeAuthCode`.
	 */
	getAuthUrl(options: AuthUrlOptions): string {
		const scopes = options.scopes && options.scopes.length > 0 ? options.scopes : [DEFAULT_SCOPE];
		const params = new URLSearchParams({
			client_id: this.clientId,
			redirect_uri: options.redirectUri,
			response_type: 'code',
			scope: scopes.join(' '),
			// offline + consent is what makes Google return a refresh token.
			access_type: options.accessType ?? 'offline',
			prompt: options.prompt ?? 'consent',
		});
		if (options.state) params.set('state', options.state);
		if (options.loginHint) params.set('login_hint', options.loginHint);
		return `${AUTH_URL}?${params.toString()}`;
	}

	/**
	 * Exchange authorization code for access and refresh tokens
	 */
	async exchangeAuthCode(payload: ExchangeCodePayload): Promise<TokenResponse> {
		try {
			const response = await this.fetch(TOKEN_URL, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/x-www-form-urlencoded',
				},
				body: new URLSearchParams({
					code: payload.code,
					client_id: this.clientId,
					client_secret: this.clientSecret,
					redirect_uri: payload.redirectUri,
					grant_type: 'authorization_code',
				}),
			});

			const result: any = await response.json().catch(() => null);

			if (!response.ok || !result || result.error) {
				throw new GoogleCalendarError(`OAuth Error: ${result?.error_description || result?.error || `status ${response.status}`}`, {
					status: response.status,
					reason: result?.error,
					details: result,
				});
			}

			return result as TokenResponse;
		} catch (error) {
			throw withContext('Failed to exchange auth code', error);
		}
	}

	/**
	 * Create a new Google Calendar event with comprehensive options
	 */
	async createEvent(payload: CreateEventPayload): Promise<ApiResponse> {
		try {
			const startDate = getISODateStringFromEpoch(payload.startEpoch);
			const endDate = getISODateStringFromEpoch(payload.endEpoch);
			const timeZone = payload.timeZone || 'UTC';

			const event: any = {
				summary: payload.title,
				start: {
					dateTime: startDate,
					timeZone: timeZone,
				},
				end: {
					dateTime: endDate,
					timeZone: timeZone,
				},
			};

			// Optional fields
			if (payload.description) event.description = payload.description;
			if (payload.location) event.location = payload.location;
			if (payload.colorId) event.colorId = payload.colorId;

			// Attendees
			if (payload.attendees && payload.attendees.length > 0) {
				event.attendees = payload.attendees.map((attendee) => ({
					email: attendee.email,
					displayName: attendee.displayName,
					optional: attendee.optional,
				}));
			}

			// Recurrence
			if (payload.recurrence) {
				event.recurrence = payload.recurrence;
			}

			// Reminders
			if (payload.reminders) {
				event.reminders = payload.reminders;
			} else {
				event.reminders = {
					useDefault: false,
					overrides: [
						{ method: 'email', minutes: 24 * 60 },
						{ method: 'popup', minutes: 10 },
					],
				};
			}

			// Conference data
			if (payload.conferenceData) {
				event.conferenceData = payload.conferenceData;
			} else {
				// Default to Google Meet
				event.conferenceData = {
					createRequest: {
						requestId: generateUuid(),
						conferenceSolutionKey: {
							type: 'hangoutsMeet',
						},
					},
				};
			}

			// Visibility & Access
			if (payload.visibility) event.visibility = payload.visibility;
			if (payload.guestsCanModify !== undefined) event.guestsCanModify = payload.guestsCanModify;
			if (payload.guestsCanInviteOthers !== undefined) event.guestsCanInviteOthers = payload.guestsCanInviteOthers;
			if (payload.guestsCanSeeOtherGuests !== undefined) event.guestsCanSeeOtherGuests = payload.guestsCanSeeOtherGuests;

			// Advanced options
			if (payload.transparency) event.transparency = payload.transparency;
			if (payload.source) event.source = payload.source;
			if (payload.attachments) event.attachments = payload.attachments;
			if (payload.extendedProperties) event.extendedProperties = payload.extendedProperties;

			// Build query parameters
			const queryParams = new URLSearchParams();
			queryParams.set('conferenceDataVersion', String(payload.conferenceDataVersion ?? 1));
			queryParams.set('sendUpdates', payload.sendUpdates ?? 'all');
			if (payload.maxAttendees) queryParams.set('maxAttendees', String(payload.maxAttendees));
			if (payload.supportsAttachments) queryParams.set('supportsAttachments', 'true');

			const apiUrl = `${API}/calendars/${pathId(payload.calendarId || 'primary')}/events?${queryParams.toString()}`;

			const response = await this.makeApiCallWithAutoRefresh({
				apiUrl,
				accessToken: payload.accessToken,
				refreshToken: payload.refreshToken,
				data: event,
				method: 'POST',
			});

			if (!response || !response.event) {
				throw new GoogleCalendarError('Unauthorized calendar access. Try reconnecting your Google Calendar.');
			}

			return response;
		} catch (error) {
			throw withContext('Failed to create Google Calendar event', error);
		}
	}

	/**
	 * Update an existing Google Calendar event with comprehensive options
	 */
	async updateEvent(payload: UpdateEventPayload): Promise<ApiResponse> {
		try {
			const event: any = {};

			// Basic info
			if (payload.title) event.summary = payload.title;
			if (payload.description !== undefined) event.description = payload.description;
			if (payload.location !== undefined) event.location = payload.location;
			if (payload.colorId) event.colorId = payload.colorId;

			// Time updates: either end can move on its own.
			const timeZone = payload.timeZone || 'UTC';
			if (payload.startEpoch !== undefined) {
				event.start = { dateTime: getISODateStringFromEpoch(payload.startEpoch), timeZone };
			}
			if (payload.endEpoch !== undefined) {
				event.end = { dateTime: getISODateStringFromEpoch(payload.endEpoch), timeZone };
			}

			// Attendees
			if (payload.attendees) {
				event.attendees = payload.attendees.map((attendee) => ({
					email: attendee.email,
					displayName: attendee.displayName,
					optional: attendee.optional,
					responseStatus: attendee.responseStatus,
				}));
			}

			// Recurrence
			if (payload.recurrence) event.recurrence = payload.recurrence;

			// Reminders
			if (payload.reminders) event.reminders = payload.reminders;

			// Conference data
			if (payload.conferenceData) event.conferenceData = payload.conferenceData;

			// Visibility & Access
			if (payload.visibility) event.visibility = payload.visibility;
			if (payload.guestsCanModify !== undefined) event.guestsCanModify = payload.guestsCanModify;
			if (payload.guestsCanInviteOthers !== undefined) event.guestsCanInviteOthers = payload.guestsCanInviteOthers;
			if (payload.guestsCanSeeOtherGuests !== undefined) event.guestsCanSeeOtherGuests = payload.guestsCanSeeOtherGuests;

			// Advanced options
			if (payload.transparency) event.transparency = payload.transparency;
			if (payload.status) event.status = payload.status;
			if (payload.source) event.source = payload.source;
			if (payload.attachments) event.attachments = payload.attachments;
			if (payload.extendedProperties) event.extendedProperties = payload.extendedProperties;

			// Build query parameters
			const queryParams = new URLSearchParams();
			queryParams.set('conferenceDataVersion', String(payload.conferenceDataVersion ?? 1));
			queryParams.set('sendUpdates', payload.sendUpdates ?? 'all');
			if (payload.maxAttendees) queryParams.set('maxAttendees', String(payload.maxAttendees));
			if (payload.supportsAttachments) queryParams.set('supportsAttachments', 'true');

			const apiUrl = `${API}/calendars/${pathId(payload.calendarId || 'primary')}/events/${pathId(payload.eventId)}?${queryParams.toString()}`;

			return await this.makeApiCallWithAutoRefresh({
				apiUrl,
				accessToken: payload.accessToken,
				refreshToken: payload.refreshToken,
				data: event,
				// PATCH changes only the fields sent. PUT would replace the whole event
				// and wipe everything this call did not mention.
				method: 'PATCH',
			});
		} catch (error) {
			throw withContext('Failed to update Google Calendar event', error);
		}
	}

	/**
	 * Delete a Google Calendar event
	 */
	async deleteEvent(payload: DeleteEventPayload): Promise<ApiResponse> {
		try {
			const queryParams = new URLSearchParams();
			queryParams.set('sendUpdates', payload.sendUpdates ?? 'all');

			const apiUrl = `${API}/calendars/${pathId(payload.calendarId || 'primary')}/events/${pathId(payload.eventId)}?${queryParams.toString()}`;

			return await this.makeApiCallWithAutoRefresh({
				apiUrl,
				accessToken: payload.accessToken,
				refreshToken: payload.refreshToken,
				method: 'DELETE',
			});
		} catch (error) {
			throw withContext('Failed to delete Google Calendar event', error);
		}
	}

	/**
	 * Get a single calendar event by ID
	 */
	async getEvent(payload: GetEventPayload): Promise<ApiResponse> {
		try {
			const queryParams = new URLSearchParams();
			if (payload.timeZone) queryParams.set('timeZone', payload.timeZone);
			if (payload.maxAttendees) queryParams.set('maxAttendees', String(payload.maxAttendees));
			if (payload.alwaysIncludeEmail) queryParams.set('alwaysIncludeEmail', 'true');

			const apiUrl = `${API}/calendars/${pathId(payload.calendarId || 'primary')}/events/${pathId(payload.eventId)}?${queryParams.toString()}`;

			return await this.makeApiCallWithAutoRefresh({
				apiUrl,
				accessToken: payload.accessToken,
				refreshToken: payload.refreshToken,
				method: 'GET',
			});
		} catch (error) {
			throw withContext('Failed to get Google Calendar event', error);
		}
	}

	/**
	 * List calendar events with comprehensive filtering and pagination
	 */
	async listEvents(payload: ListEventsPayload): Promise<ListEventsResponse> {
		try {
			const calendarId = payload.calendarId || 'primary';
			const queryParams = new URLSearchParams();

			// Time range filters
			if (payload.timeMin !== undefined) {
				queryParams.set('timeMin', getISODateStringFromEpoch(payload.timeMin));
			}
			if (payload.timeMax !== undefined) {
				queryParams.set('timeMax', getISODateStringFromEpoch(payload.timeMax));
			}

			// Search & Filtering
			if (payload.q) queryParams.set('q', payload.q);
			if (payload.orderBy) queryParams.set('orderBy', payload.orderBy);
			if (payload.showDeleted !== undefined) queryParams.set('showDeleted', String(payload.showDeleted));
			if (payload.showHiddenInvitations !== undefined)
				queryParams.set('showHiddenInvitations', String(payload.showHiddenInvitations));
			if (payload.singleEvents !== undefined) queryParams.set('singleEvents', String(payload.singleEvents));
			if (payload.updatedMin !== undefined) {
				queryParams.set('updatedMin', getISODateStringFromEpoch(payload.updatedMin));
			}

			// Event type filters
			if (payload.iCalUID) queryParams.set('iCalUID', payload.iCalUID);
			if (payload.privateExtendedProperty) queryParams.set('privateExtendedProperty', payload.privateExtendedProperty);
			if (payload.sharedExtendedProperty) queryParams.set('sharedExtendedProperty', payload.sharedExtendedProperty);

			// Pagination
			if (payload.maxResults) queryParams.set('maxResults', String(payload.maxResults));
			if (payload.pageToken) queryParams.set('pageToken', payload.pageToken);

			// Display options
			if (payload.timeZone) queryParams.set('timeZone', payload.timeZone);
			if (payload.maxAttendees) queryParams.set('maxAttendees', String(payload.maxAttendees));
			if (payload.alwaysIncludeEmail) queryParams.set('alwaysIncludeEmail', 'true');

			// Sync options
			if (payload.syncToken) queryParams.set('syncToken', payload.syncToken);

			const apiUrl = `${API}/calendars/${pathId(calendarId)}/events?${queryParams.toString()}`;

			const response = await this.makeApiCallWithAutoRefresh({
				apiUrl,
				accessToken: payload.accessToken,
				refreshToken: payload.refreshToken,
				method: 'GET',
			});

			const data: any = response.event;

			return {
				events: (data?.items || []) as CalendarEvent[],
				nextPageToken: data?.nextPageToken,
				nextSyncToken: data?.nextSyncToken,
				token: response.token,
				summary: data?.summary,
				description: data?.description,
				updated: data?.updated,
				timeZone: data?.timeZone,
			};
		} catch (error) {
			throw withContext('Failed to list Google Calendar events', error);
		}
	}

	/**
	 * Move a Google Calendar event between calendars
	 */
	async moveEvent(payload: MoveEventPayload): Promise<ApiResponse> {
		try {
			const queryParams = new URLSearchParams();
			queryParams.set('destination', payload.destinationCalendarId);
			if (payload.sendUpdates) queryParams.set('sendUpdates', payload.sendUpdates);

			const apiUrl = `${API}/calendars/${pathId(payload.sourceCalendarId)}/events/${pathId(payload.eventId)}/move?${queryParams.toString()}`;

			const response = await this.makeApiCallWithAutoRefresh({
				apiUrl,
				accessToken: payload.accessToken,
				refreshToken: payload.refreshToken,
				method: 'POST',
			});

			if (!response || !response.event || !response.event.id) {
				throw new GoogleCalendarError('Failed to move event. Unauthorized access or invalid request.');
			}

			return response;
		} catch (error) {
			throw withContext('Failed to move event in Google Calendar', error);
		}
	}

	/**
	 * Batch operations: Create, update, or delete multiple events in one call
	 * 
	 * This method performs multiple calendar operations sequentially with automatic
	 * token refresh. While not a true batch API call (Google Calendar API v3 doesn't
	 * support batch for events), this provides a convenient way to perform multiple
	 * operations with error handling and progress tracking.
	 * 
	 * @param payload - Batch operations payload containing multiple operations
	 * @returns BatchOperationsResponse with results for each operation
	 */
	async batchOperations(payload: BatchOperationsPayload): Promise<BatchOperationsResponse> {
		const results: BatchOperationResult[] = [];
		let tokenResponse: TokenResponse | undefined;
		// Once one call refreshes the token, the rest reuse it instead of each
		// hitting a 401 and refreshing again.
		let accessToken = payload.accessToken;
		const remember = (token?: TokenResponse) => {
			if (token) {
				tokenResponse = token;
				accessToken = token.access_token;
			}
		};

		for (const operation of payload.operations) {
			try {
				if (operation.type === 'create') {
					const result = await this.createEvent({
						...operation.data,
						accessToken,
						refreshToken: payload.refreshToken,
					});

					results.push({
						success: true,
						operation: 'create',
						eventId: result.event?.id,
						event: result.event as CalendarEvent,
					});

					remember(result.token);
				} else if (operation.type === 'update') {
					const result = await this.updateEvent({
						...operation.data,
						accessToken,
						refreshToken: payload.refreshToken,
					});

					results.push({
						success: true,
						operation: 'update',
						eventId: operation.data.eventId,
						event: result.event as CalendarEvent,
					});

					remember(result.token);
				} else if (operation.type === 'delete') {
					const result = await this.deleteEvent({
						...operation.data,
						accessToken,
						refreshToken: payload.refreshToken,
					});

					results.push({
						success: true,
						operation: 'delete',
						eventId: operation.data.eventId,
					});
					remember(result.token);
				}
			} catch (error) {
				const errorMessage = error instanceof Error ? error.message : 'Unknown error';
				results.push({
					success: false,
					operation: operation.type,
					eventId:
						operation.type === 'create' ? undefined : (operation.data as any).eventId,
					error: errorMessage,
				});
			}
		}

		const successCount = results.filter((r) => r.success).length;
		const failureCount = results.filter((r) => !r.success).length;

		return {
			results,
			token: tokenResponse,
			successCount,
			failureCount,
		};
	}

	/**
	 * Refresh an expired access token
	 */
	private async refreshAccessToken(refreshToken: string): Promise<TokenResponse> {
		if (!refreshToken) {
			throw new GoogleCalendarError('The access token has expired and no refresh token was given. Ask the user to sign in again.', {
				status: 401,
				reason: 'missing_refresh_token',
			});
		}

		const response = await this.fetch(TOKEN_URL, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/x-www-form-urlencoded',
			},
			body: new URLSearchParams({
				client_id: this.clientId,
				client_secret: this.clientSecret,
				refresh_token: refreshToken,
				grant_type: 'refresh_token',
			}),
		});

		const tokenData: any = await response.json().catch(() => null);

		if (!response.ok || !tokenData?.access_token) {
			const why = tokenData?.error_description || tokenData?.error;
			throw new GoogleCalendarError(`Failed to refresh access token${why ? `: ${why}` : ''}`, {
				status: response.status,
				reason: tokenData?.error,
				details: tokenData,
			});
		}

		return tokenData as TokenResponse;
	}

	/**
	 * Make an API call with automatic token refresh on 401 errors
	 */
	private async makeApiCallWithAutoRefresh(payload: {
		apiUrl: string;
		accessToken: string;
		refreshToken: string;
		data?: any;
		method: string;
	}): Promise<ApiResponse> {
		let token: TokenResponse | undefined;

		const fetchOptions: { method: string; headers: Record<string, string>; body?: string } = {
			method: payload.method,
			headers: {
				Authorization: `Bearer ${payload.accessToken}`,
				'Content-Type': 'application/json',
			},
		};

		if (payload.data !== undefined) {
			fetchOptions.body = JSON.stringify(payload.data);
		}

		let response = await this.fetch(payload.apiUrl, fetchOptions);

		// Check if access token is expired and handle refreshing
		if (response.status === 401) {
			// Refresh the token
			token = await this.refreshAccessToken(payload.refreshToken);

			// Update the Authorization header with the new access token
			fetchOptions.headers.Authorization = `Bearer ${token.access_token}`;

			// Retry the API request with the refreshed token
			response = await this.fetch(payload.apiUrl, fetchOptions);
		}

		// Handle response with status 204 (No Content) without trying to parse JSON
		if (response.status === 204) {
			return { event: null, token };
		}

		if (!response.ok) {
			// Google explains itself in the body: { error: { code, message, errors: [{ reason }] } }
			const body: any = await response.json().catch(() => null);
			const said: string | undefined = body?.error?.message;
			throw new GoogleCalendarError(`API request failed with status ${response.status}${said ? `: ${said}` : ''}`, {
				status: response.status,
				reason: body?.error?.errors?.[0]?.reason ?? body?.error?.status,
				details: body,
			});
		}

		const responseData: any = await response.json();

		return {
			event: responseData,
			token,
		};
	}
}
