// AUTO-GENERATED from the legacy AppleGlobalcare-CRM.html — do not hand-edit.
const DOCWRAP_INNER = "\n  <div id=\"docbar\">\n    <span id=\"doc-title\">Document</span>\n    <span class=\"btn sm pri\" id=\"doc-print\">Print or save as PDF</span>\n    <span class=\"btn sm\" id=\"doc-close\">Close</span>\n  </div>\n  <div id=\"docsheet\"></div>\n";

export default function ModalsContent() {
  return (
    <>
      <div id="toast" />
      <div id="docwrap" hidden suppressHydrationWarning dangerouslySetInnerHTML={{ __html: DOCWRAP_INNER }} />
    </>
  );
}
