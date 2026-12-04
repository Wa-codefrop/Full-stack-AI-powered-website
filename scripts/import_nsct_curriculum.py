#!/usr/bin/env python3
"""Rebuild the curriculum from local pdftotext -layout output; never run a PDF converter in the API.

Usage: python3 scripts/import_nsct_curriculum.py /tmp/competencyprep-nsct-framework.txt
The original PDF is ignored; exact lost-glyph corrections are reviewed against rendered pages.
"""
import json
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def compact(s):
    return ' '.join(s.split())


def segments(s):
    # Preserve lists inside parentheses and every source phrase; do not infer new topics.
    level, start, result = 0, 0, []
    for i, char in enumerate(s):
        if char == '(':
            level += 1
        elif char == ')':
            level = max(0, level - 1)
        elif char in ',;' and not level:
            if s[start:i].strip():
                result.append(s[start:i].strip())
            start = i + 1
    if s[start:].strip():
        result.append(s[start:].strip())
    return result


def main(path):
    manifest = json.loads((ROOT / 'docs/source/nsct-2027-curriculum-import.json').read_text())
    assert hashlib.sha256(Path(path).read_bytes()).hexdigest() == manifest['extractedTextSha256'], 'Text extraction differs; review the source before importing.'
    archive = ROOT / '.local/sources/nsct-2027-framework-design-specification.pdf'
    assert hashlib.sha256(archive.read_bytes()).hexdigest() == manifest['sourceSha256'], 'Source archive differs.'
    pages = Path(path).read_text().split('\f')
    framework = json.loads((ROOT / 'data/exams/nsct-2027-framework-v1.json').read_text())
    courses = [(c, None) for c in framework['partA']['sectionI']['courses']]
    courses += [(c, p['code']) for p in framework['partA']['sectionII']['programmes'] for c in p['courses']]
    corrections = json.loads((ROOT / 'data/curricula/nsct-2027-extraction-corrections.json').read_text())
    imported = []
    for entry, programme in courses:
        page = entry['contentPage']
        raw = pages[page - 1]
        header, body = raw.split('COURSE CONTENT (OUTLINE)')
        outline = compact(re.sub(r'\s+Page \d+\s*$', '', body))
        fix = corrections.get(str(page), {})
        for before, after in fix.get('outlineReplacements', []):
            assert before in outline, (page, before)
            outline = outline.replace(before, after, 1)
        outcomes = []
        for block in re.split(r'(?=CLO-\d+)', header)[1:]:
            match = re.match(r'(CLO-\d+)\s*', block)
            cells = re.split(r'\s{2,}', block[match.end():].strip())
            taxonomy = next((s.strip() for s in cells if re.fullmatch(r'[CAP]\d+\s*\(.+\)|-', s.strip())), None)
            values = [s.strip() for s in cells if s.strip() != taxonomy]
            text = compact(' '.join(values))
            if match[1] in fix.get('outcomes', {}):
                text = fix['outcomes'][match[1]]
            outcomes.append({'id': match[1], 'text': text, 'taxonomy': None if taxonomy == '-' else taxonomy})
        prereq = compact(re.search(r'Pre-requisites:\s*(.*?)\s+COURSE LEARNING OUTCOMES', header, re.S)[1])
        prerequisites = []
        external = []
        if prereq not in ['None', 'Not specified in curriculum', 'Not specified in HEC 2023 curriculum']:
            for p in prereq.split(','):
                p = p.strip()
                aliases = {'Artificial Neural Networks & Deep Learning': 'Artificial Neural Networks & Deep Learning'}
                target = next((c['id'] for c, _ in courses if c['name'] == aliases.get(p, p)), None)
                (prerequisites if target else external).append(target or p)
        source = {
            'sourceId': 'SRC-10', 'page': page,
            'provenance': ('framework-hec' if not programme or entry['contentSource'] == 'HEC curriculum'
                           else 'framework-best-practice' if entry['contentSource'].startswith('Best practice')
                           else 'framework-unspecified'),
        }
        cid = entry['id']
        topics = [{'id': f'{cid}-t{i:03}', 'name': name, 'sourceRequired': True, 'source': source,
                   'prerequisiteTopicIds': [], 'difficulty': 'unspecified', 'estimatedMinutes': 30,
                   'estimateOrigin': 'application-default', 'subtopics': []}
                  for i, name in enumerate(segments(outline), 1)]
        imported.append({
            'id': cid, 'name': entry['name'], 'section': 'domain' if programme else 'core',
            'programme': programme, 'weight': {'numerator': 25 if programme else 15, 'denominator': 3 if programme else 2},
            'source': source, 'creditHoursText': compact(re.search(r'Credit Hours:\s*(.*?)\s+Pre-requisites:', header, re.S)[1]),
            'prerequisiteText': prereq, 'prerequisiteCourseIds': prerequisites,
            'externalPrerequisites': external, 'learningOutcomes': outcomes,
            'outline': outline, 'topics': topics,
        })
    output = {
        'id': 'nsct-2027', 'version': 'curriculum-v1', 'title': 'NSCT 2027 course outlines',
        'status': 'published', 'sourceAuthenticityVerified': False,
        'sourceSha256': framework['source']['sha256'],
        'estimateNotice': 'Study estimates (30 minutes per outline segment) are adjustable application defaults, not official teaching hours or guaranteed preparation time. Source taxonomy and wording are retained, including inconsistencies. External prerequisites require learner review.',
        'courses': imported,
    }
    target = ROOT / 'data/curricula/nsct-2027-curriculum-v1.json'
    serialized = json.dumps(output, indent=2, ensure_ascii=False) + '\n'
    assert not target.exists() or target.read_text() == serialized, 'Published content differs; create a new version.'
    target.write_text(serialized)
    print(f'Imported {len(imported)} courses, {sum(len(c["learningOutcomes"]) for c in imported)} CLOs and {sum(len(c["topics"]) for c in imported)} outline segments.')


if __name__ == '__main__':
    main(sys.argv[1])
