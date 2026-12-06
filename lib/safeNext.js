// Only allow redirects to pages on this site (e.g. "/apply?job=3").
// Backslashes are refused too: browsers read "/\\evil.com" as "//evil.com".
export function safeNext(value) {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : "/";
}
