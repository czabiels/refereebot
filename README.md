# Slatewave referee context

[Season profiles](profiles.json) · [Source-linked reporting](reporting.json) · [Completed games](games.json)

This bot supplies descriptive officiating context for NFL and NCAA Division I football. It makes no picks, changes no projections and assigns no model weight. The caller provides an independently confirmed assignment. An unknown name returns an empty list.

## Use

Node 22+, no dependencies. From the repository root run

    node context.mjs NFL "Brad Rogers"
    node context.mjs NCAAF "Michael VanderVelde"
    node context.mjs NFL "Scott Novak" 2026-11-01
    node update.mjs 2026
    node --test

The optional date excludes that game day and later games. For backtests use a cutoff and a historically known assignment. The source feeds may have been revised since a game, so even date-filtered data is not a contemporaneous snapshot. Do not feed full-season profiles into earlier games. Updates are manual. Media notes are reviewed separately and require a source, season and conservative availability date.

## Interpretation

Combined penalties and penalty yards are box-score totals for both teams. A referee heads a crew. These totals cannot identify the official who called an individual foul. Flags reported in articles may include declined or offsetting calls. A low rate alone does not establish a tendency to ignore contact.

The baseline is the game-weighted average of covered games in that league and season. At least eight games per name and 50 per league are needed to label a trend. A difference of 1.5 penalties per game in either direction triggers a higher or lower label. These are adjustable descriptive thresholds. No adjustment for team discipline, game pace, opponent quality or schedule has been made. Treat the labels as background only.

## Sources and limitations

- NFL referee role from [nflverse officials](https://github.com/nflverse/nflverse-data/releases/tag/officials), joined by game ID to [team stats](https://github.com/nflverse/nflverse-data/releases/tag/stats_team) and [schedule](https://github.com/nflverse/nfldata/blob/master/data/games.csv).
- [NCAA officials via SportsDataverse](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mfb_officials) often have a blank role. The associated name is a lead for research. Verify the white hat separately. Conflicting names are skipped. Spelling variants may split an official into multiple profiles. Exact names can also collide.
- [College schedules](https://github.com/sportsdataverse/cfbfastR-data/tree/main/schedules) restrict both participants to FBS or FCS. FCS-only games also use ESPN season membership and group 81 scoreboards. [Example ESPN box score](https://www.espn.com/college-football/boxscore/_/gameId/401856788). Missing or incomplete records are excluded.
- Reporting describes the indicated season and may differ from the current sample. The availableBy date is a conservative cutoff, not necessarily the original publication date. Media observations never change the statistical label.
