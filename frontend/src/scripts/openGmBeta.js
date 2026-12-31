import { captureEvent } from '../lib/analytics.js';

const submitting = new WeakSet();

// Each phone has its own Kit form, so a request never lands on the newsletter list.
document.addEventListener('submit', async (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || !form.matches('[data-open-gm-beta]')) return;
  event.preventDefault();
  if (submitting.has(form) || !form.reportValidity()) return;
  const picked = form.querySelector('input[name="phone"]:checked');
  const email = form.elements.namedItem('email_address').value.trim();
  if (!picked || !/^[a-z0-9]+$/.test(picked.dataset.form || '') || !email) return;
  const properties = { platform: picked.value === 'android' ? 'android' : 'iphone' };
  const button = form.querySelector('button[type="submit"]');
  const error = form.querySelector('[role="alert"]');
  submitting.add(form);
  button.disabled = true;
  form.setAttribute('aria-busy', 'true');
  error.hidden = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`https://app.kit.com/forms/${picked.dataset.form}/subscriptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email_address: email }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error('response');
    form.reset();
    form.hidden = true;
    form.closest('[data-beta]').querySelector('[data-beta-success]').hidden = false;
    captureEvent('beta_request', properties);
  } catch (failure) {
    error.textContent = 'Your request did not go through. Please try again.';
    error.hidden = false;
    captureEvent('beta_request_error', { ...properties, error_type: failure.name === 'AbortError' ? 'timeout' : failure.message === 'response' ? 'response' : 'network' });
  } finally {
    clearTimeout(timeout);
    submitting.delete(form);
    button.disabled = false;
    form.setAttribute('aria-busy', 'false');
  }
});
