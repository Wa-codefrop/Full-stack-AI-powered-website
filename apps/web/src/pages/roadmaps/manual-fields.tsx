import { Button } from '../../components/ui/button';
import type { PlanFieldsProps } from './form-types';

export function ManualFields({ input, field }: PlanFieldsProps) {
  return (
    <section className="card">
      <h2>Your own subjects, topics and milestones</h2>
      {input.customTasks.map((t, index) => (
        <fieldset key={t.id}>
          <legend>Custom task {index + 1}</legend>
          <div className="preferences-grid">
            {(['title', 'subject'] as const).map((name) => (
              <label key={name}>
                Task {index + 1} {name}
                <input
                  required
                  maxLength={160}
                  value={t[name]}
                  onChange={(e) =>
                    field(
                      'customTasks',
                      input.customTasks.map((v) =>
                        v.id === t.id ? { ...v, [name]: e.target.value } : v,
                      ),
                    )
                  }
                />
              </label>
            ))}
            <label>
              Task {index + 1} minutes
              <input
                type="number"
                min={5}
                max={1440}
                value={t.minutes}
                onChange={(e) =>
                  field(
                    'customTasks',
                    input.customTasks.map((v) =>
                      v.id === t.id ? { ...v, minutes: Number(e.target.value) } : v,
                    ),
                  )
                }
              />
            </label>
            <label>
              Task {index + 1} kind
              <select
                value={t.kind}
                onChange={(e) =>
                  field(
                    'customTasks',
                    input.customTasks.map((v) =>
                      v.id === t.id ? { ...v, kind: e.target.value as typeof t.kind } : v,
                    ),
                  )
                }
              >
                {[
                  'study',
                  'revision',
                  'mock',
                  'placement',
                  'assignment',
                  'milestone',
                  'prompt',
                ].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              Task {index + 1} earliest study date (optional)
              <input
                type="date"
                value={t.earliestDate ?? ''}
                onChange={(e) =>
                  field(
                    'customTasks',
                    input.customTasks.map((v) =>
                      v.id === t.id ? { ...v, earliestDate: e.target.value || undefined } : v,
                    ),
                  )
                }
              />
            </label>
            <label>
              Task {index + 1} deadline (optional)
              <input
                type="date"
                value={t.deadline ?? ''}
                onChange={(e) =>
                  field(
                    'customTasks',
                    input.customTasks.map((v) =>
                      v.id === t.id ? { ...v, deadline: e.target.value || undefined } : v,
                    ),
                  )
                }
              />
            </label>
            <label>
              Task {index + 1} subtopics (one per line)
              <textarea
                value={t.subtopics.join('\n')}
                onChange={(e) =>
                  field(
                    'customTasks',
                    input.customTasks.map((v) =>
                      v.id === t.id ? { ...v, subtopics: e.target.value.split('\n') } : v,
                    ),
                  )
                }
              />
            </label>
            <label>
              Task {index + 1} prerequisites
              <select
                multiple
                value={t.prerequisiteIds}
                onChange={(e) =>
                  field(
                    'customTasks',
                    input.customTasks.map((v) =>
                      v.id === t.id
                        ? {
                            ...v,
                            prerequisiteIds: [...e.target.selectedOptions].map((o) => o.value),
                          }
                        : v,
                    ),
                  )
                }
              >
                {input.customTasks
                  .filter((v) => v.id !== t.id)
                  .map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.title || 'Untitled task'}
                    </option>
                  ))}
              </select>
            </label>
          </div>
          <Button
            type="button"
            variant="ghost"
            onClick={() =>
              field(
                'customTasks',
                input.customTasks
                  .filter((v) => v.id !== t.id)
                  .map((v) => ({
                    ...v,
                    prerequisiteIds: v.prerequisiteIds.filter((id) => id !== t.id),
                  })),
              )
            }
          >
            Remove custom task {index + 1}
          </Button>
        </fieldset>
      ))}
      <Button
        type="button"
        variant="outline"
        disabled={input.customTasks.length >= 200}
        onClick={() =>
          field('customTasks', [
            ...input.customTasks,
            {
              id: crypto.randomUUID(),
              title: '',
              subject: 'Personal study',
              subtopics: [],
              minutes: 30,
              kind: 'study',
              prerequisiteIds: [],
            },
          ])
        }
      >
        Add custom task
      </Button>
    </section>
  );
}
