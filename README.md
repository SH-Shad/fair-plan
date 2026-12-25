# Fair plan

A prototype of a feature I'd add to Handshake: tell it when you'll get to a career fair and how long you have, and it plans who to see, in what order.

**Live:** https://sh-shad.github.io/fair-plan/

![The My plan tab, with a timed list of stops beside a numbered floor map](cover.png)

Unofficial. Not made or endorsed by Handshake. Handshake's logo isn't used.

## The problem

Handshake shows you who is coming to a fair, and lets you filter the list and follow employers. It leaves the hard part to you: there are dozens of booths, the popular lines are long, and you have maybe 90 minutes between classes. At the made-up fair in this prototype, seeing all 42 employers would take about 11 hours.

So the thing to plan around is time. The new **My plan** tab:

- picks employers by major, skills and who you follow, and says why it picked each one
- orders them around expected lines, walking distance and employers who pack up early
- gives you an opening line and a question for each stop, with room for notes
- shows your next stop, its booth and the walk there on a numbered map
- **Too crowded** or **Not set up yet**: redraws your route to visit three other employers first, then brings you back. It goes back sooner if you're short on time, and expects a longer line if the booth was crowded
- adjusts when you skip a booth or run 10 minutes behind, and tells you what it dropped
- tells you why everyone else was left out, and lets you add them anyway

## Why I picked it

I get overwhelmed at job fairs. It's crowded everywhere, and there's no way to keep track of where to go next. I end up spending my time on the crowd instead of on the employers I came to meet.

Nothing I had helped me use that time well. Sometimes a booth is too packed to get near, or the stand isn't set up yet, and then I'm left working out a new plan on the spot. I wanted something that does that part for me: tells me where to go next, and finds a better use of the time when a booth isn't ready.

Choices I'd defend:

- **A plan, not a match score.** A percentage doesn't tell you where to walk first.
- **It doesn't reshuffle under you.** Once you have a plan, changes keep the remaining stops in order and drop the weakest match first.
- **A missing major isn't a no.** Employers don't always list every major, so it lowers the match and tells you to ask. Only full-time-only roles and, if you need it, no visa sponsorship rule an employer out.

## How it's built

Plain HTML, CSS and JavaScript, with no framework, build step or dependencies.

| File | What it does |
| --- | --- |
| `planner.js` | Matching, line estimates, walking routes and scheduling. Doesn't touch the page. |
| `app.js` | Draws the page and handles clicks. Saves your plan in the browser. |
| `data.js` | The made-up student, fair and employers. |
| `tests/` | Checks such as "a plan never runs past the time you have" and "routes don't cut through booths". |

The planner repeatedly adds the employer with the best match for the minutes it costs, trying every position in the route. That's quick and easy to explain, but it doesn't guarantee the best possible plan.

```
npm start   # then open http://localhost:8123
npm test
```

## What's made up

- **All people, employers and the school.** Any match with a real one is a coincidence.
- **Line lengths.** They follow a simple curve that peaks at noon. The real feature could estimate them from check-ins at past fairs.
- **Time at the fair.** The clock moves when you press a button, not in real time, so you can try the whole day in a minute. The rule for going back (after three other stops, and at least 20 minutes if crowded or 30 if not set up) is a guess I'd test at a real fair.
- **Booth positions and the floor map.** The real feature would need career centers to upload a layout.
- **Opening lines and questions.** They're prewritten or filled in from a template.

The look is based on Handshake's public website and app screenshots, so the signed-in pages may differ in places. Handshake's typeface is licensed, so this uses [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk) instead (license in `fonts/`).

Next I'd test it with students at a real fair, to find out whether they follow the order or only want the shortlist.
