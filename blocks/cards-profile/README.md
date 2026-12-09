# cards-profile

Custom **cards** block. Grid of square headshots with linked name and job title, LOAD MORE | Same as s9-q2 (reused on this page).

## Authoring (Document Authoring)

Model: `standalone`

Block table with one row per item; cells in this order: image | title | link | role.

## Supported variations

No variations.

## Universal Editor fields

Container block; each item uses model `cards-profile-item`. Field names are the headless JSON keys.

| Field | Component | Label |
| --- | --- | --- |
| `image` | reference | Headshot |
| `imageAlt` | text | Headshot Alt Text |
| `title` | text | Name |
| `link` | aem-content | Profile Page Link |
| `role` | text | Role / Job Title |

`imageAlt` collapses into the `image` cell.

## Usage

One row per person: headshot | name | profile page link | job title. The block shows 8 cards and reveals 8 more per Load More click (behaviour, not authored).

## Reuse guidance

Use for leadership, board or team listings. Reuse on every people grid; Load More appears automatically beyond 8 people.
