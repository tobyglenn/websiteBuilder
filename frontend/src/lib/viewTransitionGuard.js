const installed = Symbol.for('toft.view-transition-ready-guard');

export function installViewTransitionGuard(document, report = () => {}) {
  if (!document?.startViewTransition || document[installed]) return false;
  const start = document.startViewTransition;
  document.startViewTransition = function (...args) {
    const transition = Reflect.apply(start, this, args);
    // Astro awaits the DOM update, but a browser-cancelled animation can reject ready separately.
    transition.ready.catch((error) => {
      if (error?.name !== 'InvalidStateError'
        || !/viewport size changed/i.test(error.message || '')) throw error;
      Promise.allSettled([transition.updateCallbackDone, transition.finished]).then((results) => {
        report('view_transition_animation_cancelled', {
          reason: 'viewport_resize',
          guard_version: '20261130-ready-v1',
          dom_update: results[0].status,
          transition_finished: results[1].status,
        });
      });
    });
    return transition;
  };
  document[installed] = true;
  return true;
}
