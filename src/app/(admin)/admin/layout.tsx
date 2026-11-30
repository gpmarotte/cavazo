import { Container } from "@mantine/core";

import { AdminNav } from "@/components/admin/AdminNav";

export const metadata = {
  title: "Admin — Cavazo",
};

/**
 * Admin area shell: secondary navigation below the global site header.
 * Individual pages perform their own `requireRole("ADMIN")` guard close to the
 * data; this layout stays presentational so it can remain part of the static shell.
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Container size="lg" py="md">
      <AdminNav />
      <main>{children}</main>
    </Container>
  );
}
