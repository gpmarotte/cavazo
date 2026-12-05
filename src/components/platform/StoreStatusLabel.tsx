import { Group, Text } from "@mantine/core";

import type { StoreStatus } from "@/generated/prisma/enums";

import classes from "./platform.module.css";

const STATUS_TEXT_CLASS: Record<StoreStatus, string> = {
  ACTIVE: classes.statusActiveText,
  TRIAL: classes.statusTrialText,
  PAST_DUE: classes.statusPastDueText,
  SUSPENDED: classes.statusSuspendedText,
};

const STATUS_DOT_CLASS: Record<StoreStatus, string> = {
  ACTIVE: classes.statusActiveDot,
  TRIAL: classes.statusTrialDot,
  PAST_DUE: classes.statusPastDueDot,
  SUSPENDED: classes.statusSuspendedDot,
};

/**
 * Quiet store availability: a 6px state dot plus text in the status color.
 * Shared by the tenant index and the store detail so the two read as one.
 */
export function StoreStatusLabel({
  status,
  label,
}: {
  status: StoreStatus;
  label: string;
}) {
  return (
    <Group gap={6} align="center" wrap="nowrap" component="span">
      <span
        className={`${classes.statusDot} ${STATUS_DOT_CLASS[status]}`}
        aria-hidden
      />
      <Text
        component="span"
        className={`${classes.statusText} ${STATUS_TEXT_CLASS[status]}`}
      >
        {label}
      </Text>
    </Group>
  );
}
