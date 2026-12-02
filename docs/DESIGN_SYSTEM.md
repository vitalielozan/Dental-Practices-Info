# DentaFinder design system

The application uses React, Tailwind CSS and daisyUI. `frontend/src/index.css` defines brand tokens and two themes. Native controls supply semantics and keyboard behavior. JSX components group shared patterns around their purpose. [Stylesheet](../frontend/src/index.css)

## Tokens

| Group | Definition |
| --- | --- |
| Palette | Navy `#18323B`, brand teal `#087E80`, interactive teal `#076F72`, soft teal `#DCEDEA`, surface `#F8FAFC`, white `#FFFFFF` |
| Light theme | Muted text `#4B6269`, control boundary `#70878B`, focus `#076F72`, error `#9C2637`, success `#16604A` |
| Dark theme | Canvas `#10232B`, panel `#172B33`, text `#EDF7F6`, muted text `#B7CECE`, action `#8BE0D5`, focus `#91E5DA` |
| Typography | System UI stack, 14 px labels and secondary controls, 16 px body, 17–20 px lead, 26–41 px section heading, 34–58 px page heading, 38–70 px hero |
| Spacing | 8, 16, 24 and 32 px base steps, 44–80 px fluid section spacing, 16–40 px gutters |
| Corners and depth | 12 px controls, 20 px cards, 20–32 px major panels, subtle shadow with an elevated card hover state |
| Width | 80 rem site container, 48 rem reading column |
| Breakpoints | daisyUI and Tailwind responsive utilities plus layout changes at 35, 48 and 64 rem. Single-column cards below 35 rem and stacked split layouts below 48 rem |
| Motion | 160 ms hover transitions. Reduced-motion mode suppresses visual movement and transitions |
| Focus and targets | 3 px visible outline with 3 px offset on focusable controls. Main interactive targets are at least 44 px high |

## Component patterns

| Pattern | Implementation |
| --- | --- |
| Buttons and links | daisyUI `btn`, `btn-primary`, `btn-outline`, `btn-error` and branded icon buttons, with actual links for destinations |
| Forms and selectors | `CustomInput`, `CustomSelect`, `SearchBar`, and `df-field`. The real label stays visible and password reveal preserves the same field |
| Cards and badges | `df-panel`, `PraxisCard`, `badge` with text from practice records. Review information is read via the existing comments API |
| Feedback | `Feedback` supplies live status for information and success, and alerts for errors. Search results announce counts and offer retry or filter reset as appropriate |
| Dialogs | Native `Dialog` for hours and named native cookie dialog. Account dialogs use Headless UI, explicit titles, and accessible close buttons |
| Loading and empty | `Loader`, card skeletons with reserved image space, localized empty results and actions |
| Pagination | Numbered page context and explicit previous/next buttons. Keyboard focus returns to the results region after moving pages |
| Structure | `SectionHeading`, `MainLayout`, `AuthLayout`, `Brand`, `Header`, `LanguageSwitcher` and `Footer` |
| Favorites | `FavoriteButton` exposes pressed and pending states. The list reads favorites once for the signed-in patient and updates them through the existing API |
| Dashboards | `DashboardLayout`, `DashboardPage`, `DashboardPanel`, `DashboardMetrics`, `DashboardEmpty` and `ResourceState` |
| Appointment rows | Semantic lists with responsive grid rows, text status badges, date filters and shared `ConfirmAction` |
| Account and practice forms | `AccountDialog`, `ProfileAvatar` and `PracticeForm` reuse labeled controls and the existing feedback patterns |

Use outline or neutral actions for secondary tasks, a clear disabled state while a mutation is in progress, and explicit success and error messages. Text and shape accompany status colors. Form labels, filter names, and disclosure states stay accessible at mobile widths. Dates shown on the site use the selected language and the appointment workflow retains Europe/Berlin time. Data entered by practices is displayed as supplied, with localized rendering of known hour and default type values.

The authenticated sidebar collapses to a disclosure on narrow screens. Appointment rows reflow into stacked groups, keeping available actions in the reading and keyboard order. [Dashboard architecture](DASHBOARD_ARCHITECTURE.md)
