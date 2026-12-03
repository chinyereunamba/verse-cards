# A7 Bible Verse Cards — Lightweight Studio

A zero-dependency web app for managing A7 Bible verse cards (8 per A4 landscape sheet) and exporting them cleanly to PDF.

## What Makes This Lighter Than the Original HTML
1. **Single SVG Symbol (`<symbol>` + `<use>`)**: Instead of repeating the 5.3 KB botanical sprig SVG 23 times inline (~123 KB / 86% of the original file), it is defined once and referenced with `<use href="#sprig" />`.
2. **Data-Driven Rendering**: Verses live as clean structured data in `verses-data.js` (and `localStorage`) rather than duplicated HTML card blocks.
3. **CSS Grid Instead of `<table>`**: Replaces nested `<table>` / `<tr>` / `<td>` / `.card-outer` wrappers and manual `.last-col` / `.bottom-row` classes with a 4×2 CSS Grid (`grid-template-columns: repeat(4, 74.25mm)`).
4. **Automatic Size Classification & Sheet Pagination**: Automatically picks `size-short`, `size-med`, `size-long`, or `size-xlarge` from verse length (with manual override available) and groups cards into 8-card A4 landscape sheets automatically.
5. **Native Vector PDF Export**: Uses `@page { size: A4 landscape; margin: 0; }` and `@media print` via the browser's **Save as PDF**, avoiding heavy client-side PDF/canvas libraries while keeping text crisp and selectable.

## Usage
1. Open [index.html](index.html) directly in your browser (works offline via `file://`, or via any static server like `python3 -m http.server`).
2. **Add / Edit / Reorder Verses**: Use the sidebar form to add new verses (auto-saved in `localStorage`), click any card on the sheet to edit it, or import/export JSON backups.
3. **Export to PDF**: Click **Export PDF** and in the print dialog select:
   - **Destination**: Save as PDF
   - **Paper size**: A4
   - **Orientation**: Landscape
   - **Margins**: None

