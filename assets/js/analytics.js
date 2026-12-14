/* Google Analytics 4 (gtag.js). Loaded after the async gtag.js tag in <head>; calls queue on dataLayer.
 * GA_ID is synced from data/site.json by scripts/build.mjs - edit it there, not here. */
const GA_ID = 'G-KP5N2LK0KF';
window.dataLayer = window.dataLayer || [];
function gtag() { window.dataLayer.push(arguments); }
gtag('js', new Date());
gtag('config', GA_ID);
