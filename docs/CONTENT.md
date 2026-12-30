# RaveOS: content of the public pages

Step 2.1, 30 December 2026. Which texts and photos each public page uses, where they come from, and what was left out.

- **Texts:** `frontend/src/content/en.json` and `fr.json`. One group per page, the same keys in both. A test checks that nothing is missing. The pages start using them in steps 2.3 to 2.5.
- **Photos:** `frontend/public/club`.
- **Rule:** a sentence about the club comes from the club's own texts, only shortened. A sentence about reserving describes what the application really does.

## Texts and photos, page by page

| Page | Text groups | Photos |
|---|---|---|
| Every page | `common`, `nav`, `footer` | `logo.webp` |
| Front page | `home`, `team`, `tickets` | Top: `about-photo-2.webp`. Then `gallery-1.webp`, `hero-side1.webp`, `service-equipment.webp`. Eight team portraits |
| Nights, and one night | `nights`, `tickets` | The night's own photos. Without one: the logo |
| Reservation | `reserve`, `tickets` | The night's own photo |
| Reservation saved | `saved`, `reserve`, `tickets` | None: the reference is the picture |
| Artists and request | `artists`, `artistProfile` for an artist's own profile | The artist's own portrait. Top: `hero-side2.webp` |
| Login | `login` | `about-photo-3.webp` |
| Register | `register` | `gallery-1.webp` |
| Account | `account`, `accountMessages`, `artistProfile` | None |
| Access refused | `noAccess` | None |
| Privacy policy | `privacy`: written in step 2.5 from what the code does (#25) | None |

Descriptions of the photos for screen readers are in `photos`. Everything is shown in black and white (`DESIGN.md`).

| Photo | Description | Size |
|---|---|---|
| `about-photo-2.webp` | `crowdLight` | 1600 x 1181 |
| `about-photo-3.webp` | `crowdWide` | 1600 x 1181 |
| `gallery-1.webp` | `beams` | 946 x 476: too small for a full desktop screen |
| `hero-side1.webp` | `mixer` | 1600 x 917 |
| `hero-side2.webp` | `decks` | 1600 x 917 |
| `service-equipment.webp` | `stageGear` | 1200 x 1175 |
| `team-*.webp` | `portrait` | 640 x 689 |

## Are these photos ours?

**Not proven.** The project does not say where its photos come from. The logo and the eight portraits belong to the club's own identity. The crowd, DJ and equipment photos look like stock photos from the old website.

So they are used as atmosphere only, never with words such as "our nights". Omar confirms their origin, or replaces them, before the link is shared (step 3.7).

**Not used, and deleted from the site in step 2.4** (Git keeps them). `service-dj`, `radar-gig` and `service-masterclass` followed in step 2.5.

| Photo | Why |
|---|---|
| `news-trance.jpg`, `news-detroit.jpg` | The same photo of another festival. The file says "2016 Mauricio Santana" |
| `about-photo-1.jpg`, `gallery-5.jpg` | Another festival: its large "U" is on the stage |
| `news-gnawa.jpeg` | The Gnaoua festival, with its name on the stage |
| `news-chicago.jpg`, `news-morocco.webp` | Other people's event, and an image that looks computer-made |
| `crowd.jpg`, `hero-side3.jpg` | Names or brands of others are visible |
| `event-gallery-1`, `-2`, `-3`, `-5`, `-6` | Conference photos from a website template |
| `partner-1` to `-6`, `partners-banner.jpg` | Logos of a website template, not real partners |
| `about.png`, `gallery-2` to `-4`, `event-gallery-4`, `radar-gig`, `rave-talk`, other `service-*` | Not needed: copies, small, or for a section that is left out |

## Texts left out

They were in `frontend/src/data/raveClub.js`, deleted in step 2.4. Git keeps them.

| Text | Why |
|---|---|
| Statistics (59 parties, 19 festivals, 900 visitors, 130 performances) | No source |
| Five testimonials | First names only. Nothing shows that these people exist |
| Rave Radar (Merzouga, Roboy EDM, masterclass) | Dates without a year. Real nights come from the back office |
| "Eclipse" programme | Nobody has explained what it is |
| Shop, partners | There is no shop, and the partner logos are not real |
| Rave Talk podcast | No link to listen to. Can come back with one |
| Music history articles | Not about the club, with photos of others |
| Most events are 18+, medical teams, bag checks, extras of the VIP ticket | Promises that the club must confirm. The rules of each night say it instead |
| "Kenitra" | Only known from an address that looks like template text |
| Short team biographies | Slogans. The name and the role stay |

## Contact

- Shown: Instagram, `https://www.instagram.com/raveclubmorocco/`. Checked today: it carries the club's logo.
- Not shown before step 3.7: phone, email, address.
- **The website in decision D4 is in doubt.** `rave.ma` says "RAVE Morocco", has another logo, and links to the accounts `raveofficialpage`. The club's Instagram links to `raveclub.ma`, not to `rave.ma`. They look like two different organisations. No website is linked until Omar confirms.

## For Omar to confirm (step 3.7 at the latest)

1. Is `rave.ma` really the club's website?
2. Where do the crowd and DJ photos come from? Better: 5 to 10 real photos of the club's nights.
3. Do the eight team members still work with the club, and do they agree to be shown?
4. How do visitors pay, and is there a minimum age? The site only says that nothing is paid online and that the rules depend on the night.
5. The privacy policy gives Instagram as the only contact for questions about personal data. Is there an email address that the club reads? The policy also says "hosting companies" without their names: add them when the hosts are chosen in Part 3.

## For the next steps

- 2.3: error messages from the server exist in English only. The French page must not show them as they are.
- 2.3: dates and numbers must follow the chosen language.
- 2.3: the file of the logo is black and transparent. The dark pages need it in white.
- 2.5: the message of the WhatsApp reservation stays in French, whatever the language: the team reads it.
