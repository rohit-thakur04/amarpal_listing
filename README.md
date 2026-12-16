# Amarpal Singh · Projects Website + Admin Panel

A projects website for Amarpal Singh (real estate consultant, Gurugram) with an admin panel he can use from his phone. He adds or updates a project in the admin panel and the website updates by itself.

```
/server        → the API (Node.js + Express + MongoDB). Stores everything.
/admin         → the admin panel (React). Where Amarpal logs in and makes changes.
/public-site   → the public website (plain HTML/CSS/JS). Reads its data from the API.
```

| Part | Runs on (free tier) | Example address |
|---|---|---|
| Database | MongoDB Atlas | – |
| Photos, videos, PDFs | Cloudinary | – |
| API (`/server`) | Render | `https://amarpal-api.onrender.com` |
| Admin panel (`/admin`) | Vercel (or Netlify) | `https://amarpal-admin.vercel.app` |
| Public website (`/public-site`) | Vercel (or Netlify) | `https://amarpal-projects.vercel.app` |

---

## Part 1: Setup (for whoever installs it)

You need **Node.js 20 or newer** ([nodejs.org](https://nodejs.org), "LTS" version) and a free **GitHub** account.

### Step 1: Create a MongoDB Atlas database (free)

1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas) → **Try Free** → sign up.
2. Create a cluster and choose the **M0 Free** option. Pick a region close to India (e.g. Mumbai).
3. **Database Access** → **Add New Database User** → choose a username and a password (letters and numbers only is easiest). Save the password.
4. **Network Access** → **Add IP Address** → **Allow access from anywhere** (`0.0.0.0/0`). Render's free servers do not have a fixed address, so this is needed. The password protects the database.
5. **Database** → **Connect** → **Drivers**. Copy the connection string. It looks like:
   `mongodb+srv://USER:<password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority`
6. Replace `<password>` with your password and add the database name `amarpal` after `.net/`:
   `mongodb+srv://USER:PASSWORD@cluster0.abcde.mongodb.net/amarpal?retryWrites=true&w=majority`

### Step 2: Create a Cloudinary account (free, stores photos and videos)

1. Sign up at [cloudinary.com](https://cloudinary.com).
2. On the dashboard (**Settings → API Keys**), copy the **Cloud name**, **API Key** and **API Secret**.

> Without Cloudinary, uploads are saved on your own computer in `server/uploads`. That is fine for trying it out, but it does **not** work online.

### Step 3: Fill in the settings file

1. In the `server` folder, copy `.env.example` and name the copy `.env`.
2. Open `.env` and fill in:
   - `MONGODB_URI`: the connection string from Step 1
   - `JWT_SECRET`: a long random text. Create one with:
     `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` from Step 2

> **Never** share or upload the `.env` file. It is already excluded from Git.

### Step 4: Run everything on your computer

Open three terminal windows.

```bash
# Window 1: the API
cd server
npm install
npm run seed                 # adds the Vantaje project + contact details (uploads its photo and videos)
npm run create-admin -- --email amarpaalsingh1990@gmail.com --password "choose-a-strong-password"
npm run dev                  # API on http://localhost:4000
```

```bash
# Window 2: the admin panel
cd admin
npm install
npm run dev                  # open http://localhost:5173
```

```bash
# Window 3: the public website
cd public-site
npx serve -l 5500 .          # open http://localhost:5500
```

- `npm run seed` is safe to run again: it only adds what is missing. `npm run seed -- --force` resets the contact details to the defaults.
- `npm run create-admin` again with a new email or password **replaces** the login (useful if the password is forgotten).

### Step 5: Put the code on GitHub

Create a **private** repository on GitHub and upload this whole folder (the `.gitignore` keeps `.env` and `node_modules` out).

### Step 6: Deploy the API on Render

1. Sign up at [render.com](https://render.com) with your GitHub account.
2. **New → Blueprint** → pick your repository. Render reads `render.yaml` and creates the `amarpal-api` service.
   (Or, by hand: **New → Web Service**, Root Directory `server`, Build `npm ci`, Start `npm start`.)
3. Fill in the environment values it asks for:
   - `MONGODB_URI`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `CORS_ORIGINS`: the admin panel and website addresses, separated by a comma. Fill this in after Steps 7–8, e.g.
     `https://amarpal-admin.vercel.app,https://amarpal-projects.vercel.app`
   - `PUBLIC_SITE_URL`: the public website address
   - `JWT_SECRET` is generated for you
4. After it deploys, open `https://YOUR-API.onrender.com/api/health`. It should show `{"ok":true}`.
5. If you didn't run the seed and create-admin from your computer against the same Atlas database, do it now from your computer (they write to the database in `.env`).

> **Free Render servers fall asleep** after 15 minutes without visitors. The first visit after that takes about 30–50 seconds while the server wakes up. The website shows loading placeholders during that time. To avoid it, upgrade to Render's paid "Starter" plan, or use a free uptime monitor (e.g. UptimeRobot) to open `/api/health` every 10 minutes.

### Step 7: Deploy the admin panel on Vercel

1. Open `admin/vercel.json` and replace `https://YOUR-API.onrender.com` with your real Render address. Commit and push.
   (This forwards `/api/...` from the admin domain to the API, so the login cookie works on every phone, including iPhones.)
2. On [vercel.com](https://vercel.com): **Add New → Project** → pick your repository →
   **Root Directory: `admin`** → Framework: **Vite** → **Deploy**.
3. Using **Netlify** instead? Base directory `admin`, build command `npm run build`, publish directory `admin/dist`, and replace the API address in `admin/public/_redirects`.

### Step 8: Deploy the public website on Vercel (or Netlify)

1. Open `public-site/api.js` and replace `https://YOUR-API.onrender.com` with your real Render address. **This is the only setting the website needs.** Commit and push.
2. On Vercel: **Add New → Project** → same repository → **Root Directory: `public-site`** → Framework: **Other** → **Deploy**.
   (Netlify: drag and drop the `public-site` folder onto [app.netlify.com/drop](https://app.netlify.com/drop).)
3. Go back to Render (Step 6) and make sure `CORS_ORIGINS` contains **both** the admin and website addresses, exactly as they appear in the browser and without a trailing `/`.
4. In the admin panel → **Settings → Website address**, paste the public website address (for the "View live website" button).

To use your own domain (e.g. `projects.amarpalsingh.com`), add it in Vercel → Project → Settings → Domains, then update `CORS_ORIGINS` on Render.

### Troubleshooting

| Problem | Fix |
|---|---|
| Website shows no projects section | The API is asleep (wait a minute and reload) or `API_BASE_URL` in `public-site/api.js` is wrong. |
| Admin login says "Cannot reach the server" | Wrong address in `admin/vercel.json`, or the API is still waking up. |
| "Not allowed" errors | The website or admin address is missing from `CORS_ORIGINS` on Render. |
| Upload fails | Check the three Cloudinary values on Render. Max sizes: photos 10 MB, PDFs 10 MB, videos 100 MB. |
| Brochure PDF won't open | Cloudinary → Settings → Security → turn on "Allow delivery of PDF and ZIP files". |
| Forgot the password | Run `npm run create-admin -- --email ... --password ...` again from the `server` folder. |

---

## Part 2: How to use the admin panel (for Amarpal)

Open your admin address (e.g. `amarpal-admin.vercel.app`) on your phone and log in. **Tip:** in Chrome tap ⋮ → *Add to Home screen* to get an app icon.

**At the bottom of the screen:** Home · Projects · **＋ Add** · Enquiries · Settings

### Add a new project
1. Tap the big **＋** button.
2. Type the **project name** and choose where it is:
   - **Current**: you are selling it now
   - **Upcoming**: launching soon (add the **launch date**)
   - **Past**: finished or sold (shows "Delivered" or "Sold out" on the website)
3. Fill in what you know: developer, location, a short tagline, a few lines about the project, and tap the property types.
4. **Main photo**: tap the box and choose a photo. It is made smaller automatically, so phone photos are fine.
5. Optional: more photos, videos (upload from your phone **or** paste a YouTube link), key highlights, brochure PDF.
6. Tap **Publish** to put it on the website straight away, or **Save as draft** to finish it later. Drafts are not shown to anyone.

### When a project is finished
Open it and tap **Move to Past**. It moves from "Current" to "Past projects" on the website, where it shows your track record.

### Hide a project
In **Projects**, switch off the **On website** toggle. Switch it on again to bring it back. Nothing is deleted.

### Feature a project at the top of the website
Tap the **☆ star** on a project. Only one project can be featured. Starring a new one removes the star from the old one.

### Change the order
In **Projects**, hold the **⠿** handle on the left of a project and drag it up or down. The website shows projects in the same order.

### Enquiries
When someone sends the form on your website, it appears in **Enquiries**, and they are also sent to your WhatsApp.
- Tap **Call** or **WhatsApp** to reply.
- Change the label to **Contacted** or **Closed** to keep track. The Home screen shows how many are still **New**.

### Change your phone number, address, social links or numbers
Go to **Settings**, change what you need, and tap **Save settings**. The website updates straight away. Change your password at the bottom of Settings.

### Delete a project
Open the project → scroll to the bottom → **Delete this project** → confirm. This removes its photos and videos too and **cannot be undone**. If you might need it again, hide it instead.

---

## Technical reference

### API endpoints

Public: `GET /api/projects?status=current|past|upcoming` · `GET /api/projects/featured` · `GET /api/projects/:slug` · `GET /api/settings` · `POST /api/enquiries` (rate-limited, honeypot field `website`)

Auth: `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/auth/me` · `POST /api/auth/change-password`

Admin (login cookie required): `GET|POST /api/admin/projects` · `GET|PUT|DELETE /api/admin/projects/:id` · `PATCH /api/admin/projects/:id/status|publish|feature` · `PUT /api/admin/projects/reorder` · `POST /api/admin/upload` · `POST /api/admin/upload/signature` · `DELETE /api/admin/upload/:publicId?type=image|video|raw` · `GET|PUT /api/admin/settings` · `GET /api/admin/enquiries?status=` · `PATCH /api/admin/enquiries/:id` · `GET /api/admin/stats`

### Security
- Passwords hashed with bcrypt (cost 12). The login is a JWT in an **httpOnly, SameSite** cookie (`Secure` in production). Changing the password logs out every other device.
- `helmet`, CORS limited to `CORS_ORIGINS`, rate limits on login (10 / 15 min), enquiries (5 / 10 min) and the whole API.
- Every request body is validated with Zod. Unknown fields are dropped and `$`/dotted keys are stripped (NoSQL injection). `express-mongo-sanitize` doesn't support Express 5, so `middleware/sanitize.js` does this job.
- Uploads: type checked by the file's real bytes (not just its name) and size-limited per type. Photos are resized to at most 1600px (in the browser and again on Cloudinary). Files over 4 MB and all videos go straight from the browser to Cloudinary with a signed, time-limited request.
- Deleting a project, or removing a photo or video and saving, deletes the files from Cloudinary.
- The public site never puts API text into `innerHTML` (it uses `textContent`) and only allows `http(s)` links.
- The admin panel sends `noindex` (meta tag, `X-Robots-Tag` header, `robots.txt`).

### Notes
- Project text fields beyond the brief: `subtitle` (project type, e.g. "Luxury Lifestyle Walk") and `pastBadge` (`delivered`/`sold-out`). Videos have an optional `title` and `caption`.
- Shareable project links: `https://your-site/#project/<slug>` opens that project's details directly.
