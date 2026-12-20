# Command Vault

The git, Docker and server commands you always forget, in one app on your phone and laptop.
Search, tap, copied. Works with no internet. No account, no server, no monthly bill.

## What's inside

```
app/                    the app itself (this is what you put online)
  index.html            screens and styles
  app.js                how the app behaves
  core.js               search, blanks, import and export
  library.js            the 274 built-in commands (edit freely)
  sw.js                 makes it work offline
  manifest.webmanifest  name and icon for "Add to Home Screen"
  icons/                app icons
samples/
  example-commands.json   three example commands to import
  blank-template.json     the file format, ready to fill in
README.md               this file
LICENSE.txt             what you can and can't do with it
```

## What it does

- **274 commands built in**, in 12 groups: Git, Docker and Compose, files and text, SSH and tmux, curl and network, npm, pnpm and nvm, PM2, nginx and certbot, systemd and journalctl, server basics (memory, processes, ufw, cron, swap), PostgreSQL and MySQL.
- **Search** that forgives you. "undo commit", "port in use" and "backup mysql" all find the right thing.
- **Tap to copy.** Words in blue are blanks, like `{branch}`. The app asks for them, shows the finished command, then copies it. It remembers what you typed last time, so your server's address is already there.
- **Saved:** star the ones you use most. They show on the first screen.
- **Recent:** exactly what you copied, blanks filled in. Tap to copy it again.
- **Your own commands:** add scripts and snippets with blanks, notes, search words and your own categories.
- **Edit or hide** any built-in command. You can restore the original.
- **Turn off whole groups** you never use, like MySQL.
- **Back up, restore, import and export** as a JSON file.
- **Light and dark mode.** On a computer: `/` to search, arrow keys to move, Enter to copy, Esc to clear.

Works on iPhone (iOS 15 and later), Android, iPad, Mac and Windows, in Safari, Chrome, Edge and Firefox.

## Put it online (free)

You need any static hosting. Two easy ones:

**GitHub Pages**
1. Make a new public repository on github.com.
2. Click "uploading an existing file" and drag in everything inside the `app` folder (the files and the `icons` folder).
3. Commit, then open Settings, Pages. Set Source to "Deploy from a branch", branch `main`, folder `/ (root)`, and Save.
4. After a minute or two your app is at `https://YOUR-USERNAME.github.io/REPO-NAME/`.

**Netlify Drop**
1. Go to app.netlify.com/drop.
2. Drag the `app` folder onto the page. You get a link straight away.

Then open the link on your phone and add it to the home screen:
- **iPhone:** in Safari, tap Share, then Add to Home Screen.
- **Android:** in Chrome, tap the menu, then Install app (or Add to Home screen).

Open it once with internet so it can save itself for offline use. On iPhone, close it fully and open it again once more.

Copying needs a secure link (`https://`). GitHub Pages and Netlify give you one. If you open `index.html` straight from your computer's files, copying may fall back to a "select and copy" box.

## Blanks

Any word in single braces is a blank:

| You write | You get |
|---|---|
| `git switch -c {branch}` | asks for Branch |
| `ssh -p {port=22} {user}@{host}` | Port is already filled with 22 |
| `git tag -a v{version} -m "v{version}"` | asks once, fills both |

These stay as they are, so real shell and template syntax is safe:
`${HOME}`, `%{http_code}`, `{{.Names}}`, `{}` in `find -exec`, `{a,b}` and `{1..5}`.
To keep a word in braces exactly as it is, write a backslash before it: `\{name}`.

If you leave a blank empty and it has no default, it copies as `{name}` so you can see it.

## Make it yours

Open `app/app.js` in any text editor. At the top:

```js
var CONFIG = {
  appName: 'Command Vault',
  tagline: 'The commands you always forget. Search, tap, copied.',
  supportUrl: '',
  supportLabel: 'Get help',
  storageKey: 'cvault_v1'
};
```

- Change `appName` to your own name. Also change the `<title>` and `apple-mobile-web-app-title` lines in `index.html`, and `name` / `short_name` in `manifest.webmanifest`.
- Put a `https://` link in `supportUrl` to show a help link in Settings.
- Put your own icons in `app/icons/` with the same file names and sizes (180, 192, 512, and a 512 "maskable" one with extra space around the logo).
- To change the main colour, search for `--blue:` in `index.html`. There's one for light mode and one for dark mode.

**Adding built-in commands.** Open `app/library.js`. Each line looks like this:

```js
C('git', 'Undo last commit, keep changes staged', 'git reset --soft HEAD~1', 'The commit is gone, your changes stay staged.', 'uncommit revert undo');
```

That's the group, the name, the command, a short note, and extra search words. Add `careful` to the search words to show a red "Careful" tag. You can add a whole new group to the `CATS` list at the top. Keep names unique inside a group, because stars and edits are linked to the group and name.

**After any change**, open `app/sw.js` and bump the version (for example `v1.0.0` to `v1.0.1`). That tells phones to fetch the new copy. On a phone, close the app fully and open it twice to see the update.

## Import file format

```json
{
  "app": "command-vault",
  "kind": "commands",
  "version": 1,
  "commands": [
    { "title": "Deploy my app", "cmd": "ssh {user=deploy}@{host} 'cd ~/app && git pull'", "desc": "Optional note", "cat": "My server", "tags": ["deploy"] }
  ]
}
```

Only `cmd` is needed. A plain list `[ { "title": ..., "cmd": ... } ]` also works.
Importing skips any command that's already in the app with the same text.
A backup file (Settings, Back up everything) also brings stars, edits, hidden commands and the recent list.

## Where the data lives

Everything is saved in the browser's local storage on that device. Nothing is sent anywhere.
That also means:
- Each device keeps its own stars and commands. Use Back up and Import to move them.
- Clearing Safari or Chrome website data erases them. Back up now and then.

## Changing the code

Plain HTML, CSS and JavaScript, no build step. The script is written in older-style JavaScript on purpose so it runs on older iPhones (iOS 15). If you add code, avoid features that came after Safari 15.0, like regex lookbehind, `Array.at()`, `structuredClone`, `crypto.randomUUID()` and CSS `:has()`.

Version 1.0.0
