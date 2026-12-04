import "server-only";

import type {
  AddDomainResult,
  DomainProvider,
  VerifyDomainResult,
} from "./types";

/**
 * Development-only domain adapter. `addDomain` returns a pending state with a
 * fake TXT challenge; `verifyDomain` succeeds so the whole connect → verify →
 * serve flow can be exercised without Vercel credentials.
 */
export const mockDomainProvider: DomainProvider = {
  name: "mock",

  isConfigured: () => true,

  async addDomain(domain: string): Promise<AddDomainResult> {
    return {
      verified: false,
      verification: [
        {
          type: "TXT",
          domain: `_vercel.${domain}`,
          value: `vc-domain-verify=${domain},mock`,
          reason: "Mock provider — click verify to simulate DNS propagation.",
        },
      ],
    };
  },

  async verifyDomain(): Promise<VerifyDomainResult> {
    return { verified: true, verification: [] };
  },

  async removeDomain(): Promise<void> {
    // Nothing to provision.
  },
};
