# Share a workstream

Research from any field is welcome. One workstream follows one question and can have several authors and experiments.

1. Use [the Skill](skills/nimbus-workstream/SKILL.md) with a compatible agent, or describe your work in a GitHub issue.
2. Include the question, contributors, experiments, results, evidence, limitations and next useful step. Keep proposed tests separate from measured results.
3. Review which files and links are public. Do not include credentials, private notebooks or large model checkpoints.
4. Submit a draft PR with `content/workstreams/<stable-id>/record.json` and `README.md`, plus approved small figures if needed. Existing workstream updates should reuse its ID and submission PR. Contributors without repository write access can use a fork or an issue.
5. A maintainer checks the evidence and attribution, then integrates the approved record into the website. **Merging a record alone does not create a website page yet.**

The current v1 checker is `python3 skills/nimbus-workstream/scripts/prepare.py path/to/record.json --check`. Its format checks cannot verify a scientific claim or publication permission. Completed numbers without public evidence may be preserved in prose as author-reported, with structured metrics left empty.

The website currently deploys after pushes to main. A twice-daily publication schedule and Discord Bot are possible future changes, not active services. Never run submitted reproduction code simply to review a post.
