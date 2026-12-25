# Grow or Get Eaten

A one thumb dinosaur game for phones. Drag to move, eat the smaller ones, run from the bigger ones.

## Put it online

1. Make a new empty GitHub repository. Choose **uploading an existing file**, open this folder, select everything inside it and drag it in. `index.html` and `vercel.json` must sit at the top of the repository, not inside another folder. GitHub does not unpack a zip.
2. In Vercel choose **Add New, Project**, pick the repository and press **Deploy**. Leave the settings alone.
3. For real player scores: open the project in Vercel, **Storage**, create an **Upstash for Redis** database and connect it to this project with no custom prefix.
4. In the project settings under **Environment Variables**, make sure **Enable access to System Environment Variables** is ticked. The link picture on Facebook needs it.
5. **Deployments**, open the menu on the newest one and choose **Redeploy**.

To check the scores, finish a run, then finish another in a private window. The second end screen should say YOUR PLACE n OF 2 PLAYERS. A single player sees no place. Without step 3 the game still works, only without places.

## Files

- `index.html`, `js/`: the game. Difficulty numbers are in `js/game.js`.
- `api/score.js`: keeps one best score per random player number.
- `build.mjs`: runs on Vercel by itself.
- `preview.png`: the picture shown when the link is posted.
