---
name: nimbus-submit-project
description: Help a researcher create or update a Yulin 玉林 project card and detail page, then submit the files in a draft GitHub pull request.
---

# Submit a Yulin 玉林 project

Work from the researcher's paper, blog, repository, figure and notes. Read these as text using HTTP or Git. Ask only for missing details. Use the author's wording for the abstract, notes and requests when supplied. Use measured results for claims and distinguish planned work in the summary.

## Collect the card and page content

| Field | What goes on the site |
| --- | --- |
| Title and slug | Use the same project name on the card, browser tab and page. Display the card heading and its Open link label in title case, preserving acronyms and proper names. Pick a stable lowercase hyphenated slug. Reuse it for updates. |
| Card figure | Use Figure 1 from the paper or blog if available. Otherwise use the author’s chosen illustration and omit the “Fig. 1” caption. Include a local image file, descriptive alt text and its source in the PR. |
| Card summary | One sentence explaining the question, approach or finding. |
| Status | Use either **Published** or **Ongoing**, on both card and page. Confirm with the author. A public working note can still be ongoing. |
| Paper and Code | Paper links to the public arXiv page or blog. Code links to the public project repository or relevant branch. Show a disabled “Paper unavailable” or “Code unavailable” control for a missing link. |
| Authors and launch date | Preserve author order. Default to the first arXiv submission or original blog date. Ask for the launch date of an unpublished project. Use a readable date with an ISO date in the HTML. |
| Abstract | Summarize the project in a few sentences directly after the project facts. |
| Ongoing project narrative | Summarize the question, method and result in a few sentences. Collect the original plots, one finding per plot, the current blocker and the next experiment. |

Use the site's existing X links for Muyu He (`https://x.com/HeMuyu0327`), Yuchen Liu (`https://x.com/YuchenL52766559`), and Xinming Li (`https://x.com/Xinming01122`) when they are authors. Render the other authors as plain names.

For a published project with an experiment trail, collect a short proposal name, description, result and status per experiment. Use Done for completed tests, including negative results, Need help for requests for contributors or resources, Blocked for a stated blocker, and Discarded when the authors have dropped the proposal. Ask about ambiguous statuses. Leave unmeasured outcomes explicit.

## Build the two views

Use the following HTML as a template. Substitute every braced field with the project content, escape text and attribute values, and retain the existing classes and relative paths. The examples use the paths the files will have on the integrated website.

### Card

Add one card to the All projects row (`#projects-row`) when the target checkout contains the redesigned homepage. Order cards in each row by the launch date on the detail page, newest first. Recheck the order when a launch date changes. Place the status beside the title. Underneath, list up to the first three authors in detail-page order, using one list item per author. Place a clickable X icon beside each name that has a verified profile on the detail page. Omit the icon when the profile is unknown. Open is the leftmost action and shares the title’s detail-page URL. Do not add an Agent button. Every card and detail page has a working Collab control opening the shared in-page discussion/application dialog. After adding the page, run `python3 scripts/discord_projects.py --check --render` in the source checkout, or `.github/scripts/discord_projects.py --site . --check --render` in the public deployment checkout. The renderer adds the control, dialog, and versioned assets. If that renderer is unavailable, preserve an existing matching dialog implementation and ask the maintainer to integrate it; do not invent thread IDs or enable unconfigured applications.

```html
<article class="card">
  <div class="plate">
    <img src="./assets/projects/{figure-file}" alt="{figure description}" loading="lazy">
    <span class="figure-label">Fig. 1</span>
  </div>
  <div class="card-body">
    <div class="card-heading">
      <h3><a href="./projects/{slug}.html">{Title}</a></h3>
      <span class="project-status {lowercase-status}">{Status}</span>
    </div>
    <ul class="byline" aria-label="Authors">
      <li>{Author name}<a href="{X profile URL}" aria-label="{Author name} on X"><svg aria-hidden="true"><use href="./projects/icons.svg#x"/></svg></a></li>
    </ul>
    <p>{One-sentence summary}</p>
    <div class="actions">
      <a class="action open-project" href="./projects/{slug}.html" aria-label="Open {Title}">Open</a>
      <!-- The shared renderer adds Collab and its in-page form. -->
    </div>
  </div>
</article>
```

### Detail page

For an ongoing project, copy the structure of [the looping page](../../projects/looping.html), including its gallery script. After the facts table, use Abstract, Findings, Blocker and Next step in that order. Each horizontal gallery item makes one point using an original plot and caption or a short text block. Put resource requests in Blocker and describe the next experiment in Next step. The template below shows the published layout.

Save the page as `projects/{slug}.html` in the integrated website. Use the same header and assets as the other project pages. Repeat the author list item for each author. For a supported X profile, insert the following anchor after the name, inside that author’s list item.

```html
<a class="profile" href="{X profile URL}" aria-label="{Author} on X"><svg aria-hidden="true"><use href="./icons.svg#x"/></svg></a>
```

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{Title} — Yulin 玉林</title>
  <link rel="icon" href="../ginkgo.svg" type="image/svg+xml">
  <link rel="stylesheet" href="../homepage.css">
  <link rel="stylesheet" href="./detail.css">
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="masthead frame">
    <a class="wordmark" href="../" aria-label="Yulin home"><img src="../ginkgo.svg" width="34" height="34" alt="">Yulin</a>
    <nav aria-label="Main navigation"><a href="../contributors.html"><img src="../assets/person.svg" width="16" height="16" alt=""> <span>Contributors</span></a><a href="https://discord.gg/5Fk3XsjWY"><img src="../assets/discord.svg" width="16" height="16" alt=""> <span>Discord</span></a></nav>
  </header>
  <main id="main" class="project-sheet">
    <article>
      <h1>{Title}</h1>
      <div class="resource-links">
        <a class="resource paper" href="{paper URL}"><svg aria-hidden="true"><use href="./icons.svg#paper"/></svg>Paper</a>
        <a class="resource code" href="{code URL}"><svg aria-hidden="true"><use href="./icons.svg#code"/></svg>Code</a>
      </div>
      <table class="project-facts" aria-label="Project details">
        <tbody>
          <tr><th scope="row">Authors</th><td><ul class="authors"><li>{Author}</li></ul></td></tr>
          <tr><th scope="row">Status</th><td><span class="project-status {lowercase-status}">{Status}</span></td></tr>
          <tr><th scope="row">Launch date</th><td><time datetime="{YYYY-MM-DD}">{Month D, YYYY}</time></td></tr>
        </tbody>
      </table>
      <section class="project-section abstract"><h2>Abstract</h2><p>{Abstract}</p></section>
    </article>
  </main>
</body>
</html>
```

For a missing resource, substitute a button for its anchor, keeping the corresponding class and icon, e.g. `<button class="resource code" type="button" disabled title="Code link unavailable"><svg aria-hidden="true"><use href="./icons.svg#code"/></svg>Code unavailable</button>`.

For a published project with supplied proposals, place a section after the abstract using the markup below. Add one row per proposal. Place the table directly below its heading. Include relevant metrics and comparators in the result cells. The tag classes are `done`, `need-help`, `blocked` and `discarded`.

```html
<section class="proposals" aria-labelledby="proposals">
  <h2 id="proposals">Proposals</h2>
  <div class="proposal-scroll" role="region" aria-labelledby="proposals" tabindex="0">
    <table aria-labelledby="proposals">
      <thead><tr><th scope="col">Proposal</th><th scope="col">Description</th><th scope="col">Result</th><th scope="col">Status</th></tr></thead>
      <tbody>
        <tr>
          <th scope="row">{Proposal}</th>
          <td>{Description}</td>
          <td>{Measured result or current state}</td>
          <td><span class="proposal-status {tag-class}">{Status}</span></td>
        </tr>
      </tbody>
    </table>
  </div>
</section>
```

## Submit the PR

1. Target [Upcccccc/journey-to-the-west](https://github.com/Upcccccc/journey-to-the-west). Read its [contribution guide as plain text](https://raw.githubusercontent.com/Upcccccc/journey-to-the-west/main/CONTRIBUTING.md). Start from the current base branch. Find any existing submission for this slug and update it when possible.
2. The current public guide takes submissions in `content/workstreams/{slug}/`. Include the required v1 `record.json` and `README.md`, the figure, and the ready-to-integrate card snippet and detail page as `card.html` and `{slug}.html`. Include the figure source and final asset path in the README. Use the [record format](https://raw.githubusercontent.com/Upcccccc/journey-to-the-west/main/skills/nimbus-workstream/references/record-format.md) for the companion record. If the site already has the redesigned project rows, integrate the card, page and figure at their final paths using the checkout's conventions. On the older homepage, leave the HTML in the submission folder for maintainer integration.
3. Run `python3 skills/nimbus-workstream/scripts/prepare.py content/workstreams/{slug}/record.json --check` from the public repository root. Check the card title and status against the detail page, the figure filename and alt text, and every public resource URL. Present any missing public links as unavailable.
4. When the researcher asks to submit, commit the project files on a topic branch and push it to their fork or writable remote. Open one draft PR to the community repository's base branch using GitHub CLI or the GitHub API. In the PR body identify the project, sources and files for review. Return the actual PR URL. A draft-only request ends with the local files. If submission is blocked by GitHub access, retain the files and report the specific blocker.
