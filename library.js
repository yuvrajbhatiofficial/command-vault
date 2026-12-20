/* Built-in command library.
   Each line: C(category, title, command, description, extra search words)
   A word in single braces like {branch} is a blank you fill in before copying.
   {port=3000} gives it a default. Write \{name} to keep the braces as they are.
   The word "careful" in the search words shows a red "Careful" tag.
   You can add, remove or change lines here. Keep each title unique inside its category. */
(function (root) {
  'use strict';
  var CATS = [
    { id: 'git', name: 'Git', color: '#f05033', icon: 'G' },
    { id: 'docker', name: 'Docker', color: '#1d63ed', icon: 'D' },
    { id: 'linux', name: 'Files and text', color: '#5856d6', icon: 'F' },
    { id: 'ssh', name: 'SSH and remote', color: '#30b0c7', icon: 'S' },
    { id: 'net', name: 'curl and network', color: '#34a853', icon: 'N' },
    { id: 'node', name: 'npm, pnpm and Node', color: '#cb3837', icon: 'n' },
    { id: 'pm2', name: 'PM2', color: '#2b037a', icon: 'P' },
    { id: 'nginx', name: 'nginx and HTTPS', color: '#009639', icon: 'X' },
    { id: 'systemd', name: 'systemd and logs', color: '#ff9500', icon: 'L' },
    { id: 'server', name: 'Server basics', color: '#8e8e93', icon: '$' },
    { id: 'postgres', name: 'PostgreSQL', color: '#336791', icon: 'Pg' },
    { id: 'mysql', name: 'MySQL', color: '#00758f', icon: 'M' }
  ];
  var L = [];
  function C(cat, title, cmd, desc, tags) { L.push({ cat: cat, title: title, cmd: cmd, desc: desc || '', tags: tags || '' }); }

  // ------------------------------------------------------------------ Git
  C('git', 'Short status with branch', 'git status -sb', 'What changed, in one short list, plus how far ahead or behind you are.', 'changes modified');
  C('git', 'Stage everything', 'git add -A', 'Stages new, changed and deleted files in the whole repo.', 'add all');
  C('git', 'Stage parts of files', 'git add -p', 'Walks you through each change so you can pick what goes in the commit. y = yes, n = no, s = split.', 'patch hunk interactive');
  C('git', 'Commit with a message', 'git commit -m "{message}"', '', 'save');
  C('git', 'Stage tracked files and commit', 'git commit -am "{message}"', 'Stages changed files Git already knows about (not new files) and commits.', 'save quick');
  C('git', 'Add to the last commit', 'git commit --amend --no-edit', 'Puts what you staged into the last commit, same message. Only for commits you haven\'t pushed.', 'forgot file fix');
  C('git', 'Change the last commit message', 'git commit --amend -m "{message}"', 'Only for commits you haven\'t pushed yet.', 'rename reword typo');
  C('git', 'Undo last commit, keep changes staged', 'git reset --soft HEAD~1', 'The commit is gone, your changes stay staged and ready to commit again.', 'uncommit revert undo');
  C('git', 'Undo last commit, keep changes as edits', 'git reset HEAD~1', 'The commit is gone, your changes stay in the files but unstaged.', 'uncommit undo mixed');
  C('git', 'Throw away all local changes', 'git reset --hard HEAD', 'Every uncommitted change in tracked files is lost. New untracked files stay.', 'discard reset careful');
  C('git', 'Discard changes in one file', 'git restore {file}', 'Puts the file back to how it was at the last commit.', 'checkout revert undo');
  C('git', 'Unstage a file', 'git restore --staged {file}', 'Takes it out of the next commit. Your edits stay.', 'reset remove');
  C('git', 'Stop tracking a file but keep it', 'git rm --cached {file}', 'Use after adding it to .gitignore. Add -r for a folder.', 'gitignore untrack');
  C('git', 'Preview deleting untracked files', 'git clean -nd', 'Lists the untracked files and folders that the next command would delete. Deletes nothing.', 'dry run');
  C('git', 'Delete untracked files and folders', 'git clean -fd', 'Deleted for good. Run the preview first.', 'remove careful');
  C('git', 'Create a branch and switch to it', 'git switch -c {branch}', 'On older Git: git checkout -b {branch}', 'new checkout');
  C('git', 'Switch branch', 'git switch {branch}', '', 'checkout change');
  C('git', 'List all branches', 'git branch -a', 'Local and remote branches.', 'show');
  C('git', 'Rename the current branch', 'git branch -m {new_name}', '', 'move');
  C('git', 'Delete a local branch', 'git branch -d {branch}', 'Refuses if it isn\'t merged. -D forces it.', 'remove');
  C('git', 'Delete a branch on the remote', 'git push origin --delete {branch}', '', 'remove remote');
  C('git', 'Push a new branch', 'git push -u origin {branch}', 'Sets the upstream, so later you can just run git push.', 'upstream first');
  C('git', 'Pull with rebase', 'git pull --rebase', 'Puts your local commits on top of the remote ones, no merge commit.', 'update sync');
  C('git', 'Fetch everything and clean up', 'git fetch --all --prune', 'Gets all remotes and removes branches that were deleted on the remote.', 'update sync');
  C('git', 'Force push safely', 'git push --force-with-lease', 'Like --force, but stops if someone else pushed in the meantime.', 'overwrite careful');
  C('git', 'Merge a branch into this one', 'git merge {branch}', '', 'combine');
  C('git', 'Rebase onto main', 'git fetch origin && git rebase origin/{branch=main}', '', 'update');
  C('git', 'Squash or edit recent commits', 'git rebase -i HEAD~{count=3}', 'Opens a list. Change pick to squash, fixup or reword.', 'interactive combine');
  C('git', 'Stop a rebase', 'git rebase --abort', 'Goes back to how things were before the rebase.', 'cancel');
  C('git', 'Stop a merge', 'git merge --abort', '', 'cancel conflict');
  C('git', 'Copy one commit to this branch', 'git cherry-pick {commit}', '', 'pick');
  C('git', 'Undo a pushed commit safely', 'git revert {commit}', 'Makes a new commit that reverses it. History stays intact.', 'undo');
  C('git', 'Find lost commits', 'git reflog -n 30', 'Every place HEAD has been. Use the hash with git reset --hard or git switch -c to get work back.', 'recover lost history');
  C('git', 'Pretty log graph', 'git log --oneline --graph --decorate -n 20', '', 'history tree');
  C('git', 'Search commit messages', 'git log --oneline --grep="{text}"', '', 'find history');
  C('git', 'History of one file', 'git log --follow -p -- {file}', 'Every change to the file, even across renames.', 'file history');
  C('git', 'Show one commit', 'git show {commit}', '', 'details diff');
  C('git', 'See staged changes', 'git diff --staged', 'What will go into the next commit.', 'cached diff');
  C('git', 'Compare two branches', 'git diff {branch=main}...{other_branch}', 'Changes on the second branch since it split from the first.', 'diff');
  C('git', 'Who changed these lines', 'git blame -L {start},{end} {file}', '', 'blame author');
  C('git', 'Stash with a message', 'git stash push -u -m "{message}"', '-u also stashes new untracked files.', 'save later');
  C('git', 'Bring back the last stash', 'git stash pop', 'Applies it and removes it from the stash list.', 'apply restore');
  C('git', 'List stashes', 'git stash list', '', 'show');
  C('git', 'Tag a release and push it', 'git tag -a v{version} -m "v{version}" && git push origin v{version}', '', 'version');
  C('git', 'Show remotes', 'git remote -v', '', 'origin url');
  C('git', 'Change the remote URL', 'git remote set-url origin {url}', '', 'origin');
  C('git', 'Clone only the latest version', 'git clone --depth 1 {url}', 'Faster download, no full history.', 'shallow');
  C('git', 'Set name and email for this repo', 'git config user.name "{name}" && git config user.email "{email}"', 'Add --global to set them for every repo.', 'author identity');
  C('git', 'Commits per person', 'git shortlog -sn', '', 'count authors');

  // ------------------------------------------------------------------ Docker
  C('docker', 'Running containers', 'docker ps', '', 'list');
  C('docker', 'All containers, stopped too', 'docker ps -a', '', 'list');
  C('docker', 'Containers as a neat table', 'docker ps --format "table {{.Names}}\\t{{.Status}}\\t{{.Ports}}"', '', 'list names ports');
  C('docker', 'Follow a container\'s logs', 'docker logs -f --tail 100 {container}', '', 'log tail');
  C('docker', 'Open a shell inside a container', 'docker exec -it {container} sh', 'Use bash instead of sh if the image has it.', 'exec bash enter');
  C('docker', 'Run a throwaway container', 'docker run --rm -it {image} sh', 'Removed as soon as you exit.', 'temp test');
  C('docker', 'Run in the background with a port', 'docker run -d --name {name} -p {host_port}:{container_port} {image}', '', 'start detach');
  C('docker', 'Run with an env file and restart policy', 'docker run -d --name {name} --env-file {env_file=.env} --restart unless-stopped -p {host_port}:{container_port} {image}', '', 'start');
  C('docker', 'Restart a container', 'docker restart {container}', '', '');
  C('docker', 'Stop a container', 'docker stop {container}', '', '');
  C('docker', 'Remove a container', 'docker rm -f {container}', 'Stops it first if it\'s running.', 'delete');
  C('docker', 'Stop all running containers', 'docker stop $(docker ps -q)', '', 'all');
  C('docker', 'List images', 'docker images', '', '');
  C('docker', 'Build an image here', 'docker build -t {image}:{tag=latest} .', '', 'dockerfile');
  C('docker', 'Pull an image', 'docker pull {image}', '', 'download');
  C('docker', 'Tag and push to Docker Hub', 'docker tag {image} {user}/{image}:{tag=latest} && docker push {user}/{image}:{tag=latest}', 'Run docker login first.', 'registry upload');
  C('docker', 'Log in to a registry', 'docker login', '', 'hub');
  C('docker', 'Live CPU and memory', 'docker stats --no-stream', 'Drop --no-stream to keep it updating.', 'usage resources');
  C('docker', 'Disk space used by Docker', 'docker system df', '', 'storage');
  C('docker', 'Clean up unused stuff', 'docker system prune', 'Removes stopped containers, unused networks, dangling images and build cache.', 'free space');
  C('docker', 'Clean up everything unused, with volumes', 'docker system prune -a --volumes', 'Also removes every unused image and volume. Data in those volumes is lost.', 'free space careful');
  C('docker', 'Container IP address', 'docker inspect -f \'{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}\' {container}', '', 'ip network');
  C('docker', 'Copy a file out of a container', 'docker cp {container}:{path} .', '', 'download');
  C('docker', 'List volumes', 'docker volume ls', '', 'storage');
  C('docker', 'List networks', 'docker network ls', '', '');
  C('docker', 'Save an image to a file', 'docker save -o {file}.tar {image}', 'Move it to another machine and load it there.', 'export backup');
  C('docker', 'Load an image from a file', 'docker load -i {file}.tar', '', 'import');
  C('docker', 'Compose: start in the background', 'docker compose up -d', 'Older installs use docker-compose with a dash.', 'compose up');
  C('docker', 'Compose: rebuild and start', 'docker compose up -d --build', '', 'compose deploy');
  C('docker', 'Compose: stop and remove', 'docker compose down', 'Add -v to remove volumes too (deletes their data).', 'compose');
  C('docker', 'Compose: what\'s running', 'docker compose ps', '', 'compose list');
  C('docker', 'Compose: follow logs', 'docker compose logs -f --tail 100 {service}', 'Leave the service name off to see all of them.', 'compose log');
  C('docker', 'Compose: restart one service', 'docker compose restart {service}', '', 'compose');
  C('docker', 'Compose: shell in a service', 'docker compose exec {service} sh', '', 'compose bash');
  C('docker', 'Compose: update images and restart', 'docker compose pull && docker compose up -d', '', 'compose deploy upgrade');

  // ------------------------------------------------------------------ Files and text
  C('linux', 'Free disk space', 'df -h', '', 'storage full');
  C('linux', 'Folder sizes here, biggest last', 'du -h -d 1 . | sort -h', '', 'disk usage space');
  C('linux', 'Find the biggest files', 'find {path=.} -xdev -type f -size +100M -exec du -h {} + 2>/dev/null | sort -h | tail -20', '', 'large disk space');
  C('linux', 'Find a file by name', 'find {path=.} -iname "*{name}*"', '', 'search locate');
  C('linux', 'Search text in files', 'grep -rn "{text}" {path=.}', '', 'find grep');
  C('linux', 'Search text, skip node_modules', 'grep -rn --exclude-dir={node_modules,.git} "{text}" {path=.}', '', 'find grep');
  C('linux', 'Follow a log file', 'tail -f {file}', '', 'watch live');
  C('linux', 'Last 100 lines of a file', 'tail -n 100 {file}', '', 'end');
  C('linux', 'Count lines', 'wc -l {file}', '', 'length');
  C('linux', 'Show a file with line numbers', 'cat -n {file}', '', 'print');
  C('linux', 'Make folders, parents too', 'mkdir -p {path}', '', 'create directory');
  C('linux', 'Copy a folder', 'cp -r {source} {destination}', '', 'duplicate');
  C('linux', 'Move or rename', 'mv {from} {to}', '', 'rename');
  C('linux', 'Sync two folders', 'rsync -avh --progress {source}/ {destination}/', 'The slash at the end of source means copy what\'s inside it.', 'copy backup');
  C('linux', 'Delete a folder and everything in it', 'rm -rf {path}', 'Gone for good. Check the path twice.', 'remove careful');
  C('linux', 'Make a .tar.gz', 'tar -czvf {name}.tar.gz {path}', '', 'compress archive zip');
  C('linux', 'Unpack a .tar.gz', 'tar -xzvf {file}.tar.gz', 'Add -C {folder} to unpack somewhere else.', 'extract archive');
  C('linux', 'Make a .zip', 'zip -r {name}.zip {path}', '', 'compress archive');
  C('linux', 'Unpack a .zip', 'unzip {file}.zip -d {destination=.}', '', 'extract');
  C('linux', 'Make a script runnable', 'chmod +x {file}', '', 'permission execute');
  C('linux', 'Set folder permissions', 'chmod -R 755 {path}', 'Owner can write, everyone can read and open.', 'permission');
  C('linux', 'Change owner', 'sudo chown -R {user}:{group} {path}', '', 'permission ownership');
  C('linux', 'Make a shortcut (symlink)', 'ln -s {target} {link_name}', '', 'link');
  C('linux', 'Replace text in a file', 'sed -i \'s/{old}/{new}/g\' {file}', 'Linux version. On a Mac, use sed -i \'\' instead of sed -i.', 'find replace edit');
  C('linux', 'Empty a file', 'truncate -s 0 {file}', 'Keeps the file, removes what\'s in it. Handy for huge logs.', 'clear log');
  C('linux', 'Set an environment variable', 'export {NAME}={value}', 'Lasts until you close the terminal.', 'env var');
  C('linux', 'Search command history', 'history | grep {text}', 'Or press Ctrl+R and type.', 'previous');
  C('linux', 'Where a program lives', 'which {program}', '', 'path location');
  C('linux', 'Repeat a command every 2 seconds', 'watch -n 2 {command}', '', 'loop refresh');
  C('linux', 'Pretty-print JSON', 'cat {file} | python3 -m json.tool', 'Or use jq . if you have it.', 'format');

  // ------------------------------------------------------------------ SSH and remote
  C('ssh', 'Connect to a server', 'ssh {user}@{host}', '', 'login remote');
  C('ssh', 'Connect with a key and port', 'ssh -i {key_file=~/.ssh/id_ed25519} -p {port=22} {user}@{host}', '', 'login remote');
  C('ssh', 'Make a new SSH key', 'ssh-keygen -t ed25519 -C "{email}"', '', 'generate keypair');
  C('ssh', 'Show your public key', 'cat ~/.ssh/id_ed25519.pub', 'Paste this into GitHub or a server.', 'copy pub');
  C('ssh', 'Put your key on a server', 'ssh-copy-id {user}@{host}', 'After this you log in without a password.', 'authorized_keys');
  C('ssh', 'Fix key file permissions', 'chmod 700 ~/.ssh && chmod 600 ~/.ssh/id_ed25519', 'For "permissions are too open" errors.', 'error');
  C('ssh', 'Forget an old host key', 'ssh-keygen -R {host}', 'For "remote host identification has changed" after you rebuild a server.', 'known_hosts error');
  C('ssh', 'Test GitHub SSH access', 'ssh -T git@github.com', '', 'github');
  C('ssh', 'Run one command on a server', 'ssh {user}@{host} \'{command}\'', '', 'remote exec');
  C('ssh', 'Copy a file to a server', 'scp {file} {user}@{host}:{remote_path}', '', 'upload');
  C('ssh', 'Copy a file from a server', 'scp {user}@{host}:{remote_path} .', '', 'download');
  C('ssh', 'Upload a folder with rsync', 'rsync -avz --progress {folder}/ {user}@{host}:{remote_path}/', 'Only sends what changed.', 'deploy sync');
  C('ssh', 'Tunnel a remote port to your machine', 'ssh -N -L {local_port}:localhost:{remote_port} {user}@{host}', 'Then open localhost:{local_port} on your machine. Good for databases.', 'forward');
  C('ssh', 'New tmux session', 'tmux new -s {name}', 'Keeps running if your connection drops. Ctrl+b then d to leave it running.', 'screen persist');
  C('ssh', 'Back into a tmux session', 'tmux attach -t {name}', '', 'reconnect');
  C('ssh', 'List tmux sessions', 'tmux ls', '', '');

  // ------------------------------------------------------------------ curl and network
  C('net', 'Request with response headers', 'curl -i {url}', '', 'get http');
  C('net', 'Only the headers', 'curl -I {url}', '', 'head status');
  C('net', 'Follow redirects, show each hop', 'curl -sIL {url} | grep -iE "^(HTTP|location)"', '', 'redirect');
  C('net', 'POST JSON', 'curl -X POST {url} -H "Content-Type: application/json" -d \'{"key": "value"}\'', '', 'api send');
  C('net', 'Request with a bearer token', 'curl -H "Authorization: Bearer {token}" {url}', '', 'api auth');
  C('net', 'Download a file', 'curl -L -o {file} {url}', '', 'save');
  C('net', 'Status code and time', 'curl -o /dev/null -s -w "%{http_code} %{time_total}s\\n" {url}', '', 'speed check uptime');
  C('net', 'My public IP', 'curl -s https://ifconfig.me', '', 'address');
  C('net', 'What\'s using a port', 'sudo lsof -i :{port}', '', 'busy in use');
  C('net', 'All listening ports', 'sudo ss -tulpn', 'Linux. On a Mac: sudo lsof -iTCP -sTCP:LISTEN -n -P', 'open');
  C('net', 'Free up a port', 'kill $(lsof -t -i :{port})', 'Stops whatever is listening on it. Add sudo if it belongs to another user.', 'address in use eaddrinuse careful');
  C('net', 'Is a port open on another host', 'nc -zv {host} {port}', '', 'check test');
  C('net', 'Ping 4 times', 'ping -c 4 {host}', '', 'reachable');
  C('net', 'DNS lookup', 'dig +short {domain}', 'Add a type at the end: MX, TXT, CNAME.', 'nslookup');
  C('net', 'SSL certificate dates', 'echo | openssl s_client -servername {domain} -connect {domain}:443 2>/dev/null | openssl x509 -noout -dates', '', 'https expiry tls');
  C('net', 'Share this folder over HTTP', 'python3 -m http.server {port=8000}', '', 'local server static');

  // ------------------------------------------------------------------ npm, pnpm, Node
  C('node', 'Install from the lock file', 'npm ci', 'Exact versions from package-lock.json. Best for servers and CI.', 'install');
  C('node', 'Add a package', 'npm i {package}', '', 'install');
  C('node', 'Add a dev package', 'npm i -D {package}', '', 'install devDependencies');
  C('node', 'Remove a package', 'npm uninstall {package}', '', 'delete');
  C('node', 'Run a script', 'npm run {script}', '', 'start dev build');
  C('node', 'List scripts', 'npm run', '', 'package.json');
  C('node', 'Outdated packages', 'npm outdated', '', 'versions');
  C('node', 'Update within allowed ranges', 'npm update', '', 'upgrade');
  C('node', 'Fix known security issues', 'npm audit fix', '', 'vulnerability');
  C('node', 'Why is this package installed', 'npm explain {package}', '', 'dependency tree');
  C('node', 'Top-level packages', 'npm ls --depth=0', '', 'list');
  C('node', 'Global packages', 'npm ls -g --depth=0', '', 'list');
  C('node', 'Reinstall node_modules', 'rm -rf node_modules && npm install', '', 'fresh clean');
  C('node', 'Clear the npm cache', 'npm cache clean --force', '', '');
  C('node', 'Bump the version', 'npm version {level=patch}', 'patch, minor or major. Also makes a git tag.', 'release');
  C('node', 'Publish a package', 'npm publish --access public', '', 'release');
  C('node', 'Run a tool without installing', 'npx {package}', '', 'exec');
  C('node', 'Node and npm versions', 'node -v && npm -v', '', 'version');
  C('node', 'Turn on pnpm', 'corepack enable pnpm', 'Needs Node 16.13 or newer.', 'install setup');
  C('node', 'pnpm: install', 'pnpm install', '', 'pnpm');
  C('node', 'pnpm: add a package', 'pnpm add {package}', 'Add -D for a dev package.', 'pnpm install');
  C('node', 'pnpm: remove a package', 'pnpm remove {package}', '', 'pnpm uninstall');
  C('node', 'pnpm: run a script', 'pnpm {script}', '', 'pnpm run');
  C('node', 'pnpm: run in one workspace package', 'pnpm --filter {package} {script}', '', 'pnpm monorepo');
  C('node', 'pnpm: pick updates', 'pnpm update -i --latest', '', 'pnpm upgrade');
  C('node', 'pnpm: run without installing', 'pnpm dlx {package}', '', 'pnpm npx');
  C('node', 'nvm: install the latest LTS', 'nvm install --lts', '', 'node version');
  C('node', 'nvm: use a Node version', 'nvm use {version}', '', 'node switch');
  C('node', 'nvm: set the default version', 'nvm alias default {version}', '', 'node');
  C('node', 'nvm: installed versions', 'nvm ls', '', 'node list');

  // ------------------------------------------------------------------ PM2
  C('pm2', 'Start a Node app', 'pm2 start {file=server.js} --name {name}', '', 'run');
  C('pm2', 'Start an npm script', 'pm2 start npm --name {name} -- run {script=start}', '', 'run next');
  C('pm2', 'Start from ecosystem file', 'pm2 start ecosystem.config.js', '', 'config');
  C('pm2', 'List apps', 'pm2 ls', '', 'status');
  C('pm2', 'Show logs', 'pm2 logs {name} --lines 100', '', 'log');
  C('pm2', 'Reload with no downtime', 'pm2 reload {name}', 'Works best in cluster mode. Otherwise it acts like restart.', 'deploy');
  C('pm2', 'Restart an app', 'pm2 restart {name}', '', '');
  C('pm2', 'Restart with new env values', 'pm2 restart {name} --update-env', '', 'environment');
  C('pm2', 'Stop an app', 'pm2 stop {name}', '', '');
  C('pm2', 'Remove an app', 'pm2 delete {name}', '', 'delete');
  C('pm2', 'App details', 'pm2 describe {name}', '', 'info');
  C('pm2', 'Live dashboard', 'pm2 monit', '', 'monitor cpu memory');
  C('pm2', 'Save the app list', 'pm2 save', 'Run after starting apps so they come back after a reboot.', 'persist');
  C('pm2', 'Start PM2 on boot', 'pm2 startup', 'It prints one more command. Run that, then pm2 save.', 'reboot systemd');
  C('pm2', 'Clear all logs', 'pm2 flush', '', 'log empty');
  C('pm2', 'Rotate logs automatically', 'pm2 install pm2-logrotate', '', 'log size');

  // ------------------------------------------------------------------ nginx and HTTPS
  C('nginx', 'Test the config', 'sudo nginx -t', 'Always run before reloading.', 'check syntax');
  C('nginx', 'Reload nginx', 'sudo systemctl reload nginx', 'Applies config changes with no downtime.', 'restart apply');
  C('nginx', 'Restart nginx', 'sudo systemctl restart nginx', '', '');
  C('nginx', 'nginx status', 'systemctl status nginx', '', 'running');
  C('nginx', 'Show the full config', 'sudo nginx -T', '', 'dump');
  C('nginx', 'Edit a site', 'sudo nano /etc/nginx/sites-available/{site}', 'Ubuntu and Debian layout.', 'config');
  C('nginx', 'Turn on a site', 'sudo ln -s /etc/nginx/sites-available/{site} /etc/nginx/sites-enabled/', 'Then test and reload.', 'enable');
  C('nginx', 'Turn off a site', 'sudo rm /etc/nginx/sites-enabled/{site}', 'Removes only the link. The file in sites-available stays.', 'disable');
  C('nginx', 'Follow the error log', 'sudo tail -f /var/log/nginx/error.log', '', 'log 502');
  C('nginx', 'Follow the access log', 'sudo tail -f /var/log/nginx/access.log', '', 'log traffic');
  C('nginx', 'Reverse proxy to a Node app', 'server {\n    listen 80;\n    server_name {domain};\n\n    location / {\n        proxy_pass http://127.0.0.1:{port=3000};\n        proxy_http_version 1.1;\n        proxy_set_header Upgrade $http_upgrade;\n        proxy_set_header Connection "upgrade";\n        proxy_set_header Host $host;\n        proxy_set_header X-Real-IP $remote_addr;\n        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n        proxy_set_header X-Forwarded-Proto $scheme;\n    }\n}', 'A config block, not a command. Paste it into a file in sites-available, turn the site on, test and reload. Works with websockets.', 'config proxy_pass server block');
  C('nginx', 'Get HTTPS with certbot', 'sudo certbot --nginx -d {domain} -d www.{domain}', 'Free Let\'s Encrypt certificate. Point the domain at the server first.', 'ssl letsencrypt tls');
  C('nginx', 'Test certificate renewal', 'sudo certbot renew --dry-run', '', 'ssl letsencrypt');
  C('nginx', 'List certificates', 'sudo certbot certificates', 'Shows each domain and when it expires.', 'ssl expiry');

  // ------------------------------------------------------------------ systemd and logs
  C('systemd', 'Service status', 'systemctl status {service}', '', 'running');
  C('systemd', 'Restart a service', 'sudo systemctl restart {service}', '', '');
  C('systemd', 'Stop a service', 'sudo systemctl stop {service}', '', '');
  C('systemd', 'Start now and on every boot', 'sudo systemctl enable --now {service}', '', 'enable autostart');
  C('systemd', 'Stop now and on boot', 'sudo systemctl disable --now {service}', '', 'disable');
  C('systemd', 'Reload after editing unit files', 'sudo systemctl daemon-reload', '', 'service file');
  C('systemd', 'Follow a service\'s logs', 'journalctl -u {service} -f', '', 'log tail');
  C('systemd', 'Logs from the last hour', 'journalctl -u {service} --since "1 hour ago"', '', 'log');
  C('systemd', 'Running services', 'systemctl list-units --type=service --state=running', '', 'list');
  C('systemd', 'Failed services', 'systemctl --failed', '', 'errors');
  C('systemd', 'Journal disk usage', 'journalctl --disk-usage', '', 'log size');
  C('systemd', 'Delete logs older than a week', 'sudo journalctl --vacuum-time=7d', '', 'log clean space');
  C('systemd', 'Service file for a Node app', '[Unit]\nDescription={name}\nAfter=network.target\n\n[Service]\nType=simple\nUser={user}\nWorkingDirectory={path}\nExecStart=/usr/bin/node {file=server.js}\nRestart=on-failure\nEnvironment=NODE_ENV=production\n\n[Install]\nWantedBy=multi-user.target', 'Save as /etc/systemd/system/{name}.service, then daemon-reload and enable --now. Check the Node path with which node.', 'unit config');

  // ------------------------------------------------------------------ Server basics
  C('server', 'Memory use', 'free -h', '', 'ram');
  C('server', 'Uptime and load', 'uptime', '', 'cpu');
  C('server', 'Live processes', 'htop', 'If it isn\'t installed, use top.', 'cpu memory monitor');
  C('server', 'Top 10 by memory', 'ps aux --sort=-%mem | head -n 11', 'Linux.', 'ram process');
  C('server', 'Top 10 by CPU', 'ps aux --sort=-%cpu | head -n 11', 'Linux.', 'process');
  C('server', 'Find a process by name', 'pgrep -af {name}', '', 'pid search');
  C('server', 'Stop a process', 'kill {pid}', 'Asks it to stop. Use kill -9 {pid} only if it won\'t.', 'end');
  C('server', 'OS version', 'cat /etc/os-release', '', 'ubuntu debian');
  C('server', 'Update packages', 'sudo apt update && sudo apt upgrade -y', 'Ubuntu and Debian.', 'apt upgrade');
  C('server', 'Reboot', 'sudo reboot', '', 'restart careful');
  C('server', 'Firewall status', 'sudo ufw status verbose', '', 'ufw');
  C('server', 'Allow SSH through the firewall', 'sudo ufw allow OpenSSH', 'Do this before turning the firewall on, or you lock yourself out.', 'ufw');
  C('server', 'Allow a port', 'sudo ufw allow {port}/tcp', '', 'ufw open');
  C('server', 'Turn the firewall on', 'sudo ufw enable', 'Allow SSH first.', 'ufw careful');
  C('server', 'Edit scheduled jobs', 'crontab -e', '', 'cron schedule');
  C('server', 'List scheduled jobs', 'crontab -l', '', 'cron');
  C('server', 'Cron line: every day at 2 AM', '0 2 * * * {command}', 'Put this line in crontab -e. Uses the server\'s time zone.', 'cron schedule daily');
  C('server', 'Add 2 GB of swap', 'sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile', 'To keep it after reboot, add this line to /etc/fstab: /swapfile none swap sw 0 0', 'memory ram');
  C('server', 'Time and time zone', 'timedatectl', '', 'date clock');
  C('server', 'Set the time zone', 'sudo timedatectl set-timezone {timezone=UTC}', 'For example Asia/Kolkata or Europe/London.', 'date');
  C('server', 'Add a user', 'sudo adduser {user}', '', 'account');
  C('server', 'Give a user sudo', 'sudo usermod -aG sudo {user}', '', 'admin');
  C('server', 'Recent logins', 'last -n 10', '', 'who security');

  // ------------------------------------------------------------------ PostgreSQL
  C('postgres', 'Connect with psql', 'psql -h {host=localhost} -U {user} -d {database}', '', 'login');
  C('postgres', 'Open psql as postgres on the server', 'sudo -u postgres psql', '', 'login admin');
  C('postgres', 'psql: list databases', '\\l', 'Type inside psql.', 'show');
  C('postgres', 'psql: switch database', '\\c {database}', 'Type inside psql.', 'connect use');
  C('postgres', 'psql: list tables', '\\dt', 'Type inside psql.', 'show');
  C('postgres', 'psql: describe a table', '\\d {table}', 'Type inside psql.', 'columns schema');
  C('postgres', 'psql: list users', '\\du', 'Type inside psql.', 'roles');
  C('postgres', 'psql: wide rows on/off', '\\x', 'Type inside psql. Shows each row as a list.', 'expanded');
  C('postgres', 'Create a database', 'CREATE DATABASE {database};', '', 'sql');
  C('postgres', 'Create a user with a password', 'CREATE USER {user} WITH PASSWORD \'{password}\';', '', 'role sql');
  C('postgres', 'Give a user a database', 'GRANT ALL PRIVILEGES ON DATABASE {database} TO {user};', 'On PostgreSQL 15 or newer, also connect to that database and run the next one.', 'grant permission');
  C('postgres', 'Let a user create tables (PG 15+)', 'GRANT ALL ON SCHEMA public TO {user};', 'Run while connected to the database.', 'grant permission schema');
  C('postgres', 'Back up a database', 'pg_dump -h {host=localhost} -U {user} -Fc {database} > {database}.dump', '', 'backup export dump');
  C('postgres', 'Restore a backup', 'pg_restore -h {host=localhost} -U {user} -d {database} --clean --if-exists {file}.dump', '--clean drops what\'s already there before restoring.', 'import careful');
  C('postgres', 'Back up as plain SQL', 'pg_dump -h {host=localhost} -U {user} {database} > {database}.sql', '', 'backup export dump');
  C('postgres', 'Run a SQL file', 'psql -h {host=localhost} -U {user} -d {database} -f {file}.sql', '', 'import');
  C('postgres', 'Queries running now', 'SELECT pid, now() - query_start AS duration, state, query FROM pg_stat_activity WHERE state <> \'idle\' ORDER BY duration DESC;', '', 'slow activity');
  C('postgres', 'Stop a query', 'SELECT pg_terminate_backend({pid});', 'Use the pid from the query above.', 'kill');
  C('postgres', 'Biggest tables', 'SELECT relname AS table_name, pg_size_pretty(pg_total_relation_size(relid)) AS size FROM pg_catalog.pg_statio_user_tables ORDER BY pg_total_relation_size(relid) DESC LIMIT 10;', '', 'size disk');
  C('postgres', 'Database size', 'SELECT pg_size_pretty(pg_database_size(\'{database}\'));', '', 'disk');

  // ------------------------------------------------------------------ MySQL
  C('mysql', 'Connect', 'mysql -h {host=localhost} -u {user} -p {database}', 'It asks for the password.', 'login');
  C('mysql', 'Show databases', 'SHOW DATABASES;', '', 'list');
  C('mysql', 'Show tables', 'SHOW TABLES;', '', 'list');
  C('mysql', 'Describe a table', 'DESCRIBE {table};', '', 'columns schema');
  C('mysql', 'Create a database', 'CREATE DATABASE {database} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;', 'utf8mb4 handles emoji and every language.', 'sql');
  C('mysql', 'Create a user', 'CREATE USER \'{user}\'@\'localhost\' IDENTIFIED BY \'{password}\';', '', 'sql');
  C('mysql', 'Give a user a database', 'GRANT ALL PRIVILEGES ON {database}.* TO \'{user}\'@\'localhost\';', '', 'grant permission');
  C('mysql', 'Back up a database', 'mysqldump -u {user} -p {database} > {database}.sql', '', 'backup export dump');
  C('mysql', 'Restore a backup', 'mysql -u {user} -p {database} < {file}.sql', '', 'import');
  C('mysql', 'Queries running now', 'SHOW FULL PROCESSLIST;', '', 'slow activity');
  C('mysql', 'Biggest tables', 'SELECT table_name, ROUND((data_length + index_length) / 1024 / 1024, 1) AS size_mb FROM information_schema.tables WHERE table_schema = \'{database}\' ORDER BY size_mb DESC LIMIT 10;', '', 'size disk');
  C('mysql', 'MySQL service status', 'sudo systemctl status mysql', 'On some systems the service is called mariadb.', 'running');

  // ids: category + title, so they stay the same between versions
  var seen = {};
  L.forEach(function (c) {
    var id = 'b:' + c.cat + ':' + c.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (seen[id]) throw new Error('Two built-in commands share an id: ' + id);
    seen[id] = 1;
    c.id = id; c.builtin = true;
    c.tags = c.tags ? c.tags.split(/\s+/) : [];
  });
  root.CV_LIBRARY = { cats: CATS, commands: L };
})(typeof window !== 'undefined' ? window : globalThis);
