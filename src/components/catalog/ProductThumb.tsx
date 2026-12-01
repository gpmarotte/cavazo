import { Box } from "@mantine/core";
import { IconBottle } from "@tabler/icons-react";

import classes from "./ProductThumb.module.css";

/**
 * Small bottle thumbnail for the text-led product rows. The image is
 * decorative because the product name sits beside it; products without an
 * image get a quiet bottle mark instead of an empty media well.
 */
export function ProductThumb({ imageUrl }: { imageUrl: string | null }) {
  return (
    <Box className={classes.frame} aria-hidden>
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className={classes.image}
        />
      ) : (
        <IconBottle
          size={20}
          stroke={1.5}
          className={classes.fallback}
        />
      )}
    </Box>
  );
}
