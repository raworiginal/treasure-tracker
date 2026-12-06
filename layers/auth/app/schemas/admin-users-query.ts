import { z } from "zod";
import {
  DEFAULT_ADMIN_USERS_PAGE_SIZE,
  MAX_ADMIN_USERS_PAGE_SIZE,
} from "../utils/admin";

const adminUsersPageNumberSchema = z
  .string()
  .regex(/^\d+$/)
  .transform((value) => Number(value))
  .refine(Number.isSafeInteger)
  .refine((value) => value >= 0);

export const adminUsersPaginationQuerySchema = z.object({
  limit: adminUsersPageNumberSchema
    .catch(DEFAULT_ADMIN_USERS_PAGE_SIZE)
    .transform((value) =>
      Math.max(1, Math.min(value, MAX_ADMIN_USERS_PAGE_SIZE)),
    ),
  offset: adminUsersPageNumberSchema.catch(0),
});
