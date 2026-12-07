#!/usr/bin/env python3
"""Synthetic arithmetic, malformed-input and privacy regressions for the offline tool."""
from contextlib import redirect_stderr, redirect_stdout
from copy import deepcopy
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from uuid import UUID

from assessment_calibration import CalibrationError, MAX_INPUT_BYTES, agreement, load_input, main, summarize


def pilot(count=30, kind='synthetic'):
    def levels():
        return {f'C{n}': 2 for n in range(1, 6)}

    return {
        'schemaVersion': 1, 'evidenceKind': kind,
        'task': {'id': 'synthetic-task', 'version': 'fixture-v1'},
        'rubric': {'id': 'nsct-2027', 'version': 'framework-v1'},
        'scripts': [{
            'scriptId': f'script-{n:03d}',
            'humanLevels': {'H1': levels(), 'H2': levels()},
            'aiRuns': [{'runId': str(UUID(int=n * 2 + slot + 1)),
                        'providerId': 'synthetic-provider', 'model': 'synthetic-model',
                        'judgeVersion': 'fixture-v1', 'levels': levels()} for slot in range(2)],
        } for n in range(count)],
    }


class CalibrationTests(unittest.TestCase):
    def test_perfect_synthetic_results_never_authorize_closure(self):
        r = summarize(pilot())
        self.assertEqual(r['scriptCount'], 30)
        self.assertTrue(r['pilotSizeWithinSourceRange'])
        self.assertTrue(r['sameModelBothRuns'])
        self.assertFalse(r['evidenceAuthenticityVerified'])
        self.assertFalse(r['milestoneClosureAuthorized'])
        self.assertIn('Synthetic', r['notice'])
        self.assertEqual(r['comparisons']['AI1:H1']['aggregate']['comparisons'], 150)
        self.assertEqual(r['comparisons']['AI1:H1']['aggregate']['exactPercent'], 100)

    def test_exact_source_boundaries_are_inclusive_and_not_rounded(self):
        pairs = [(2, 2)] * 140 + [(2, 3)] * 50 + [(2, 4)] * 10
        r = agreement(pairs, 70, 95)
        self.assertEqual((r['exactPercent'], r['withinOneLevelPercent']), (70, 95))
        self.assertTrue(r['exactTargetMet'])
        self.assertTrue(r['withinOneLevelTargetMet'])
        r = agreement([(0, 0)] * 139999 + [(0, 1)] * 50000 + [(0, 4)] * 10001, 70, 95)
        self.assertFalse(r['exactTargetMet'])
        self.assertFalse(r['withinOneLevelTargetMet'])

    def test_every_judge_human_pair_and_criterion_is_reported_separately(self):
        p = pilot()
        for row in p['scripts']:
            row['humanLevels']['H2']['C1'] = 4
            row['aiRuns'][1]['levels']['C1'] = 0
        r = summarize(p)
        self.assertEqual(set(r['comparisons']), {'H1:H2', 'AI1:H1', 'AI1:H2', 'AI2:H1', 'AI2:H2'})
        self.assertEqual(r['aiCriterionDisagreementsOverOneLevel'], 30)
        self.assertTrue(r['comparisons']['AI1:H2']['aggregate']['exactTargetMet'])
        self.assertFalse(r['comparisons']['AI1:H2']['criteria']['C1']['exactTargetMet'])
        self.assertFalse(r['comparisons']['AI2:H2']['criteria']['C1']['withinOneLevelTargetMet'])

    def test_human_labels_remain_unverified_even_when_declared_observed(self):
        r = summarize(pilot(kind='observed-pilot'))
        self.assertFalse(r['evidenceAuthenticityVerified'])
        self.assertFalse(r['milestoneClosureAuthorized'])
        self.assertIn('provenance', r['notice'])

    def test_pilot_size_bounds_and_incomplete_sample(self):
        for count, expected in [(1, False), (29, False), (30, True), (50, True)]:
            with self.subTest(count=count):
                self.assertEqual(summarize(pilot(count))['pilotSizeWithinSourceRange'], expected)
        for count in [0, 51]:
            with self.subTest(count=count), self.assertRaises(CalibrationError):
                summarize(pilot(count))

    def test_rejects_invalid_levels_in_both_human_and_ai_observations(self):
        for invalid in [True, False, 2.0, '2', None, -1, 5, [], {}]:
            for subject in ['human', 'ai']:
                with self.subTest(invalid=invalid, subject=subject):
                    p = pilot()
                    target = p['scripts'][0]['humanLevels']['H1'] if subject == 'human' else p['scripts'][0]['aiRuns'][0]['levels']
                    target['C1'] = invalid
                    with self.assertRaises(CalibrationError):
                        summarize(p)

    def test_missing_and_unknown_criteria_cannot_change_denominators(self):
        for target in ['human', 'ai']:
            for change in ['missing', 'extra']:
                p = pilot()
                item = p['scripts'][0]['humanLevels']['H1'] if target == 'human' else p['scripts'][0]['aiRuns'][0]['levels']
                item.pop('C1') if change == 'missing' else item.update(C6=4)
                with self.subTest(target=target, change=change), self.assertRaises(CalibrationError):
                    summarize(p)

    def test_duplicate_scripts_and_reused_runs_are_rejected(self):
        for target in ['script', 'same-row-run', 'other-row-run']:
            p = pilot()
            if target == 'script':
                p['scripts'][1]['scriptId'] = p['scripts'][0]['scriptId']
            else:
                row = p['scripts'][0 if target == 'same-row-run' else 1]
                row['aiRuns'][1]['runId'] = p['scripts'][0]['aiRuns'][0]['runId']
            with self.subTest(target=target), self.assertRaises(CalibrationError):
                summarize(p)

    def test_two_human_slots_and_two_independent_runs_are_mandatory(self):
        for change in ['human-missing', 'human-extra', 'run-missing', 'run-extra']:
            p = pilot()
            row = p['scripts'][0]
            if change == 'human-missing':
                row['humanLevels'].pop('H2')
            elif change == 'human-extra':
                row['humanLevels']['H3'] = deepcopy(row['humanLevels']['H1'])
            elif change == 'run-missing':
                row['aiRuns'].pop()
            else:
                row['aiRuns'].append(deepcopy(row['aiRuns'][0]))
            with self.subTest(change=change), self.assertRaises(CalibrationError):
                summarize(p)

    def test_no_model_or_prompt_revision_pooling(self):
        for field in ['providerId', 'model', 'judgeVersion']:
            p = pilot()
            p['scripts'][1]['aiRuns'][0][field] = 'changed-version'
            with self.subTest(field=field), self.assertRaises(CalibrationError):
                summarize(p)
        p = pilot()
        for row in p['scripts']:
            row['aiRuns'][1]['model'] = 'second-model'
        self.assertFalse(summarize(p)['sameModelBothRuns'])

    def test_unknown_fields_and_private_content_are_rejected_at_every_boundary(self):
        for target in ['root', 'task', 'rubric', 'row', 'human', 'run', 'level']:
            p = pilot()
            row = p['scripts'][0]
            items = {'root': p, 'task': p['task'], 'rubric': p['rubric'], 'row': row,
                     'human': row['humanLevels'], 'run': row['aiRuns'][0],
                     'level': row['humanLevels']['H1']}
            items[target]['studentText'] = 'private-content-sentinel'
            with self.subTest(target=target), self.assertRaises(CalibrationError):
                summarize(p)

    def test_schema_rubric_and_metadata_are_strict(self):
        for field, invalid in [('schemaVersion', True), ('schemaVersion', 2), ('evidenceKind', None),
                               ('task', {'id': 'task', 'version': ''}),
                               ('rubric', {'id': 'nsct-2027', 'version': 'changed'})]:
            p = pilot()
            p[field] = invalid
            with self.subTest(field=field), self.assertRaises(CalibrationError):
                summarize(p)
        for field, invalid in [('runId', 'not-a-uuid'), ('providerId', ''), ('model', 'a' * 201),
                               ('model', 'line\nbreak'), ('judgeVersion', [])]:
            p = pilot()
            p['scripts'][0]['aiRuns'][0][field] = invalid
            with self.subTest(field=field), self.assertRaises(CalibrationError):
                summarize(p)
        for value in ['student-name', 'script-01', 1]:
            p = pilot()
            p['scripts'][0]['scriptId'] = value
            with self.subTest(value=value), self.assertRaises(CalibrationError):
                summarize(p)

    def test_report_digest_is_order_independent_and_bound_to_observations(self):
        p = pilot()
        r = summarize(p)
        reordered = json.loads(json.dumps(p), object_pairs_hook=lambda pairs: dict(reversed(pairs)))
        self.assertEqual(r['inputSha256'], summarize(reordered)['inputSha256'])
        p['scripts'][0]['humanLevels']['H1']['C1'] = 4
        self.assertNotEqual(r['inputSha256'], summarize(p)['inputSha256'])
        p = pilot()
        p['task']['version'] = 'new-version'
        self.assertNotEqual(r['inputSha256'], summarize(p)['inputSha256'])
        self.assertEqual(len(r['frameworkSha256']), 64)

    def test_report_contains_no_raw_identifiers_or_model_values(self):
        p = pilot()
        for row in p['scripts']:
            for run in row['aiRuns']:
                run['model'] = 'sensitive-model-sentinel'
        result = json.dumps(summarize(p))
        for value in ['sensitive-model-sentinel', 'script-001', p['scripts'][0]['aiRuns'][0]['runId']]:
            self.assertNotIn(value, result)

    def test_bounded_parser_rejects_duplicate_keys_nonfinite_and_malformed_files(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'private.json'
            for raw in [b'{"x":1,"x":2}', b'{"x":NaN}', b'{"x":Infinity}', b'\xff', b'{',
                        b'[' * 2000, b'x' * (MAX_INPUT_BYTES + 1)]:
                with self.subTest(raw_prefix=raw[:10]):
                    path.write_bytes(raw)
                    with self.assertRaises(CalibrationError):
                        load_input(path)
            with self.assertRaises(CalibrationError):
                load_input(Path(temp) / 'missing.json')

    def test_cli_success_is_computation_only_and_errors_do_not_echo_private_input(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'private-path-sentinel.json'
            path.write_text(json.dumps(pilot(1)))
            out, err = io.StringIO(), io.StringIO()
            with redirect_stdout(out), redirect_stderr(err):
                self.assertEqual(main([str(path)]), 0)
            self.assertFalse(json.loads(out.getvalue())['milestoneClosureAuthorized'])
            for raw in ['{"private-content-sentinel":1}', '{"key":"private-content-sentinel"', 'null', '[]']:
                path.write_text(raw)
                out, err = io.StringIO(), io.StringIO()
                with redirect_stdout(out), redirect_stderr(err):
                    self.assertEqual(main([str(path)]), 2)
                self.assertFalse(out.getvalue())
                self.assertNotIn('private-content-sentinel', err.getvalue())
                self.assertNotIn('private-path-sentinel', err.getvalue())

    def test_command_entry_point_works_outside_the_repository_without_env_or_network(self):
        script = Path(__file__).with_name('assessment_calibration.py')
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'anonymous.json'
            path.write_text(json.dumps(pilot(1)))
            result = subprocess.run([sys.executable, str(script.resolve()), str(path)],
                                    cwd=temp, capture_output=True, text=True, timeout=10,
                                    env={})
            self.assertEqual(result.returncode, 0)
            self.assertFalse(result.stderr)
            self.assertEqual(json.loads(result.stdout)['evidenceKind'], 'synthetic')
            path.write_text('{"secret":"private-sentinel"')
            result = subprocess.run([sys.executable, str(script.resolve()), str(path)],
                                    cwd=temp, capture_output=True, text=True, timeout=10,
                                    env={})
            self.assertEqual(result.returncode, 2)
            self.assertFalse(result.stdout)
            self.assertNotIn('private-sentinel', result.stderr)


if __name__ == '__main__':
    unittest.main()
