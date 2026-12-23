---
layout: "../../layouts/MarkdownBlogPostLayout.astro"
title: "How I Use AI Agents Every Day: Tools, Harnesses and Checks"
description: "I walk through the AI tools I use, what they built for me, how my Hermes agents are set up, and how I check AI work before I trust it."
date: "2026-10-06"
updated: "2026-12-23"
categories: ["Build Logs"]
tags: ["AI agents", "AI workflow", "Hermes agents", "Claude Code", "Antigravity", "AI automation"]
image: "/images/blog/what-ai-actually-does-for-me-codex-claude-blender-everyday-tasks.jpg"
author: "Toby Glenn Peters"
---

AI does real work for me now: it animated my daughter's characters in Blender, built a Roblox game in one night, handled a warranty return, cleaned up my Downloads folder and ran my morning fitness report. What made those things work wasn't just a smarter model. It was the right model for the job, a harness and tools that could actually act, and a habit of checking the results before I believed them.

This guide pulls together how I used AI from October to December 2026: my tool stack, the projects, my agent setup, why the harness matters more than the model, and how I check AI work.

## My AI stack in October 2026

| Tool | What I used it for | Cost as I had it |
| --- | --- | --- |
| ChatGPT Astra | My most important work: the Wild Rebellion episodes, live stream setups, anything I couldn't afford to fail | $100/month plan |
| Claude Code with Claude Opus 5.5 | Building real projects, like the Roblox version of Wild Rebellion | $20/year plan |
| Antigravity | Quick generic questions I didn't want to spend paid usage on, and searching my files | Free with Google Pro |
| MiniMax | All the audio and music for Wild Rebellion | Discontinued $100/year starter plan |
| Grok | Generic questions on my phone when I was out | Free tier |
| Muse Spark contributor tier | Powering my Hermes agent setup | Free |

### ChatGPT Astra vs Claude Opus 5.5

Both are incredible, but I used them for different things. For creative, vision-driven work like animated episodes, where I need lip-sync, scene composition and artistic direction, Astra was my pick, and it kept handling the Wild Rebellion episodes because that work matters too much to me to risk.

When Opus 5.5 came out, I was shocked. It wasn't just on par with Astra for code-heavy work; it was significantly faster. For iteration-heavy work, that speed matters.

| Tool | Best for | Speed |
| --- | --- | --- |
| ChatGPT Astra | Creative direction, animated episodes, important tasks | Good |
| Claude Opus 5.5 | Code-heavy projects, fast iteration | Excellent |
| Claude Code | Building apps, games and automation | Depends on the model |

### What the subscriptions actually got me

- The $100/month ChatGPT plan gave me three weekly usage resets. Switching from high to medium effort doesn't save tokens if you're working in one thread: you lose cached reads and can end up spending more.
- Claude Code at $20/year was the best bang for the buck for building things, and it became far more valuable once Opus 5.5 arrived.
- MiniMax's discontinued $100/year starter plan was an amazing deal for audio generation. If I can stay on it, I will.
- The free tiers (Grok, Antigravity, Muse Spark) covered generic questions and agent experiments at no cost. Grok's free tier was handy for quick questions on my phone, but not worth paying for compared with what Astra offered.

## What AI actually built for me

### Wild Rebellion: my daughter's drawings, animated

My daughter Lily has been creating character designs for a project called Wild Rebellion. Six months before October 2026, I couldn't make it work: Claude Opus 4.6 couldn't handle Blender's camera movements, kept getting in its own way, and failed again and again to build the scenes I wanted.

By October 2026, with Astra, I was rendering full episodes with animated characters and voice sync. Episode two was set to have even more animation and voice work, with visible lip movement. Blender has been around for nearly 20 years; AI finally caught up to its complexity.

### A Roblox game in one night

With Claude Code and Opus 5.5, I built a working Roblox version of Wild Rebellion. I had zero confidence it would work. That was the moment the $20 yearly plan became super valuable to me. It took the combination of Codex's agentic capabilities and Opus 5.5's speed, and it wouldn't have happened with older Claude models.

### A warranty return handled for me

This one surprised me. My wife's Amazfit devices broke after the warranty ran out. Instead of spending hours with customer service, I asked ChatGPT to handle it. It found our Amazon purchase history, requested return authorizations, coordinated with the company, and got Helio and BIP-6 replacements shipped. Amazfit even honored the warranty slightly past the one-year window. That wasn't AI answering a question; it finished a real task and saved me hours.

### Everyday annoyances

Mac Spotlight search is garbage and doesn't work half the time. Antigravity searched my file system instantly and found my MiniMax API key across several locations where Spotlight would have failed. When I burned through my Gemini usage for the week, Claude Sonnet 4.6 handled generic questions without a problem. These tools have become infrastructure.

## Organizing my Downloads folder with Gemini in Antigravity

On November 8, 2026, I asked Antigravity to reorganize and rename files in my Downloads folder, including lots of images without useful names. The session metadata identified the model as Gemini 3.8 Flash (High). My actual prompts were:

> "I need you to reorginize and rename files in my downloads folder again, I have tons of img without names that also might need to be put in folders around what they are and things that need cleaned up do the rename and make suggestions around cleanup in that folder"

> "Can you rename the screenshots in my desktop, downloads that have the default names to be able to tell what they are?"

> "Can you do this same thing with the pdfs in Documents"

This is a job for a tool-enabled agent with access to folders you authorize. A model in a normal chat doesn't get access to your computer just because you ask it to tidy Downloads.

### What the check afterward found

The run's manifest recorded 338 move entries. A follow-up check accounted for all 338: 313 were at their recorded destinations and 25 were in Trash. The 25 in Trash were seven installer packages and 18 symbolic links that were already broken, with no ordinary documents or media among them.

That confirms where the recorded items ended up. It doesn't prove every new filename, folder choice or dependent workflow is right. In fact, moving assets broke part of my blog intake workflow, which then had to be repaired. A folder can look tidier while a process somewhere else stops working.

### A safer way to run the same job

If you try this, make a current backup first and consider testing on a copy of a small folder. These are suggested templates, not quotes from my session, and the example filenames are made up.

**1. Inspect first, change nothing.**

> "Inspect my Downloads folder without changing anything. First tell me which tools and folder access you have. Summarize the file types, existing folders, and files with unhelpful names. Propose a simple organization plan. Flag symbolic links, shortcuts, application bundles, project folders, and anything that might be referenced by another app or workflow, and leave those unchanged. Do not rename, move, delete, send to Trash, overwrite, or modify any files yet. If you cannot inspect a file's contents, say so rather than guessing."

A symbolic link points somewhere else, so moving it or changing its target can have effects outside the folder you're cleaning. Flag broken links for review rather than removing them. The agent may not find every dependency, so tell it about folders that scripts, publishing tools or photo libraries use. If the files hold private information, check how your tools process their contents first. Access to a folder isn't a reason to upload it to more services.

**2. Rename screenshots by what they show.** A good name describes the screen and one distinguishing detail, for example `Screenshot 2026-11-08 at 10.24.30.png` becoming `wireless-earbuds-pairing-settings.png`.

> "Using the inspection-only rules above, review up to 20 screenshots with default or unclear names in Downloads. For each one, show the current filename, a proposed descriptive filename, and a short explanation based on visible content. Use lowercase words separated by hyphens and preserve the original extension. Keep names concise. Do not infer people's identities, add sensitive personal details, or invent dates or context. Flag uncertain or unreadable images for my review. Show the proposals only."

Starting with 20 files makes the naming approach easy to correct before you apply it widely. Renaming and moving can be separate steps; some files only need a better name.

**3. Name PDFs without guessing.** A download date isn't the date a document was written. Scanned PDFs need OCR, which can misread text, and encrypted or unreadable ones should be left for review.

> "Inspect up to 20 PDFs with unclear names in my Documents folder. Do not change them. Propose filenames based on the document's visible title, subject, and document type. Include a date only when the document clearly establishes what that date means. Preserve the .pdf extension. Do not include account numbers, addresses, medical details, or other sensitive information in filenames. Flag scanned, encrypted, unreadable, or ambiguous documents. Show the current name, proposed name, and supporting evidence for each."

A name like `conference-program.pdf` can be enough.

**4. Use folders you'll recognize later.** Broad folders like Screenshots, Reference Images and Documents are a start; a topic folder can be better when it groups related files. Avoid dozens of folders based on distinctions you won't remember.

> "Using the files you have already inspected, propose a small number of folders that would make them easier to find. Show which files would go into each folder and explain any uncertain choices. Preserve existing project folders. Do not move symbolic links, shortcuts, or files with known workflow dependencies. Keep ambiguous items where they are and list them for review. Show the plan without making changes."

**5. Apply one approved batch and keep a manifest.**

> "Apply only the rename and move proposals I have approved for this batch. Before changing anything, check for filename collisions and save a manifest in the review location we agreed on, outside the folder being reorganized, recording each original path, proposed destination, and operation. Do not overwrite existing files, delete anything, send anything to Trash, follow symbolic links, or change file contents. Stop on unexpected conditions rather than improvising. Update the manifest with each operation's actual result, including failures and skipped items, then verify the batch."

For ordinary files, a content hash before and after confirms the contents didn't change. The agent should say what it actually checked, not just that everything worked. Keep the manifest somewhere you can find without the newly organized folder; it explains what changed but doesn't replace a backup.

**6. Keep cleanup separate from deletion.** "Clean up Downloads" can mean rename, group, archive or delete. My request asked for suggestions. Trash and deletion should always be a separate, explicit decision.

> "Suggest possible cleanup actions, but do not delete, send to Trash, archive, or move anything. List suspected duplicates, old installers, broken links, and other candidates with the reason for each. Do not assume an old or large file is unnecessary. For suspected duplicates, distinguish exact content matches from files that merely look or sound similar, comparing content hashes where possible. I will decide what to keep."

Even exact duplicates can matter if an app expects a copy in a certain place.

**7. Verify the files and the workflows that use them.** Open a sample of renamed images and PDFs, check important shortcuts, and test any publishing process that watches a folder.

> "Verify the approved batch against the manifest. Report confirmed operations, failures, skipped items, and unresolved discrepancies separately. Check that expected destinations exist and, where recorded, that file hashes match. If an item is not where the manifest says, investigate and report its verified location or mark it unresolved. Do not make further changes without showing me the proposed action. Prepare a rollback plan for this batch, but do not execute it."

A rollback plan needs checking too. If files changed again after the cleanup, blindly reversing every logged step can create a new problem.

My takeaway: file organization is a practical thing to test on a small, backed-up folder, and the useful part is matching a file's contents to a name you'll recognize. But an operation count isn't enough. All 338 items were accounted for, and a workflow still broke.

## Switching from OpenClaw to Hermes agents

In October 2026 my workflow moved from OpenClaw to Hermes agents split across two machines, with Fable for big rebuilds. Project Aria, the morning fitness report, adaptive workouts and the Agent Stack Daily podcast pipeline all ran on Hermes. I kept OpenClaw on my local machine, essentially idle, as a safety net.

[Watch the video on YouTube](https://www.youtube.com/watch?v=O_vVf5zMQj0)

### Where each agent ran

- **M3 Max (my local machine):** the personal hub. Its Hermes agent ran Project Aria's fitness tracking, the adaptive workout builder and the whole Agent Stack Daily podcast pipeline. The M3 is where I consume my data, so the agent lived there too.
- **DGX Spark (compute node):** website updates and the server-side part of Project Aria's historical tracking. Keeping public-facing work there meant it didn't eat my local machine's resources.

The split gave each agent a different personality. The M3 agent was personal: it built my morning report, scripted my workout and rendered the podcast audio. The Spark agent behaved more like a production server focused on stability and site deployment.

### The morning report

Every morning the M3 agent sent a brief to my Telegram. It wasn't a vanity dashboard; it was the input for that day's training. A typical one read:

> Morning Toby. Recovery 76%, HRV 25 ms, resting heart rate 75 after 8h 6m of sleep at 92% efficiency. Whoop strain 2.4. Load ratio 0.9. Step target 12,600. Yesterday: 14,490 steps against a 14,700 target. Recovery trending 76% vs 71% seven-day, 62% twenty-eight-day. Cardio green light. Train to the recovery signal.

Project Aria used that report to pick the day's workout. If recovery was trending up, it raised volume. If the load ratio was off or sleep efficiency was low, it pulled the workout back.

### How Project Aria made my training decisions

By October 2026, after returning from recent health issues, I had handed all exercise selection and volume decisions to Aria. It used the same structure my old personal trainer used (20 rep max volume work, accessories, prep and cool down), but picked the specific movements dynamically from the previous day's BJJ load, my recovery metrics and how hard I'd pushed in recent sessions.

The real value was that it made me do the parts I'd normally skip: prep and cool down. One day it assigned seated arm circles, a flexibility drill I found really hard while my wife cleared it easily. Without the agent holding the keys, I'd probably have swapped it for something easier. Giving Aria control meant my training worked on weaknesses instead of just reinforcing strengths.

### Agent Stack Daily: a podcast I listen to first

I built the Agent Stack Daily pipeline because I wanted a daily news digest I could listen to in the morning. I'm the first listener: I heard every generated cut before it was published. If the summary or the audio edit was poor, the episode didn't ship. Being my own gatekeeper kept the quality up. If it isn't useful to me, it isn't useful to the audience.

### When I used Fable and when I used Hermes

| Task | Tool | Why |
| --- | --- | --- |
| Large rebuilds or new features | Fable | Better at multi-file context and broad planning |
| Bug fixes and daily operations | Hermes (local) | Faster, with direct access to the local codebase |
| Adaptive workout generation | Hermes (M3) | Sits next to the biometrics and the morning report trigger |
| Website production updates | Hermes (Spark) | Runs the site stack without competing for local resources |
| Complex Project Aria logic | Fable + Hermes | Fable plans the logic; Hermes runs the daily updates |

One day I thought Agent Stack Daily needed a major architecture change, so I sent it to Fable. It turned out to be a simple UI bug truncating stories, which was a Hermes-level fix. Fable is great when you don't know the blast radius of a change. Once the path is clear, Hermes is better for surgical edits.

### Why I didn't delete OpenClaw

Two reasons. Hermes updates sometimes broke existing workflows and needed manual fixes, and I saw intermittent drops in the OpenAI API connection inside Hermes, which I rarely saw with OpenClaw. Reliability is the most important metric for a tool that runs your day. If the morning report fails, the whole training chain breaks. If the drops continued, I was ready to move critical data-logging tasks back to OpenClaw.

My advice from this setup: stop looking for one true agent. Use Fable when the task is big, messy and spans many files. Use a local Hermes agent when the task is incremental and reacts to daily data. In fitness, the agent has to live where the data lives; if your workout logic doesn't react to your biometrics, a static plan is enough. And stay in the loop as the primary consumer, so the AI solves your problems instead of making noise.

## LLMs don't edit videos: tools and harnesses do

When an agent produces a finished video, the LLM didn't edit it. ffmpeg did. Every cut, splice and overlay is a tool call issued by an agent harness, and the model is doing thought work, not file work. People who say WAN, LTX or another video model is "editing" footage are flattening three different things into one.

[Watch the video on YouTube](https://www.youtube.com/watch?v=MESRmA5ygKM)

| Component | Role | What it actually produces |
| --- | --- | --- |
| LLM | Decides and plans | Tool calls, install commands, next-step reasoning |
| Harness | Holds the goal, memory and loop | The agent's persistence and orchestration |
| Tools (ffmpeg, codecs, scripts, CLIs) | Run on the local system | The actual file changes: render, encode, splice |
| APIs and MCPs | Connect to data | Structured reads and writes against outside services |

The short version: the LLM talks, the harness remembers, and the tools do. The LLM has no "chop this clip" button. It has a tool description for ffmpeg and emits a command. The shell runs it, the pixels change, and the model never touched the file.

### The LLM is the heart, not the brain

People call the LLM the brain of an agent. I think it's closer to a heart. Without it nothing flows, but a heart has no goals or plan. It pumps. The model's capacity caps how fast the whole agent can move, the way cardiac output caps how much work the body can sustain. If the model is slow to produce the next token, the harness stalls and the tools sit idle.

On my setup in October 2026, the model was spread across three machines, with the GX10 handling the compute-heavy prefill before fanning out generation. Even a small model ran very fast that way. Loading a heavier local model like GLM 4.7 or Minimax 25 into the same memory pool would either fail or crawl at a few tokens per second. That's a weak pump: perfect tools and harness can't save an agent that feels slow.

### The harness is the brain

One of the founding researchers behind LLMs made the cleanest version of this argument: an LLM by itself can't have a goal. Next-token prediction is a probability, not a goal, and a multi-hour objective doesn't come out of a single forward pass. A harness, whether OpenClaw or a custom Python wrapper, can be given a goal, keep it in a database or context window, hold memory, run loops, recover from errors and keep the agent aimed at the same target across many tool calls. That's the brain-like part, and it lives in harness code, not model weights.

Companies that try to make the model itself the brain will fail. I don't think Anthropic or OpenAI believe the model is the brain internally. The mistake is in the user community, because the model feels so human in conversation that we project the rest of cognition onto it. Conversation is the easy part. Long-horizon planning against the outside world is a different problem.

### What tools look like in practice

To navigate a website, an agent might take a screenshot, read it with a multimodal model, decide where the cursor goes, and send mouse-move and click calls to the operating system. Every step is a tool call. Video is the same: point an agent at a stack like Fable or Codecs and it pulls Git repos, codecs, encoder binaries and sometimes a full model checkpoint onto your machine, then calls ffmpeg with filters, bitrates and timestamps.

It first clicked for me when I pointed a free-tier Google Gemini subscription at OpenClaw early on and asked it to build the first version of my fitness tracking system. I didn't write a line of code. Through the harness, the model cloned GitHub repositories, pulled in a Garmin Connect API client, wired up the data flow and installed missing libraries.

Two takeaways for fitness tech:

1. **Your local system is part of the product.** Block installs or starve the machine of memory and the agent fails.
2. **APIs are the frontier.** Tools do file work; APIs and MCPs (Model Context Protocol) do data work. In October 2026 Speediance said it was launching an API for its equipment data later that year. With a clean gym-hardware API, a harness can loop in a workout, pull the set data and reason about it, then update your records through the API.

When you see a claim like "this LLM edits video," ask which tool it's calling. If it's calling ffmpeg, ffmpeg is editing the video. If there's no tool, there's no edit, only a description of one.

## What changed my mind about Muse

In early October 2026 I didn't see much use for Muse. I wrote then that Meta Spark had no good use case for me despite being powerful, and that Muse Spark's contributor tier worked for my Hermes setup but lacked computer use, which limited its appeal.

By my October 21 livestream I'd changed my mind. Part of my early frustration was juggling two desktop apps, Muse and Meta AI: I'd confused their roles and hit compatibility problems getting things working on my Mac. Once the Muse app was installed and working, I had a fair basis to judge it. Similar-looking interfaces don't necessarily come with the same tools.

What earned it a place was ordinary work:

- **Browser work.** Cleaning up my Twitch channel information so it was relevant, website help and other browser tasks.
- **GitHub connections.** I could now connect Muse to GitHub repositories, which I couldn't do when I first tried it. That puts the assistant where my website and software work already lives.
- **Everyday requests.** After missing a sale, I asked Muse to watch for a Quest headset below a price threshold. A later sale doesn't prove my request did anything, and I can't say an alert was delivered, but it's the kind of everyday task an assistant should help with beyond coding.

It wasn't a replacement for everything; I still used other models for more demanding work. But I'd underestimated it. That's a snapshot of my experience in that livestream, not a promise that every account or app version behaves the same. [Watch the Muse discussion from about 18 minutes](https://www.youtube.com/watch?v=ig4M6ifI070&t=1080s), or [jump to the repository and everyday-task examples](https://www.youtube.com/watch?v=ig4M6ifI070&t=1774s).

## Checking AI work: receipts and QA

### An AI agent is only as good as its receipts

Everyone wants to talk about which model is smartest. The model writes the code, drafts the post, summarizes the data and sounds confident doing it. Confidence is the problem. An agent can say a task is done in perfect English and still be wrong: the file didn't save, the post didn't publish, the number came from a stale page, the workout total was copied from yesterday. Success reports are easy to generate, so nothing in the sentence warns you.

That's why I care less about what an agent says and more about what it can show. A receipt is a link to the live page, a screenshot of the finished state, a file path with a timestamp, a test result, or a before-and-after number pulled from the same source. Something a second check can verify without trusting the first claim. The exciting version of automation is a robot doing everything while you sleep. The useful version does a narrow job, proves it, and stops when the proof doesn't match.

Fitness tech has the same problem. A tracker prints a clean recovery score every morning even if sleep was detected wrong, heart rate was missing for half the night or a workout was logged twice. Clean numbers hide dirty inputs in every category.

Before giving any agent, app or automation more responsibility, I'd ask:

1. **Can it show its source?** Not a summary of the source. The source.
2. **Can it show the result somewhere independent?** If it says it published, open the page logged out. If it says it saved, read the file back. If it says a total changed, pull the total again.
3. **Does it fail loudly?** A silent failure is worse than no automation, because you stop checking. If it can break without telling you, you're babysitting it anyway; you just find out later.

None of that needs a bigger model. It needs narrow scope, a clear success condition, proof at the end and a log you can read. Trust isn't a model feature. It's what a system earns after showing its work many times on jobs small enough to check, with failures that announce themselves. Give me the agent that brings receipts over the one that brings adjectives.

### QA on an AI website rebuild

Arya rebuilt my website from my YouTube videos, and I reviewed the result in an October 2026 video. I was proud of the result, but reviewing it exposed mistakes a finished-looking page didn't make obvious.

[Watch the review on YouTube (1:03:05 to 1:07:25)](https://www.youtube.com/watch?v=_43qCeKVCNw&t=3785s)

**A false claim in my biography.** One page said I'd won all my matches at white belt. That's wrong: I lost many matches when I started, at 170 lb, and the wins came later at 185 lb. I corrected it. A model can turn a real collection of videos into an inaccurate summary, and seeing the right person and general story on a page doesn't make each claim true. Pull out the factual claims and compare them with the source, especially absolute words like "all," dates, numbers and achievements. If the source doesn't support the wording, fix the claim instead of filling the gap with a plausible story.

**Wrong photos.** I downloaded my Facebook data and asked my local model to flag photos that were just me. The selection included photos that weren't just me. Arya flagged some of those, and after looking I decided they were fine to use. Others were clearly wrong for the site: a couple of family photos and a picture of food. Those are different decisions. A photo can fail a literal "just me" filter and still be fine; a family photo can be a valid archive image and still wrong for a public page. Finding a file is only part of choosing it. I have to see the actual image, who's in it and whether it helps the page, and my approval has to stay separate from the model's first classification.

**Photos as evidence, not invented context.** I added photos of me at 170 lb and 185 lb, including one from later in my white-belt period. The photo shows what's visible; my account supplies the weight and the period. A workflow should keep those together instead of asking a model to guess a date, result or story from appearance.

My QA checklist from that rebuild:

1. **Check the claims** against the original video or source and fix unsupported summaries.
2. **Open the selected assets** instead of trusting the selection list.
3. **Apply the page's purpose:** is each photo relevant and appropriate for public use, including who else is in it?
4. **Review the finished page** with the corrected text and chosen photos together.

The automation did a lot of useful work. The correction and the bad photo picks are why QA has to look at the output directly before calling the work done.

## Why I'm still bullish on AI

I've heard the AI doom predictions from various CEOs, and the "p-doom" percentages feel arbitrary. As Elon Musk put it, and I agree, we have a 100% chance of death regardless. That hasn't stopped me from building things.

My portfolio reflects that. Years ago I bet against Intel and on NVIDIA and AMD, and by October 2026 NVIDIA was my largest holding. Tech companies account for roughly 90% of S&P 500 gains over the last two decades.

But it's more than money. My daughter is losing her imagination as she gets older, the way I lost mine. I can't bring Pokemon to life in my backyard anymore, but I can bring her characters to life with AI. In a world full of consumption, building something we're both excited about means more than any investment return.

Six months before October 2026, I couldn't build what I was building then. The proof isn't theoretical. It's in finished episodes, a working Roblox game, a completed warranty return, and the checks that tell me which results to trust. The frontier models aren't magic. They're tools with specific strengths, and matching the right one to the task, inside a harness that can prove its work, matters more than chasing the latest release.

[Watch the original video on YouTube](https://www.youtube.com/watch?v=9JA9pjANcPo)

This is my personal experience, not medical advice. Talk to your doctor about your own situation.

*Updated December 23, 2026: this guide combines 7 earlier posts on this topic.*
