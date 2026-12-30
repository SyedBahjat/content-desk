/** An error whose message is safe and useful to show in the interface. */
export class UserError extends Error {
  constructor(message: string, readonly status = 400, options?: ErrorOptions) {
    super(message, options);
  }
}
