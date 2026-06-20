# NEON TETRIS // SYNTHWAVE EDITION

A premium, feature-rich, and visually stunning Tetris game built using vanilla HTML5 Canvas, CSS3, and ES6 JavaScript.

## Features
* **Modern Cyberpunk / Synthwave Theme**: Glowing tetrominoes, translucent glassmorphism panels, and a moving perspective 3D background grid.
* **Procedural Sound Synthesizer**: Uses the native **Web Audio API** to generate all sound effects and play a retro synthwave BGM loop programmatically. Zero external audio file requests!
* **Advanced Mechanics**: Includes holding buffer, upcoming piece previews, score persistence via local storage, line-clearing particle sparks, and ghost piece projections.
* **Responsive Virtual Controls**: Smooth unified pointer input controllers optimized for mobile, tablet, and touch screens.

---

## Local Development

You can run this project locally using any simple HTTP server. 

### Using Python 3 (built-in on macOS/Linux)
```bash
python3 -m http.server 8000
```
Open [http://localhost:8000](http://localhost:8000) in your web browser.

### Using Node / npm
```bash
npx http-server -p 8000
```
Open [http://localhost:8000](http://localhost:8000) in your web browser.

---

## Deploying to GitHub Pages

Since this is a fully static site with relative asset references, it is perfectly suited for **GitHub Pages** (free hosting). 

Follow these steps to deploy:

### Step 1: Initialize Git and Commit
In your terminal, run:
```bash
git init
git add .
git commit -m "feat: initial commit of synthwave tetris game"
```

### Step 2: Push to GitHub
1. Create a new repository on GitHub (e.g., named `synthwave-tetris`). Do **not** initialize it with a README, gitignore, or license.
2. Link your local project to the GitHub repo and push it (replace `your-username` with your actual GitHub username):
```bash
git branch -M main
git remote add origin https://github.com/your-username/synthwave-tetris.git
git push -u origin main
```

### Step 3: Enable GitHub Pages
1. Go to your repository page on GitHub.
2. Click on the **Settings** tab.
3. In the left-hand sidebar under the *Code and automation* section, click on **Pages**.
4. Under **Build and deployment**:
   * Set *Source* to **Deploy from a branch**.
   * Under *Branch*, select **main** (and `/root` folder), then click **Save**.
5. Wait 1-2 minutes. Refresh the page, and GitHub will display your live game link (e.g., `https://your-username.github.io/synthwave-tetris/`).
