# ojasvi-site

A one-page personal site. Plain HTML, CSS and JavaScript. No build step: what is in this folder is the website.

Everything in a GitHub Pages repository is public, including this file and every old version of every file. Only upload photos and documents you are happy for anyone to see, forever.

## Put it online (about 10 minutes, no coding)

1. Go to github.com and sign up (free). Choose your username carefully: your site's address will be `https://USERNAME.github.io`.
2. Click **+** (top right) → **New repository**.
3. Repository name: type `USERNAME.github.io`, using your own username. It must match exactly.
4. Choose **Public**. Leave "Add a README file" unticked. Click **Create repository**.
5. On the next page click the link **uploading an existing file**.
6. In Finder, open the `ojasvi-site` folder. Click one item, press **Cmd + A** to select everything inside (`index.html`, `README.md`, `assets`), and drag it all onto the GitHub page. Use Chrome if the `assets` folder does not upload from Safari.
7. Wait until the list shows `index.html` and many lines starting with `assets/`. Click **Commit changes**.
8. Wait two minutes, then open `https://USERNAME.github.io`.

If you see a 404 page: open the repository → **Settings** → **Pages** → under "Build and deployment" set Source to **Deploy from a branch**, Branch to **main** and **/ (root)** → **Save**. Wait two minutes and try again.

## Where to put this link

Put the site address in the @ojasvi.zk Instagram bio only. It does not go in any other bio.

## Change something later

1. Open the repository on github.com → **Add file** → **Upload files**.
2. Drag in the changed files. To replace one photo, first click into `assets` → `img` on GitHub, then upload there. A file with the same name replaces the old one.
3. **Commit changes**. The site updates in a minute or two.

The Story section has a timeline on the right (desktop only) that repeats each chapter's number and title. If you change a fact in a chapter, search `rail__num` in `index.html` and change it there too.

## Finish the draft

Nothing on the page is a placeholder right now. Two things are parked until later, both saved outside this folder (`Personal-site/parked/`): the photo gallery and a YouTube row in Contact. Ask Claude to put them back when the photos are ready.

A few facts are marked with `TODO(confirm)` comments inside `index.html`. They do not show on the page. Read each once, and delete the comment when you agree.

## Add photos later

1. Save each photo as a JPG, longest side 1600 px, under 250 KB. Preview → Tools → Adjust Size, then File → Export → JPEG at about 70% quality.
2. **Remove the location.** Preview → Tools → Show Inspector → the (i) tab → GPS → Remove Location Info. (No GPS tab means no location is stored.)
3. Crop other people out.
4. Put the files in `assets/img/` and ask Claude to restore the gallery section with them.

## What is here

- `index.html`: the page and all its text
- `assets/css/style.css`: the design
- `assets/js/app.js`: menu, photo viewer, small animations
- `assets/js/terrain.js`: the moving contour lines at the top
- `assets/img/`: pictures
