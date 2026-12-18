# Pneuma's Combat Tools

Combat workflows for **Foundry VTT v13** and **Cyberpunk RED Core**. This branch builds the **2.x** series. Foundry v12 receives **1.x** maintenance patches on `main`. Requires **libWrapper** and an active GM for coordinated workflows.

## Features

- Target-aware native attacks, defense choices, shared damage controls and critical injuries.
- Grenades, rockets, shotgun shells and suppressive fire with individual responses.
- Grapples, QuickHacks, configurable EMP disablement and supported instant effects.
- Combat bar, movement counters, injury reminders, Biomonitor and private HUD messages.
- Manual damage, critical injury, Cyberpunk/custom dice, STAT rolls and GM group checks.
- Optional homebrew rules and per-user presentation settings.

See the [complete inventory](IMPLEMENTED_FEATURES.md), [posting-ready feature list](docs/feature-list-for-posting.md), and [documentation index](docs/README.md).

## Install

For Foundry v12, use the [1.0.6 manifest](https://github.com/GMPneuma/PneumaCombatTools/releases/download/v1.0.6/module.json).

For Foundry v13, paste the following URL into the Install Module dialog.

```text
https://raw.githubusercontent.com/GMPneuma/PneumaCombatTools/foundry-v13-feed/module.json
```

Enable libWrapper and Combat Tools in a Cyberpunk RED Core world. Restart the Foundry server after an update if its loaded module metadata does not include the socket registration, then reconnect clients. Configure campaign rules before starting an encounter. Visual Tools is optional and separately distributed; Combat Tools no longer renders screen glitches or fire overlays.

## Start here

- [Current player and GM handbook](docs/handbook/Combat%20Tools%20Documentation.md): use-case guides, module integration, troubleshooting, macros and Mermaid workflows; reviewed against 0.9.0 plus local changes on 2026-09-26.
- [Player guide](docs/player-guide.md) and [GM guide](docs/gm-guide.md).
- [Settings reference](docs/settings-reference.md).
- [Workflow diagrams and state storage](docs/flow-map.md).
- [Send HUD messages from macros or modules](docs/hud-api.md).
- [Remaining work and verification](BACKLOG.md).

## Development

Source is strict TypeScript under `src/`; do not edit generated `dist/` files.

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm build
```

Package the contents of `dist/` at the ZIP root. The build does not create the release ZIP. Browser fixtures require Playwright and, for some tests, local jQuery, Handlebars or PIXI paths; see [verification](docs/verification.md).

Release validation includes the production build, automated regressions, and targeted browser fixtures. Live multiplayer verification remains separate.

## Unofficial content

Pneuma's Combat Tools is unofficial content provided under the Homebrew Content Policy of R. Talsorian Games and is not approved or endorsed by RTG. This content references materials that are the property of R. Talsorian Games and its licensees.
