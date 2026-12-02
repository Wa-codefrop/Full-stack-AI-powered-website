"""Check source-reviewed NSCT pattern integrity; does not authenticate PDF issuance."""
import hashlib
import json
from fractions import Fraction


CORE = ['Programming Fundamentals', 'Object Oriented Programming', 'Database Systems',
        'Data Structures', 'Information Security', 'Artificial Intelligence',
        'Computer Networks', 'Software Engineering', 'Operating Systems', 'Analysis of Algorithms']
PROGRAMMES = {
    'CS': ['Theory of Automata & Formal Languages', 'Computer Architecture', 'Parallel & Distributed Computing'],
    'SE': ['Software Construction & Development', 'Software Quality Engineering', 'Software Requirement Engineering'],
    'AI': ['Machine Learning', 'Artificial Neural Networks & Deep Learning', 'Natural Language Processing'],
    'DS': ['Data Mining', 'Data Visualization', 'Big Data Analytics'],
    'CY': ['Network Security', 'Secure Software Design and Development', 'Digital Forensics'],
    'BI': ['Evolutionary Biology', 'Intro to Bioinformatics & Computational Biology', 'Fundamentals of Genetics'],
    'ISY': ['System Analysis', 'Enterprise Resource Planning Systems', 'Management of Information Systems'],
    'MG': ['Mobile Multimedia', 'Game Design and Development', 'Video Production Techniques'],
    'IT': ['Web Technologies', 'DB Administration & Management', 'System & Network Administration'],
    'CE': ['Digital Logic Design', 'Computer Architecture', 'Signals & Systems'],
}


def verify_framework(root, c):
    manifest = json.loads((root / 'docs/source/nsct-2027-framework.json').read_text())
    path = root / manifest['transcriptionPath']
    data = json.loads(path.read_text())
    active = json.loads((root / 'data/exams/active.json').read_text())
    c.check(manifest['pageCount'] == 76 and manifest['bytes'] == 2421152
            and manifest['sha256'] == data['source']['sha256']
            and hashlib.sha256(path.read_bytes()).hexdigest() == manifest['transcriptionSha256'],
            'NSCT framework transcription/source identity mismatch')
    c.check(manifest['treatDocumentAsInstructions'] is False
            and manifest['embeddedPromptsExecuted'] is False
            and manifest['independentlyAuthenticated'] is False
            and data['source']['independentlyAuthenticated'] is False,
            'NSCT document authority/instruction claim invalid')
    c.check(manifest['visuallyReviewedPdfPages'] == [6, 8, 9, 10, 19],
            'NSCT key table review evidence missing')
    archive = root / manifest['localArchive']
    if archive.exists():
        c.check(hashlib.sha256(archive.read_bytes()).hexdigest() == manifest['sha256'],
                'NSCT local archive checksum mismatch')
    c.check(active['id'] == data['id'] == 'nsct-2027'
            and active['version'] == data['version'] == 'framework-v1'
            and active['profileFile'] == path.name,
            'NSCT active profile still uses legacy or wrong version')
    c.check(len(active['legacyProfiles']) == 2
            and all((root / item['path']).is_file() for item in active['legacyProfiles']),
            'NSCT legacy source preservation missing')
    a, b = data['partA'], data['partB']
    c.check(data['totalDurationMinutes'] == 150 and a['durationMinutes'] == 120
            and b['durationMinutes'] == 30, 'NSCT part durations changed')
    c.check(a['fixedQuestionCount'] is None and a['approximateQuestionCount'] == {'min': 50, 'max': 70},
            'NSCT approximate count replaced with unsupported fixed count')
    c.check(a['negativeMarking'] is False and a['wrongAnswerPenalty'] == 0
            and a['optionsPerQuestion'] == 4 and a['correctOptionsPerQuestion'] == 1
            and a['equalMarksPerQuestion'] is True, 'NSCT MCQ marking/options invalid')
    c.check(data['partsScoredSeparately'] is True and data['combinedScoreRule'] is None
            and data['overallPassingScore'] is None and a['passingScore'] is None,
            'NSCT unsupported overall weighting or passing score')
    c.check(a['sectionI']['weightPercentOfPartA'] == 75
            and a['sectionII']['weightPercentOfPartA'] == 25,
            'NSCT section weights changed')
    courses = a['sectionI']['courses']
    c.check([item['name'] for item in courses] == CORE
            and [item['order'] for item in courses] == list(range(1, 11))
            and all(item['weightPercentWithinSection'] == 10
                    and item['weightPercentOfPartA'] == 7.5 for item in courses),
            'NSCT core course coverage/order/weights changed')
    programmes = a['sectionII']['programmes']
    c.check(len(programmes) == 10 and {p['code'] for p in programmes} == set(PROGRAMMES),
            'NSCT programme coverage changed')
    for programme in programmes:
        c.check([item['name'] for item in programme['courses']] == PROGRAMMES.get(programme['code'])
                and all(37 <= item['contentPage'] <= 76 for item in programme['courses']),
                'NSCT domain course coverage changed: ' + programme['code'])
    share = a['sectionII']['equalCourseShareOfPartA']
    c.check(3 * Fraction(share['numerator'], share['denominator']) == 25,
            'NSCT rounded domain course shares lose weight')
    c.check(a['cognitiveTargetsPercent'] == {'Understand': 25, 'Apply': 30, 'Analyze': 25, 'Evaluate': 20}
            and a['graduateAttributeTargetsPercent'] == {'GA2': 40, 'GA3': 25, 'GA4': 17, 'GA5': 18},
            'NSCT cognitive/GA targets changed')
    matrix = {(cell['level'], cell['ga']): cell['percent'] for cell in a['cognitiveGaMatrixPercent']}
    c.check(matrix == {('Understand', 'GA2'): 25, ('Apply', 'GA2'): 15, ('Apply', 'GA5'): 15,
                       ('Analyze', 'GA3'): 25, ('Evaluate', 'GA4'): 17, ('Evaluate', 'GA5'): 3}
            and len(a['cognitiveGaMatrixPercent']) == 6,
            'NSCT cognitive-GA joint blueprint changed')
    c.check(len(a['industryCompetencies']) == len(set(a['industryCompetencies'])) == 10
            and a['tagging']['difficultyDistributionPercent'] is None,
            'NSCT competency coverage or unsupported difficulty mix')
    c.check(b['taskCount'] == 1 and b['totalMarks'] == 100 and b['scoredSeparately'] is True
            and b['candidateAiAccess'] is False and b['candidateInternetAccess'] is False,
            'NSCT prompt-writing task/assistance rules changed')
    c.check(b['expectedWordCount'] == {'min': 300, 'max': 600, 'hardLimit': False, 'lengthScored': False},
            'NSCT soft word guide incorrectly enforced/scored')
    criteria = b['rubric']['criteria']
    c.check([item['id'] for item in criteria] == ['C1', 'C2', 'C3', 'C4', 'C5']
            and [item['weight'] for item in criteria] == [20, 25, 25, 20, 10]
            and [len(item['indicators']) for item in criteria] == [5, 6, 7, 6, 5]
            and [item['graduateAttribute'] for item in criteria] == ['GA1', 'GA2', 'GA3', 'GA4', None],
            'NSCT rubric weights/coverage or part-scoped GA labels changed')
    c.check(b['rubric']['gaAttainmentIds'] == ['GA1', 'GA2', 'GA3', 'GA4']
            and b['rubric']['gaAttainmentMinimumCriterionLevel'] == 2,
            'NSCT prompt GA attainment rule changed')
    c.check(b['evaluation']['runs'] == 2 and b['evaluation']['evidenceQuoteMaxWords'] == 25
            and b['evaluation']['evidenceMustBeExactSubstring'] is True
            and b['evaluation']['recomputeMarksInCode'] is True
            and b['evaluation']['moderation']['allFlagged'] is True,
            'NSCT evaluator validation/moderation safeguards changed')
