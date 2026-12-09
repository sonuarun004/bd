# cards-icon

Custom **cards** block. Small grey tiles with dark top border, circular line icon and one short text line.

## Authoring (Document Authoring)

Model: `standalone`

Block table with one row per item; cells in this order: image | text.

## Supported variations

No variations.

## Universal Editor fields

Container block; each item uses model `cards-icon-item`. Field names are the headless JSON keys.

| Field | Component | Label |
| --- | --- | --- |
| `image` | reference | Icon |
| `imageAlt` | text | Icon Alt Text |
| `text` | richtext | Text |

`imageAlt` collapses into the `image` cell.

## Usage

One row per tile: icon image | short text (values, principles, features).

## Reuse guidance

Use for small icon + text tiles. Use cards-alternating for large photo cards and cards-profile for people.
