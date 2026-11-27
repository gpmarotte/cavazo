import {
  Badge,
  Button,
  Container,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import {
  IconBottle,
  IconChartBar,
  IconShoppingCart,
  IconUsers,
} from "@tabler/icons-react";
import { ThemeToggle } from "@/components/ThemeToggle";

const features = [
  {
    icon: IconBottle,
    title: "Cellar catalog",
    description: "Browse the full wine stock with region, vintage, and varietal.",
  },
  {
    icon: IconShoppingCart,
    title: "Purchase orders",
    description: "Customers build a cart and submit orders — no payment required.",
  },
  {
    icon: IconChartBar,
    title: "Stock & pricing",
    description: "Administrators control stock levels and pricing in one place.",
  },
  {
    icon: IconUsers,
    title: "Role-based access",
    description: "Public, customer, and admin experiences for every tier.",
  },
];

export default function Home() {
  return (
    <div>
      <header>
        <Container size="lg">
          <Group h={64} justify="space-between" align="center">
            <Group gap="sm">
              <ThemeIcon variant="filled" color="wine" size="lg" radius="md">
                <IconBottle size={18} />
              </ThemeIcon>
              <Title order={3}>Cavazo</Title>
            </Group>
            <ThemeToggle />
          </Group>
        </Container>
      </header>

      <Container size="lg" py={80}>
        <Stack align="center" gap="lg" ta="center" maw={720} mx="auto">
          <Badge variant="light" color="wine" size="lg">
            Wine inventory management
          </Badge>
          <Title order={1} fz={{ base: 34, sm: 48 }}>
            Manage your cellar,{" "}
            <Text component="span" inherit c="wine" fw={700}>
              beautifully
            </Text>
          </Title>
          <Text c="dimmed" size="lg" maw={560}>
            Cavazo helps you track wine stock, share it with customers, and take
            purchase orders — all from one place.
          </Text>
          <Group mt="sm">
            <Button size="md" radius="md">
              Browse stock
            </Button>
            <Button size="md" radius="md" variant="default">
              Sign in
            </Button>
          </Group>
        </Stack>

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg" mt={64}>
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Paper key={feature.title} withBorder p="lg" radius="md">
                <Group align="flex-start">
                  <ThemeIcon variant="light" color="wine" size="xl" radius="md">
                    <Icon size={22} stroke={1.5} />
                  </ThemeIcon>
                  <div>
                    <Text fw={600}>{feature.title}</Text>
                    <Text size="sm" c="dimmed" mt={2}>
                      {feature.description}
                    </Text>
                  </div>
                </Group>
              </Paper>
            );
          })}
        </SimpleGrid>
      </Container>
    </div>
  );
}
