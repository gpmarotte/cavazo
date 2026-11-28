"use client";

import { useActionState } from "react";
import {
  Alert,
  Button,
  Container,
  Paper,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { IconAlertCircle } from "@tabler/icons-react";

import { login, type LoginState } from "@/lib/actions";

const initialState: LoginState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <Container size={420} py={80}>
      <Paper withBorder p="xl" radius="md">
        <Stack gap="lg">
          <div>
            <Title order={2}>Sign in</Title>
            <Text c="dimmed" size="sm" mt={4}>
              Enter your email and password to access Cavazo.
            </Text>
          </div>

          <form action={formAction}>
            <Stack gap="md">
              {state?.error ? (
                <Alert
                  color="red"
                  variant="light"
                  icon={<IconAlertCircle size={16} />}
                  title="Sign in failed"
                >
                  {state.error}
                </Alert>
              ) : null}

              <TextInput
                label="Email"
                name="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                required
                withAsterisk
              />

              <PasswordInput
                label="Password"
                name="password"
                placeholder="Your password"
                autoComplete="current-password"
                required
                withAsterisk
              />

              <Button type="submit" loading={pending} fullWidth mt="sm">
                Sign in
              </Button>
            </Stack>
          </form>
        </Stack>
      </Paper>
    </Container>
  );
}
