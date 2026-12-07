import type { Request, Response } from 'express';

import { sendSuccess } from '../../utils/response';
import { validate } from '../../utils/validate';
import { login, signup } from './auth.service';
import { loginSchema, signupSchema } from './auth.validation';

export async function signupController(
  req: Request,
  res: Response,
): Promise<void> {
  const input = validate(signupSchema, req.body);
  const user = await signup(input);

  sendSuccess(res, 201, 'User registered successfully', user);
}

export async function loginController(
  req: Request,
  res: Response,
): Promise<void> {
  const input = validate(loginSchema, req.body);
  const result = await login(input);

  sendSuccess(res, 200, 'Login successful', result);
}
