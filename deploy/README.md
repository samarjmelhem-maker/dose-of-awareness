# Putting the site on a web server

The site is static files. Copy everything in the repository's root folder to the web root of the new address, then add the settings file for the server in use:

- Microsoft IIS: copy `deploy/web.config` into the web root.
- nginx: use `deploy/nginx.conf` as the server block.
- Apache: copy `deploy/htaccess.txt` into the web root and rename it to `.htaccess`.

The three files set the same things: the file types the site uses, five security headers, a one-day cache for ordinary files, and no cache for `sw.js` and `assets/js/config.js`.

The security headers were tested against every page and every flow of the site on 4 December 2026 with a test server that sent exactly these values: no page and no script was blocked. The three files themselves have not been run on an IIS, nginx or Apache server, so check the acceptance list in the IT guide after copying.

HTTPS is required. Installing the site on a phone, the microphone, sharing and the certificate signatures only work on a secure address.

To keep the server up to date, pull the `main` branch of the repository on a schedule, or copy a new ZIP when the supervisor sends one. The folders `.git`, `.github`, `tools` and `deploy` are not needed by visitors.

If the feedback sheet is not used, `https://script.google.com https://script.googleusercontent.com` can be removed from `connect-src`.
