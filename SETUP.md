# Setting up the cloud backend

This connects `lock-in-ledger.html` to a Google Sheet so it's the same data
on your phone and your laptop, no local file to shuffle around.

## 1. Create the Sheet

1. Go to [sheets.google.com](https://sheets.google.com) and create a new
   blank spreadsheet. Name it whatever you like, e.g. "Lock-In Ledger DB".
2. You don't need to create the `Config` / `Log` / `Meta` tabs by hand —
   the script creates them automatically on first save.

## 2. Add the script

1. In the Sheet, go to **Extensions > Apps Script**.
2. Delete whatever's in the default `Code.gs` editor and paste in the
   contents of [Code.gs](Code.gs) from this folder.
3. Near the top, change this line to your own random string (anything —
   think of it like a password):
   ```js
   const SECRET = 'REPLACE_WITH_YOUR_OWN_SECRET';
   ```
4. Save the script (Ctrl+S / the disk icon).

## 3. Deploy it as a Web App

1. Click **Deploy > New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Settings:
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Click **Deploy**. The first time, Google will ask you to authorize the
   script — approve it (it's your own script touching your own Sheet).
5. Copy the **Web app URL** it gives you — this is the "endpoint" the
   ledger will connect to.

> Anyone with this exact URL *and* your secret key can read/write the
> Sheet. Don't post it publicly. Treat it like a password-protected link.

## 4. Connect the ledger

1. Open `lock-in-ledger.html` (once deployed to GitHub Pages, this will be
   a URL you can open from your phone or laptop — see the main README).
2. On first load it'll ask for the endpoint URL and your secret key.
   Paste both in and hit connect.
3. That's it — it loads straight from the Sheet, and every save writes
   straight back to it.

## Updating the script later

If you ever edit `Code.gs` (e.g. to add a feature), you need to
**re-deploy**: Deploy > Manage deployments > pick the existing deployment >
edit (pencil icon) > Version: "New version" > Deploy. Just saving the file
in the script editor is *not* enough — the live Web App keeps running the
old code until you push a new version.

## Backups

Google Sheets keeps full version history for free — **File > Version
history > See version history** in the Sheet. If the ledger ever writes
something wrong, you can roll the whole Sheet back to an earlier point.
