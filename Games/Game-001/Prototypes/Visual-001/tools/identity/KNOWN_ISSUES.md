# Known limitations

- 10,000 residents: save about 2.3 MB of text; browser storage holds it twice as large (about 4.6 MB), near common limits. A game that large needs compression or IndexedDB.
- `populate` never removes people; a shrinking household keeps them.
- Names in one world may repeat (two residents may share first and family name). Place names do not.
- Generated family structures are simple: no grandparents, separations or grown children at home.
- Household `workers` is not used; work and ages are not matched to it.
- German only; the preview is a demonstration, not a game screen.
- Generation 1 tables must not be edited (a test notices changes for a sample).
