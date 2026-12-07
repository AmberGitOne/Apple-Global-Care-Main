// AUTO-GENERATED from the legacy AppleGlobalcare-CRM.html — do not hand-edit.
const INNER_HTML = "<span class=\"flabel\">Case CA-2026-0418 &middot; Den R.</span><span class=\"fstep\" data-go=\"tickets\" data-k=\"tickets\">1 Enquiry</span><span class=\"fstep\" data-go=\"cases\" data-k=\"cases\">2 Case</span><span class=\"fstep\" data-go=\"sourcing\" data-k=\"sourcing\">3 Source</span><span class=\"fstep\" data-go=\"quotes\" data-k=\"quotes\">4 Quote</span><span class=\"fstep\" data-go=\"rx\" data-k=\"rx\">5 Prescription</span><span class=\"fstep\" data-go=\"finance\" data-k=\"finance\">6 Payment</span><span class=\"fstep\" data-go=\"qa\" data-k=\"qa\">7 QA release</span><span class=\"fstep\" data-go=\"wh\" data-k=\"wh\">8 Pack</span><span class=\"fstep\" data-go=\"cold\" data-k=\"cold\">9 Ship</span><span class=\"fstep\" data-go=\"docs\" data-k=\"docs\">10 Deliver & file</span><span class=\"fhint\">click a step, or use the blue buttons on each screen</span>";

export default function FlowBarContent() {
  return <div className="flowbar" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: INNER_HTML }} />;
}
