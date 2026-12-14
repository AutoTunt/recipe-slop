# recipe-slop

Sprig is a private, server-backed recipe library for a single demo collection. It imports structured Recipe JSON-LD from public pages, shows an editable preview, and saves the selected data and original URL. The recipe reader works without model credentials. Meal type is a keyword suggestion that you can change before saving.

## Run locally

Use Node 24 or later. Run `npm ci`, then `npm test` and `npm run dev`. Visit http://127.0.0.1:3000. Local records persist in sprig.sqlite. The local server is for trusted use on loopback only.

For optional examples run `npm run samples` before first launch or rebuild. It reads sources.json and fetches pages from Love & Lemons and RecipeTin Eats. The GitHub checkout starts with empty JSON arrays to avoid redistributing publisher content. The private hosted build includes a prepared snapshot with local image thumbnails. Availability, text and photos vary by source. Respect publisher terms. Seed records load when the database is empty.

## Demo

1. Choose **Import recipe**. Try https://www.loveandlemons.com/caprese-salad/ or another public recipe. If a built-in example fails to load, the app labels its saved copy. Other unsupported pages offer manual entry.
2. Check the ingredients and steps against the linked original, set the meal type, and save. Reload to verify persistence.
3. Select **Lunch**, then choose tomato and basil under **Ingredients**. Open **API** to see the query and its JSON response.

## HTTP API

All endpoints share the site's access controls. Mutations accept application/json. The API works in the signed-in site session.

| Method and route | Result |
| --- | --- |
| GET /api/meals | Meal type names |
| GET /api/recipes?meal=Dinner&ingredients=lemon,garlic | Matches both ingredients by case-insensitive substring. Use match=any for either. Supports q, favorite=true and sort=time or title. |
| GET /api/recipes/:id | Recipe with ingredients, directions, time, servings and source |
| POST /api/extract | Send {"url":"https://www.loveandlemons.com/caprese-salad/"}. Returns recipe and cached flag. Does not save. |
| POST /api/recipes | Send the reviewed recipe object. Returns 201 or 409 for a duplicate source URL. |
| PATCH /api/recipes/:id | Send {"favorite":true} or false |
| DELETE /api/recipes/:id | Removes an imported recipe. Seed records are retained. |

## Hosting

Run `npm run build` to bundle the browser code and assets into dist/server/index.js, an ES module Worker. Bind a Cloudflare D1 database as DB and apply drizzle/0000_recipes.sql before first use. The hosting project identity and credentials are excluded from GitHub.

Keep the application behind access control. The demo shares one collection across every authorized viewer and scans that collection in memory for searches. Before public use, add user isolation, rate limits, pagination, and a network policy blocking private destinations for URL fetches. Publisher blocks, login requirements, JavaScript-only content, and missing or malformed recipe metadata can prevent automatic import. Ingredient filters match text, not substitutions or quantities.

DM Sans and DM Serif Display are distributed under the SIL Open Font License. Icons come from Lucide. See licenses/.
