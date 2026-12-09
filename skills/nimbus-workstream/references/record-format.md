# Record contract v1

A workstream is one research question. Many authors and experiments can belong to it.

Required top-level fields: `schema_version` (1), `id` (lowercase slug), `title`, `question`, `authors` (names + optional public `url`), `summary`, `next_step`, `experiments` (may be empty). Optional `source_links` and `discussion_url` use public HTTPS URLs. Explicitly mark missing evidence in prose, not with a fabricated link. No approval field is accepted: publication approval comes from the actual review process.

Each experiment has `id`, `parent_ids`, `change`, `status` (`proposed`, `running`, `completed`, `failed`), `finding`, `limitations` and `metrics`. A metric has `name`, numeric `value`, `unit`, `direction` (`lower`, `higher`, `descriptive`), and `evidence_url`. A proposed experiment must have no metrics. Use `[]` when results have not been measured. Failed execution is different from a completed experiment with a negative finding.

If completed numbers have no public evidence URL yet, preserve the exact numbers in `finding`, label them "author-reported; not independently verified", and keep `metrics: []`. Ask which evidence may be published. Do not invent a URL, publish a private notebook, or silently discard the numbers. This v1 fallback keeps the draft usable; it does not turn reported results into verified measurements.

Example for an untested question (illustrative, not a community result):

```json
{
  "schema_version": 1,
  "id": "sample-research-question",
  "title": "Does a smaller model retain the task performance?",
  "question": "Which components can we remove without losing accuracy?",
  "authors": [{"name": "Researcher name"}],
  "summary": "We have a proposed comparison; no result has been measured yet.",
  "next_step": "Freeze the baseline and evaluation before requesting compute.",
  "source_links": [],
  "experiments": [{
    "id": "first-comparison",
    "parent_ids": [],
    "change": "Compare the full model with one component removed.",
    "status": "proposed",
    "finding": "Not measured.",
    "limitations": "The data, seed count and budget are not finalized.",
    "metrics": []
  }]
}
```

Completed results should name the comparator and compute/evaluation conditions in the finding or change. The numeric checker cannot establish scientific validity, authorship or link accessibility; those require review. Renderer migration and live submission automation are separate implementation work.
