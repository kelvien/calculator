# Coast & Full FIRE calculator

A responsive calculator with live Coast FIRE and full FIRE targets, funding
gaps, milestone timelines, and inflation-adjusted retirement projections.
The live year-by-year graph compares your projected portfolio with the changing
Coast FIRE threshold and full FIRE target from your current age to retirement.
An expandable table provides exact yearly values.

The post-Coast toggle defaults to off, preserving the original contribution
through retirement. Turn it on to use a separate monthly contribution after
reaching Coast FIRE; enter zero to stop contributions. The new amount applies
from the month after reaching Coast FIRE, or immediately if already reached.
If Coast FIRE is not reached by retirement, no switch occurs. The graph,
yearly table, retirement balance, and full FIRE timeline use the same scenario.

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

## Assumptions

All amounts use today's dollars. Real annual growth is
`(1 + investment return) / (1 + inflation) - 1`. Contributions occur at each
month's end and stay constant in real terms.

Full FIRE is annual retirement spending divided by the withdrawal rate.
Coast FIRE is the portfolio needed today to reach full FIRE at the chosen
retirement age without further contributions; living costs before retirement
still require income.

With the toggle off, milestone timelines independently assume original
contributions continue until each milestone; the retirement projection uses
those contributions until retirement. With the toggle on, the full FIRE
timeline and retirement projection use the new contribution after Coast FIRE.
Full FIRE may occur later than the chosen retirement age; Coast FIRE is
projected only through that age.

Educational estimates only, not financial advice or guarantees. Taxes, fees,
benefits, debt, volatility, and sequence-of-returns risk are not modeled.