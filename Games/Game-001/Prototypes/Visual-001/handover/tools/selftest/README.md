# Self-test fixtures

Flat grey test pictures made from the mine template (stage 3). They exist only to test `validate_assets.py` and are never loaded by the game.
`good/` must pass every check. `bad/` is shifted, sheared and has one wrong connection place: it must fail.

    python3 validate_assets.py --selftest --out /tmp/selftest
