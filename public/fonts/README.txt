Brand fonts for the login screen
================================

Drop the font files here (this exact folder) with these exact names:

  Peace Sans  (the big "MANABI" wordmark):
    public/fonts/PeaceSans.woff2      ← preferred (smallest)
    public/fonts/PeaceSans.otf        ← also works
    public/fonts/PeaceSans.ttf        ← also works

  Helvetica World  ("Learning Management System" + the tagline):
    public/fonts/HelveticaWorld.woff2 ← preferred
    public/fonts/HelveticaWorld.otf   ← also works
    public/fonts/HelveticaWorld.ttf   ← also works

You only need ONE format per font (woff2 is best). The @font-face rules that
load these live in app/globals.css. Until the files are here, the page falls
back to a bold sans (MANABI) and Helvetica/Arial (labels) automatically — no
error. After adding a file, hard-refresh the page (Ctrl/Cmd+Shift+R).

Tip: to convert an .otf/.ttf to .woff2, use https://cloudconvert.com/ttf-to-woff2
or the `woff2_compress` tool — but .otf/.ttf work fine too.
