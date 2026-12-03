/**
 * Shared category helpers for admin forms and lists. Pure functions with no
 * database access, so they can be used from both server and client components.
 */

export type CategoryHierarchyItem = {
  id: string;
  parentId: string | null;
};

export type CategorySelectOption = {
  /** Category id. */
  value: string;
  /** Display label, indented for sub-categories. */
  label: string;
  slug: string;
  parentId: string | null;
};

export type FlatCategory = CategoryHierarchyItem & {
  name: string;
  slug: string;
};

export type CategoryTreeItem<T extends FlatCategory> = T & {
  depth: number;
};

function groupByParent<T extends CategoryHierarchyItem>(categories: T[]) {
  const childrenByParent = new Map<string, T[]>();
  for (const category of categories) {
    const key = category.parentId ?? "";
    const list = childrenByParent.get(key) ?? [];
    list.push(category);
    childrenByParent.set(key, list);
  }
  return childrenByParent;
}

/**
 * Flattens the category tree with parents before their children. Input order is
 * preserved within each sibling group, and depth describes the nesting level.
 */
export function buildCategoryTreeItems<T extends FlatCategory>(
  categories: T[]
): CategoryTreeItem<T>[] {
  const childrenByParent = groupByParent(categories);
  const result: CategoryTreeItem<T>[] = [];
  const visited = new Set<string>();

  const walk = (parentId: string | null, depth: number) => {
    const list = childrenByParent.get(parentId ?? "") ?? [];
    for (const category of list) {
      if (visited.has(category.id)) {
        continue;
      }
      visited.add(category.id);
      result.push({ ...category, depth });
      walk(category.id, depth + 1);
    }
  };

  walk(null, 0);
  return result;
}

/**
 * Flattens a category list into indented select options.
 */
export function buildCategorySelectOptions(
  categories: FlatCategory[]
): CategorySelectOption[] {
  return buildCategoryTreeItems(categories).map((category) => ({
    value: category.id,
    label: `${"\u00A0\u00A0".repeat(category.depth)}${category.name}`,
    slug: category.slug,
    parentId: category.parentId,
  }));
}

/**
 * Returns a category and every descendant id. Used to exclude invalid parent
 * choices and to reject hierarchy cycles in server mutations.
 */
export function getCategorySubtreeIds(
  categories: CategoryHierarchyItem[],
  rootId: string
): Set<string> {
  const childrenByParent = groupByParent(categories);
  const result = new Set<string>();

  const walk = (id: string) => {
    if (result.has(id)) {
      return;
    }
    result.add(id);
    for (const child of childrenByParent.get(id) ?? []) {
      walk(child.id);
    }
  };

  walk(rootId);
  return result;
}
