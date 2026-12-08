"use client";

import { useEffect, useRef, useState } from "react";
import {
  ActionIcon,
  Alert,
  Box,
  Button,
  Grid,
  Group,
  Menu,
  Modal,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  TagsInput,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import {
  type UseFormReturnType,
  isNotEmpty,
  useForm,
} from "@mantine/form";
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconArrowBarToUp,
  IconArrowDown,
  IconArrowUp,
  IconChevronDown,
  IconChevronUp,
  IconCopy,
  IconDots,
  IconForms,
  IconGripVertical,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useLocale, useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import {
  humanizeAttributeName,
  type AttributeFieldType,
} from "@/lib/attributes";
import {
  createCategory,
  updateCategory,
  type CategoryInput,
} from "@/lib/category-actions";
import type { CategorySelectOption } from "@/lib/categories";

import adminClasses from "./admin.module.css";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ATTRIBUTE_NAME_PATTERN = /^[a-z][a-z0-9_]*$/;
const MAX_ATTRIBUTES = 30;

type FieldPreset = {
  name: string;
  type: AttributeFieldType;
  options: string[];
};

/**
 * Suggested field vocabulary, offered as presets so an owner can build a
 * schema by recognition instead of typing keys from memory. A single flat list
 * covering wine and beer; every preset is still fully editable after insertion.
 */
const FIELD_PRESETS: FieldPreset[] = [
  // Wine
  { name: "vintage", type: "TEXT", options: [] },
  { name: "varietal", type: "TEXT", options: [] },
  { name: "aging", type: "TEXT", options: [] },
  {
    name: "method",
    type: "SELECT",
    options: ["Traditional method", "Charmat method"],
  },
  {
    name: "dosage",
    type: "SELECT",
    options: ["Brut Nature", "Extra Brut", "Brut", "Demi-Sec"],
  },
  { name: "botanicals", type: "TEXT", options: [] },
  { name: "distillation", type: "TEXT", options: [] },
  // Beer (ABV and bottle size already live on the product itself)
  {
    name: "style",
    type: "SELECT",
    options: [
      "Lager",
      "Pilsner",
      "Pale Ale",
      "IPA",
      "Wheat",
      "Stout",
      "Porter",
      "Sour",
      "Belgian Ale",
    ],
  },
  {
    name: "color",
    type: "SELECT",
    options: ["Straw", "Golden", "Amber", "Copper", "Brown", "Black"],
  },
  {
    name: "fermentation",
    type: "SELECT",
    options: [
      "Top-fermented (ale)",
      "Bottom-fermented (lager)",
      "Spontaneous",
      "Mixed",
    ],
  },
  { name: "bitterness", type: "TEXT", options: [] },
  { name: "hops", type: "TEXT", options: [] },
  { name: "malts", type: "TEXT", options: [] },
  { name: "serving_temperature", type: "TEXT", options: [] },
];

type AttributeFormValue = {
  /** Stable, client-only id so drag/reorder keeps row state and focus. */
  id: string;
  /** The stored key when the row was loaded; `null` for a new field. */
  originalName: string | null;
  name: string;
  type: AttributeFieldType;
  options: string[];
  placeholder: string;
};

type CategoryFormValues = {
  name: string;
  slug: string;
  parentId: string | null;
  attributes: AttributeFormValue[];
};

type CategoryFormProps = {
  parentOptions: CategorySelectOption[];
  initialValues: CategoryInput;
  /** Products using each stored key, across this category's subtree. */
  attributeUsage?: Record<string, number>;
  /** When set, the form edits this category instead of creating a new one. */
  categoryId?: string;
};

function toFormValues(values: CategoryInput): CategoryFormValues {
  return {
    name: values.name,
    slug: values.slug,
    parentId: values.parentId,
    attributes: values.attributes.map((attribute, index) => ({
      id: `row-${index}`,
      originalName: attribute.name,
      name: attribute.name,
      type: attribute.type,
      options: attribute.options,
      placeholder: attribute.placeholder ?? "",
    })),
  };
}

function toCategoryInput(values: CategoryFormValues): CategoryInput {
  return {
    name: values.name.trim(),
    slug: values.slug.trim(),
    parentId: values.parentId,
    attributes: values.attributes.map((attribute, position) => ({
      name: attribute.name.trim().toLowerCase(),
      type: attribute.type,
      options:
        attribute.type === "SELECT"
          ? attribute.options.map((option) => option.trim()).filter(Boolean)
          : [],
      placeholder: attribute.placeholder.trim() || null,
      position,
    })),
  };
}

export function CategoryForm({
  parentOptions,
  initialValues,
  attributeUsage = {},
  categoryId,
}: CategoryFormProps) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("CategoryForm");
  const tErrors = useTranslations("Errors");
  const tAttributes = useTranslations("Attributes");
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [pendingRemove, setPendingRemove] = useState<{
    index: number;
    name: string;
    count: number;
  } | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const allowLeaveRef = useRef(false);
  const rowIdRef = useRef(initialValues.attributes.length);

  const form = useForm<CategoryFormValues>({
    mode: "controlled",
    initialValues: toFormValues(initialValues),
    onValuesChange: () => setFormError(null),
    validate: {
      name: isNotEmpty(t("validation.nameRequired")),
      slug: (value) => {
        if (!value.trim()) {
          return t("validation.slugRequired");
        }
        return SLUG_PATTERN.test(value.trim()) ? null : t("validation.slugFormat");
      },
    },
  });

  const isDirty = form.isDirty();

  useEffect(() => {
    if (!isDirty) {
      return;
    }
    const handler = (event: BeforeUnloadEvent) => {
      if (allowLeaveRef.current) {
        return;
      }
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  useEffect(() => {
    if (!isDirty) {
      return;
    }
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) {
        return;
      }
      const href = anchor.getAttribute("href");
      if (
        !href ||
        !href.startsWith("/") ||
        anchor.target === "_blank" ||
        anchor.hasAttribute("download")
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      setPendingHref(href);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [isDirty]);

  const attributeKey = (value: string) => value.trim().toLowerCase();

  const nextRowId = () => `row-new-${rowIdRef.current++}`;

  function validateAttributeFields(
    attributes: AttributeFormValue[]
  ): Record<string, string> {
    const errors: Record<string, string> = {};
    const seen = new Set<string>();

    attributes.forEach((attribute, index) => {
      const name = attributeKey(attribute.name);
      if (!name) {
        errors[`attributes.${index}.name`] = t(
          "validation.attributeNameRequired"
        );
      } else if (!ATTRIBUTE_NAME_PATTERN.test(name)) {
        errors[`attributes.${index}.name`] = t(
          "validation.attributeNameFormat"
        );
      } else if (seen.has(name)) {
        errors[`attributes.${index}.name`] = t(
          "validation.attributeNameTaken"
        );
      } else {
        seen.add(name);
      }

      if (
        attribute.type === "SELECT" &&
        attribute.options.map((option) => option.trim()).filter(Boolean)
          .length === 0
      ) {
        errors[`attributes.${index}.options`] = t(
          "validation.attributeOptionsRequired"
        );
      }
    });

    return errors;
  }

  function focusField(key: string) {
    let element: HTMLElement | null = null;
    const match = key.match(/^attributes\.(\d+)\.(name|options)$/);

    if (match) {
      const attribute = form.values.attributes[Number(match[1])];
      if (attribute) {
        element = document.getElementById(
          `attribute-${attribute.id}-${match[2]}`
        );
      }
    } else if (key === "name" || key === "slug" || key === "parentId") {
      element = document.getElementById(`category-${key}`);
    }

    if (!element) {
      return;
    }

    element.scrollIntoView({ block: "center", behavior: "smooth" });
    element.focus({ preventScroll: true });
  }

  const handleSubmit = form.onSubmit(
    async (values) => {
      setFormError(null);

      const clientErrors = validateAttributeFields(values.attributes);
      if (Object.keys(clientErrors).length > 0) {
        form.setErrors(clientErrors);
        setFormError(t("errorSummary"));
        requestAnimationFrame(() =>
          focusField(Object.keys(clientErrors)[0])
        );
        return;
      }

      const result = categoryId
        ? await updateCategory(categoryId, toCategoryInput(values))
        : await createCategory(toCategoryInput(values));

      if (!result.ok) {
        const fieldErrors: Record<string, string> = {};
        if (result.fieldErrors) {
          for (const [field, key] of Object.entries(result.fieldErrors)) {
            fieldErrors[field] = tErrors(key);
          }
        }
        if (Object.keys(fieldErrors).length > 0) {
          form.setErrors(fieldErrors);
          requestAnimationFrame(() =>
            focusField(Object.keys(fieldErrors)[0])
          );
        }
        setFormError(tErrors(result.error));
        return;
      }

      notifications.show({
        color: "green",
        title: t("savedTitle"),
        message: categoryId ? t("savedMessage") : t("createdMessage"),
      });
      router.push("/admin/categories");
      router.refresh();
    },
    (errors) => {
      setFormError(t("errorSummary"));
      const first = Object.keys(errors)[0];
      if (first) {
        requestAnimationFrame(() => focusField(first));
      }
    }
  );

  const atMax = form.values.attributes.length >= MAX_ATTRIBUTES;
  const usedKeys = new Set(
    form.values.attributes.map((attribute) => attributeKey(attribute.name))
  );

  function addAttribute(attribute: AttributeFormValue) {
    if (atMax) {
      return;
    }
    form.insertListItem("attributes", attribute);
    setFocusId(attribute.id);
  }

  function addBlankAttribute() {
    addAttribute({
      id: nextRowId(),
      originalName: null,
      name: "",
      type: "TEXT",
      options: [],
      placeholder: "",
    });
  }

  function addPreset(preset: FieldPreset) {
    const placeholderKey = `${preset.name}Placeholder`;
    addAttribute({
      id: nextRowId(),
      originalName: null,
      name: preset.name,
      type: preset.type,
      options: [...preset.options],
      placeholder: tAttributes.has(placeholderKey)
        ? tAttributes(placeholderKey)
        : "",
    });
  }

  function duplicateAttribute(index: number) {
    const source = form.values.attributes[index];
    if (!source) {
      return;
    }
    addAttribute({
      ...source,
      id: nextRowId(),
      originalName: null,
      name: "",
    });
  }

  function requestRemove(index: number) {
    const attribute = form.values.attributes[index];
    if (!attribute) {
      return;
    }
    const count = attribute.originalName
      ? (attributeUsage[attribute.originalName] ?? 0)
      : 0;

    if (count > 0) {
      setPendingRemove({ index, name: attribute.originalName!, count });
      return;
    }
    form.removeListItem("attributes", index);
  }

  function confirmRemove() {
    if (!pendingRemove) {
      return;
    }
    form.removeListItem("attributes", pendingRemove.index);
    setPendingRemove(null);
  }

  function handleDrop(target: number) {
    if (dragIndex === null || dragIndex === target) {
      setDragIndex(null);
      return;
    }
    form.reorderListItem("attributes", { from: dragIndex, to: target });
    setDragIndex(null);
  }

  function leavePage() {
    const href = pendingHref;
    if (!href) {
      return;
    }
    allowLeaveRef.current = true;
    setPendingHref(null);
    window.location.assign(href);
  }

  return (
    <>
      <Paper withBorder p="xl" radius="md">
        <form onSubmit={handleSubmit} className={adminClasses.form}>
          <Stack gap="lg">
            <Grid gap="xl">
              <Grid.Col span={{ base: 12, md: 4 }}>
                <Stack gap="md">
                  <div>
                    <Title order={2} size="h4">
                      {t("sectionDetails")}
                    </Title>
                    <Text className={adminClasses.muted} size="sm">
                      {t("sectionDetailsDescription")}
                    </Text>
                  </div>

                  <TextInput
                    id="category-name"
                    label={t("name")}
                    placeholder={t("namePlaceholder")}
                    withAsterisk
                    {...form.getInputProps("name")}
                  />
                  <TextInput
                    id="category-slug"
                    label={t("slug")}
                    placeholder={t("slugPlaceholder")}
                    description={t("slugDescription")}
                    withAsterisk
                    {...form.getInputProps("slug")}
                  />

                  <Select
                    id="category-parent"
                    label={t("parent")}
                    description={t("parentDescription")}
                    placeholder={t("parentPlaceholder")}
                    data={parentOptions.map((category) => ({
                      value: category.value,
                      label: category.label,
                    }))}
                    searchable
                    clearable
                    {...form.getInputProps("parentId")}
                  />
                </Stack>
              </Grid.Col>

              <Grid.Col span={{ base: 12, md: 8 }}>
                <Stack gap="md">
                  <Group
                    justify="space-between"
                    align="flex-start"
                    gap="sm"
                    wrap="wrap"
                  >
                    <div>
                      <Title order={2} size="h4">
                        {t("sectionAttributes")}
                      </Title>
                      <Text className={adminClasses.muted} size="sm">
                        {t("sectionAttributesDescription")}
                      </Text>
                      <Text className={adminClasses.muted} size="xs" mt={4}>
                        {t("attributeCount", {
                          count: form.values.attributes.length,
                          max: MAX_ATTRIBUTES,
                        })}{" "}
                        · {t("attributePlaceholderDescription")}
                      </Text>
                    </div>

                    <Group gap="xs" wrap="wrap">
                      <Menu position="bottom-end" withinPortal>
                        <Menu.Target>
                          <Button
                            variant="default"
                            size="sm"
                            radius="md"
                            leftSection={<IconForms size={16} />}
                            disabled={atMax}
                          >
                            {t("presetMenu")}
                          </Button>
                        </Menu.Target>
                        <Menu.Dropdown>
                          {FIELD_PRESETS.map((preset) => {
                            const used = usedKeys.has(preset.name);
                            const label = tAttributes.has(preset.name)
                              ? tAttributes(preset.name)
                              : humanizeAttributeName(preset.name);
                            return (
                              <Menu.Item
                                key={preset.name}
                                disabled={used || atMax}
                                onClick={() => addPreset(preset)}
                              >
                                {label}
                                {used ? ` (${t("presetAlreadyAdded")})` : ""}
                              </Menu.Item>
                            );
                          })}
                        </Menu.Dropdown>
                      </Menu>

                      <Button
                        variant="default"
                        size="sm"
                        radius="md"
                        leftSection={<IconPlus size={16} />}
                        disabled={atMax}
                        onClick={addBlankAttribute}
                      >
                        {t("addAttribute")}
                      </Button>
                    </Group>
                  </Group>

                  {form.values.attributes.length === 0 ? (
                    <Text className={adminClasses.muted} size="sm">
                      {t("attributesEmpty")}
                    </Text>
                  ) : (
                    <Stack gap="sm">
                      {form.values.attributes.map((attribute, index) => (
                        <AttributeRow
                          key={attribute.id}
                          form={form}
                          index={index}
                          attribute={attribute}
                          canMoveUp={index > 0}
                          canMoveDown={
                            index < form.values.attributes.length - 1
                          }
                          usageCount={
                            attribute.originalName
                              ? (attributeUsage[attribute.originalName] ?? 0)
                              : 0
                          }
                          hasError={Object.keys(form.errors).some((key) =>
                            key.startsWith(`attributes.${index}.`)
                          )}
                          autoFocus={focusId === attribute.id}
                          onAutoFocused={() => setFocusId(null)}
                          isDragging={dragIndex === index}
                          onDragStart={setDragIndex}
                          onDragEnd={() => setDragIndex(null)}
                          onDrop={handleDrop}
                          onDuplicate={duplicateAttribute}
                          onRequestRemove={requestRemove}
                        />
                      ))}
                    </Stack>
                  )}
                </Stack>
              </Grid.Col>
            </Grid>

            <div className={adminClasses.formActions}>
              <Stack gap="xs">
                {formError ? (
                  <Alert
                    color="red"
                    variant="light"
                    icon={<IconAlertCircle size={16} />}
                    title={t("saveFailedTitle")}
                    role="alert"
                  >
                    {formError}
                  </Alert>
                ) : null}

                <Group justify="space-between" align="center" gap="sm" wrap="wrap">
                  <Text size="sm" className={adminClasses.muted} aria-live="polite">
                    {isDirty ? t("unsaved") : ""}
                  </Text>
                  <Group gap="sm">
                    <Button
                      component="a"
                      href={`/${locale}/admin/categories`}
                      variant="default"
                      radius="md"
                    >
                      {t("cancel")}
                    </Button>
                    <Button
                      type="submit"
                      radius="md"
                      loading={form.submitting}
                      disabled={Boolean(categoryId) && !isDirty}
                    >
                      {categoryId ? t("save") : t("create")}
                    </Button>
                  </Group>
                </Group>
              </Stack>
            </div>
          </Stack>
        </form>
      </Paper>

      <Modal
        opened={pendingHref !== null}
        onClose={() => setPendingHref(null)}
        title={t("discardTitle")}
        centered
        size="sm"
      >
        <Text size="sm">{t("discardBody")}</Text>
        <Group justify="flex-end" mt="lg">
          <Button variant="default" onClick={() => setPendingHref(null)}>
            {t("keepEditing")}
          </Button>
          <Button color="red" onClick={leavePage}>
            {t("discard")}
          </Button>
        </Group>
      </Modal>

      <Modal
        opened={pendingRemove !== null}
        onClose={() => setPendingRemove(null)}
        title={t("removeTitle")}
        centered
        size="sm"
      >
        <Text size="sm">
          {t.rich("removeUsageBody", {
            name: pendingRemove?.name ?? "",
            count: pendingRemove?.count ?? 0,
            strong: (chunks) => (
              <Text component="span" fw={600} inherit>
                {chunks}
              </Text>
            ),
          })}
        </Text>
        <Group justify="flex-end" mt="lg">
          <Button variant="default" onClick={() => setPendingRemove(null)}>
            {t("keepField")}
          </Button>
          <Button color="red" onClick={confirmRemove}>
            {t("remove")}
          </Button>
        </Group>
      </Modal>
    </>
  );
}

function AttributeRow({
  form,
  index,
  attribute,
  canMoveUp,
  canMoveDown,
  usageCount,
  hasError,
  autoFocus,
  onAutoFocused,
  isDragging,
  onDragStart,
  onDragEnd,
  onDrop,
  onDuplicate,
  onRequestRemove,
}: {
  form: UseFormReturnType<CategoryFormValues>;
  index: number;
  attribute: AttributeFormValue;
  canMoveUp: boolean;
  canMoveDown: boolean;
  usageCount: number;
  hasError: boolean;
  autoFocus: boolean;
  onAutoFocused: () => void;
  isDragging: boolean;
  onDragStart: (index: number) => void;
  onDragEnd: () => void;
  onDrop: (index: number) => void;
  onDuplicate: (index: number) => void;
  onRequestRemove: (index: number) => void;
}) {
  const t = useTranslations("CategoryForm");
  const tAttributes = useTranslations("Attributes");
  const [expanded, setExpanded] = useState(true);
  const nameRef = useRef<HTMLInputElement>(null);
  const isExpanded = expanded || hasError || autoFocus;

  const name = attribute.name.trim().toLowerCase();
  const label = name
    ? tAttributes.has(name)
      ? tAttributes(name)
      : humanizeAttributeName(name)
    : null;
  const placeholderHint =
    name && tAttributes.has(`${name}Placeholder`)
      ? tAttributes(`${name}Placeholder`)
      : t("attributePlaceholderPlaceholder");
  const renamed =
    attribute.originalName !== null && name !== attribute.originalName;
  const showRenameWarning = renamed && usageCount > 0;
  const typeLabel = t(
    attribute.type === "SELECT" ? "attributeTypeSelect" : "attributeTypeText"
  );

  useEffect(() => {
    if (!autoFocus) {
      return;
    }
    requestAnimationFrame(() => {
      nameRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      nameRef.current?.focus({ preventScroll: true });
      onAutoFocused();
    });
  }, [autoFocus, onAutoFocused]);

  return (
    <Box
      className={`${adminClasses.attributeRow} ${
        isDragging ? adminClasses.attributeDragging : ""
      }`}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
      }}
      onDrop={(event) => {
        event.preventDefault();
        onDrop(index);
      }}
    >
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
        <Group gap="xs" align="flex-start" wrap="nowrap" style={{ minWidth: 0 }}>
          <Box
            className={adminClasses.dragHandle}
            draggable
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = "move";
              onDragStart(index);
            }}
            onDragEnd={onDragEnd}
            aria-hidden="true"
          >
            <IconGripVertical size={18} />
          </Box>

          <div style={{ minWidth: 0 }}>
            <Text component="h3" m={0} fw={600} size="sm" truncate>
              {t("attributeN", { n: index + 1 })}
              {label ? ` · ${label}` : ""}
            </Text>
            <Text size="xs" className={adminClasses.muted} truncate>
              {typeLabel}
              {usageCount > 0
                ? ` · ${t("usageCount", { count: usageCount })}`
                : ""}
            </Text>
          </div>
        </Group>

        <Group gap={4} wrap="nowrap">
          <Menu position="bottom-end" withinPortal>
            <Menu.Target>
              <ActionIcon
                variant="subtle"
                size="lg"
                aria-label={t("attributeActions", { n: index + 1 })}
              >
                <IconDots size={18} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item
                leftSection={<IconArrowUp size={16} />}
                disabled={!canMoveUp}
                onClick={() =>
                  form.reorderListItem("attributes", {
                    from: index,
                    to: index - 1,
                  })
                }
              >
                {t("moveUp")}
              </Menu.Item>
              <Menu.Item
                leftSection={<IconArrowDown size={16} />}
                disabled={!canMoveDown}
                onClick={() =>
                  form.reorderListItem("attributes", {
                    from: index,
                    to: index + 1,
                  })
                }
              >
                {t("moveDown")}
              </Menu.Item>
              <Menu.Item
                leftSection={<IconArrowBarToUp size={16} />}
                disabled={index === 0}
                onClick={() =>
                  form.reorderListItem("attributes", { from: index, to: 0 })
                }
              >
                {t("moveToTop")}
              </Menu.Item>
              <Menu.Item
                leftSection={<IconCopy size={16} />}
                onClick={() => onDuplicate(index)}
              >
                {t("duplicate")}
              </Menu.Item>
              <Menu.Divider />
              <Menu.Item
                color="red"
                leftSection={<IconTrash size={16} />}
                onClick={() => onRequestRemove(index)}
              >
                {t("removeAttribute")}
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>

          <ActionIcon
            variant="subtle"
            size="lg"
            onClick={() => setExpanded(!isExpanded)}
            aria-label={isExpanded ? t("collapse") : t("expand")}
            aria-expanded={isExpanded}
            disabled={hasError}
            aria-controls={`attribute-${attribute.id}-fields`}
          >
            {isExpanded ? (
              <IconChevronUp size={18} />
            ) : (
              <IconChevronDown size={18} />
            )}
          </ActionIcon>
        </Group>
      </Group>

      {isExpanded ? (
        <Stack gap="sm" mt="md" id={`attribute-${attribute.id}-fields`}>
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            <TextInput
              ref={nameRef}
              id={`attribute-${attribute.id}-name`}
              label={t("attributeName")}
              placeholder={t("attributeNamePlaceholder")}
              description={
                label
                  ? t("shopperLabel", { label })
                  : t("attributeNameDescription")
              }
              withAsterisk
              {...form.getInputProps(`attributes.${index}.name`)}
            />
            <Select
              label={t("attributeType")}
              description={t("attributeTypeDescription")}
              data={[
                { value: "TEXT", label: t("attributeTypeText") },
                { value: "SELECT", label: t("attributeTypeSelect") },
              ]}
              allowDeselect={false}
              {...form.getInputProps(`attributes.${index}.type`)}
            />
            {attribute.type === "SELECT" ? (
              <TagsInput
                id={`attribute-${attribute.id}-options`}
                label={t("attributeOptions")}
                placeholder={t("attributeOptionsPlaceholder")}
                description={t("attributeOptionsDescription")}
                splitChars={[","]}
                withAsterisk
                style={{ gridColumn: "1 / -1" }}
                {...form.getInputProps(`attributes.${index}.options`)}
              />
            ) : null}
            <TextInput
              label={t("attributePlaceholder")}
              placeholder={placeholderHint}
              style={{ gridColumn: "1 / -1" }}
              {...form.getInputProps(`attributes.${index}.placeholder`)}
            />
          </SimpleGrid>

          {showRenameWarning ? (
            <Alert
              color="yellow"
              variant="light"
              p="xs"
              icon={<IconAlertTriangle size={16} />}
            >
              <Text size="xs">
                {t("renameWarning", {
                  count: usageCount,
                  name: attribute.originalName ?? "",
                })}
              </Text>
            </Alert>
          ) : null}
        </Stack>
      ) : (
        hasError ? (
          <Text size="xs" c="red" mt="xs" role="alert">
            {t("collapsedError")}
          </Text>
        ) : null
      )}
    </Box>
  );
}
