# Deploy — terminal commands

Everything below is copy-paste ready. The git repo is **already initialised, committed, and pointed at your GitHub remote**. You only need step 1.

```
Repo:   https://github.com/gamingguru8906-tech/yashika-industries
Branch: main
Commit: "Yashika Industries website — static site + Google Sheets backend"
```

---

## 1. Push to GitHub

```bash
cd ~/Documents/"yashika indus"
git push -u origin main
```

Git will ask you to authenticate. Two ways:

**A. GitHub CLI (easiest — handles auth once, forever)**

```bash
brew install gh
gh auth login          # choose GitHub.com → HTTPS → login with browser
git push -u origin main
```

**B. Personal access token**

When git prompts for a password, paste a token instead (your GitHub password will not work).
Create one at <https://github.com/settings/tokens> → *Generate new token (classic)* → tick **repo** scope.

```bash
git push -u origin main
# Username: gamingguru8906-tech
# Password: <paste the token>
```

To stop it asking every time:

```bash
git config --global credential.helper osxkeychain
```

---

## 2. Deploy to Vercel

### Option A — dashboard (recommended, gives you auto-deploy on every push)

1. Go to <https://vercel.com/new>
2. **Import** `gamingguru8906-tech/yashika-industries`
3. Settings:
   - Framework Preset: **Other**
   - Build Command: **leave empty**
   - Output Directory: `.`
   - Install Command: **leave empty**
4. **Deploy**

Done. Every `git push` from now on redeploys automatically.

### Option B — Vercel CLI (deploy straight from your Mac)

```bash
npm i -g vercel
cd ~/Documents/"yashika indus"

vercel            # preview deployment, answer the prompts
vercel --prod     # production deployment
```

Prompt answers: scope = your account, link to existing project = **N**, project name = `yashika-industries`, directory = `./`, override settings = **N**.

---

## 3. Everyday workflow

After you change anything in the folder:

```bash
cd ~/Documents/"yashika indus"
git add -A
git commit -m "describe what changed"
git push
```

Vercel picks it up and redeploys in ~20 seconds.

Useful checks:

```bash
git status            # what's changed
git log --oneline     # commit history
vercel ls             # your deployments
vercel logs <url>     # logs for a deployment
```

---

## 4. Custom domain

```bash
vercel domains add yashikaindustries.com
```

Or in the dashboard: **Project ▸ Settings ▸ Domains ▸ Add**. Vercel shows you the exact A / CNAME records to set at your registrar.

---

## Before you go live — two things

**1. The site has no data source connected yet.**

`window.YASHIKA_ENDPOINT` in `index.html` is currently `""`, so the site runs on built-in placeholder rates and says so on the page. To connect the real Google Sheet, follow §1 and §2 of `README.md`, then:

```bash
cd ~/Documents/"yashika indus"
# replace the URL below with your Apps Script /exec URL
sed -i '' 's|YASHIKA_ENDPOINT = \\"\\"|YASHIKA_ENDPOINT = \\"https://script.google.com/macros/s/YOUR_ID/exec\\"|' index.html
git commit -am "Connect Google Sheets endpoint"
git push
```

Or, to test without redeploying, just append `?api=<your-exec-url>` to the live site URL.

**2. Placeholder content is still in the page** — phone, WhatsApp, email, postal address, GSTIN/ISO/FSSAI badges, all rates, and every photo slot. `README.md` has the full list under *"Still placeholder — replace before going live"*.

---

## If the push is rejected

The GitHub repo is empty, so this shouldn't happen. But if you see `rejected — fetch first`:

```bash
git pull --rebase origin main
git push -u origin main
```

If GitHub auto-created a README when you made the repo and you want your local version to win:

```bash
git push -u origin main --force
```
