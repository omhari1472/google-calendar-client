import type {
    ApiResponse,
    BatchOperationResult,
    BatchOperationsPayload,
    BatchOperationsResponse,
    CalendarEvent,
    CreateEventPayload,
    DeleteEventPayload,
    ExchangeCodePayload,
    GetEventPayload,
    GoogleCalendarConfig,
    ListEventsPayload,
    ListEventsResponse,
    MoveEventPayload,
    TokenResponse,
    UpdateEventPayload,
} from './types';
import { generateUuid, getISODateStringFromEpoch } from './utils';

export class GoogleCalendarAPI {
	private clientId: string;
	private clientSecret: string;

	constructor(config: GoogleCalendarConfig) {
		this.clientId = config.clientId;
		this.clientSecret = config.clientSecret;
	}

	/**
	 * Exchange authorization code for access and refresh tokens
	 */
	async exchangeAuthCode(payload: ExchangeCodePayload): Promise<TokenResponse> {
		try {
			const response = await fetch('https://oauth2.googleapis.com/token', {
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

			const result: any = await response.json();

			if (result.error) {
				throw new Error(`OAuth Error: ${result.error_description || result.error}`);
			}

			return result as TokenResponse;
		} catch (error) {
			throw new Error(`Failed to exchange auth code: ${error instanceof Error ? error.message : 'Unknown error'}`);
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

			const apiUrl = `https://www.googleapis.com/calendar/v3/calendars/primary/events?${queryParams.toString()}`;

			const response = await this.makeApiCallWithAutoRefresh({
				apiUrl,
				accessToken: payload.accessToken,
				refreshToken: payload.refreshToken,
				data: event,
				method: 'POST',
			});

			if (!response || !response.event) {
				throw new Error('Unauthorized calendar access. Try reconnecting your Google Calendar.');
			}

			return response;
		} catch (error) {
			throw new Error(`Failed to create Google Calendar event: ${error instanceof Error ? error.message : 'Unknown error'}`);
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

			// Time updates
			if (payload.startEpoch && payload.endEpoch) {
				const timeZone = payload.timeZone || 'UTC';
				event.start = {
					dateTime: getISODateStringFromEpoch(payload.startEpoch),
					timeZone: timeZone,
				};
				event.end = {
					dateTime: getISODateStringFromEpoch(payload.endEpoch),
					timeZone: timeZone,
				};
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

			const apiUrl = `https://www.googleapis.com/calendar/v3/calendars/primary/events/${payload.eventId}?${queryParams.toString()}`;

			return await this.makeApiCallWithAutoRefresh({
				apiUrl,
				accessToken: payload.accessToken,
				refreshToken: payload.refreshToken,
				data: event,
				method: 'PUT',
			});
		} catch (error) {
			throw new Error(`Failed to update Google Calendar event: ${error instanceof Error ? error.message : 'Unknown error'}`);
		}
	}

	/**
	 * Delete a Google Calendar event
	 */
	async deleteEvent(payload: DeleteEventPayload): Promise<ApiResponse> {
		try {
			const queryParams = new URLSearchParams();
			queryParams.set('sendUpdates', payload.sendUpdates ?? 'all');

			const apiUrl = `https://www.googleapis.com/calendar/v3/calendars/primary/events/${payload.eventId}?${queryParams.toString()}`;

			return await this.makeApiCallWithAutoRefresh({
				apiUrl,
				accessToken: payload.accessToken,
				refreshToken: payload.refreshToken,
				method: 'DELETE',
			});
		} catch (error) {
			throw new Error(`Failed to delete Google Calendar event: ${error instanceof Error ? error.message : 'Unknown error'}`);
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

			const apiUrl = `https://www.googleapis.com/calendar/v3/calendars/primary/events/${payload.eventId}?${queryParams.toString()}`;

			return await this.makeApiCallWithAutoRefresh({
				apiUrl,
				accessToken: payload.accessToken,
				refreshToken: payload.refreshToken,
				method: 'GET',
			});
		} catch (error) {
			throw new Error(`Failed to get Google Calendar event: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
			if (payload.timeMin) {
				queryParams.set('timeMin', getISODateStringFromEpoch(payload.timeMin));
			}
			if (payload.timeMax) {
				queryParams.set('timeMax', getISODateStringFromEpoch(payload.timeMax));
			}

			// Search & Filtering
			if (payload.q) queryParams.set('q', payload.q);
			if (payload.orderBy) queryParams.set('orderBy', payload.orderBy);
			if (payload.showDeleted !== undefined) queryParams.set('showDeleted', String(payload.showDeleted));
			if (payload.showHiddenInvitations !== undefined)
				queryParams.set('showHiddenInvitations', String(payload.showHiddenInvitations));
			if (payload.singleEvents !== undefined) queryParams.set('singleEvents', String(payload.singleEvents));
			if (payload.updatedMin) {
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

			const apiUrl = `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events?${queryParams.toString()}`;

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
			throw new Error(`Failed to list Google Calendar events: ${error instanceof Error ? error.message : 'Unknown error'}`);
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

			const apiUrl = `https://www.googleapis.com/calendar/v3/calendars/${payload.sourceCalendarId}/events/${payload.eventId}/move?${queryParams.toString()}`;

			const response = await this.makeApiCallWithAutoRefresh({
				apiUrl,
				accessToken: payload.accessToken,
				refreshToken: payload.refreshToken,
				method: 'POST',
			});

			if (!response || !response.event || !response.event.id) {
				throw new Error('Failed to move event. Unauthorized access or invalid request.');
			}

			return response;
		} catch (error) {
			throw new Error(`Failed to move event in Google Calendar: ${error instanceof Error ? error.message : 'Unknown error'}`);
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

		for (const operation of payload.operations) {
			try {
				if (operation.type === 'create') {
					const result = await this.createEvent({
						...operation.data,
						accessToken: payload.accessToken,
						refreshToken: payload.refreshToken,
					});

					results.push({
						success: true,
						operation: 'create',
						eventId: result.event?.id,
						event: result.event as CalendarEvent,
					});

					// Store the latest token if refreshed
					if (result.token) {
						tokenResponse = result.token;
					}
				} else if (operation.type === 'update') {
					const result = await this.updateEvent({
						...operation.data,
						accessToken: payload.accessToken,
						refreshToken: payload.refreshToken,
					});

					results.push({
						success: true,
						operation: 'update',
						eventId: operation.data.eventId,
						event: result.event as CalendarEvent,
					});

					if (result.token) {
						tokenResponse = result.token;
					}
				} else if (operation.type === 'delete') {
					await this.deleteEvent({
						...operation.data,
						accessToken: payload.accessToken,
						refreshToken: payload.refreshToken,
					});

					results.push({
						success: true,
						operation: 'delete',
						eventId: operation.data.eventId,
					});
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
		const response = await fetch('https://oauth2.googleapis.com/token', {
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

		const tokenData = await response.json();

		if (!response.ok) {
			throw new Error('Failed to refresh access token');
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

		const fetchOptions: any = {
			method: payload.method,
			headers: {
				Authorization: `Bearer ${payload.accessToken}`,
				'Content-Type': 'application/json',
			},
		};

		if (payload.method === 'POST' || payload.method === 'PUT' || payload.data) {
			fetchOptions.body = JSON.stringify(payload.data);
		}

		let response = await fetch(payload.apiUrl, fetchOptions);

		// Check if access token is expired and handle refreshing
		if (response.status === 401) {
			// Refresh the token
			token = await this.refreshAccessToken(payload.refreshToken);

			// Update the Authorization header with the new access token
			fetchOptions.headers.Authorization = `Bearer ${token.access_token}`;

			// Retry the API request with the refreshed token
			response = await fetch(payload.apiUrl, fetchOptions);
		}

		// Handle response with status 204 (No Content) without trying to parse JSON
		if (response.status === 204) {
			return { event: null, token };
		}

		// Parse the JSON response for other successful responses
		const responseData: any = response.ok ? await response.json() : null;

		if (!response.ok) {
			throw new Error(`API request failed with status ${response.status}`);
		}

		return {
			event: responseData,
			token,
		};
	}
}
