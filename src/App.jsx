import { useState, useEffect, useCallback, useRef } from "react";

// ─── Utility ────────────────────────────────────────────────────────────────
const uuid = () => crypto.randomUUID?.() || "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
  const r = Math.random() * 16 | 0;
  return (c === "x" ? r : (r & 0x3 | 0x8)).toString(16);
});

// ─── FHIR Data: Patients ────────────────────────────────────────────────────
const PATIENTS = [
  {
    id: "pat-001",
    resource: {
      resourceType: "Patient",
      id: "pat-001",
      name: [{ family: "Shaw", given: ["Margaret"], use: "official" }],
      gender: "female",
      birthDate: "1958-07-12",
      address: [{ state: "MA", postalCode: "02101", city: "Boston", line: ["42 Beacon St"] }],
      identifier: [{ system: "http://example.org/fhir/ids", value: "MRN-88201" }],
    },
    label: "Margaret Shaw — 67F, Boston MA",
  },
  {
    id: "pat-002",
    resource: {
      resourceType: "Patient",
      id: "pat-002",
      name: [{ family: "Torres", given: ["David", "R"], use: "official" }],
      gender: "male",
      birthDate: "1945-03-29",
      address: [{ state: "TX", postalCode: "75201", city: "Dallas", line: ["814 Elm St"] }],
      identifier: [{ system: "http://example.org/fhir/ids", value: "MRN-55034" }],
    },
    label: "David Torres — 80M, Dallas TX",
  },
  {
    id: "pat-003",
    resource: {
      resourceType: "Patient",
      id: "pat-003",
      name: [{ family: "Chen", given: ["Lisa"], use: "official" }],
      gender: "female",
      birthDate: "1990-11-04",
      address: [{ state: "CA", postalCode: "94102", city: "San Francisco", line: ["220 Post St"] }],
      identifier: [{ system: "http://example.org/fhir/ids", value: "MRN-77129" }],
    },
    label: "Lisa Chen — 35F, San Francisco CA",
  },
];

const PRACTITIONERS = {
  "pract-001": {
    resourceType: "Practitioner",
    id: "pract-001",
    name: [{ family: "Williams", given: ["James"], prefix: ["Dr."] }],
    identifier: [{ system: "http://hl7.org/fhir/sid/us-npi", value: "1234567890" }],
  },
};

const COVERAGES = {
  "cov-medicare": {
    resourceType: "Coverage",
    id: "cov-medicare",
    status: "active",
    type: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/v3-ActCode", code: "EHCPOL" }] },
    subscriber: { reference: "Patient/pat-001" },
    beneficiary: { reference: "Patient/pat-001" },
    payor: [{ reference: "Organization/org-cms", display: "Centers for Medicare & Medicaid Services" }],
    class: [{ type: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/coverage-class", code: "plan" }] }, value: "Medicare Part B" }],
  },
  "cov-bcbs": {
    resourceType: "Coverage",
    id: "cov-bcbs",
    status: "active",
    type: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/v3-ActCode", code: "EHCPOL" }] },
    subscriber: { reference: "Patient/pat-002" },
    beneficiary: { reference: "Patient/pat-002" },
    payor: [{ reference: "Organization/org-bcbs", display: "Blue Cross Blue Shield of Texas" }],
    class: [{ type: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/coverage-class", code: "plan" }] }, value: "PPO Gold" }],
  },
  "cov-aetna": {
    resourceType: "Coverage",
    id: "cov-aetna",
    status: "active",
    type: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/v3-ActCode", code: "HMO" }] },
    subscriber: { reference: "Patient/pat-003" },
    beneficiary: { reference: "Patient/pat-003" },
    payor: [{ reference: "Organization/org-aetna", display: "Aetna Health Plans" }],
    class: [{ type: { coding: [{ system: "http://terminology.hl7.org/CodeSystem/coverage-class", code: "plan" }] }, value: "HMO Select" }],
  },
};

// ─── Scenarios ──────────────────────────────────────────────────────────────
const SCENARIOS = [
  {
    id: "home-o2",
    title: "Home Oxygen Therapy",
    description: "Ordering home oxygen equipment (HCPCS E0424) for a 67-year-old Medicare patient with COPD. This is one of the most common CRD use cases — DME orders that require prior authorization and specific documentation.",
    hook: "order-sign",
    patientId: "pat-001",
    coverageId: "cov-medicare",
    orderType: "DeviceRequest",
    order: {
      resourceType: "DeviceRequest",
      id: "devreq-001",
      status: "draft",
      intent: "order",
      codeCodeableConcept: {
        coding: [{ system: "https://bluebutton.cms.gov/resources/codesystem/hcpcs", code: "E0424", display: "Stationary compressed gas oxygen system, rental" }],
        text: "Home Oxygen Therapy - Stationary Compressed Gas System",
      },
      subject: { reference: "Patient/pat-001" },
      requester: { reference: "Practitioner/pract-001" },
      insurance: [{ reference: "Coverage/cov-medicare" }],
      reasonCode: [{ coding: [{ system: "http://hl7.org/fhir/sid/icd-10-cm", code: "J44.1", display: "Chronic obstructive pulmonary disease with acute exacerbation" }] }],
    },
    tags: ["DME", "Prior Auth", "Medicare"],
  },
  {
    id: "mri-lumbar",
    title: "Lumbar MRI",
    description: "Ordering an MRI of the lumbar spine (CPT 72148) for an 80-year-old patient with chronic low back pain. Advanced imaging often triggers CRD requirements for clinical appropriateness documentation.",
    hook: "order-select",
    patientId: "pat-002",
    coverageId: "cov-bcbs",
    orderType: "ServiceRequest",
    order: {
      resourceType: "ServiceRequest",
      id: "servreq-001",
      status: "draft",
      intent: "order",
      code: {
        coding: [{ system: "http://www.ama-assn.org/go/cpt", code: "72148", display: "MRI lumbar spine without contrast" }],
        text: "MRI Lumbar Spine without Contrast",
      },
      subject: { reference: "Patient/pat-002" },
      requester: { reference: "Practitioner/pract-001" },
      insurance: [{ reference: "Coverage/cov-bcbs" }],
      reasonCode: [{ coding: [{ system: "http://hl7.org/fhir/sid/icd-10-cm", code: "M54.5", display: "Low back pain" }] }],
    },
    tags: ["Imaging", "Appropriateness", "Commercial"],
  },
  {
    id: "specialty-rx",
    title: "Specialty Medication (Humira)",
    description: "Prescribing adalimumab (Humira) for a 35-year-old patient with rheumatoid arthritis. Specialty medications frequently require step therapy documentation, prior authorization, and may trigger formulary alternative suggestions.",
    hook: "order-sign",
    patientId: "pat-003",
    coverageId: "cov-aetna",
    orderType: "MedicationRequest",
    order: {
      resourceType: "MedicationRequest",
      id: "medreq-001",
      status: "draft",
      intent: "order",
      medicationCodeableConcept: {
        coding: [{ system: "http://www.nlm.nih.gov/research/umls/rxnorm", code: "352056", display: "adalimumab 40 MG/0.8 ML Injection" }],
        text: "Humira (adalimumab) 40mg subcutaneous injection",
      },
      subject: { reference: "Patient/pat-003" },
      requester: { reference: "Practitioner/pract-001" },
      insurance: [{ reference: "Coverage/cov-aetna" }],
      reasonCode: [{ coding: [{ system: "http://hl7.org/fhir/sid/icd-10-cm", code: "M05.79", display: "Rheumatoid arthritis with rheumatoid factor, multiple sites" }] }],
      dosageInstruction: [{ text: "40mg subcutaneously every other week", timing: { repeat: { frequency: 1, period: 2, periodUnit: "wk" } } }],
    },
    tags: ["Pharmacy", "Step Therapy", "HMO"],
  },
];

// ─── Mock CDS Responses ─────────────────────────────────────────────────────
const MOCK_RESPONSES = {
  "home-o2": {
    cards: [
      {
        uuid: uuid(),
        summary: "Prior Authorization Required for Home Oxygen (E0424)",
        detail: "Home oxygen therapy (E0424) requires prior authorization for Medicare Part B beneficiaries. Documentation must include: qualifying arterial blood gas or pulse oximetry results, physician certification of medical necessity, and a completed Certificate of Medical Necessity (CMN) form CMS-484.",
        indicator: "warning",
        source: { label: "CMS Medicare Coverage Database", url: "https://www.cms.gov/medicare-coverage-database", icon: "https://www.cms.gov/favicon.ico" },
        suggestions: [
          { label: "Launch Documentation Templates (DTR)", uuid: uuid(), actions: [{ type: "create", description: "Launch DTR to complete CMN form CMS-484" }] },
        ],
        links: [
          { label: "View Coverage Policy", url: "https://www.cms.gov/medicare-coverage-database/view/lcd.aspx?lcdid=33797", type: "absolute" },
          { label: "Launch Prior Auth Form", url: "https://example.org/smart-app/dtr-launch", type: "smart" },
        ],
      },
      {
        uuid: uuid(),
        summary: "Clinical Documentation Requirements",
        detail: "For Home Oxygen Therapy, the following clinical documentation is required:\n• Arterial blood gas (ABG) or oximetry test results performed within 30 days\n• Patient must have qualifying oxygen saturation ≤88% at rest, or ≤88% during exercise, or during sleep\n• Face-to-face encounter documentation\n• Detailed written order (DWO)",
        indicator: "info",
        source: { label: "Payer Requirements Engine" },
      },
    ],
  },
  "mri-lumbar": {
    cards: [
      {
        uuid: uuid(),
        summary: "Appropriateness Score: May Need Additional Documentation",
        detail: "Based on the American College of Radiology Appropriateness Criteria, MRI lumbar spine for low back pain (M54.5) without red flag symptoms has a rating of 'May Be Appropriate'. Consider documenting: duration of symptoms (>6 weeks of conservative treatment), neurological deficits, or red flag symptoms to support medical necessity.",
        indicator: "warning",
        source: { label: "ACR Appropriateness Criteria", url: "https://acsearch.acr.org/list" },
        suggestions: [
          { label: "Add clinical indication details", uuid: uuid(), actions: [{ type: "update", description: "Update ServiceRequest with additional clinical context" }] },
        ],
      },
      {
        uuid: uuid(),
        summary: "Lower-Cost Alternative Available",
        detail: "A lumbar X-ray (CPT 72100) may be a clinically appropriate first-step imaging study at lower cost. If the X-ray results are inconclusive, MRI can be ordered as a follow-up with streamlined approval.",
        indicator: "info",
        source: { label: "Blue Cross Blue Shield of Texas — Imaging Policy" },
        suggestions: [
          {
            label: "Order lumbar X-ray instead",
            uuid: uuid(),
            actions: [{ type: "create", description: "Create ServiceRequest for CPT 72100 (Lumbar X-ray)", resource: { resourceType: "ServiceRequest", code: { coding: [{ system: "http://www.ama-assn.org/go/cpt", code: "72100", display: "X-ray lumbar spine, 2-3 views" }] } } }],
          },
        ],
      },
    ],
  },
  "specialty-rx": {
    cards: [
      {
        uuid: uuid(),
        summary: "Step Therapy Requirement — Prior DMARD Trial Required",
        detail: "Aetna HMO requires documentation of an adequate trial of at least one conventional DMARD (e.g., methotrexate for ≥3 months) before approving adalimumab (Humira). If the patient has already completed step therapy, submit documentation through the Prior Authorization portal.",
        indicator: "critical",
        source: { label: "Aetna Clinical Policy Bulletin #0314" },
        links: [
          { label: "View Step Therapy Criteria", url: "https://example.org/aetna/policy/0314", type: "absolute" },
          { label: "Submit Prior Auth", url: "https://example.org/smart-app/prior-auth", type: "smart" },
        ],
      },
      {
        uuid: uuid(),
        summary: "Formulary Alternative: Biosimilar Available",
        detail: "Hadlima (adalimumab-bwwd) is a lower-cost biosimilar to Humira on the Aetna HMO preferred formulary. Tier 3 copay vs Tier 5 for Humira. Switching to the biosimilar may reduce prior authorization requirements.",
        indicator: "info",
        source: { label: "Aetna Formulary — 2025" },
        suggestions: [
          {
            label: "Switch to biosimilar (Hadlima)",
            uuid: uuid(),
            actions: [{ type: "create", description: "Create MedicationRequest for adalimumab-bwwd (Hadlima)", resource: { resourceType: "MedicationRequest", medicationCodeableConcept: { coding: [{ system: "http://www.nlm.nih.gov/research/umls/rxnorm", code: "2183129", display: "adalimumab-bwwd 40 MG/0.8 ML Injection" }] } } }],
          },
        ],
      },
    ],
  },
};

// ─── Hook descriptions ──────────────────────────────────────────────────────
const HOOKS_INFO = {
  "order-select": { label: "order-select", desc: "Fired when a clinician selects an order (e.g., picks a medication or service from a list). Allows early feedback before the order is finalized." },
  "order-sign": { label: "order-sign", desc: "Fired when a clinician is ready to sign/authorize an order. This is the last chance for the payer to surface requirements before the order is submitted." },
  "order-dispatch": { label: "order-dispatch", desc: "Fired when determining which performer should fulfill an order — e.g., selecting a lab or imaging center." },
  "appointment-book": { label: "appointment-book", desc: "Fired when booking an appointment. Allows payers to indicate if the service requires prior auth before the appointment." },
  "encounter-start": { label: "encounter-start", desc: "Fired at the start of an encounter. Can surface relevant coverage info and documentation needs for the visit." },
  "encounter-discharge": { label: "encounter-discharge", desc: "Fired at discharge. Can identify post-acute care coverage requirements." },
};

// ─── Build CDS Hooks request ────────────────────────────────────────────────
function buildCDSRequest(scenario) {
  const patient = PATIENTS.find(p => p.id === scenario.patientId);
  const coverage = COVERAGES[scenario.coverageId];
  const practitioner = PRACTITIONERS["pract-001"];

  const hookInstance = uuid();

  const context = {};
  if (scenario.hook === "order-select" || scenario.hook === "order-sign") {
    context.userId = `Practitioner/${practitioner.id}`;
    context.patientId = patient.id;
    context.draftOrders = {
      resourceType: "Bundle",
      type: "collection",
      entry: [{ resource: scenario.order }],
    };
    if (scenario.hook === "order-select") {
      context.selections = [`${scenario.orderType}/${scenario.order.id}`];
    }
  }

  const prefetch = {
    patient: patient.resource,
    coverage: coverage,
    practitioner: practitioner,
  };

  // Add order to prefetch keyed by type
  const orderKey = scenario.orderType.charAt(0).toLowerCase() + scenario.orderType.slice(1);
  prefetch[orderKey] = scenario.order;

  return {
    hookInstance,
    hook: scenario.hook,
    fhirServer: "http://example.org/fhir",
    context,
    prefetch,
  };
}

// ─── Styles ─────────────────────────────────────────────────────────────────
const COLORS = {
  bg: "#0B1120",
  surface: "#111827",
  surfaceAlt: "#1A2332",
  border: "#1E2D3D",
  borderLight: "#2A3A4A",
  accent: "#10B981",
  accentDim: "rgba(16,185,129,0.12)",
  accentHover: "#34D399",
  warning: "#F59E0B",
  warningDim: "rgba(245,158,11,0.12)",
  critical: "#EF4444",
  criticalDim: "rgba(239,68,68,0.12)",
  info: "#3B82F6",
  infoDim: "rgba(59,130,246,0.12)",
  text: "#E5E7EB",
  textMuted: "#9CA3AF",
  textDim: "#6B7280",
  white: "#FFFFFF",
};

// ─── Components ─────────────────────────────────────────────────────────────

function Badge({ children, color = COLORS.accent, bg }) {
  return (
    <span style={{
      display: "inline-block", padding: "2px 10px", borderRadius: 999,
      fontSize: 11, fontWeight: 600, letterSpacing: "0.03em",
      color: color, background: bg || `${color}18`,
      border: `1px solid ${color}30`,
    }}>{children}</span>
  );
}

function IndicatorBadge({ indicator }) {
  const map = {
    info: { color: COLORS.info, bg: COLORS.infoDim, label: "INFO" },
    warning: { color: COLORS.warning, bg: COLORS.warningDim, label: "WARNING" },
    critical: { color: COLORS.critical, bg: COLORS.criticalDim, label: "CRITICAL" },
  };
  const m = map[indicator] || map.info;
  return <Badge color={m.color} bg={m.bg}>{m.label}</Badge>;
}

function Card({ children, style, onClick, hoverable }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: COLORS.surface,
        border: `1px solid ${hovered && hoverable ? COLORS.accent : COLORS.border}`,
        borderRadius: 12, padding: 24,
        transition: "border-color 0.2s, box-shadow 0.2s",
        boxShadow: hovered && hoverable ? `0 0 0 1px ${COLORS.accent}40` : "none",
        cursor: hoverable ? "pointer" : "default",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function JsonViewer({ data, title, maxHeight = 400 }) {
  const [expanded, setExpanded] = useState(false);
  const json = JSON.stringify(data, null, 2);
  return (
    <div style={{ marginTop: 12 }}>
      <button onClick={() => setExpanded(!expanded)} style={{
        background: "none", border: `1px solid ${COLORS.borderLight}`, color: COLORS.textMuted,
        padding: "6px 14px", borderRadius: 8, cursor: "pointer", fontSize: 12, fontFamily: "inherit",
        display: "flex", alignItems: "center", gap: 6,
      }}>
        <span style={{ transform: expanded ? "rotate(90deg)" : "rotate(0)", transition: "transform 0.2s", display: "inline-block" }}>▶</span>
        {title || "View JSON"}
        <span style={{ color: COLORS.textDim, marginLeft: 4 }}>{json.split("\n").length} lines</span>
      </button>
      {expanded && (
        <pre style={{
          marginTop: 8, padding: 16, borderRadius: 8, background: COLORS.bg,
          border: `1px solid ${COLORS.border}`, overflow: "auto", maxHeight,
          fontSize: 12, lineHeight: 1.6, color: COLORS.accent,
          fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
        }}>{json}</pre>
      )}
    </div>
  );
}

function Tooltip({ text, children }) {
  const [show, setShow] = useState(false);
  return (
    <span style={{ position: "relative", display: "inline-flex", alignItems: "center" }}
      onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      <span style={{
        marginLeft: 4, width: 16, height: 16, borderRadius: 999,
        background: COLORS.accentDim, color: COLORS.accent,
        fontSize: 10, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center",
        cursor: "help",
      }}>?</span>
      {show && (
        <div style={{
          position: "absolute", bottom: "calc(100% + 8px)", left: "50%", transform: "translateX(-50%)",
          background: COLORS.surfaceAlt, border: `1px solid ${COLORS.borderLight}`,
          borderRadius: 8, padding: "10px 14px", fontSize: 12, color: COLORS.text,
          width: 280, zIndex: 100, lineHeight: 1.5, boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
          pointerEvents: "none",
        }}>{text}</div>
      )}
    </span>
  );
}

// ─── Workflow Diagram ───────────────────────────────────────────────────────
function WorkflowDiagram({ activeStep }) {
  const steps = [
    { key: "ehr", label: "EHR System", sub: "Clinician places order", icon: "🏥" },
    { key: "hook", label: "CDS Hook Fired", sub: "order-select / order-sign", icon: "🔗" },
    { key: "cds", label: "CRD Server (Payer)", sub: "Evaluates coverage rules", icon: "🏛️" },
    { key: "cards", label: "Response Cards", sub: "Guidance returned to EHR", icon: "📋" },
  ];
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 0, justifyContent: "center", flexWrap: "wrap", margin: "20px 0" }}>
      {steps.map((s, i) => (
        <div key={s.key} style={{ display: "flex", alignItems: "center" }}>
          <div style={{
            display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
            padding: "16px 20px", borderRadius: 12, minWidth: 140,
            background: activeStep === s.key ? COLORS.accentDim : COLORS.surfaceAlt,
            border: `1px solid ${activeStep === s.key ? COLORS.accent : COLORS.border}`,
            transition: "all 0.3s",
          }}>
            <span style={{ fontSize: 28 }}>{s.icon}</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: activeStep === s.key ? COLORS.accent : COLORS.text }}>{s.label}</span>
            <span style={{ fontSize: 11, color: COLORS.textDim, textAlign: "center" }}>{s.sub}</span>
          </div>
          {i < steps.length - 1 && (
            <div style={{ padding: "0 8px", color: COLORS.textDim, fontSize: 18, flexShrink: 0 }}>→</div>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── CDS Card display ──────────────────────────────────────────────────────
function CDSCard({ card }) {
  const borderColor = card.indicator === "critical" ? COLORS.critical : card.indicator === "warning" ? COLORS.warning : COLORS.info;
  return (
    <div style={{
      background: COLORS.surfaceAlt, borderRadius: 10,
      border: `1px solid ${COLORS.border}`, borderLeft: `4px solid ${borderColor}`,
      padding: 20, marginBottom: 14,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
        <IndicatorBadge indicator={card.indicator} />
        <span style={{ fontSize: 15, fontWeight: 600, color: COLORS.white, flex: 1 }}>{card.summary}</span>
      </div>
      {card.source && (
        <div style={{ fontSize: 11, color: COLORS.textDim, marginBottom: 10 }}>
          Source: {card.source.url ? <a href={card.source.url} target="_blank" rel="noopener noreferrer" style={{ color: COLORS.accent, textDecoration: "none" }}>{card.source.label}</a> : card.source.label}
        </div>
      )}
      <p style={{ fontSize: 13, lineHeight: 1.7, color: COLORS.text, margin: 0, whiteSpace: "pre-line" }}>{card.detail}</p>
      {card.suggestions?.length > 0 && (
        <div style={{ marginTop: 14, display: "flex", flexWrap: "wrap", gap: 8 }}>
          {card.suggestions.map((s, i) => (
            <button key={i} style={{
              background: COLORS.accentDim, color: COLORS.accent,
              border: `1px solid ${COLORS.accent}40`, borderRadius: 8,
              padding: "6px 14px", fontSize: 12, fontWeight: 500, cursor: "pointer",
              fontFamily: "inherit",
            }}>{s.label}</button>
          ))}
        </div>
      )}
      {card.links?.length > 0 && (
        <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 8 }}>
          {card.links.map((l, i) => (
            <a key={i} href={l.url} target="_blank" rel="noopener noreferrer" style={{
              fontSize: 12, color: COLORS.info, textDecoration: "none",
              display: "flex", alignItems: "center", gap: 4,
            }}>
              {l.type === "smart" ? "🚀" : "🔗"} {l.label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main App ───────────────────────────────────────────────────────────────
export default function CRDDemoClient() {
  const [view, setView] = useState("overview"); // overview | scenarios | results
  const [selectedScenario, setSelectedScenario] = useState(null);
  const [cdsEndpoint, setCdsEndpoint] = useState("https://crd.davinci.hl7.org/cds-services");
  const [discoveryResult, setDiscoveryResult] = useState(null);
  const [hookRequest, setHookRequest] = useState(null);
  const [hookResponse, setHookResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [useMock, setUseMock] = useState(true);
  const [activeWorkflowStep, setActiveWorkflowStep] = useState("ehr");

  const runDiscovery = async () => {
    setLoading(true);
    setError(null);
    setDiscoveryResult(null);
    try {
      const resp = await fetch(cdsEndpoint, {
        headers: { Accept: "application/json" },
      });
      if (!resp.ok) throw new Error(`Discovery failed: ${resp.status}`);
      const data = await resp.json();
      setDiscoveryResult(data);
    } catch (e) {
      setError(`Discovery request failed: ${e.message}. This may be a CORS issue — try enabling Demo Mode or using a CORS proxy.`);
    }
    setLoading(false);
  };

  const runHook = async (scenario) => {
    const request = buildCDSRequest(scenario);
    setHookRequest(request);
    setHookResponse(null);
    setError(null);
    setActiveWorkflowStep("hook");

    if (useMock) {
      // Simulate network delay for realism
      setLoading(true);
      await new Promise(r => setTimeout(r, 900));
      setActiveWorkflowStep("cds");
      await new Promise(r => setTimeout(r, 700));
      setHookResponse(MOCK_RESPONSES[scenario.id]);
      setActiveWorkflowStep("cards");
      setLoading(false);
      setView("results");
      return;
    }

    setLoading(true);
    try {
      setActiveWorkflowStep("cds");
      const serviceId = scenario.hook;
      const resp = await fetch(`${cdsEndpoint}/${serviceId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(request),
      });
      if (!resp.ok) throw new Error(`Hook call failed: ${resp.status}`);
      const data = await resp.json();
      setHookResponse(data);
      setActiveWorkflowStep("cards");
    } catch (e) {
      setError(`Hook request failed: ${e.message}. If CORS is blocking, switch to Demo Mode.`);
      setActiveWorkflowStep("ehr");
    }
    setLoading(false);
    setView("results");
  };

  const resetToScenarios = () => {
    setView("scenarios");
    setHookResponse(null);
    setHookRequest(null);
    setError(null);
    setActiveWorkflowStep("ehr");
  };

  return (
    <div style={{
      minHeight: "100vh", background: COLORS.bg, color: COLORS.text,
      fontFamily: "'DM Sans', 'Segoe UI', system-ui, sans-serif",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Sora:wght@600;700;800&display=swap" rel="stylesheet" />

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <header style={{
        borderBottom: `1px solid ${COLORS.border}`,
        padding: "16px 32px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        position: "sticky", top: 0, background: `${COLORS.bg}F0`, zIndex: 50,
        backdropFilter: "blur(12px)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: `linear-gradient(135deg, ${COLORS.accent}, #059669)`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18, fontWeight: 700, color: COLORS.bg,
          }}>⚕</div>
          <div>
            <div style={{ fontFamily: "'Sora', sans-serif", fontSize: 18, fontWeight: 700, color: COLORS.white, letterSpacing: "-0.02em" }}>
              CRD Demo Client
            </div>
            <div style={{ fontSize: 11, color: COLORS.textDim, marginTop: 1 }}>
              Da Vinci Coverage Requirements Discovery — Educational Tool
            </div>
          </div>
        </div>
        <nav style={{ display: "flex", gap: 4 }}>
          {[
            { key: "overview", label: "How CRD Works" },
            { key: "scenarios", label: "Run Scenarios" },
            ...(hookResponse ? [{ key: "results", label: "Results" }] : []),
          ].map(t => (
            <button key={t.key} onClick={() => setView(t.key)} style={{
              background: view === t.key ? COLORS.accentDim : "transparent",
              color: view === t.key ? COLORS.accent : COLORS.textMuted,
              border: "none", padding: "8px 16px", borderRadius: 8,
              fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit",
              transition: "all 0.2s",
            }}>{t.label}</button>
          ))}
        </nav>
      </header>

      <main style={{ maxWidth: 960, margin: "0 auto", padding: "32px 24px" }}>

        {/* ── OVERVIEW VIEW ──────────────────────────────────────────────── */}
        {view === "overview" && (
          <div>
            <div style={{ textAlign: "center", marginBottom: 40 }}>
              <h1 style={{
                fontFamily: "'Sora', sans-serif", fontSize: 36, fontWeight: 800,
                color: COLORS.white, letterSpacing: "-0.03em", margin: "0 0 12px",
                lineHeight: 1.2,
              }}>
                What is Coverage Requirements Discovery?
              </h1>
              <p style={{ fontSize: 16, color: COLORS.textMuted, maxWidth: 640, margin: "0 auto", lineHeight: 1.7 }}>
                CRD enables real-time, automated communication between EHR systems and payers during the clinical workflow, surfacing coverage requirements, documentation needs, and prior authorization information at the point of care.
              </p>
            </div>

            <WorkflowDiagram activeStep="ehr" />

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 32 }}>
              <Card>
                <h3 style={{ color: COLORS.accent, fontSize: 14, fontWeight: 600, margin: "0 0 8px", letterSpacing: "0.04em", textTransform: "uppercase" }}>The Problem</h3>
                <p style={{ fontSize: 14, lineHeight: 1.7, color: COLORS.text, margin: 0 }}>
                  Today, providers often don't learn about coverage requirements until after an order is placed — leading to claim denials, treatment delays, and manual phone/fax workflows. Prior auth alone costs the U.S. healthcare system an estimated $35B annually in administrative burden.
                </p>
              </Card>
              <Card>
                <h3 style={{ color: COLORS.accent, fontSize: 14, fontWeight: 600, margin: "0 0 8px", letterSpacing: "0.04em", textTransform: "uppercase" }}>The CRD Solution</h3>
                <p style={{ fontSize: 14, lineHeight: 1.7, color: COLORS.text, margin: 0 }}>
                  CRD uses the CDS Hooks standard to fire automated requests to the payer's system when clinicians place orders. The payer responds in real-time with coverage info, documentation requirements, alternative suggestions, and links to complete prior auth — all within the EHR workflow.
                </p>
              </Card>
            </div>

            <Card style={{ marginTop: 16 }}>
              <h3 style={{ color: COLORS.accent, fontSize: 14, fontWeight: 600, margin: "0 0 12px", letterSpacing: "0.04em", textTransform: "uppercase" }}>Key Standards & Specifications</h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                {[
                  { label: "CDS Hooks", desc: "The messaging protocol. Defines when and how the EHR calls the payer's service (hooks like order-select, order-sign)." },
                  { label: "FHIR R4", desc: "The data format. Patient, Coverage, and order resources are sent as FHIR bundles in the CDS Hooks request prefetch." },
                  { label: "Da Vinci CRD IG", desc: "The implementation guide. Specifies which hooks to support, what data to include, and how payers should respond." },
                ].map(s => (
                  <div key={s.label} style={{ padding: 16, background: COLORS.bg, borderRadius: 8, border: `1px solid ${COLORS.border}` }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: COLORS.white, marginBottom: 6 }}>{s.label}</div>
                    <div style={{ fontSize: 12, color: COLORS.textMuted, lineHeight: 1.6 }}>{s.desc}</div>
                  </div>
                ))}
              </div>
            </Card>

            <Card style={{ marginTop: 16 }}>
              <h3 style={{ color: COLORS.accent, fontSize: 14, fontWeight: 600, margin: "0 0 12px", letterSpacing: "0.04em", textTransform: "uppercase" }}>Supported CDS Hooks in CRD</h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {Object.entries(HOOKS_INFO).map(([key, h]) => (
                  <div key={key} style={{ padding: 12, background: COLORS.bg, borderRadius: 8, border: `1px solid ${COLORS.border}` }}>
                    <code style={{ fontSize: 12, color: COLORS.accent, fontFamily: "'JetBrains Mono', monospace" }}>{h.label}</code>
                    <div style={{ fontSize: 12, color: COLORS.textMuted, marginTop: 4, lineHeight: 1.5 }}>{h.desc}</div>
                  </div>
                ))}
              </div>
            </Card>

            <div style={{ textAlign: "center", marginTop: 32 }}>
              <button onClick={() => setView("scenarios")} style={{
                background: `linear-gradient(135deg, ${COLORS.accent}, #059669)`,
                color: COLORS.bg, border: "none", padding: "14px 36px", borderRadius: 10,
                fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
                letterSpacing: "0.01em",
              }}>
                Try the Demo Scenarios →
              </button>
            </div>
          </div>
        )}

        {/* ── SCENARIOS VIEW ─────────────────────────────────────────────── */}
        {view === "scenarios" && (
          <div>
            <h2 style={{ fontFamily: "'Sora', sans-serif", fontSize: 26, fontWeight: 700, color: COLORS.white, margin: "0 0 8px", letterSpacing: "-0.02em" }}>
              Demo Scenarios
            </h2>
            <p style={{ color: COLORS.textMuted, fontSize: 14, marginBottom: 24 }}>
              Select a clinical scenario to see how CRD works. Each scenario uses pre-built (spoofed) FHIR patient data and constructs a valid CDS Hooks request.
            </p>

            {/* Endpoint config */}
            <Card style={{ marginBottom: 24 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <Tooltip text="The CDS Services endpoint is the payer's discovery URL. The client first queries this endpoint to learn what hooks the server supports, then calls individual hook endpoints.">
                  <span style={{ fontSize: 14, fontWeight: 600, color: COLORS.white }}>CDS Service Endpoint</span>
                </Tooltip>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <label style={{ fontSize: 12, color: COLORS.textMuted, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                    <input type="checkbox" checked={useMock} onChange={e => setUseMock(e.target.checked)}
                      style={{ accentColor: COLORS.accent }} />
                    Demo Mode (mock responses)
                  </label>
                  <Tooltip text="Demo Mode returns realistic mock CDS responses without hitting a live server. Disable this to send real HTTP requests — note that CORS may block browser requests to many CRD servers. For production testing, you'd use a backend proxy.">
                    <span />
                  </Tooltip>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  value={cdsEndpoint}
                  onChange={e => setCdsEndpoint(e.target.value)}
                  placeholder="https://crd-server.example.org/cds-services"
                  style={{
                    flex: 1, background: COLORS.bg, border: `1px solid ${COLORS.borderLight}`,
                    borderRadius: 8, padding: "10px 14px", color: COLORS.text, fontSize: 13,
                    fontFamily: "'JetBrains Mono', monospace", outline: "none",
                  }}
                />
                <button onClick={runDiscovery} disabled={loading || useMock} style={{
                  background: useMock ? COLORS.surfaceAlt : COLORS.accentDim,
                  color: useMock ? COLORS.textDim : COLORS.accent,
                  border: `1px solid ${useMock ? COLORS.border : COLORS.accent}40`,
                  padding: "10px 18px", borderRadius: 8, fontSize: 13, fontWeight: 500,
                  cursor: useMock ? "not-allowed" : "pointer", fontFamily: "inherit",
                  opacity: useMock ? 0.5 : 1,
                }}>
                  Discover Services
                </button>
              </div>
              {useMock && (
                <div style={{ marginTop: 10, padding: "10px 14px", background: COLORS.accentDim, borderRadius: 8, border: `1px solid ${COLORS.accent}30` }}>
                  <span style={{ fontSize: 12, color: COLORS.accent }}>
                    ℹ Demo Mode is active — requests will return realistic mock CDS Hooks responses without network calls. Perfect for learning how CRD works.
                  </span>
                </div>
              )}
              {discoveryResult && <JsonViewer data={discoveryResult} title="Discovery Response" />}
            </Card>

            {/* Scenario cards */}
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {SCENARIOS.map(sc => {
                const patient = PATIENTS.find(p => p.id === sc.patientId);
                const isSelected = selectedScenario?.id === sc.id;
                return (
                  <Card key={sc.id} hoverable onClick={() => setSelectedScenario(isSelected ? null : sc)}
                    style={{ borderColor: isSelected ? COLORS.accent : COLORS.border }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                          <span style={{ fontSize: 18, fontWeight: 700, color: COLORS.white }}>{sc.title}</span>
                          <Badge color={COLORS.info}>{HOOKS_INFO[sc.hook]?.label}</Badge>
                          {sc.tags.map(t => <Badge key={t}>{t}</Badge>)}
                        </div>
                        <p style={{ fontSize: 13, color: COLORS.textMuted, lineHeight: 1.7, margin: "0 0 12px" }}>
                          {sc.description}
                        </p>
                        <div style={{ display: "flex", gap: 24, fontSize: 12, color: COLORS.textDim }}>
                          <span>👤 {patient.label}</span>
                          <span>📋 {sc.orderType}</span>
                          <span>🏷️ {sc.order.codeCodeableConcept?.coding?.[0]?.code || sc.order.code?.coding?.[0]?.code || sc.order.medicationCodeableConcept?.coding?.[0]?.code}</span>
                        </div>
                      </div>
                    </div>

                    {isSelected && (
                      <div style={{ marginTop: 16, borderTop: `1px solid ${COLORS.border}`, paddingTop: 16 }}>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
                          <div style={{ padding: 12, background: COLORS.bg, borderRadius: 8, border: `1px solid ${COLORS.border}` }}>
                            <div style={{ fontSize: 11, color: COLORS.textDim, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>Patient</div>
                            <div style={{ fontSize: 13, color: COLORS.text }}>{patient.resource.name[0].given.join(" ")} {patient.resource.name[0].family}</div>
                            <div style={{ fontSize: 11, color: COLORS.textDim }}>{patient.resource.gender}, DOB: {patient.resource.birthDate}</div>
                          </div>
                          <div style={{ padding: 12, background: COLORS.bg, borderRadius: 8, border: `1px solid ${COLORS.border}` }}>
                            <div style={{ fontSize: 11, color: COLORS.textDim, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>Coverage</div>
                            <div style={{ fontSize: 13, color: COLORS.text }}>{COVERAGES[sc.coverageId].payor[0].display}</div>
                            <div style={{ fontSize: 11, color: COLORS.textDim }}>{COVERAGES[sc.coverageId].class?.[0]?.value}</div>
                          </div>
                          <div style={{ padding: 12, background: COLORS.bg, borderRadius: 8, border: `1px solid ${COLORS.border}` }}>
                            <div style={{ fontSize: 11, color: COLORS.textDim, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.05em" }}>Order</div>
                            <div style={{ fontSize: 13, color: COLORS.text }}>{sc.order.codeCodeableConcept?.text || sc.order.code?.text || sc.order.medicationCodeableConcept?.text}</div>
                            <div style={{ fontSize: 11, color: COLORS.textDim }}>{sc.orderType}</div>
                          </div>
                        </div>

                        <JsonViewer data={buildCDSRequest(sc)} title="Preview CDS Hooks Request Payload" />

                        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
                          <button onClick={(e) => { e.stopPropagation(); runHook(sc); }} disabled={loading}
                            style={{
                              background: `linear-gradient(135deg, ${COLORS.accent}, #059669)`,
                              color: COLORS.bg, border: "none", padding: "12px 28px", borderRadius: 10,
                              fontSize: 14, fontWeight: 600, cursor: loading ? "wait" : "pointer", fontFamily: "inherit",
                            }}>
                            {loading ? "Sending..." : `🚀 Fire ${sc.hook} Hook`}
                          </button>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* ── RESULTS VIEW ───────────────────────────────────────────────── */}
        {view === "results" && (
          <div>
            <button onClick={resetToScenarios} style={{
              background: "none", border: "none", color: COLORS.accent,
              fontSize: 13, cursor: "pointer", marginBottom: 16, padding: 0,
              fontFamily: "inherit", display: "flex", alignItems: "center", gap: 6,
            }}>
              ← Back to Scenarios
            </button>

            <h2 style={{ fontFamily: "'Sora', sans-serif", fontSize: 26, fontWeight: 700, color: COLORS.white, margin: "0 0 8px", letterSpacing: "-0.02em" }}>
              CRD Response — {selectedScenario?.title}
            </h2>
            <p style={{ color: COLORS.textMuted, fontSize: 14, marginBottom: 20 }}>
              Below is the CDS Hooks workflow and the response cards returned by the {useMock ? "simulated" : "live"} CRD server.
            </p>

            <WorkflowDiagram activeStep={activeWorkflowStep} />

            {error && (
              <div style={{
                padding: 16, borderRadius: 10, background: COLORS.criticalDim,
                border: `1px solid ${COLORS.critical}40`, marginTop: 16,
              }}>
                <span style={{ fontSize: 13, color: COLORS.critical }}>{error}</span>
              </div>
            )}

            {loading && (
              <div style={{ textAlign: "center", padding: 40 }}>
                <div style={{
                  display: "inline-block", width: 32, height: 32, border: `3px solid ${COLORS.border}`,
                  borderTopColor: COLORS.accent, borderRadius: "50%",
                  animation: "spin 0.8s linear infinite",
                }} />
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                <div style={{ color: COLORS.textMuted, fontSize: 13, marginTop: 12 }}>
                  {activeWorkflowStep === "hook" ? "Sending CDS Hooks request..." : "Payer evaluating coverage rules..."}
                </div>
              </div>
            )}

            {hookResponse && !loading && (
              <div style={{ marginTop: 20 }}>
                {/* Educational callout */}
                <Card style={{ marginBottom: 20, borderColor: `${COLORS.accent}40` }}>
                  <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                    <span style={{ fontSize: 20 }}>💡</span>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: COLORS.accent, marginBottom: 4 }}>Understanding Response Cards</div>
                      <div style={{ fontSize: 13, color: COLORS.textMuted, lineHeight: 1.7 }}>
                        Each card below represents a piece of decision support from the payer. In a production EHR, these would appear inline in the ordering workflow. Cards have an <strong style={{ color: COLORS.text }}>indicator</strong> (info/warning/critical) showing urgency, <strong style={{ color: COLORS.text }}>suggestions</strong> the EHR can auto-apply (like switching medications), and <strong style={{ color: COLORS.text }}>SMART app links</strong> to launch external apps (like prior auth forms) directly from the EHR.
                      </div>
                    </div>
                  </div>
                </Card>

                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 600, color: COLORS.white, margin: 0 }}>
                    {hookResponse.cards?.length || 0} Card{hookResponse.cards?.length !== 1 ? "s" : ""} Returned
                  </h3>
                  {useMock && <Badge color={COLORS.warning} bg={COLORS.warningDim}>SIMULATED</Badge>}
                </div>

                {hookResponse.cards?.map((card, i) => <CDSCard key={card.uuid || i} card={card} />)}

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 20 }}>
                  <div>
                    <h4 style={{ fontSize: 13, fontWeight: 600, color: COLORS.textMuted, margin: "0 0 8px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      Request Sent
                    </h4>
                    <JsonViewer data={hookRequest} title="Full CDS Hooks Request JSON" maxHeight={500} />
                  </div>
                  <div>
                    <h4 style={{ fontSize: 13, fontWeight: 600, color: COLORS.textMuted, margin: "0 0 8px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      Response Received
                    </h4>
                    <JsonViewer data={hookResponse} title="Full CDS Hooks Response JSON" maxHeight={500} />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer style={{
        borderTop: `1px solid ${COLORS.border}`, padding: "20px 32px",
        textAlign: "center", marginTop: 60,
      }}>
        <div style={{ fontSize: 12, color: COLORS.textDim, lineHeight: 1.7 }}>
          <strong style={{ color: COLORS.textMuted }}>CRD Demo Client</strong> — Educational tool for EHR developers
          <br />
          Built to demonstrate the <a href="https://hl7.org/fhir/us/davinci-crd/" target="_blank" rel="noopener noreferrer" style={{ color: COLORS.accent, textDecoration: "none" }}>Da Vinci CRD Implementation Guide</a> using <a href="https://cds-hooks.org/" target="_blank" rel="noopener noreferrer" style={{ color: COLORS.accent, textDecoration: "none" }}>CDS Hooks</a> and <a href="https://hl7.org/fhir/R4/" target="_blank" rel="noopener noreferrer" style={{ color: COLORS.accent, textDecoration: "none" }}>FHIR R4</a>
          <br />
          <span style={{ color: COLORS.textDim }}>Patient data is synthetic. Not for clinical use.</span>
        </div>
      </footer>
    </div>
  );
}
