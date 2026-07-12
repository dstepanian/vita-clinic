"use client";

import { useState } from "react";

type Template = {
  id: string;
  name: string;
  specialty: string | null;
  complaint: string | null;
  examination: string | null;
  diagnosis: string | null;
  icdCode: string | null;
  treatment: string | null;
};

type Icd = { code: string; name: string };

/**
 * Complaint / examination / diagnosis / treatment fields with
 * visit-template quick-fill and ICD-10 autocomplete.
 */
export function ClinicalFields({
  templates,
  icdCodes,
}: {
  templates: Template[];
  icdCodes: Icd[];
}) {
  const [complaint, setComplaint] = useState("");
  const [examination, setExamination] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [icdCode, setIcdCode] = useState("");
  const [treatment, setTreatment] = useState("");
  const [icdOpen, setIcdOpen] = useState(false);

  const applyTemplate = (id: string) => {
    const t = templates.find((x) => x.id === id);
    if (!t) return;
    setComplaint(t.complaint ?? "");
    setExamination(t.examination ?? "");
    setDiagnosis(t.diagnosis ?? "");
    setIcdCode(t.icdCode ?? "");
    setTreatment(t.treatment ?? "");
  };

  const q = diagnosis.trim().toLowerCase();
  const icdMatches =
    q.length >= 2
      ? icdCodes
          .filter(
            (c) =>
              c.name.toLowerCase().includes(q) ||
              c.code.toLowerCase().startsWith(q)
          )
          .slice(0, 8)
      : [];

  return (
    <>
      {templates.length > 0 && (
        <div>
          <label htmlFor="template">Ձևանմուշ</label>
          <select
            id="template"
            defaultValue=""
            onChange={(e) => {
              applyTemplate(e.target.value);
              e.target.value = "";
            }}
            className="w-full"
          >
            <option value="">Կիրառել ձևանմուշ…</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
                {t.specialty ? ` (${t.specialty})` : ""}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label htmlFor="complaint">Գանգատներ</label>
        <textarea
          id="complaint"
          name="complaint"
          rows={2}
          value={complaint}
          onChange={(e) => setComplaint(e.target.value)}
          className="w-full"
        />
      </div>
      <div>
        <label htmlFor="examination">Օբյեկտիվ զննում</label>
        <textarea
          id="examination"
          name="examination"
          rows={3}
          value={examination}
          onChange={(e) => setExamination(e.target.value)}
          className="w-full"
        />
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        <div className="md:col-span-2 relative">
          <label htmlFor="diagnosis">Ախտորոշում</label>
          <input
            id="diagnosis"
            name="diagnosis"
            value={diagnosis}
            autoComplete="off"
            onChange={(e) => {
              setDiagnosis(e.target.value);
              setIcdOpen(true);
            }}
            onBlur={() => setTimeout(() => setIcdOpen(false), 150)}
            className="w-full"
          />
          {icdOpen && icdMatches.length > 0 && (
            <ul className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
              {icdMatches.map((c) => (
                <li key={c.code}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setDiagnosis(c.name);
                      setIcdCode(c.code);
                      setIcdOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-sky-50"
                  >
                    <span className="font-mono text-xs text-sky-700 mr-2">
                      {c.code}
                    </span>
                    <span className="text-slate-800">{c.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <label htmlFor="icdCode">ՀՄԴ-10 կոդ</label>
          <input
            id="icdCode"
            name="icdCode"
            value={icdCode}
            onChange={(e) => setIcdCode(e.target.value)}
            placeholder="օր.՝ J06.9"
            className="w-full"
          />
        </div>
      </div>
      <div>
        <label htmlFor="treatment">Բուժում / նշանակումներ</label>
        <textarea
          id="treatment"
          name="treatment"
          rows={3}
          value={treatment}
          onChange={(e) => setTreatment(e.target.value)}
          className="w-full"
        />
      </div>
    </>
  );
}
