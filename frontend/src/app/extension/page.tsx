"use client";

import { useEffect, useState } from "react";
import { Chrome, CheckCircle2, Sparkles, RefreshCw } from "lucide-react";
import { api, API_BASE_URL } from "@/lib/api";

export default function ExtensionPage() {
  const [payload, setPayload] = useState<Record<string, unknown> | null>(null);
  const [question, setQuestion] = useState("Why are you excited about this engineering role?");
  const [answer, setAnswer] = useState("");
  const [answering, setAnswering] = useState(false);

  const loadPayload = () => {
    api
      .getAutofillPayload()
      .then(setPayload)
      .catch(() => setPayload(null));
  };

  useEffect(() => {
    loadPayload();
  }, []);

  const testAnswer = async () => {
    if (!question.trim()) return;
    setAnswering(true);
    try {
      const res = await api.answerQuestion({ question });
      setAnswer(`[${res.ai_mode}] ${res.answer}`);
    } finally {
      setAnswering(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Chrome Extension (Manifest V3)
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Auto-fill job applications across Greenhouse, Lever, Workday, Ashby, and custom forms directly from your ApplyOS Profile Vault.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
              <Chrome className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Load Extension in Chrome</h2>
              <p className="text-xs text-slate-500">Unpacked developer setup (30 seconds)</p>
            </div>
          </div>

          <ol className="space-y-3 text-sm text-slate-700 list-decimal pl-5">
            <li>
              Open <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">chrome://extensions</code> in Google Chrome.
            </li>
            <li>
              Toggle <strong>Developer mode</strong> ON in the top-right corner.
            </li>
            <li>
              Click <strong>Load unpacked</strong> and select the{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">applyos/extension</code> folder.
            </li>
            <li>
              Open the ApplyOS extension popup, verify the API URL is{" "}
              <code className="rounded bg-blue-50 text-blue-700 px-1.5 py-0.5 text-xs">
                {API_BASE_URL}
              </code>
              , and click <strong>Sync Profile</strong>.
            </li>
          </ol>

          <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-800">
              <CheckCircle2 className="h-4 w-4" />
              Included Extension Capabilities
            </div>
            <ul className="text-xs text-blue-700 space-y-1 pl-5 list-disc">
              <li>Smart field matching for inputs, textareas, and React-controlled ATS forms</li>
              <li>Instant Vault Q&amp;A matching for sponsorship, work auth, salary, and notice period</li>
              <li>AI answer generator inside the popup for open-ended screening questions</li>
              <li>One-click &ldquo;Save Job to ApplyOS&rdquo; directly from any career page</li>
            </ul>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Test AI Form Question Answerer</h2>
              <p className="text-xs text-slate-500">
                Preview the exact response the extension receives from `/api/ai/answer-question`
              </p>
            </div>
          </div>

          <textarea
            rows={3}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
          />

          <button
            type="button"
            onClick={testAnswer}
            disabled={answering}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {answering ? "Generating..." : "Test Answer"}
          </button>

          {answer && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-800">
              {answer}
            </div>
          )}
        </div>
      </div>

      {/* Live Payload Preview */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Live Extension Auto-Fill Payload</h2>
            <p className="text-xs text-slate-500">
              Served from <code className="text-blue-600">/api/extension/autofill-payload</code>
            </p>
          </div>
          <button
            type="button"
            onClick={loadPayload}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
        <pre className="max-h-80 overflow-auto rounded-xl bg-slate-900 p-4 text-xs text-blue-100">
          {payload ? JSON.stringify(payload, null, 2) : "Backend offline or unavailable."}
        </pre>
      </div>
    </div>
  );
}
