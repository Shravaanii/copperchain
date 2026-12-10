# Put CopperChain on GitHub, step by step

Total time: about 30 minutes. Everything is free. Do the parts in order.

---

## Part 1 · Create the repository (5 min)

1. Sign in at https://github.com as **Shravaanii**.
2. Click **+** (top right) → **New repository**.
3. Fill in:
   - **Repository name:** `copperchain`
   - **Description:** `Global copper intelligence with an India deep-dive: SQL, ML, AI text-to-SQL, 3D, 12 languages`
   - **Public**
   - Leave README, .gitignore and licence **unticked**; the project already has them.
4. Click **Create repository**. Keep the page open.

## Part 2 · Upload the files (10 min)

**Option A — GitHub Desktop (easiest)**
1. Install from https://desktop.github.com and sign in.
2. **File → Add local repository** → choose the unzipped `copperchain` folder → click **create a repository** when asked → **Create repository**.
3. Bottom left, type the summary `First release` → **Commit to main**.
4. Click **Publish repository**, untick **Keep this code private**, and confirm the name `copperchain` → **Publish**.

**Option B — terminal**
```bash
cd path/to/copperchain
git init
git add .
git commit -m "First release"
git branch -M main
git remote add origin https://github.com/Shravaanii/copperchain.git
git push -u origin main
```

**Check before pushing:** `key.txt` and `RESUME_BULLETS_private.md` must NOT be in the folder list GitHub Desktop shows. They are blocked by `.gitignore`, but look anyway.

## Part 3 · Turn on the live website (3 min)

1. In the repo: **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Go to the **Actions** tab. If asked, click **I understand my workflows, go ahead and enable them**.
4. Click **Test and deploy** → **Run workflow** → **Run workflow**.
5. Wait for the green tick (about 2 min). Your site is live at **https://shravaanii.github.io/copperchain**.
6. Back on the repo home page, click the ⚙ next to **About** → tick **Use your GitHub Pages website** → add topics: `data-analytics sql machine-learning text-to-sql python javascript copper india three-js` → **Save**.

## Part 4 · Switch on the automatic updates (5 min)

1. Get a free UN Comtrade key:
   1. Sign up at https://comtradedeveloper.un.org.
   2. Go to **Products → comtrade - v1 → Subscribe** (free).
   3. Copy the key from your **Profile**.
2. In the repo: **Settings → Secrets and variables → Actions → New repository secret**.
   - **Name:** `COMTRADE_KEY`
   - **Secret:** paste the key → **Add secret**.
3. **Actions → Monthly data refresh → Run workflow.** It takes up to 1 hour the first time. After that it runs every Monday on its own.
4. **Actions → Copper news → Run workflow.** After that it runs 3 times a day on its own.

Every refresh commits new data, and **Test and deploy** republishes the site automatically.

## Part 5 · Switch on full Ask AI (10 min, optional but impressive)

Follow [worker/README.md](../worker/README.md). Then do these extra steps:

1. **Settings → Secrets and variables → Actions → Variables tab → New repository variable.**
   - **Name:** `CC_AI_URL`
   - **Value:** your worker URL, for example `https://copperchain-ask.shravaanii.workers.dev`
2. **Actions → Test and deploy → Run workflow.** The site now uses the server for Ask AI.
3. *(News summaries)* Add a repository **secret** `LLM_API_KEY` with the same Groq key. The news job will then write a 2-sentence summary for each headline.

## Part 6 · LME daily prices (before sharing widely)

Send the email in [WESTMETALL_EMAIL.md](WESTMETALL_EMAIL.md). Until they reply, the site shows the dated snapshot (labelled "Close 4 Dec 2026 · Not live"), which is fine for a portfolio.

## Part 7 · Pin and share

1. On your profile page: **Customize your pins** → tick `copperchain`.
2. Add the live link to your resume and LinkedIn Featured section.
3. Use [INTERVIEW_PREP.md](INTERVIEW_PREP.md) to practise the walkthrough.

## If something goes wrong

| Problem | Fix |
|---|---|
| Pages shows 404 | Settings → Pages → Source must be **GitHub Actions**, then re-run **Test and deploy** |
| A workflow is red | Click it → click the red step → read the last lines. A Comtrade error usually means `COMTRADE_KEY` is missing or mistyped. |
| "Permission denied" when pushing from Actions | Settings → Actions → General → Workflow permissions → **Read and write** → Save |
| Ask AI says "busy" | Groq's free limit was hit; wait a minute |
