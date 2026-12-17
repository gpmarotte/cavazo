"use client";

import {
  Divider,
  SimpleGrid,
  Text,
  TextInput,
  Textarea,
  Title,
} from "@mantine/core";
import type { UseFormReturnType } from "@mantine/form";
import { useTranslations } from "next-intl";

import { USER_PROFILE_MAX_LENGTHS } from "@/lib/user-profile";

import adminClasses from "./admin.module.css";

type ProfileFormValues = {
  phone: string;
  whatsappUrl: string;
  taxId: string;
  address: string;
  country: string;
  website: string;
  paymentTerms: string;
  notes: string;
};

/**
 * Optional contact and billing fields shared by the create and edit user
 * forms. Mirrors the fields available on a Supplier record.
 */
export function UserProfileFieldsSection<T extends ProfileFormValues>({
  form,
}: {
  form: UseFormReturnType<T>;
}) {
  const t = useTranslations("UserProfile");

  return (
    <>
      <Divider />

      <div>
        <Title order={2} size="h4">
          {t("sectionContact")}
        </Title>
        <Text className={adminClasses.muted} size="sm">
          {t("sectionContactDescription")}
        </Text>
      </div>

      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
        <TextInput
          label={t("phone")}
          placeholder={t("phonePlaceholder")}
          maxLength={USER_PROFILE_MAX_LENGTHS.phone}
          key={form.key("phone")}
          {...form.getInputProps("phone")}
        />
        <TextInput
          label={t("whatsapp")}
          placeholder={t("whatsappPlaceholder")}
          key={form.key("whatsappUrl")}
          {...form.getInputProps("whatsappUrl")}
        />
        <TextInput
          label={t("website")}
          placeholder={t("websitePlaceholder")}
          key={form.key("website")}
          {...form.getInputProps("website")}
        />
      </SimpleGrid>

      <Divider />

      <div>
        <Title order={2} size="h4">
          {t("sectionBilling")}
        </Title>
        <Text className={adminClasses.muted} size="sm">
          {t("sectionBillingDescription")}
        </Text>
      </div>

      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
        <TextInput
          label={t("taxId")}
          placeholder={t("taxIdPlaceholder")}
          maxLength={USER_PROFILE_MAX_LENGTHS.taxId}
          key={form.key("taxId")}
          {...form.getInputProps("taxId")}
        />
        <TextInput
          label={t("country")}
          placeholder={t("countryPlaceholder")}
          maxLength={USER_PROFILE_MAX_LENGTHS.country}
          key={form.key("country")}
          {...form.getInputProps("country")}
        />
      </SimpleGrid>

      <Textarea
        label={t("address")}
        placeholder={t("addressPlaceholder")}
        maxLength={USER_PROFILE_MAX_LENGTHS.address}
        autosize
        minRows={2}
        key={form.key("address")}
        {...form.getInputProps("address")}
      />

      <TextInput
        label={t("paymentTerms")}
        placeholder={t("paymentTermsPlaceholder")}
        description={t("paymentTermsDescription")}
        maxLength={USER_PROFILE_MAX_LENGTHS.paymentTerms}
        key={form.key("paymentTerms")}
        {...form.getInputProps("paymentTerms")}
      />

      <Textarea
        label={t("notes")}
        placeholder={t("notesPlaceholder")}
        maxLength={USER_PROFILE_MAX_LENGTHS.notes}
        autosize
        minRows={3}
        key={form.key("notes")}
        {...form.getInputProps("notes")}
      />
    </>
  );
}
