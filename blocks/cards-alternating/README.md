# cards-alternating

Custom **cards** block. Full-width horizontal cards, 4:3 image alternating left/right, grey card background.

## Authoring (Document Authoring)

Model: `standalone`

Block table with one row per item; cells in this order: image | title | text.

## Supported variations

No variations.

## Universal Editor fields

Container block; each item uses model `cards-alternating-item`. Field names are the headless JSON keys.

| Field | Component | Label |
| --- | --- | --- |
| `image` | reference | Image |
| `imageAlt` | text | Image Alt Text |
| `title` | text | Title |
| `titleType` | select | Title Heading Level |
| `text` | richtext | Text |

`imageAlt` collapses into the `image` cell and `titleType` into the `title` cell (heading level).

## Usage

One row per card: image | title | text (description, label, bullet list). Images alternate left/right on desktop.

## Reuse guidance

Use for business segments or feature rows that need a large photo beside rich text.
