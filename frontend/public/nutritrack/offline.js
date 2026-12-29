if ('serviceWorker' in navigator && location.pathname.startsWith('/nutritrack/')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/nutritrack/service-worker.js', {
        scope: '/nutritrack/',
        updateViaCache: 'none',
      })
      .catch(() => {
        // Browsers with worker storage disabled still use the online application.
      });
  });
}
