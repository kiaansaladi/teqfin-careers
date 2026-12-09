# Google sign-in ("Continue with Google")

The Sign in and Create account pages have a **Continue with Google** button.
Email and password sign-in still works exactly as before.

- A person who signs in with Google for the first time gets a normal **job seeker** account. Their name comes from their Google profile.
- If they already have an account with the same email, Supabase links Google to that account, so they keep their saved jobs and applications.
- Staff roles are still given by an admin in the **Team** tab. Nobody becomes staff just by using Google.
- Until Google is switched on in Supabase, the button shows: *"Google sign-in isn't switched on yet. Please use your email and password for now."*

To switch it on you need two things: a Google **Client ID and Client Secret**, and the Google switch in **Supabase**. Do the test project first, check it on a preview link, then do the live project.

---

## Part 1: Create the Google OAuth client (about 10 minutes, once)

You only need one Google client. It works for both the test and live Supabase projects.

1. Go to <https://console.cloud.google.com/> and sign in with the Google account that should own this (a TEQFIN account is best).
2. At the top left, click the **project picker** and then **New project**. Name it `TEQFIN Careers` and click **Create**. Make sure the new project is selected in the picker.
3. In the search bar at the top, type **Google Auth Platform** and open it. Click **Get started**.
   - **App name**: `TEQFIN Careers`
   - **User support email**: pick your email
   - Click **Next**. **Audience**: choose **External**. Click **Next**.
   - **Contact information**: your email. Click **Next**, tick the agreement, click **Continue**, then **Create**.
4. In the left menu, open **Branding**. Under **Authorised domains**, click **Add domain** and add `supabase.co` and `vercel.app` (add `teqfin.com` too if the site moves to its own domain). Click **Save**.
5. In the left menu, open **Audience**. Under **Publishing status**, click **Publish app** and confirm. (While it says "Testing", only people you list as test users can sign in.)
6. In the left menu, open **Clients** and click **+ Create client**.
   - **Application type**: **Web application**
   - **Name**: `TEQFIN Careers website`
   - **Authorised JavaScript origins**: click **+ Add URI** and add `https://teqfin-careers.vercel.app`
   - **Authorised redirect URIs**: click **+ Add URI** twice and add both of these exactly:
     - `https://cknvdojgxdhhpgqoagwq.supabase.co/auth/v1/callback` (test database)
     - `https://ibewmfqxdyqlhbilvlqq.supabase.co/auth/v1/callback` (live database)
   - Click **Create**.
7. A box shows the **Client ID** and **Client secret**. Copy both somewhere safe (or click **Download JSON**). Don't paste them in chat or email; they only go into Supabase.

## Part 2: Switch Google on in Supabase (test first)

Do these steps in the **test** project (`cknvdojgxdhhpgqoagwq`) first.

1. Go to <https://supabase.com/dashboard> and open the **test** project.
2. In the left menu, click **Authentication**, then **Sign In / Providers**.
3. Scroll to **Google** and click it.
   - Turn on **Enable Sign in with Google**.
   - **Client IDs**: paste the Client ID.
   - **Client Secret (for OAuth)**: paste the Client secret.
   - Leave the other switches as they are. The **Callback URL** shown should match one of the redirect URIs from Part 1.
   - Click **Save**.
4. Still under **Authentication**, click **URL Configuration**.
   - **Site URL**: `https://teqfin-careers.vercel.app`
   - Under **Redirect URLs**, click **Add URL** and add each of these (skip any that are already there):
     - `https://teqfin-careers.vercel.app/**`
     - `https://teqfin-careers-*-kibbbbbay.vercel.app/**` (all preview links)
     - `http://localhost:3000/**` (only needed for running the site on a computer)
   - Click **Save URLs**.
5. Test it: open the PR's **preview link**, click **Continue with Google**, and pick your Google account. You should come back to the site signed in. A new Google user should show up in the **Team** tab as a job seeker.

## Part 3: Do the same on live

Once it works on the preview, repeat **Part 2, steps 1 to 4** in the **live** project (`ibewmfqxdyqlhbilvlqq`) with the **same** Client ID and Secret, then merge the PR.

---

## If something goes wrong

| What you see | What it means | Fix |
|---|---|---|
| "Google sign-in isn't switched on yet" | The Google switch is off in that Supabase project | Part 2, step 3 |
| Google says **Error 400: redirect_uri_mismatch** | The Supabase callback URL isn't in the Google client | Part 1, step 6 (check for typos and `https`) |
| You sign in but land on the home page instead of the page you came from, or on the live site from a preview | The site address isn't in Supabase's Redirect URLs | Part 2, step 4 |
| Google says **Access blocked: app is in testing** | The Google app isn't published | Part 1, step 5 |
| "Google sign-in was cancelled" | The person closed the Google window or clicked Cancel | Nothing to fix |
