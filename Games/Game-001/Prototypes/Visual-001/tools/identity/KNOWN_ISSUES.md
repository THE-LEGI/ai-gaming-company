# Known limitations

- 10,000 residents: save about 2.3 MB of text; browser storage holds it twice as large (about 4.6 MB), near common limits. A game that large needs compression or IndexedDB.
- Who leaves a shrinking household is a simple rule (minors only with an adult of theirs, none left alone, newest first; else the household stays larger and `held` says so); leavers do not move to another household and do not return.
- `short` reports workers without an adult of working age; ages do not change to fill them.
- Names in one world may repeat (two residents may share first and family name). Place names do not.
- Generated family structures are simple: no grandparents, separations or grown children at home.
- Work (`job`) is not matched to the household's workers.
- German only; the preview is a demonstration, not a game screen.
- Generation 1 tables must not be edited (a test notices changes for a sample).
