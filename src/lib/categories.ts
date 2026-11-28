/**
 * Shared category helpers for the admin product form. Pure functions with no
 * database access, so they can be used from both server and client components.
 */

export type CategorySelectOption = {
  /** Category id. */
  value: string;
  /** Display label, indented for sub-categories. */
  label: string;
  slug: string;
  parentId: string | null;
};

export type FlatCategory = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
};

/**
 * Flattens a category list into select options with indentation, parents before
 * their children. Input order is preserved within each sibling group.
 */
export function buildCategorySelectOptions(
  categories: FlatCategory[]
): CategorySelectOption[] {
  const childrenByParent = new Map<string, FlatCategory[]>();
  for (const category of categories) {
    const key = category.parentId ?? "";
    const list = childrenByParent.get(key) ?? [];
    list.push(category);
    childrenByParent.set(key, list);
  }

  const result: CategorySelectOption[] = [];
  const walk = (parentId: string | null, depth: number) => {
    const list = childrenByParent.get(parentId ?? "") ?? [];
    for (const category of list) {
      result.push({
        value: category.id,
        label: `${"  ".repeat(depth)}${category.name}`,
        slug: category.slug,
        parentId: category.parentId,
      });
      walk(category.id, depth + 1);
    }
  };

  walk(null, 0);
  return result;
}
