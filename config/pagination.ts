// Shared by the client-side listing component and the server-side metadata
// that clamps ?page=N. It cannot live in NotesBrowser: importing a plain value
// out of a "use client" module into a server component yields undefined across
// the boundary, which silently turned the page arithmetic into NaN and made
// every paginated page canonicalise back to page 1.
export const PAGE_SIZE = 6;
