# CRD Demo Client

An educational demo tool for EHR developers to learn how **Da Vinci Coverage Requirements Discovery (CRD)** works. Built with React and Vite.

## What is CRD?

Coverage Requirements Discovery (CRD) is a [Da Vinci Project](https://www.hl7.org/about/davinci/) implementation guide that enables real-time, automated communication between EHR systems and payers using the [CDS Hooks](https://cds-hooks.org/) standard and [FHIR R4](https://hl7.org/fhir/R4/). When a clinician places an order, the EHR fires a CDS Hook to the payer's service, which responds with coverage information, prior authorization requirements, documentation needs, and alternative suggestions — all within the clinical workflow.

## Features

- **Interactive CRD Workflow Visualization** — animated diagram showing each step of the CDS Hooks exchange
- **3 Pre-Built Clinical Scenarios** with synthetic FHIR patient data:
  - Home Oxygen Therapy (DME / Medicare)
  - Lumbar MRI (Imaging / Commercial Insurance)
  - Specialty Medication — Humira (Pharmacy / HMO)
- **Full CDS Hooks Request/Response Inspector** — view the exact JSON payloads
- **Demo Mode** with realistic mock payer responses (no server required)
- **Live Mode** to test against real CRD server endpoints
- **Educational Annotations** explaining each CDS Hooks concept

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The app will open at [http://localhost:3000](http://localhost:3000).

## Build for Production

```bash
npm run build
```

The built files will be in the `dist/` folder, ready to deploy to any static hosting service.

## Deploying to the Web

This app can be deployed for free on **Netlify** or **Vercel**:

### Netlify (Recommended — Easiest)
1. Push this code to a GitHub repository
2. Go to [netlify.com](https://www.netlify.com/) and sign in with GitHub
3. Click "Add new site" → "Import an existing project"
4. Select your repository
5. Build settings will be auto-detected (Build command: `npm run build`, Publish directory: `dist`)
6. Click "Deploy"

### Vercel
1. Push this code to a GitHub repository
2. Go to [vercel.com](https://vercel.com/) and sign in with GitHub
3. Click "Add New Project" and import your repository
4. Framework will be auto-detected as Vite
5. Click "Deploy"

## Testing Against Live CRD Servers

In Demo Mode (default), the app returns realistic mock responses without making network calls. To test against a live CRD server:

1. Uncheck "Demo Mode" in the Scenarios view
2. Enter the CDS Services discovery endpoint URL
3. Click "Discover Services" to verify connectivity

**Note:** Browser-originated requests to most CRD servers will be blocked by CORS. For live testing, you may need to run a CORS proxy or deploy a small backend. The [DaVinci CRD Reference Implementation](https://github.com/HL7-DaVinci/CRD) can be run locally for testing.

## Project Structure

```
crd-demo-client/
├── index.html          # HTML entry point
├── package.json        # Dependencies and scripts
├── vite.config.js      # Vite configuration
├── public/
│   └── favicon.svg     # Site icon
└── src/
    ├── main.jsx        # React entry point
    └── App.jsx         # Main application component
```

## Key Standards Referenced

| Standard | Description |
|----------|-------------|
| [Da Vinci CRD IG](https://hl7.org/fhir/us/davinci-crd/) | The implementation guide this demo is based on |
| [CDS Hooks](https://cds-hooks.org/) | The messaging protocol for clinical decision support |
| [FHIR R4](https://hl7.org/fhir/R4/) | The healthcare data standard used for resources |
| [SMART on FHIR](https://docs.smarthealthit.org/) | App launch framework referenced in CDS response cards |

## Disclaimer

This is an **educational demo tool**. All patient data is synthetic. This software is not intended for clinical use, and the mock payer responses are illustrative — they do not reflect actual payer coverage policies.

## License

MIT
