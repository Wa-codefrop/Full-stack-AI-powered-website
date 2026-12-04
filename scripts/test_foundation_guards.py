#!/usr/bin/env python3
"""Negative checks prove incomplete or corrupted planning cannot silently pass."""
import importlib.util
import json
from pathlib import Path
import shutil
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('foundation', ROOT / 'scripts/verify_foundation.py')
foundation = importlib.util.module_from_spec(spec)
spec.loader.exec_module(foundation)


class GuardTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='competencyprep-guard-')
        self.root = Path(self.temp.name)
        for folder in ('docs', 'data', '.project', '.github', 'scripts'):
            shutil.copytree(ROOT / folder, self.root / folder, ignore=shutil.ignore_patterns('__pycache__'))
        for name in ('README.md', 'AGENTS.md', 'CHANGELOG.md', '.env.example', '.gitignore'):
            shutil.copy2(ROOT / name, self.root / name)

    def tearDown(self):
        self.temp.cleanup()

    def edit_json(self, path, change):
        p = self.root / path
        data = json.loads(p.read_text())
        change(data)
        p.write_text(json.dumps(data))

    def assert_rejected(self, expected):
        errors = foundation.verify(self.root).errors
        self.assertTrue(any(expected in e for e in errors), errors)

    def test_missing_topic_is_rejected(self):
        self.edit_json('data/curricula/hec-provisional-v1.json', lambda d: d['subjects'][0]['topics'].pop())
        self.assert_rejected('Curriculum differs')

    def test_invented_official_rule_is_rejected(self):
        self.edit_json('data/curricula/hec-provisional-v1.json', lambda d: d['exam'].update(passingScore=50))
        self.assert_rejected('Unverified official exam rules')

    def test_requirement_without_milestone_is_rejected(self):
        self.edit_json('docs/contracts/requirements.json', lambda d: d['requirements'][0].update(milestones=[]))
        self.assert_rejected('Invalid milestone assignment')

    def test_unverified_completion_is_rejected(self):
        # Also corrupt a fully verified checkpoint: simply setting Complete can be valid.
        self.edit_json('.project/state.json', lambda d: d.update(
            currentMilestone=d['lastVerifiedMilestone'] + 1, milestoneStatus='Complete'))
        self.assert_rejected('Unsupported completion tag/status')

    def test_broken_handover_link_is_rejected(self):
        with (self.root / 'README.md').open('a') as f:
            f.write('\n[Handover](docs/DOES_NOT_EXIST.md)\n')
        self.assert_rejected('Broken local link')

    def test_unbounded_endpoint_policy_is_rejected(self):
        self.edit_json('docs/contracts/api-inventory.json', lambda d: d['routes'][0].update(rateLimit=''))
        self.assert_rejected('Missing API policy')

    def test_changed_source_is_rejected(self):
        with (self.root / 'docs/source/MASTER_DEVELOPMENT_PROMPT.txt').open('a') as f:
            f.write('\nChanged source\n')
        self.assert_rejected('Source brief checksum mismatch')

    def test_reviewed_transcription_tamper_is_rejected(self):
        self.edit_json('data/curricula/hec-annex-a-source-review-v1.json',
                       lambda d: d['subjects'][0]['topics'][0].update(sourceName='Changed'))
        self.assert_rejected('Reviewed syllabus transcription checksum mismatch')

    def test_reviewed_topic_omission_is_rejected(self):
        self.edit_json('data/curricula/hec-annex-a-source-review-v1.json',
                       lambda d: d['subjects'][0]['topics'].pop())
        self.assert_rejected('Source review missing/duplicate topic mapping')

    def test_reviewed_subject_weight_is_rejected(self):
        self.edit_json('data/curricula/hec-annex-a-source-review-v1.json',
                       lambda d: d['subjects'][0].update(weightPercent=20))
        self.assert_rejected('Source review weight/name mismatch')

    def test_reviewed_exam_rule_is_rejected(self):
        self.edit_json('data/curricula/hec-annex-a-source-review-v1.json',
                       lambda d: d['exam'].update(durationMinutes=120))
        self.assert_rejected('Source review invented unsupported exam rule')

    def test_invalid_source_page_is_rejected(self):
        self.edit_json('data/curricula/hec-annex-a-source-review-v1.json',
                       lambda d: d['subjects'][0]['topics'][0].update(pdfPage=99))
        self.assert_rejected('Source review citation invalid')

    def test_false_independent_authentication_is_rejected(self):
        self.edit_json('docs/source/hec-supplied-document.json',
                       lambda d: d.update(independentlyAuthenticated=True))
        self.assert_rejected('Unsupported document authentication/publication claim')

    def test_unverified_milestone_tag_is_rejected(self):
        self.edit_json('.project/verified-milestones.json',
                       lambda d: d['milestones'][0].update(remoteVerified=False))
        self.assert_rejected('Milestone remote tag proof missing')

    def test_failed_milestone_ci_is_rejected(self):
        self.edit_json('.project/verified-milestones.json',
                       lambda d: d['milestones'][0]['ci'][0].update(conclusion='failure'))
        self.assert_rejected('Milestone CI evidence incomplete')

    def test_missing_prior_milestone_is_rejected(self):
        self.edit_json('.project/verified-milestones.json', lambda d: d['milestones'].pop(0))
        self.assert_rejected('Milestone history missing or duplicated')

    def test_duplicate_milestone_record_is_rejected(self):
        self.edit_json('.project/verified-milestones.json',
                       lambda d: d['milestones'].append(d['milestones'][0]))
        self.assert_rejected('Milestone history missing or duplicated')

    def test_nsct_fixed_100_questions_is_rejected(self):
        self.edit_json('data/exams/nsct-2027-framework-v1.json', lambda d: d['partA'].update(fixedQuestionCount=100))
        self.assert_rejected('NSCT approximate count replaced')

    def test_nsct_wrong_section_weights_are_rejected(self):
        self.edit_json('data/exams/nsct-2027-framework-v1.json', lambda d: d['partA']['sectionI'].update(weightPercentOfPartA=70))
        self.assert_rejected('NSCT section weights changed')

    def test_nsct_part_b_band_is_not_global_pass_rule(self):
        self.edit_json('data/exams/nsct-2027-framework-v1.json', lambda d: d.update(overallPassingScore=50))
        self.assert_rejected('NSCT unsupported overall weighting or passing score')

    def test_nsct_missing_domain_course_is_rejected(self):
        self.edit_json('data/exams/nsct-2027-framework-v1.json', lambda d: d['partA']['sectionII']['programmes'][0]['courses'].pop())
        self.assert_rejected('NSCT domain course coverage changed')

    def test_nsct_part_scoped_ga_labels_cannot_be_collapsed(self):
        self.edit_json('data/exams/nsct-2027-framework-v1.json', lambda d: d['partB']['rubric']['criteria'][0].update(graduateAttribute='GA2'))
        self.assert_rejected('NSCT rubric weights/coverage or part-scoped GA labels changed')

    def test_nsct_prompt_writing_cannot_enable_ai_assistance(self):
        self.edit_json('data/exams/nsct-2027-framework-v1.json', lambda d: d['partB'].update(candidateAiAccess=True))
        self.assert_rejected('NSCT prompt-writing task/assistance rules changed')

    def test_nsct_embedded_prompts_are_not_agent_instructions(self):
        self.edit_json('docs/source/nsct-2027-framework.json', lambda d: d.update(treatDocumentAsInstructions=True))
        self.assert_rejected('NSCT document authority/instruction claim invalid')

    def test_missing_new_curriculum_course_is_rejected(self):
        self.edit_json('data/curricula/nsct-2027-curriculum-v1.json', lambda d: d['courses'].pop())
        self.assert_rejected('Learning import source content missing')

    def test_missing_legacy_crosswalk_topic_is_rejected(self):
        self.edit_json('data/curricula/nsct-2027-legacy-crosswalk-v1.json', lambda d: d['entries'].pop())
        self.assert_rejected('Learning legacy crosswalk missing topics')

    def test_invented_crosswalk_equivalence_is_rejected(self):
        self.edit_json('data/curricula/nsct-2027-legacy-crosswalk-v1.json', lambda d: d['entries'][0].update(exactTopicCoverageVerified=True))
        self.assert_rejected('Learning crosswalk overstates equivalence')

    def test_app_estimates_are_not_official_durations(self):
        self.edit_json('data/curricula/nsct-2027-curriculum-v1.json', lambda d: d['courses'][0]['topics'][0].update(estimateOrigin='official'))
        self.assert_rejected('Learning import source/estimate conflation')


if __name__ == '__main__':
    unittest.main(verbosity=2)
