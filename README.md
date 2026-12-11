# Shikha & Ankit — Wedding Photo Gallery (`shiAnk`)

A two-sided wedding photo website designed for **GitHub Pages + Supabase** (free hosting & cloud photo storage) with an ultra-friendly upload studio for Shikha, Ankit, and family.

## Features

- **Public Wedding Gallery (`index.html`)**
  - Warm ivory, brushed gold, and royal maroon Indian wedding theme.
  - Smooth vertical scrolling from event to event (`Siddhant`, `Haldi`, `Mehandi`, `Sangeet`, `Pasahin`, `Kumram`, `Lawa Bhujai`, `Baraat`, `Shaadi`, plus any new folders created in Admin).
  - Horizontal scrollable photo strip inside each event.
  - Full-size lightbox viewer with left/right touch & mouse swipe navigation, arrow keys, filmstrip, and full-size download.

- **Non-Tech-Friendly Family Upload Studio (`admin.html`)**
  - Simple 2-step workflow: **Step 1: Pick an Event** -> **Step 2: Select Photos from Phone or Computer**.
  - Automatic smart image optimization in the browser so high-resolution phone/DSLR photos upload fast and fit thousands of photos into Supabase's free tier.
  - Create new event folders, rename/reorder chapters, add captions, move photos between events, or delete photos — updates go live on the public wedding site immediately.
  - Includes a one-click **"Load 9 Sample Photos"** button to populate your Supabase gallery from `seed_media/` right away.

---

## One-Time Setup Guide (5 Minutes)

### 1. Set Up Free Storage in Supabase
1. Create a free account and project at [supabase.com](https://supabase.com).
2. In your Supabase project, open **SQL Editor** -> **New Query**.
3. Copy and paste the entire contents of `supabase_setup.sql` and click **Run**.
   - This creates the `events` and `photos` tables, sets security rules (public read, signed-in family write), creates the `wedding-photos` storage bucket, and pre-seeds all 9 wedding event folders.
4. Go to **Authentication -> Users -> Add user** and create email/password accounts for **Shikha**, **Ankit**, and yourself (disable "Confirm email" or check "Auto Confirm User" so they can sign in right away).
5. Go to **Project Settings -> API** and copy:
   - **Project URL**
   - **anon public** key
6. Paste those two values into `config.js` (and optionally add Shikha & Ankit's emails into `FAMILY_PRESETS` so they don't even have to type their email on the login screen!).

### 2. Publish on GitHub Pages
1. Push this folder to a GitHub repository (note: `.gitignore` keeps your raw `sample photos/` folder out of Git while keeping lightweight `seed_media/` for instant preview).
2. In your GitHub repo, open **Settings -> Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**, select **`main`** and **`/ (root)`**, then click **Save**.
4. Your site will be live at:
   - **Wedding Gallery:** `https://<your-username>.github.io/<repo-name>/`
   - **Family Upload Studio:** `https://<your-username>.github.io/<repo-name>/admin.html`

---

## Local Preview

To preview locally before pushing to GitHub:

```bash
python3 -m http.server 8080
```

Then open `http://127.0.0.1:8080/` and `http://127.0.0.1:8080/admin.html`.
