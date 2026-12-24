# Contributing

Bug reports, ideas and pull requests are welcome.

## Run it

Open `index.html`. There is nothing to build or install.

## Test it

```
python tests/run_tests.py
```

Needs Python 3 and Chrome or Edge. Set `BROWSER` to the browser's path if it is not found.
Add a check to `tests/tests.js` when you fix a bug or add behaviour.

## Guidelines

- Plain HTML, CSS and JavaScript. No frameworks or build step.
- The page must keep working when opened by double-click.
- Files, HTML ids and CSS classes: `kebab-case`. JavaScript: `camelCase`.
- One change per pull request. Say what you tested and in which browser.
