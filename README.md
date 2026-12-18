# Nemo

Nemo is an Expo React Native personal finance prototype with Supabase authentication, a Node.js API, Groq conversations and bank-statement import.

## What makes it different

**Spend Check** lets someone preview a purchase against their estimated month-end balance and a cushion they choose. It shows the projected balance and daily pace before they decide whether to record the expense. It never transfers money.

The dashboard combines an animated Nemo, an income allocation ring, budgets, goals and a direct statement-import shortcut. Statement import extracts supported PDF rows, categorizes them and lets the user review, correct or remove rows before saving. Matching existing rows can be skipped. A fictional sample is available for demos.

## 1. Local setup

Use Node.js 22.13 or newer in the Node 22 release line and npm.

```powershell
npm ci
Copy-Item apps/mobile/.env.example apps/mobile/.env
Copy-Item services/api/.env.example services/api/.env
```

Only copy the example files if your local .env files do not already exist. Fill in the values below using your own project settings.

- In `apps/mobile/.env`, set `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` and `EXPO_PUBLIC_API_URL`. The public Supabase publishable key can also be supplied as `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- In `services/api/.env`, set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `GROQ_API_KEY` and `GROQ_MODEL`. The default model is `qwen/qwen3.8-27b`. Check Groq's model list if availability changes.
- Use `http://YOUR_PC_LAN_IP:4000` for a phone on the same Wi-Fi, or `http://10.0.2.2:4000` for the Android emulator. A physical phone cannot reach the computer through localhost.

Never put a Groq key or Supabase service-role key in an Expo public variable.

## 2. Supabase database

In your Supabase project, open **SQL Editor → New query**. Run the contents of `supabase/migrations/001_finance_profiles.sql` once. It creates the finance table and row-level policies so each signed-in user can access only their own row.

The app can read and migrate older profiles from Auth metadata. If the table is missing, the prototype falls back to the older metadata storage. Apply the migration before deploying because metadata can increase token size and expose financial data in tokens.

## 3. Fix email links

In Supabase open **Authentication → URL Configuration**.

1. Under **Redirect URLs**, add `nemo://auth/callback` for the installed app. Add `nemo:///auth/callback` too if your build logs that form.
2. For Expo Go testing, request a link once and copy the exact URL printed after `[Nemo auth redirect]` in the Expo terminal. Add that URL to Redirect URLs. It can change when the LAN address or port changes.
3. Set **Site URL** to your real website if you have one. For a mobile-only app you can use `nemo://auth/callback`. Do not leave the fallback pointing to localhost for a distributed build.
4. Under **Authentication → Email Templates**, keep the link using `{{ .ConfirmationURL }}` in both Confirm signup and Magic Link templates. Add `{{ .Token }}` to each template so users can enter the code in Nemo if the link opens on another device. The app supports code entry and handles the callback.

Request a new email after changing these settings. Previously sent links retain their old redirect. The PKCE link normally needs the same device that requested it. Use the code fallback when necessary.

## 4. Run locally

In separate terminals from the project root

```powershell
npm run dev:api
```

```powershell
npm run dev:mobile
```

Check `http://localhost:4000/health` on the computer. Open the Expo app on a phone or emulator. Use Get started, confirm the email, and complete onboarding. On the Nemo tab, the first AI request asks whether to share the financial summary and recent chat with Groq. Local guidance remains available if you decline.

```powershell
npm run typecheck
npm test
npm run test:pdf
npm run build:api
npm run test:groq
```

The Groq test uses synthetic financial data and a local authentication stub. It calls Groq and needs a valid key and internet access.

## 5. Put the source on GitHub

Create an empty private repository in your GitHub account. Do not initialize it with a README. From the project root, inspect the files before committing.

```powershell
git status
git add .
git diff --cached --stat
git commit -m "Build Nemo finance companion prototype"
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
git push -u origin main
```

This workspace already has a local Git repository. For a fresh copy without one, run `git init -b main` first. If `origin` already exists, inspect it with `git remote -v` before changing it. The .gitignore excludes local .env files and build artifacts. Verify `git status` shows no secrets before pushing.

## 6. Deploy the API on Render

1. In Render choose **New → Blueprint**, connect the GitHub repository, and select the root `render.yaml`.
2. Enter `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `GROQ_API_KEY` as secret environment variables when prompted. The blueprint supplies the model and build commands.
3. Deploy and open the service's HTTPS URL followed by `/health`. The free service may sleep between requests.
4. Use the HTTPS base URL as `EXPO_PUBLIC_API_URL` in the mobile build environment.

The API handles PDF processing and Groq requests. Supabase continues to host authentication and financial data. Review hosting plans and usage limits before choosing a paid plan.

## 7. Generate an Android APK

From `apps/mobile`, sign in to Expo and link an EAS project.

```powershell
npx eas-cli login
npx eas-cli init
```

In the Expo project dashboard, add the following **preview environment** variables

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY` or `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `EXPO_PUBLIC_API_URL` set to the deployed Render HTTPS URL

Then build from `apps/mobile`.

```powershell
npx eas-cli build --platform android --profile preview
```

The preview profile produces an installable APK. Follow the signing credential prompts, wait for the build, and download the APK from the EAS build page. Test signup, email callback, statement import, chat and notifications on a device. Native voice recognition requires a native build. EAS uploads the project to Expo and build limits depend on your plan.

For a local native build, install Android Studio and the Android SDK, configure the SDK environment, then run `npx expo run:android` from `apps/mobile`. That command is for development. Use the EAS preview profile for a shareable APK.

## Limitations

- Financial amounts are USD estimates. Enter baseline monthly amounts excluding transactions already recorded to avoid double counting.
- PDF extraction supports text rows with a date, description and amount. Scanned, encrypted or unfamiliar statements need manual entry. Nemo does not connect to a bank account.
- Spend Check uses recorded transactions and the monthly baseline. It cannot see available bank cash, unrecorded bills or future income changes.
- The API sends a summary and recent conversation to Groq only when the user chooses Groq in the chat. PDF processing sends the selected document to the configured Nemo API.
- Real-device email delivery, deep linking and notifications require testing with your Supabase and Expo configuration.

See `docs/DEMO_SCRIPT.md` for a walkthrough and talking points. A fictional PDF is available at `docs/sample-statement.pdf`. Run `npm run sample:pdf` to regenerate it with today’s date.
