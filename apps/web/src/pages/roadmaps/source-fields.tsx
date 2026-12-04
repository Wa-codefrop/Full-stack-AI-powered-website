import type { SourceFieldsProps } from './form-types';

export function SourceFields({ input, field, courses, external, toggle }: SourceFieldsProps) {
  if (!courses.length) return null;
  return (
    <section className="card">
      <h2>Subject priorities and source coverage</h2>
      <p>
        Weak subjects receive 50% more estimated time. Strong subjects receive 20% less. All source
        topics remain included unless you explicitly exclude them.
      </p>
      <p className="field-hint">
        When difficulty is supplied, default app estimates scale by 0.8 for introductory topics and
        1.5 for advanced topics. Explicit topic or administrator estimates are respected; the
        weak/strong adjustment still applies. Unspecified difficulty stays unspecified.
      </p>
      {courses.map((c) => (
        <details key={c.id} className="planner-subject">
          <summary>
            {c.name} · {c.topics.length} source segments
          </summary>
          <div className="weekday-options">
            {(
              [
                'priorityCourseIds',
                'weakCourseIds',
                'strongCourseIds',
                'knownPrerequisiteCourseIds',
              ] as const
            ).map((name) => (
              <label className="check-option" key={name}>
                <input
                  type="checkbox"
                  checked={input[name].includes(c.id)}
                  onChange={(e) => toggle(name, c.id, e.target.checked)}
                />
                {name === 'priorityCourseIds'
                  ? 'Prioritize'
                  : name === 'weakCourseIds'
                    ? 'Weak area'
                    : name === 'strongCourseIds'
                      ? 'Strong area'
                      : 'I already know this prerequisite (self-reported)'}
              </label>
            ))}
          </div>
          <p className="field-hint">
            Prerequisites: {c.prerequisiteText}. Prior knowledge is self-reported and does not award
            mastery.
          </p>
          {c.topics.map((t) => (
            <div key={t.id} className="topic-estimate">
              <label className="check-option">
                <input
                  type="checkbox"
                  checked={input.excludedTopicIds.includes(t.id)}
                  onChange={(e) => toggle('excludedTopicIds', t.id, e.target.checked)}
                />
                Exclude: {t.name}
              </label>
              <label>
                Base estimate for {t.name}
                <input
                  type="number"
                  min={5}
                  max={1440}
                  value={
                    input.topicMinutes.find((v) => v.topicId === t.id)?.minutes ??
                    t.estimatedMinutes
                  }
                  onChange={(e) =>
                    field('topicMinutes', [
                      ...input.topicMinutes.filter((v) => v.topicId !== t.id),
                      { topicId: t.id, minutes: Number(e.target.value) },
                    ])
                  }
                />
              </label>
            </div>
          ))}
        </details>
      ))}
      {input.excludedTopicIds.length > 0 && (
        <div className="notice">
          <p>
            <strong>{input.excludedTopicIds.length} source topics excluded.</strong> The plan will
            not cover the complete source curriculum. Dependent study can be blocked.
          </p>
          <label className="check-option">
            <input
              type="checkbox"
              checked={input.acknowledgeSourceExclusions}
              onChange={(e) => field('acknowledgeSourceExclusions', e.target.checked)}
            />
            I understand the source coverage and prerequisite warning.
          </label>
        </div>
      )}
      {external.length > 0 && (
        <fieldset>
          <legend>External prerequisites to review</legend>
          <p>
            These foundations are named by the source but are outside this exam's course list.
            Confirm that you have reviewed them; this is not an assessment of mastery.
          </p>
          {external.map((p) => (
            <label className="check-option" key={p}>
              <input
                type="checkbox"
                checked={input.reviewedExternalPrerequisites.includes(p)}
                onChange={(e) => toggle('reviewedExternalPrerequisites', p, e.target.checked)}
              />
              I reviewed: {p}
            </label>
          ))}
        </fieldset>
      )}
    </section>
  );
}
