// Mounts every one of the 77 legacy CRM screens as a <section class="screen" data-screen="...">
// element, exactly like the original single HTML file. The legacy router (installLegacyRouter)
// toggles the `hidden` attribute on these to switch "pages" without unmounting React state,
// which is what lets all of the original vanilla-JS DOM logic keep working untouched.
//
// Screens being progressively migrated off localStorage onto the real API (see
// frontend/src/lib/api/README.md) render a real React component here instead of the
// static dangerouslySetInnerHTML markup. The <section data-screen="..."> wrapper,
// `hidden` toggling, and nav/flowbar/URL sync are all still driven by the legacy
// router exactly as before — only the *content* of that one screen is now live.
import { SCREEN_KEYS, SCREEN_HTML, type ScreenKey } from "@/lib/screens-data";
import InboxScreen from "@/components/screens/inbox/InboxScreen";
import TicketsScreen from "@/components/screens/tickets/TicketsScreen";
import AdminScreen from "@/components/screens/admin/AdminScreen";
import EmployeesScreen from "@/components/screens/employees/EmployeesScreen";
import AccountsScreen from "@/components/screens/accounts/AccountsScreen";
import DSalesScreen from "@/components/screens/dsales/DSalesScreen";
import DAcctScreen from "@/components/screens/dacct/DAcctScreen";
import PurchasingScreen from "@/components/screens/purchasing/PurchasingScreen";
import FinanceScreen from "@/components/screens/finance/FinanceScreen";
import QuotesScreen from "@/components/screens/quotes/QuotesScreen";

const LIVE_SCREENS: Partial<Record<ScreenKey, React.ComponentType>> = {
  inbox: InboxScreen,
  tickets: TicketsScreen,
  admin: AdminScreen,
  employees: EmployeesScreen,
  accounts: AccountsScreen,
  dsales: DSalesScreen,
  dacct: DAcctScreen,
  purchasing: PurchasingScreen,
  finance: FinanceScreen,
  quotes: QuotesScreen,
};

export default function ScreensHost() {
  return (
    <>
      {SCREEN_KEYS.map((key: ScreenKey) => {
        const LiveScreen = LIVE_SCREENS[key];
        // IMPORTANT: for the still-static screens, dangerouslySetInnerHTML must
        // stay directly on the <section> itself (not on a wrapper div inside
        // it). Every screen's own exported markup already starts with its own
        // single wrapping <div style="display:flex;flex-direction:column;...">,
        // so .screen's direct child is that div — crm.css relies on exactly
        // this relationship (e.g. `.screen > div > .row:has(.kpi){...}`).
        // Adding any extra wrapper here would silently break that selector
        // (and others like it) for all 76 untouched screens.
        if (!LiveScreen) {
          return (
            <section
              key={key}
              className="screen"
              data-screen={key}
              hidden
              suppressHydrationWarning
              dangerouslySetInnerHTML={{ __html: SCREEN_HTML[key] }}
            />
          );
        }
        // Live (API-backed) screens render their own component as the
        // section's only child — no dangerouslySetInnerHTML, so no conflict
        // with the `.screen > div` selectors above as long as the component's
        // own root element plays the same role as the legacy wrapping div.
        return (
          <section key={key} className="screen" data-screen={key} hidden>
            <LiveScreen />
          </section>
        );
      })}
    </>
  );
}
