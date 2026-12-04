/**
 * DNS verification challenge returned by the domain provider (e.g. a TXT
 * record to add before the host can be verified).
 */
export type DomainVerificationChallenge = {
  type: string;
  domain: string;
  value: string;
  reason?: string;
};

export type AddDomainResult = {
  verified: boolean;
  verification: DomainVerificationChallenge[];
  /** Provider error code, when the mapping could not be created. */
  error?: string | null;
};

export type VerifyDomainResult = {
  verified: boolean;
  verification: DomainVerificationChallenge[];
  error?: string | null;
};

/**
 * Provider-agnostic custom-domain provisioning (Vercel is the reference;
 * Cloudflare/Netlify adapters can slot in behind the same contract).
 */
export interface DomainProvider {
  readonly name: string;
  isConfigured(): boolean;
  addDomain(domain: string): Promise<AddDomainResult>;
  verifyDomain(domain: string): Promise<VerifyDomainResult>;
  removeDomain(domain: string): Promise<void>;
}
