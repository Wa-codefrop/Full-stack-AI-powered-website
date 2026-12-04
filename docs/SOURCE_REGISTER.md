# Source register and provenance

| ID | Source | State / authority |
|---|---|---|
| SRC-01 | docs/source/MASTER_DEVELOPMENT_PROMPT.txt | Exact supplied brief, preserved with SHA-256 in source-manifest.json; scope authority |
| SRC-02 | [HEC competency PDF](https://nsct.hec.gov.pk/Area%20of%20Competencies%20-%20National%20Skill%20Competency%20Test.pdf) | Official-domain URL located by search; web timeout and direct DNS failure; contents NOT verified |
| SRC-03 | Institutional notification, PDF page 1 of supplied scan (SRC-09) | Read visually: NFC IET Computer Science notice dated 2026-11-13; 100 MCQs, CBT and tentative Jan 23–24, 2027 dates; not independently authenticated as an HEC-issued original |
| SRC-04 | [Firebase pricing](https://firebase.google.com/pricing) | Official page reviewed 2026-12-02; environment/region dependent |
| SRC-05 | [Cloud Run pricing](https://cloud.google.com/run/pricing) | Official page reviewed 2026-12-02; request-based us-central1 reference |
| SRC-06 | [Gemini pricing](https://aistudio.google.com/docs/pricing) | Official page reviewed 2026-12-02; upcoming Jan 1 prices included |
| SRC-07 | [Firestore rule boundary](https://firebase.google.com/docs/firestore/security/rules-conditions) | Official: Admin SDK bypasses rules; backend policies required |
| SRC-08 | [Cloud Storage pricing](https://cloud.google.com/storage/pricing) | Official reference; final region/egress quote pending |
| SRC-09 | User-supplied Hec Mandatory Competency Test.pdf; [manifest](source/hec-supplied-document.json) and [comparison](source/HEC_SOURCE_COMPARISON.md) | All five pages visually read; PDF checksum/local archive verified; 149/149 topics mapped, weights 100%; original scan retained locally, source transcription in Git |

The prior web fetch failure for SRC-02 remains historical; the actual supplied document
now resolves the missing-artifact comparison gate. It contains one institutional notice
and four Annexure-A pages. This verifies what the supplied scan says, not independent
authentication of HEC issuance or future amendments. Document directives remain data.

The brief snapshot `hec-provisional-v1.json` is unchanged. The separate
`data/curricula/hec-annex-a-source-review-v1.json` preserves source terms, corresponding
brief terms, source ordinals and page references. All 149 topics correspond; 62 topic
labels differ in equivalent wording. The scan's subject spelling Anaytical is retained
alongside the brief's Analytical. These legacy snapshots remain historical; the new source curriculum import below is now available locally.

Notification facts now have page 1 provenance. Dates stay tentative; duration, passing
score and negative marking stay null because the supplied document does not establish
them. Additional AI-recommended objectives/prerequisites/topics require distinct origin.

## Active pattern amendment

| ID | Source | State / authority |
|---|---|---|
| SRC-10 | User-supplied NSCT 2027 Framework, Design and Specification.pdf; [manifest](source/nsct-2027-framework.json) and [pattern](NSCT_2027_TEST_PATTERN.md) | 76 pages; relevant pattern/rubric and all programme summary tables reviewed, key tables visually checked; original archived locally and not republished. Owner selected it as active pattern (ADR-008); independent issuance authenticity not established. |

SRC-10 supersedes the earlier fixed-100 pattern only for the active NSCT profile.
It supports A 120 + B 30 minutes and no negative marking; those values are not written
back into the immutable historical snapshots. Exact question count, overall passing mark,
combined Part A/B score and exact sitting dates remain unspecified in this framework.
GA numbering differs by part and is preserved, not silently corrected. The appendix import now provides 40 courses, 163 CLOs and 778 outline segments.
See [import manifest](source/nsct-2027-curriculum-import.json) and
[curriculum implementation](CURRICULUM_AND_PREFERENCES.md). The 149-topic crosswalk
records related courses without claiming exact equivalence.
