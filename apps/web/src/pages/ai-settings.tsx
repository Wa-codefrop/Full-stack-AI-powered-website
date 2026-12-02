import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Check, KeyRound, PlugZap, ShieldCheck } from 'lucide-react';
import { aiIntegrationStateSchema, type AiIntegrationState } from '@competencyprep/contracts';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { Button } from '../components/ui/button';

function ConnectionForm({
  state,
  onSaved,
}: {
  state: AiIntegrationState;
  onSaved: () => Promise<unknown>;
}) {
  const [providerId, setProviderId] = useState(state.integration?.providerId ?? 'openai');
  const [model, setModel] = useState(state.integration?.model ?? '');
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const { user } = useSession();
  const selected = state.providers.find((provider) => provider.id === providerId);
  const retainsKey = state.integration?.providerId === providerId;
  async function action(operation: () => Promise<void>, success: string) {
    setMessage('');
    setFailed(false);
    setBusy(true);
    try {
      await operation();
      setMessage(success);
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error ? error.message : 'This action could not be completed.');
    } finally {
      setBusy(false);
    }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const keyInput = form.elements.namedItem('apiKey') as HTMLInputElement;
    const apiKey = String(fields.get('apiKey') ?? '').trim();
    // Never cache credentials or retain them after the save attempt.
    keyInput.value = '';
    await action(async () => {
      await api('/me/ai-integration', {
        method: 'PUT',
        body: JSON.stringify({
          providerId,
          model,
          ...(apiKey ? { apiKey } : {}),
          consent: fields.get('consent') === 'on',
        }),
      });
      await onSaved();
    }, 'Your AI connection has been saved. Test it when you’re ready.');
  }
  return (
    <>
      {!user?.emailVerified && (
        <p className="notice" role="status">
          Verify your email before adding or testing an AI connection.{' '}
          <Link to="/account">Account & security</Link>
        </p>
      )}
      {!state.available && (
        <p className="notice" role="status">
          AI connections are currently unavailable. Contact your administrator to enable secure
          credential storage.
        </p>
      )}
      {message && (
        <p role={failed ? 'alert' : 'status'} className={`notice ${failed ? 'error' : 'success'}`}>
          {message}
        </p>
      )}
      <div className="ai-settings-grid">
        <section className="card">
          <div className="connection-title">
            <span className="section-icon">
              <PlugZap aria-hidden="true" />
            </span>
            <div>
              <h2>Bring your preferred model</h2>
              <p className="muted">
                Choose a provider and enter a text model available to your account.
              </p>
            </div>
          </div>
          <form
            onSubmit={(event) => {
              void save(event);
            }}
          >
            <label>
              AI provider
              <select
                name="providerId"
                value={providerId}
                onChange={(event) => {
                  setProviderId(event.target.value);
                  setModel('');
                  setConsent(false);
                  const pendingKey = event.currentTarget.form?.elements.namedItem(
                    'apiKey',
                  ) as HTMLInputElement | null;
                  if (pendingKey) pendingKey.value = '';
                  setMessage('');
                }}
                disabled={busy}
              >
                {state.providers.map((provider) => (
                  <option key={provider.id} value={provider.id}>
                    {provider.label}
                  </option>
                ))}
              </select>
            </label>
            <p className="field-hint">
              {selected?.protocol === 'openai-chat'
                ? 'OpenAI-compatible Chat Completions API'
                : selected?.protocol === 'openai-responses'
                  ? 'OpenAI Responses API'
                  : selected?.protocol === 'gemini'
                    ? 'Gemini Generate Content API'
                    : 'Anthropic Messages API'}
            </p>
            <label>
              Model name
              <input
                name="model"
                value={model}
                onChange={(event) => setModel(event.target.value)}
                maxLength={160}
                autoComplete="off"
                required
                placeholder="Enter the exact model ID from your provider"
              />
            </label>
            <label>
              API key
              <input
                name="apiKey"
                type="password"
                autoComplete="off"
                spellCheck={false}
                maxLength={4096}
                required={!retainsKey}
                placeholder={
                  retainsKey ? 'Leave blank to keep your saved key' : 'Paste your provider API key'
                }
              />
            </label>
            <p className="field-hint">
              Your key is encrypted on the server and is never displayed again. Changing providers
              requires its own key.
            </p>
            <label className="consent-label">
              <input
                type="checkbox"
                name="consent"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                required
              />{' '}
              <span>
                Allow requests to my selected provider using this key. I understand its usage
                charges and data terms apply.
              </span>
            </label>
            <Button disabled={busy || !state.available || !user?.emailVerified}>
              {busy ? 'Please wait…' : 'Save connection'}
            </Button>
          </form>
        </section>
        <div className="connection-side">
          <section className="card">
            <h2>Connection status</h2>
            {state.integration ? (
              <>
                <span className={`badge ${state.integration.testedAt ? 'verified' : ''}`}>
                  <Check size={14} aria-hidden="true" />{' '}
                  {state.integration.testedAt ? 'Tested successfully' : 'Saved · not tested'}
                </span>
                <dl className="connection-details">
                  <dt>Provider</dt>
                  <dd>
                    {state.providers.find((p) => p.id === state.integration!.providerId)?.label ??
                      state.integration.providerId}
                  </dd>
                  <dt>Model</dt>
                  <dd>{state.integration.model}</dd>
                </dl>
                <p className="muted">
                  Testing sends only a short connection-check message. It does not send your
                  profile, study records or files. Provider charges may apply.
                </p>
                <div className="stack-actions">
                  <Button
                    variant="outline"
                    disabled={busy || !state.available || !user?.emailVerified}
                    onClick={() => {
                      void action(async () => {
                        await api('/me/ai-integration/test', { method: 'POST', body: '{}' });
                        await onSaved();
                      }, 'Connection successful. Your provider returned a text response.');
                    }}
                  >
                    Test connection
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={busy}
                    onClick={() => {
                      void action(async () => {
                        await api('/me/ai-integration', { method: 'DELETE' });
                        await onSaved();
                      }, 'AI connection removed. Your saved key has been deleted.');
                    }}
                  >
                    Disconnect and delete key
                  </Button>
                </div>
              </>
            ) : (
              <p className="muted">
                No AI provider connected. Save a connection to choose the model you’ll use.
              </p>
            )}
          </section>
          <section className="card">
            <KeyRound className="section-icon" aria-hidden="true" />
            <h2>Your choice, your credentials</h2>
            <p className="muted">
              OpenAI, Gemini, Anthropic, OpenRouter and Groq are available. Additional compatible
              services can be added by your administrator.
            </p>
            <p className="quiet-note">
              <ShieldCheck size={16} aria-hidden="true" /> A successful connection checks model
              access. Learning features become available as they are released.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}

export function AiSettings() {
  const { user } = useSession();
  const query = useQuery({
    queryKey: ['ai-integration', user?.uid],
    queryFn: async () =>
      aiIntegrationStateSchema.parse(await api<AiIntegrationState>('/me/ai-integration')),
  });
  return (
    <>
      <p className="eyebrow">YOUR PREFERRED INTELLIGENCE</p>
      <h1>AI connections</h1>
      <p className="page-intro">A model that fits the way you learn.</p>
      {query.isPending ? (
        <p role="status">Loading your AI settings…</p>
      ) : query.isError ? (
        <p role="alert">
          Your AI settings could not be loaded.{' '}
          <Button
            variant="ghost"
            onClick={() => {
              void query.refetch();
            }}
          >
            Try again
          </Button>
        </p>
      ) : (
        <ConnectionForm state={query.data} onSaved={() => query.refetch()} />
      )}
    </>
  );
}
