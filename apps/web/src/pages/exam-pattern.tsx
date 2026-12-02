import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Clock3, FileText, GraduationCap } from 'lucide-react';
import { examFrameworkSchema, type ExamFramework } from '@competencyprep/contracts';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { Button } from '../components/ui/button';

export function ExamPattern() {
  const { user } = useSession();
  const [programme, setProgramme] = useState('');
  const query = useQuery({
    queryKey: ['exam-framework', user?.uid],
    queryFn: async () =>
      examFrameworkSchema.parse(await api<ExamFramework>('/exam-frameworks/active')),
  });
  if (query.isPending) return <p role="status">Loading the exam framework…</p>;
  if (query.isError)
    return (
      <p role="alert">
        The framework could not be loaded.{' '}
        <Button
          variant="ghost"
          onClick={() => {
            void query.refetch();
          }}
        >
          Try again
        </Button>
      </p>
    );
  const framework = query.data;
  const selected = framework.partA.sectionII.programmes.find((p) => p.code === programme);
  return (
    <>
      <p className="eyebrow">KNOW WHAT TO PREPARE FOR</p>
      <h1>NSCT 2027 test pattern</h1>
      <p className="page-intro">A reference to the supplied framework, design and specification.</p>
      <div className="pattern-summary">
        <section className="card">
          <Clock3 aria-hidden="true" />
          <h2>2 hours 30 minutes</h2>
          <p>One sitting, two separately scored parts.</p>
        </section>
        <section className="card">
          <GraduationCap aria-hidden="true" />
          <h2>Part A · 120 minutes</h2>
          <p>
            Approximately 50–70 MCQs. Four options, one best answer. Equal marks; no negative
            marking.
          </p>
        </section>
        <section className="card">
          <FileText aria-hidden="true" />
          <h2>Part B · 30 minutes</h2>
          <p>
            One prompt-writing task. Your prompt is assessed, rather than an AI-generated answer.
          </p>
        </section>
      </div>
      <p className="notice pattern-notice">
        This framework replaces the earlier 100-MCQ pattern for current planning. It does not set a
        fixed MCQ count, an overall passing score or a combined Part A/Part B weighting.
      </p>
      <div className="pattern-columns">
        <section className="card">
          <h2>Section I · Computing Core</h2>
          <p>
            <strong>75% of Part A.</strong> The same ten courses for every programme; each is 10% of
            this section (7.5% of Part A).
          </p>
          <ol className="pattern-course-list" aria-label="Computing Core courses">
            {framework.partA.sectionI.courses.map((c) => (
              <li key={c.id}>{c.name}</li>
            ))}
          </ol>
          <p className="field-hint">Framework p. 8, Table 3.1.</p>
        </section>
        <section className="card">
          <h2>Section II · Domain Core</h2>
          <p>
            <strong>25% of Part A.</strong> Three courses for your BS programme, with equal shares:
            one third of this section each (approximately 8.33% of Part A).
          </p>
          <label htmlFor="programme-reference">Explore programme courses</label>
          <select
            id="programme-reference"
            value={programme}
            onChange={(event) => setProgramme(event.target.value)}
          >
            <option value="">Choose a programme</option>
            {framework.partA.sectionII.programmes.map((p) => (
              <option key={p.code} value={p.code}>
                {p.name} ({p.code})
              </option>
            ))}
          </select>
          {selected ? (
            <>
              <ol className="pattern-course-list" aria-label={`${selected.code} domain courses`}>
                {selected.courses.map((c) => (
                  <li key={c.id}>{c.name}</li>
                ))}
              </ol>
              <p className="field-hint">
                Appendix {String(selected.appendix)}, p. {selected.summaryPage}.
              </p>
            </>
          ) : (
            <p className="muted">Select a programme to see its three domain courses.</p>
          )}
          <p className="quiet-note">
            For the real test, the programme is fixed at registration and confirmed by the
            university. This is a course-list reference.
          </p>
        </section>
      </div>
      <section className="card pattern-section">
        <h2>How Part A questions are balanced</h2>
        <div className="pattern-targets">
          {Object.entries(framework.partA.cognitiveTargetsPercent).map(([label, share]) => (
            <div key={label}>
              <strong>{share}%</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
        <p className="muted">
          Approximate cognitive targets across both MCQ sections. Each item also carries a course,
          one graduate attribute (GA2–GA5), and one industry-competency tag.
        </p>
        <p className="field-hint">
          Framework pp. 9–12. Exact counts must account for rounding when assembling a paper.
        </p>
      </section>
      <section className="card pattern-section">
        <h2>Part B · Prompt-writing rubric</h2>
        <p>
          Write in English, in plain text, without internet or AI assistance during the task. The
          expected 300–600 words are a soft guide; length itself is not scored.
        </p>
        <div className="pattern-table-wrap">
          <table>
            <caption>100 marks, recorded separately from Part A</caption>
            <thead>
              <tr>
                <th>Criterion</th>
                <th>Attribute in Part B</th>
                <th>Marks</th>
              </tr>
            </thead>
            <tbody>
              {framework.partB.rubric.criteria.map((c) => (
                <tr key={c.id}>
                  <td>
                    {c.id} · {c.name}
                  </td>
                  <td>{c.graduateAttribute ?? 'Cross-cutting'}</td>
                  <td>{c.weight}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">
          Each criterion has levels 0–4. Marks = criterion weight × level ÷ 4. Source result bands:
          Distinguished 80–100, Proficient 65–79, Competent 50–64, Not yet competent 0–49. These are
          Part B bands, not an overall national pass rule.
        </p>
        <p className="quiet-note">
          The framework uses different GA numbering in Part A and Part B. Their source labels are
          retained separately. Evaluation includes two rubric runs and human moderation; a live
          practice grader is not provided by this reference page.
        </p>
      </section>
      <p className="muted pattern-section">
        Based on the owner-supplied 76-page NSCT framework. Source tables and key rules were
        reviewed; independent issuance authenticity is not established. The sample scenario is
        illustrative, and the framework does not confirm the earlier tentative January 23–24 dates.
      </p>
    </>
  );
}
