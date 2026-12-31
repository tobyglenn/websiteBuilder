// Kit only knows a form by its number, not by the short code in its embed link.
export const NEWSLETTER_FORM = '9108201';

/** Adds an address to a Kit form. Kit answers 200 even when it refuses, so the answer itself has to say success. */
export async function subscribe(form, email, signal) {
  const response = await fetch(`https://app.kit.com/forms/${form}/subscriptions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ email_address: email }),
    signal,
  });
  const answer = response.ok ? await response.json().catch(() => null) : null;
  if (answer?.status === 'success') return;
  // Kit wants a person to pass its own check before it adds this address.
  if (answer?.status === 'quarantined' && /^https:\/\/app\.(kit|convertkit)\.com\//.test(answer.url || '')) {
    window.location.assign(answer.url);
    return new Promise(() => {});
  }
  throw new Error('response');
}
