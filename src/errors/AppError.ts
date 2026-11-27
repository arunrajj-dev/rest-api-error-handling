import type { Issue } from '../types/api.types.ts';

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly isOperational = true;
  readonly category: 'client' | 'operational';
  readonly details?: readonly Issue[];

  constructor(
    statusCode: number,
    code: string,
    message: string,
    options?: ErrorOptions & { details?: readonly Issue[] },
  ) {
    super(message, options);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.code = code;
    this.category = statusCode < 500 ? 'client' : 'operational';
    this.details = options?.details;
  }
}
