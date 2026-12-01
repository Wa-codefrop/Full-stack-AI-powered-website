#!/usr/bin/env python3
"""Validate planning artifacts. This does not verify application or cloud behavior."""
import argparse
import hashlib
import json
import math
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
    c.check(state['currentMilestone'] == 0 and state['lastVerifiedMilestone'] is None,
            'Unsupported completed milestone claim')
    c.check(state['latestVerifiedMilestoneTag'] is None and state['milestoneStatus'] != 'Complete',
            'Unsupported completion tag/status')
    c.check((root / state['latestMilestoneReportPath']).is_file(), 'Missing milestone report')

    # Links are checked only for files created in this repository, not source text.
    for p in sorted(root.glob('**/*.md')):
        if any(x in p.parts for x in ('.git', 'node_modules')):
            continue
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
    for p in root.rglob('*'):
        if not p.is_file() or any(x in p.relative_to(root).parts for x in ('.git', '.aws', '.codex', '.agents', '__pycache__', 'node_modules')):
            continue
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
