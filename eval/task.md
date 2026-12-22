Two small changes for this portfolio site, both in this checkout.

1. Journal posts get a "Back to top" button. It shows once the reader is more than two screens down the post and has stopped scrolling for 1.5 seconds, and it goes away as soon as they scroll again. Clicking it goes back to the top, and after that it stays away for the rest of that visit. Every new visit to a post starts fresh. Give the button `data-testid="back-to-top"`.

2. Projects get an optional "My role" line that is edited in Sanity: a string field named `myRole`, with a short description in the Studio that tells the person filling it in what to write. Show it in the project's text, above the stack, everywhere the site shows a project's stack to visitors. Show nothing when it is empty.

Nobody can answer questions while you work, so decide and carry on. Finish both, check your work the way this repo expects, and commit on the current branch. Do not push and do not open a pull request. There is no Sanity write access; the schema and the code are enough.
