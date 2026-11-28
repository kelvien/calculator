# Coast & Full FIRE calculator

A responsive calculator with live Coast FIRE and full FIRE targets, funding
gaps, milestone timelines, and inflation-adjusted retirement projections.
The live year-by-year graph compares your projected portfolio with the changing
Coast FIRE threshold and full FIRE target from your current age to retirement.
An expandable table provides exact yearly values.

The contribution-change toggle defaults to off, preserving the original
contribution. Turn it on to choose a change age and a new monthly contribution;
enter zero to stop contributions. The change is independent of Coast FIRE.
Choose your current age to switch immediately, or a later whole-number age
up to 120. The new amount applies to month-end deposits after that birthday.
The graph, yearly table, retirement balance, and both milestone timelines use
the same schedule. A change at or after retirement affects only later full FIRE
estimates, not the graph or retirement balance.

Published at https://calculator.kelvien.com using GitHub Pages.

## Hosting

GitHub Pages serves the root directory of the `main` branch. The `CNAME` file
configures `calculator.kelvien.com`. Configure a DNS CNAME record for
`calculator` pointing to `kelvien.github.io` with your domain provider.
Enable HTTPS enforcement in the repository's Pages settings after GitHub
provisions the certificate.

## Local development

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000 on the same device running the server. JavaScript
modules require HTTP hosting rather than opening the HTML file directly.
Run calculation checks with `node --test calculator.test.mjs`.

## Startup and caching

The HTML loader and the calculation import use matching version query strings
to avoid mixing cached scripts with a newer form after deployment. Bump both
versions in `index.html` and `app.mjs` whenever the form or either module changes.
Results stay hidden until calculated. Failed module loads, startup errors, and
loads taking more than 15 seconds show a visible error with reload guidance
rather than leaving animated progress bars. JavaScript-disabled browsers show
an enable-JavaScript message.

## Assumptions

All amounts use today's dollars. Real annual growth is
`(1 + investment return) / (1 + inflation) - 1`. Contributions occur at each
month's end and stay constant in real terms.

Full FIRE is annual retirement spending divided by the withdrawal rate.
Coast FIRE is the portfolio needed today to reach full FIRE at the chosen
retirement age without further contributions; living costs before retirement
still require income.

With the toggle off, projections use the original contribution throughout.
With the toggle on, all projections use the new contribution after the chosen
change age. Coast FIRE is a milestone, not a trigger for changing contributions.
Full FIRE may occur later than the chosen retirement age; Coast FIRE is
projected only through that age.

Educational estimates only, not financial advice or guarantees. Taxes, fees,
benefits, debt, volatility, and sequence-of-returns risk are not modeled.