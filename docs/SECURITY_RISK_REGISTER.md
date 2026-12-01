# Security and architecture risk register

| ID | Risk / impact | State and mitigation | Owner / gate |
|---|---|---|---|
| R-01 | Admin SDK bypasses rules; cross-user breach | Open design risk; all API repositories require uid scope and two-user tests | Engineering / M01+ |
| R-02 | Prompt injection and false learning content | Open; minimize context, no tools, schema/source checks, reported-content review | AI / M04,M07 |
| R-03 | Converter RCE, SSRF and resource exhaustion | Open; separate supervisor and network-denied sandbox; formats disabled until proven | Security / M07,M08 |
| R-04 | Public repository accidental secret/data commit | Open; ignore private files, staged scan, independent scanner at M01; no real student fixtures | Engineering / every commit |
| R-05 | Runaway AI/storage/egress costs | Open; quotas/reservations, max instances, kill switch; alerts are not spend caps | Operations / M04+ |
| R-06 | Firestore query cost/hot documents and 1 MiB limit | Open; bounded subcollections, pagination and sharded counters; performance test | Data / M02+ |
| R-07 | Source authenticity/amendments | Supplied-scan review resolved: 149 topics/all weights, notice date/CBT/100 MCQs/tentative dates cited; independent issuance authentication and later amendments not established | Product / source updates |
| R-08 | PDF-to-DOCX quality and licensing | Open; representative corpus and license decision before activation; keep original | Product/security / M08 |
| R-09 | Cloud Run alone does not prove converter egress isolation | Open; denied-egress configuration plus actual isolation tests required | Operations / M08 |
| R-10 | Branch policy, merge and milestone tag unverified | Foundation source/policy verified; both branches enforce foundation for everyone; protected integration and authenticated annotated-tag publication pending | Engineering/owner / M00 |
| R-11 | Data residency, minor-user policy and legal terms undecided | Open; region and provider data terms require review before student data | Owner / production |
| R-12 | Mastery/retention predictions mislead students | Open; versioned evidence formula, low-data state and estimated labels | Education / M03,M05 |

No runtime security assessment has occurred. No claim of security certification or
absence of exploitable vulnerabilities is supported at this planning stage.
