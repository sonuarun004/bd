# tabs-sections

Custom **tabs** block. Full-width grey tab bar, orange active indicator; panels assembled from following sections tagged tab=<id>.

## Authoring (Document Authoring)

Model: `standalone`

Block table with one row per item; cells in this order: label | panelId.

## Supported variations

No variations.

## Universal Editor fields

Container block; each item uses model `tabs-sections-item`. Field names are the headless JSON keys.

| Field | Component | Label |
| --- | --- | --- |
| `label` | text | Tab Label |
| `panelId` | text | Panel Id |

## Usage

One row per tab: label | panelId. Author each panel as normal sections placed after the tabs section and set their section metadata Tab to the panel id; the block moves those sections into the matching panel at render time. #<panelId> in the URL selects a tab.

## Reuse guidance

Use when tab panels must contain blocks (cards, accordion, carousel). Panels never nest blocks inside block cells; every panel section stays independently authorable.
