---
layout: "../../layouts/MarkdownBlogPostLayout.astro"
title: "Pokémon GO Automation: Trading, GBL, Gifts and Daily Routine"
description: "What my Pokémon GO automation toolkit does across real Android phones and iPhones, from trading and GBL to gifts, catches and a daily starter routine."
date: "2026-10-24"
updated: "2026-12-23"
categories: ["Build Logs"]
tags: ["Pokémon GO", "Automation", "Android", "iOS", "Open Source", "Daily Routine"]
image: "/images/blog/pokemon-go-automation-trading-gbl-gifts-and-more-aria-review.png"
author: "Toby Glenn Peters"
---

My Pokémon GO automation toolkit started as automated trading between two phones and grew into a set of workflows for GO Battle League, gifts, gym berries, reward catches, friend management, storage cleanup and raid planning. It drives real Android phones and iPhones by reading their screens, and since November 2026 a daily starter routine strings the morning jobs together in one order on each phone.

The interesting part is how the pieces work together. One phone can be working through GBL while another handles gifts and a third clears a reward queue, with a different workflow chosen for each device.

## Automated trading: where it began

Trading is still a core feature. You prepare the two phones, choose the Pokémon selection you want to use, and the trading workflow handles the repeated confirmation sequence for the selected pair.

- Supports Android-to-Android, iPhone-to-iPhone and mixed Android/iPhone pairs.
- Both phones must be connected to the same computer and configured for their screens.
- Trade costs and the game's restrictions still apply.

The project credits the original AutoTrader work by jonaro00 in its public README.

## GO Battle League, from entry to rewards

GBL automation covers entering the league, selecting a party, combat inputs, result screens and reward handling. Each selected phone plays its own matchmaking battles, so several phones can work through their battles at the same time.

A daily-run workflow coordinates the day's GBL allotment and restarts stalled legs, which gives the toolkit a longer-running option beyond a single batch. Available cups, reward screens and daily game limits still decide what can proceed.

## Gifts and gym berries

The gift workflow opens and sends gifts through the Friends interface on Android and iPhone. It:

- reads the friend list,
- skips rows pinned by a pending remote trade,
- uses the blue interaction halo to guide which gifts it opens,
- keeps sending to friends who can receive a gift while supplies last.

Gym feeding fits into the same routine. A phone already parked on an open defender's feeding screen can be routed to berry feeding instead, with a budget limiting how many berries it spends. There's also a berries-only option. Gift supplies, daily limits and the starting screen still matter.

## Reward queues and opened encounters

The catching workflow handles queued reward encounters and research CLAIM buttons on both platforms. It works through item rewards or Pokémon encounters, then reads the screen again to keep going through the queue.

It can also catch wild encounters you open manually. That automates the encounter itself. It doesn't navigate the map or find Pokémon for you.

## Friends and storage cleanup

- **Friend requests:** submitted from trainer-code lists on Android or iPhone, with attempt history so it doesn't repeat codes already recorded. The other trainer still decides whether to accept.
- **Friend removal (Android only):** identifies friends with no gift, no blue halo and a chosen friendship-heart threshold, lists the candidates first, then removes them only after explicit confirmation.
- **Pokémon transfer (both platforms):** works from a selection you deliberately prepare, needs a count or an explicit all-selection option, and asks for deletion confirmation. Transfers can't be undone, so reviewing the selection is part of using it.

## Raid team and candy planning

The raid-planning tool reads your collection and helps answer:

- which attackers you can field now,
- which individual Pokémon are worth Candy and XL Candy,
- what upgrades cost,
- which Megas are unavailable,
- which strong attackers you're missing.

It also gives Rare Candy and Rare Candy XL recommendations. It's read-only: it doesn't fight raids, power anything up, teach moves or spend resources. Stardust is reported, not treated as a spending budget.

## One launcher, different jobs per phone

The screen-based launcher ties it all together. Park each phone on the relevant screen and it routes that device into GBL, gifts, gym berries or catching. Different jobs run side by side, and unfamiliar screens or phones already busy with another command are skipped.

Configured computers can coordinate the work too. Named devices follow whichever computer holds their cable, while paired trading still needs both phones on one host.

| Platform | How it's controlled |
| --- | --- |
| Android | ADB |
| iPhone | The documented macOS, Xcode, Appium and WebDriverAgent setup |

## The daily starter routine

The daily starter, added to the public documentation on November 4, 2026, puts the day's repeated jobs in a consistent order: free Mega Evolution progress, buddy care, gifts, then the day's GO Battle League run. Each phone follows the same order, and several phones can run it alongside each other. The starter moves each phone between the right screens and hands it to the existing gift and battle tools, so a phone can reach its next job without waiting for every other phone to finish the same step.

It starts from a connected phone showing the game map.

### Step 1: Free Mega Evolution progress

It opens Pokémon storage, finds the tag named **mega**, and checks the Pokémon in it. It attempts a Mega Evolution or Primal Reversion when the button shows the energy icon with no number. If a number is present, meaning an energy cost, it skips that Pokémon.

Only one Pokémon can be Mega Evolved at a time, so each evolution replaces the previous one. The point of this step is daily Mega Level progress. It doesn't press the separate **LEVEL UP** control on the Mega Level page.

### Step 2: Buddy care

On the buddy's play screen it gives up to three berries, takes one snapshot, and pets the buddy until the mood ring is fully pink. Berry type and count are configurable; the default is Razz Berry.

It then reads the buddy profile for three results: a heart for giving a treat, a heart for playing together and a heart for taking a snapshot. Those are what to look for when you review a run.

### Step 3: Gifts

It opens the friends list and hands the phone to the existing gifts-only workflow, which opens and sends gifts according to its selection rules, available gifts and game limits.

### Step 4: GO Battle League

It returns to the map and starts the daily GBL workflow for that phone, which handles the day's battle allotment with the existing battle tool. Available cups, reward screens, connection quality and game limits still affect how far it gets.

### Run only the steps you need

The `--only` and `--skip` options pick the steps, and you can select specific phones instead of everything connected. That makes a small first test practical, for example checking the Mega and buddy steps on one phone before trying the gift and battle handoffs.

There are two preview options:

- **`--plan`** lists the configured phones and planned steps. It doesn't confirm the phones are connected or that anything will succeed.
- **`--dry-run`** navigates the Mega and buddy screens and reports what it finds. It doesn't evolve, feed, photograph or pet anything, and it skips gifts and GBL.

A dry run still moves through the interface, so start from the expected screen and watch it. Use explicit device names for a narrow test. The documentation warns that selecting all devices can also pick up connected Android phones that aren't in the private registry.

### Check what happened on each phone

If a step can't reach its expected screen, the starter reports it and moves that phone on to the next step. That keeps the sequence going, but it also means a phone reaching GBL isn't proof its buddy care worked. Check the results you care about: the evolution state, the buddy hearts, and the gift or battle outcomes.

The public testing guide separates code checks, plans, live screen observations and verified actions on physical phones, because each answers a different question.

## Limits and good practice

- These are screen-driven tools, so calibration and game-interface changes matter, and phone differences can affect results.
- Support isn't identical for every feature on both platforms.
- A documented feature isn't a promise that every device will finish it unattended.
- Start with a plan, try a narrow dry run and supervise the first real use.
- Keep device details, account information and run history in private configuration and state folders.
- Review the game's rules before deciding whether to use automation on an account.

The project's public workflow guide explains each feature, its options and its limits, and the project overview covers setup and the surrounding tools.

*Updated December 23, 2026: this guide combines 2 earlier posts on this topic.*
