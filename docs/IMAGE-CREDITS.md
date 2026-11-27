# Image credits

Every photo on the site, where it came from, and what its licence asks for. Update this file whenever a photo is added or replaced. All photos are in `src/assets/photos`, resized for the web from the originals below.

| File | Shows | Author | Licence | Source |
|---|---|---|---|---|
| `team-table.jpg` | Team meeting around a table, cropped | Ngital | Unsplash License | [Unsplash](https://unsplash.com/photos/six-colleagues-collaborating-around-a-conference-table-with-laptops-RdEFWm0N84o) |
| `team-discussion.jpg` | Team discussion, cropped to remove another company's sign | Ngital | Unsplash License | [Unsplash](https://unsplash.com/photos/five-colleagues-collaborating-around-a-table-in-a-modern-office-_zxvCsGzi8Y) |
| `desk-analytics.jpg` | Laptop with charts on a desk | Ngital | Unsplash License | [Unsplash](https://unsplash.com/photos/laptop-with-charts-on-a-desk-by-a-sunny-window-8OYcY9CRP_0) |
| `motijheel-skyline.jpg` | Motijheel, Dhaka | AshiqJB007 | CC0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Motijheel,_the_old_downtown_of_Dhaka.jpg) |
| `motijheel-park.jpg` | Motijheel Commercial Area | Bikrampur | CC0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Motijheel_Commercial_Area_2.png) |
| `motijheel-avenue.jpg` | Motijheel Commercial Area | Bikrampur | CC0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Motijheel_Commercial_Area_1.png) |
| `city-centre-towers.jpg` | Janata Bank Tower and City Centre, Motijheel | Bikrampur | CC0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Janata_Bank_Tower_and_City_Centre_in_Motijheel.jpg) |
| `founder/emdadul-karim-office.jpg` | Md. Emdadul Karim in an office, for his photocard | Supplied by the owner | Owner's own photo, used with his consent | `emdadul-karim/4.jpeg`, cropped by `scripts/founder-card.mjs` |
| `founder/emdadul-karim.jpg` | Md. Emdadul Karim, Founder & CEO, for the About page banner | Supplied by the owner | Owner's own photo, used with his consent | `emdadul-karim/3.jpeg`, background toned to the site's forest green (#0E2219) by `scripts/founder-card.mjs` |
| `public/og/emdadul-karim.png` | Founder share card (1200x630) for link previews | MYHRCRAFT | Owner's own photo | Made by `scripts/founder-card.mjs` with Schibsted Grotesk (SIL Open Font License, files in `scripts/fonts/`) |
| `classroom.jpg` | Classroom at Brac University, Badda | Lahsim Niasoh | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Inside_Brac_University_Badda_Classroom.jpg) |

## What the licences mean

- **Unsplash License:** free for commercial use with no credit required. Selling the photos themselves is not allowed.
- **CC0:** free to use for any purpose, with no credit required.
- **CC BY-SA 4.0:** free to use, but the author must be credited, which is why the classroom photo shows a credit line on the page. An edited version of the photo must be shared under the same licence.

## Before launch

- The founder's photos in `src/assets/photos/emdadul-karim/` are originals for reference. One of them shows another company's logo: never use it. Only the processed card files above appear on the site. Re-run `node scripts/founder-card.mjs` if the source photo changes.

- The people in the team photos are stock images, not HRCraft's staff, clients or learners. Their source does not say whether they are real people or AI-generated. Never caption them as your team, and replace them with your own photos as soon as you can.
- The Dhaka photos show real places, not HRCraft's own office.
- Identifiable buildings stay in the background as city views and do not suggest that any bank or company in them is a client.
- The classroom photo is a real university room. Replace it with your own training room as soon as you have one, then remove its credit in `src/lib/photos.ts`.
