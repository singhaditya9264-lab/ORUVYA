// Wraps a zod schema: validate(schema)(req.body) -> { data } or sends 400.
export const parse = (schema, input, res) => {
  const result = schema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue.path.join(".");
    res.status(400).json({
      success: false,
      message: field ? `${field}: ${issue.message}` : issue.message,
    });
    return null;
  }
  return result.data;
};

// "YYYY-MM-DD" -> Date at UTC midnight (so a calendar day maps to exactly one value)
export const toUtcDay = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const todayUtc = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
