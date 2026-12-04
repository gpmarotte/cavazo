const HOSTNAME_PATTERN =
  /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

/**
 * Normalizes user input into a bare hostname: lowercased, no scheme, path,
 * port or trailing dot. Returns `null` for anything that is not a plausible
 * public domain (IP addresses, localhost, single labels).
 *
 * Syntax only — server actions additionally reject platform-owned hosts.
 */
export function normalizeDomain(input: string | null | undefined): string | null {
  if (!input) {
    return null;
  }

  let value = input.trim().toLowerCase();
  if (!value) {
    return null;
  }

  // Accept a pasted URL by stripping scheme, path, query and port.
  value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//, "");
  value = value.split(/[/?#]/)[0] ?? "";
  value = value.replace(/:\d+$/, "").replace(/\.$/, "");

  if (!HOSTNAME_PATTERN.test(value)) {
    return null;
  }

  // Reject bare IP literals (the pattern above already requires a dotted
  // label, but `1.2.3.4` matches it).
  if (/^\d+(\.\d+){3}$/.test(value)) {
    return null;
  }

  return value;
}

/** True for loopback / placeholder hosts that can never be a tenant domain. */
export function isLocalHostname(value: string): boolean {
  return (
    value === "localhost" ||
    value.endsWith(".localhost") ||
    value === "127.0.0.1" ||
    value === "[::1]" ||
    value.endsWith(".lvh.me") ||
    value.endsWith(".local")
  );
}
