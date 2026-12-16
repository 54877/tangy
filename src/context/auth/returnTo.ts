export const getSafeReturnTo = (value: unknown): string => {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return "/";
  }

  if (value.includes("\\") || /^[a-z][a-z\d+.-]*:/i.test(value)) return "/";

  try {
    const target = new URL(value, window.location.origin);
    return target.origin === window.location.origin ? value : "/";
  } catch {
    return "/";
  }
};
