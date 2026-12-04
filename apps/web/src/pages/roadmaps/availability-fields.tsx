import { Button } from '../../components/ui/button';
import type { AvailabilityFieldsProps } from './form-types';
import { weekdays } from '../learning-preferences';
export function AvailabilityFields({ input, field, setting }: AvailabilityFieldsProps) {
  return (
    <section className="card">
      <h2>Dates and study availability</h2>
      <p className="field-hint">
        Availability applies to this roadmap. Reserve time for other learning goals as commitments.
      </p>
      <div className="preferences-grid">
        <label>
          Starting date
          <input
            type="date"
            required
            value={input.settings.startDate}
            onChange={(e) => setting('startDate', e.target.value)}
          />
        </label>
        <label>
          Target date
          <input
            type="date"
            required
            value={input.settings.targetDate}
            onChange={(e) => setting('targetDate', e.target.value)}
          />
        </label>
        <label>
          Time zone
          <input
            required
            value={input.settings.timeZone}
            maxLength={80}
            onChange={(e) => setting('timeZone', e.target.value)}
          />
        </label>
        <label>
          Default study minutes per day
          <input
            type="number"
            min={0}
            max={720}
            required
            value={input.settings.dailyMinutes}
            onChange={(e) => setting('dailyMinutes', Number(e.target.value))}
          />
        </label>
      </div>
      <fieldset>
        <legend>Study days</legend>
        <div className="weekday-options">
          {weekdays.map((day, i) => (
            <label key={day}>
              <input
                type="checkbox"
                checked={input.settings.studyDays.includes(i)}
                onChange={(e) =>
                  field('settings', {
                    ...input.settings,
                    studyDays: e.target.checked
                      ? [...input.settings.studyDays, i]
                      : input.settings.studyDays.filter((v) => v !== i),
                    restDays: input.settings.restDays.filter((v) => v !== i),
                  })
                }
              />
              {day}
            </label>
          ))}
        </div>
      </fieldset>
      <details>
        <summary>Different hours by weekday and recurring rest days</summary>
        <div className="preferences-grid">
          {weekdays.map((day, i) => (
            <div key={day}>
              <label>
                {day} minutes (optional override)
                <input
                  type="number"
                  min={0}
                  max={720}
                  value={input.settings.dayBudgets.find((v) => v.day === i)?.minutes ?? ''}
                  onChange={(e) =>
                    setting('dayBudgets', [
                      ...input.settings.dayBudgets.filter((v) => v.day !== i),
                      ...(e.target.value ? [{ day: i, minutes: Number(e.target.value) }] : []),
                    ])
                  }
                />
              </label>
              <label className="check-option">
                <input
                  type="checkbox"
                  checked={input.settings.restDays.includes(i)}
                  onChange={(e) =>
                    field('settings', {
                      ...input.settings,
                      restDays: e.target.checked
                        ? [...input.settings.restDays, i]
                        : input.settings.restDays.filter((v) => v !== i),
                      studyDays: e.target.checked
                        ? input.settings.studyDays.filter((v) => v !== i)
                        : input.settings.studyDays,
                    })
                  }
                />
                {day} is a recurring rest day
              </label>
            </div>
          ))}
        </div>
      </details>
      <label>
        Rest dates (one date per line, YYYY-MM-DD)
        <textarea
          rows={3}
          value={input.settings.restDates.join('\n')}
          onChange={(e) =>
            setting(
              'restDates',
              e.target.value.split(/[\n,]/).map((s) => s.trim()),
            )
          }
        />
      </label>
      <h3>Personal commitments, assignments and examinations</h3>
      {input.settings.commitments.map((c, index) => (
        <div className="planner-row" key={c.id}>
          <label>
            Commitment {index + 1} name
            <input
              required
              maxLength={160}
              value={c.title}
              onChange={(e) =>
                setting(
                  'commitments',
                  input.settings.commitments.map((v) =>
                    v.id === c.id ? { ...v, title: e.target.value } : v,
                  ),
                )
              }
            />
          </label>
          <label>
            Commitment {index + 1} date
            <input
              required
              type="date"
              value={c.date}
              onChange={(e) =>
                setting(
                  'commitments',
                  input.settings.commitments.map((v) =>
                    v.id === c.id ? { ...v, date: e.target.value } : v,
                  ),
                )
              }
            />
          </label>
          <label>
            Commitment {index + 1} minutes
            <input
              type="number"
              min={0}
              max={720}
              required
              value={c.minutes}
              onChange={(e) =>
                setting(
                  'commitments',
                  input.settings.commitments.map((v) =>
                    v.id === c.id ? { ...v, minutes: Number(e.target.value) } : v,
                  ),
                )
              }
            />
          </label>
          <label>
            Commitment {index + 1} type
            <select
              value={c.kind}
              onChange={(e) =>
                setting(
                  'commitments',
                  input.settings.commitments.map((v) =>
                    v.id === c.id ? { ...v, kind: e.target.value as typeof c.kind } : v,
                  ),
                )
              }
            >
              {['personal', 'assignment', 'examination'].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <Button
            type="button"
            variant="ghost"
            onClick={() =>
              setting(
                'commitments',
                input.settings.commitments.filter((v) => v.id !== c.id),
              )
            }
          >
            Remove commitment {index + 1}
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        disabled={input.settings.commitments.length >= 200}
        onClick={() =>
          setting('commitments', [
            ...input.settings.commitments,
            {
              id: crypto.randomUUID(),
              title: '',
              date: input.settings.startDate,
              minutes: 60,
              kind: 'personal',
            },
          ])
        }
      >
        Add commitment
      </Button>
    </section>
  );
}
