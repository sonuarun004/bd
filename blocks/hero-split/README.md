# hero-split

Custom **hero** block. Rounded blue text panel with H1 on the left, photo on the right.

## Authoring (Document Authoring)

Model: `standalone`

Block table with one row per field, in this order: image, title.

## Supported variations

No variations.

## Universal Editor fields

Model `hero-split`. Field names are the headless JSON keys.

| Field | Component | Label |
| --- | --- | --- |
| `image` | reference | Image |
| `imageAlt` | text | Image Alt Text |
| `title` | text | Title |
| `titleType` | select | Title Heading Level |

`imageAlt` collapses into the `image` cell and `titleType` into the `title` cell (heading level).

## Usage

Page-top banner: a text panel with the page H1 beside a photo. One row per field: image, then title.

## Reuse guidance

Use for any landing page intro with a single heading and a photo. Use plain hero for full-bleed background images.
