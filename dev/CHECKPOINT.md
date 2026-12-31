# Recovery summary

Each developer keeps one file, `dev/checkpoints/<owner>.md`, and writes only that one. At most one screen. It is read first after a restart or a context compaction, instead of the project history.

    Date (UTC):
    Task:              id and one sentence
    Branch, baseline:  exact names and commit
    Last step done:    (commit, pushed yes/no)
    Remaining steps:
    Relevant files:
    Open decisions:    who decides what
    Tests completed:   suites, commit, result (dev/logs/last-run.txt has the last run)
    Next action:       one concrete command or edit

Do not reread full histories, large generated HTML files, complete logs or unrelated documents; open the named files at the named lines.
