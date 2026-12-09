# accordion-timeline

Custom **accordion** block. Decade titles with plus icons and dividers; panels hold year-prefixed timeline paragraphs and images.

## Authoring (Document Authoring)

Model: `standalone`

Block table with one row per item; cells in this order: title | text.

## Supported variations

No variations.

## Universal Editor fields

Container block; each item uses model `accordion-timeline-item`. Field names are the headless JSON keys.

| Field | Component | Label |
| --- | --- | --- |
| `title` | text | Period Title |
| `text` | richtext | Timeline Content |

## Usage

One row per period: title (e.g. 2020s) | rich text content with year-prefixed paragraphs and images.

## Reuse guidance

Use for collapsible timelines or FAQ-style lists whose panels mix paragraphs and images.
