import { cookies } from 'next/headers';
import { verifyToken, TokenPayload } from './auth/jwt';
import { z } from 'zod';

export class ActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ActionError";
  }
}

type SafeActionCallback<TInput, TOutput> = (
  data: TInput,
  user: TokenPayload
) => Promise<TOutput>;

export function createSafeAction<TInput, TOutput>(
  schema: z.ZodType<TInput>,
  allowedRoles: Array<'STUDENT' | 'INSTRUCTOR' | 'SUPER_ADMIN'> | null,
  action: SafeActionCallback<TInput, TOutput>
) {
  return async (input: TInput): Promise<{ success: true; data: TOutput } | { success: false; error: string }> => {
    try {
      // 1. Extract and Validate the JWT access token
      const cookieStore = await cookies();
      const token = cookieStore.get('access_token')?.value;

      if (!token) {
        throw new ActionError('Unauthorized: Missing access token');
      }

      const decoded = await verifyToken(token, 'access');
      if (!decoded || !decoded.userId || !decoded.role) {
        throw new ActionError('Unauthorized: Invalid or expired access token');
      }

      // 2. Perform role-based authorization checks
      if (allowedRoles && !allowedRoles.includes(decoded.role)) {
        throw new ActionError('Forbidden: You do not have permission to execute this action');
      }

      // 3. Validate incoming request payload using Zod
      const parseResult = schema.safeParse(input);
      if (!parseResult.success) {
        throw new ActionError('Bad Request: Invalid payload data');
      }

      // 4. Execute the action, injecting the trusted user context
      const data = await action(parseResult.data, decoded);
      return { success: true, data };
    } catch (e: any) {
      console.error('Safe action error:', e);
      return { success: false, error: e instanceof ActionError ? e.message : 'Internal Server Error' };
    }
  };
}
