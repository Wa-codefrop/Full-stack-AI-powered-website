#!/usr/bin/env python3
"""Supply-chain path checks, including nested secrets and safe configuration examples."""
import unittest
from check_tracked_artifacts import forbidden_path


class TrackedArtifactTests(unittest.TestCase):
    def test_private_and_generated_paths_are_rejected(self):
        for path in ['.env', 'apps/api/.env.production', '.local/credentials/ai-vault.key',
                     'firebase-debug.log', 'firebase-debug.log.1', 'firestore-debug.log',
                     'infra/service-account-dev.json', 'test-results/private-plan.png',
                     'apps/web/dist/index.html', 'uploads/student.pdf', 'key.pem']:
            with self.subTest(path=path):
                self.assertTrue(forbidden_path(path))

    def test_examples_source_and_synthetic_fixture_code_remain_allowed(self):
        for path in ['.env.example', 'apps/api/.env.example', 'docs/ROADMAP_ENGINE.md',
                     'tests/fixtures/ai-provider.ts', 'firebase.qa.json',
                     'data/curricula/nsct-2027-curriculum-v1.json']:
            with self.subTest(path=path):
                self.assertFalse(forbidden_path(path))


if __name__ == '__main__':
    unittest.main(verbosity=2)
