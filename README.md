# Spettro

The Mario Kart Wii time trial standards for all 32 tracks, with your PBs, a checklist, goals, training and comparisons with friends.

**Open it: https://spettrostandards.github.io/**

- Type a time and see which standard it is worth, from Beginner D to God.
- Tick off the 33 levels on every track, for the course and for the lap.
- See your average for the 3-lap times, for the single laps, or for both.
- Search for other players by username, add them as friends and see all their times.
- Works without an account. Sign in with Google to choose a username and find your times on any device.

## Where the data comes from

- Standards and archive counts: [Mario Kart Wii Players' Page](https://www.mariokartplayers.com/mkw/), from its [public data](https://github.com/MKW-Players-Page/mkwpp-api).
- World records: [mkwrs.com](https://mkwrs.com/mkwii/).

## How it is made

Plain HTML, CSS and JavaScript modules, with no build step to run. Sign-in and saved times use Firebase. The database rules are in `firestore.rules`. The fonts are Michroma and Saira, under the SIL Open Font License (`css/font/OFL.txt`).

Spettro is a fan project. It is not connected to Nintendo or to the Players' Page.
