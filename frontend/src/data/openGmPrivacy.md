Effective December 31, 2026. This policy covers Open GM Voice on Android, iPhone and iPad and the Mac App Store edition of Open GM. It explains what happens when you connect a Gym Monster running Open GM Helper or choose a separate Open Manager. Open GM is an independent project.

**You can explore without an account.** **Try Demo Mode** uses sample workouts, simulated machine controls and local example replies. Browsing and typing in the demo require no microphone or health access. The demo does not sync with your machine, Open Manager, Apple Health or Health Connect. If you turn on listening or diagnostics in the demo, those features still use your device as described below.

The apps do not require an account with the Open GM project. They have no advertising or analytics SDK. They do not sell data, track you across apps or use health data for advertising. The project does not operate a central inbox for your commands, workouts or records. **Your selected Manager, your machine and any services you enable can receive and store information.** Only connect to systems you trust.

### The Hub on your device

Open GM runs a training Hub inside the app. It does not open a server port. Your training log, food diary, measurements, plans, exercise notes, Coach history and any imported health records are stored in the selected Hub. Pairing another Hub does not move these local records. A Speediance sign-in is optional. Viewing or changing Speediance workouts, schedules and history uses your account with Speediance.

The Mac App Store edition uses a separate local sandbox, even if you have the direct Mac download. Its Hub uses the login Keychain for its storage key and any saved machine pairing. It offers a practice remote, on-device speech and planning, and encrypted Wi-Fi control of a separately configured Helper. It does not import Apple Health or Health Connect, install the Helper, program USB hardware, host another device’s Hub or run desktop AI subscriptions. The sections about these features apply only where offered. You select where to save exports and are responsible for any copies.

## What you choose to use

| Feature | Information and purpose |
|---|---|
| Nearby pairing | The phone apps search for a shared Hub when you ask. Machine setup separately looks for the Gym Monster on your local network. Pairing a shared Hub sends your device label, network address and temporary verification information to the Manager you select. After approval, it can retain the token label and usage dates. Machine pairing stays separate. |
| Remote | The app sends actions, parameters, request IDs, overlay preferences and optional screen taps to the paired helper. It reads machine state, including resistance and exercise information. While Auto Skip Rest is on, this includes how many rests it skipped and, if it did not find the End rest button, the names of the buttons on that rest screen. When you teach a control, its label and screen position go to the helper. |
| Machine setup | On iPhone, iPad and Android, you can save the separate Helper APK from the project’s GitHub release and select it in the app. The app checks the file and uses local Wireless debugging to pair with the machine you choose. After confirmation, it sends the verified file to that machine for installation. The APK runs only on the machine. The Helper can read and control the screen, draw overlays and use Android settings to restore touch control. Your phone and the Helper keep their own pairing keys. Your download stays in Files or Downloads until you delete it. |
| M5 Stick setup | On Android, setup reads the software on a Stick that you plug into the phone and saves a copy in private app storage before replacing it. The copy can contain settings of the old software, such as a Wi-Fi password. It leaves the phone only if you choose **Save a copy**. Trying the microphone shows its volume and keeps no sound |
| Mirror and machine audio | If allowed on the machine, the helper can send its screen and supported playback audio over Wi-Fi. Other people near either device may see or hear this information. Stop capture before opening private screens. |
| Dashboard and calendar | The app retrieves training summaries, plans, completed workouts and exercise sets from your Manager. When the Manager and helper are connected over Wi-Fi, notes, exercise names, setup hints, recent sets, personal bests and progress trends can also be copied automatically to the helper for on-screen cards. They can remain visible on a shared machine. |
| Coach | Outside Demo Mode, the Manager saves messages and replies. Built-in rules can change the plan, exercise notes and remembered preferences, including movements to avoid and injuries you mention. Review changes before training. Saving a plan to Speediance is a separate Manager operation. |
| Support | This policy opens on tobyonfitnesstech.com, which has [its own privacy policy](https://tobyonfitnesstech.com/privacy/). Earlier app versions open a copy on GitHub. Opening setup or public support connects to GitHub. GitHub handles visits and anything you post under [its privacy policy](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement). |

Open Manager can connect to Speediance separately for workout and account features. The phone apps use the Manager token and helper code. You can sign in to Speediance in the phone app. Your password goes to Speediance, directly or through your own computer, and is not saved. With no computer, Open GM runs its Manager inside the app and keeps your training, health and account data in the app's private storage on that phone, outside backups. When a phone and computer are paired and only one is signed in, the other receives the Speediance session, not the password, over their encrypted connection. A hosted Manager has its own operator, access rules and backups. Ask the operator how they protect and delete data before connecting.

### Voice and diagnostics

- **Listening** starts when you choose it and can continue with the screen off. Stop listening in the app or use **Stop** in the Android notification. In-app commands use supported on-device English recognizers. On iOS 26 and macOS 26 or later the system may download Apple's speech model once; your speech is not sent. Ordinary audio is processed temporarily. The app displays what it heard and sends the resulting action to the helper. Using Siri, Shortcuts or an external assistant is separate. The assistant provider handles its inputs under its own settings and policies.
- **StickS3 listening** is optional. When you start it on a supported phone or tablet, the Helper streams microphone audio from the programmed Stick over encrypted Wi-Fi for on-device English recognition. Keep Remote open. Open GM does not save this stream or use it to enroll a voiceprint. Voice Guard and Field Debug cannot run with the Stick microphone. People nearby can give commands while it is listening.
- **Voice Guard** creates a numerical voice profile for the microphone you enroll. Profiles stay on that device. They help distinguish speakers and cannot guarantee who gave a command.
- **Field Debug** is optional. It can save the latest 200 speech clips, transcripts including typed commands, markers, command results, speaker-match scores, timing, device model, operating system, microphone, locale and connection settings. Record only with everyone's permission. The app opens your device's sharing options for the diagnostic ZIP. It does not send the archive automatically. A recipient or service you choose can keep its own copy.

Android may ask for Nearby devices permissions for Bluetooth. On Android 11 and earlier Bluetooth discovery can require the location permission. Open GM uses that permission for discovery and does not request your GPS route. Microphone and notification permissions support hands-free listening.

### Apple Health and Health Connect

**Sync is optional and read-only.** You choose Sync, review the Manager destination and allow data categories through your device. The app reads permitted records from the past 30 days and sends a copy to that Manager. Showing the Health tab can also retrieve information already there. It does not start a new phone import.

- Workouts can include a source record ID for matching repeat imports, activity type, title, date, start time, duration, distance and active calories. Android can include a title supplied by the recording app.
- Other records can include times, units, daily steps, sleep duration, resting heart rate, heart rate variability, body weight, body fat and estimated VO₂ max.
- Your Manager stores these records to show training history, fitness trends and a readiness estimate. The estimate can use sleep, recent training and heart measurements. It does not control machine resistance. The app does not write to either health store.

The 30 days describe the import window. Previously imported records stay on the Manager until removed. Health information supports your fitness features. Open GM does not use it for ads, sale, credit or insurance decisions. Readiness and coaching are for general fitness. Consult a healthcare professional for medical advice, diagnosis or treatment.

### Optional voice workout builder

With the built-in Hub, Open GM interprets supported typed or dictated requests on your device. It uses your Speediance training history to prepare a preview. Local planning does not send your request to an AI provider. History retrieval and saving a reviewed workout use Speediance. Previewing does not activate or change resistance.

**Optional desktop subscriptions.** This next option only applies if you pair a phone or tablet with a separate desktop Manager.

A paired phone with write access can request a draft when you enable a subscription on your local desktop Manager. Dictation uses on-device speech recognition. Review the text before sending. After your approval, Manager passes that text, including personal details you entered, and formatting instructions through the selected provider’s command-line app. Depending on your choice, [OpenAI](https://openai.com/policies/privacy-policy/), [Anthropic](https://www.anthropic.com/legal/privacy) or [Google](https://policies.google.com/privacy) processes it under the applicable account settings and terms. Provider apps may keep their own logs and history. The feature uses subscription quota.

Manager uses local Speediance session records and the library to calculate the proposed sets. It does not attach your recordings, health imports, credentials or workout history to the AI request. Manager keeps a preview in memory for one-time use for up to 15 minutes. Expired entries are discarded on subsequent drafts or shutdown. Confirming Save sends a new workout to Speediance. Turn off the provider under **GM Hub → Voice builder** to stop future requests.

### Optional Claude processing in Coach chat

The ordinary Send button uses your Manager's built-in rules. If the Manager has Claude enabled, a separate option asks for your permission for each message. On approval the Manager sends Anthropic the message, up to six recent chat entries, Coach settings and plan details for a Claude reply. This can include earlier messages you sent using the built-in rules, exercise names, dates, goals and injuries you have mentioned. Check the sharing choice before sending and keep private information out of prompts. The Manager operator controls the Claude account and API key. [Anthropic's commercial data terms](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data) and the operator's agreement govern any copies processed there.

## Storage, connections and deletion

On Apple devices, the pairing and Voice Guard profiles use separate device-only Keychain entries. On Android, private app storage holds them encrypted with an Android Keystore key. Settings such as custom phrases and the wake word stay in local app preferences. Keep device access protected.

The current phone apps require HTTPS for Open Manager. A nearby connection checks the Manager certificate and uses a verification code that you enter on the computer. A manual connection uses a token bound to a particular certificate or your operating system's certificate checks.

**New, direct phone and tablet pairings default to encrypted Wi-Fi in Android build 17 and iOS build 13.** Existing connections can keep their previous mode. Check it in Connection, particularly when importing a pairing. If you choose Original Wi-Fi for controls, the commands, Helper code, shared screen and sound can travel unencrypted. These builds use an encrypted channel for exercise notes and workout details sent separately to the machine, even in Original control mode.

**The Mac App Store edition requires encrypted machine Wi-Fi.** Older apps and the direct desktop downloads may use Original Wi-Fi, which can expose the pairing code, controls, notes and shared media to others on your network. Only use a trusted network. Switch each client to **Encrypted Wi-Fi** and enable **Require encrypted Wi-Fi** on a compatible Helper to block original connections. Change the code if it may have been exposed.

In encrypted mode, the phone makes an anonymous HTTP request for the helper's certificate information on your local network. It verifies the response with the pairing code before sending machine requests, media or pairing credentials over encrypted HTTPS. Bluetooth control uses the updated service with operating-system pairing and signed requests. Other devices on the network may still see connection addresses and discovery information.

Update all participating components, connect only to devices you administer on your private network and re-pair after changing the server or certificate. Never expose the Helper or Wireless debugging to the internet. A paired device can ask a compatible Helper to open Wireless debugging briefly for maintenance. Turn off debugging after setup and remove unneeded pairings in Android settings on the machine.

| To remove or stop | What to do |
|---|---|
| Local Hub and Mac pairing | Delete local entries in the Hub where you made them. Sign out to stop account access. Signing out leaves local records intact. On Mac, use **Forget** in Wi-Fi Pairing to remove the saved machine. To remove all local records, clear app storage on Android, delete the app and its data on iOS, or remove the Mac app’s sandbox data. Remove exports and backups separately. These steps do not delete data held by Speediance. |
| Phone pairing | On iPhone or iPad, use **Forget Gym Monster** for the machine and **Forget shared Hub** in Hub settings for a computer. On Android use **Remove shared Hub** to disconnect just the shared Hub, or **Forget pairing** to clear all connections. Revoke the token in the Manager’s **Access** page. Creating a new Helper code disconnects all paired clients. |
| Voice Guard | Delete your voiceprint in Voice Guard for each enrolled microphone on Apple devices. On Android, **Delete voiceprints** removes the saved profiles together. Keychain entries may survive app removal, so remove both profiles and pairing first. |
| Diagnostic files | On Apple devices the app attempts to remove the protected temporary ZIP after the share sheet closes. On Android discard a recording or use **Privacy → Delete diagnostic exports**. Clear app storage to remove leftover local files and preferences. Remove shared copies at their destination. |
| Health permissions | Revoke access in Apple Health or Health Connect. This stops future reads. To remove earlier imports, delete the relevant activities in the Manager and have its operator remove retained metrics and backups. |
| Coach and Manager records | **Clear chat** in Open Manager removes conversation history. Edit remembered preferences, plans and notes separately. Turning Claude off stops new processing by that integration. Ask your Manager operator about retention, account removal, saved workouts and backups. For a self-hosted copy, you are that operator. |
| Machine copies | Remove notes at the source and sync again. To remove the helper's stored pairing, settings and exercise history from a machine you administer, clear the helper's app storage or uninstall it. This also breaks existing connections. |

**Questions or privacy requests** can go to [admin@tobyonfitnesstech.com](mailto:admin@tobyonfitnesstech.com?subject=Open%20GM%20privacy). You can also use the [Open GM project issue tracker](https://github.com/tobyglenn/open-gm/issues), but issues are public. Never send health data, diagnostic files, passwords, tokens or pairing codes. Contact your own Manager operator directly about records stored there.
