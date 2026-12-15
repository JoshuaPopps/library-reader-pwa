# Library Reader — How to Use

Free phone reader for manuals you already own. Bring your own PDF — the app ships with no manuals, uploads nothing, and works offline.

![Library Reader](screenshots/library-reader-pwa.png)

![Library Reader — second view](screenshots/library-reader-pwa-2.png)

> **Before you start:** Have a PDF manual on your phone/computer. No PDF handy? Use the built-in example document (Step 3).

## Step 1: Open and install

Open [joshuapopps.github.io/library-reader-pwa](https://joshuapopps.github.io/library-reader-pwa/) on your phone. Add to Home Screen to install (Android: menu → Add to Home Screen; iPhone: Share → Add to Home Screen).

![Library tab empty state](screenshots/steps/library-reader-pwa-library-empty.png)

## Step 2: Load a manual

On the **Library** tab, pick a PDF from your device (or drag and drop it on desktop). It stays on your device — nothing is uploaded.

![file picker / loaded book in Library](screenshots/steps/library-reader-pwa-loaded-book.png)

## Step 3: No PDF handy?

Open the built-in example document to see how reading, search, and bookmarks work. The "Get the manuals" card links to legal places to buy the books.

![example document / Get the manuals card](screenshots/steps/library-reader-pwa-example-get-manuals.png)

## Step 4: Read

In the **Reader** tab:

- Prev/next page
- Jump to a page
- Zoom: fit width, 100%, 150%, 200%

It remembers the page you left off.

![Reader with zoom controls](screenshots/steps/library-reader-pwa-reader-zoom.png)

## Step 5: Search inside the book

Search the book's text. Pages index in the background while you read, and a search result jumps straight to its page.

![in-book search results](screenshots/steps/library-reader-pwa-search-results.png)

> **💡 Tip:** Give a big manual a minute to index before searching for something deep in the book.

## Step 6: Bookmark and note

Bookmark the page you're on, or add a note to it. Find them all later in the **Notes** tab, grouped by book, with "Go to page."

![Notes tab grouped by book](screenshots/steps/library-reader-pwa-notes.png)

## Step 7: Back up

From the **Data** tab, export a JSON backup of titles, bookmarks, and notes.

> **⚠️ Warning:** The PDFs themselves aren't in the backup. On a new device, load the PDFs again, then import — bookmarks reconnect.

## FAQ / Troubleshooting

**Why was my book refused?**
Loading the same book twice (same title and size) is refused as a duplicate.

**How do I delete everything?**
Delete everything in **Data** clears the whole library on that device.

**Are my manuals uploaded anywhere?**
No. Everything stays on your device.

## Related

- [Open Library Reader](https://joshuapopps.github.io/library-reader-pwa/)
- [GitHub repo](https://github.com/JoshuaPopps/library-reader-pwa)
- [Evo Diagnostic](https://github.com/JoshuaPopps/evo-diagnostic/blob/main/docs/WALKTHROUGH.md) · [Carb Tune Journal](https://github.com/JoshuaPopps/carb-tune-journal-pwa/blob/main/docs/WALKTHROUGH.md)
