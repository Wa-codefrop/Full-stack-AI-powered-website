#!/usr/bin/env python3
"""Summarize anonymous NSCT pilot levels offline; never authorize a release."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
FRAMEWORK = ROOT / 'data/exams/nsct-2027-framework-v1.json'
MAX_INPUT_BYTES = 1024 * 1024


class CalibrationError(ValueError):
    """A fixed, content-free input error safe to show on the command line."""


def object_fields(value, fields):
    if not isinstance(value, dict) or set(value) != set(fields):
        raise CalibrationError('Expected exactly the documented fields; content fields are forbidden.')


def identifier(value, pattern, maximum):
    if not isinstance(value, str) or len(value) > maximum or re.fullmatch(pattern, value) is None:
        raise CalibrationError('Invalid anonymous identifier or version metadata.')


def no_duplicate_keys(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise CalibrationError('Duplicate JSON object keys are forbidden.')
        result[key] = value
    return result


def reject_constant(_value):
    raise CalibrationError('Non-finite JSON numbers are forbidden.')


def load_input(path):
    try:
        with Path(path).open('rb') as source:
            raw = source.read(MAX_INPUT_BYTES + 1)
        if len(raw) > MAX_INPUT_BYTES:
            raise CalibrationError('Input exceeds the one MiB limit.')
        return json.loads(raw.decode('utf-8'), object_pairs_hook=no_duplicate_keys,
                          parse_constant=reject_constant)
    except CalibrationError:
        raise
    except (OSError, UnicodeError, ValueError, RecursionError):
        raise CalibrationError('Cannot read a bounded UTF-8 JSON calibration file.') from None


def validate(data, criteria, maximum_scripts):
    object_fields(data, ['schemaVersion', 'evidenceKind', 'task', 'rubric', 'scripts'])
    if type(data['schemaVersion']) is not int or data['schemaVersion'] != 1:
        raise CalibrationError('Unsupported calibration schema version.')
    if data['evidenceKind'] not in ('synthetic', 'observed-pilot'):
        raise CalibrationError('Declare synthetic or observed-pilot evidence.')
    object_fields(data['task'], ['id', 'version'])
    for value in data['task'].values():
        identifier(value, r'[A-Za-z0-9][A-Za-z0-9._-]*', 120)
    object_fields(data['rubric'], ['id', 'version'])
    if data['rubric'] != {'id': 'nsct-2027', 'version': 'framework-v1'}:
        raise CalibrationError('Only the pinned NSCT framework-v1 rubric is supported.')
    rows = data['scripts']
    if not isinstance(rows, list) or not 1 <= len(rows) <= maximum_scripts:
        raise CalibrationError('Supply one to fifty scripts; undersized pilots remain incomplete.')
    scripts, runs, configurations = set(), set(), None

    def levels(value):
        object_fields(value, criteria)
        if any(type(n) is not int or not 0 <= n <= 4 for n in value.values()):
            raise CalibrationError('Every criterion needs an integer level from zero through four.')

    for row in rows:
        object_fields(row, ['scriptId', 'humanLevels', 'aiRuns'])
        identifier(row['scriptId'], r'script-[0-9]{3}', 10)
        if row['scriptId'] in scripts:
            raise CalibrationError('Duplicate anonymous script identifier.')
        scripts.add(row['scriptId'])
        object_fields(row['humanLevels'], ['H1', 'H2'])
        for human in row['humanLevels'].values():
            levels(human)
        if not isinstance(row['aiRuns'], list) or len(row['aiRuns']) != 2:
            raise CalibrationError('Exactly two AI observations are required for each script.')
        current = []
        for run in row['aiRuns']:
            object_fields(run, ['runId', 'providerId', 'model', 'judgeVersion', 'levels'])
            identifier(run['runId'], r'[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}', 36)
            if run['runId'] in runs:
                raise CalibrationError('Each AI observation needs a globally unique run identifier.')
            runs.add(run['runId'])
            for field in ['providerId', 'model', 'judgeVersion']:
                identifier(run[field], r'[A-Za-z0-9][A-Za-z0-9._:/-]*', 200)
            levels(run['levels'])
            current.append(tuple(run[k] for k in ['providerId', 'model', 'judgeVersion']))
        if configurations is not None and current != configurations:
            raise CalibrationError('Do not pool model or judge revisions; each run slot must be stable.')
        configurations = current
    return rows


def agreement(pairs, exact_target, within_target):
    count = len(pairs)
    exact = sum(left == right for left, right in pairs)
    within = sum(abs(left - right) <= 1 for left, right in pairs)
    return {
        'comparisons': count,
        'exactCount': exact,
        'withinOneLevelCount': within,
        'exactPercent': round(exact * 100 / count, 4),
        'withinOneLevelPercent': round(within * 100 / count, 4),
        # Compare counts, never rounded display percentages, against the source targets.
        'exactTargetMet': exact * 100 >= exact_target * count,
        'withinOneLevelTargetMet': within * 100 >= within_target * count,
    }


def summarize(data):
    framework_bytes = FRAMEWORK.read_bytes()
    framework = json.loads(framework_bytes)
    source = framework['partB']['evaluation']['calibration']
    criteria = [c['id'] for c in framework['partB']['rubric']['criteria']]
    rows = validate(data, criteria, source['pilotScriptsMax'])
    comparisons = {}
    selectors = {'H1': lambda r: r['humanLevels']['H1'],
                 'H2': lambda r: r['humanLevels']['H2'],
                 'AI1': lambda r: r['aiRuns'][0]['levels'],
                 'AI2': lambda r: r['aiRuns'][1]['levels']}
    for left, right in [('H1', 'H2'), ('AI1', 'H1'), ('AI1', 'H2'),
                        ('AI2', 'H1'), ('AI2', 'H2')]:
        by_criterion = {
            c: [(selectors[left](row)[c], selectors[right](row)[c]) for row in rows]
            for c in criteria
        }

        def measure(pairs):
            return agreement(pairs, source['targetExactCriterionAgreementPercent'],
                             source['targetWithinOneLevelAgreementPercent'])

        comparisons[left + ':' + right] = {
            'aggregate': measure([p for pairs in by_criterion.values() for p in pairs]),
            'criteria': {c: measure(pairs) for c, pairs in by_criterion.items()},
        }
    synthetic = data['evidenceKind'] == 'synthetic'
    canonical = json.dumps(data, sort_keys=True, separators=(',', ':'), ensure_ascii=True).encode()
    return {
        'reportVersion': 'nsct-calibration-v1',
        'evidenceKind': data['evidenceKind'],
        'inputSha256': hashlib.sha256(canonical).hexdigest(),
        'frameworkSha256': hashlib.sha256(framework_bytes).hexdigest(),
        'scriptCount': len(rows),
        'pilotSizeWithinSourceRange': source['pilotScriptsMin'] <= len(rows) <= source['pilotScriptsMax'],
        'sourceTargets': source,
        'sameModelBothRuns': all(row['aiRuns'][0]['providerId'] == row['aiRuns'][1]['providerId']
                                 and row['aiRuns'][0]['model'] == row['aiRuns'][1]['model'] for row in rows),
        'aiCriterionDisagreementsOverOneLevel': sum(
            abs(row['aiRuns'][0]['levels'][c] - row['aiRuns'][1]['levels'][c]) > 1
            for row in rows for c in criteria),
        'comparisons': comparisons,
        'evidenceAuthenticityVerified': False,
        'milestoneClosureAuthorized': False,
        'notice': ('Synthetic arithmetic checks only; no human or live-model calibration evidence.'
                   if synthetic else
                   'Imported observations require independent provenance and human review. '
                   'This calculator cannot authenticate scorers, live runs or rubric evidence.'),
    }


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input', help='Private, anonymous calibration JSON; see ASSESSMENT_CALIBRATION.md')
    args = parser.parse_args(argv)
    try:
        report = summarize(load_input(args.input))
    except (CalibrationError, RecursionError):
        # Never echo filenames, raw JSON, script IDs, model names or exception payloads.
        print('Calibration input rejected. Use the documented bounded, anonymous schema.', file=sys.stderr)
        return 2
    print(json.dumps(report, indent=2))
    return 0


if __name__ == '__main__':
    sys.exit(main())
