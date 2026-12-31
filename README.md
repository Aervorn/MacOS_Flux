<p align="center">
  <img src="Design/Flux-icon.svg" width="128" alt="Flux icon" />
</p>

<h1 align="center">Flux</h1>

<p align="center">
  <a href="https://github.com/Aervorn/MacOS_Flux/releases/latest"><img src="https://img.shields.io/github/v/release/Aervorn/MacOS_Flux?label=version&color=FF6A3D" alt="Latest version" /></a>
  <img src="https://img.shields.io/badge/macOS-14%2B-1C1B33?logo=apple&logoColor=white" alt="macOS 14+" />
  <img src="https://img.shields.io/badge/Apple%20Silicon%20%26%20Intel-universal-60A5FA" alt="Universal app" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2DD4BF" alt="MIT License" /></a>
</p>

<p align="center">
  🇬🇧 English · <a href="README.fr.md">🇫🇷 Français</a>
</p>

---

Flux is a simple, good-looking RSS reader for macOS.

You add your feeds yourself (no directory, no account, no recommendations), you browse the articles as a list with thumbnails or as a grid, and you read the **full article right inside the app**, without opening your browser. Everything stays on your Mac.

Flux is a [Tauri](https://tauri.app) app (Rust core, React interface), available in English and French, with a light, dark or automatic appearance and seven accent colors. Versions up to 0.6 were native SwiftUI apps; that code is kept in the [`swift/`](swift) folder and at the `swift-final` tag.

> [!NOTE]
> **Built with the help of AI.** Flux is a personal project I built with [Claude](https://claude.ai), Anthropic's AI assistant: my skills alone wouldn't have been enough to code it entirely by myself. I decided what the app should do, made the design choices and tested every version in daily use; Claude wrote a large part of the code. Just being upfront about it.

## 📸 Screenshots

<p align="center">
  <img src="docs/home_grid_en.png" width="800" alt="Flux main window" />
</p>

| **Home: today's briefing** | **List with thumbnails** |
|:---:|:---:|
| <img src="docs/home_briefing_en.png" width="400" alt="Home with today's briefing" /> | <img src="docs/home_list_en.png" width="400" alt="List with thumbnails" /> |
| **Full-width thumbnails** | **Summary by Apple Intelligence** |
| <img src="docs/home_grid-only_en.png" width="400" alt="Full-width thumbnails" /> | <img src="docs/summary_en.png" width="400" alt="Article with a summary by Apple Intelligence" /> |
| **Similar articles grouped** | **Settings** |
| <img src="docs/similar_articles_en.png" width="400" alt="Similar articles grouped" /> | <img src="docs/settings_en.png" width="400" alt="Settings" /> |
| **Reading statistics** |  |
| <img src="docs/reading_statistics_en.png" width="400" alt="Reading statistics" /> |  |

## ✨ Features

### 📰 Your feeds, your way

- **Add a feed** by pasting its address, or simply the website's address: Flux finds the feed declared by the site, then tries the usual paths (`/feed`, `/rss`, `/atom.xml`…).
- **Folders**, collapsible, with their own unread count. Right-click a feed to rename it, move it to a folder, open its website, copy its address or delete it; or drag it onto a folder. Right-click a folder to change its icon (symbol or emoji) and color.
- **OPML import and export** (app menu) to bring your subscriptions from another reader (NetNewsWire, Reeder, Feedly…) with their folders, or to back them up.
- The site's **favicon** is shown next to each feed; the sidebar and the list can be resized, and the window remembers its size and position.
- **Limitations:** nested folders in an OPML file are flattened to their closest folder. Feeds are dragged one at a time. A feed whose last refresh failed gets a warning badge in the sidebar: hover it (or right-click › Show error…) for the message and the date of the last successful refresh; it only shows the last error, not a history.
- **Change a feed's address** (right-click › Change address…): enter the new feed or site address; the articles, their read state and the favorites are kept, and the change is carried over by sync to your other Macs.

### 🏠 Home

Flux opens on **Home**, a briefing of what's new, with nothing to set up: today's date, the number of articles published today, your unread count and feeds with an error; **trending topics** (stories covered by several of your sources in the last 48 hours, the most covered first); your **unread articles from the last 24 hours**, with a link to all the others; and the latest unread articles of each **smart folder**. An article opens in place, with a back arrow.

The page adapts to the window: Flux picks the number of articles and their size to fill it without scrolling. An empty section isn't shown, and when today's unread articles aren't enough, older ones fill the rest.

- **Limitations:** trending topics rely on the grouping of similar articles: the section disappears when grouping is turned off. In a small window with many topics and smart folders, the page can still scroll.

### 🖼️ A list you enjoy browsing

- Three layouts, switched in the toolbar: **list** (thumbnail, source, date, title and 0 to 4 lines of the start of the article, 2 by default), **grid** (cards with the title, the number of columns adapts to the width) and **full-width grid**, where an article opens in place, with a back arrow.
- Thumbnails come from the feed (`media:thumbnail`, `enclosure`…), from the first image of the article, or as a last resort from the page's `og:image`.
- **Search** the articles of the current view, in the title, the body or both (the ✕ button or Esc clears the field), **hide read articles** with one button, **mark all as read**. Esc, or a click in an empty area of the list, deselects the open article.
- Views: Home, All articles, Unread, Favorites, History, folders, feeds and tags.
- **Keyboard:** J / K (or the arrows) move through the list, Space scrolls the article and moves on to the next one at the bottom, M toggles read, S toggles favorite, B opens the article in your browser. Also ⌘A (select all), ⌘N (add a feed), ⌘R (refresh), ⇧⌘K (mark all as read), ⌥⌘S (statistics).
- **Multiple selection:** ⌘-click or ⇧-click to select several articles, then right-click to mark them as read, favorite them or tag them at once.

### 📖 The full article, in the app

- When a feed only provides an excerpt, Flux downloads the page and extracts the article with [Readability.js](https://github.com/mozilla/readability), the engine behind Firefox's Reader View. A button switches between the feed version and the full article.
- Clean reading layout, light or dark, with an adjustable text size (⌘+ or ⌘= / ⌘− / ⌘0), three text widths and a choice of article fonts. Links open in your default browser.
- **A link's address** appears at the bottom left of the article when you hover it, or reach it with Tab: you know where it leads before you click.
- **Print or export as PDF** from the article toolbar: the PDF button asks where to save, then writes the article to a file with the print layout (no sidebar, no buttons).
- **Limitations:** articles reserved for a site's subscribers stay cut, since the site itself doesn't serve the rest. Pages built entirely in JavaScript can be extracted poorly: the “Open in browser” button is there for those. The address shown is the link's own: if the site then redirects elsewhere, Flux can't know; a domain name with accents is shown in its technical form (`xn--…`). Embedded videos from YouTube, Vimeo and Dailymotion show a “Play the video” box and only load when you click it (and not offline); other players are removed from the article, only their link remains.

### ✨ Summaries with Apple Intelligence

The **Summarize** button of the article toolbar sums the article up in 3 to 5 bullet points, in the language of the interface, with Apple's on-device model: nothing leaves your Mac. Settings › Reading can also summarize every article you open automatically.

- **Limitations:** requires macOS 26 and an Apple silicon Mac with Apple Intelligence turned on; elsewhere the button is hidden. Only the first 7,000 characters of an article are summarized. Apple's model may still decline some sensitive texts, and a summary can contain mistakes. Summaries aren't saved: they're forgotten when you quit Flux.

### 🧲 Similar articles

When several sources publish the same story within 48 hours, Flux groups them: only one article appears in the lists, with a “+N” badge, and the article shows the other sources so you can read their version. Reading it marks the whole group as read.

- Articles are grouped when they point to the same link, or when their titles share enough distinctive words. Four levels in the app menu › Settings: off, low, normal, high.
- Right-click › Remove from group when two different stories got grouped.
- Titles worded differently are also compared **by meaning**, with Apple's on-device language models (as in the Swift version).
- **Limitations:** the meaning comparison needs the language model of the title's language on your Mac (French and English work); without it, only the words and links count. The result is never perfect, hence the sensitivity levels.

### 🚫 Keyword filters

Rules (menu › Filters) act on articles by a keyword in their title, ignoring case and accents: **hide** the article, or simply **mark it as read**. **Smart folders** (section of the same name in the sidebar, at the level of « Flux », or menu › Filters) gather the articles whose title contains one of their keywords (any of them), whole word or not; an article that lands in a smart folder leaves its feed and its feed's folder but stays in All and Unread, and shows up in every smart folder that matches. A rule applies to all feeds or only to the ones you check, to the whole word or anywhere in the title, and shows how many articles it affects.

- Rules apply to existing and incoming articles; favorites are never filtered. Deleting a rule brings back the articles it was hiding.
- **Limitations:** only the title is checked, not the article text; the oldest rule wins and rules can't be reordered. Smart folders have no per-feed scope and no « exclude » keywords.

### ⭐ Favorites, tags and history

- **Favorites** are never deleted and never marked as read automatically.
- **Tags** to organize favorites (right-click on an article › Tags, or the tag button in the article toolbar). Tags are listed in the sidebar.
- **History** lists the articles you've opened, most recent first.
- **Mark articles as read** immediately, after a few seconds, or never; optionally mark old articles as read automatically; delete read articles after a delay you choose (never for favorites).
- **Archive:** a favorite's images (thumbnail and up to 50 images of the text) are kept in a permanent folder that neither the cache limit nor “Clear cache” touches, and its full text is fetched when you add it. Removing the favorite releases them.
- **Limitations:** an archived favorite only has what Flux could download when you added it (a page reserved for subscribers, or an image since removed from the site, can't be recovered).

### 📊 Reading statistics

App menu › Reading statistics (⌥⌘S): articles read, time spent reading, estimated reading time (230 words per minute) and average per day, over 7 days, 30 days, 90 days or 12 months, with a chart of the articles read per day (per week over 12 months) and your most read and most active sources. An article counts as read once it has been open for 3 seconds.

- **Limitations:** the time spent on an article is capped at 30 minutes per visit. Only what Flux recorded is counted: the openings imported from the Swift version are included, but nothing before that.

### 📴 Offline reading

Settings › Feeds › *Prepare articles for offline reading*: after each refresh, Flux downloads the full text and the images of your unread articles and favorites (up to 400), so you can read them without a connection. The image cache is kept under the size you choose (250 MB to 5 GB, 1 GB by default): the least recently used images are deleted first, and a button empties the cache. An **Offline** badge appears in the toolbar when there's no connection, and Flux refreshes by itself when it comes back.

- **Limitations:** articles reserved for subscribers and pages that can't be extracted stay as the feed provides them. Preparation downloads data after every refresh, only for the articles that don't have their full text yet.

### 🔔 Notifications and menu bar

Settings › Notifications: get notified of new articles, from all feeds or only from the folders, feeds, smart folders and title keywords you choose. Clicking a notification opens the article; more than three articles at once are grouped into a single notification, which opens Unread. Flux checks the permission macOS gives it and takes you to System Settings when notifications are turned off. An option keeps Flux in the **menu bar** when you close its window, so it keeps refreshing and notifying you; ⌘Q always quits it.

- Refreshing now happens in the background, at the interval you choose, even when the window is closed.
- In the menu bar, **click** the Flux icon to see the **5 latest unread articles** (thumbnail, title, source) and open one in a click; **right-click an article** there to mark it as read without opening Flux. **Double-click** the icon to open Flux, **right-click** it for the menu (Open, Refresh, Quit).
- **Limitations:** no notification while Flux is in front, unless you check the option for it. Articles hidden or marked as read by a filter, duplicates and articles published more than 48 hours ago don't trigger any. Without the menu bar option, notifications only come while Flux is open (its window can be minimized). With the option on, closing the window also removes Flux from the Dock; a utility that manages the Dock or the menu bar (such as Vorssaint) can prevent this, quit it if Flux stays in the Dock. These settings are specific to each Mac. The latest articles window shows the 5 most recent unread articles from all feeds (hidden articles and duplicates excluded); its number isn't configurable. An option in the same settings page **launches Flux at login** (with the menu bar option on, it then starts without opening its window); it only works in the installed app, and macOS may tell you that a background item was added. Since macOS doesn't report double-clicks on menu bar icons, Flux detects them itself using your double-click speed: on a double-click, the small window briefly appears before Flux opens.

### ☁️ Sync between Macs

Settings › Sync: turn it on on each Mac (same iCloud account) to keep your **feeds, folders, custom names, filter rules, read articles, favorites and their tags** in sync. Flux writes a small state file per Mac in `iCloud Drive/Flux/devices/` and merges the others: when something changed on both Macs, the most recent change wins, item by item. **Since 0.8.5 the sync format (v2) also carries smart folders and is not compatible with the previous one: update Flux to 0.8.5 on all your Macs.** Until then, Macs on different versions ignore each other (Flux says so in Settings › Sync) and nothing is lost. The Swift version, 0.8.0 and 0.8.1 use the old format.

- Not synced: settings, history and images.
- **Limitations:** iCloud Drive must be turned on; changes arrive as fast as iCloud Drive carries the files (usually within a minute). The first time, macOS may ask permission to access iCloud Drive: allow it, Flux retries by itself.

### 💾 Backup to iCloud Drive

Settings › Backup: once a day, Flux stores a complete copy of its database (feeds, folders, articles, favorites, tags, rules, history, settings) as a `.zip` in `iCloud Drive/Flux/Sauvegardes/<Mac name>/`, keeping the last 3 to 30. Unlike sync, deleting something doesn't touch backups already made.

- **Restore** replaces the current contents at the next launch; the current contents are set aside first.
- **Limitation:** backups made by the Swift version use another format and can't be restored here (use the import described below instead).

### 🎨 Appearance

The interface follows the same design as the author's other apps (Nuvora, Glypho, Octopus): a full-height sidebar with a footer (statistics, settings, version), a header bar, light menus and dialogs. **System** follows macOS, including when it switches between light and dark during the day; you can also force **Light** or **Dark**. The accent color is the one of macOS, or Aurora, Ocean, Forest, Sunset, Rose or Graphite. Printing and PDF export stay light.

- **Limitations:** appearance and accent color are set per Mac (not synced); there's no theme editor. The Sepia, Dawn, Pure black, Nord and Forest themes of earlier versions no longer exist: an old setting becomes Light or Dark, and the old accent the closest new color.

### ⚙️ Settings

A single column of sections to unfold: folded, each one sums up its values, and Flux remembers the ones you leave open.

Appearance (system, light or dark, accent color), interface font and sidebar density, article font, text size and width, number of summary lines in the list, language (system, French or English; “System” shows English when your Mac isn't in French), refresh interval, mark-as-read delay, automatic cleanup, duplicate sensitivity, offline preparation and image cache size, favorites archive, notifications, menu bar and launch at login, automatic summaries, automatic update checks. A short **tour** of Flux opens on first launch (app menu › Discover Flux to see it again).

## 🧩 Compatibility

**macOS 14 (Sonoma) or later**, on Apple Silicon and Intel Macs. Summaries with Apple Intelligence require macOS 26 and an Apple silicon Mac.

Feed formats: **RSS 2.0**, **RSS 1.0 (RDF)**, **Atom** and **JSON Feed**, served over `https` or `http`.

## 🔐 Required permissions

Two, both optional: **notifications**, if you turn them on (Flux shows the permission macOS gives it and opens System Settings for you); and **iCloud Drive**, if you turn on sync or backup (macOS asks once). Otherwise Flux only uses the network to download your feeds, their articles and their images.

## 🔒 Privacy

Flux collects nothing and sends nothing about you. There is no account, no analytics and no tracking. Apart from the optional sync through your own iCloud Drive and the check for a new version on GitHub, the only network requests go directly to the sites you subscribe to: their feeds, the pages of their articles, their images and their favicons. The one exception is an embedded video: YouTube, Vimeo or Dailymotion is only contacted if you click “Play”. Summaries are computed on your Mac by Apple's model. Everything is stored on your Mac:

- articles, feeds, folders and settings: `~/Library/Application Support/io.github.aervorn.flux/flux.sqlite`;
- thumbnails and images: `~/Library/Application Support/io.github.aervorn.flux/images`; archived favorites' images: `…/archive`;
- sync and backup (if turned on): `iCloud Drive/Flux/`, stored in your own iCloud.

## 📥 Installation

1. Download `Flux-x.y.z.dmg` from the [latest release](https://github.com/Aervorn/MacOS_Flux/releases/latest).
2. Open it and drag **Flux** onto the **Applications** folder.
3. Launch Flux from your Applications folder.

> [!WARNING]
> **Flux isn't notarized by Apple.** It's signed with the author's own certificate, not with a paid Apple Developer account, so macOS blocks it the first time it's opened. This is expected; you only need to allow it once:
>
> 1. Open Flux: macOS says it can't verify it. Click **Done**.
> 2. Open **System Settings › Privacy & Security** and scroll down to the **Security** section.
> 3. Next to the message about Flux, click **Open Anyway**, then confirm with your password.
>
> On macOS 14 (Sonoma) you can instead Control-click the app and choose **Open**.
>
> If you prefer the Terminal: `xattr -dr com.apple.quarantine /Applications/Flux.app`
>
> You can check that the download is genuine by comparing its SHA-256 checksum (`shasum -a 256 Flux-x.y.z.dmg`) with the one given in the release notes.

### Coming from the Swift version (0.6 and earlier)

Updating from inside the old app installs the new Flux in its place. On first launch, if Flux finds your old data, it offers to **import** your feeds, folders, articles, favorites, tags, filter rules and settings (your old data is only read, never changed). You can also start the import later from the app menu. The import is only offered while the new database is empty.

Your reading history and reading times are imported too, so your statistics carry on.

## 🔄 Updating

Flux checks for a new version each time it opens, then every 24 hours while it stays open. When there is one, the **Updates** row of the sidebar shows it: click it to read what's new and install it. Nothing is installed without your consent.

- **Check yourself**: **Flux › Check for Updates…** in the menu bar, the ☰ menu of the header bar, or **Settings › Updates**.
- **Turn automatic checks off**: **Settings › Updates**. You can still check by hand.
- **Window closed (menu bar) or minimized**: Flux sends one notification per version, provided macOS allows its notifications; click it to open the update window.
- **Installing**: the sidebar shows the download progress, then Flux restarts and comes back to the front. If it can't, the row becomes **Restart Flux**, without downloading again.

Updates are signed, and Flux refuses any file that wasn't signed by the author.

## 📝 Changelog

### 1.0.0
- Flux reaches **version 1.0**: everything planned at the start is there.
- New: **Home** uses the whole window, and picks the number of articles and their size to fill it without scrolling. An empty section is no longer shown, and **See all … unread** leads to the rest.
- New: **Settings** now fit in a single column of sections to unfold. Folded, each one sums up its values, and Flux remembers the ones you leave open.
- New: in an article, a **link's address** appears at the bottom left when you hover it, or reach it with Tab.
- Fix: after an update, or after restoring a backup, Flux **comes back in front of the other windows**.
- Fix: in a long list, the **scroll bar handle** was almost invisible; it is now larger and has more contrast.
- Security: macOS now prevents another program from injecting code into Flux or reading its memory.
- Change: **Mark all as read** and the layout buttons are no longer in the toolbar on Home; they stay in the article lists.
- Limitation: the version already installed is the one that restarts Flux. When updating to 1.0.0, it can still reopen behind your windows; this is settled from the next update on.
- Limitation: in a small window with a lot to show, Home can still scroll.

### 0.14.0
- New: **Settings › Updates** shows your version and the date of the last check, and lets you turn automatic checks off. **Check for Updates…** is also in the **Flux** menu.
- Improvement: the sidebar shows the **progress** of an update's download, and errors are clearer.
- Fix: a **deleted** feed, folder or tag **no longer comes back** after 60 days when the sync file of an old Mac is still in iCloud Drive.
- Fix: an article **without a date** no longer comes back as unread after being cleaned up.
- Fix: syncing, backing up or restoring **no longer freezes the window**.
- Fix: a **damaged backup**, or one made by a newer version, is refused instead of preventing Flux from starting.
- Fix: apostrophes and the € sign show correctly on old websites (Windows-1252).
- Improvement: a feed that hasn't changed is no longer downloaded in full, and Flux does less work in the background.
- Security: protection against booby-trapped feeds, and an extra barrier around the content of articles.
- Change: backups are now in `iCloud Drive/Flux/Sauvegardes`. To find the old ones in Flux, move them from `Sauvegardes Tauri`.
- Limitation: a Mac turned on again after more than 60 days can still bring back items deleted on another Mac in the meantime.

### 0.13.2
- Fix: Flux now checks for a new version **every 24 hours** while it stays open, not only at launch. If its window is closed (menu bar) or minimized, a **notification** tells you about it; click it to see what's new and install it.
- Fix: **notifications** (new articles, test) could be sent without ever showing on recent versions of macOS. Flux now sends them through Apple's current system.
- Fix: in English, sizes (image cache, favorites archive, backups) are now shown in KB, MB and GB instead of Ko, Mo and Go.
- Improvement: the update window shows the version you have, and its button to close it says **Later**.
- Limitation: the notification needs Flux's notifications to be allowed in macOS; otherwise, only the sidebar shows the new version.

### 0.13.1
- New: **Language** offers **System**, which follows the language of macOS (French, otherwise English). The “Automatic” appearance is now called **System** too.
- New: deleting a rule or a smart folder from **Settings › Filters** asks for confirmation.
- Improvement: error messages are clearer and show in the language of the app; sync and backup errors are in red.
- Fix: in Settings › Reading, the font cards no longer overflow their panel at some window widths.
- Limitation: some errors keep a technical detail in English in parentheses, provided by macOS.

### 0.13.0
- A **shared look** with my other apps (Navloom, Nuvora, Glypho, Vestora): same buttons, windows, About box, menus and colors.
- **Settings** are now a full screen in columns of cards (Appearance, Reading, Feeds, Filters, Notifications, Backup, Sync) instead of a window with tabs.
- **Updates**: no window at launch anymore; the sidebar row shows a dot when a new version exists, and **update notes** show in the language of the app.
- Keyboard shortcuts are shown as keys (⌘ ,) in the sidebar, and confirmations appear as a short toast.

### 0.12.0
- New: **new look**, the same as Nuvora, Glypho and Octopus: a full-height sidebar with small-caps sections and a separator line before the smart folders, a 52 px header bar, flatter menus and dialogs, new buttons and fields.
- New: the sidebar has a **footer** with Statistics, Settings (⌘,), the version (a click checks for updates) and a summary of your feeds.
- Change: the **themes** are replaced by an appearance (Automatic, Light or Dark) and an accent color (macOS, Aurora, Ocean, Forest, Sunset, Rose or Graphite). Sepia, Dawn, Pure black, Nord and Forest are gone; your current setting is converted to the closest one.
- Fix: **About Flux** in the Flux menu now opens the same window as the one in the app menu, instead of the standard macOS panel. The menu is also translated, and has **Settings…** (⌘,).
- Limit: the settings are still a window with a list on the left, not side-by-side panels.

### 0.11.3
- Fix: **thumbnails** that were missing for some recent articles now come back. When a site publishes its image a little after the article, Flux used to try once and give up; it now retries on each refresh for 3 days (30 images at most per refresh).

### 0.11.2
- Fix: the **Dock icon** now follows the light / dark appearance of macOS 26 or later, including when Flux is closed and pinned in the Dock. It is now an Icon Composer icon with a dark variant (the previous attempt, swapping the image while running, did not work). macOS 14 and 15 keep the light icon.

### 0.11.1
- Fix: with **Launch at login** on, Flux no longer starts twice at login (two icons in the menu bar): a second Flux now quits at once if one is already running.
- Fix: the **Dock icon** now follows the light / dark appearance of macOS (it stayed light).

### 0.11.0
- **Launch at login**: a new option in Settings › Notifications. With **Keep Flux in the menu bar** on, Flux starts at login without opening its window.
- **Menu bar window**: it now only lists **unread** articles, and a **right-click** on an article marks it as read without opening Flux.
- **Dock icon** now follows the light / dark appearance of macOS while Flux is running (the icon of a closed app pinned in the Dock stays light).
- Esc, or a click in an empty area of the list, **deselects the article**: with *Hide read articles* on, you can now get the empty view after reading the last unread article.
- The update error message about a missing update is now translated.

### 0.10.1
- Fix: the latest articles window of the menu bar no longer opens on its own when feeds are refreshed in the background.

### 0.10.0
- **Latest articles from the menu bar**: click the Flux icon to see the 5 most recent articles with their thumbnail and source, and open one in a click. Double-click the icon to open Flux; the menu is now on right-click.
- **Clear search** button (✕) in the search field; Esc clears it too.

### 0.9.1
- Fix: with **Keep Flux in the menu bar** turned on, closing the window now also removes Flux from the Dock and the app switcher (⌘Tab). It comes back as soon as you reopen the window.

### 0.9.0
- **Home**: Flux now opens on a briefing with today's figures, trending topics covered by several sources, your smart folders and the unread articles of the last 24 hours.
- **Notifications** of new articles (all feeds, or a selection of folders, feeds, smart folders and keywords), with background refresh and an option to **keep Flux in the menu bar** when the window is closed.
- **Summaries with Apple Intelligence**, on your Mac, with the Summarize button or automatically (macOS 26, Apple silicon).
- **Five new themes** (Sepia, Dawn, Pure black, Nord, Forest), day and night themes in automatic mode, and a choice of accent color.
- Fix: a window resized to fill the screen (without full screen) no longer reopens with an empty band at the top.

### 0.8.5
- **Smart folders**: a new section in the sidebar, next to « Flux ». Each folder gathers articles by keywords (title, any keyword, optional whole word). Matching articles leave their feed and its folder, but stay in All and Unread.
- **Better search**: choose to search in the title, the body of the article, or both.
- **Summary lines in the list layout**: from 0 to 4 lines of the start of the article (Settings), 2 by default.
- Fixes: the expand/collapse arrow of folders is now at the far right of the row; in the list layout, the thumbnail now takes the full height of the card.
- ⚠️ **Sync format changed (v2)** to carry smart folders: update Flux to 0.8.5 on **all** your Macs. Macs on different versions don't see each other until they are all updated.

### 0.8.1
- **Feed errors in the sidebar**: a warning badge appears next to a feed that couldn't be refreshed; hover it for the message.
- **Folder icon and color** (right-click a folder): symbols, emojis and a color palette.
- **Drag a feed onto a folder** (or onto “Feeds” to take it out), and a closed folder opens when you hover it while dragging.
- **Embedded videos** (YouTube, Vimeo, Dailymotion) can be played in the article, loaded only when you click.
- **Direct PDF export** from the article toolbar, without going through the print dialog.
- A feed's **address change is now carried over by sync**: your other Macs keep the articles and their state.

### 0.8.0
- **Flux is now built with Tauri** (Rust core and React interface) instead of SwiftUI: a new look, with a dark theme, three layouts (list, grid, full-width grid) and resizable panels.
- **Your data comes with you**: the first launch offers to import everything from the Swift version (feeds, folders, articles, favorites, tags, filter rules, settings).
- Same iCloud sync format as before, and a new daily backup to iCloud Drive (separate folder: backups from the Swift version can't be restored here).
- Automatic updates with the Tauri updater, signed with a new key.
- Everything from the Swift version is back: reading statistics, offline reading, favorites archive, single-key shortcuts (J/K/M/S/B), multiple selection, changing a feed's address and the first-launch tour. Similar articles are compared by meaning again too.
- The Swift source stays available in the `swift/` folder and at the `swift-final` tag.

### Swift versions

#### 0.6.0
- **Tags under each favorite**: in Favorites and in tag views, each article shows its tags right below it, on several lines if needed.
- **New option: hide tagged articles from Favorites** (**Settings › General**). Tagged articles then only appear in the view of their tags.
- Closing the main window now also closes the Settings window, which used to stay open on its own (and it no longer reopens at the next launch).

#### 0.5.1
- New app icon made for macOS 26: it adapts to the light, dark, clear and tinted icon styles (no more dark border in the Dock in dark mode).

#### 0.5.0
- **Tags for favorites**: right-click on articles › Tags, or the tag button in the article toolbar. Tags appear under Favorites in the sidebar.
- **Filter rules on several feeds**: check the feeds a rule applies to. Shortcut: right-click a feed › New Filter Rule….
- **Backup to iCloud Drive**: a complete daily copy of Flux, with one-click restore (**Settings › iCloud**).
- **Export as PDF and print** an article (toolbar button, ⌥⌘E, ⌘P).
- **Change a feed's address** without losing its articles (right-click › Change Address…).
- A short tour of Flux on first launch, and a "What's New" window after updates (both in the **Help** menu).
- Clearer context menus in the sidebar, and the General settings tab no longer needs scrolling.

#### 0.4.0
- Automatic updates with [Sparkle](https://sparkle-project.org): Flux checks for new versions once a day (**Flux › Check for Updates…**, options in **Settings › General**).
- "Hide read articles" button in the toolbar (also in the **View** menu), for All Articles, folders and feeds.
- The **Add Feed**, **New Folder** and **Refresh** buttons are now in the sidebar.

#### 0.3.1
- New signing certificate and bundle identifier. Your feeds, articles and favorites are kept; settings are reset.

#### 0.3.0
- First downloadable version (DMG).
- Sync between Macs through iCloud Drive: feeds, folders, names, filter rules, read articles and favorites.
- Adjustable article text size (⌘+ or ⌘= / ⌘− / ⌘0).
- "Fetch Older Articles" for feeds that only publish their last few items (WordPress sites).
- Favorites are kept when their feed is deleted.
- More reliable grouping of similar articles, settings window that fits its content.

#### 0.2
- JSON Feed support, full-width thumbnails, keyword filters, favorites archive and History, reading statistics, grouping of similar articles from several sources, settings in tabs.

#### 0.1
- First version: manual feeds and folders, list and thumbnail views, full article reading with Readability, search, multiple selection, Reeder-style shortcuts, offline reading, OPML import/export, settings, English and French, light and dark mode.

## 🛠️ Building from source

Requirements: macOS 14 or later, [Rust](https://rustup.rs) (stable), Node.js and [pnpm](https://pnpm.io), and the Xcode command-line tools (for `swiftc`). Summaries need the macOS 26 SDK (Xcode 26 or later); with an older SDK, Flux builds without them.

```bash
git clone https://github.com/Aervorn/MacOS_Flux.git
cd MacOS_Flux
pnpm install
pnpm tauri dev      # runs the app in development
```

`cargo test -p flux-core` runs the tests of the Rust core, `pnpm check:i18n` checks that both languages have the same texts and that every error is translated, `pnpm lint:css` checks that the styles use the shared `aervorn-ui` variables. `pnpm tauri build` builds the app; no Apple developer account or certificate is needed.

```
crates/flux-core/   Rust core without Tauri: database, feeds, filters, similar articles, sync, backup
src-tauri/          Tauri shell: commands, window, updater, notifications, bundle
src-tauri/swift/    Swift bridges: Apple Intelligence summaries, notifications
src/                React interface (components, reader, locales fr / en)
swift/              the former SwiftUI app (kept for reference)
Design/             app icon and DMG background
scripts/            make-dmg.sh (release), setup-updater-key.sh, check-i18n.mjs
```

To build a DMG like the published ones, `scripts/make-dmg.sh` builds the universal app, checks its signature and creates the disk image, `latest.json` (Tauri updates) and `appcast.xml` (Sparkle, for the Swift versions). It needs [create-dmg](https://github.com/create-dmg/create-dmg), a signing certificate whose name is set at the top of the script, and the update key created once by `scripts/setup-updater-key.sh`.

## 🤝 Contributing & issues

Bug reports, ideas and pull requests are welcome!

- **A feed that doesn't load properly?** [Open an issue](https://github.com/Aervorn/MacOS_Flux/issues/new) with the feed's address, your macOS version, what you expected and what happened. A screenshot helps a lot.
- **An idea?** Open an issue to discuss it first.
- **A pull request?** Keep it focused on one change. The interface texts are in `src/locales/fr.json` and `src/locales/en.json`: any new text must exist in both.

## ⚠️ Disclaimer

Flux is provided **“as is”, without any warranty**. The author can't be held responsible for any data loss or other damage. Use it at your own risk.

Flux isn't affiliated with the sites whose feeds you read. Articles, images and logos belong to their respective authors.

## 📄 License

Flux is released under the [MIT License](LICENSE).

Third-party components (Readability.js, fonts, libraries) and their licenses are listed in [NOTICE.md](NOTICE.md).
