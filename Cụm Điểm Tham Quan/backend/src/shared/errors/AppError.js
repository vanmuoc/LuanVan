class AppError extends Error {
  constructor(code, status, message, errors = []) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.errors = errors;
  }
}

module.exports = { AppError };
