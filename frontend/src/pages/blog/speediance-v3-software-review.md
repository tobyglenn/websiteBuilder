---
layout: "../../layouts/MarkdownBlogPostLayout.astro"
title: "Speediance V3 Software Review: Safety Start and Partner Mode"
description: "My history of Speediance's V3 and V3.1 software: what improved, Safety Start, cable retraction, partner mode from V2 to V3, and partner custom workouts."
date: "2026-01-27"
updated: "2026-12-23"
categories: ["Reviews"]
tags: ["Speediance", "V3", "Safety Start", "partner mode", "software update", "smart gym"]
image: "/images/blog/speediance-v3-software-review.jpg"
author: "Toby Glenn Peters"
---

Speediance's V3 software was better than 2.x but rolled out rough: a cleaner interface, faster eccentric controls and fewer ads, but a worse Free Lift screen, a Free Lift partner mode that disappeared, and a Safety Start button that didn't work on my 2S at first. V3.1 in February 2026 fixed the scariest problem, surprise weight increases, while adding Safety Start tradeoffs and looser cable retraction. Then in August 2026 Speediance quietly shipped the feature I'd asked for the longest: partner mode for custom and AI workouts.

This guide keeps that whole software history in one place, version by version, with the dates I tested each one. None of it describes what later updates do, so check the software on your own machine and the current release notes before buying based on any of this.

## Version timeline at a glance

| Version / date | What changed for me | Verdict |
| --- | --- | --- |
| V2 (my original Gym Monster) | Free Lift partner mode: different weights on each side at the same time | Useful idea, unfinished details |
| V3 (January 2026) | Cleaner UI, faster eccentric setup, fewer Workout Plus popups; Free Lift partner option removed; Safety Start button visible but unusable on my 2S | Upgrade, but not a clean win |
| V3.1 (February 2026) | Progressive overload prompts, Safety Start working, Free Lift partner mode back in a reduced form, slower cable retraction | Better software, one questionable new behavior |
| August 2026 update | Partner option for custom and AI-generated workouts; L/R cable level labels replaced by body-based descriptions | Biggest improvement since I bought the machines |

## Context: how much I'd used these machines

By the time I reviewed V3 in January 2026, I had lifted more than 1.1 million pounds on Speediance (1,143,000 pounds when I recorded that video), after previously logging more than 10 million pounds on Tonal. For the way I trained, Speediance was a real upgrade: it costs less, gives me more flexibility, and does things Tonal can't because of its dual-motor setup. I had two units: a Speediance Gym Monster 2S and my original Speediance downstairs.

## Speediance V3: what got better

### Cleaner interface and faster eccentric controls

V3 looks cleaner and more modern than the old 2.x software, and some practical controls are easier. Eccentric mode is the best example. In the old software, changing eccentric settings meant tapping plus buttons repeatedly or trying to land a wheel-style control exactly where you wanted it. In V3, maxing eccentric weight is faster. I used max eccentric constantly inside custom workouts, so that mattered. Just as important, the settings stick after setup. Reapplying max eccentric to every exercise every time would have been a dealbreaker.

### Fewer Workout Plus ads

Before V3, Speediance could feel like it was trying to sell you something every time you turned it on. V3 toned the Workout Plus popups down a lot, and V3.1 removed the main-screen popups. The machine should open into training, not an upsell. The community complained and Speediance listened, which deserves credit.

## Speediance V3: what got worse

### The Free Lift screen

V3 changed Free Lift to match the rest of the workout screens. Consistency sounds good, but it's worse in practice. Controls that used to be easy to reach moved, buttons now sit at the bottom of the screen, and some controls show up where they aren't useful. For example, a barbell/dumbbell accessory button appears in regular workouts even when it doesn't do anything meaningful. That's not just clutter; it makes the interface harder to understand.

### Partner mode removed from Free Lift

The biggest V3 miss was removing the partner option from Free Lift. Partner Free Lift was one of the most distinctive things Speediance could do: the dual-motor system lets two people use separate sides independently in a way Tonal's single-motor design can't. Speediance showed it off in early demos because it was novel. Losing it in a major refresh was hard to understand, even though Speediance said it was bringing partner mode back.

Partner workouts weren't completely gone in V3. In Speediance's existing program workouts, you could still switch from solo to partner and pick another account. But that didn't touch Free Lift, and it didn't solve the bigger family problem (more on that below).

### Safety Start on my 2S: a button that didn't work

V3 introduced, or at least prepared for, Safety Start. On my 2S the button appeared but didn't work, because my firmware was too low and the newer firmware wasn't available to me yet. I suspected it was tied to a staged firmware rollout. Speediance indicated that some features, including Safety Start and Pilates-related functions, were limited to the newer Gym Monster 2 and 2S because of hardware requirements.

I'm not automatically upset by hardware limits. Free updates don't have to bring every feature to every old machine forever; Tonal did something similar when Aero Row required Tonal 2 for its real-time calculations. My problem was the wording. Calling something a safety feature and then saying older hardware won't get it is a marketing problem waiting to happen. If it's really about locking the arms or supporting a new movement mode, call it arm locking.

## Partner mode history: V2 vs V3

### What V2 Free Lift did

I kept an original Gym Monster on V2 to show the older interface. In my demo, my daughter used 8 lb while I used 44 lb, and the display showed separate traces for each side. It made the feature easy to understand: two people could share one machine without using the same resistance. That's a description of the session I recorded, not an exercise prescription for children.

It was already limited in V2:

- Activity wasn't cleanly attributed to two separate logged-in profiles, so it was weak for anyone who wanted independent history and progression.
- Bluetooth controls could affect both sides when I wanted to run one side on its own.
- Barbell mode didn't behave like a normal single-user session once a bar joined both cables.

| Question | My V2/V3 observation | Why it matters |
| --- | --- | --- |
| Could two people lift at once? | V2 Free Lift allowed different weights on each side | That's different from taking turns in a shared workout |
| Did both people get useful records? | Profile attribution was limited in my demo | Two resistance values don't guarantee two training histories |
| Could I use the bar normally? | Barbell control was restricted in that mode | A bar joining both cables changes things |
| What changed in V3? | The Free Lift partner option was missing in the build I checked | A version-specific finding |
| Is assist mode the same thing? | No | Help during a set is a different need |

### Assist mode is a separate question

My recordings also covered assist modes, which I found practically useful. Assistance changes how a set behaves; partner mode changes how people share the machine. If you want help finishing a hard set, test the assistance behavior conservatively. If you want two people training with separate settings and records, evaluate the partner workflow.

### What a complete partner workflow needs

I didn't want the imperfect V2 version restored as-is. A feature can deserve to be kept and still need real work. What I wanted:

- independent control of each side,
- clear profiles, so I know whose set is being recorded,
- accurate per-person records and progression,
- explicit handling of accessories, so I know which side a button activates and what's allowed when a bar connects the cables.

### The Workout Plus family plan problem

Speediance sells Workout Plus with family messaging, but in January 2026 paying for the family plan didn't let you train through your own custom workouts as a family. You couldn't run the custom workouts you built properly with your spouse, or combine two people's goals into one shared workout. Workout Plus was $25 a year when I recorded the V3 video. I said I'd gladly pay that if it let my wife and me run my custom workouts together, but at the time it added extra profiles, not a way to train together.

What I asked for: shared custom workouts, partner Free Lift tied to real user profiles, and ideally a Wellness Plus workout that merges two people's goals into one session. The name and imagery promised more than the features delivered.

## Speediance V3.1: Safety Start, retraction and overload prompts

I tested V3.1 on the Gym Monster 2S with the newer firmware over several workouts. You can [watch the V3.1 demonstration and read the transcript](/video/ZbEstduW90I/). My verdict was split: some long-standing problems got genuinely better, but Safety Start brought tradeoffs worth understanding before you rely on it.

### What Safety Start actually does

Safety Start sets a minimum retraction point. You pull the cable to a chosen start position and confirm it, and during the set the cable won't retract past that point. It is not a limit on how far the cable can extend.

That can help in exercises where a heavy load could pull you back toward the machine, or where the start position is awkward, heavy or unstable. It can prevent the sudden pullback some users complained about when the machine applies load too quickly.

The cost is range of motion. Set the start too far out and you've shortened the movement before the set begins. On cable flies, rows, or anything where a deep stretch matters, it can quietly turn a full movement into a partial one. In practice it looked less like a general safety feature and more like the technical foundation for upcoming Pilates-style modes, and those compromises show up in normal lifting.

### Why I rarely wanted Safety Start on

I like digital resistance because the machine gives me the stretch, pulling me into full range under control, and because it makes eccentric loading easy. My injuries on free weights happened while the weight was coming back down, not while I was pushing it up. The heavy, controlled return is a big part of why I recommend these machines. Limiting range on every set, especially while doing top sets on every exercise, works against that.

Here's how I ran my sets in early 2026:

- **Warm-ups:** stamina mode at 20 RM for 13 reps, bringing the handles all the way back to the machine with the weight still on. If you can't do that in a warm-up, it isn't a warm-up.
- **Working sets:** the one-second pause, letting the machine turn the weight off.
- **Sound:** coaching and music muted, system sounds on, relying on the rep dings and set-end sounds.
- **Failure sets:** bringing the handles back slowly with the weight active, touching the machine's rubberized stoppers and letting the system shut the weight off.

That last one is a favorite difference from Tonal, where bringing the arms back under load could trigger warnings because it was effectively plastic hitting plastic. Speediance is more tolerant, which made failure sets feel safer and less awkward.

Someone online said the weight didn't turn off for them and they got hurt. As of February 2026, across two machines and more than a million pounds, it had never failed to turn off for me. If it ever did, I'd let go of the handles. The attachments are rubber padded, and I value my spine and shoulders more than the machine.

My rule for most lifters: don't use Safety Start by default. Use it only when a specific exercise creates a specific start-position problem. If it shortens your range or keeps you from learning to control the cable, it's probably hurting your training more than helping. For working sets I could see an argument on a few heavier movements, but even there I preferred the pause and a controlled return. It may turn out essential for Pilates; that's a different use.

### The cable retraction problem

The bigger V3.1 issue was that the new firmware seemed to slow or change cable retraction across the board. On my 2S, the cables didn't retract as cleanly as before, or as cleanly as my original Speediance downstairs. The cable could slack, fold or lag behind the movement.

Slack cable around a digital weight machine is something you don't want to normalize. It can cause tangles, awkward resets and possibly damaged cables if the machine keeps moving under poor tension. It didn't stop me from lifting. During sets I rarely noticed, because I kept the cable under tension and returned it deliberately. It jumped out when changing rail positions or moving the arms quickly between exercises, where retraction felt too slow and too loose.

If you update and suddenly see more slack, you're not imagining it. Watch for it, and be deliberate when returning handles or moving the arms. I expected Speediance could tune it in firmware, but cable behavior needs to feel predictable every time.

### Progressive overload prompts: the best change

The best part of V3.1 was the improved progressive overload prompting for bilateral handle movements and bar movements. Instead of silently throwing a heavier weight at you, the machine prompts you to accept the increase, sometimes with multiple options, and lets you decline.

That's a big deal. Unexpected load is one of the scariest things a digital weight machine can do. When it raises the weight without a clear prompt, it stops feeling smart and starts feeling unpredictable.

Unilateral movements still needed work. The machine could still seem to treat one side differently, apply an unexpected progression, or ignore the setting that's supposed to keep both sides based on the latest one-rep max. That looked like a bug, not a design choice. In my February 18 follow-up, the overload prompts were still the best change and the fix still didn't cover unilateral movements.

### Free Lift partner mode came back, but reduced

V3.1 brought a version of partner lifting back to Free Lift within about two weeks of V3. It wasn't the feature I wanted back, though. The ability to turn each side on and off independently, the way I used it before, was gone. That matters for real partner training: if one person is lifting while the other sets up, spots, adjusts or uses a different load, independent side control is a legitimate safety and usability feature.

The bigger gap was still partner mode in custom workouts. Two people sharing a Speediance should be able to run a custom workout together, log each person properly and assign loads per user. Tonal had that kind of shared-training concept for years. As of February 18, Speediance still hadn't added it.

### Other V3.1 UI notes

- Speediance got much better at explaining what changed in each update instead of hiding everything under vague bug-fix notes. That told me it was listening.
- Arm position guidance was still buried too deep. You often needed several taps and sometimes a scroll to find the rail level. With as many adjustment points as Speediance has, the required level should be right on the exercise screen.

### Should you have updated to V3.1?

If you owned a Speediance 2 or 2S, V3.1 was probably an upgrade over V3.0: overload prompting, no popups and a company clearly listening. But Safety Start isn't a magic safety button, and the retraction needed tuning. I'd keep lifting, use Safety Start sparingly, watch for slack cable and return the handles deliberately.

## August 2026: partner custom workouts finally arrive

After asking for it the whole time I'd owned both devices, Speediance delivered partner custom workouts in August 2026, in a quiet version update with no press release or announcement.

### What changed

Partner workouts already existed in the regular library: pick a guided session and both people hop on. But as soon as you went into a custom workout, especially an AI-generated one, the option disappeared. That was baffling given that the AI workout marketing literally shows a family working out together. You had to choose between following your own structured plan alone or a generic library plan together.

### How partner custom workouts work

1. Open one of your custom workouts.
2. Choose **solo** or **partner**.
3. Tap **partner** and add another logged-in user.

That's it. Solo is still the fastest way through a session when you're short on time. Partner is the choice when you want a shared session without giving up each person's own progression data.

It also works in AI-generated sessions if you subscribe to the AI system, so a partner can follow your AI plan alongside you. And it isn't paywalled. Earlier in the year I'd actually suggested to Speediance that they could gate it behind the AI subscription to give that product more pull. I'm glad they didn't. If partner workouts only worked inside AI flows, the system would have to merge two people's goals, weights and progression, a wildly complicated engineering problem. Instead they just put the button there and let people decide.

### Why it mattered

I called it probably the biggest improvement to the Speediance ecosystem since I bought my units. Not new hardware or a new exercise, but a change in how the machine fits a household. A home gym isn't really a home gym if only one person uses it. When two people can train at the same time on a plan tailored to their own goals, the value roughly doubles.

For my wife and me, it changed days when one of us wanted a heavy session and the other a lighter volume day. Before, we'd skip the partner option or just freestyle. With the update we could both run one structured plan that accounted for both of us. That's the difference between "we happen to be working out at the same time" and "we're training together."

### The regression: cable position labels

My wife was immediately furious about one change in the same update. Speediance removed the markings that told you which L or R level to use for each cable height and replaced them with a description of the height relative to your body. A bottom cable exit is easy, since there's only one place it can go. But for something like an abdominal-level movement, the screen used to give the exact numbered slot. Now it describes where it is on your body, which may be more intuitive for beginners but makes exact placement harder for experienced users.

What I'd pushed for in feedback was the opposite: keep the L/R indicator and pin it permanently on screen, for example on the mini exercise card that pops up between sets. Instead they removed the easy reference and replaced it with something that needs more interpretation mid-set. It's a classic case of one person's fix becoming someone else's friction.

### The Pilates set

Speediance sent over its Pilates set for us to try. I didn't know they did that for people in the community, but others in the Speediance online community confirmed the same thing. When I realized it wasn't a permanent loan, I bought the Pilates set myself.

My verdict, based mostly on watching my wife use it: if you want Pilates, it's a good purchase; if you don't, it's an easy pass. She seemed to get an effective workout from it, and the build quality matches the rest of the Speediance ecosystem.

One wrinkle: the Pilates software update took about 30 days to reach my original Speediance. The 2S had it out of the box, but the downstairs unit needed me to contact customer support before it was pushed. If you're on an older unit waiting for a feature, it's worth asking.

## Who Speediance is not for

One buyer caveat kept coming up in the community: if someone in your household specifically wants a polished, guided, female-coached experience in English, Speediance may not be the right machine.

Speediance builds workouts from individual movement videos, and the coach options vary by movement and language. There is a female coach with broad exercise coverage, but in January 2026 the broadly available female-led videos were in Spanish. If you mute coaching audio like I did, that may not matter. I actually thought some of those videos were better produced than the older English clips, with more camera angles and cleaner visuals.

That's an area where Tonal still clearly wins. Tonal invested heavily in studio production, instructor-led programming and guided classes. I didn't use much of that because I mostly trained through custom workouts, so I was paying for production value I didn't need. But for people who want coaching, encouragement and a class-like experience, Tonal has the more mature content ecosystem.

## My overall take

| V3-era change | Better or worse |
| --- | --- |
| Interface looks | Better |
| Eccentric adjustments | Faster |
| Workout Plus ads and popups | Much better |
| Free Lift screen | Worse |
| Partner Free Lift | Removed in V3, back in reduced form in V3.1 |
| Progressive overload prompts (V3.1) | Much better for bilateral moves, unilateral still buggy |
| Cable retraction (V3.1) | Worse |
| Safety Start messaging | Handled poorly |
| Partner custom and AI workouts (August 2026) | Finally added, no paywall |
| Cable L/R level labels (August 2026) | Worse |

V3 showed the difference between shipping a lot of software and shipping the right software. The community needed better partner training, better custom workout support and clearer family features more than a prettier interface. By August 2026, Speediance had delivered the partner piece.

What I kept coming back to is that Speediance has excellent hardware and a company that does seem to listen, which I didn't always feel with Tonal. It kept improving without locking useful features behind a mandatory subscription, and it stayed recommendable compared with systems that require a forced membership. For how I trained, through custom workouts and caring more about resistance behavior than instructor production, it was the better fit.

If you're comparing models, see my [Speediance model comparison](/blog/gym-monster-2-vs-original/). For solo workout settings like unlimited sets and eccentric mode, [my Speediance settings guide](/blog/speediance-spotter-modes-explained/) covers that more specific question.

*Updated December 23, 2026: this guide combines 4 earlier posts on this topic.*
