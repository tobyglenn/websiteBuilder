import React, { useState } from 'react';
import { Mail, ArrowRight, CheckCircle2 } from 'lucide-react';
import SocialIcon from './SocialIcon.jsx';
import { socialProfiles } from '../data/socialProfiles.js';
import { captureEvent } from '../lib/analytics.js';

export default function Footer({ showNewsletter = true }) {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [intentCaptured, setIntentCaptured] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    captureEvent('newsletter_submit_attempt', { form_location: 'footer' });

    try {
      const response = await fetch('https://app.kit.com/forms/cbadc25c13/subscriptions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email_address: email,
        }),
      });

      if (response.ok) {
        setSubmitted(true);
        setEmail('');
        captureEvent('newsletter_signup', {
          form_location: 'footer',
        });
      } else {
        setError('Something went wrong. Please try again.');
        captureEvent('newsletter_signup_error', { form_location: 'footer', error_type: 'response' });
      }
    } catch (err) {
      setError('Network error. Please try again.');
      captureEvent('newsletter_signup_error', { form_location: 'footer', error_type: 'network' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <footer className="bg-neutral-950 border-t border-neutral-900 pt-16 pb-8">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-8 xl:gap-12 mb-12 [overflow-wrap:anywhere]">
          {/* Brand */}
          <div className="col-span-1 md:col-span-3 lg:col-span-2">
            <h3 className="text-xl font-bold text-white mb-4">TobyOnFitnessTech</h3>
            <p className="text-neutral-400 text-sm leading-relaxed max-w-sm mb-6">
              Dedicated to cutting through the marketing hype and delivering data-driven 
              reviews of fitness technology, smart gyms, wearables, and the real training data behind each recommendation.
            </p>
            <div className="flex flex-wrap gap-2">
              {socialProfiles.map((profile) => (
                <a
                  key={profile.id}
                  href={profile.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 text-neutral-400 hover:text-blue-400 transition-colors"
                  aria-label={profile.label}
                  title={profile.label}
                >
                  <SocialIcon platform={profile.id} size={20} />
                </a>
              ))}
              <a 
                href="mailto:admin@tobyonfitnesstech.com" 
                className="p-2 text-neutral-400 hover:text-white transition-colors"
                aria-label="Email Toby"
                title="Email Toby"
              >
                <Mail size={20} />
              </a>
            </div>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-semibold text-white mb-4">Explore</h4>
            <ul className="space-y-2 text-sm text-neutral-400">
              <li><a href="/speediance/" className="hover:text-blue-400 transition-colors">Speediance</a></li>
              <li><a href="/wearables/" className="hover:text-blue-400 transition-colors">Wearables</a></li>
              <li><a href="/agentstack/" className="hover:text-blue-400 transition-colors">AgentStack</a></li>
              <li><a href="/blog/" className="hover:text-blue-400 transition-colors">Articles</a></li>
              <li><a href="/videos/" className="hover:text-blue-400 transition-colors">Videos</a></li>
              <li><a href="/projects/" className="hover:text-blue-400 transition-colors">Projects</a></li>
            </ul>
          </div>

          {/* Data Pages */}
          <div>
            <h4 className="font-semibold text-white mb-4">Training Data</h4>
            <ul className="space-y-2 text-sm text-neutral-400">
              <li><a href="/running/" className="hover:text-blue-400 transition-colors">Running Log</a></li>
              <li><a href="/training-log/" className="hover:text-blue-400 transition-colors">Training Log</a></li>
              <li><a href="/sleep/" className="hover:text-blue-400 transition-colors">Sleep Data</a></li>
              <li><a href="/training/" className="hover:text-blue-400 transition-colors">Weekly Training Split</a></li>
              <li><a href="/bjj/" className="hover:text-blue-400 transition-colors">BJJ Journey</a></li>
              <li><a href="/transformation/" className="hover:text-blue-400 transition-colors">Weight Journey</a></li>
              <li><a href="/prs/" className="hover:text-blue-400 transition-colors">PR Board</a></li>
              <li><a href="/whoop/" className="hover:text-blue-400 transition-colors">WHOOP Recovery</a></li>
              <li><a href="/fitness-age/" className="hover:text-blue-400 transition-colors">Fitness Age</a></li>
            </ul>
          </div>

          {/* Legal/Other */}
          <div>
            <h4 className="font-semibold text-white mb-4">About</h4>
            <ul className="space-y-2 text-sm text-neutral-400">
              <li><a href="/about/" className="hover:text-blue-400 transition-colors">Toby's Story</a></li>
              <li><a href="/gear/" className="hover:text-blue-400 transition-colors">Gear Setup</a></li>
              <li><a href="/faq/" className="hover:text-blue-400 transition-colors">FAQ</a></li>
              <li><a href="/disclosure/" className="hover:text-blue-400 transition-colors">Disclosure</a></li>
              <li><a href="/contact/" className="hover:text-blue-400 transition-colors">Contact</a></li>
              <li><a href="/privacy/" className="hover:text-blue-400 transition-colors">Privacy Policy</a></li>
              <li><a href="/terms/" className="hover:text-blue-400 transition-colors">Terms of Service</a></li>
            </ul>
          </div>
        </div>

        {/* Newsletter - Kit Integration */}
        {showNewsletter && <div className="bg-neutral-900/50 border border-neutral-800 rounded-lg p-6 mb-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h4 className="font-bold text-white mb-1 flex items-center gap-2">
                <Mail size={16} className="text-blue-500" />
                Get the Weekly Brief
              </h4>
              <p className="text-neutral-400 text-sm">
                Fitness tech insights, Speediance tips, and AI workflow updates. No spam.
              </p>
            </div>
            
            {submitted ? (
              <div className="flex items-center gap-2 text-green-400 font-medium bg-green-400/10 px-6 py-3 rounded-md border border-green-400/20">
                <CheckCircle2 size={18} /> You're subscribed. Check your inbox.
              </div>
            ) : (
              <form 
                onSubmit={handleSubmit}
                className="flex w-full md:w-auto gap-2"
              >
                <input
                  type="email"
                  aria-label="Email address for the weekly brief"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onFocus={() => {
                    if (!intentCaptured) {
                      setIntentCaptured(true);
                      captureEvent('newsletter_form_started', { form_location: 'footer' });
                    }
                  }}
                  placeholder="your@email.com"
                  required
                  disabled={loading}
                  className="min-w-0 flex-1 md:w-64 px-4 py-2.5 bg-neutral-950 border border-neutral-700 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500 transition-colors placeholder:text-neutral-600 disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white text-sm font-medium rounded-lg flex items-center gap-2 transition-colors shadow-lg shadow-blue-900/20 disabled:opacity-70"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                      </svg>
                      Subscribing...
                    </span>
                  ) : (
                    <>
                      Subscribe <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
          {error && (
            <p role="alert" className="text-red-400 text-sm mt-3">{error}</p>
          )}
        </div>}

        <div className="border-t border-neutral-900 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-neutral-400">
          <p>&copy; {new Date().getFullYear()} Toby on Fitness Tech. All rights reserved.</p>
          <p>Built with Astro and React</p>
        </div>
      </div>
    </footer>
  );
}
