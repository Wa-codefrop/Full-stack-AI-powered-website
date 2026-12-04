#!/usr/bin/env python3
"""Validate planning artifacts. This does not verify application or cloud behavior."""
import argparse
from verify_nsct_framework import verify_framework
from verify_learning_import import verify_learning_import
from check_tracked_artifacts import forbidden_path
import hashlib
import json
import math
import os
from pathlib import Path
import re
import sys
from datetime import date

REQUIRED_DOCS = (
    'PROJECT_OVERVIEW REQUIREMENTS REQUIREMENTS_TRACEABILITY SYSTEM_ARCHITECTURE '
    'DEVELOPMENT_MEMORY MEMORY_MAP CURRENT_STATUS MILESTONES NEXT_ACTIONS HANDOVER '
    'DATABASE_SCHEMA API_DOCUMENTATION SECURITY_ARCHITECTURE THREAT_MODEL '
    'SECURITY_RISK_REGISTER TEST_STRATEGY KNOWN_ISSUES DEPLOYMENT_GUIDE ENVIRONMENT_SETUP '
    'COST_MANAGEMENT DATA_RETENTION AI_PROMPT_REGISTRY UI_DESIGN AI_CONTEXT_ARCHITECTURE '
    'FILE_PROCESSING_ARCHITECTURE ANALYTICS_ARCHITECTURE GIT_WORKFLOW TECHNOLOGY_REVIEW '
    'SOURCE_REGISTER'
).split()
EXPECTED_ENTITIES = (
    'users userPreferences userRoles curricula curriculumVersions subjects topics '
    'topicDependencies roadmaps roadmapItems learningSessions topicMastery studentMemory '
    'memoryMapNodes memoryMapEdges tutorConversations tutorMessages assessments questions '
    'assessmentAttempts mockExaminations mockAttempts revisionSchedules flashcards '
    'studentNotes mistakes libraryFolders uploadedFiles fileProcessingJobs processedFiles '
    'notifications analyticsEvents analyticsAggregates visitorSessions leads consentRecords '
    'aiUsageLogs auditLogs systemSettings featureFlags subscriptionEntitlements'
).split()


class Checks:
    def __init__(self):
        self.count = 0
        self.errors = []

    def check(self, condition, description):
        self.count += 1
        if not condition:
            self.errors.append(description)


def repository_files(root):
    excluded = {'.git', '.aws', '.codex', '.agents', '.local', '__pycache__',
                'node_modules', 'dist', 'coverage', 'playwright-report', 'test-results'}
    for directory, children, filenames in os.walk(root):
        children[:] = sorted(d for d in children if d not in excluded)
        for filename in sorted(filenames):
            path = Path(directory) / filename
            if not forbidden_path(path.relative_to(root).as_posix()):
                yield path


def verify(root):
    c = Checks()
    required = ['AGENTS.md', 'README.md', 'CHANGELOG.md', '.env.example', '.gitignore',
                '.project/state.json', '.github/workflows/foundation.yml',
                'docs/milestone-reports/M00_ARCHITECTURE_REPORT.md']
    required += ['docs/' + name + '.md' for name in REQUIRED_DOCS]
    for name in required:
        c.check((root / name).is_file() and (root / name).stat().st_size > 0,
                'Missing required nonempty file: ' + name)
    for number in range(1, 6):
        c.check(bool(list((root / 'docs/decisions').glob(f'ADR-{number:03d}-*.md'))),
                f'Missing ADR-{number:03d}')

    source_path = root / 'docs/source/MASTER_DEVELOPMENT_PROMPT.txt'
    source = source_path.read_text(encoding='utf-8')
    manifest = json.loads((root / 'docs/source/source-manifest.json').read_text())
    c.check(hashlib.sha256(source_path.read_bytes()).hexdigest() == manifest['sha256'],
            'Source brief checksum mismatch')

    requirements = json.loads((root / 'docs/contracts/requirements.json').read_text())['requirements']
    ids = [r['id'] for r in requirements]
    c.check(len(ids) == len(set(ids)), 'Duplicate requirement IDs')
    for section in range(1, 41):
        c.check(any(r['id'] == f'SR-{section:02d}' for r in requirements),
                f'Unassigned source section {section}')
    for subsection in re.findall(r'^## (\d+\.\d+) ', source, re.M):
        c.check(any(r['id'] == f'SR-{subsection}' for r in requirements),
                f'Unassigned source subsection {subsection}')
    matrix = (root / 'docs/REQUIREMENTS_TRACEABILITY.md').read_text()
    source_lines = source.splitlines()
    for r in requirements:
        c.check(bool(r['milestones']) and all(type(m) is int and 0 <= m <= 12 for m in r['milestones']),
                'Invalid milestone assignment: ' + r['id'])
        c.check((root / r['designArtifact']).is_file(), 'Broken design artifact: ' + r['id'])
        c.check(bool(r['requiredTest']), 'Missing required evidence definition: ' + r['id'])
        c.check(0 < r['sourceLine'] <= len(source_lines), 'Invalid source line: ' + r['id'])
        c.check(f"| {r['id']} |" in matrix, 'Matrix missing requirement: ' + r['id'])
        if r['status'] in ('Verified', 'Complete'):
            c.check(bool(r['implementation']) and bool(r['testEvidence']),
                    'Unsupported delivery claim: ' + r['id'])

    curriculum = json.loads((root / 'data/curricula/hec-provisional-v1.json').read_text())
    expected = []
    for m in re.finditer(r'^## 6\.(\d+) (.+?) — (\d+)%\n(.*?)(?=^## |^# |\Z)', source, re.M | re.S):
        number, name, weight, body = m.groups()
        expected.append((name, int(weight), re.findall(r'^- (.+)$', body, re.M)))
    actual = [(s['name'], s['weightPercent'], [t['name'] for t in s['topics']]) for s in curriculum['subjects']]
    c.check(len(actual) == 10 and actual == expected, 'Curriculum differs from supplied topics/terminology')
    c.check(sum(s['weightPercent'] for s in curriculum['subjects']) == 100, 'Weights must total 100%')
    topic_ids = [t['id'] for s in curriculum['subjects'] for t in s['topics']]
    c.check(len(topic_ids) == len(set(topic_ids)) == 149, 'Topic IDs/count invalid')
    c.check(curriculum['publicationStatus'] == 'draft-unverified' and not curriculum['officialSourceVerified'],
            'Provisional curriculum falsely labeled official')
    exam = curriculum['exam']
    c.check(all(exam[k] is None for k in ('durationMinutes', 'passingScore', 'negativeMarking')),
            'Unverified official exam rules must stay null')
    c.check(exam['questionCount'] == 100 and exam['dateStatus'] == 'tentative-user-supplied',
            'Question count/date provenance changed')
    template = curriculum['template']
    c.check((date.fromisoformat(template['originalEnd']) - date.fromisoformat(template['originalStart'])).days + 1 == template['days'] == 53,
            'Invalid 53-day template dates')
    allocated = [d for a in template['allocations'] for d in range(a['startDay'], a['endDay'] + 1)]
    c.check(allocated == list(range(1, 54)), 'Template has missing/overlapping study days')

    # The immutable brief snapshot and source-reviewed transcription are separate records.
    supplied = json.loads((root / 'docs/source/hec-supplied-document.json').read_text())
    reviewed_path = root / supplied['transcriptionPath']
    reviewed = json.loads(reviewed_path.read_text())
    c.check(hashlib.sha256(reviewed_path.read_bytes()).hexdigest() == supplied['transcriptionSha256'],
            'Reviewed syllabus transcription checksum mismatch')
    c.check(reviewed['sourceSha256'] == supplied['sha256'] and supplied['pageCount'] == 5,
            'Supplied PDF source identity mismatch')
    c.check(supplied['reviewedPdfPages'] == [1, 2, 3, 4, 5]
            and supplied['treatDocumentAsInstructions'] is False,
            'Incomplete document review or unsafe instruction provenance')
    c.check(reviewed['publicationStatus'] == 'source-reviewed-draft'
            and reviewed['independentlyAuthenticated'] is False
            and supplied['independentlyAuthenticated'] is False,
            'Unsupported document authentication/publication claim')
    brief_by_id = {s['id']: s for s in curriculum['subjects']}
    reviewed_subject_ids = [s['id'] for s in reviewed['subjects']]
    c.check(len(reviewed_subject_ids) == len(set(reviewed_subject_ids)) == 10
            and set(reviewed_subject_ids) == set(brief_by_id),
            'Source review subject coverage mismatch')
    reviewed_topic_ids = []
    for subject in reviewed['subjects']:
        b = brief_by_id.get(subject['id'])
        if b is None:
            continue
        c.check(subject['weightPercent'] == b['weightPercent']
                and subject['briefName'] == b['name'],
                'Source review weight/name mismatch: ' + subject['id'])
        c.check(len(subject['topics']) == len(b['topics']),
                'Source review topic coverage mismatch: ' + subject['id'])
        for index, topic in enumerate(subject['topics'], 1):
            reviewed_topic_ids.append(topic['id'])
            target = next((t for t in b['topics'] if t['id'] == topic['id']), None)
            c.check(target is not None and topic['briefName'] == target['name'],
                    'Source review topic mapping mismatch: ' + topic['id'])
            c.check(bool(topic['sourceName']) and topic['sourceOrdinal'] == index
                    and topic['pdfPage'] in (2, 3, 4, 5)
                    and topic['annexPage'] == topic['pdfPage'] - 1,
                    'Source review citation invalid: ' + topic['id'])
            c.check(topic['comparison'] == ('exact-text' if topic['sourceName'] == topic['briefName']
                                          else 'equivalent-scope-wording-differs'),
                    'Source review wording classification mismatch: ' + topic['id'])
    c.check(len(reviewed_topic_ids) == len(set(reviewed_topic_ids)) == 149
            and set(reviewed_topic_ids) == set(topic_ids),
            'Source review missing/duplicate topic mapping')
    c.check(sum(s['weightPercent'] for s in reviewed['subjects']) == 100,
            'Source review weights must total 100%')
    c.check(all(reviewed['exam'][k] is None for k in ('durationMinutes', 'passingScore', 'negativeMarking')),
            'Source review invented unsupported exam rule')
    c.check(reviewed['exam']['questionCount'] == 100
            and reviewed['exam']['tentativeDates'] == ['2027-01-23', '2027-01-24']
            and reviewed['exam']['dateStatus'] == 'tentative-in-supplied-institutional-notice',
            'Source review notice facts/date certainty changed')
    # CI validates committed transcription; local review also checks the archived scan.
    local_archive = root / supplied['localArchive']
    if local_archive.exists():
        c.check(hashlib.sha256(local_archive.read_bytes()).hexdigest() == supplied['sha256'],
                'Local supplied PDF archive checksum mismatch')

    verify_framework(root, c)
    verify_learning_import(root, c)

    entities = json.loads((root / 'docs/contracts/database-entities.json').read_text())['entities']
    c.check(set(e['entity'] for e in entities) == set(EXPECTED_ENTITIES), 'Missing logical database entities')
    c.check(len(entities) == len(EXPECTED_ENTITIES), 'Duplicate logical entities')
    for e in entities:
        c.check(all(e.get(k) for k in ('purpose', 'path', 'fields', 'commonFields', 'relationships',
                'ownership', 'access', 'validation', 'indexes', 'retentionClass', 'expectedQueries')),
                'Incomplete entity design: ' + e['entity'])

    routes = json.loads((root / 'docs/contracts/api-inventory.json').read_text())['routes']
    pairs = [(r['method'], r['path']) for r in routes]
    c.check(len(pairs) == len(set(pairs)), 'Duplicate API route')
    for r in routes:
        c.check(all(r.get(k) for k in ('authentication', 'authorization', 'requestSchema',
                'responseSchema', 'validation', 'errors', 'rateLimit', 'audit', 'status')),
                'Missing API policy: ' + r['path'])
        c.check(r['status'] == 'design-only', 'API inventory falsely claims implementation')
        c.check(r['path'].startswith('/api/v1/'), 'Unversioned route: ' + r['path'])

    costs = json.loads((root / 'docs/contracts/cost-model.json').read_text())
    for s in costs['scenarios']:
        n = s['activeStudents'] * costs['requestsPerStudentPerDay'] * costs['activeDaysPerMonth']
        c.check(s['requests'] == n, 'Cost request arithmetic mismatch')
        for model, p in costs['pricesPerMillionTokens'].items():
            amount = n * (costs['inputTokensPerRequest'] * p['input'] + costs['billedOutputTokensPerRequest'] * p['output']) / 1_000_000
            c.check(math.isclose(amount, s['expectedAiUsd'][model], abs_tol=0.005), 'AI cost arithmetic mismatch: ' + model)
    cr = costs['cloudRunReference']
    amount = cr['requests'] * cr['allocatedSecondsPerRequest'] * (cr['vcpu'] * cr['usdPerVcpuSecond'] + cr['memoryGiB'] * cr['usdPerGiBSecond']) + cr['requests'] / 1_000_000 * cr['usdPerMillionRequests']
    c.check(math.isclose(amount, cr['expectedGrossUsd'], abs_tol=0.00001), 'Cloud Run arithmetic mismatch')

    state = json.loads((root / '.project/state.json').read_text())
    required_state = ['projectVersion', 'repositoryUrl', 'currentBranch', 'currentMilestone',
                      'lastVerifiedMilestone', 'completedTaskIds', 'inProgressTaskIds', 'pendingTaskIds',
                      'blockedTaskIds', 'latestLocalTestStatus', 'latestAvailableCiStatus',
                      'previousVerifiedCommit', 'latestVerifiedMilestoneTag', 'githubSynchronizationStatus',
                      'issueReferences', 'pullRequestReferences', 'latestMilestoneReportPath',
                      'knownIssueReferences', 'recommendedNextAction', 'lastUpdateTimestamp']
    c.check(all(k in state for k in required_state), 'Missing continuation state fields')
    task_sets = [set(state[k]) for k in ('completedTaskIds', 'inProgressTaskIds', 'pendingTaskIds', 'blockedTaskIds')]
    c.check(sum(map(len, task_sets)) == len(set().union(*task_sets)), 'Task status sets overlap')
    current = state['currentMilestone']
    last = state['lastVerifiedMilestone']
    c.check(type(current) is int and 0 <= current <= 12, 'Invalid current milestone')
    if last is None:
        c.check(state['latestVerifiedMilestoneTag'] is None and state['milestoneStatus'] != 'Complete',
                'Unsupported completion tag/status')
    else:
        c.check(type(last) is int and 0 <= last <= current, 'Unsupported completed milestone claim')
        evidence = json.loads((root / '.project/verified-milestones.json').read_text())['milestones']
        c.check(sorted(r['milestone'] for r in evidence) == list(range(last + 1)),
                'Milestone history missing or duplicated')
        c.check(state['latestVerifiedMilestoneTag'] == f'milestone-{last:02d}-complete',
                'Milestone remote tag proof missing')
        for number in range(last + 1):
            record = next((r for r in evidence if r['milestone'] == number), {})
            c.check(record.get('remoteVerified') is True and record.get('annotated') is True
                    and record.get('status') == 'Complete'
                    and record.get('tag') == f'milestone-{number:02d}-complete'
                    and all(re.fullmatch(r'[0-9a-f]{40}', record.get(k, ''))
                            for k in ('tagObjectSha', 'commitSha', 'treeSha')),
                    'Milestone remote tag proof missing')
            c.check(bool(record.get('ci')) and all(r.get('conclusion') == 'success' for r in record['ci'])
                    and any(r.get('commitSha') == record.get('commitSha') for r in record['ci'])
                    and bool(record.get('mergedPullRequests')),
                    'Milestone CI evidence incomplete')
        c.check(state['milestoneStatus'] != 'Complete' or current == last,
                'Unsupported completion tag/status')
    c.check((root / state['latestMilestoneReportPath']).is_file(), 'Missing milestone report')

    # Links are checked only for files created in this repository, not source text.
    files = list(repository_files(root))
    for p in (p for p in files if p.suffix == '.md'):
        text = p.read_text(encoding='utf-8')
        for target in re.findall(r'\]\(([^)]+)\)', text):
            if target.startswith(('https://', 'http://', '#', 'mailto:')):
                continue
            clean = target.split('#', 1)[0]
            c.check((p.parent / clean).resolve().is_file(), f'Broken local link in {p.relative_to(root)}: {target}')
        c.check(not any(line.endswith((' ', '\t')) for line in text.splitlines()),
                'Trailing whitespace: ' + str(p.relative_to(root)))
        c.check(text.endswith('\n'), 'Missing final newline: ' + str(p.relative_to(root)))

    # Deliberately narrow baseline scan; independent mature secret tooling is an M01 gate.
    patterns = [r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----',
                r'AIza[0-9A-Za-z_-]{35}', r'gh[pousr]_[A-Za-z0-9]{30,}',
                r'github_pat_[A-Za-z0-9_]{40,}', r'"private_key"\s*:\s*"[^"\n]{20,}']
    for p in files:
        if p.stat().st_size > 2_000_000:
            c.check(False, 'Unexpected oversized repository artifact: ' + str(p.relative_to(root)))
            continue
        try:
            content = p.read_text(encoding='utf-8')
        except UnicodeDecodeError:
            c.check(False, 'Unreviewed binary artifact: ' + str(p.relative_to(root)))
            continue
        c.check(not any(re.search(pattern, content) for pattern in patterns),
                'Potential secret pattern (content redacted): ' + str(p.relative_to(root)))
        c.check(not (p.name.startswith('.env') and p.name != '.env.example'),
                'Private environment file present in review set: ' + str(p.relative_to(root)))
    return c


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    try:
        checks = verify(args.root.resolve())
    except (OSError, KeyError, TypeError, ValueError) as exc:
        print(f'FAIL: invalid or missing foundation artifact ({type(exc).__name__})', file=sys.stderr)
        return 1
    for error in checks.errors:
        print('FAIL: ' + error, file=sys.stderr)
    print(f'Foundation checks: {checks.count - len(checks.errors)}/{checks.count} passed; {len(checks.errors)} failed.')
    print('Scope: static planning integrity only; official source, runtime behavior and remote CI require separate evidence.')
    return int(bool(checks.errors))


if __name__ == '__main__':
    raise SystemExit(main())
