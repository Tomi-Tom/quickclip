# Quick Clip

> Clippe des extraits de pages web et garde-les **en local**. Rapide, **zéro tracking**, Chrome MV3.
> Export Markdown / JSON.

Sélectionne du texte sur n'importe quelle page → clippe-le → retrouve tous tes extraits dans le
popup, exportables en Markdown ou JSON. **Aucun compte, aucune synchro imposée, aucune perte de
données** — tout reste dans ton navigateur.

## Installer (mode développeur)

1. `chrome://extensions` → **Mode développeur**
2. **Charger l'extension non empaquetée** → dossier `code/`
3. Sélectionner du texte → icône Quick Clip → **Clipper la sélection**

## Freemium

| Gratuit (pleinement utilisable) | Premium — 2 €/mois |
|---|---|
| Clips illimités en local | Sync cloud entre appareils |
| Export Markdown & JSON | Tags & recherche |
| Liste, suppression, anti-doublon | Export Notion / CSV / HTML |

## Architecture

```
manifest.json        # MV3 — permissions: activeTab, scripting, storage
popup.html / popup.js# liste des clips, bouton clipper, export, upsell premium
src/
  clips.js           # store pur : makeClip, addClip (dedupe+cap), export MD/JSON (testé)
  gating.js          # logique freemium (testée)
```

La capture de sélection se fait via `chrome.scripting.executeScript` (lecture de
`window.getSelection()` sur l'onglet actif) — pas de content script permanent, permission `activeTab`.

## Dev

```bash
pnpm install
pnpm test     # 11 tests (store, dedupe, cap, export, freemium)
```

## Différenciation

Les surligneurs populaires déçoivent sur leurs avis récents : **Weava 2,9★** (« ads invasives, perte
de données »), **Diigo 3,53★** (« highlights lost after reload »), **Glasp** (« sync trop lente »).
Quick Clip est **local-first, instantané, sans pub, permission minimale** — exactement le gap.
