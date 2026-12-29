import { useState, useEffect } from 'react';
import PodcastSubscribeButtons from './PodcastSubscribeButtons.jsx';

const OPENCLAW_SPOTIFY  = 'https://open.spotify.com/show/5HTiRFhiGmS0PNTga7LsKr';
const OPENCLAW_APPLE    = 'https://podcasts.apple.com/podcast/id1878697245';
const OPENCLAW_IHEART   = 'https://iheart.com/podcast/324046562/';
const OPENCLAW_AMAZON   = 'https://music.amazon.com/podcasts/b85209d2-776b-4ab3-9705-a2b6c6e9d6f1/openclaw-daily';
const OPENCLAW_RSS      = 'https://tobyonfitnesstech.com/podcasts/feed.xml';

export default function EpisodeDetail({ episode, rssUrl = OPENCLAW_RSS, showNotes, transcript }) {
  const [activeTab, setActiveTab] = useState('shownotes');
  const hasTranscript = episode.hasTranscript !== false;

  useEffect(() => {
    if (!hasTranscript) return;
    const syncTabFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const isTranscript = window.location.hash === '#transcript' || params.get('tab') === 'transcript';
      setActiveTab(isTranscript ? 'transcript' : 'shownotes');

      if (params.get('tab') === 'transcript') {
        window.history.replaceState(window.history.state, '', `${window.location.pathname}#transcript`);
      }
    };

    syncTabFromUrl();
    window.addEventListener('hashchange', syncTabFromUrl);
    return () => window.removeEventListener('hashchange', syncTabFromUrl);
  }, [hasTranscript]);

  const selectTab = (tabId) => {
    setActiveTab(tabId);
    const nextUrl = tabId === 'transcript'
      ? `${window.location.pathname}#transcript`
      : window.location.pathname;
    window.history.replaceState(window.history.state, '', nextUrl);
  };

  return (
    <div className="min-h-screen">
      {/* Back nav */}
      <div className="max-w-4xl mx-auto px-4 pt-8">
        <a href="/podcasts/agentstack/" className="inline-flex items-center gap-2 text-sm text-neutral-400 hover:text-white transition-colors group">
          <span className="group-hover:-translate-x-1 transition-transform inline-block">←</span>
          All Episodes
        </a>
      </div>

      {/* Hero */}
      <header data-page-intro className="podcast-intro max-w-4xl mx-auto px-4 pt-4 pb-6">
        <div className="podcast-intro-grid flex gap-4 items-start">
          {/* Cover art */}
          {episode.coverImage && (
            <img
              src={episode.coverImage}
              srcSet={episode.coverSrcset}
              sizes={episode.coverSrcset ? '176px' : undefined}
              alt={`${episode.title} cover art`}
              className="w-36 h-36 sm:w-44 sm:h-44 rounded-2xl object-cover shrink-0 border border-neutral-700 shadow-xl shadow-black/40"
              loading="eager"
              decoding="async"
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
          )}

          {/* Meta + title */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-3 text-xs text-neutral-500 font-mono">
              <span className="text-blue-400 font-bold tracking-widest uppercase">{episode.special ? 'Special episode' : episode.isBonus ? (episode.slug.startsWith('agent-stack-daily-') ? 'Agent Stack Daily' : 'Agent Stack Shorts · Bonus') : `Episode ${episode.number}`}</span>
              <span>·</span>
              <span>{episode.date}</span>
              <span>·</span>
              <span>{episode.duration}</span>
            </div>

            <h1 data-page-title className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent leading-tight mb-4">
              {episode.title}
            </h1>

          </div>
        </div>
        <p className="podcast-description text-neutral-300 text-base leading-relaxed mt-4 mb-4">
          {episode.description}
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <a
            href={episode.audioUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 rounded-xl font-semibold text-white transition-colors"
          >
            <span aria-hidden="true">🎧</span> Listen
          </a>
          <a href="#episode-subscribe" className="inline-flex min-h-11 items-center font-semibold text-blue-400 hover:underline">
            Subscribe
          </a>
        </div>
      </header>

      {episode.videoId && (
        <div className="max-w-4xl mx-auto px-4 pb-6">
          <a href={`https://www.youtube.com/watch?v=${episode.videoId}`} className="text-blue-400 underline">Watch on YouTube</a>
        </div>
      )}

      {/* The reading controls scroll away with the episode intro. */}
      {hasTranscript && <div className="bg-neutral-950 border-b border-neutral-800">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex">
            {[
              { id: 'shownotes', label: '📄 Show Notes' },
              { id: 'transcript', label: '📝 Full Transcript' },
            ].map(tab => (
              <button
                key={tab.id}
                aria-pressed={activeTab === tab.id}
                onClick={() => selectTab(tab.id)}
                className={`px-5 py-4 text-sm font-medium border-b-2 transition-all duration-200 ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-400'
                    : 'border-transparent text-neutral-500 hover:text-neutral-300 hover:border-neutral-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>}

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div hidden={activeTab !== 'shownotes'}>
          <ShowNotes episode={episode} content={showNotes} />
        </div>
        {hasTranscript && <div hidden={activeTab !== 'transcript'}>
          <FullTranscript episode={episode} content={transcript} />
        </div>}
      </div>

      {/* Subscribe footer */}
      <div id="episode-subscribe" className="max-w-4xl mx-auto px-4 py-10 mt-4 scroll-mt-20 border-t border-neutral-800">
        <p className="text-center text-sm font-semibold text-neutral-500 uppercase tracking-wider mb-5">
          Subscribe to AgentStack Daily
        </p>
        <div className="flex justify-center">
          <PodcastSubscribeButtons
            spotifyUrl={OPENCLAW_SPOTIFY}
            appleUrl={OPENCLAW_APPLE}
            iheartUrl={OPENCLAW_IHEART}
            amazonUrl={OPENCLAW_AMAZON}
            rssUrl={rssUrl}
            youtubeUrl="https://www.youtube.com/@AgentStackDaily"
            className="justify-center"
          />
        </div>
      </div>
    </div>
  );
}

function SectionHeading({ icon, label }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <span className="text-lg">{icon}</span>
      <h2 className="text-xs font-bold tracking-widest uppercase text-neutral-400">{label}</h2>
      <div className="flex-1 h-px bg-neutral-800" />
    </div>
  );
}

function ShowNotes({ episode, content }) {
  return (
    <div id="shownotes" className="space-y-12">
      {episode.hasShowNotes ? (
        content
      ) : (
        <>
          {/* Topics */}
          {episode.topics.length > 0 && (
            <section>
              <SectionHeading icon="🏷️" label="Topics Covered" />
              <div className="flex flex-wrap gap-2">
                {episode.topics.map((topic, i) => (
                  <span key={i} className="px-3 py-1.5 rounded-full text-sm font-medium bg-gradient-to-r from-blue-950 to-purple-950 border border-blue-800/50 text-blue-300">
                    {topic}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Links */}
          {episode.links.length > 0 && (
            <section>
              <SectionHeading icon="🔗" label="Links & Resources" />
              <div className="flex flex-col gap-3">
                {episode.links.map((link, i) => (
                  <a key={i} href={link.url} target="_blank" rel="noopener noreferrer"
                     className="group flex items-center gap-4 p-4 rounded-xl bg-neutral-900 border border-neutral-800 hover:border-blue-800 transition-all duration-200">
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-neutral-100 group-hover:text-blue-400 transition-colors truncate">{link.title}</div>
                      <div className="text-xs text-neutral-500 font-mono truncate mt-0.5">{link.url}</div>
                    </div>
                    <span className="shrink-0 text-neutral-600 group-hover:text-blue-400 transition-all group-hover:translate-x-0.5">↗</span>
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* Fallback if nothing extracted */}
          {episode.topics.length === 0 && episode.links.length === 0 && (
            <p className="text-neutral-500 text-sm">Show notes coming soon.</p>
          )}
        </>
      )}
    </div>
  );
}

function FullTranscript({ episode, content }) {
  // The RSS fallback can point to the episode itself or a release page.
  const transcriptUrl = episode.mdUrl?.trim();
  const canDownload = /\.(?:md|txt)(?:[?#].*)?$/i.test(transcriptUrl || '');

  return (
    <div id="transcript">
      {content}

      <div className="mt-16 pt-8 border-t border-neutral-800 flex items-center justify-between">
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="text-sm text-neutral-500 hover:text-neutral-300 transition-colors"
        >
          ↑ Back to top
        </button>
        {canDownload && (
          <a href={transcriptUrl} download
             className="px-4 py-2 rounded-lg text-sm bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-neutral-100 hover:border-neutral-600 transition-all">
            ⬇ Download Transcript
          </a>
        )}
      </div>
    </div>
  );
}
