import type { Metadata } from "next";

import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in — Cavazo",
};

/**
 * Login page. Authentication state is handled by the Proxy (`src/proxy.ts`),
 * which redirects already-authenticated users away from this route, so this
 * page stays static and only renders the login form.
 */
export default function LoginPage() {
  return <LoginForm />;
}
