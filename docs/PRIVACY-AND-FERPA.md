# Privacy and FERPA notes for teachers

**This is not legal advice, and publishing the code does not make anyone's use FERPA compliant.** FERPA depends on how a school or teacher collects and handles student records. Check with your administrator or IT lead.

## What the app collects
Only: a teacher-assigned Student ID, the quiz name, the level, the score, and the time. It is sent only if you connect your own Google Sheet. No ads, no cookies, no analytics, no third-party scripts. Progress (levels unlocked) is saved in the student's browser on that device.

## Recommended practices
- Use made-up IDs (for example `K3-07`). Never use real names, district student numbers, or birthdates.
- Keep the ID-to-name list on paper or in a separate private file, not in the scoresheet.
- Share the Google Sheet only with people who need it, using your school account.
- Turn on two-step login for your Google, Netlify and GitHub accounts.
- Students on shared devices should log out when finished.
- Delete scores on a schedule (for example end of year) and when a family asks.
- Tell families what is collected. The page includes a privacy notice in the footer; edit it if your setup differs, especially if you do not connect a Sheet.
- Get your school or district's approval before using it with students.

## Known limits
- Scores are calculated in the student's browser. A student who knows how can send a made-up score for their own ID. Treat results as practice data, not high-stakes grades.
- A Student ID is not a password. Anyone who knows an ID could log in as that student.
- The Apps Script web app must be reachable by the quiz page, so its URL is not secret. It can only add rows for IDs on your Roster; it cannot read data back.
- If you fork this project, you are responsible for your own deployment and data.

## Forks and the public repository
Never commit your Apps Script URL if your Sheet holds real student data, your roster, or any export of scores.
