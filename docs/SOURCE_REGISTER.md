# Source register and provenance

| ID | Source | State / authority |
|---|---|---|
| SRC-01 | docs/source/MASTER_DEVELOPMENT_PROMPT.txt | Exact supplied brief, preserved with SHA-256 in source-manifest.json; scope authority |
| SRC-02 | [HEC competency PDF](https://nsct.hec.gov.pk/Area%20of%20Competencies%20-%20National%20Skill%20Competency%20Test.pdf) | Official-domain URL located by search; web timeout and direct DNS failure; contents NOT verified |
| SRC-03 | Separate HEC notification for Jan 23–24, 2027 | Not supplied/retrieved; tentative dates only from SRC-01 |
| SRC-04 | [Firebase pricing](https://firebase.google.com/pricing) | Official page reviewed 2026-12-02; environment/region dependent |
| SRC-05 | [Cloud Run pricing](https://cloud.google.com/run/pricing) | Official page reviewed 2026-12-02; request-based us-central1 reference |
| SRC-06 | [Gemini pricing](https://aistudio.google.com/docs/pricing) | Official page reviewed 2026-12-02; upcoming Jan 1 prices included |
| SRC-07 | [Firestore rule boundary](https://firebase.google.com/docs/firestore/security/rules-conditions) | Official: Admin SDK bypasses rules; backend policies required |
| SRC-08 | [Cloud Storage pricing](https://cloud.google.com/storage/pricing) | Official reference; final region/egress quote pending |

data/curricula/hec-provisional-v1.json preserves every topic and original area name from
SRC-01. Additional generated prerequisites/objectives/durations must have different
provenance and cannot silently replace official wording. Curriculum publication remains
blocked pending source comparison; extracting the supplied brief is not official verification.
Record checksum, source revision, retrieval timestamp, subject/topic-by-topic comparison
and any differences once SRC-02/SRC-03 can be retrieved. Never invent policy from a
previous examination year. Keep duration/pass/negative marking null until established.
