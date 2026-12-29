// Use the same selection in the static HTML and the browser. Keep the latest
// upload first on its release day, then give each topic a day in the lead.
// A returning reader always sees the next video, even on the same day.
export function selectHomeVideo(videos, previousId, now = Date.now()) {
  if (!videos.length) return null;
  const previous = videos.findIndex(video => video.id === previousId);
  if (previous >= 0) return videos[(previous + 1) % videos.length];
  const published = Date.parse(videos[0].published);
  const days = Number.isFinite(published) ? Math.floor((now - published) / 86_400_000) : 0;
  return videos[Math.max(0, days) % videos.length];
}
