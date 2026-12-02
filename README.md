# Family Life Chore Log

A small web app for logging home chores for the **Family Life merit badge**. Requirement 3 asks a Scout to do at least five regular chores at home for 90 days, keep a record of how often each one gets done, and then talk with a counselor about how the chores affected the family. This app keeps that record.

## What it does

- **Today:** tap a chore card to check it off. You can go back to earlier days to fill in anything you forgot.
- **Schedules:** each chore can be every day, certain days (like trash night), or as needed.
- **Progress:** day count toward 90, streaks, a 90-day calendar, and how often each chore got done.
- **Record:** a printable chore record for the counselor, with a summary table, week-by-week counts, a day-by-day log, notes, a space for reflections, and signature lines. You can also download it as a spreadsheet (CSV).

## Where the data lives

Everything is saved in the browser's `localStorage` on the device you use. Nothing is sent to a server, and nothing personal is stored in this repository.

That means:

- Use the same device and browser each day. Adding the page to the home screen helps on a phone or tablet. (Safari can clear site data for pages you haven't visited in a while, and home-screen apps are exempt from that.)
- Save a backup file every week or two from **Settings → Save backup**. You can restore it on any device with **Restore a backup**.

## Running it

It's plain HTML, CSS, and JavaScript with no build step. Open `index.html` through any static web server, or use the GitHub Pages site.

---

Not an official Scouting America site.
