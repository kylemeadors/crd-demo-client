# CRD Demo Client — Setup & Deployment Guide

A complete, beginner-friendly guide to getting this project on GitHub and deployed to a live URL.

---

## Prerequisites — What You Need to Install

Before anything else, you'll need three tools on your computer. If you already have any of them, skip that step.

### 1. Node.js (the JavaScript runtime)

Go to [https://nodejs.org](https://nodejs.org) and download the **LTS** version (not "Current"). Run the installer and accept all defaults.

To verify it installed correctly, open a terminal (on Mac: Terminal app; on Windows: search for "Command Prompt" or "PowerShell") and type:

```
node --version
npm --version
```

Both should print version numbers. If they do, you're good.

### 2. Git (version control)

- **Mac**: Open Terminal and type `git --version`. If it's not installed, macOS will prompt you to install it.
- **Windows**: Download from [https://git-scm.com/download/win](https://git-scm.com/download/win). During install, accept all defaults. When it asks about your default editor, "Use Visual Studio Code" or "Use Notepad" are fine choices.

Verify:

```
git --version
```

### 3. A GitHub Account

Go to [https://github.com](https://github.com) and create a free account if you don't have one.

---

## Step 1 — Download and Test Locally

First, let's make sure the app runs on your machine.

**1a.** Download the project files from this conversation (the `.tar.gz` archive or individual files).

**1b.** Extract them to a folder on your computer. You should have a folder called `crd-demo-client` with this structure:

```
crd-demo-client/
├── index.html
├── package.json
├── vite.config.js
├── .gitignore
├── LICENSE
├── README.md
├── public/
│   └── favicon.svg
└── src/
    ├── main.jsx
    └── App.jsx
```

**1c.** Open a terminal and navigate into the project folder:

```
cd path/to/crd-demo-client
```

(Replace `path/to/` with the actual location. On Windows, something like `cd C:\Users\YourName\Downloads\crd-demo-client`. On Mac, something like `cd ~/Downloads/crd-demo-client`.)

**1d.** Install dependencies:

```
npm install
```

This downloads React, Vite, and other libraries. It will create a `node_modules` folder — this is normal and expected.

**1e.** Start the development server:

```
npm run dev
```

You should see output like:

```
  VITE v6.x.x  ready in XXXms

  ➜  Local:   http://localhost:3000/
```

**1f.** Open [http://localhost:3000](http://localhost:3000) in your browser. You should see the CRD Demo Client. Click around, try the scenarios — make sure it all works.

**1g.** When you're satisfied, press `Ctrl+C` in the terminal to stop the server.

---

## Step 2 — Create a GitHub Repository

**2a.** Go to [https://github.com/new](https://github.com/new) (you must be signed in).

**2b.** Fill in:
- **Repository name**: `crd-demo-client`
- **Description**: `Da Vinci Coverage Requirements Discovery (CRD) Demo Client — Educational tool for EHR developers`
- **Visibility**: Public (required for free Netlify/Vercel hosting)
- **DO NOT** check "Add a README file" (we already have one)
- **DO NOT** check "Add .gitignore" (we already have one)
- Under "Choose a license", select **None** (we already have a LICENSE file)

**2c.** Click **"Create repository"**.

**2d.** GitHub will show you a page with setup instructions. **Don't close this page** — you'll need it for the next step.

---

## Step 3 — Push Your Code to GitHub

In your terminal, make sure you're inside the `crd-demo-client` folder, then run these commands one at a time.

**3a. Tell Git who you are** (only needed the first time you use Git on this computer):

```
git config --global user.name "Your Name"
git config --global user.email "your-email@example.com"
```

Use the same email you signed up to GitHub with.

**3b. Initialize the repository and push:**

```
git init
git add .
git commit -m "Initial commit: CRD Demo Client"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/crd-demo-client.git
git push -u origin main
```

**IMPORTANT:** Replace `YOUR-USERNAME` with your actual GitHub username. You can copy the exact URL from the GitHub page you left open in step 2d.

**3c.** GitHub may ask you to authenticate. If a browser window opens asking you to authorize Git, click "Authorize". If it asks for a password in the terminal, you'll need to create a Personal Access Token:
1. Go to [https://github.com/settings/tokens](https://github.com/settings/tokens)
2. Click "Generate new token (classic)"
3. Give it a name like "my laptop"
4. Check the **repo** scope
5. Click "Generate token"
6. **Copy the token immediately** (you won't see it again)
7. Paste it as your password when Git asks

**3d.** Refresh your GitHub repository page. You should see all your files there.

---

## Step 4 — Deploy to Netlify (Recommended)

Netlify gives you a free live URL and automatically redeploys whenever you update your code.

**4a.** Go to [https://app.netlify.com](https://app.netlify.com).

**4b.** Click **"Sign up"** or **"Log in"** → choose **"Sign up with GitHub"**.

**4c.** Once logged in, click **"Add new site"** → **"Import an existing project"**.

**4d.** Click **"GitHub"**. Netlify will ask for permission to access your repositories — click **"Authorize"**.

**4e.** Find and select your `crd-demo-client` repository.

**4f.** On the build settings page, verify these values (Netlify usually auto-detects them):
- **Branch to deploy**: `main`
- **Build command**: `npm run build`
- **Publish directory**: `dist`

**4g.** Click **"Deploy site"**.

**4h.** Wait about 60 seconds. Netlify will show a URL like `https://random-name-12345.netlify.app`. Click it — your CRD Demo Client is now live on the internet.

**4i.** (Optional) To get a nicer URL: Click **"Site configuration"** → **"Change site name"** and enter something like `crd-demo` to get `https://crd-demo.netlify.app`.

---

## Step 5 — Making Changes and Updating

Whenever you want to update the app, the process is:

**5a.** Edit the files on your computer (the main app code is in `src/App.jsx`).

**5b.** Test locally:

```
npm run dev
```

**5c.** When happy, push the changes to GitHub:

```
git add .
git commit -m "Description of what you changed"
git push
```

**5d.** Netlify will automatically detect the push and redeploy. Your live site will update within about 60 seconds.

---

## Alternative: Deploy to Vercel

If you prefer Vercel over Netlify:

1. Go to [https://vercel.com](https://vercel.com) and sign up with GitHub.
2. Click **"Add New Project"**.
3. Import your `crd-demo-client` repository.
4. Vercel auto-detects Vite — just click **"Deploy"**.
5. You'll get a URL like `https://crd-demo-client.vercel.app`.

---

## Troubleshooting

**"npm is not recognized" / "node is not recognized"**
Node.js isn't installed or isn't in your PATH. Re-install from nodejs.org and restart your terminal.

**"git is not recognized"**
Git isn't installed. Install it from git-scm.com and restart your terminal.

**"Permission denied" when pushing to GitHub**
You need to authenticate. See step 3c above about creating a Personal Access Token.

**Netlify build fails**
Click on the failed deploy in Netlify to see the build log. Common causes:
- Wrong build command (should be `npm run build`)
- Wrong publish directory (should be `dist`)
- Missing files in your repository — make sure all files from the project structure are committed

**"CORS error" when testing against a live CRD server**
This is expected — browsers block cross-origin requests for security. Use Demo Mode for presentations, or set up a simple proxy server for live testing. This doesn't affect the educational value of the demo.

**The site won't load / blank page after deploy**
Check the browser console (F12 → Console tab) for errors. If you see path errors, make sure `vite.config.js` doesn't have a `base` property set incorrectly.

---

## What's Next?

Once deployed, you can share the URL with EHR developers to walk them through how CRD works. Some ideas for extending the demo:

- **Add more scenarios** — edit the `SCENARIOS` array in `src/App.jsx` to add new clinical use cases
- **Add a CORS proxy** — to enable live testing against real CRD servers, add a small backend proxy (e.g., with Express or a Netlify Function)
- **Customize branding** — update colors, logo, and footer text to match your consulting brand
- **Add DTR integration** — extend the demo to show how Documentation Templates and Rules (DTR) works as a follow-up to CRD
