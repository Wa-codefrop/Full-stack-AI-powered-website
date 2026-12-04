const errors = {
  '400': { description: 'Invalid fields or source claim' },
  '401': { description: 'Sign in required' },
  '403': { description: 'Verified publication capability required' },
  '409': { description: 'Stale preferences or immutable/reserved version conflict' },
  '413': { description: 'Request exceeds 64 KiB' },
  '429': { description: 'Shared per-owner rate limit' },
};
export const learningOpenapiPaths = {
  '/curricula': {
    get: {
      summary: 'Published source curriculum plus up to 50 newest administrative versions',
      responses: {
        '200': { description: 'Array of id, version and title in data envelope' },
        ...errors,
      },
    },
  },
  '/curricula/{id}/versions/{version}': {
    get: {
      summary:
        'Exact published curriculum version, full source outlines/CLOs and labelled planning estimates',
      parameters: ['id', 'version'].map((name) => ({
        in: 'path',
        name,
        required: true,
        schema: { type: 'string', pattern: '^[a-z0-9][a-z0-9-]{0,79}$' },
      })),
      responses: {
        '200': { description: 'Curriculum data envelope' },
        '404': { description: 'Version not found' },
        ...errors,
      },
    },
  },
  '/me/preferences': {
    get: {
      summary: 'Own optional learning answers, revision and nullable updatedAt',
      responses: {
        '200': { description: 'Preferences state envelope; empty answers are valid' },
        ...errors,
      },
    },
    put: {
      summary:
        'Replace own answers with {expectedRevision, preferences}; omitted answers are removed',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              additionalProperties: false,
              required: ['expectedRevision', 'preferences'],
              properties: {
                expectedRevision: { type: 'integer', minimum: 0 },
                preferences: {
                  type: 'object',
                  description:
                    'Strict LearningPreferences schema in packages/contracts/src/learning.ts. Optional bounded study goals and availability; no uid/roles/earned scores.',
                },
              },
            },
          },
        },
      },
      responses: {
        '200': { description: 'New state envelope with incremented revision' },
        ...errors,
      },
    },
  },
  '/admin/curriculum-versions': {
    post: {
      summary:
        'Publish an immutable generic version with signed curriculum:publish capability and verified email; source-reviewed NSCT namespace is reserved',
      responses: {
        '201': { description: 'Published curriculum envelope and atomic audit event' },
        ...errors,
      },
    },
  },
};
