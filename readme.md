# Heroes 3: ERA Objects Editor

A Progressive Web Application (PWA) for editing creature bank and object JSON configuration files used by the **Heroes of Might and Magic III: ERA** random map generator (RMG) plugin.

## Features

- **Visual JSON Editor** — Edit object properties, states, rewards, guardians, spells, and troop placements through an intuitive form-based UI instead of hand-editing JSON.
- **Hexagonal Grid Placement** — Customize attacker and defender troop positions on a visual hex grid that mirrors the in-game battlefield.
- **Multi-Object Support** — Load, create, and manage multiple object subtypes within a single JSON file.
- **Validation** — Real-time input validation for properties, resources, artifacts, and DEF file references.
- **Localization** — English and Russian language support with seamless switching.
- **Dark / Light Theme** — Respects system preference with manual toggle.
- **PWA / Offline** — Installable as a standalone app via service worker caching.
- **JSON Preview** — Live formatted JSON output with configurable indentation (2 or 4 spaces).

## Getting Started

1. Serve the project root over HTTP (e.g. `npx serve .` or any static server).
2. Open `index.html` in a Chromium-based browser (Chrome, Edge, Opera).
3. Optionally click **Install the App** to add it to your desktop/home screen.

## JSON File Format

The editor works with files structured as:

```json
{
  "RMG": {
    "objectGeneration": {
      "16": {
        "<subtype>": { ... }
      }
    }
  }
}
```

Each subtype object can include: `properties`, `enabled`, `value`, `density`, `name`, `sound`, `text`, `troopPlacement`, and up to 4 `states` with rewards (resources, artifacts, spells, skills, guardians, etc.).

## Tech Stack

- Vanilla JavaScript (ES modules, no bundler)
- CSS custom properties for theming
- Service Worker for offline PWA support

## Credits

- **Web tool** — Elmore
- **In-game tool** — Daemon_n
