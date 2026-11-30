# Pointwise — MU CGPA Calculator

A responsive CGPA estimator built with vanilla HTML, CSS, and JavaScript. It uses the grade points published in Metropolitan University's examination policy and the university's credit-weighted GPA formula.

## Features

- Add courses with credits and final letter grades.
- Calculate an estimated CGPA on a 4.00 scale as credits × grade points divided by GPA-counted credits.
- Treat F and AB as 0.00 grade points; exclude I, W, and S grades from the average, following the marked exclusions in the published policy.
- See the grade scale, counted credits, included course count, and excluded course count.
- Keep all grade entries in the current page only. Inputs are not saved or sent anywhere.
- Switch between dark and light themes; use the responsive layout on mobile or desktop.

## Run it

Open `index.html` in a browser or serve this folder with VS Code Live Server. No package installation or build step is required.

## Calculation note

This is an estimate based on the courses and attempts entered. Official CGPA can depend on transcript, retake, and other academic rules; check your official record and the current [MU examination policy](https://metrouni.edu.bd/sites/policies-regulations/examination).
