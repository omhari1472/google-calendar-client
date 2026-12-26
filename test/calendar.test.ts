import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GoogleCalendarAPI, GoogleCalendarError } from '../src';

type Call = { url: string; init: { method?: string; headers?: Record<string, string>; body?: unknown } };

// A stand-in for fetch that answers from a queue and records every call.
function fakeFetch(...answers: Array<{ status?: number; body?: unknown }>) {
  const calls: Call[] = [];
  const impl = async (url: string, init: Call['init'] = {}) => {
    calls.push({ url: String(url), init });
    const next = answers.shift() ?? { status: 200, body: {} };
    const status = next.status ?? 200;
    return {
      status,
      ok: status >= 200 && status < 300,
      json: async () => {
        if (next.body === undefined) throw new Error('no body');
        return next.body;
      },
    };
  };
  return { impl: impl as unknown as typeof fetch, calls };
}

const tokens = { accessToken: 'old-access', refreshToken: 'refresh-1' };
const client = (f: typeof fetch) => new GoogleCalendarAPI({ clientId: 'id', clientSecret: 'secret', fetch: f });
const bodyOf = (c: Call) => JSON.parse(String(c.init.body));

describe('sign-in', () => {
  it('builds a sign-in URL that asks for a refresh token', () => {
    const url = new URL(client(fakeFetch().impl).getAuthUrl({ redirectUri: 'https://app.test/cb', state: 'xyz' }));
    assert.equal(url.origin + url.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
    assert.equal(url.searchParams.get('client_id'), 'id');
    assert.equal(url.searchParams.get('redirect_uri'), 'https://app.test/cb');
    assert.equal(url.searchParams.get('access_type'), 'offline');
    assert.equal(url.searchParams.get('prompt'), 'consent');
    assert.equal(url.searchParams.get('scope'), 'https://www.googleapis.com/auth/calendar');
    assert.equal(url.searchParams.get('state'), 'xyz');
  });

  it('exchanges a code for tokens', async () => {
    const f = fakeFetch({ body: { access_token: 'a', refresh_token: 'r' } });
    const result = await client(f.impl).exchangeAuthCode({ code: 'c0de', redirectUri: 'https://app.test/cb' });
    assert.equal(result.refresh_token, 'r');
    assert.equal(f.calls[0].url, 'https://oauth2.googleapis.com/token');
    assert.ok(String(String(f.calls[0].init.body)).includes('grant_type=authorization_code'));
  });

  it('reports why a code was rejected', async () => {
    const f = fakeFetch({ status: 400, body: { error: 'invalid_grant', error_description: 'Bad Request' } });
    const error = await client(f.impl).exchangeAuthCode({ code: 'x', redirectUri: 'y' }).catch((e: unknown) => e) as GoogleCalendarError;
    assert.ok(error instanceof GoogleCalendarError);
    assert.ok(String(error.message).includes('Bad Request'));
    assert.equal(error.reason, 'invalid_grant');
    assert.equal(error.needsReauth, true);
  });
});

describe('token refresh', () => {
  it('refreshes once on a 401, retries, and hands back the new token', async () => {
    const f = fakeFetch({ status: 401, body: {} }, { body: { access_token: 'new-access' } }, { body: { id: 'evt1' } });
    const result = await client(f.impl).getEvent({ eventId: 'evt1', ...tokens });
    assert.equal(f.calls.length, 3);
    assert.equal(f.calls[1].url, 'https://oauth2.googleapis.com/token');
    assert.equal(f.calls[2].init.headers?.Authorization, 'Bearer new-access');
    assert.equal(result.token?.access_token, 'new-access');
    assert.equal(result.event?.id, "evt1");
  });

  it('does not refresh when the token is still good', async () => {
    const f = fakeFetch({ body: { id: 'evt1' } });
    const result = await client(f.impl).getEvent({ eventId: 'evt1', ...tokens });
    assert.equal(f.calls.length, 1);
    assert.equal(result.token, undefined);
  });

  it('says to sign in again when the refresh token is revoked', async () => {
    const f = fakeFetch({ status: 401, body: {} }, { status: 400, body: { error: 'invalid_grant', error_description: 'Token has been expired or revoked.' } });
    const error = await client(f.impl).getEvent({ eventId: 'evt1', ...tokens }).catch((e: unknown) => e) as GoogleCalendarError;
    assert.ok(error instanceof GoogleCalendarError);
    assert.equal(error.needsReauth, true);
    assert.ok(String(error.message).includes('expired or revoked'));
  });

  it('fails clearly when there is no refresh token to use', async () => {
    const f = fakeFetch({ status: 401, body: {} });
    const error = await client(f.impl).getEvent({ eventId: 'evt1', accessToken: 'old', refreshToken: '' }).catch((e: unknown) => e) as GoogleCalendarError;
    assert.equal(error.reason, 'missing_refresh_token');
    assert.equal(f.calls.length, 1);
  });
});

describe('events', () => {
  it('creates an event on the primary calendar with a Meet link by default', async () => {
    const f = fakeFetch({ body: { id: 'evt1' } });
    await client(f.impl).createEvent({ title: 'Standup', startEpoch: 1_800_000_000, endEpoch: 1_800_001_800, ...tokens });
    const call = f.calls[0];
    assert.equal(call.init.method, 'POST');
    assert.ok(String(call.url).includes('/calendars/primary/events?'));
    assert.ok(String(call.url).includes('conferenceDataVersion=1'));
    const body = bodyOf(call);
    assert.equal(body.summary, 'Standup');
    assert.equal(body.start.dateTime, '2027-01-15T08:00:00.000Z');
    assert.equal(body.conferenceData.createRequest.conferenceSolutionKey.type, 'hangoutsMeet');
    assert.match(body.conferenceData.createRequest.requestId, /^[0-9a-f-]{36}$/);
  });

  it('creates on a chosen calendar, with the id safely encoded', async () => {
    const f = fakeFetch({ body: { id: 'evt1' } });
    await client(f.impl).createEvent({ calendarId: 'team@group.calendar.google.com', title: 'x', startEpoch: 1, endEpoch: 2, ...tokens });
    assert.ok(String(f.calls[0].url).includes('/calendars/team%40group.calendar.google.com/events?'));
  });

  it('updates only the fields it is given', async () => {
    const f = fakeFetch({ body: { id: 'evt1' } });
    await client(f.impl).updateEvent({ eventId: 'evt1', title: 'Renamed', ...tokens });
    assert.equal(f.calls[0].init.method, 'PATCH');
    assert.deepEqual(bodyOf(f.calls[0]), { summary: 'Renamed' });
  });

  it('can move just the end of an event', async () => {
    const f = fakeFetch({ body: { id: 'evt1' } });
    await client(f.impl).updateEvent({ eventId: 'evt1', endEpoch: 1_800_003_600, ...tokens });
    const body = bodyOf(f.calls[0]);
    assert.equal(body.end.dateTime, '2027-01-15T09:00:00.000Z');
    assert.equal(body.start, undefined);
  });

  it('deletes an event and copes with an empty reply', async () => {
    const f = fakeFetch({ status: 204 });
    const result = await client(f.impl).deleteEvent({ eventId: 'evt 1', ...tokens });
    assert.equal(f.calls[0].init.method, 'DELETE');
    assert.ok(String(f.calls[0].url).includes('/events/evt%201?'));
    assert.equal(f.calls[0].init.body, undefined);
    assert.equal(result.event, null);
  });

  it('lists events with filters and paging tokens', async () => {
    const f = fakeFetch({ body: { items: [{ id: 'a' }, { id: 'b' }], nextPageToken: 'p2', timeZone: 'Asia/Kolkata' } });
    const result = await client(f.impl).listEvents({ timeMin: 0, maxResults: 2, q: 'review', singleEvents: true, ...tokens });
    const url = new URL(f.calls[0].url);
    assert.equal(url.searchParams.get('timeMin'), '1970-01-01T00:00:00.000Z');
    assert.equal(url.searchParams.get('maxResults'), '2');
    assert.equal(url.searchParams.get('q'), 'review');
    assert.deepEqual(result.events.map((e) => e.id), ['a', 'b']);
    assert.equal(result.nextPageToken, 'p2');
  });

  it('passes on what Google said when a call fails', async () => {
    const f = fakeFetch({ status: 404, body: { error: { code: 404, message: 'Not Found', errors: [{ reason: 'notFound' }] } } });
    const error = await client(f.impl).getEvent({ eventId: 'gone', ...tokens }).catch((e: unknown) => e) as GoogleCalendarError;
    assert.ok(error instanceof GoogleCalendarError);
    assert.ok(error instanceof Error);
    assert.equal(error.status, 404);
    assert.equal(error.reason, 'notFound');
    assert.equal(error.message, 'Failed to get Google Calendar event: API request failed with status 404: Not Found');
  });
});

describe('batch', () => {
  it('reuses a refreshed token for the rest of the batch', async () => {
    const f = fakeFetch(
      { status: 401, body: {} },
      { body: { access_token: 'new-access' } },
      { body: { id: 'evt1' } },
      { status: 204 },
    );
    const result = await client(f.impl).batchOperations({
      ...tokens,
      operations: [
        { type: 'create', data: { title: 'One', startEpoch: 1, endEpoch: 2 } },
        { type: 'delete', data: { eventId: 'old' } },
      ],
    });
    assert.equal(result.successCount, 2);
    assert.equal(result.token?.access_token, 'new-access');
    // One refresh for the whole batch: the delete goes straight through on the new token.
    assert.equal(f.calls.length, 4);
    assert.equal(f.calls[3].init.headers?.Authorization, 'Bearer new-access');
  });

  it('keeps going when one operation fails', async () => {
    const f = fakeFetch({ status: 404, body: { error: { message: 'Not Found' } } }, { body: { id: 'evt2' } });
    const result = await client(f.impl).batchOperations({
      ...tokens,
      operations: [
        { type: 'delete', data: { eventId: 'gone' } },
        { type: 'create', data: { title: 'Two', startEpoch: 1, endEpoch: 2 } },
      ],
    });
    assert.equal(result.failureCount, 1);
    assert.equal(result.successCount, 1);
    assert.ok(String(result.results[0].error).includes('Not Found'));
  });
});
