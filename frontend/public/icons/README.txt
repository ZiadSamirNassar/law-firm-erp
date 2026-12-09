Law Firm ERP & Management System — app icon assets

Files:
- icon.svg                 Master vector, 512x512 viewBox
- icon-512x512.png         PWA / maskable source
- icon-192x192.png         Standard PWA icon
- apple-touch-icon.png     iOS home-screen icon (opaque navy background)
- favicon-32x32.png        Browser favicon
- favicon-16x16.png        Browser favicon

Palette: navy #0F172A, inset navy #1E293B, legal gold #D97706 / #B45309.
The emblem is centered with generous inset padding for maskable use.

Suggested manifest entries:
{
  "icons": [
    { "src": "/icons/icon-192x192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512x512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icons/icon-512x512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}

In index.html:
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/icons/favicon-16x16.png">

Copy the contents of this folder into frontend/public/icons/.
