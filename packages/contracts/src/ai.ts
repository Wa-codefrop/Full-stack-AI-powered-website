import { z } from 'zod';

export const aiProtocolSchema = z.enum(['openai-responses', 'openai-chat', 'gemini', 'anthropic']);
export type AiProtocol = z.infer<typeof aiProtocolSchema>;
export const aiIntegrationInputSchema = z
  .object({
    providerId: z.string().regex(/^[a-z][a-z0-9-]{0,47}$/),
    model: z
      .string()
      .trim()
      .min(1)
      .max(160)
      .regex(/^[a-zA-Z0-9][a-zA-Z0-9._:/@+-]*$/),
    apiKey: z
      .string()
      .trim()
      .min(1)
      .max(4096)
      .regex(/^[\x21-\x7e]+$/)
      .optional(),
    consent: z.literal(true),
  })
  .strict();
export type AiIntegrationInput = z.infer<typeof aiIntegrationInputSchema>;
export const aiProviderSchema = z.object({
  id: z.string(),
  label: z.string(),
  protocol: aiProtocolSchema,
  baseUrl: z.string(),
});
export type AiProvider = z.infer<typeof aiProviderSchema>;
export const aiIntegrationStateSchema = z.object({
  available: z.boolean(),
  providers: z.array(aiProviderSchema),
  integration: z
    .object({
      providerId: z.string(),
      model: z.string(),
      configured: z.literal(true),
      revision: z.number().int().positive(),
      updatedAt: z.string().datetime(),
      testedAt: z.string().datetime().nullable(),
    })
    .nullable(),
});
export type AiIntegrationState = z.infer<typeof aiIntegrationStateSchema>;
