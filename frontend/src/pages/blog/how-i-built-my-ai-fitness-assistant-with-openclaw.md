---
layout: "../../layouts/MarkdownBlogPostLayout.astro"
title: "How I Built My AI Fitness Assistant With OpenClaw"
description: "How I built AI morning and nightly fitness reports from Garmin, WHOOP, Speediance, 8Sleep and Cronometer data with OpenClaw, and what changed later."
date: "2026-02-18"
updated: "2026-12-23"
categories: ["Build Logs"]
tags: ["OpenClaw", "AI agents", "Speediance", "WHOOP", "Garmin", "fitness data"]
image: "/images/blog/how-i-built-my-ai-fitness-assistant-with-openclaw.jpg"
author: "Toby Glenn Peters"
---

I had too many fitness devices that didn't talk to each other, so I built my own AI assistant with OpenClaw. It pulled data from Speediance, Garmin, WHOOP, 8Sleep and Cronometer, and every morning and night it published a report telling me how hard to train and how well I did. By September 2026 I had simplified the setup: I sold one of my three Macs, stopped using OpenClaw as the central coordinator, and moved most of the work to Codex, Claude Code and Antigravity.

This guide covers why I built it, how the connectors work, why official APIs weren't enough, the multi-Mac agent setup, the BJJ Buddy app I built with it, a blueprint you can hand to a coding agent, and what I'd do differently.

## Why I built my own fitness assistant

In February 2026 I had a Speediance Gym Monster, a Tonal, a Garmin watch, a WHOOP and an 8Sleep mattress. That's five fitness technologies, and they told me something different every night. None of them shared data natively. The Speediance and Tonal didn't even have web apps anymore. They were walled gardens. I used to correlate data through those web apps, and as they disappeared I lost the full picture.

## The morning and nightly reports

Every morning the assistant generated a report telling me how hard I should train that day. Every night it generated one showing how well I did. It was like a personal trainer who never sleeps and knows all my data.

It pulled Speediance for lifting volume, Garmin for runs, WHOOP for strain and recovery, 8Sleep for sleep quality and Cronometer for nutrition, then correlated them. The reports were published to GitHub Pages so I could read them from anywhere.

In February 2026 I noticed that WHOOP had started counting calories burned from Apple Health, which made my strain scores much more accurate. My manually entered Speediance workouts had been counting for zero strain. After the change they counted for 10+ strain. That sounds minor, but it made a big difference for tracking progressive overload.

## The connectors

The system had six connectors, including Speediance, Garmin, WHOOP and Cronometer, and OpenClaw built them for me.

Speediance has no official API, so the agent pulled down the unofficial Speediance workout manager and used an endpoint someone had posted on Reddit for downloading completed workouts. Within minutes it was pulling my workout history.

Calories were the messy part. I usually logged in Cronometer, but over one weekend I used a different app that had no way to read the data back out. It did write to Apple Health, so I started building a connector to bring that data from Apple Health onto my computer.

## Why official APIs aren't enough

By September 2026 my rule was simple: if you can reach the endpoint that holds your data, you have your data. Whether that endpoint is documented, called an API or wrapped in a Model Context Protocol (MCP) server is secondary. The data is the prize, not the interface.

[Watch the original segment on YouTube](https://www.youtube.com/watch?v=vYyVFs6-wR0)

### The four layers I think in

- **LLM:** the brain, the model that decides what to do based on my training context.
- **Harness:** the execution layer, such as OpenClaw or a custom Python script, that holds the model and exposes what it can call.
- **Tools:** the software on the machine, like FFmpeg for video, custom scrapers or scripts that run cURL commands.
- **Devices:** the limbs: the computer, the wearables and the connected gym hardware that turn an instruction into a sensor read, a server call or a file write.

APIs and MCPs aren't a separate layer, because they're descriptions, not requirements. An API tells you how to call something. An MCP tells a model how to call something. If I can call the endpoint without the description, I don't need it, and more and more, a model can figure out an undocumented endpoint if you give it the tools to try.

### Speediance: don't wait for the official API

In September 2026 Speediance said an official API was coming later that year. An owner told me they were going to wait for it before building a custom dashboard. Their list of plans, basic rep counts and weight totals, was maybe a tenth of what I was already doing without an official API.

When you use the Speediance phone app, it talks to a server. By looking at those requests, you can see how the data is structured, and my agents talked to those same endpoints the way the phone app does. That's how my Speediance workout volume, peak power and eccentric ratios ended up in my own database every night. I open-sourced the workout-manager side of this as speediance-smartgym-workout-manager on GitHub.

The risk is that when the official API ships, Speediance may lock down those mobile endpoints to push everyone onto a metered or limited official path. Official APIs are often a strict subset of the raw data, so my system could get worse the day their API launches. That's the deal when you buy hardware without a mature data export: you have to be ready to maintain the path yourself.

### WHOOP: the API exists and it's still not enough

WHOOP has a real, documented API, but some features in the app, like daily step counts, aren't available through it. That used to be a hard problem. Then WHOOP added a web app with its own AI coaching layer. So instead of fighting the API, my agents (running through Hermes or Codex) logged into the web app and asked it, "What were the step counts for the last 24 hours?" The agent read the answer, parsed the number and saved it. That was a fully automated daily steps pipeline that never touched the developer API.

When a vendor gives you one locked door, look for the next one. There's almost always a web surface, a chat surface or a screen you can drive instead.

### Garmin: the API works, the watch doesn't cooperate

Garmin is the opposite problem. Its API is solid and reliably exposes steps, HRV and sleep. The problem is how I wore it. I took the Garmin off to charge, and I took it off to lift because I liked having my wrists free. Unlike WHOOP, which is built for 24/7 wear and constant cloud syncing, Garmin often relies on a manual or semi-automatic Bluetooth sync to the phone. If it's on the charger or I forget to sync, the API shows a day with zero activity.

Garmin makes up for that with on-device intelligence. If I lost connection for three days in the mountains, the watch would keep logging and giving me suggested workouts and recovery metrics. WHOOP has almost no local smarts. Garmin is a computer on your wrist. WHOOP is a straw that sucks data into the cloud.

| Vendor | Official API | Reliability | On-device intelligence | Best workaround |
| --- | --- | --- | --- | --- |
| Speediance | Coming (expected to be limited) | Medium; needs maintenance | High; the machine works offline | Reverse-engineered mobile endpoints |
| WHOOP | Yes, but very limited | High; constant cloud sync | Minimal; depends on the cloud | AI agent using the web app |
| Garmin | Yes, comprehensive | High when worn | Extensive local processing | Standard API plus consistent wear |

Pick the failure mode you can live with:

- **Speediance** if you want deep strength data and don't mind maintaining custom endpoint calls.
- **WHOOP** if you want set-and-forget cloud data and are willing to use an agent to get around the API's limits.
- **Garmin** if you want the strongest on-device experience and a standard API, and can stay disciplined about wearing and charging it.

### Think device-first

The device is now the bottleneck, not the software interface. The model decides, the harness orchestrates, but if the watch is on the charger or the endpoint is throttled, the system fails. So when I plan a new data pipeline I ask: what's the device, where does its data live, and can my tools reach that endpoint, with or without permission? If yes, I can build. If no, no amount of API documentation will save the project.

## My multi-Mac agent setup

### The first version (February 2026)

I first tried running OpenClaw on a Windows PC inside a virtual machine. It was hot garbage, and setup was a nightmare. Then I loaded it onto my M1 Mac Mini and it worked immediately. I ran it on Mac Minis, an M1 and an M4, and ended up with three OpenClaw instances on three machines, each with its own workspace, tools and job:

- **Arya:** the fitness dashboard and task boards
- **Claude:** complex integrations and verification
- **Bob:** my personal assistant, with a second brain for reminders

They could hand tasks off to each other when needed.

### The later version

In a later stream, the roles had shifted:

- **Arya:** the main builder workstation, on a Mac Studio with an M5 Max and 64 GB of unified memory, handling heavy compiles and complex feature branches
- **Bob:** background data rollups, research digestion and automated audio generation, without slowing down active coding
- **Claude:** fast Q&A, architecture decisions and targeted reviews

I spread the work across separate machines so heavy background jobs wouldn't slow down coding. Because they're all Macs, Universal Control let me drag one keyboard and mouse across them without tools like Synergy.

## The models I used and what they cost

### Free and cheap providers (February 2026)

You can run OpenClaw entirely on free LLM providers. What I found:

- **Google:** works, but makes major mistakes. Once it deleted its own configuration files.
- **Nvidia (Kimi K2.5):** phenomenal when it works, but unreliable. Sometimes it just hangs.
- **MiniMax M2.5:** the $10 plan was the best deal in OpenClaw for me. Slow, deliberate and reliable, and so efficient with tokens that I'd used only about 36% of my monthly allocation.

Combined with free providers for simpler tasks, that ran a fairly sophisticated setup for $10 a month.

### Agent swarms

I'd spawn several agents to work on different pieces of a task in parallel, then hand their results to a more capable model to assemble like a jigsaw puzzle. That saved tokens without hurting quality.

### Local models: ARIA, Clarity and Nova

The later setup was a main controller bot with specialized sub-bots, driven by cost. During one session I was at about 47% of my monthly subscription usage. If I asked a high-end model like Claude 3.5 Sonnet to do every trivial CSS fix, I'd burn through the budget by mid-month. So local models did the grunt work:

- **ARIA (orchestrator):** the high-reasoning remote model that understands the project and delegates
- **Clarity (coder):** a local sub-bot on Ollama running Qwen 3 Coder for file edits and simple coding
- **Nova (researcher and debugger):** a local bot running GLM 4.7 Flash for reading documentation and reasoning through error logs

During a live stream Nova kept failing to load. GLM 4.7 Flash is a newer, larger model, and it should have fit in unified memory alongside Qwen. The culprit was a small Qwen 3 model I had running for background cron jobs. Every time a cron job fired, it grabbed a sliver of memory, and the system evicted the larger GLM model to make room. Removing the small models from everything except Nova's job fixed it immediately. Lesson: on unified memory, two large local models can coexist, but a third tiny one is often what causes the crash.

My takeaway from that session was that a main bot plus sub-bots was the only way I could scale development while staying inside token budgets, and that local models like Qwen 3 Coder were good enough for about 80% of UI tasks. Letting AI handle the micro-decisions also saved me from context-switching fatigue, so I had more energy left for the heavy sets and the big architecture calls.

## Building BJJ Buddy with AI agents

Beyond reports, I used the setup to build real apps: a BJJ tracker called BJJ Buddy and a nutrition tracker. For small edits it was sometimes faster to change the code myself. For bigger tasks, Codex alongside OpenClaw was powerful enough that I didn't have to write HTML by hand.

BJJ Buddy is a React Native app built with Expo for tracking Brazilian Jiu-Jitsu techniques: a searchable library filtered by position, belt level and type. The design problem I was working on was filters that stay out of the way during a quick check after training.

[Watch the BJJ Buddy and OpenClaw setup stream](/video/MsdQU6uuHaE/)

### Moving BJJ Buddy to Supabase live

In a Sunday live session published in September 2026, I moved BJJ Buddy from a local-only prototype to a cloud-synced backend on Supabase:

- **Authentication:** full email and password sign-up and sign-in. Account creation emails weren't sending at first. After a few minutes of debugging the email handoff, it turned out the listener wasn't initialized properly.
- **Row Level Security:** I wrote and tested RLS policies for the training sessions, biometrics and training log tables so each user can only ever touch their own rows.
- **The UI:** a home view, a training log entry screen and a session history view, with edit-in-place so you can fix weight or reps on an old session without leaving the history list.
- **Demo mode:** people can explore and log dummy sessions without signing up. The app switches between local state and Supabase depending on whether you're signed in.

After I added a save flow, the success modal had no close button. Instead of fixing the CSS myself, I asked ARIA to hand it to Clarity. Clarity spun up a local Qwen 3 Coder session, found the element and pushed the patch. One plain-language prompt, about fifteen seconds.

[Watch the full Build BJJ Buddy Live session on YouTube](https://www.youtube.com/watch?v=_43qCeKVCNw)

## The daily audio rollup

My second big project in that setup was a daily audio rollup. Automated reports tend to produce walls of text when they summarize fitness news or context-heavy data. Audio worked much better: the system turned long context dumps into 10 to 15 minute summaries I could listen to in the car.

## The Speediance dashboard

The dashboard showed my morning and nightly briefs, and its Speediance panel was where the real analysis happened. I was building a way to pick a workout, see its strength curve over time and overlay several sessions.

When I overlaid two frequent workouts, Warrior 1 and Warrior 2, I could see the peaks rising slightly over several weeks. That rise was the signal I wanted: evidence of progressive overload. Dips showed sessions I didn't finish or where intensity dropped. I was pulling 1RMs for about 30 exercises and still fixing weekly volume because of some data-shaping problems. Free Lift mode was essential: without it, detailed per-exercise metrics collapsed into generic session totals.

## Lifting during the live build session

During that Sunday stream I was also working through a Speediance Warrior One template, a custom workout I'd refined. My warm-up benchmark at the time was about 20RM, in sets of 13 reps. I'd drop a set of heavy curls, walk three steps to the desk and prompt a fix for the Supabase auth flow before the rest timer ran out.

What I noticed about the Speediance:

- **The forced rest timer**, even on the 3.1 software update, meant walking back to the desk, typing a prompt and hurrying back before it moved to the next exercise.
- **Safety Start** was a new feature for standing curls and other lifts, meant to stop the handles yanking forward or snapping back into the machine. On a high-to-low stretch I used for shoulder mobility, it stopped the cable before full extension. The point of my heaviest set there was depth, not load, so Safety Start turned a mobility lift into a short-range curl. It's fine for beginners, but it should be an opt-in toggle per exercise, not a global default. Tonal never shipped a similar feature, for exactly that reason.
- **The 2S cable retraction** felt mushier than on the original Gym Monster, with a slight lag in the take-up. Speediance was just back from a holiday break in China, and I hoped a firmware update would fix the motor calibration.
- **Durability:** I started a set with the Smart Handles on the wrong sides and dropped one mid-movement. The hardware didn't skip a beat.

### WHOOP and Garmin during that session

| Platform | Metric I used | What it told me that night |
| --- | --- | --- |
| WHOOP | Recovery % and strain | 35% recovery, so no PR attempts; I stayed at maintenance volume |
| Garmin | Training Load chart | Tracked my aerobic base for race prep; the 4-week load chart was my main guide |
| My dashboard | Combined morning report | Suggested whether to run the next day; with moderate strain, the next day was a go |

Garmin's Training Load chart was the most important screen for my race prep at the time, yet it was buried deep in the mobile app (Performance Stats > Training Status > Load). Garmin also had no at-a-glance view of how well you're following suggested workouts over a month.

Mid-stream I found my max heart rate was set from data nearly eight years old, so every workout registered as "low anaerobic." Updating it fixed the load distribution chart and made the suggested workouts usable again.

At the time I was training for a race at my heaviest body weight to date. Seven years earlier, when I was purely a runner, my training load curve would climb in two weeks. Then it took nearly eight weeks of consistent work to move the same line. The progress was slower but steadier, and it was the best shape I'd been in since before 2022, even if the scale said I was out of spec for a runner.

## OnePlus Watch 2R vs Garmin 295

I tested the OnePlus Watch 2R against my Garmin 295, mainly hoping to message my coding agents from my wrist with Gemini. It showed how far wearable AI lagged behind phone AI.

| | OnePlus Watch 2R (Gemini) | Garmin 295 |
| --- | --- | --- |
| Heart rate accuracy | Better in my daily wear | Slightly less accurate |
| AI usefulness | Limited; Gemini often stalled on personal questions | Not applicable |
| Privacy mode | Blocked one-time passcodes and personal Q&A | Basic notification mirroring |
| Spelling lookups | Excellent, fast voice spelling checks | Not applicable |

The watch could search Google Workspace for emails, but it often refused direct questions about my contacts or schedule, and its privacy mode blocked far more than sensitive passcodes. The only reason I kept it was spelling lookups. Garmin remained the better fitness tool. If you need heart rate accuracy above all and don't mind beta AI, the OnePlus is an option.

I also moved my WHOOP to a bicep band. With a watch on each wrist for testing, a wrist WHOOP wasn't practical, and the bicep heart rate data was noticeably cleaner during mat sessions.

## The blueprint: build your own fitness report connectors

In May 2026 I wrote up the whole stack as a brief you can hand to an AI coding agent like Claude Code, Codex or OpenClaw. The goal isn't to copy my machine. It's to build the same kind of connectors to Garmin, WHOOP, Speediance, Cronometer, 8Sleep and, optionally, Open Wearables.

The core rule: **treat each vendor as a connector, save normalized JSON snapshots, and have the report generator read only those snapshots.** Don't build one script that calls six APIs and renders HTML live. That's fragile.

### What each source is for

| Source | Use it for |
| --- | --- |
| WHOOP | Recovery, HRV, resting HR, sleep performance, strain, readiness |
| Garmin | Running and cardio detail: distance, pace, power, cadence, HR zones, training effect, activity history |
| Speediance | Strength history, total volume, calories, templates, exercise detail, planned vs actual sessions |
| Cronometer (or your nutrition app) | Calorie intake, macros, spotting under-fueling |
| 8Sleep | Late-arriving sleep detail, bed-specific sleep score and duration, cross-checks against WHOOP and Garmin |
| OpenClaw | Orchestration: runs syncs, normalizes data, generates and publishes reports |

WHOOP answers "how recovered am I?" Garmin answers "what exactly did I do?" Make them complement each other, not compete.

### Architecture

Four layers:

1. **Connectors:** one sync job per platform.
2. **Normalized data:** each sync writes stable JSON snapshots.
3. **Analysis and reports:** report code reads normalized JSON only.
4. **Presentation:** HTML, dashboards, daily briefings, Telegram posts, voice summaries.

What the agent should produce:

1. A connector script per system
2. Date-stamped raw snapshots for debugging vendor changes
3. Normalized JSON files the report generator can trust when vendor payloads shift
4. A morning report combining recovery, sleep, readiness, training load, nutrition and the day's plan
5. An adaptive training snapshot: a dated Speediance, BJJ and run plan based on same-day readiness and recent load
6. A nightly report comparing the plan with what Garmin, WHOOP and Speediance recorded
7. Static HTML and machine-readable JSON you can deploy to GitHub Pages or another static host

### The ground rules

- **Inputs:** environment variables and vendor credentials only. Never hard-code secrets.
- **Sync outputs:** one raw snapshot per vendor pull, plus one normalized file per vendor.
- **Report inputs:** normalized JSON only. The report builder never calls a vendor directly.
- **Failures:** if a connector fails, keep yesterday's last-known-good normalized file and mark that source as stale in the report.
- **Auditability:** keep enough raw payloads to debug API changes, without logging tokens, cookies, passwords or private headers.
- **Send gate:** email, voice, Telegram and adaptive workout sends require same-day scored WHOOP recovery. The web report can still be generated in degraded mode, but the system shouldn't send confident coaching based on stale recovery.
- **Plan snapshots:** write adaptive workout plans as daily JSON before sending them anywhere, so the nightly report can compare plan against reality.

Minimum environment variables:

```text
GARMIN_EMAIL=
GARMIN_PASSWORD=
WHOOP_CLIENT_ID=
WHOOP_CLIENT_SECRET=
WHOOP_ACCESS_TOKEN=
WHOOP_REFRESH_TOKEN=
SPEEDIANCE_USER_ID=
SPEEDIANCE_TOKEN=
SPEEDIANCE_REGION=Global
CRONOMETER_EXPORT_PATH=
EIGHTSLEEP_EMAIL=
EIGHTSLEEP_PASSWORD=
```

### Definition of done

The build is done when these exist and can be regenerated:

- `data/garmin/summary/latest.json`
- `data/whoop/normalized/latest.json`
- `data/speediance/normalized/history.json`
- `data/speediance/normalized/by_exercise.json`
- `data/nutrition/latest.json`
- `data/eightsleep/normalized/latest.json`, if 8Sleep is configured
- `data/training_plans/YYYY-MM-DD_morning.json`
- `reports/morning/latest.html`
- `reports/nightly/latest.html`
- A send gate that withholds email, voice, Telegram and adaptive workout sends when same-day scored WHOOP recovery is missing
- Stale-source warnings when a connector fails but yesterday's normalized data exists
- A no-secrets check proving tokens, cookies, passwords and private headers weren't committed

If the agent can't authenticate to a vendor during development, it should still build the connector interface, a `.env.example`, fake fixtures, the normalizer, stale-source handling and the report integration.

### Public projects to start from

These are on GitHub:

- **Garmin:** cyberjunky/python-garminconnect. Build around this. matin/garth mattered historically for Garmin auth, but it's deprecated, and python-garminconnect now uses Garmin's newer auth flows.
- **WHOOP:** the official WHOOP developer API (OAuth2 plus REST endpoints for recovery, cycles, sleep, workouts, profile and body measurements). Community wrappers exist, but anchor to the official API.
- **Speediance:** my public extraction, clawdassistant85-netizen/speediance-smartgym-workout-manager; the working fork it came from, ANPC86/SmartGymWorkoutManager, which has useful work on history, exports, API debugging, timezone handling and unit handling; and the original, hbui3/UnofficialSpeedianceWorkoutManager. These are unofficial and should be treated as unstable by default.
- **Reports:** tobyglenn/scriptsJinja as a report generator and template reference.
- **Nutrition:** Cronometer's exports and integrations.

### Production lessons worth keeping

- **One owner machine.** Only one always-on machine should sync vendors, generate reports, build adaptive workouts, deploy to GitHub Pages and run watchdog checks. Don't let two computers generate and deploy to the same output repo. Other machines can view reports or host local dashboards.
- **A sequential pipeline, not staggered cron jobs.** Run the morning and nightly pipelines as ordered phases: sync vendor data, verify required same-day data, generate reports, deploy, send notifications, generate voice summaries if used, then run watchdog validation. My old mistake was scheduling each step at a fixed time and hoping the previous one had finished.
- **A same-day WHOOP recovery gate.** If today's recovery is missing, publish the web report with stale warnings but withhold all coaching sends. That one rule prevents the worst failure: a plausible recommendation built on yesterday's recovery.
- **8Sleep late data.** 8Sleep can update after the first morning run, so a rerun should force-refresh today and yesterday instead of trusting a local file just because it exists.
- **Real Garmin HR zones only.** Don't invent zone distributions from average heart rate. If Garmin's activity detail includes time in zone, use it. Otherwise hide that chart or mark it unavailable.
- **Plan vs actual.** The nightly report works best as a feedback loop: planned BJJ vs the WHOOP BJJ workout, planned Speediance session vs sessions completed, planned run vs Garmin distance, planned steps vs Garmin steps.
- **Open Wearables in shadow mode.** It's a useful future abstraction layer, but don't switch a working system over all at once. Keep the file-based pipeline authoritative, mirror Garmin and WHOOP data into Open Wearables, export it back into shadow JSON files, compare them against production, and promote only when counts, dates and same-day records match. Shadow files should never overwrite production inputs during the pilot.

### Garmin connector

Use the `garminconnect` library with Garmin Connect email and password and the library's token handling. Sync every morning, plus optionally after workouts. Pull daily stats (steps, resting HR, sleep seconds, body battery, calories), activities by date, and activity detail when available (HR zones, pace, cadence, power, training effect).

```python
from garminconnect import Garmin
from datetime import date
from pathlib import Path
import json
import os

email = os.environ["GARMIN_EMAIL"]
password = os.environ["GARMIN_PASSWORD"]

client = Garmin(email=email, password=password)
client.login()

today = date.today().isoformat()
stats = client.get_stats(today)
activities = client.get_activities_by_date(today, today)

payload = {
    "date": today,
    "stats": stats,
    "activities": activities,
}

out = Path("data/garmin/raw")
out.mkdir(parents=True, exist_ok=True)
(out / f"{today}.json").write_text(json.dumps(payload, indent=2))
```

Normalize to fields like `calendarDate`, `totalSteps`, `restingHeartRate`, `sleepingSeconds`, `bodyBattery`, `activityName`, `activityType`, `durationSeconds`, `distanceMeters`, `distanceMiles`, `averageHR`, `maxHR`, `calories`, `trainingEffect`, `cadence` and `power`. Store as `data/garmin/raw/YYYY-MM-DD.json`, `data/garmin/normalized/YYYY-MM-DD.json` and `data/garmin/summary/latest.json` so you have both replayability and fast report access.

### WHOOP connector

WHOOP is what turns the reports from an activity log into a decision engine. Use OAuth2 with an access token and refresh token. The endpoint groups that matter are `/cycle` (strain and cycle context), `/recovery` (recovery score, HRV, resting HR), `/activity/sleep`, `/activity/workout`, and `/user/profile/basic` and `/user/measurement/body` for profile and body context.

One important limit: **journal data isn't available from the WHOOP API.** If you want journal answers or habit notes, use WHOOP's manual CSV export, your own journaling layer, or metadata you attach after syncing.

```python
from pathlib import Path
import json
import os
import requests

BASE = "https://api.prod.whoop.com/developer/v2"
TOKEN = os.environ["WHOOP_ACCESS_TOKEN"]
headers = {"Authorization": f"Bearer {TOKEN}"}

def get(path):
    response = requests.get(f"{BASE}{path}", headers=headers, timeout=30)
    response.raise_for_status()
    return response.json()

payload = {
    "recovery": get("/recovery"),
    "sleep": get("/activity/sleep"),
    "workouts": get("/activity/workout"),
}

out = Path("data/whoop/raw")
out.mkdir(parents=True, exist_ok=True)
(out / "latest.json").write_text(json.dumps(payload, indent=2))
```

Normalize to `recovery_score`, `hrv_rmssd_milli`, `resting_heart_rate`, `spo2_percentage`, `skin_temp_celsius`, `sleep_performance_percentage`, `respiratory_rate`, `strain`, `cycle_start`, `cycle_end` and `workout_sport_name`. Store raw files as `data/whoop/raw/recovery.json`, `sleep.json` and `workouts.json`, and the normalized file as `data/whoop/normalized/latest.json`.

### Speediance connector

Speediance is the most unusual connector because there's no official developer platform. The unofficial projects show how to authenticate against Speediance endpoints, inspect workout data and API responses, browse and export history, manage templates and workouts, and handle timezone display and imperial or metric weights. The original project notes that Speediance has been adding security upgrades, so headers, auth and endpoints can change. Keep this connector behind a normalization step so your reports survive.

The pattern: run the client locally, authenticate with your Speediance account, pull workout history through the methods it exposes, and export normalized JSON into your own data folder. Pull workout history, exercise and session detail, custom workout and template metadata if you want planned vs actual, and raw debug responses without secrets.

```python
# Shape this around the api_client.py in the
# speediance-smartgym-workout-manager project
from api_client import SpeedianceClient
from datetime import date
from pathlib import Path
import json
import os

client = SpeedianceClient()
success, msg, debug = client.login(
    os.environ["SPEEDIANCE_USER_ID"],
    os.environ["SPEEDIANCE_TOKEN"],
)
if not success:
    raise RuntimeError(msg)

start_date = os.environ.get("SPEEDIANCE_START_DATE", "2026-01-01")
end_date = date.today().isoformat()
records = client.get_training_data(start_date, end_date)

out = Path("data/speediance/raw")
out.mkdir(parents=True, exist_ok=True)
(out / "history.json").write_text(json.dumps(records, indent=2))
```

Normalize to `training_id`, `date`, `title`, `duration_seconds`, `calories`, `total_volume`, `exercise_count`, `template_name`, `planned_duration`, `actual_duration`, `exercise_breakdown` and `estimated_1rm`. Keep two indexes: **bySession**, one record per completed workout, and **byExercise**, one stream per movement with weight, reps, side, session id and timestamp. That makes progression charts and PR detection easy later. Store as `data/speediance/raw/monthly/YYYY-MM.json`, `data/speediance/normalized/history.json`, `data/speediance/normalized/by_exercise.json` and `data/speediance/dashboard/latest.json`.

### Adaptive Speediance workouts

The more advanced version also wrote planned Speediance workouts from live readiness data:

1. Load same-day WHOOP recovery, current strain, BJJ strain, Garmin body battery, resting HR, recent running load, weather and recent Speediance plan history.
2. Classify the day into a bucket such as `build`, `maintain`, `recover`, `protect` or `post_bjj_brutal`.
3. Pick one Speediance implement for the whole workout, usually handles, barbell or rope.
4. Use only on-device exercises for the core workout.
5. Add zero to two off-machine accessories only when recovery supports it.
6. Write the plan to `data/training_plans/YYYY-MM-DD_context.json`.
7. Use that snapshot for both the morning recommendation and the nightly review.

To avoid repeats, compare each new workout's signature against recent plans. The production version used a rolling uniqueness window of up to 30 days and stamped every workout title with the date, so a resurfaced workout is still fresh and searchable.

### Nutrition and 8Sleep connectors

For nutrition, don't depend on a live API when rendering. Use a CSV export, webhook ingestion or a scheduled sync into normalized JSON. The report should be able to ask whether recovery was low because training load was high, or because sleep was poor and calories were low. Minimum fields: date, calories, protein, carbs, fat, fiber and any micronutrients you want. Normalize to `calories_consumed`, `protein_g`, `carbs_g`, `fat_g`, `fiber_g`, `target_calories` and `estimated_deficit`, stored as `data/nutrition/raw/YYYY-MM-DD.csv`, `data/nutrition/normalized/YYYY-MM-DD.json` and `data/nutrition/latest.json`.

8Sleep is optional. Treat it like the rest: sync, normalize, then render from files, with login details in environment variables. Pull in the morning and support rerunning for today and yesterday. Normalize `sleep_score`, `sleep_start`, `sleep_end`, `time_in_bed_seconds`, `time_asleep_seconds`, `hrv`, `resting_heart_rate`, `temperature_adjustments` and `away_mode`, stored as `data/eightsleep/raw/YYYY-MM-DD.json`, `data/eightsleep/normalized/YYYY-MM-DD.json` and `data/eightsleep/normalized/latest.json`.

### Folder layout

```text
project/
  data/
    garmin/
      raw/
      normalized/
      summary/
    whoop/
      raw/
      normalized/
    speediance/
      raw/
      normalized/
      dashboard/
    nutrition/
      raw/
      normalized/
    eightsleep/
      raw/
      normalized/
    training_plans/
  scripts/
    sync_garmin.py
    sync_whoop.py
    sync_speediance.py
    sync_nutrition.py
    sync_eightsleep.py
    gate_same_day_recovery.py
    build_adaptive_plan.py
    build_report.py
  reports/
    morning/
      latest.html
    nightly/
      latest.html
  frontend/
    data/
```

The folder structure is part of the interface. Make it plain enough that a future agent can find each connector, rerun one sync, and compare raw payloads with normalized output.

### The report builder

Once every connector writes normalized JSON, the report code gets boring in the best way. It reads only these files: the Garmin summary, WHOOP, Speediance history and by-exercise files, nutrition, 8Sleep, and the morning and post-BJJ plan snapshots (`data/training_plans/YYYY-MM-DD_morning.json` and `YYYY-MM-DD_post_bjj.json`). Everything upstream can break and be fixed independently.

```python
import json
from pathlib import Path

base = Path("data")

garmin = json.loads((base / "garmin/summary/latest.json").read_text())
whoop = json.loads((base / "whoop/normalized/latest.json").read_text())
speediance = json.loads((base / "speediance/normalized/history.json").read_text())
nutrition = json.loads((base / "nutrition/latest.json").read_text())
eightsleep_path = base / "eightsleep/normalized/latest.json"
eightsleep = json.loads(eightsleep_path.read_text()) if eightsleep_path.exists() else {}

summary = {
    "recovery": whoop.get("recovery_score"),
    "hrv": whoop.get("hrv_rmssd_milli"),
    "rhr": whoop.get("resting_heart_rate"),
    "steps": garmin.get("totalSteps"),
    "body_battery": garmin.get("bodyBattery"),
    "lifting_volume": speediance.get("today", {}).get("total_volume"),
    "calories_in": nutrition.get("calories_consumed"),
    "sleep_score": eightsleep.get("sleep_score"),
}
```

From there, render `summary` into your morning report HTML and write it to `reports/morning/latest.html`. The report generator should never need to know how Garmin auth works or how Speediance headers changed this week.

### The nine rules

1. Normalize every vendor into your own schema.
2. Keep raw snapshots. When a sync breaks, they save you.
3. Never render from live APIs if the report is time-sensitive. Sync first, render second.
4. Treat unofficial integrations, especially Speediance, as disposable adapters.
5. Make Garmin and WHOOP complement each other: WHOOP for readiness, Garmin for execution detail.
6. Model strength data at both session and exercise level.
7. Gate coaching on today's readiness, not yesterday's.
8. Save the plan before judging the day.
9. Pilot new backends in shadow mode.

The order to give your coding agent: build the connectors first, write normalized JSON snapshots second, add the same-day recovery gate third, and build the report renderer last. Don't start by designing the HTML.

## Was OpenClaw worth it?

In February 2026 I thought OpenClaw was as revolutionary as the internet. I remember people saying the internet wasn't secure and fax machines were better, and I thought we'd look back at coding everything by hand the same way. Alex Finn got me into it, and I expected it to be overhyped like most things influencers push. After using it, I thought it was real, life-changing technology. My advice then was: get a Mac Mini, sign up for the MiniMax $10 plan, hook up the free providers and start building.

By September 2026 I'd changed course. Running three machines and an OpenClaw coordinator added more admin overhead than it solved. I sold one Mac, moved to two machines, and let Codex, Claude Code and Antigravity work directly in the codebase. That sped up iteration and kept the hardware footprint small. The bigger lesson is that your tooling should move toward simplicity, and that owning your data matters more than which agent framework moves it.

*Updated December 23, 2026: this guide combines 5 earlier posts on this topic.*
