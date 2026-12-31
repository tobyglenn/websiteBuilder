import { captureEvent } from '../lib/analytics.js';
import { NEWSLETTER_FORM, subscribe } from '../lib/kit.js';

const submitting = new WeakSet();

// Each phone has its own Kit form. The newsletter is a separate list, only for people who tick its box.
document.addEventListener('submit', async (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || !form.matches('[data-open-gm-beta]')) return;
  event.preventDefault();
  if (submitting.has(form) || !form.reportValidity()) return;
  const picked = form.querySelector('input[name="phone"]:checked');
  const email = form.elements.namedItem('email_address').value.trim();
  if (!picked || !/^[a-z0-9]+$/.test(picked.dataset.form || '') || !email) return;
  const newsletter = form.elements.namedItem('newsletter').checked;
  const properties = { platform: picked.value === 'android' ? 'android' : 'iphone', newsletter };
  const button = form.querySelector('button[type="submit"]');
  const error = form.querySelector('[role="alert"]');
  submitting.add(form);
  button.disabled = true;
  form.setAttribute('aria-busy', 'true');
  error.hidden = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    await subscribe(picked.dataset.form, email, controller.signal);
    // The request is in by now, so trouble with the newsletter only changes the note under the thanks.
    const added = newsletter && await subscribe(NEWSLETTER_FORM, email, controller.signal).then(() => true, () => false);
    form.reset();
    form.hidden = true;
    const section = form.closest('[data-beta]');
    section.querySelector('[data-beta-success]').hidden = false;
    section.querySelector('[data-beta-newsletter]').hidden = !added;
    section.querySelector('[data-beta-newsletter-failed]').hidden = !newsletter || added;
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
