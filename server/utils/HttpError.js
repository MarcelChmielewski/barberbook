// Błąd z kodem HTTP (np. 404, 409). Rzucamy go w kontrolerach,
// a middleware errorHandler zamienia go na odpowiedź JSON.
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
