export const errorResponse = (
  code: string,
  message: string,
  details: string[] = []
) => ({
  error: { code, message, details },
});
