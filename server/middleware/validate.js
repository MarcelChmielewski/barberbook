// Middleware walidacji: sprawdza req.body albo req.query według schematu Zod.
// Gdy dane są złe – od razu odpowiada 400 i NIE wpuszcza zapytania do kontrolera.
// Gdy są dobre – zapisuje oczyszczone dane w req.validated.
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});

    if (!result.success) {
      const errors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0] ?? 'general';
        errors[field] ??= issue.message; // tylko pierwszy błąd dla każdego pola
      }
      return res.status(400).json({ message: 'Przesłane dane są niepoprawne.', errors });
    }

    req.validated = result.data;
    next();
  };
}
