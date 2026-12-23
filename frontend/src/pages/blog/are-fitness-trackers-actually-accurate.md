---
layout: "../../layouts/MarkdownBlogPostLayout.astro"
title: "Are Fitness Trackers Accurate? Garmin, Whoop and Apple Watch"
description: "I explain why fitness trackers disagree: Body Battery vs Whoop recovery, treadmill vs watch distance, active vs total calories, and how I read the data."
date: "2026-09-25"
updated: "2026-12-23"
categories: ["Wearables"]
tags: ["Fitness Trackers", "Garmin", "Whoop", "Apple Watch", "Body Battery", "Calories"]
image: "/images/blog/are-fitness-trackers-actually-accurate.jpg"
author: "Toby Glenn Peters"
---

Yes, fitness trackers are mostly accurate at what their sensors actually measure, and "not 100% perfect" doesn't mean useless. Most of the disagreement you see comes from interpretation, not measurement: two good trackers can answer different questions, use different time windows, or show a different kind of number entirely. Once you know which question each number answers, the disagreements become useful instead of confusing.

This guide covers the cases I get asked about most: Garmin Body Battery vs Whoop recovery, why Body Battery can look like it's "lying" after a workout, why your watch and treadmill disagree on distance, and why Apple Watch and Fitbit show such different calorie numbers. It ends with the story of why I kept paying for Whoop after a hospital visit.

If you want the original conversation behind the Body Battery and Whoop comparison, [watch the full episode on YouTube](https://www.youtube.com/watch?v=sAdj4fR5T6Y).

## The "not perfect equals useless" fallacy

The argument I see online goes like this: "Fitness trackers aren't 100% accurate compared to a clinical EKG, so they're all junk." When I actually read the peer-reviewed papers people cite for that, the conclusions usually say something different. Most studies show modern optical heart rate sensors are remarkably accurate for steady-state activity.

The perceived inaccuracy usually comes from mixing up two things:

- **Measurement:** did the sensor read your pulse correctly?
- **Interpretation:** what did the algorithm decide that pulse data means?

A device failing to read a pulse is very different from two devices using the same kind of data to reach different conclusions. Most bad takes about wearables live in the gap between those two.

## Garmin Body Battery vs Whoop Recovery

In September 2026 I was wearing both a Garmin and a Whoop. I was also sick, with my third bout of flu in about a year: coughing, fatigued and nowhere near a gym. Here's what they showed that day:

- **Garmin Body Battery:** 19%
- **Whoop Recovery:** 14% (deep red)

Both agreed I was physiologically wrecked. On a normal healthy day, though, Body Battery and Whoop's morning Recovery score can be wildly different and still both be "accurate," because they answer different questions over different time windows.

### Garmin Body Battery: a real-time fuel gauge

Body Battery, powered by Firstbeat Analytics, is a live read on your physiological resources. It weighs heart rate variability (HRV), stress, sleep and activity. Think of it as a fuel gauge: sit quietly and the drain slows or it even charges; a stressful meeting knocks it down. You can glance at it at 2:00 PM and see how much gas is left for an evening session.

### Whoop Recovery: a morning readiness gate

Whoop's Recovery score is a snapshot from your last stretch of slow-wave sleep, weighted heavily toward HRV and resting heart rate. It answers one question: how ready is your nervous system for a heavy cardiovascular load today? It doesn't change based on what happens at noon. A 100% Whoop score with a 50% Body Battery by the afternoon isn't a bug. It means you started the day fully recovered and have already spent half your energy.

### Side-by-side comparison

| Metric | Garmin Body Battery | Whoop Recovery |
| --- | --- | --- |
| Update frequency | Real time, 24/7 | Daily morning snapshot |
| Main inputs | Stress (HRV), activity, sleep | HRV, resting heart rate, sleep performance |
| Core question | How much capacity do I have right now? | Am I recovered enough to train hard today? |
| What it approximates | Total strain minus recovery | Autonomic nervous system reset |
| What 100% means | You're at full physiological capacity | Your nervous system is primed for high strain |

### Which one to use

If you want a live dial to pace your day, Body Battery is the better experience. If you want a go/no-go signal in the morning and long-term recovery trends, Whoop is built for exactly that. Most people I know who wear both treat them as complementary signals, not redundant ones: Garmin for pacing the day, Whoop for gating morning intensity.

## Why Body Battery can look like it's lying after a workout

I once finished what I thought was a normal strength session, looked down at my Garmin, and saw Body Battery at 5%. Five percent. The workout hadn't felt like it hollowed me out. It felt like a hard training day, not a "my watch thinks I'm about to die" day.

That's the thing nobody warns you about: a tracker can be telling the physiological truth and still contradict how you feel. Body Battery isn't a measure of how you feel. It's a measure of how your physiology appears to be recovering, based on whatever the algorithm weights most. Perceived exertion and physiological load don't always move together.

### What a very low reading actually means

- **It sees recovery load, not session quality.** A heavy compound lifting day will crater Body Battery even if you walked out feeling great. The metric doesn't know you hit a PR. It knows your HRV dropped and the metabolic cost was high.
- **Strength training hits it hard.** Plenty of people online assume the watch barely notices strength work compared to a 10-mile run. For my physiology the opposite was true. Cardio tended to nudge the battery down gradually, while heavy lifting kicked the floor out from under it, likely because of the load on the autonomic nervous system.
- **5% is the floor.** My watch only went down to 5%. On many Garmin models that's the functional floor; it won't show zero. So 5% can just mean "highly taxed," not "unable to function."

### How I used the number when I was training

The watch wasn't giving me bad data. It was giving me good data that I sometimes misread. It wasn't telling me whether I was tired; it was telling me whether my nervous system looked taxed. The days those didn't line up were the ones to pay attention to, because they could signal fatigue that hadn't shown up as soreness yet. These were the habits I built:

- **Compare it to how I felt.** Low battery and feeling terrible: rest, easy decision. Low battery and feeling fine: I took it as a trend to respect. I might still train, but I'd skip a true 1-rep max or extra volume that could set up a multi-day crash.
- **Watch the trend, not the absolute value.** 5% the morning after a brutal squat session is expected. 5% three days into a recovery week with nothing strenuous is a big red flag that could mean illness is coming.
- **Use it to schedule, not to decide.** My long-term plan was the tiebreaker between an easy and hard day, not the watch. If the data stayed low for a week, I adjusted the plan instead of pushing through. The watch is the smoke detector, not the fire chief.

Body Battery is one number trying to summarize a complex system, and it reflects decisions an engineering team made about what to measure and how to weight it. Treat it as one input alongside sleep score, HRV trends and your own check-in, not as a verdict. When I left the gym thinking a session wasn't that hard and then saw the battery in the basement, the watch was telling me the truth about recovery I hadn't started yet.

## Why your watch and treadmill disagree on distance

Your treadmill says 2.00 miles. Your watch says 1.80. Over a 20-minute run, that's the difference between 10:00 and 11:07 per mile for the same effort. Fixing it starts with knowing where each number comes from.

On a regular treadmill, the console reports distance for the moving belt. Your watch stays roughly in one place, so unless it's getting distance from a connected sensor or the machine, it has to estimate distance from motion. Garmin's Forerunner 265 manual explains that it uses the watch's accelerometer with GPS off. That's why holding the rails throws the estimate off. If you need the rails, use them and treat wrist distance as an estimate.

### Apple Watch: teach it your stride outside

1. On the paired iPhone, go to **Settings → Privacy & Security → Location Services → System Services** and check that **Motion Calibration & Distance** is on.
2. In the Apple Watch Workout app, record an **Outdoor Walk** or **Outdoor Run** on a flat route with a clear view of the sky. Apple recommends about 20 minutes at your usual pace, and you can spread that across outings.
3. If you walk and run at different speeds, give it time at each speed instead of only your easy jog.

That outdoor time teaches the watch how your stride changes with speed, and your next indoor run shows whether the gap shrank. Apple also has **Reset Fitness Calibration Data** under **My Watch → Privacy** on the iPhone, but a reset means starting calibration over, so collect good outdoor data first.

### Garmin: enter what the treadmill showed

1. Start Garmin's **Treadmill** activity.
2. On a Forerunner 265, let the *watch* reach 1.5 miles before you stop if you want to calibrate. A console at 1.50 and a watch at 1.40 won't qualify.
3. The first time, select **Save** to get the calibration prompt. On later qualifying runs, choose **Calibrate & Save** and enter the treadmill's displayed distance.

Check your own model's manual, because thresholds vary. The original Garmin Enduro, for example, uses a one-mile threshold. Also make sure the watch and treadmill show the same units, and compare distances from the same start and stop points.

### Pick one distance source and stick with it

For week-to-week comparisons, write down the console distance, elapsed time and incline on the same treadmill. Keep using the watch for your workout log, but don't compare a pace from wrist distance one week with a pace from belt distance the next. Calibrating against the console makes the numbers more comparable; it doesn't prove the belt is accurate. If you just want to know whether you're improving, one machine and one distance source beats chasing agreement to the hundredth of a mile.

## Why Apple Watch and Fitbit show different calories

Your Apple Watch Move ring says 520 calories. Fitbit says 2,120. Both can describe the same day. The first estimates energy burned through movement; the second includes the energy your body uses at rest. Before comparing two wearables, check which number each app is showing.

### Match the label and the time window

- **Apple Watch Move:** the red ring is a goal for *active* calories, not your daily total. It includes movement outside logged workouts.
- **Fitbit calories burned:** the daily estimate combines a resting baseline (basal metabolic rate) with activity data. That's why you can wake up to a nonzero calorie count without a workout.
- **Garmin daily total:** Garmin's Forerunner documentation gives a clear example: the daily calories widget on that watch includes both active and resting calories. A workout summary covers a different time window from the daily widget.

Here's the arithmetic with made-up numbers, not a device test: 1,600 resting + 520 active = 2,120 total. If 260 of those 520 active calories came from one workout, adding that workout to the daily total again counts it twice. If all you have is a daily total from one watch and active calories from another, you don't have enough for a fair comparison.

### Accurate heart rate doesn't mean accurate calories

A watch estimates calories. It doesn't directly measure the energy your body used. In a 2017 lab study of seven older wearables (Shcherbina et al., "Accuracy in Wrist-Worn, Sensor-Based Measurements of Heart Rate and Energy Expenditure in a Diverse Cohort"), the lowest device-level median error for energy expenditure across the tested tasks was 27.4%, compared with 2.0% for the device with the lowest heart-rate error. The researchers compared against indirect calorimetry, which estimates energy use from respiratory gas measurements. It isn't a ranking of today's watches or a correction factor for your workouts. It shows why good heart-rate agreement isn't the same as good calorie agreement.

### What to check before blaming the watch

1. **Compare like with like.** Same workout or same full day; active with active, total with total. If an app doesn't say which, check the manufacturer's documentation.
2. **Check the inputs.** Match your profile across apps, choose the workout mode that fits, and wear the watch snugly. Apple's accuracy guide also covers calibration and why some workout modes use different sensors.
3. **Separate movement from the calorie estimate.** For a repeatable ride or run, compare pace or power, elapsed time and heart-rate traces first. If those agree and calories don't, you've narrowed it to the calorie estimate, not proven which number is right.

I'd use one consistent calorie field as a rough trend and judge workouts by what's repeatable: route, time, pace or power. If you switch watches, expect the calorie baseline to change. A number moving on the screen isn't by itself evidence your workout changed.

## Why I kept paying for Whoop: the half-marathon in my sleep

This is why I still paid for Whoop despite its limits.

A few years ago, during the COVID era, I was training for another half-marathon. Life was incredibly stressful. I was dealing with shingles and a heavy workload, and my training sessions felt like moving through wet concrete.

One morning, Whoop told me I'd essentially run a half-marathon in my sleep. My strain was through the roof. I assumed the device was malfunctioning and went to start my 3:00 AM strength session anyway. After one set of seated overhead presses, I stood up and the world tilted. My vision swam and I nearly collapsed.

I checked my real-time heart rate on the Whoop: 160 bpm, standing still. I sat down, put my hand on my chest and confirmed it. My heart was hammering against my ribs like a trapped bird. I called my doctor, and they told me to come in immediately.

For the previous six months I'd been in and out of clinics with severe, unexplained stomach pain. I'd had $20,000 worth of tests that found nothing, and doctors told me it was stress or "all in my head." They were wrong. The hospital eventually found I have a heart valve that occasionally sticks shut. When it sticks, it forces the heart to pump against a closed door, throwing me into immediate AFib. That was the "half-marathon" Whoop saw while I was asleep.

The signal that mattered wasn't an AFib detection flag. Whoop has one now, but it doesn't always catch my specific type of paroxysmal event. The signal was the impossible data point: a huge cardiovascular load recorded while I was sedentary. The sensor accurately reflected what was happening inside me, even though the algorithm didn't know why.

## What I take from all of this

- **Imperfect isn't useless.** The sensors are generally accurate. The value is in how you read the gap between how you feel and what the data says.
- **Expect disagreement.** Body Battery and Whoop Recovery, wrist distance and belt distance, active and total calories: each pair answers a different question.
- **Context is everything.** One weird data point is noise. An insane data point paired with physical symptoms like dizziness, nausea or lethargy is a medical signal.
- **Load compounds.** My heart episode didn't happen in a vacuum. Shingles, sleep debt and overtraining were stacked up, and my trackers were flagging it for weeks before I nearly collapsed.

Don't throw your tracker out because it didn't match your friend's Apple Watch. Read the actual studies, not just headlines. If your numbers look insane and your body feels wrong at the same time, trust that combination.

### Bringing tracker data to a doctor

In September 2026, my own tracking showed a clear pattern while I was dealing with recurring flu: running made me significantly sicker within hours, low-intensity strength training seemed neutral, and high-intensity lifting produced the same respiratory symptoms as running. I planned to bring those specific observations to my clinician.

I'm not a doctor, and these devices don't diagnose disease. They give signals that are sometimes loud, sometimes subtle and occasionally wrong. Data without action is just trivia, so use these tools to ask your doctors better questions, not to replace them.

This is my personal experience, not medical advice. Talk to your doctor about your own situation.

*Updated December 23, 2026: this guide combines 4 earlier posts on this topic.*
