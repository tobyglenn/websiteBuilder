---
layout: "../../layouts/MarkdownBlogPostLayout.astro"
title: "Wild Racing Dev Log: Tracks, Wild Skies Beta and AI Tools"
description: "My October 2026 Wild Racing and Wild Rebellion dev log: quieter quest panels, a redesigned first track, the Wild Skies beta and which AI tools I used."
date: "2026-10-28"
updated: "2026-12-23"
categories: ["Build Logs"]
tags: ["Wild Racing", "Wild Rebellion", "Wild Skies", "Roblox", "game development", "AI tools"]
image: "/images/blog/wild-racing-boats-tracks-and-ai-tool-choices-english-v2-aria-review.png"
author: "Toby Glenn Peters"
---

Wild Racing is the Roblox racing game that grew out of Wild Rebellion, the Roblox world I've been building with my daughter. In October 2026 I made Wild Rebellion's guidance easier to find without cluttering the screen, redesigned Wild Racing's first course, started a new track called Tidal Caverns, opened a Wild Skies flight-game beta, and worked out which AI tools to use for which jobs.

These are development notes from specific dates, not a promise that every public server has every change.

## Wild Rebellion: a next step without open panels

An open world can offer plenty to do and still leave a new player wondering where to start. But if every objective stays on screen, the map, quest list and conversations compete with the place the player came to explore. Two Wild Rebellion updates tackled that from different directions.

### v36 (October 9): let a closed panel stay closed

In the [v36 release](/games/journal/wild-rebellion-v36-a-clearer-adventure/), the map and quest panels start collapsed and remember when a player explicitly opens or closes them. A changing objective doesn't reopen the panel. A quest update and a request to see the quest list are different actions, and keeping them separate lets the player decide when to stop and read.

The same release added visit-based NPC states for visiting a character, progressing an objective and handing in a quest, so a conversation fits where the player is in that sequence. The release notes don't include player-study results, so that's design reasoning, not a measured usability improvement.

### v37 (October 10): give newcomers somewhere to begin

Closing panels means guidance still has to be available. The [v37 release](/games/journal/wild-rebellion-v37-more-reasons-to-explore/) added:

- A starter checklist for an opening sequence
- A spawn signpost that puts direction near the starting point
- A "Where am I?" orientation cue players can use when they want help
- Gentler first fights

The [project overview](/projects/wild-rebellion/) follows the same approach: start with the introduction, meet the village and open the quest panel when you want another objective. From there the world offers story chapters, racing and farming.

The release notes separate their build and Studio checks from testing on physical devices, public save-and-rejoin behavior and live multiplayer. The playtest I'd want next is whether a newcomer can find the first objective, close the guidance, explore and recover their bearings without help. That's a check to run, not a result.

## Wild Racing: a new first course

Racing became the focus of the project. The loop is simple: race, earn rewards, improve your kart and try again. Winning earns a spinner reward, other finishes earn coins toward kart upgrades, and those upgrades give players a reason to come back for another race.

The first course needed another pass. Its original sharp corners made it much harder than I wanted, so on October 25 I changed it to use more rounded turns and added jumps. I still wanted a track worth driving, just without those early corners being the main obstacle.

[See the track redesign at 4:55](https://www.youtube.com/watch?v=yYtbfdXWGw0&t=295s)

## Tidal Caverns: the next track in progress

I also showed Tidal Caverns in Roblox Studio. It's being built to pass through parts of the existing maps. On October 25 it was a work in progress, with no release date, and I hadn't decided what other tracks would follow, though there's room for more.

[See Tidal Caverns at 7:10](https://www.youtube.com/watch?v=yYtbfdXWGw0&t=430s)

## Wild Skies: a team-based flying beta

Wild Skies gives us something different to play alongside racing. The objective is to capture bases and help your team take the lead. In the video I flew an aircraft, slowed into a hover, fired at enemy pilots and respawned after being shot down. I'd been having a lot of fun with it.

It's still a beta. The menus needed cleanup, and playing while recording exposed a control layout problem: keys that sit close together made it too easy to trigger the wrong action. I asked for a change during the video, but that isn't a final control guide.

[Watch the Wild Skies demo from 10:02](https://www.youtube.com/watch?v=yYtbfdXWGw0&t=602s) or [the full October 25 update](https://www.youtube.com/watch?v=yYtbfdXWGw0).

## Which AI tools I used for which job

In my October 26 update I compared AI tools on real Wild Racing work. These are my observations from that day, explaining the choices I made on this project, not a controlled model ranking.

| Job | What I found |
| --- | --- |
| Boat artwork that matches the game | Argon started with generic boats; ChatGPT had already made five images with the correct boat models |
| Landscape for overlapping tracks | I preferred Astra, even though it used more of my allowance |
| Coding and bug fixes | I used Sol 6.1 almost exclusively; Astra wasn't necessarily better and felt much slower |
| Wild Skies work | Claude (Opus 5.5) did it |
| Testing in Roblox Studio | Codex could run Studio on my machine; the cloud setup couldn't |

### Boat artwork needs the right boats

I tried Argon on a Wild Racing boat-race image. The first result used generic boats, which missed the point: I wanted artwork that represented the game I was actually building. It took three prompts to get closer. By then I could recognize some of the boats, but I still wasn't sure all of them were right, and getting closer isn't the same as finishing the job.

That was especially frustrating because I already had five reference images that ChatGPT had made with the correct boat models. The test that mattered was whether the image matched the existing game, not whether it looked like a plausible boat race.

[Watch the boat artwork discussion from 2:03](https://www.youtube.com/watch?v=7SbAqizIdzM&t=123s)

### Two tracks through one landscape

My vision for the world was one track running above another, with both passing through the same landscape, so players on one route can see people on the other. I compared landscape images from Sol 6.1 and Astra, both set to High. One version was missing mountains and waterfalls that were part of the scene I wanted, and a waterfall without the surrounding mountains wasn't the world I had in mind. The difference was big enough to change which tool I'd use.

That's where I preferred Astra. I described using it for game physics and world-building, even though it used more of my allowance. This was a rough comparison of landscape images, not a measured physics test.

[Watch the landscape comparison from 10:37](https://www.youtube.com/watch?v=7SbAqizIdzM&t=637s). Later in that section I explain the idea of tracks running above and below each other.

### Sol for fixes, Claude still in the mix

For coding and bug fixes I was using Sol almost exclusively. Astra didn't necessarily give me better results there. It could still take several prompts, used more of my allowance and felt much slower than Sol 6.1. So I kept Astra for the places where the extra effort made a visible difference to the world.

Claude was still part of the game work too. I credited Opus 5.5 with the Wild Skies work I'd just done, without switching to Astra for it. Whether it would have handled the overlapping-track landscape as well is an open question I didn't test.

### The game still needs Roblox Studio

Where the work can be checked matters. Codex could launch Roblox Studio and test things on my machine. The cloud setup I was discussing could handle code and syntax checks, but it couldn't run Studio for the in-game checks I needed. Fixing a bug and seeing the game run are both part of the job, and they don't always happen in the same place, so local tools stayed relevant even when cloud coding worked well.

[Watch the full October 26 recording](https://www.youtube.com/watch?v=7SbAqizIdzM)

## Where the project is headed

The direction is a clear activity to start with, courses that are fun to drive and more reasons to keep playing. Tidal Caverns adds a course to that plan, Wild Skies adds a different kind of game within the project, and in Wild Rebellion, the goal is that a player can find a next step, choose it and get back to seeing the world.

*Updated December 23, 2026: this guide combines 3 earlier posts on this topic.*
