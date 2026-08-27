import { ZodError } from "zod";

export function formatZodError(error: ZodError): string {
  return error.issues.map((issue) => issue.message).join(". ");
}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ZodError) {
    return formatZodError(error);
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}
