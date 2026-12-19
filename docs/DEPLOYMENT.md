# Deploying to Namecheap shared hosting

The site is plain files. Nothing runs on the server except Apache or LiteSpeed serving them.

## 1. Build

In the VS Code terminal:

```powershell
npm run check
```

This runs the tests and creates the `dist` folder. Do not upload anything if a test fails.

## 2. Check the build

Open `dist` and confirm it contains `index.html`, `404.html`, `.htaccess`, `robots.txt`, `sitemap-index.xml` and one folder per page.

`.htaccess` starts with a dot, so Windows Explorer may hide it. In Explorer choose **View > Show > Hidden items**.

## 3. Upload with cPanel File Manager

1. Log in to Namecheap, open **cPanel**, then **File Manager**.
2. Open the domain's document root. For the main domain it is `public_html`; for an addon domain it is the folder cPanel shows for that domain.
3. Click **Settings** (top right) and tick **Show Hidden Files**.
4. Delete the old site files in that folder (keep `.well-known` and `cgi-bin` if they exist).
5. On your computer, zip the **contents** of `dist` (select all files inside `dist`, not the folder itself).
6. Upload the zip, then right click it and choose **Extract**. Delete the zip afterwards.

FTP works too: upload everything inside `dist` into the document root with FileZilla.

## 4. HTTPS and redirects

1. In cPanel open **SSL/TLS Status** and run **AutoSSL** for the domain if it is not green.
2. The included `.htaccess` sends every visitor to `https://` and to the bare domain (no `www`), and adds a trailing slash to page URLs.

## 5. Test the live site

- Open `/`, `/calculators/`, `/window-ac-size-calculator/` and `/btu-to-tons-converter/`.
- Open `/window-ac-size-calculator` without the slash: it should redirect to the version with the slash.
- Open `http://` and `www.` versions: both should land on `https://actonscalculator.com/`.
- Open a made up URL such as `/test-404/`: you should see the custom 404 page.
- Use each calculator once with real numbers.
- Open `/sitemap-index.xml` and `/robots.txt`.

## Moving to another host

Upload the same `dist` contents to any host that serves static files. Netlify, Cloudflare Pages and similar hosts ignore `.htaccess`, so set the HTTPS and www rules in their dashboard instead.
