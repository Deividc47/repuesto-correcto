# Repuesto Correcto

Search a synthetic capacitor catalog by keyword, synonym or local E5 embeddings.
Try “capacitor de 35” and then “capacitor de 35 + 5 440 V ovalado”.
Verify the selected row with a person before making a decision.

With Node 22.14+ run npm ci and npm run model online once.
Run npm start and open http://127.0.0.1:4320. Lexical search works without E5.
For tests run npx playwright install chromium, npm test and npm run test:ui.
npm run check needs the model. Exit codes are 0 for pass, 1 for failure and 2 for invalid input.
See docs/aceptacion.md for results and docs/origen.md for credits.
