# carousel-text

Custom **carousel** block. Text-only slides, several per view, uppercase tag above title, arrows + dots in the header.

## Authoring (Document Authoring)

Model: `standalone`

Block table with one row per item; cells in this order: label | title.

## Supported variations

No variations.

## Universal Editor fields

Container block; each item uses model `carousel-text-item`. Field names are the headless JSON keys.

| Field | Component | Label |
| --- | --- | --- |
| `label` | text | Label (category tag) |
| `title` | text | Title |

## Usage

One row per slide: label (category tag, e.g. Environment, Social and Governance) | title (award or item name). Text only, no image. Several slides are visible per view with previous/next and dot navigation.

## Reuse guidance

Use for scrolling lists of awards, recognitions or short text items. Use a media carousel when slides need images.
