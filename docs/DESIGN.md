# RaveOS: the approved look

Omar approved this style on 30 December 2026: "We're keeping it that way." It applies to every page of Part 2.
The 22 mockups are in `D:\RAVE LIVE\mockups` (outside Git). Start with `overview-public.jpg` and `overview-back-office.jpg`.

## Clear glass (1 January 2027)

Omar sent a picture of the panels to follow: clear dark glass, a soft blur of what is behind, a thin light edge, white text. They replace the grey panels on the whole site. **This part wins over everything below where they differ.** Sizes, texts, buttons and photos stay as they are.

| Name | Value | Use |
|---|---|---|
| `--glass` | Gradient at 165 degrees: white 13%, 3% in the middle, 5% at the end | A faint light from the top, then almost clear |
| `--glass-edge` | Inner shadow of 1 px, white at 18% | The thin edge. It takes no space |
| `--glass-filter` | `blur(16px) brightness(0.7)` | Every panel |
| `--glass-filter` inside `.hero` and `.auth` | `blur(16px) brightness(0.36)` | Panels over a photo with bright lights |
| `--glass-filter-dark` | `blur(16px) brightness(0.3)` | Parts that can stand over anything: short messages, the answer to an artist request, the open list of a dropdown |
| `--solid` | `#2a2a2a` | Every panel when the browser has no blur, or when the visitor asks for less transparency |

- Windows and questions are glass too, over a page darkened with black at 75%.
- Saved ticket: the edge goes around the whole ticket, not along the tear.
- Dropdown: the open list is glass with a mouse, in a browser that has `appearance: base-select`. Elsewhere the browser draws its own list, in black. The chosen text stays on one line.
- The blur hides the small particles behind a panel. They show around it.
- Lowest text contrast: 5.19 to 1 over a completely white page (search window), 5.43 to 1 on the real pages (register). The limit is still 4.5 to 1. If one value changes, measure again.

## The new look (31 December 2026)

Omar confirmed this look on 31 December 2026, for the whole site. **This part wins over everything below where they differ.** What it does not mention stays as it is below.
Mockup to follow: `D:\RAVE LIVE\mockups\new-style\B2-home-soft-panel.png`. `nights.png`, `reserve.png` and `home-phone.png` in the same folder give the layout only: their shiny glass edges were refused.

What Omar said: the old sizes were far too large, the grey boxes too heavy, the bar at the top must have no border, and the first new examples were "too glassy".

| Part | Rule |
|---|---|
| Background | Black, `#050505`, with fine grey particles that fall slowly like snow. Different sizes, a few larger and out of focus. Discreet: they never make a text harder to read |
| Panels | Clear dark glass with a thin light edge: see "Clear glass" above. Corners about 16 px |
| Header | No box, no border, no line: small words directly on the page. A soft black fade behind them keeps them readable when the page moves under them |
| Sizes | Everything smaller, with more empty space. Starting values: name of the club 32 to 56 px, title of a part 24 to 36 px, small titles 17 to 20 px, text 15 px, labels 13 px, buttons 40 px high |
| Smallest sizes | On a phone, touch areas stay 44 px and the text in a form field stays 16 px |
| First screen | Small centred name and slogan, one flat panel with the next night in one row, the club's own crowd photo rising from the bottom into black |
| Photos | Black and white, strong contrast, deep blacks, a little haze |
| Main button | Still one small white pill for each page |
| Movement | Each part fades in once when it comes on screen: opacity only, no sliding, about 600 ms. In the back office, tables and forms appear at once |
| Less motion | Particles stand still and nothing fades. Without JavaScript, everything is visible |
| Particles | One canvas for the whole site, behind the content, hidden from screen readers and from clicks. Fewer on a phone, stopped when the tab is hidden |
| Contrast | Still at least 4.5 to 1. The panel of the mockup is too light for white text: make it darker until the text passes |

### The new look, exact values

Step 2.8, 31 December 2026. They are in `frontend/src/styles`, mostly in `tokens.css`. They replace the old values of the same name further down.

**Colours and panel**

| Name | Value | Use |
|---|---|---|
| `--glass`, `--glass-edge`, `--glass-filter`, `--solid` | See "Clear glass" above | Panels |
| `--on-glass` | `#f5f5f5` | Text on a panel. Titles are white |
| `--photo` | `grayscale(1) brightness(0.8) contrast(1.5)` | Every photo |
| `--radius`, `--radius-s` | 16 px, 10 px | Panels; photos and fields |

Black, white, `--muted`, `--line`, `--control-line` and `--field` stay as they were. `--glass-line`, `--glass-tint` and `--glass-dark` are gone.

**Sizes**

| Name | Value | Use |
|---|---|---|
| `--t-hero` | 32 to 56 px (3.3vw), weight 700 | Name of the club |
| `--t-title` | 24 to 36 px (2.8vw), weight 600 | Title of a page, a part or a panel |
| `--t-sub` | 17 to 20 px (1.4vw), weight 600 | Small titles, the night |
| `--t-lead` | 16 to 18 px (1.2vw) | Slogan, introductions |
| `--t-body` | 15 px | Text, buttons, links |
| `--t-small` | 13 px | Labels, help |
| `--control` | 40 px, and 44 px on a phone or a touch screen | Height of a button or a link |
| Form field | 44 px high, 16 px text | |
| `--section` | 72 to 144 px (10vw) | Above and below a part |
| `--max` | 1120 px | Width of the content |
| Panel, inside | 24 px, 32 px from 800 px | `glass-box` |

**Header:** 64 px high, on the page itself. Logo 96 px on the left, the pages in the middle, language and session on the right. Behind it, black at 96% that disappears over the last 40 px, 32 px below the header.

**Falling particles:** `components/Snow.jsx`, once for the whole site, in `App.jsx`. One for each 6000 square pixels, 220 at most: about 50 on a phone. Nine of ten are sharp (radius 0.5 to 1.3 px, 8 to 20 px per second), one of ten is out of focus (3 to 6 px, 16 to 30 px per second). 30 pictures per second at most. A page must not have a black background of its own, or it hides them.

**Parts that fade in:** `components/FadeIn.jsx`. Put it in place of the element: `<FadeIn as="section" className="...">`. It starts when 15% of the part is on screen, lasts 600 ms, and happens once. Not for one part taller than six screens.

**Front page**
- First screen: name, slogan and night in the middle, 24% of the height empty below them. The photo takes the lower 56% of the screen, 62% from 800 px, and a mask makes it disappear into the black at the top and at the bottom.
- Night panel: 960 px at most. One row from 1000 px, two rows from 800 px, one column on a phone. Below 375 px the two actions go on two lines when they do not fit. A very long name goes to the next line. "See all nights" is a word beside Reserve, and an outlined button when nothing can be reserved.
- "Planning your own night?": the photo also comes out of the black and goes back into it. Panel of 440 px.
- Rows of the questions: 56 px high.

**Measured** on the real page, in both languages, with a night, empty, loading and error, at every scroll position: the lowest contrast is 7.63 to 1.

**Nights** (step 2.9, `styles/nights.css`)
- Cards of 300 px at least: one column on a phone, three on a desktop, 16 px between them, 24 px from 800 px.
- Card: photo 4:3 that disappears into the panel over its last 35%, then date, name, artist and place, three lines of text at most, price and button. 24 px inside.
- One night alone, from 800 px: one wide panel, 360 px high at least, the photo on the left (55%) and the text beside it.
- Without a photo: the logo, whole, without the fade.
- Empty, loading and error: one panel of 960 px at most, like the front page.
- Lowest contrast: 9.81 to 1.

**Reserve a night** (step 2.10, second half of `styles/nights.css`)
- From 960 px, two equal panels, 24 px apart: the night on the left, the form on the right. Below that, one column, 16 px apart, the form first.
- Panel of the night: photo 4:3 that disappears into the panel over its last 35%, then the text, 24 px inside, 32 px from 800 px. Without a photo: the logo, whole.
- Other photos: two on a line. A last one alone takes the whole line, 8:3.
- Titles inside the panels: `--t-sub`. The white button is a small pill from 800 px, and takes the full width on a phone.
- Loading, not found, error, sold out, not on sale and over: the same panel as on the Nights page.
- A link inside the sentence of a tick box stays on one line on a phone, and its touch area is 45 px high (`forms.css`, for every form).
- Lowest contrast: 9.81 to 1.

**Reservation saved** (step 2.11, `styles/ticket.css`)
- One ticket in two halves that touch: the reference, then the details. From 960 px they are side by side and equal, below that one under the other. 24 px inside, 32 px from 800 px.
- Between them, a dashed line and two round holes of 12 px. The holes are cut out of the panels with a mask, so the particles show through.
- Reference: 56 px at most, weight 700, 12.5% of the width of its half. It is the largest text of the page, and the widest possible reference stays on one line from 320 px. The panel of a saved artist request has the same one.
- No reservation in this window: the same panel as on the Nights page.
- Lowest contrast: 9.81 to 1.

**Book an artist** (step 2.12, `styles/artists.css`)
- Cover photo: half of the screen high, 440 px at most. It comes out of the black and goes back into it. From 800 px its left edge fades too. The title starts 48 px above the end of the photo, where it is almost gone, however long the text is.
- Cards: the same as on the Nights page, with a photo 4:5. One artist alone: the same wide panel as one night. The description is shown whole, because an artist has no page of their own.
- Request panel: beside the cards from 960 px, above them below that. It stays on screen and scrolls inside when it is longer than the screen. It does not fade in: its title takes the focus.
- Titles inside panels: `--t-sub`. A title that takes the focus has an outline with corners of 4 px.
- One artist alone beside the open panel: photo 4:3.
- "Your requests": one panel for each request, 300 px wide at least.
- Form of the artist profile: 960 px at most. Its button is outlined while a request is open, so one button is white.
- Artist application: short fields two by two from 560 px.
- Lowest contrast: 9.66 to 1.

**Login and Register** (steps 2.13 and 2.14, `styles/auth.css`)
- The photo fills the screen. It comes out of the black over its first 25% and goes back into it over its last 25%, like "Planning your own night?".
- One panel of 440 px at most: on the right for Login, on the left for Register (class `auth-left`), the whole width on a phone.
- Title: `--t-sub`, 8 px above its sentence. The white button is a small pill from 800 px, and takes the full width on a phone.
- The link under the form has a touch area of 45 px on a phone.
- Register, account created: a message and "Sign in" as the white button take the place of the form.
- Lowest contrast: 5.43 to 1 for Login, over the lights of the stage on a phone. 5.04 to 1 for Register, over the light beams.

**Account** (step 2.15, `styles/account.css`)
- Panels 16 px apart, in two equal columns from 960 px, 24 px apart. A very long name goes to the next line and never makes a panel wider.
- Titles of the panels: `--t-sub`, 8 px above their sentence.
- "Save" and "Change the password": small pills from 800 px, the full width on a phone.
- "Save" is the white button. It is outlined while the artist application is open: there, "Send my application" is white.
- `/unauthorized`: title, sentence and one white button, without a panel.
- Lowest contrast: 9.81 to 1.

**Privacy policy** (step 2.16, `styles/policy.css`)
- One panel of 820 px at most, on the right from 960 px. The list of the parts is on the left and stays in place. Below 960 px it is above the panel.
- Titles of the parts: `--t-sub`, 8 px above their text. 32 px between two parts.
- A part opens 112 px from the top of the screen: 80 px for every page (`base.css`) and 32 px here.
- The panel does not fade in: on a small phone it is more than seven screens high. Only the title does.
- "Open Instagram" stays outlined: it is a way to ask a question, not the main action of the page. The page has no white button.
- Lowest contrast: 9.81 to 1.

**Back office, shared parts and dashboard** (step 2.17, `styles/office.css`)
- Nothing fades in here, on any page: the team needs the numbers, the lists and the forms at once.
- Page: 1120 px at most, like the public pages. Title `--t-title`, its sentence 8 px below, then 24 px. Every smaller title is `--t-sub`.
- Menu from 1100 px: a flat panel of 240 px. Lines of 36 px, 44 px on a touch screen, 12 px between the groups, so it fits on a screen 768 px high. The page that is open has white at 14%. The search looks like a field.
- Below 1100 px: the logo and "Menu" directly on the page, like the public header. In the window, lines have the height `--control`.
- Figures: label 13 px, number 20 to 28 px (2vw), weight 600, help 13 px. 16 px inside.
- Table: one flat panel around the whole list, 8 px and 24 px inside. Under 860 px, 16 px inside, and each row is a block.
- Loading, error and nothing to show: one flat panel, 24 px inside.
- Status: 13 px, 2 px and 10 px inside.
- Window: title `--t-sub`, on the same line as "Close". A very long name goes to the next line.
- Dashboard: panels 16 px apart, 16 px inside, 24 px from 860 px. Chart of the months 240 px high with bars of 40 px, lines of 4 px. No line above the first item of a short list. No white button: the quick actions are equal.
- Lowest contrast: 5.39 to 1, in the phone menu over the white bars of the chart.

**Reservations and door** (step 2.18, `styles/office.css`)
- The door is used on a phone, in the dark, in a hurry. Admit and the number of people are the exception to the small sizes.
- Large button (`button-large`), and the list "People coming in now": 64 px high on a phone and on a touch screen, text 20 px in the button and 24 px in the list, weight 600. With a mouse, from 860 px: 48 px high, 16 px text.
- Number of tickets, and how many are inside (`door-count`): 20 px, weight 600, on the card and in the window.
- Reference: 24 px, weight 600, on one line.
- Admit is white on every reservation that can enter. This is the exception to "one white button": the finger must find it at once, and the list opens on the reservations to confirm, where no button is white. Confirm is outlined.
- Cancel is 12 px below the large button.
- Card: 16 px inside, 24 px from 860 px. From there, the buttons are on the right in 180 px, in the middle of the height. Cards 16 px apart.
- Lowest contrast: 7 to 1 on the page, in the menu, and 13.17 to 1 in the window.

**Tickets** (step 2.19, `styles/office.css`)
- Only shared parts: figures, search, table, windows. The page has no style of its own.
- Search with two lists: from 640 to 1199 px, the search has its own line, then the two lists and the button. From 1200 px, everything is on one line.
- Column of the night (`row-long`): 7em at least. A very long name goes to the next line.
- The question before cancelling breaks a very long name too.
- Lowest contrast: 5.39 to 1.

**Events** (step 2.20, `styles/office.css`)
- Night in the list, from 860 px: photo of 128 x 96 px, name, date and place in the middle of the height, then 320 px with the status, the seats and the actions. About 128 px high. On a phone: photo of 96 px beside the text, the rest below.
- Form: the hours (`form-row-short`) and the three prices are side by side from 360 px, also on a phone. Long texts start at 96 px high in every window, and can be pulled larger.
- Equipment: the quantity is 80 px wide. 8 px between two items. Loading and error have no lines around them inside a form.
- "Remove the photo" starts under the edge of the photo.
- Lowest contrast: 7 to 1.

**Calendar, equipment, artists, applications, artist bookings, users, activity and settings** (steps 2.21 to 2.28, `styles/office.css`)
- Calendar: one flat panel. From 860 px, days at least 96 px high with thin lines between them, and today has a white outline with round corners. A night is 28 px high with a mouse, `--control` on a touch screen. Below 860 px it is a list of the days, and there is no empty panel in a month without a night.
- Equipment and applications: photo of 56 px, lines 12 px apart, 16 px inside. On a phone, the status and the button of an application are under the name.
- Artists: cards of 220 px at least, photo of 96 px beside the text on a phone.
- Photo in a window: 48% of the height of the screen at most.
- Artist bookings and activity: the columns of the artist, the event and the person (`row-long`) break a very long name.
- Settings: two equal columns from 960 px, the display on the left, the language and the account on the right.
- Users and activity: only shared parts.
- Contrast not measured yet on these pages.

## The style

- **Glassmorphism, minimalist, professional**, and clearly a techno club.
- **Black and white**, like the logo. Near-black background, white text, greys. No neon and no accent colour.
- **Glass panels:** translucent, soft blur, thin light border, rounded corners. Text on glass must stay easy to read, also over a bright photo.
- **Type:** clean sans-serif, very large titles, short texts, a lot of empty space.
- **Buttons:** one solid white pill for the main action of a page. The others are outlined.
- **Photos:** the club's own pictures, shown in black and white: crowd, DJs, light beams, equipment.
- **Icons:** none as decoration. The old icons go. Use words. A control that needs a sign (close, plus, minus) keeps a simple one with a text label for screen readers.
- **Movement:** no sliding and no carousel. Short, soft fades only, and none when the visitor asks for reduced motion.

## What to take from each mockup

| Page | Mockup | Keep |
|---|---|---|
| Front page | `01-home`, `02-home-phone` | Big name over a crowd photo, next night and Reserve visible without scrolling |
| Nights | `03-nights` | Photo cards with date and Reserve |
| Reservation | `04-reserve`, `05-reservation-saved` | Form beside summary, then a ticket with a very large reference |
| Artists | `06-book-artist` | Portraits beside the request form |
| Login, register | `07-login`, `08-register` | Full photo with one glass panel |
| Account, privacy | `09-account`, `10-privacy` | Calm panels, comfortable reading width |
| Back office | `11` to `22` | Text menu on the left, big title, airy rows. `17-reservations-door`: very large Admit button |

`20-activity` and `22-settings` are the weakest: use their style, not their empty layout.

## What to ignore in the mockups

They are drafts. Small texts, the logo of `01-home`, calendar numbers, small icons, people and photos are invented.
The real site uses the real logo, real texts and the club's own photos. Every existing function stays, even if a mockup does not show it.

## Checks for every page

- Phone first, then desktop. Text contrast at least 4.5 to 1, measured on the glass.
- Solid dark background when the browser has no blur or the visitor asks for less transparency.
- Everything works with the keyboard, with a visible focus.
- Empty, loading and error states have the same look.

## The front page, exactly

Step 2.2, 30 December 2026. The design is a real page: open `docs/design/front-page.html` in a browser, `front-page-fr.html` for French. The values are in `docs/design/front-page.css`, under the same names as here. Since step 2.3 they are in the site, in `frontend/src/styles`.

The night on it is a sample. To see the other states, add `?state=empty`, `?state=loading` or `?state=error` to the address.

### Order of the page

| Part | Phone | Desktop (from 800 px) |
|---|---|---|
| Header, always visible | Logo, Menu | Logo, Nights and Artists, EN / FR, Sign in |
| First screen | Photo, name, slogan, next night with Reserve | The same. The night is in two columns, and in one single row from 1100 px |
| United by the beat | Text, then photo | Side by side |
| What we stand for | 3 rows | 3 columns |
| What we do | Photo, then 8 rows | Title and photo stay in place on the left, rows on the right |
| Planning your own night? | Full-width photo with one glass panel | The same, panel at the bottom left |
| The team | 2 columns | 4 columns |
| Questions | Rows that open | Title on the left, rows on the right |
| Footer | Logo, then links | One row |

Reserve is the only white button of the page.

### Colours

| Name | Value | Use |
|---|---|---|
| `--black` | `#050505` | Page background, text on a white button |
| `--solid` | `#1c1c1c` | Replaces the glass when there is no blur |
| `--white` | `#ffffff` | Main button, titles on glass, focus outline |
| `--text` | `#f5f5f5` | Titles and main text |
| `--muted` | `#b8b8b8` | Longer text on black. Never on glass |
| `--on-glass` | `#ececec` | Text on glass |
| `--line` | white at 16% | Lines between rows |
| `--control-line` | white at 55% | Border of an outlined button |
| Main button, mouse over | `#d9d9d9` | |

### Glass

| Name | Value |
|---|---|
| `--glass-tint` | Gradient at 135 degrees, white 18% to white 7% |
| `--glass-dark` | `rgba(16, 16, 16, 0.5)`, under the tint |
| `--glass-filter` | `blur(22px) brightness(0.5)` |
| `--glass-line` | Border of 1 px, white at 28% |
| Corners | 20 px |

These values keep `--on-glass` at 4.67 to 1 and white at 5.51 to 1 even over a completely white photo. If one changes, calculate again.

### Photos

- Every photo: `grayscale(1) contrast(1.4) brightness(0.85)`.
- First screen: black from the bottom up to half the height, plus a second shade that starts 160 px above the title and reaches black at 64%. The second one follows the title, so the title stays readable on every screen.
- Corners of 12 px, except the two full-width photos. Portraits 4:5, equipment photo 4:3.

### Type

Inter, with its large-size shapes (`opsz` 14 to 32). Weights 400, 500 and 600.

| Name | Size | Weight | Line | Letter spacing | Use |
|---|---|---|---|---|---|
| `--t-hero` | Smallest of 15.2vw, 20svh, 176 px | 600 | 0.88 | -0.055em | The name, in capitals |
| `--t-title` | 40 to 80 px (6vw) | 500 | 1 | -0.045em | Title of a part |
| Title of the glass panel | 36 to 56 px (4vw) | 500 | 1 | -0.045em | |
| `--t-sub` | 20 to 26 px (2vw) | 500, 600 on the night | 1.2 to 1.25 | -0.02em | Row titles, questions, night |
| `--t-lead` | 18 to 24 px (1.7vw) | 400 | 1.45 to 1.55 | 0 | Slogan, short introductions |
| `--t-body` | 16 px | 400 | 1.55 | 0 | Text, buttons, links |
| `--t-small` | 14 px | 400 | 1.4 to 1.55 | 0 | Labels, roles |

### Spacing and sizes

| Name | Value |
|---|---|
| `--space-1` to `--space-8` | 4, 8, 12, 16, 24, 32, 48, 72 px |
| `--gutter`, side of the page | 16 to 56 px (4vw) |
| `--section`, above and below a part | 80 to 160 px (11vw) |
| `--max`, content width | 1360 px |
| Header | 60 px high, 12 px from the top |
| Button | 48 px high, full pill, 24 px at the sides, weight 500 |
| The two buttons of the night on a phone | 12 px at the sides, 15 px text |
| Night panel, inside | 16 px on a phone, 24 px on desktop |
| Smallest area to touch | 44 x 44 px |
| Row of a question | 72 px high |

### Movement and focus

- Only colours and opacity change, in 180 ms. The phone menu fades in. Nothing moves.
- No transition or animation when the visitor asks for reduced motion.
- Focus: white outline of 2 px, 3 px away from the control.

### Logo

`frontend/public/logo-white.webp`, made from the club's logo, for dark pages. Width 112 px in the header, 160 px in the footer.

### Added when the page was built (step 2.4)

- Signed in, the header shows My account (Back office for staff) and Sign out in place of Sign in.
- Sold out or not on sale: the words take the place of the price, and only See all nights stays.
- The team's answer to an artist request: a panel under the header, clear glass, title in `--t-sub`, 48 px close button.

## Forms and cards, exactly

Step 2.3, 30 December 2026. To see them, open `docs/design/components.html` in a browser. It uses the real style files of the site, in `frontend/src/styles`.

A page takes the look with `class="site"` on its outer element.

### Form fields

| Part | Class | Values |
|---|---|---|
| Form | `form` | 24 px between fields |
| Field | `form-field` | Label above, weight 500, 8 px from the field |
| Text field, list, date | | 48 px high, 16 px at the sides, corners 12 px, 16 px text (a smaller text makes an iPhone zoom in) |
| Background | `--field` | `rgba(5, 5, 5, 0.35)`, darker than the glass |
| Border | `--control-line` | 1 px. White when the mouse is over it or it is in use |
| Example text | `--muted` | Allowed here, because the field is darker than the glass |
| Long text | | 144 px high at least, can be made taller |
| Read only | | Dashed border |
| Two short fields | `form-row` | Side by side from 560 px |
| Help | `form-help` | 14 px, under the field |
| Error of a field | `form-error` | 14 px, white, weight 600. The field gets `aria-invalid="true"` and a white border of 2 px |
| Error of the whole form | `form-message` | White border, corners 12 px |
| Tick box, round choice | `choice` | 24 px sign, white when chosen. The whole line can be touched, 48 px high |
| Ticket type | `choice choice-box` | Its own box, price at the end, white border of 2 px when chosen |
| Button of the form | `button button-main button-wide` | Full width |
| Button that cannot be used | `disabled` | 55% opacity |

There is no red: the words and the thick border show an error.

### Panels and cards

| Part | Class | Values |
|---|---|---|
| Panel with a form or a text | `glass glass-box` | 24 px inside, 48 px from 800 px |
| Grid of cards | `cards` | Columns of 340 px at least: 1 on a phone, 3 at 1440 px. 16 px between them, 24 px from 800 px |
| Night | `photo-card glass` | Photo 4:3, then date, name, text, price and button. 16 px inside, 24 px from 800 px |
| Artist | `photo-card photo-card-portrait glass` | The same, photo 4:5 |
| Summary | `facts` | Name on the left, value on the right in white, a line above each row |

In a list of nights, only the first Reserve is white. The others are outlined.

### Contrast, calculated over a completely white photo

| Text | On | Contrast |
|---|---|---|
| Text in a field | `--field` on glass | 9.46 to 1 |
| Example text in a field | `--field` on glass | 4.77 to 1 |
| Border of a field | Inside of the field | 4.15 to 1 |
| Label, help | Glass | 4.67 to 1 |

## The public pages, as built

Step 2.5, 30 December 2026. Everything above stays true. These parts are new, in `frontend/src/styles`:

| Page | File | What to know |
|---|---|---|
| Every page | `pages.css` | Title, short introduction, then the content. Empty, loading and error states: one sentence between two lines (`notice`), with a button when there is something to do |
| Nights, one night | `nights.css` | One link on each card. The page of a night has its photos in a grid, no carousel, beside the form |
| Reservation saved | `ticket.css` | One ticket in two halves. The reference is the largest text and stays on one line |
| Artists | `artists.css` | Photo at the top that fades into black. The request form opens beside the portraits, and above them on a phone |
| Login, register | `auth.css` | Full photo, one glass panel of 520 px at most: on the right for login, on the left for register |
| Account | `account.css` | Panels in two columns from 960 px |
| Privacy policy | `policy.css` | Text 820 px wide at most, with the list of its parts beside it from 960 px |
| Messages and questions | `messages.css` | Clear glass. The safe answer has the focus, and Escape closes |

## The back office, as built

Step 2.6, 30 December 2026. The same black, glass, white and Inter. These parts are new, in `frontend/src/styles/office.css`:

| Part | Class | What to know |
|---|---|---|
| Page | `office-page`, `office-head` | One title, and one white button at most |
| Menu | `office-side` | 240 px wide from 1100 px. Below that, a bar and a window. Sizes: "The new look" |
| Figures | `figures` | Label, number, one line of help. Sizes: "The new look" |
| Table | `rows` | Under 860 px each row becomes a block, with the name of each value on the left. Actions are underlined words |
| Status | `status`, `status-strong` | Outlined. White only when someone must do something |
| Window | `dialog` | Clear glass, 640 px at most. Closed with Escape, Close, or a click beside it |
| Charts | `month-bars`, `line-bars`, `meter` | White on grey, with every number written |
| Night, equipment, artist, application | `night-row`, `gear-card`, `office-cards`, `person-row` | A small photo with the facts beside it, so many fit on one screen |
| Calendar | `calendar` | A month in a grid. On a phone, a list of the days that have a night |

There are no decorative icons and no red here either. Measured on every page and window, in both languages, from 360 to 1440 px: text contrast is at least 4.5 to 1, touch areas on a phone are at least 44 px high, and nothing is wider than the screen.
