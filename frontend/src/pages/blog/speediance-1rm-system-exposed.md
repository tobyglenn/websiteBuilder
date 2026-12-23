---
layout: "../../layouts/MarkdownBlogPostLayout.astro"
title: "Speediance 1RM, Weight Accuracy and PR Glitches Explained"
description: "I explain how Speediance sets weights: the 220 lb Customize cap, estimated 1RM, the PR glitch, how 40 lb compares to Tonal, and a bench clip tip."
date: "2025-11-21"
updated: "2026-12-23"
categories: ["Training Tips"]
tags: ["Speediance", "1RM", "weight calibration", "Tonal", "home gym", "strength training"]
image: "/images/blog/speediance-1rm-system-exposed.jpg"
author: "Toby Glenn Peters"
---

The number on a Speediance screen is not always the number you think it is. The Customize box, the weight a dynamic workout picks for you, the estimated 1RM and your PR history are four different things, and most of the confusion I've seen (including my own) comes from mixing them up. This guide pulls together everything I've tested and written about Speediance weights: how the machine picks a load, why a 40 lb setting doesn't feel the same on every smart gym, how to fix a stored strength score that's too low, a reported PR glitch, and one small setup habit for the bench press.

Everything here describes the software as it behaved when I tested it. Menus and progression logic can change with later releases, so check your own version before assuming it works the same way.

## The short answer: which number is which

| Value on the screen | What it means | What not to assume |
| --- | --- | --- |
| Customize entry | A load you request manually | That its input ceiling is the hardware ceiling |
| Dynamic-mode target | A load the software calculates from exercise settings and an estimate | That every mode will choose the same load |
| Estimated 1RM | A calculated strength estimate from your performance | That the machine physically delivered that number |
| PR entry | A recorded result for a particular exercise and session | That every partial or interrupted set creates one |
| Free Lift setting | A load you select directly in that mode | That it proves all custom-workout paths behave the same way |

## Is the Speediance 2S capped at 220 lb outside Free Lift?

In November 2025 I looked into a report from an owner who entered 260 lb through Customize and watched the value snap back to 220 lb. I had already shown heavy loading in Free Lift, but that didn't answer what happens inside a programmed workout, so I set up a separate test instead of treating the two modes as interchangeable.

On the version I tested:

- The manual **Customize** field capped the entry at **220 lb**.
- **Dynamic modes** used the exercise's estimated 1RM plus the selected rep or training settings to calculate a working weight.
- Those calculated targets **could exceed** the 220 lb manual-entry ceiling on the 2S.

That explains the apparent contradiction. A limit in the Customize input box is not necessarily the machine's resistance limit. It does not mean you should try to force a higher estimate or work around a software limit. The load still has to suit the exercise, the equipment and the person lifting it.

If you want to see what heavy loading looked like in practice, my [first look at the Speediance 2S](/blog/speediance-2s-first-look-review/) covers a 260 lb pulldown test. That was an observed loading session, not evidence that any 1RM formula is accurate.

## How Speediance estimates your 1RM

In the exercise statistics I inspected, a deadlift set of **195 lb for 13 reps** corresponded to an **estimated 1RM of 293 lb**. That is a calculation from a set. I did not lift 293 lb for a single rep.

Another entry showed **no PR** after I attempted a heavier set but completed fewer reps than the prescribed target. At first that made the system look inconsistent. The important detail was that the two records didn't describe equivalent completed sets. A later completed set produced an updated estimate.

What the test showed is that exercise history and set completion matter when you're trying to understand the next workout's suggested weight. It did not reveal the exact formula or every internal rule Speediance uses.

### Why a big estimated 1RM is not a capacity claim

A formula can infer a larger single-rep number from a high-rep, submaximal set, and that number can be higher than the resistance the machine can actually provide. The estimate doesn't create extra physical resistance.

Keep three questions separate:

1. What load did the machine actually apply?
2. How many reps did you complete?
3. What estimate did the software display afterward?

Reporting only the estimate makes an ordinary training log look like a hardware claim it doesn't support.

## Is 40 lb really 40 lb? Speediance vs Tonal vs a dumbbell

In September 2025 I ran a simple feel test: the same bicep curl at the same 40 lb setting on a regular 40 lb dumbbell, a Tonal and a Speediance.

- **Dumbbell:** the reference point. Gravity sets the load, and the curl gets easier near the top because of the forearm's lever arm.
- **Tonal:** 40 lb felt like about **60 lb**, maybe a touch more. The reps were a grind, the lowering phase was a fight, and my forearms were cooked in a way no 40 lb dumbbell curl had ever done to me.
- **Speediance:** 40 lb felt close to the dumbbell. Not identical, because no digital system perfectly mimics free weights, but the reps and the fatigue matched what I'd expect from 40 lb of iron.

So on my two machines, the same number on the dial felt roughly half again as heavy on one as on the other.

### Why digital pounds don't match between brands

I don't have a lab answer, but a few things plausibly explain it:

- **There's no universal digital pound.** The original Speediance range was 0 to 220 lb and Tonal's was 0 to 200 lb, and my impression was that Speediance's 0 to 220 lines up with Tonal's 0 to 200. Motors, cable routing, friction and how force is applied through the range of motion aren't standardized across brands. A pound is "a pound on this machine."
- **Constant tension instead of a free-weight curve.** A dumbbell is hardest at one point in the curl and easier at the top. Many digital systems hold the load fairly constant, so you get more resistance than a dumbbell where you're strongest.
- **No momentum.** You can't swing a motor-driven weight to get it moving. The force is the same from the first millimetre to the end of the rep.
- **Friction and compensation.** Every pulley adds a little friction. If the software doesn't fully compensate for internal cable routing, 40 lb of motor force can feel heavier at the handle. Tonal's motor is constantly pulling, and many users describe its heavy eccentric (lowering) phase as feeling about 20 to 30% heavier than traditional iron. Speediance seems to have tuned its output to feel more like traditional cables.

### What that means for tracking your lifts

- **Stay within one system.** Treat your smart gym's numbers as a relative score and track progress against that machine.
- **Recalibrate when you switch.** If you move between a smart gym and a regular gym, give yourself a week to find a new baseline. Your Tonal PR is not your barbell PR.
- **Use effort, not just pounds.** Rate of perceived exertion (RPE) is a better guide than absolute weight when you hop between platforms.
- **Don't panic about a drop.** If 40 lb on Tonal turns into a warm-up on a Speediance or with dumbbells, you didn't lose strength. You changed measuring systems. If Tonal feels heavier, you were probably doing more work.

## Why Speediance keeps giving you weights that are too light

If guided workouts keep serving warm-up weights, the problem may not be your strength. It may be what the machine has stored about you.

Here's how it appears to work. Guided programs start by nudging you toward default weights. After that, the platform leans on your personal strength profile, which is tied to a **movement-specific estimated 1RM**, not one overall score. Curls, rows, presses and squats can each carry their own estimate, and a result logged in one session can shape recommendations in another.

That creates a loop:

1. The system logs the reps and load you completed.
2. It estimates your 1RM for that movement.
3. It uses that estimate to pick future weights.
4. You keep seeing low weights because the stored estimate stays low.

This tends to happen when you:

- Played it safe in your first few sessions while learning the machine.
- Accepted a low default without adjusting it.
- Notice only one movement is off (say, curls or shoulder press) while others look right, which fits the per-movement estimate idea.
- See Custom workouts reflect your real strength while guided programs still recommend lighter loads.

### The fix: give the system better data

If a recommended weight is clearly too low, **manually raise it to a realistic working load and complete the prescribed reps cleanly**. For example, if a movement is stuck at 10 lb because of old or incomplete data but you know your real working weight is 30-plus lb, don't keep repeating 10 lb sets and hope the algorithm catches up. Make one clean correction and let it recalculate from the stronger performance. The app doesn't know what you meant to lift. It only knows what you actually lifted.

Do it sensibly:

- Pick a weight you can handle with good form.
- Make the jump on purpose, not recklessly.
- Finish every prescribed rep, so the system gets a clear signal.
- Check whether the next session's recommendations improve.
- Repeat only if the first correction only partly fixed it.

If you overshoot and fail reps, you feed messy data straight back in. The goal is to teach the machine your actual strength, not to test your ego. And don't inflate an estimate or attempt an unsafe load just to get a bigger number offered next time.

## The Speediance PR glitch: when a warm-up weight sets your working sets

A user reported this sequence on dumbbell curls:

1. They used **Customize** to set the curl to **10 lb** as a warm-up.
2. They went into **dynamic mode** and added dumbbell curls at the weight they wanted for work sets.
3. They expected 10 lb for the warm-up and **33 lb** for the work sets.
4. The machine set the **working sets to 10 lb** as well.

That looks like the software treated a temporary warm-up entry as a real performance marker, possibly a new PR-related reference point. My reaction at the time was that it seemed like a software glitch. Whatever is happening internally, the outcome is the same: the machine didn't keep "warm-up load" and "training load" separate, and for the person lifting, that distinction is everything.

### Did they do a strength assessment first?

That was the big unanswered question, and it changes the diagnosis:

- **If they had done the assessment,** the machine should already have had a baseline for curls. A warm-up entry overwriting it would point to a real logic problem.
- **If they hadn't,** the 10 lb entry may have been the only weight signal the system had for that movement. That's still poor design, but it's a setup-flow problem more than a confirmed PR glitch.

I never saw the full support thread or account history, so I can't say which it was. One good sign: the Speediance team reportedly contacted the user directly and moved the conversation into direct messages to work through it. That helps one owner. A fix or a clear explanation of the intended behavior would help everyone.

### How to avoid it

- **Do the strength assessment first** if your machine offers one, before customizing movements heavily.
- **Check the working weight before every work set.** A few seconds can save the session.
- **Be careful using Customize for warm-ups.** A temporary change may have wider effects than you expect.
- **Watch isolation movements** and any exercise where the machine has little history. This report was about dumbbell curls, which doesn't prove it's limited to them.
- **Write down what you did** if it happens: assessment status, exercise, custom weight entered, dynamic mode behavior and what weight loaded. That gives support something to reproduce.
- **Look for patterns.** Once could be an edge case. The same result after the same steps is a stronger sign of a systematic bug.

## How to troubleshoot a missing PR or a strange target weight

1. Note the exact machine model, software version, exercise entry and training mode.
2. Compare the prescribed reps with the reps actually recorded for the set.
3. Open the individual exercise history, not just the session summary.
4. If an expected PR is missing, document the target, the completed reps and the displayed result.
5. Send support a report that makes the mismatch reproducible without you having to do another maximum effort.

If a set ends automatically at the rep target, that's a separate behavior from the manual weight cap. Check the Unlimited Sets setting, which I cover in my [guide to the Speediance spotter modes](/blog/speediance-spotter-modes-explained/).

### Check progression over time

My earlier reports also questioned whether automatic progression was behaving as expected in the software I had then. One corrected estimate doesn't prove every future workout will increase appropriately. Track completed sessions and compare their suggested loads before you draw a conclusion either way.

## A bench press setup tip for the Speediance ring clip

This one is small and came from a short clip with rough auto-captions, so take it as a habit change, not biomechanics research. The ring clip is the little Bluetooth controller many owners use to start and stop the weight. On the bench it has to be on the bar and ready before the cables engage.

**What I used to do:** get my grip set, then hold the clip on my index finger and try to click it shut with my other hand while it dangled. It worked eventually, but I'd lose upper-back tension, my shoulders would drift forward, and I'd waste the first 10 to 15 seconds of the set getting tight again. Fumbling with a clip while the cables start to pull is a bad way to begin a set.

**What I switched to:** bring the clip into position on the bar and press it shut by rotating my thumb from the outside. My palm stays on the bar, my wrist stays neutral, and the click happens as part of the grip instead of as a separate two-handed job.

Why it helped:

- Both hands stay engaged, so the upper back stays tight.
- There's less fumbling and less to think about before a heavy set.
- The setup is the same every set, so the only thing that changes is the weight on the screen.

How I practised it:

1. Set up on the bench as if to press: feet, back, shoulder blades and grip. Ignore the clip.
2. Bring the clip over the bar where you want it, thumb on the outside.
3. Rotate the thumb outward and click it shut without moving anything else.
4. Pause for a beat, then unrack.

I ran that sequence with zero weight for a couple of sessions before I trusted it under load. After that it felt automatic.

## My takeaway

Know which number you're changing. Customize, dynamic targets, PRs and estimated 1RM are part of the same training system, but they aren't interchangeable, and a smart gym's pounds aren't the same as another brand's pounds. Once I separated them, the 220-versus-260 question became easy to explain, and most of the "the machine is wrong" moments turned into "the machine learned the wrong thing from me." Trust the tech, but check the load.

*Updated December 23, 2026: this guide combines 6 earlier posts on this topic.*
