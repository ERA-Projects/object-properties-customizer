# Project Map — h3-cb-pwa

> Comprehensive reference for LLM agents working in this codebase.  
> Last updated: 2026-04-02

## Overview

**h3-cb-pwa** is a Progressive Web Application for editing creature bank / object JSON configuration files for the **Heroes of Might and Magic III: ERA** random map generator (RMG) plugin. Built with vanilla JS (ES modules), CSS custom properties, and a service worker for offline support.

---

## File Structure

```
h3-cb-pwa/
├── index.html              # Single-page app: form, templates, grid popup modal
├── manifest.json           # PWA manifest (icons, theme, display)
├── readme.md               # Project overview
├── todo.md                 # Development notes
├── ingame-help.md          # In-game usage reference
├── css/
│   └── styles.css          # All styles (~1600 lines): theming, layout, grid, responsive
├── js/
│   ├── main.js             # Entry point, init, event wiring, state orchestration
│   ├── dom-elements.js     # Centralized DOM references (55+ elements) + borderCells
│   ├── event-handlers.js   # Delegated input/change/blur/click handlers
│   ├── state-management.js # States & spell tab system (add/remove/tabs)
│   ├── grid-management.js  # Hex grid logic: selection, blocking, defaults
│   ├── json-handling.js    # JSON build + preview + property validation
│   ├── file-loading.js     # JSON import: parse, validate structure, populate form
│   ├── file-saving.js      # JSON export: File System Access API + fallback
│   ├── localization.js     # i18n: load lang file, apply translations to all UI
│   ├── object-management.js# Multi-object: create/remove/switch/selector
│   ├── theme-management.js # Dark/light toggle (CSS vars + localStorage)
│   ├── validation.js       # Input validation: properties, wav, def, save button
│   ├── pwa-setup.js        # Service worker registration + install prompt
│   └── service-worker.js   # Cache-first offline strategy (v1.2)
├── lang/
│   ├── en.json             # English translations (~210 keys)
│   └── ru.json             # Russian translations (~210 keys)
├── img/                    # Icons (64, 192, 512 PNG) + gear.svg
└── docs/
    └── project-map.md      # This file
```

---

## Module Dependency Graph

```
main.js (entry, orchestrator)
├── dom-elements.js         ← exports: dom, borderCells
├── event-handlers.js       ← exports: 11 handler functions
├── state-management.js     ← exports: addState, tabs, spell mgmt, etc.
├── grid-management.js      ← exports: grid init/selection/blocking/defaults
│   └── dom-elements.js
├── json-handling.js        ← exports: buildJsonObject, updateJsonPreview, validators
├── localization.js         ← exports: loadLanguage, getTranslations
│   └── dom-elements.js
├── theme-management.js     ← exports: toggleTheme, loadThemePreference, getThemeState
├── pwa-setup.js            ← exports: setupPWA
├── validation.js           ← exports: updateSaveButtonState, property/file validators
│   └── dom-elements.js
├── file-loading.js         ← exports: handleOpenJsonFile
├── file-saving.js          ← exports: saveFile
└── object-management.js    ← exports: create/remove/save/load objects
```

---

## Global State Variables

| Variable | Location | Type | Purpose |
|---|---|---|---|
| `objectsList` | main.js | `Array<{type, subtype, data}>` | All objects in current session |
| `currentObjectIndex` | main.js | `number` | Active object pointer |
| `indentSize` | main.js | `2 \| 4` | JSON formatting preference |
| `formModified` | main.js | `boolean` | Tracks unsaved changes |
| `currentGridMode` | grid-management.js | `'attackers' \| 'defenders'` | Active grid placement mode |
| `attackersList` | grid-management.js | `string[]` | Selected attacker cell IDs |
| `defendersList` | grid-management.js | `string[]` | Selected defender cell IDs |
| `usingDefaultAttackers` | grid-management.js | `boolean` | True = output "Default" |
| `usingDefaultDefenders` | grid-management.js | `boolean` | True = output "Default" |
| `activeStateTab` | state-management.js | `number` | Active state tab index |
| `activeSpellTabs` | state-management.js | `Object` | Per-state spell tab indices |
| `translations` | localization.js | `Object` | Current language data |
| `currentLang` | localization.js | `'en' \| 'ru'` | Active language |
| `isDarkTheme` | theme-management.js | `boolean` | Current theme |

---

## JSON Output Structure

```json
{
  "RMG": {
    "objectGeneration": {
      "16": {
        "<subtype>": {
          "properties": ["file.def <8 numbers>"],
          "enabled": true,
          "value": 2000,
          "density": 100,
          "name": "Object Name",
          "sound": { "enter": "file.wav", "loop": "file.wav" },
          "text": { "victory": "...", "visit": "..." },
          "troopPlacement": {
            "isBank": true,
            "attackers": ["57", "61", ...],
            "defenders": ["15", "185", ...]
          },
          "states": [
            {
              "morale": -3..3,
              "luck": -3..3,
              "spellPoints": 0..999,
              "experience": 0..2147483647,
              "upgrade": 0..100,
              "chance": 0..100,
              "skills": { "primary": [atk, def, pow, kno] },
              "guardians": { "type": [7 slots], "count": [7 slots] },
              "creatureRewardType": -1..999,
              "creatureRewardCount": 0..127,
              "artifactIds": [up to 4 values, -1..1023],
              "artifactTypeCounts": [treasure, minor, major, relic],
              "resources": [wood, mercury, ore, sulfur, crystal, gems, gold, mithril],
              "spells": [{ "id": N } | { "bits": { "flags": N, "levels": N, "schools": N } }],
              "customDef": "file.def"
            }
          ]
        }
      }
    }
  }
}
```

> Note: `troopPlacement.attackers`/`defenders` are omitted when using defaults.  
> `text.victory` and `text.visit` are only included when non-empty.

---

## Hex Grid System

**Dimensions:** 11 rows × 17 columns = 187 cells (IDs: `"00"` to `"186"`, zero-padded)

**Cell ID formula:** `row * 17 + col`, zero-padded to 2+ digits.

**Border cells (non-selectable, 22 total):**
- Left edge (col 0): `00, 17, 34, 51, 68, 85, 102, 119, 136, 153, 170`
- Right edge (col 16): `16, 33, 50, 67, 84, 101, 118, 135, 152, 169, 186`

**Permanently blocked cells by mode:**
- Attackers cannot use col 15: `15, 32, 49, 66, 83, 100, 117, 134, 151, 168, 185`
- Defenders cannot use col 1: `01, 18, 35, 52, 69, 86, 103, 120, 137, 154, 171`

**Default positions (isBank=true):**
- Attackers: `57, 61, 90, 93, 96, 125, 129`
- Defenders: `15, 185, 172, 02, 100, 87, 08`

**Default positions (isBank=false):**
- Attackers: `01, 35, 69, 86, 103, 137, 171`
- Defenders: `15, 49, 83, 100, 117, 151, 185`

**Blocking rules:**
1. Permanent blocks per mode (see above)
2. Adjacent: right-of-attacker blocked; left-of-defender blocked
3. Far-adjacent: 2 cells right of attacker blocked (defenders mode); 2 cells left of defender blocked (attackers mode)
4. Max 7 units per side
5. First click with defaults active: clears all defaults, places single unit

---

## Event Delegation Architecture

```
.editor-container
├── input  → handleInputChange()  → validate, preview, auto-save
├── change → handleInputChange()  → same + checkbox toggles
│           handleOptionalFieldToggle() → enable/disable containers
└── blur   → handleInputBlur()    → validate .wav/.def, property format

#properties-container
└── click  → handleRemoveClick()  → remove property items

#states-items-container
├── click  → handleRemoveClick()  → remove states
├── click  → handleSpellRemoveClick() → remove spells
├── click  → handleAddSpellClick() → add spells
├── click  → handleTabClick/SpellTabClick → tab navigation
└── input  → field-specific clamping (morale -3..3, etc.)

Grid Popup
├── hex-cell click → toggleCellSelection()
├── mode buttons   → switchGridMode()
├── apply/cancel   → applyGridSelections() / closeGridPopup()
├── reset          → resetToDefaults()
└── clear          → clearAllSelections()
```

---

## Localization

**Files:** `lang/en.json`, `lang/ru.json`

**Key categories:**
| Category | Count | Examples |
|---|---|---|
| Top-level UI text | ~50 | `appTitle`, `saveFile`, `apply`, `cancel` |
| `fieldLabels` | ~40 | `subtype`, `resources`, `visit`, `victory` |
| `helpTexts` | ~40 | `objectType`, `textVisit`, `textVictory` |
| `spellFlags` | 16 | `"1": "1 - Combat spell"` |
| `spellLevels` | 5 | `"1": "1 lvl"` |
| `spellSchools` | 4 | `air`, `fire`, `water`, `earth` |
| `resourceTypes` | 8 | `wood`, `mercury`, `ore`, ... |
| `primarySkills` | 4 | `attack`, `defense`, `power`, `knowledge` |
| `artifactTypes` | 4 | `treasure`, `minor`, `major`, `relic` |
| `dropdownOptions` | 4 | `enabled.true/false`, `isBank.true/false` |
| `settings` | 3 | `indentSize`, `twoSpaces`, `fourSpaces` |

**Mechanism:** `loadLanguage()` fetches JSON, stores in `window.appTranslations`, then `updateUILanguage()` iterates all DOM elements applying text/tooltips/placeholders/dropdown options.

**Field label matching:** `updateFieldLabels()` finds text nodes inside `.field-label` / `.field-label-small` and replaces content by key lookup from `translations.fieldLabels`.

---

## Theming

**CSS custom properties** define colors for two themes:
- Dark (default): `--primary-bg: #1f2937`, `--text-color: #f3f4f6`
- Light: `--primary-bg: #f3f4f6`, `--text-color: #666`

Toggle via `data-theme` attribute on `<html>`. Persisted to `localStorage('theme')`.

---

## Validation Rules

| Field | Rule | Visual Feedback |
|---|---|---|
| Property format | `^.+\.def(\s+-?\d+){8}$` | Red border |
| Property type/subtype | 5th num = 16, 6th num = current subtype | ⚠️ warning icon |
| Sound files | Must end `.wav` (auto-appended on blur) | Red border |
| DEF files | Must end `.def` (auto-appended on blur) | Red border |
| customDef consistency | If any state has it, all must | ⚠️ icon on all states |
| Required: subtype | Non-empty numeric | Save button disabled |
| Required: properties | Min 1 valid property | Save button disabled |
| Optional: value/density | Required only if enabled checkbox checked | Save button disabled |

---

## PWA / Service Worker

**manifest.json:** `name: "Heroes 3: ERA Objects Editor"`, `display: standalone`, icons 64/192/512px.

**service-worker.js (v1.2):** Cache-first strategy. Caches: `index.html`, `styles.css`, `main.js`, `manifest.json`, both lang files, 3 icon sizes.

**Install prompt:** Captured via `beforeinstallprompt` event. Button hidden by default, shown when installable.

---

## Key Implementation Patterns

1. **No bundler** — Pure ES modules with `<script type="module">`.
2. **Event delegation** — Most handlers registered on parent containers.
3. **Template cloning** — `<template>` elements for states and spells.
4. **Checkbox-controlled sections** — `data-controls` attribute lists container IDs to enable/disable.
5. **Auto-save** — Form changes automatically persisted to `objectsList[currentObjectIndex].data`.
6. **Dual file API** — File System Access API preferred, falls back to `<input type="file">` / anchor download.
