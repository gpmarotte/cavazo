import "server-only";

import type {
  AddDomainResult,
  DomainProvider,
  DomainVerificationChallenge,
  VerifyDomainResult,
} from "./types";

/**
 * Vercel custom-domain adapter. Adds the domain to the platform project, which
 * makes Vercel issue the TLS certificate and return the DNS verification
 * challenges. Env: `VERCEL_API_TOKEN`, `VERCEL_PROJECT_ID`, optional
 * `VERCEL_TEAM_ID`.
 */

const API_BASE = "https://api.vercel.com";

type VercelVerification = {
  type?: string;
  domain?: string;
  value?: string;
  reason?: string;
};

type VercelDomainResponse = {
  verified?: boolean;
  verification?: VercelVerification[];
  error?: { code?: string; message?: string };
};

function token(): string | null {
  return process.env.VERCEL_API_TOKEN?.trim() || null;
}

function projectId(): string | null {
  return process.env.VERCEL_PROJECT_ID?.trim() || null;
}

function teamId(): string | null {
  return process.env.VERCEL_TEAM_ID?.trim() || null;
}

function endpoint(path: string): string {
  const url = new URL(path, API_BASE);
  const team = teamId();
  if (team) {
    url.searchParams.set("teamId", team);
  }
  return url.toString();
}

async function call(
  path: string,
  init: RequestInit
): Promise<{ status: number; body: VercelDomainResponse; raw: string }> {
  const authToken = token();
  if (!authToken) {
    throw new Error("VERCEL_API_TOKEN is not set");
  }

  const response = await fetch(endpoint(path), {
    ...init,
    headers: {
      Authorization: `Bearer ${authToken}`,
      "Content-Type": "application/json",
      ...(init.headers as Record<string, string> | undefined),
    },
    cache: "no-store",
  });

  const raw = await response.text();
  let body: VercelDomainResponse = {};
  try {
    body = raw ? (JSON.parse(raw) as VercelDomainResponse) : {};
  } catch {
    // Non-JSON error page; keep the raw text for logging.
  }

  return { status: response.status, body, raw };
}

function challenges(
  verification: VercelVerification[] | undefined
): DomainVerificationChallenge[] {
  return (verification ?? [])
    .filter((entry) => entry.type && entry.domain && entry.value)
    .map((entry) => ({
      type: entry.type as string,
      domain: entry.domain as string,
      value: entry.value as string,
      ...(entry.reason ? { reason: entry.reason } : {}),
    }));
}

function projectPath(domain?: string): string {
  const project = projectId();
  if (!project) {
    throw new Error("VERCEL_PROJECT_ID is not set");
  }
  const base = `/v10/projects/${encodeURIComponent(project)}/domains`;
  return domain ? `${base}/${encodeURIComponent(domain)}` : base;
}

export const vercelDomainProvider: DomainProvider = {
  name: "vercel",

  isConfigured: () => Boolean(token() && projectId()),

  async addDomain(domain: string): Promise<AddDomainResult> {
    const { status, body, raw } = await call(projectPath(), {
      method: "POST",
      body: JSON.stringify({ name: domain }),
    });

    if (status >= 400) {
      console.error("[domains] Vercel add failed:", status, raw.slice(0, 500));
      return {
        verified: false,
        verification: [],
        error: body.error?.code ?? "domainFailed",
      };
    }

    return {
      verified: Boolean(body.verified),
      verification: challenges(body.verification),
    };
  },

  async verifyDomain(domain: string): Promise<VerifyDomainResult> {
    // The verify endpoint lives on v9 rather than v10.
    const project = projectId();
    if (!project) {
      throw new Error("VERCEL_PROJECT_ID is not set");
    }
    const path =
      `/v9/projects/${encodeURIComponent(project)}/domains/` +
      `${encodeURIComponent(domain)}/verify`;

    const { status, body, raw } = await call(path, { method: "POST" });

    if (status >= 400) {
      console.error("[domains] Vercel verify failed:", status, raw.slice(0, 500));
      return {
        verified: false,
        verification: challenges(body.verification),
        error: body.error?.code ?? "domainFailed",
      };
    }

    return {
      verified: Boolean(body.verified),
      verification: challenges(body.verification),
    };
  },

  async removeDomain(domain: string): Promise<void> {
    const { status, raw } = await call(projectPath(domain), { method: "DELETE" });
    // A missing mapping is fine: the goal is that the domain is not attached.
    if (status >= 400 && status !== 404) {
      console.error("[domains] Vercel delete failed:", status, raw.slice(0, 500));
    }
  },
};
