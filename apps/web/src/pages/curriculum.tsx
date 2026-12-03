import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { curriculumSchema, type Curriculum } from '@competencyprep/contracts';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { Button } from '../components/ui/button';
import { usePreferences } from './learning-preferences';

export function useCurriculum() {
  const { user } = useSession();
  return useQuery({
    queryKey: ['curriculum', user?.uid, 'nsct-2027', 'curriculum-v1'],
    queryFn: async () =>
      curriculumSchema.parse(await api<Curriculum>('/curricula/nsct-2027/versions/curriculum-v1')),
  });
}
export function CurriculumPage() {
  const [chosenProgramme, setProgramme] = useState(''),
    [search, setSearch] = useState('');
  const query = useCurriculum();
  const preferences = usePreferences();
  const programme = chosenProgramme || preferences.data?.preferences.programme || 'CS';
  if (query.isPending) return <p role="status">Loading the curriculum…</p>;
  if (query.isError)
    return (
      <p role="alert">
        Could not load the curriculum.{' '}
        <Button
          onClick={() => {
            void query.refetch();
          }}
        >
          Try again
        </Button>
      </p>
    );
  const curriculum = query.data;
  const relevant = curriculum.courses.filter((c) => !c.programme || c.programme === programme);
  const courses = relevant.filter((c) =>
    `${c.name} ${c.outline}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <p className="eyebrow">YOUR SOURCE FOR STUDY</p>
      <h1>Curriculum library</h1>
      <p className="page-intro">
        Ten common core courses and three domain courses for each NSCT programme.
      </p>
      <div className="card preferences-grid">
        <label>
          Programme
          <select value={programme} onChange={(e) => setProgramme(e.target.value)}>
            {['CS', 'SE', 'AI', 'DS', 'CY', 'BI', 'ISY', 'MG', 'IT', 'CE'].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          Search course content
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
      </div>
      <p className="notice">{curriculum.estimateNotice}</p>
      <p className="muted">
        Version {curriculum.version}. Source: supplied NSCT 2027 framework; independent issuance
        authenticity is unverified. Topic segments retain the outline’s wording; their grouping is
        for study planning.
      </p>
      <p role="status">
        {courses.length} of {relevant.length} courses shown ·{' '}
        {relevant.reduce((s, c) => s + c.topics.length, 0)} study segments in this programme.
      </p>
      {courses.map((c) => (
        <details className="card curriculum-course" key={c.id}>
          <summary>
            <strong>{c.name}</strong>
            <span>
              {c.section === 'core' ? 'Core · 7.5%' : 'Domain · 25/3%'} of Part A ·{' '}
              {c.topics.length} segments
            </span>
          </summary>
          <p className="field-hint">
            Framework p. {c.source.page} ·{' '}
            {c.source.provenance === 'framework-best-practice'
              ? 'Best practice (not in HEC 2023)'
              : c.source.provenance === 'framework-hec'
                ? 'Framework identifies HEC curriculum content'
                : 'Framework appendix; per-course HEC provenance not separately labelled'}
            .
          </p>
          <p>
            <strong>Prerequisites:</strong> {c.prerequisiteText}
          </p>
          {c.externalPrerequisites.length > 0 && (
            <p className="notice">
              Outside this exam’s selected course list: {c.externalPrerequisites.join(', ')}. Review
              these foundations when planning.
            </p>
          )}
          <h2>Learning outcomes</h2>
          <ul>
            {c.learningOutcomes.map((o) => (
              <li key={o.id}>
                {o.id}: {o.text} {o.taxonomy ? `(${o.taxonomy})` : '(Taxonomy not specified)'}
              </li>
            ))}
          </ul>
          <h2>Course content</h2>
          <ol>
            {c.topics.map((t) => (
              <li key={t.id}>{t.name}</li>
            ))}
          </ol>
        </details>
      ))}
    </>
  );
}
