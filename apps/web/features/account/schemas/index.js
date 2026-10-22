import * as z from "zod";

export const accountNameSchema = z.object({
  name: z
    .string()
    .min(1, "Account name is required")
    .max(50, "Account name must be 50 characters or less"),
});
