"""Bind approved projects to one forum; render links without exposing credentials.

--check is offline. --verify is read-only. --sync may create project posts.
Only run credentialed modes on reviewed code, never on a contributor PR.
"""
import argparse
import html
import json
import os
from pathlib import Path
import re
import time
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

GUILD = '1580085187927216190'
FORUM = '1580420773393469542'
BOT = '1580718494947999784'
SITE_URL = 'https://upcccccc.github.io/journey-to-the-west/'
BEGIN = '<!-- project-discussion:start -->'
END = '<!-- project-discussion:end -->'


class Discord:
    def __init__(self, token):
        self.token = token

    def call(self, method, path, body=None):
        request = Request('https://discord.com/api/v10' + path,
                          data=None if body is None else json.dumps(body).encode(),
                          headers={'Authorization': 'Bot ' + self.token,
                                   'Content-Type': 'application/json',
                                   'User-Agent': 'YulinProjects/1.0'}, method=method)
        for attempt in range(4):
            try:
                with urlopen(request, timeout=25) as response:
                    return json.load(response)
            except HTTPError as error:
                # Never log response bodies or credentials. Retry only explicit rate limits.
                if error.code == 429 and attempt < 3:
                    wait = float(json.loads(error.read()).get('retry_after', 1))
                    if wait > 30:
                        raise RuntimeError('Discord rate limit exceeds 30 seconds; retry later') from None
                    time.sleep(max(1, wait))
                    continue
                raise RuntimeError(f'Discord HTTP {error.code}; check bot access. No automatic POST retry.') from None
            except (URLError, TimeoutError):
                raise RuntimeError('Discord request failed; rerun to reconcile before creating any post.') from None


def load_config(path):
    config = json.loads(path.read_text())
    if (config['guild_id'], config['forum_id'], config['bot_id'], config['site_url']) != (GUILD, FORUM, BOT, SITE_URL):
        raise ValueError('Unexpected server, forum, bot or website destination')
    if not re.fullmatch(r'https://discord\.gg/[A-Za-z0-9-]+', config['invite_url']):
        raise ValueError('Invalid Discord invite')
    seen = set()
    for project in config['projects']:
        slug = project['id']
        if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', slug) or len(slug) > 40 or slug in seen:
            raise ValueError('Invalid or duplicate project ID')
        seen.add(slug)
        if not isinstance(project['title'], str) or not project['title'].strip():
            raise ValueError('Project title required')
        if not isinstance(project['summary'], str) or not 1 <= len(project['summary']) <= 900:
            raise ValueError('Project summary must be 1–900 characters')
        for value in project.get('tag_ids', []) + ([project['thread_id']] if project.get('thread_id') else []):
            if not isinstance(value, str) or not re.fullmatch(r'[0-9]{17,20}', value):
                raise ValueError('Invalid Discord ID')
    return config


def validate_thread(thread):
    if (thread.get('guild_id'), thread.get('parent_id'), thread.get('type')) != (GUILD, FORUM, 11):
        raise ValueError('Thread is not a public post in the configured projects forum')


def discover(api):
    threads = [t for t in api.call('GET', f'/guilds/{GUILD}/threads/active')['threads']
               if t.get('parent_id') == FORUM]
    before = ''
    while True:
        page = api.call('GET', f'/channels/{FORUM}/threads/archived/public?limit=100' + before)
        threads.extend(page['threads'])
        if not page.get('has_more'):
            return threads
        if not page['threads']:
            raise RuntimeError('Incomplete archive response; refusing to create duplicates')
        timestamp = page['threads'][-1]['thread_metadata']['archive_timestamp']
        next_before = '&before=' + quote(timestamp, safe='')
        if next_before == before:
            raise RuntimeError('Archive pagination did not advance')
        before = next_before


def sync(config, api, create=False, save=lambda: None):
    me = api.call('GET', '/users/@me')
    if me.get('id') != BOT or not me.get('bot'):
        raise ValueError('Token does not belong to Yulin Projects')
    forum = api.call('GET', f'/channels/{FORUM}')
    if forum.get('guild_id') != GUILD or forum.get('type') != 15:
        raise ValueError('Configured destination is not the Yulin projects forum')
    valid_tags = {tag['id'] for tag in forum.get('available_tags', [])}
    existing = None
    for project in config['projects']:
        if project.get('thread_id'):
            # A missing bound thread fails instead of silently recreating a deleted discussion.
            validate_thread(api.call('GET', '/channels/' + project['thread_id']))
            continue
        if not create:
            raise ValueError('Unbound project: ' + project['id'])
        suffix = ' · yulin:' + project['id']
        if existing is None:
            existing = discover(api)
        matches = [t for t in existing if t['name'].endswith(suffix) and t.get('owner_id') == BOT]
        if len(matches) > 1:
            raise RuntimeError('Multiple matching posts; maintainer must resolve before publishing')
        if matches:
            thread = matches[0]
        else:
            tags = project.get('tag_ids', [])
            if len(tags) > 5 or not set(tags) <= valid_tags or (forum.get('flags', 0) & 16 and not tags):
                raise ValueError('Missing or invalid forum tags')
            title = project['title'][:100-len(suffix)] + suffix
            content = (project['summary'] + '\n\nProject: ' + SITE_URL + 'projects/' + project['id'] + '.html'
                       + '\n\nQuestions and reproduction feedback are welcome. Formal team access requires the project owner’s approval.')
            thread = api.call('POST', f'/channels/{FORUM}/threads', {
                'name': title, 'auto_archive_duration': 4320, 'applied_tags': tags,
                'message': {'content': content, 'allowed_mentions': {'parse': []}}})
            existing.append(thread)
        validate_thread(thread)
        project['thread_id'] = thread['id']
        save()  # Persist after each success; recovery also scans active and archived bot posts.


def render(config, site):
    homepage = site / 'index.html'
    home = homepage.read_text() if homepage.exists() else None
    home_dialogs = []
    for project in config['projects']:
        page = site / 'projects' / (project['id'] + '.html')
        text = page.read_text()
        if not project.get('thread_id'):
            raise ValueError('Cannot publish an unbound discussion')
        url = 'https://discord.com/channels/' + GUILD + '/' + project['thread_id']
        anchor = (f'<a class="resource" href="{url}" data-project-discussion '
                  'aria-haspopup="dialog" aria-controls="project-discussion" target="_blank" rel="noopener noreferrer">'
                  '<svg aria-hidden="true"><use href="./icons.svg#icon-collab"/></svg>Collab</a>')
        text, count = re.subn(r'<(?:button|a)\b[^>]*>\s*<svg aria-hidden="true"><use href="\./icons.svg#icon-collab"/></svg>Collab</(?:button|a)>', anchor, text)
        if count != 1:
            raise ValueError('Expected one Collab control in ' + project['id'])
        if '../project-discussion.js' not in text:
            text = text.replace('</head>', '  <link rel="stylesheet" href="../project-discussion.css">\n  <script src="../project-discussion.js?v=2" defer></script>\n</head>')
        title = html.escape(project['title'])
        block = f'''{BEGIN}
  <dialog id="project-discussion" class="discussion-dialog" aria-labelledby="discussion-title">
    <header><h2 id="discussion-title">Discuss this project</h2><form method="dialog"><button aria-label="Close discussion options">✕</button></form></header>
    <p>{title}</p>
    <p>Ask a question, share a reproduction, or offer help in this project's Discord discussion.</p>
    <div class="discussion-actions"><a href="{url}" target="_blank" rel="noopener noreferrer">Open project discussion ↗</a><a href="{config['invite_url']}" target="_blank" rel="noopener noreferrer">Join Yulin Lab ↗</a></div>
    <p>New here? Join the community first, then return here to open the project discussion.</p>
    <small>This opens a public community discussion. Joining the project team or accessing private resources requires the project owner's approval. An application form is not available yet.</small>
  </dialog>
{END}'''
        if BEGIN in text:
            text = re.sub(re.escape(BEGIN) + r'.*?' + re.escape(END), lambda _: block, text, flags=re.S)
        else:
            text = text.replace('</body>', block + '\n</body>')
        text = text.replace('src="../project-discussion.js"', 'src="../project-discussion.js?v=2"')
        page.write_text(text)
        if home is not None:
            dialog_id = 'project-discussion-' + project['id']
            card_anchor = anchor.replace('class="resource"', 'class="action"').replace('./icons.svg', './projects/icons.svg').replace('aria-controls="project-discussion"', 'aria-controls="' + dialog_id + '"')
            matched = 0
            def update_card(match):
                nonlocal matched
                card = match.group(0)
                if f'href="./projects/{project["id"]}.html"' not in card:
                    return card
                card, count = re.subn(r'<(?:button|a)\b[^>]*>\s*<svg aria-hidden="true"><use href="\./projects/icons.svg#icon-collab"/></svg>Collab</(?:button|a)>', lambda _: card_anchor, card)
                if count != 1:
                    raise ValueError('Expected one homepage Collab control in ' + project['id'])
                matched += 1
                return card
            home = re.sub(r'<article class="card">.*?</article>', update_card, home, flags=re.S)
            if not matched:
                raise ValueError('Homepage card missing for ' + project['id'])
            home_dialogs.append(block.replace(BEGIN, '').replace(END, '').replace('id="project-discussion"', 'id="' + dialog_id + '"').replace('discussion-title', 'discussion-title-' + project['id']))
    if home is not None:
        if './project-discussion.js' not in home:
            home = home.replace('</head>', '  <link rel="stylesheet" href="./project-discussion.css">\n  <script src="./project-discussion.js?v=2" defer></script>\n</head>')
        home_block = BEGIN + '\n' + '\n'.join(home_dialogs) + '\n' + END
        if BEGIN in home:
            home = re.sub(re.escape(BEGIN) + r'.*?' + re.escape(END), lambda _: home_block, home, flags=re.S)
        else:
            home = home.replace('</body>', home_block + '\n</body>')
        home = home.replace('src="./project-discussion.js"', 'src="./project-discussion.js?v=2"')
        homepage.write_text(home)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--site', type=Path, default=Path('site'))
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--check', action='store_true')
    mode.add_argument('--verify', action='store_true')
    mode.add_argument('--sync', action='store_true')
    parser.add_argument('--render', action='store_true')
    args = parser.parse_args()
    path = args.site / 'discord-projects.json'
    config = load_config(path)
    def save():
        temporary = path.with_suffix('.tmp')
        temporary.write_text(json.dumps(config, indent=2, ensure_ascii=False) + '\n')
        temporary.replace(path)
    if args.verify or args.sync:
        token = os.environ.get('DISCORD_BOT_TOKEN')
        if not token:
            raise ValueError('DISCORD_BOT_TOKEN is not configured')
        sync(config, Discord(token), create=args.sync, save=save)
    if args.render:
        render(config, args.site)
    print(f'PASS: {len(config["projects"])} project records; mode=' + ('sync' if args.sync else 'verify' if args.verify else 'offline'))


if __name__ == '__main__':
    try:
        main()
    except (ValueError, RuntimeError, KeyError, OSError) as error:
        raise SystemExit(str(error)) from None
