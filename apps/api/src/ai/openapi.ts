const responses = {
  '400': { description: 'Invalid fields, unsupported provider, or missing new-provider key.' },
  '401': { description: 'Firebase identity required.' },
  '403': { description: 'Verified email required for save/test.' },
  '409': { description: 'Missing, changed or concurrently replaced configuration.' },
  '429': { description: 'Shared owner request/probe quota reached.' },
  '502': { description: 'Sanitized provider authentication, model, protocol or connection error.' },
  '503': { description: 'Secure credential storage or provider quota unavailable.' },
};
export const aiOpenapiPaths = {
  '/me/ai-integration': {
    get: {
      summary: 'Own AI providers/settings metadata; never returns keys or ciphertext',
      responses: {
        '200': {
          description: 'Envelope of available, providers and nullable integration metadata.',
        },
        '401': responses['401'],
      },
    },
    put: {
      summary: 'Save own provider/model and encrypted key with explicit consent',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              additionalProperties: false,
              required: ['providerId', 'model', 'consent'],
              properties: {
                providerId: { type: 'string', pattern: '^[a-z][a-z0-9-]{0,47}$' },
                model: { type: 'string', minLength: 1, maxLength: 160 },
                apiKey: {
                  type: 'string',
                  minLength: 1,
                  maxLength: 4096,
                  writeOnly: true,
                  description: 'Required for a new provider/endpoint; omit to retain existing key.',
                },
                consent: { const: true },
              },
            },
          },
        },
      },
      responses: {
        '200': { description: 'Sanitized saved settings metadata; testedAt reset.' },
        ...responses,
      },
    },
    delete: {
      summary: 'Delete own active saved AI credential',
      responses: { '200': { description: 'disconnected=true envelope' }, '401': responses['401'] },
    },
  },
  '/me/ai-integration/test': {
    post: {
      summary: 'Send fixed nonprivate test prompt with 512-token ceiling; may incur provider usage',
      requestBody: {
        content: {
          'application/json': { schema: { type: 'object', additionalProperties: false } },
        },
      },
      responses: {
        '200': {
          description:
            'connected=true, testedAt, providerId and model; no provider text or credential.',
        },
        ...responses,
      },
    },
  },
};
