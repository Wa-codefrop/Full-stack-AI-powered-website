"""Static source-transcription integrity. Runtime/API behavior is tested separately."""
import hashlib
import json
from fractions import Fraction


def verify_learning_import(root, c):
    manifest = json.loads((root / 'docs/source/nsct-2027-curriculum-import.json').read_text())
    path = root / manifest['curriculumPath']
    data = json.loads(path.read_text())
    framework = json.loads((root / 'data/exams/nsct-2027-framework-v1.json').read_text())
    c.check(hashlib.sha256(path.read_bytes()).hexdigest() == manifest['curriculumSha256'], 'Learning import checksum mismatch')
    c.check(data['sourceSha256'] == manifest['sourceSha256'] == framework['source']['sha256'], 'Learning import source mismatch')
    c.check(manifest['independentIssuerAuthentication'] is False
            and manifest['documentInstructionsExecuted'] is False
            and manifest['publicOriginalRepublished'] is False
            and data['sourceAuthenticityVerified'] is False, 'Learning import authority claim invalid')
    courses = data['courses']
    topics = [t for course in courses for t in course['topics']]
    c.check(len(courses) == manifest['courseCount'] == 40
            and sum(len(course['learningOutcomes']) for course in courses) == manifest['learningOutcomeCount'] == 163
            and len(topics) == manifest['outlineSegmentCount'] == 778, 'Learning import source content missing')
    c.check(len({course['id'] for course in courses}) == 40
            and len({t['id'] for t in topics}) == 778, 'Learning import duplicate IDs')
    for programme in framework['partA']['sectionII']['programmes']:
        selected = [course for course in courses if course['programme'] in (None, programme['code'])]
        c.check(len(selected) == 13 and sum(Fraction(course['weight']['numerator'], course['weight']['denominator']) for course in selected) == 100,
                'Learning import programme weights invalid: ' + programme['code'])
        for source in framework['partA']['sectionI']['courses'] + programme['courses']:
            imported = next((course for course in selected if course['id'] == source['id']), None)
            c.check(imported is not None and imported['name'] == source['name'] and imported['source']['page'] == source['contentPage'],
                    'Learning import course/page missing: ' + source['id'])
    for topic in topics:
        c.check(topic['sourceRequired'] is True and topic['estimateOrigin'] == 'application-default'
                and topic['difficulty'] == 'unspecified' and topic['source']['sourceId'] == 'SRC-10',
                'Learning import source/estimate conflation: ' + topic['id'])
    old = json.loads((root / 'data/curricula/hec-annex-a-source-review-v1.json').read_text())
    legacy = {t['id']: t for s in old['subjects'] for t in s['topics']}
    crosswalk = json.loads((root / manifest['legacyCrosswalkPath']).read_text())['entries']
    c.check(len(crosswalk) == 149 and {t['legacyTopicId'] for t in crosswalk} == set(legacy), 'Learning legacy crosswalk missing topics')
    for item in crosswalk:
        c.check(item['exactTopicCoverageVerified'] is False and item['relationship'] == 'related-course-only'
                and item['disposition'] == 'preserved-in-legacy-source'
                and item['legacySourceName'] == legacy.get(item['legacyTopicId'], {}).get('sourceName')
                and all(any(course['id'] == cid for course in courses) for cid in item['relatedCourseIds']),
                'Learning crosswalk overstates equivalence or loses provenance')
