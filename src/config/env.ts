import { config as loadDotEnv } from 'dotenv';
import { z } from 'zod';

const emptyStringToUndefined = (value: unknown): unknown => {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined;
  }

  return value;
};

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  TEST_MODE: z.coerce.boolean().default(true),
  OPENAI_API_KEY: z.preprocess(emptyStringToUndefined, z.string().min(1).optional()),
  OPENAI_REALTIME_MODEL: z.preprocess(
    emptyStringToUndefined,
    z.string().min(1).default('gpt-realtime-2.1')
  ),
  TWILIO_ACCOUNT_SID: z.preprocess(emptyStringToUndefined, z.string().min(1).optional()),
  TWILIO_AUTH_TOKEN: z.preprocess(emptyStringToUndefined, z.string().min(1).optional()),
  TWILIO_PHONE_NUMBER: z.preprocess(emptyStringToUndefined, z.string().min(1).optional()),
  PUBLIC_URL: z.preprocess(emptyStringToUndefined, z.url().optional()),
  KKP_FORWARDING_NUMBER: z.preprocess(emptyStringToUndefined, z.string().min(1).optional()),
  KKP_OFFICE_HOURS: z.preprocess(emptyStringToUndefined, z.string().min(1).optional())
});

export type Env = z.infer<typeof envSchema>;

export const parseEnv = (input: Record<string, string | undefined>): Env => {
  const result = envSchema.safeParse(input);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Invalid environment configuration: ${errors.join('; ')}`);
  }

  return result.data;
};

export const loadEnv = (): Env => {
  loadDotEnv();
  return parseEnv(process.env);
};
