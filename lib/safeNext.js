// Only allow redirects to pages on this site (e.g. "/apply?job=3").
export function safeNext(value) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}
