import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    include: ['tests/integration/**/*.test.ts', 'tests/unit/**/*.test.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 30000,
    coverage: {
      provider: 'v8',
      include: [
        'apps/api/src/{app,config,firebase}.ts',
        'apps/api/src/serial.ts',
        'apps/api/src/assessments/{questions,blueprint,assembler,publication-policy,bank-service,bank-repository,bank-routes}.ts',
        'packages/contracts/src/assessment.ts',
        'packages/contracts/src/assessment-attempt.ts',
        'apps/api/src/assessments/attempt-{paper,policy,repository,service,routes}.ts',
        'apps/api/src/mentor/{policy,context,repository,service,routes}.ts',
        'packages/contracts/src/mentor.ts',
        'apps/api/src/memory/{progress,topology,repository,service,routes}.ts',
        'packages/contracts/src/memory.ts',
        'apps/api/src/ai/{service,vault,providers,transport,repository,routes}.ts',
        'packages/contracts/src/{index,ai,exam-framework}.ts',
        'apps/api/src/exams/framework.ts',
        'packages/contracts/src/learning.ts',
        'apps/api/src/learning/{curricula,legacy,preferences,catalogue,routes}.ts',
        'packages/contracts/src/roadmap.ts',
        'apps/api/src/roadmaps/{ai,calendar,compiler,scheduler,repository,service,routes}.ts',
      ],
      reporter: ['text', 'json-summary', 'html'],
      thresholds: { branches: 90, functions: 90, lines: 90, statements: 90 },
    },
  },
});
