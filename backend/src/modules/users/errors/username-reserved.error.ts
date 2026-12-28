export class UsernameReservedError extends Error {
  constructor() {
    super('Username is reserved.');
    this.name = 'UsernameReservedError';
  }
}
