# Math & Money Quizzes

Free, auto-graded Grade 3 math practice for the classroom. One HTML file, no build step, no tracking, no ads.

Ten subjects, each with leveled chapters: Division, Perimeter, Area, Financial Literacy, Base Ten, Fractions, Time and Measurement, Graphs and Data, Geometry, and Patterns.

- Quizzes are scored out of 20. Pass mark 14. Scoring 18 or more unlocks bonus challenge levels where a subject has them.
- One question at a time with a live score, a strategy hint after a wrong answer, and tap-to-try visuals and a skip-count "counting tool" on questions.
- Students log in with a **teacher-assigned Student ID** (for example `K3-07`), never a real name.
- Optional: send scores to **your own** Google Sheet with the included Apps Script. Reports include class overview, who needs support, streaks of perfect scores, who is improving, chapter progress, and standards (Grade 3 Common Core).

Questions are original practice items. Standards are referenced by code only.

## Try it
Open `index.html` in a browser. With no backend connected it works fully, and students are asked to show you their score.

## Put it on the web (free, about 5 minutes)
1. Make a free Netlify account and open **Deploys**.
2. Drag this whole folder (with `index.html`, `_headers`, `robots.txt`) onto the drag-and-drop box.
3. Or use GitHub Pages, Cloudflare Pages, or any static host. Without Netlify, the `_headers` file is ignored; set the same headers in your host if it supports them.

## Save scores to your own Google Sheet (optional)
1. Create a Google Sheet. Choose **Extensions > Apps Script** and paste in `backend/Code.gs`.
2. Run `setupRoster` once. Type or paste your Student IDs into the **Roster** tab (IDs only, no names).
3. **Deploy > New deployment > Web app.** Execute as: *Me*. Who has access: *Anyone*. Copy the web app URL.
4. Open `index.html`, find `const ENDPOINT=''`, and paste your URL between the quotes. Redeploy your site.
5. To update the script later, use **Deploy > Manage deployments > pencil > New version** so the URL stays the same.

The backend only saves scores for IDs on your Roster, only for known quiz names and valid levels, and limits how fast an ID can submit.

## Privacy and FERPA
Read [docs/PRIVACY-AND-FERPA.md](docs/PRIVACY-AND-FERPA.md) before using this with students. Short version: use made-up IDs, keep the ID-to-name list off the spreadsheet, and get your school's approval. This project does not make your use compliant by itself.

## Contributing
See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Ideas: new levels, more visuals, accessibility improvements, translations, other grade levels.

## License
MIT. See [LICENSE](LICENSE).
