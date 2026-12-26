# Changelog

All notable changes to this package are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the package follows [Semantic Versioning](https://semver.org/).

## 1.1.0

### Fixed

- `updateEvent` now changes only the fields you pass. It used to send a full replacement, which cleared every field you left out and failed outright when the start and end times were not included.
- Calendar and event ids are encoded in the request URL. Ids containing `@`, `#` or spaces, which shared calendars always have, no longer produce a broken request.
- `updateEvent` can move just the start or just the end of an event. Both used to be required together.
- `listEvents` accepts `0` for `timeMin`, `timeMax` and `updatedMin`.
- `batchOperations` reuses a refreshed token for the rest of the batch, instead of every operation refreshing it again.

### Added

- `GoogleCalendarError`, thrown for every failure, with `status`, `reason`, `details` and `needsReauth`. It extends `Error`, so existing `catch` blocks keep working. Error messages now include what Google said, for example `API request failed with status 404: Not Found`.
- `getAuthUrl()` builds the Google sign-in URL, asking for a refresh token by default.
- `calendarId` on `createEvent`, `getEvent`, `updateEvent` and `deleteEvent`. The default is still the primary calendar.
- `fetch` option on the client config, for runtimes without a global `fetch`, for proxies, and for tests.
- A clear error when the access token has expired and no refresh token was supplied.
- A test suite on Node's built-in test runner, and CI on Node.js 18, 20 and 22.

### Changed

- The minimum Node.js version is now 18, the first release with a built-in `fetch`. The package already needed it; the declared minimum of 16 was wrong.
- Meeting request ids use the platform's secure random generator.

## 1.0.1

- Documentation and package metadata.

## 1.0.0

- First release: create, read, list, update, delete and move events, batch operations, and automatic token refresh.
