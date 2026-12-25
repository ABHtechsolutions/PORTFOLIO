# ABH Tech Solutions LLP website: progress

State of every item of the master brief, checked in the browser on the production build (`npm run build`, `npx next start -p 3001`).
Status: **done**, **partly** or **missing**. Work continues from the first item that is not done.

## Remove if still present
| Item | Status | Note |
| --- | --- | --- |
| City, "Enter my website", ribbon, black bar, flat hero, blurred TEMPLATE, logo slider, name box, peeking character, replay button | done | none left in the code |
| Cursor dot | done | removed |
| Dotted glow behind the cursor | done | removed |

## A. Opening
| Item | Status | Note |
| --- | --- | --- |
| 1 Loader "It starts with a dot" | done | |
| 2 WHO ARE YOU? | done | 10 on desktop, 4 on phones; one steps forward and asks every 5 seconds; "See all 19" and "Skip" |
| 3 Colour floods the screen and clears to the hero | done | checked with the fashion designer |

## B. Navigation
| Item | Status | Note |
| --- | --- | --- |
| "The tightrope" (replaces "Pull the light") | done | one line, six words, the chosen character in 18 small pictures; all 19 photographed; links checked at 360, 390, 768, 1440 and 1920 |
| 60 frames a second in the menu | partly | measured only on battery, where Chrome limits itself to 30: a steady 33 ms, no slow frames |

## C. Home page
| Item | Status | Note |
| --- | --- | --- |
| 1 Hero "Draw anything" | done | 20 test scribbles, all 19 characters at 360, 768, 1440 and 1920 |
| 2 About | done | three people from public/about-team.png |
| 3 Idea, Concept, Design, Launch | done | one restaurant page on four sheets; public/process/1 to 4.webp are missing, so all four are drawn |
| 4 Services | done | |
| 5 Why you need a website | done | words for all 19 characters, prefilled WhatsApp message |
| 6 Work | done | |
| 7 Concept beats template device | done | every key, dial and switch tested by mouse, touch and keyboard; plain list without 3D or motion |
| 8 Seven steps | partly | stickers can be pulled off, thrown and come back; speech bubbles and "High five?" work; the gesture changes by itself once hand-1 to hand-7 are in public/hand, until then one drawn hand is shown |
| 9 Footer | done | five people; a still picture of them on phones |

## D. Other pages
| Item | Status | Note |
| --- | --- | --- |
| About, Services, Service detail, Work, Case study, Process, Contact, 404 | done | placeholders in [BRACKETS] where facts are missing |
| Guide on inner pages | done | |

## E. Speed, devices, access
| Item | Status | Note |
| --- | --- | --- |
| One shared 3D canvas, opening removed from memory | done | one graphics context after choosing |
| Speed measured after the changes | done | on power, before the new menu: see below |

## F. Final check
| Item | Status | Note |
| --- | --- | --- |
| All pages at 360, 768, 1440, 1920 with several characters | done | no sideways scrolling, titles, descriptions and alt texts present |
| Contact form | partly | checks and messages work; sending needs ENQUIRY_WEBHOOK_URL, until then visitors are told nothing was sent and to call or use WhatsApp |

## Speed
Before (production, 1440 x 900): characters on screen after 3.7 s, 60 fps, 4 to 7 canvases, 32 MB memory. Phone size with a 4 times slower processor: 4.7 s, 58 to 59 fps.

After (production, on power, before the tightrope menu): 1440 x 900: page readable after 0.09 s, characters on screen after 3.7 s, 58 to 60 fps, one 3D context, 22 MB memory. Phone size with a 4 times slower processor: readable after 0.22 s, characters after 3.5 s, 58 to 60 fps.

## Placeholders and files the owner must supply
- `public/process/1.webp` to `4.webp`: the restaurant page as idea, pencil sketch, design and finished site
- `public/hand/hand-1` to `hand-7`: seven photos of the hand
- Email address, postal address, founding story, team names and roles

## Every screen size

- Checked from 320 px phones to 2560 px monitors, upright and sideways: no sideways scrolling, no cut text, touch areas of at least 44 px.
- Phones held sideways have their own layout (hero, menu, sheets, footer, opening screen); large monitors get larger text and columns; tablets lost the empty gap above the work desk.
