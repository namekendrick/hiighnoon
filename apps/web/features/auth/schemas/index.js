import * as z from "zod";

const optionalPassword = z
  .union([z.string().min(8), z.literal("")])
  .optional()
  .transform((val) => (val === "" ? undefined : val));

export const accountSettingsSchema = z
  .object({
    name: z.optional(z.string()),
    email: z.optional(z.email()),
    password: optionalPassword,
    newPassword: optionalPassword,
  })
  .refine(
    (data) => {
      if (data.password && !data.newPassword) {
        return false;
      }

      return true;
    },
    { message: "New password is required!", path: ["newPassword"] },
  )
  .refine(
    (data) => {
      if (data.newPassword && !data.password) {
        return false;
      }

      return true;
    },
    { message: "Current password is required!", path: ["password"] },
  );

export const loginSchema = z.object({
  email: z.email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const registerSchema = z
  .object({
    email: z.email("Please enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });
