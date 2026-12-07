// AUTO-GENERATED from extracted/screens/dacct.html (static remainder, not yet API-backed).
// See DAcctScreen.tsx for the live KPI row + "Accounts work" inbox card this supplements.
const HTML = "<div style=\"display:flex;flex-direction:column;gap:12px\"><div class=\"tabs deptabs\" style=\"padding:0 10px;flex-wrap:wrap;overflow:visible\"><div class=\"tab\" data-go=\"sbu\">Business head</div><div class=\"tab\" data-go=\"depts\">All departments</div><span class=\"famlbl\">Corporate</span><div class=\"tab on\" data-go=\"dacct\"><span class=\"pip\" style=\"background:#1565C0;margin-right:7px\"></span>Accounts</div><div class=\"tab\" data-go=\"dadmin\"><span class=\"pip\" style=\"background:#1B3C8F;margin-right:7px\"></span>HR &amp; Admin</div><div class=\"tab\" data-go=\"dit\"><span class=\"pip\" style=\"background:#E8412B;margin-right:7px\"></span>IT &amp; systems</div><span class=\"famhint\">other groups are one click away under All departments</span></div>";

export default function DAcctDeptTabs() {
  return <div suppressHydrationWarning dangerouslySetInnerHTML={{ __html: HTML }} />;
}
