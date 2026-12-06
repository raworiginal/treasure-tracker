import { adminUsersPaginationQuerySchema } from "#layers/auth/app/schemas/admin-users-query";
import type {
  ListUsersOptions,
  ListUsersSearchOptions,
} from "#shared/auth/types/admin";

export function useAdminUsersQuery() {
  const route = useRoute();
  const router = useRouter();

  const options = computed<ListUsersOptions>(() => {
    const pagination = adminUsersPaginationQuerySchema.parse(route.query);

    return {
      ...pagination,
      searchValue:
        typeof route.query.searchValue === "string"
          ? route.query.searchValue
          : undefined,
      searchField:
        route.query.searchField === "email" ||
        route.query.searchField === "name"
          ? route.query.searchField
          : "name",
      searchOperator: "contains",
    };
  });

  async function updateOptions(next: Partial<ListUsersOptions>) {
    const query = { ...route.query };

    for (const [key, value] of Object.entries(next)) {
      if (value === undefined || value === "") {
        delete query[key];
      } else {
        query[key] = String(value);
      }
    }

    await router.replace({ query });
  }

  async function handleSearch(search: ListUsersSearchOptions) {
    await updateOptions({
      ...search,
      offset: 0,
    });
  }

  return {
    options,
    updateOptions,
    handleSearch,
  };
}
