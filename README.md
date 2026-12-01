# GajiRapi

An Indonesian-language payslip generator built with JavaScript, Vite, and Tailwind CSS.

<p align="center">
  <img alt="Version 0.1.0" src="https://img.shields.io/badge/version-0.1.0-blue.svg" />
  <img alt="JavaScript ES modules" src="https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E.svg" />
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8.x-646CFF.svg" />
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4.x-06B6D4.svg" />
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-yellow.svg" /></a>
</p>

## Description

GajiRapi calculates take-home pay from itemized earnings and deductions and lays out the results on an A4 payslip. Company details, payroll entries, logo processing, and PDF generation stay in the browser. Form data is held in memory for the current page session.

## Features

- **Live Preview** — Review the payslip as you edit and enlarge it for a closer look.
- **Flexible Payroll Breakdown** — Add employee details, earnings, and deductions with subtotals in Indonesian Rupiah.
- **Company Logo** — Upload a PNG, JPG, or SVG logo up to 1 MB.
- **PDF Export** — Download the payslip with optional notes, approval details, and recipient details.
- **Responsive Layout** — Fill out and preview the payslip on desktop and mobile.

## Tech Stack

- **Language** — JavaScript ES modules with `BigInt` for whole-Rupiah calculations
- **Styling** — Tailwind CSS 4 and custom CSS for the payslip preview
- **Build Tool** — Vite 8
- **PDF Generation** — PDFMake, loaded when a PDF is requested
- **Testing** — Node.js built-in test runner

## Installation

### Prerequisites

- Node.js 22.12 or later
- npm

### Steps

1. Clone the repository and open the project directory.

   ```sh
   git clone https://github.com/reynaldiarya/Gaji-Rapi.git
   cd Gaji-Rapi
   ```

2. Install the dependencies.

   ```sh
   npm install
   ```

3. Start the development server.

   ```sh
   npm run dev
   ```

Open the URL shown by Vite, typically [http://localhost:5173](http://localhost:5173).

## Configuration

Vite uses `base: './'` so the assets work at a domain root or under a project path such as GitHub Pages. Build the app with `npm run build` and publish the generated `dist/` directory through your static host. [Vite configuration](vite.config.js)

Use these source files to customize the application. [Interface styles](src/styles.css) · [Preview styles](src/preview.css) · [PDF template](src/pdf.js)

## Usage

### Creating a Payslip

1. Enter the company name, employee details, and pay period. Add a logo and payment date if needed.
2. Enter earnings and deductions as whole Rupiah. Use your calculated amounts for PPh 21, BPJS, and other deductions.
3. Add notes and sign-off details in **Catatan & tanda tangan** if needed.
4. Use **Perbesar pratinjau** to review the document, then select **Unduh PDF**.

### Trying the Sample Data

Select **Isi contoh** to load a fictional payslip and try the preview and download.

## Project Structure

```text
Gaji-Rapi/
├── src/
│   ├── main.js            # Application entry point and UI events
│   ├── form.js            # Dynamic fields, logo upload, and validation
│   ├── payroll.js         # Payslip model, Rupiah formatting, and totals
│   ├── preview.js         # Live HTML document rendering
│   ├── pdf.js             # A4 PDF layout and download
│   ├── styles.css         # Tailwind and interface styles
│   └── preview.css        # Payslip document styles
├── test/
│   ├── payroll.test.js    # Currency, totals, and payment periods
│   └── pdf.test.js        # PDF layout and rendering
├── index.html             # Application markup
├── package.json           # Dependencies and scripts
├── package-lock.json      # Reproducible dependency versions
└── vite.config.js         # Build and deployment settings
```

## Scripts / Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Build the static site into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the payroll and PDF tests |
| `npm run format` | Format project files using an available Prettier installation |

## Contributing

1. Fork the repository.
2. Create a branch for your change with `git switch -c feature/your-change`.
3. Run `npm test` and `npm run build` before committing.
4. Push your branch and open a pull request. Use fictional payroll data in tests, screenshots, and examples.

## License

GajiRapi is available under the [MIT License](LICENSE).

## Author

[Reynaldi Arya](https://github.com/reynaldiarya)
