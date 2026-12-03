# Contributing

Thanks for helping teachers! Ways to help:
- **Report a bug:** open an Issue with the subject, level, and the question text.
- **Suggest or add levels:** questions are generator functions in `index.html` (search for the subject's block, such as `const TM=`). Each generator returns one question: `{q, c, w:[3 wrong answers], h: hint}`. Questions must be original. **Do not copy publisher or test-prep content.**
- **Accessibility:** keyboard use, screen readers, color contrast, larger touch targets.
- **Test:** every level should produce 20 different questions with 4 different answer choices and no `undefined` or `NaN`.

## Student privacy rules for contributors
- Never put real student names, IDs, scores, rosters, or screenshots of student data in Issues, pull requests, or commits.
- Do not add trackers, analytics, ads, fonts or scripts loaded from other sites.
- Do not add collection of anything beyond Student ID, quiz, level, score, and time.

By contributing you agree your work is released under the MIT License.
