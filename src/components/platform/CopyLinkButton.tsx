"use client";

import { ActionIcon, CopyButton, Tooltip } from "@mantine/core";
import { IconCheck, IconCopy } from "@tabler/icons-react";

import classes from "./platform.module.css";

/**
 * Copies a storefront URL. Kept client-side because Mantine's `CopyButton`
 * takes a render-prop child, which cannot cross a server boundary.
 */
export function CopyLinkButton({
  value,
  copyLabel,
  copiedLabel,
  size = "lg",
}: {
  value: string;
  copyLabel: string;
  copiedLabel: string;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <CopyButton value={value} timeout={2000}>
      {({ copied, copy }) => (
        <>
          <Tooltip label={copied ? copiedLabel : copyLabel} withArrow>
            <ActionIcon
              variant="default"
              size={size}
              radius="md"
              onClick={copy}
              aria-label={copyLabel}
              styles={{ root: { minWidth: 44, minHeight: 44 } }}
            >
              {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
            </ActionIcon>
          </Tooltip>
          <span role="status" aria-live="polite" className={classes.srOnly}>
            {copied ? copiedLabel : ""}
          </span>
        </>
      )}
    </CopyButton>
  );
}
