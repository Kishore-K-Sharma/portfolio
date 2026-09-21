// CR/LF in user input can inject extra SMTP headers when interpolated into
// Subject / From / etc. (header fields are line-delimited). Lives outside
// app/actions.ts because that file is a "use server" module, where every
// export must be an async server action — so a helper there is untestable.

/** Collapse CR/LF runs to a single space so a value is safe in a mail header. */
export function stripHeaderNewlines(input: string): string {
  return input.replace(/[\r\n]+/g, " ").trim();
}
