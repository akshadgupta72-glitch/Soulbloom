import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Filter,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageCircle,
  Phone,
  RefreshCw,
  Save,
  Search,
  Send,
  Sparkles,
  TrendingUp,
  UserRound,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import {
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  clearCrmSession,
  type CrmActivity,
  type CrmDashboard,
  type CrmLead,
  type CrmLeadDetail,
  type CrmPriority,
  type CrmSession,
  type CrmStatus,
  getCrmSession,
  loadCrmDashboard,
  loadCrmLead,
  runCrmAction,
  signInToCrm,
} from "../../lib/crmApi";

const staffEmail = "soulbloom02@gmail.com";

const statusLabels: Record<CrmStatus, string> = {
  new: "New lead",
  contacted: "Contacted",
  meeting_confirmed: "Meeting confirmed",
  consulted: "Consulted",
  lost: "Closed",
};

const priorityLabels: Record<CrmPriority, string> = {
  low: "Low",
  normal: "Normal",
  high: "High",
  urgent: "Urgent",
};

function formatMoney(amountMinor: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amountMinor / 100);
}

function formatDate(value: string | null, withTime = false) {
  if (!value) return "Not set";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime
      ? {
          hour: "numeric",
          minute: "2-digit",
        }
      : {}),
  }).format(new Date(value));
}

function formatRelativeDate(value: string) {
  const days = Math.round(
    (new Date().setHours(0, 0, 0, 0) -
      new Date(value).setHours(0, 0, 0, 0)) /
      86_400_000,
  );
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return formatDate(value);
}

function toLocalDateTimeInput(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

function inputDateTimeToIso(value: string) {
  return value ? new Date(`${value}:00+05:30`).toISOString() : null;
}

function phoneForLink(phone: string | null) {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name;
}

function StatusBadge({ status }: { status: CrmStatus }) {
  return (
    <span className={`crm-status crm-status--${status}`}>
      <i aria-hidden="true" />
      {statusLabels[status]}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: CrmPriority }) {
  return (
    <span className={`crm-priority crm-priority--${priority}`}>
      {priorityLabels[priority]}
    </span>
  );
}

function CrmLogin({ onSignedIn }: { onSignedIn: (session: CrmSession) => void }) {
  const [digits, setDigits] = useState(["", "", "", ""]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  const updateDigit = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    setDigits((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? digit : item)),
    );
    setError("");
    if (digit && index < 3) inputs.current[index + 1]?.focus();
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    index: number,
  ) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
    if (event.key === "ArrowLeft" && index > 0) {
      inputs.current[index - 1]?.focus();
    }
    if (event.key === "ArrowRight" && index < 3) {
      inputs.current[index + 1]?.focus();
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const pin = digits.join("");
    if (pin.length !== 4) {
      setError("Enter all four PIN digits.");
      inputs.current[digits.findIndex((digit) => !digit)]?.focus();
      return;
    }
    setBusy(true);
    setError("");
    try {
      const session = await signInToCrm(staffEmail, pin);
      onSignedIn(session);
    } catch (nextError) {
      setError(
        nextError instanceof Error
          ? nextError.message
          : "The CRM could not sign you in.",
      );
      setDigits(["", "", "", ""]);
      inputs.current[0]?.focus();
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="crm-login">
      <section className="crm-login__brand" aria-label="SoulBloom CRM">
        <a href="/" className="crm-login__wordmark" aria-label="SoulBloom home">
          <img src="/assets/soulbloom-wordmark.png" alt="SoulBloom by Dr. Ankita" />
        </a>
        <div className="crm-login__brand-copy">
          <p className="crm-kicker">Private staff workspace</p>
          <h1>Every conversation, thoughtfully cared for.</h1>
          <p>
            A focused space for Dr. Ankita to follow each enquiry from first
            contact to consultation.
          </p>
        </div>
        <div className="crm-login__trust">
          <span>
            <Check size={15} aria-hidden="true" />
            Secure access
          </span>
          <span>
            <Check size={15} aria-hidden="true" />
            Live lead data
          </span>
          <span>
            <Check size={15} aria-hidden="true" />
            Private notes
          </span>
        </div>
      </section>

      <section className="crm-login__panel">
        <form className="crm-pin-card" onSubmit={submit}>
          <div className="crm-pin-card__icon" aria-hidden="true">
            <Sparkles size={23} />
          </div>
          <p className="crm-kicker">SoulBloom CRM</p>
          <h2>Welcome, Dr. Ankita</h2>
          <p className="crm-pin-card__intro">
            Enter your four-digit PIN to open the customer workspace.
          </p>

          <label className="crm-login__email">
            Staff account
            <span>
              <Mail size={16} aria-hidden="true" />
              {staffEmail}
            </span>
          </label>

          <fieldset className="crm-pin-inputs">
            <legend>Four-digit PIN</legend>
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(element) => {
                  inputs.current[index] = element;
                }}
                type="password"
                inputMode="numeric"
                autoFocus={index === 0}
                autoComplete={index === 0 ? "current-password" : "off"}
                maxLength={1}
                value={digit}
                onChange={(event) => updateDigit(index, event.target.value)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                onPaste={(event) => {
                  const pasted = event.clipboardData
                    .getData("text")
                    .replace(/\D/g, "")
                    .slice(0, 4);
                  if (pasted.length === 4) {
                    event.preventDefault();
                    setDigits(pasted.split(""));
                    inputs.current[3]?.focus();
                  }
                }}
                aria-label={`PIN digit ${index + 1}`}
                disabled={busy}
              />
            ))}
          </fieldset>

          {error ? (
            <p className="crm-form-error" role="alert">
              {error}
            </p>
          ) : null}

          <button className="crm-primary-button" type="submit" disabled={busy}>
            {busy ? (
              <>
                <RefreshCw className="crm-spin" size={17} aria-hidden="true" />
                Opening CRM
              </>
            ) : (
              <>
                Open CRM
                <ArrowRight size={17} aria-hidden="true" />
              </>
            )}
          </button>
          <p className="crm-login__privacy">
            This workspace contains private customer information. Keep your PIN
            confidential.
          </p>
        </form>
      </section>
    </main>
  );
}

function CrmShell({
  children,
  active,
  onShowOverview,
  onShowCustomers,
  onLogout,
  profileName,
}: {
  children: React.ReactNode;
  active: "overview" | "customers";
  onShowOverview: () => void;
  onShowCustomers: () => void;
  onLogout: () => void;
  profileName: string;
}) {
  return (
    <div className="crm-shell">
      <aside className="crm-sidebar">
        <a className="crm-sidebar__brand" href="/" aria-label="SoulBloom website">
          <img src="/assets/soulbloom-wordmark.png" alt="SoulBloom by Dr. Ankita" />
        </a>
        <div className="crm-sidebar__workspace">
          <span>Staff workspace</span>
          <strong>Lead care CRM</strong>
        </div>
        <nav aria-label="CRM navigation">
          <button
            className={active === "overview" ? "is-active" : ""}
            type="button"
            onClick={onShowOverview}
          >
            <LayoutDashboard size={18} aria-hidden="true" />
            Overview
          </button>
          <button
            className={active === "customers" ? "is-active" : ""}
            type="button"
            onClick={onShowCustomers}
          >
            <Users size={18} aria-hidden="true" />
            Customers
          </button>
        </nav>
        <div className="crm-sidebar__help">
          <Sparkles size={18} aria-hidden="true" />
          <strong>Gentle follow-up</strong>
          <p>Respond to new enquiries within 24 hours whenever possible.</p>
        </div>
        <button className="crm-sidebar__logout" type="button" onClick={onLogout}>
          <LogOut size={17} aria-hidden="true" />
          Sign out
        </button>
      </aside>

      <div className="crm-workspace">
        <header className="crm-topbar">
          <div>
            <span className="crm-topbar__mobile-brand">SoulBloom CRM</span>
            <p>Private staff workspace</p>
          </div>
          <div className="crm-topbar__profile">
            <span aria-hidden="true">{initials(profileName)}</span>
            <div>
              <strong>{profileName}</strong>
              <small>Owner access</small>
            </div>
            <button type="button" onClick={onLogout} aria-label="Sign out">
              <LogOut size={17} aria-hidden="true" />
            </button>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}

function RevenueChart({
  series,
  totalRevenueMinor,
  currency,
}: {
  series: CrmDashboard["revenueSeries"];
  totalRevenueMinor: number;
  currency: string;
}) {
  const width = 760;
  const height = 260;
  const left = 54;
  const right = 20;
  const top = 24;
  const bottom = 42;
  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;
  const maximum = Math.max(...series.map((point) => point.revenueMinor), 150000);
  const points = series.map((point, index) => {
    const x =
      left + (index / Math.max(series.length - 1, 1)) * chartWidth;
    const y = top + chartHeight - (point.revenueMinor / maximum) * chartHeight;
    return { ...point, x, y };
  });
  const path = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
  const areaPath = points.length
    ? `${path} L ${points.at(-1)?.x} ${top + chartHeight} L ${left} ${
        top + chartHeight
      } Z`
    : "";
  const yTicks = [0, 0.5, 1].map((ratio) => ({
    y: top + chartHeight - ratio * chartHeight,
    value: maximum * ratio,
  }));
  const xTickIndexes = [0, 9, 19, 29].filter(
    (index) => index < series.length,
  );
  const formatAxisMoney = (amountMinor: number) => {
    const rupees = amountMinor / 100;
    if (rupees >= 1000) {
      return `₹${(rupees / 1000).toFixed(rupees % 1000 === 0 ? 0 : 1)}k`;
    }
    return `₹${Math.round(rupees)}`;
  };

  return (
    <article className="crm-panel crm-revenue">
      <div className="crm-panel__heading">
        <div>
          <p className="crm-kicker">Revenue</p>
          <h2>{formatMoney(totalRevenueMinor, currency)}</h2>
          <span>Recorded consultation revenue · last 30 days</span>
        </div>
        <div className="crm-revenue__trend">
          <TrendingUp size={17} aria-hidden="true" />
          Live from paid consultations
        </div>
      </div>
      <div className="crm-chart" aria-label="Revenue over the last 30 days">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-labelledby="crm-revenue-chart-title crm-revenue-chart-description"
        >
          <title id="crm-revenue-chart-title">Revenue by date</title>
          <desc id="crm-revenue-chart-description">
            Revenue in rupees on the vertical axis and dates over the last 30
            days on the horizontal axis.
          </desc>
          <defs>
            <linearGradient id="crmRevenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8179d9" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#8179d9" stopOpacity="0" />
            </linearGradient>
          </defs>
          {yTicks.map((tick) => (
            <g key={tick.y}>
              <line
                x1={left}
                x2={width - right}
                y1={tick.y}
                y2={tick.y}
                className="crm-chart__grid"
              />
              <text x={left - 10} y={tick.y + 4} textAnchor="end">
                {formatAxisMoney(tick.value)}
              </text>
            </g>
          ))}
          {xTickIndexes.map((index) => (
            <text
              key={series[index].date}
              x={points[index].x}
              y={height - 12}
              textAnchor={
                index === 0
                  ? "start"
                  : index === series.length - 1
                    ? "end"
                    : "middle"
              }
            >
              {new Intl.DateTimeFormat("en-IN", {
                day: "numeric",
                month: "short",
              }).format(new Date(`${series[index].date}T00:00:00`))}
            </text>
          ))}
          <path d={areaPath} fill="url(#crmRevenueFill)" />
          <path d={path} className="crm-chart__line" />
          {points
            .filter((point) => point.revenueMinor > 0)
            .map((point) => (
              <circle
                key={point.date}
                cx={point.x}
                cy={point.y}
                r="5"
                className="crm-chart__point"
              />
            ))}
        </svg>
        {totalRevenueMinor === 0 ? (
          <div className="crm-chart__empty">
            <WalletCards size={20} aria-hidden="true" />
            Revenue appears here when a consultation is marked paid.
          </div>
        ) : null}
      </div>
    </article>
  );
}

function CustomerFilters({
  search,
  onSearch,
  status,
  onStatus,
  priority,
  onPriority,
  service,
  onService,
  dateRange,
  onDateRange,
  services,
  onClear,
}: {
  search: string;
  onSearch: (value: string) => void;
  status: "all" | CrmStatus;
  onStatus: (value: "all" | CrmStatus) => void;
  priority: "all" | CrmPriority;
  onPriority: (value: "all" | CrmPriority) => void;
  service: string;
  onService: (value: string) => void;
  dateRange: string;
  onDateRange: (value: string) => void;
  services: string[];
  onClear: () => void;
}) {
  return (
    <div className="crm-filters">
      <div className="crm-search">
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Search name, phone, email or service"
          aria-label="Search customers"
        />
        {search ? (
          <button type="button" onClick={() => onSearch("")} aria-label="Clear search">
            <X size={16} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <label>
        <span>Status</span>
        <select
          value={status}
          onChange={(event) =>
            onStatus(event.target.value as "all" | CrmStatus)
          }
        >
          <option value="all">All statuses</option>
          <option value="new">New leads</option>
          <option value="contacted">Contacted</option>
          <option value="meeting_confirmed">Meeting confirmed</option>
          <option value="consulted">Consulted</option>
          <option value="lost">Closed</option>
        </select>
      </label>
      <label>
        <span>Priority</span>
        <select
          value={priority}
          onChange={(event) =>
            onPriority(event.target.value as "all" | CrmPriority)
          }
        >
          <option value="all">All priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="normal">Normal</option>
          <option value="low">Low</option>
        </select>
      </label>
      <label>
        <span>Service</span>
        <select value={service} onChange={(event) => onService(event.target.value)}>
          <option value="all">All services</option>
          {services.map((item) => (
            <option value={item} key={item}>
              {item}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Received</span>
        <select
          value={dateRange}
          onChange={(event) => onDateRange(event.target.value)}
        >
          <option value="all">Any time</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
        </select>
      </label>
      <button className="crm-filter-clear" type="button" onClick={onClear}>
        Clear filters
      </button>
    </div>
  );
}

function CustomerList({
  leads,
  onOpenCustomer,
  onContact,
  initialStatus = "all",
}: {
  leads: CrmLead[];
  onOpenCustomer: (leadId: string) => void;
  onContact: (lead: CrmLead, channel: "whatsapp" | "phone") => void;
  initialStatus?: "all" | CrmStatus;
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | CrmStatus>(initialStatus);
  const [priority, setPriority] = useState<"all" | CrmPriority>("all");
  const [service, setService] = useState("all");
  const [dateRange, setDateRange] = useState("all");

  useEffect(() => setStatus(initialStatus), [initialStatus]);

  const services = useMemo(
    () =>
      Array.from(
        new Set(
          leads
            .map((lead) => lead.serviceInterest || lead.issueCategory)
            .filter((value): value is string => Boolean(value)),
        ),
      ).sort(),
    [leads],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const now = Date.now();
    return leads.filter((lead) => {
      const text = [
        lead.customer.fullName,
        lead.customer.email,
        lead.customer.phone,
        lead.serviceInterest,
        lead.issueCategory,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      const withinRange =
        dateRange === "all" ||
        now - new Date(lead.createdAt).getTime() <=
          Number(dateRange) * 86_400_000;
      return (
        (!query || text.includes(query)) &&
        (status === "all" || lead.status === status) &&
        (priority === "all" || lead.priority === priority) &&
        (service === "all" ||
          lead.serviceInterest === service ||
          lead.issueCategory === service) &&
        withinRange
      );
    });
  }, [dateRange, leads, priority, search, service, status]);

  const clear = () => {
    setSearch("");
    setStatus("all");
    setPriority("all");
    setService("all");
    setDateRange("all");
  };

  return (
    <section className="crm-panel crm-customers" id="crm-customers">
      <div className="crm-customers__heading">
        <div>
          <p className="crm-kicker">Customer pipeline</p>
          <h2>Every enquiry in one clear view</h2>
          <span>
            {filtered.length} of {leads.length} customers
          </span>
        </div>
        <span className="crm-filter-label">
          <Filter size={16} aria-hidden="true" />
          Filter customer list
        </span>
      </div>

      <CustomerFilters
        search={search}
        onSearch={setSearch}
        status={status}
        onStatus={setStatus}
        priority={priority}
        onPriority={setPriority}
        service={service}
        onService={setService}
        dateRange={dateRange}
        onDateRange={setDateRange}
        services={services}
        onClear={clear}
      />

      <div className="crm-table-wrap">
        <table className="crm-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Status</th>
              <th>Interest</th>
              <th>Received</th>
              <th>Priority</th>
              <th>
                <span className="sr-only">Contact actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((lead) => (
              <tr key={lead.id}>
                <td>
                  <button
                    className="crm-customer-link"
                    type="button"
                    onClick={() => onOpenCustomer(lead.id)}
                  >
                    <span aria-hidden="true">
                      {initials(lead.customer.fullName)}
                    </span>
                    <span>
                      <strong>{lead.customer.fullName}</strong>
                      <small>{lead.customer.email}</small>
                    </span>
                  </button>
                </td>
                <td>
                  <StatusBadge status={lead.status} />
                </td>
                <td>
                  <strong className="crm-table__interest">
                    {lead.serviceInterest || lead.issueCategory || "General enquiry"}
                  </strong>
                  <small>
                    {lead.submissionType === "online_consultation"
                      ? "Online consultation"
                      : "Website enquiry"}
                  </small>
                </td>
                <td>
                  <strong>{formatRelativeDate(lead.createdAt)}</strong>
                  <small>{formatDate(lead.createdAt, true)}</small>
                </td>
                <td>
                  <PriorityBadge priority={lead.priority} />
                </td>
                <td>
                  <div className="crm-table__actions">
                    <button
                      type="button"
                      onClick={() => onContact(lead, "whatsapp")}
                      aria-label={`Message ${lead.customer.fullName} on WhatsApp`}
                      disabled={!lead.customer.phone}
                    >
                      <MessageCircle size={17} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onContact(lead, "phone")}
                      aria-label={`Call ${lead.customer.fullName}`}
                      disabled={!lead.customer.phone}
                    >
                      <Phone size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCustomer(lead.id)}
                      aria-label={`Open ${lead.customer.fullName}'s customer page`}
                    >
                      <ChevronRight size={17} aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 ? (
          <div className="crm-empty-state">
            <Search size={24} aria-hidden="true" />
            <h3>No customers match these filters</h3>
            <p>Try widening the date range or clearing one of the filters.</p>
            <button type="button" onClick={clear}>
              Clear all filters
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function CrmOverview({
  dashboard,
  onOpenCustomer,
  onContact,
  onShowCustomers,
}: {
  dashboard: CrmDashboard;
  onOpenCustomer: (leadId: string) => void;
  onContact: (lead: CrmLead, channel: "whatsapp" | "phone") => void;
  onShowCustomers: (status?: CrmStatus) => void;
}) {
  return (
    <main className="crm-main">
      <section className="crm-page-heading">
        <div>
          <p className="crm-kicker">Good day, Dr. Ankita</p>
          <h1>Your customer care overview</h1>
          <p>
            See who needs a response, which meetings are confirmed and how the
            consultation pipeline is growing.
          </p>
        </div>
        <button className="crm-secondary-button" type="button" onClick={() => onShowCustomers()}>
          View all customers
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </section>

      <section className="crm-stats" aria-label="CRM summary">
        <button type="button" onClick={() => onShowCustomers("new")}>
          <span className="crm-stat__icon crm-stat__icon--new">
            <UserRound size={20} aria-hidden="true" />
          </span>
          <span>
            <small>New leads</small>
            <strong>{dashboard.stats.newLeads}</strong>
            <em>Awaiting first response</em>
          </span>
          <ChevronRight size={17} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onShowCustomers("meeting_confirmed")}
        >
          <span className="crm-stat__icon crm-stat__icon--meeting">
            <CalendarDays size={20} aria-hidden="true" />
          </span>
          <span>
            <small>Meeting confirmed</small>
            <strong>{dashboard.stats.meetingsConfirmed}</strong>
            <em>Ready for consultation</em>
          </span>
          <ChevronRight size={17} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => onShowCustomers("consulted")}>
          <span className="crm-stat__icon crm-stat__icon--consulted">
            <Check size={20} aria-hidden="true" />
          </span>
          <span>
            <small>Consulted</small>
            <strong>{dashboard.stats.consulted}</strong>
            <em>Call completed</em>
          </span>
          <ChevronRight size={17} aria-hidden="true" />
        </button>
        <div className="crm-stat-card">
          <span className="crm-stat__icon crm-stat__icon--revenue">
            <CircleDollarSign size={20} aria-hidden="true" />
          </span>
          <span>
            <small>Total revenue</small>
            <strong>
              {formatMoney(
                dashboard.stats.totalRevenueMinor,
                dashboard.stats.currency,
              )}
            </strong>
            <em>Recorded paid consultations</em>
          </span>
        </div>
      </section>

      <section className="crm-overview-grid">
        <RevenueChart
          series={dashboard.revenueSeries}
          totalRevenueMinor={dashboard.stats.totalRevenueMinor}
          currency={dashboard.stats.currency}
        />
        <article className="crm-panel crm-meetings">
          <div className="crm-panel__heading">
            <div>
              <p className="crm-kicker">Schedule</p>
              <h2>Upcoming meetings</h2>
            </div>
            <CalendarDays size={20} aria-hidden="true" />
          </div>
          {dashboard.upcomingMeetings.length ? (
            <ul>
              {dashboard.upcomingMeetings.map((lead) => (
                <li key={lead.id}>
                  <button type="button" onClick={() => onOpenCustomer(lead.id)}>
                    <span className="crm-meeting__date">
                      <strong>
                        {new Intl.DateTimeFormat("en-IN", {
                          timeZone: "Asia/Kolkata",
                          day: "2-digit",
                        }).format(new Date(lead.appointment!.scheduledStart))}
                      </strong>
                      <small>
                        {new Intl.DateTimeFormat("en-IN", {
                          timeZone: "Asia/Kolkata",
                          month: "short",
                        }).format(new Date(lead.appointment!.scheduledStart))}
                      </small>
                    </span>
                    <span>
                      <strong>{lead.customer.fullName}</strong>
                      <small>
                        {formatDate(lead.appointment!.scheduledStart, true)}
                      </small>
                    </span>
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="crm-meetings__empty">
              <Clock3 size={23} aria-hidden="true" />
              <strong>No confirmed meetings yet</strong>
              <p>Confirmed consultations will appear here automatically.</p>
            </div>
          )}
        </article>
      </section>

      <CustomerList
        leads={dashboard.leads}
        onOpenCustomer={onOpenCustomer}
        onContact={onContact}
      />
    </main>
  );
}

function ActivityIcon({ type }: { type: string }) {
  if (type.includes("whatsapp")) return <MessageCircle size={15} />;
  if (type.includes("phone")) return <Phone size={15} />;
  if (type.includes("payment")) return <CircleDollarSign size={15} />;
  if (type.includes("appointment") || type.includes("status")) {
    return <CalendarDays size={15} />;
  }
  if (type.includes("note")) return <Sparkles size={15} />;
  return <Check size={15} />;
}

function CustomerPage({
  leadId,
  onBack,
  onLogout,
}: {
  leadId: string;
  onBack: () => void;
  onLogout: () => void;
}) {
  const [detail, setDetail] = useState<CrmLeadDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [saving, setSaving] = useState("");
  const [notice, setNotice] = useState("");
  const [status, setStatus] = useState<CrmStatus>("new");
  const [priority, setPriority] = useState<CrmPriority>("normal");
  const [followUp, setFollowUp] = useState("");
  const [meetingStart, setMeetingStart] = useState("");
  const [meetingUrl, setMeetingUrl] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");

  const hydrate = (lead: CrmLead) => {
    setStatus(lead.status);
    setPriority(lead.priority);
    setFollowUp(toLocalDateTimeInput(lead.nextFollowUpAt));
    setMeetingStart(toLocalDateTimeInput(lead.appointment?.scheduledStart ?? null));
    setMeetingUrl(lead.appointment?.meetingUrl ?? "");
  };

  const load = async () => {
    setLoading(true);
    setPageError("");
    try {
      const next = await loadCrmLead(leadId);
      setDetail(next);
      hydrate(next.lead);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Customer details could not load.";
      setPageError(message);
      if (message.toLowerCase().includes("sign in")) onLogout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [leadId]);

  const perform = async (
    action: string,
    values: Record<string, unknown>,
    successMessage: string,
  ) => {
    setSaving(action);
    setPageError("");
    setNotice("");
    try {
      const response = await runCrmAction(action, leadId, values);
      setDetail((current) =>
        current ? { ...current, lead: response.lead } : current,
      );
      hydrate(response.lead);
      setNotice(successMessage);
      const refreshed = await loadCrmLead(leadId);
      setDetail(refreshed);
      hydrate(refreshed.lead);
      return true;
    } catch (error) {
      setPageError(
        error instanceof Error ? error.message : "The update could not be saved.",
      );
      return false;
    } finally {
      setSaving("");
    }
  };

  if (loading) {
    return (
      <main className="crm-detail-page">
        <div className="crm-detail-loading">
          <RefreshCw className="crm-spin" size={24} aria-hidden="true" />
          <p>Loading customer details…</p>
        </div>
      </main>
    );
  }

  if (!detail) {
    return (
      <main className="crm-detail-page">
        <div className="crm-empty-state">
          <UserRound size={26} aria-hidden="true" />
          <h1>Customer record unavailable</h1>
          <p>{pageError || "This customer could not be found."}</p>
          <button type="button" onClick={onBack}>
            Return to customers
          </button>
        </div>
      </main>
    );
  }

  const { lead, activities, emails } = detail;
  const phone = phoneForLink(lead.customer.phone);
  const defaultDraft = `Hi ${firstName(lead.customer.fullName)}, this is Dr. Ankita from SoulBloom. Thank you for reaching out${lead.serviceInterest ? ` about ${lead.serviceInterest}` : ""}. I’ve received your request and would be glad to understand how I can support you. Please let me know a convenient time to speak. Warmly, Dr. Ankita`;

  const openWhatsApp = async () => {
    if (!phone || !message.trim()) return;
    window.open(
      `https://wa.me/${phone}?text=${encodeURIComponent(message.trim())}`,
      "_blank",
      "noopener,noreferrer",
    );
    await perform(
      "log_contact",
      { channel: "whatsapp" },
      "WhatsApp opened with your exact message ready to send.",
    );
  };

  const callCustomer = async () => {
    if (!lead.customer.phone) return;
    window.location.href = `tel:${lead.customer.phone}`;
    await perform(
      "log_contact",
      { channel: "phone" },
      "Phone call recorded in the activity timeline.",
    );
  };

  return (
    <main className="crm-detail-page">
      <header className="crm-detail-header">
        <button className="crm-back-button" type="button" onClick={onBack}>
          <ArrowLeft size={17} aria-hidden="true" />
          Back to customers
        </button>
        <div className="crm-detail-header__actions">
          <button
            className="crm-contact-button crm-contact-button--whatsapp"
            type="button"
            onClick={() => {
              setMessage(defaultDraft);
              document
                .getElementById("crm-message-composer")
                ?.scrollIntoView({ behavior: "smooth", block: "center" });
            }}
            disabled={!phone}
          >
            <MessageCircle size={17} aria-hidden="true" />
            WhatsApp
          </button>
          <button
            className="crm-contact-button"
            type="button"
            onClick={callCustomer}
            disabled={!lead.customer.phone}
          >
            <Phone size={16} aria-hidden="true" />
            Call
          </button>
        </div>
      </header>

      <section className="crm-customer-hero">
        <div className="crm-customer-avatar" aria-hidden="true">
          {initials(lead.customer.fullName)}
        </div>
        <div>
          <div className="crm-customer-hero__meta">
            <StatusBadge status={lead.status} />
            <PriorityBadge priority={lead.priority} />
          </div>
          <h1>{lead.customer.fullName}</h1>
          <p>
            Customer since {formatDate(lead.customer.firstSeenAt)} · Lead received{" "}
            {formatRelativeDate(lead.createdAt).toLowerCase()}
          </p>
        </div>
        <div className="crm-customer-hero__contact">
          <a href={`mailto:${lead.customer.email}`}>
            <Mail size={16} aria-hidden="true" />
            {lead.customer.email}
          </a>
          {lead.customer.phone ? (
            <a href={`tel:${lead.customer.phone}`}>
              <Phone size={16} aria-hidden="true" />
              {lead.customer.phone}
            </a>
          ) : (
            <span>
              <Phone size={16} aria-hidden="true" />
              No phone number
            </span>
          )}
        </div>
      </section>

      {pageError ? (
        <p className="crm-page-alert crm-page-alert--error" role="alert">
          {pageError}
        </p>
      ) : null}
      {notice ? (
        <p className="crm-page-alert" role="status">
          <Check size={16} aria-hidden="true" />
          {notice}
        </p>
      ) : null}

      <div className="crm-detail-grid">
        <div className="crm-detail-main">
          <section className="crm-panel crm-enquiry">
            <div className="crm-panel__heading">
              <div>
                <p className="crm-kicker">Original enquiry</p>
                <h2>What {firstName(lead.customer.fullName)} shared</h2>
              </div>
              <span>{formatDate(lead.createdAt, true)}</span>
            </div>
            <div className="crm-enquiry__summary">
              <div>
                <span>Interested in</span>
                <strong>
                  {lead.serviceInterest || lead.issueCategory || "General support"}
                </strong>
              </div>
              <div>
                <span>Preferred format</span>
                <strong>{lead.preferredFormat || "Not specified"}</strong>
              </div>
              <div>
                <span>Source</span>
                <strong>
                  {lead.submissionType === "online_consultation"
                    ? "Online consultation"
                    : "Website enquiry"}
                </strong>
              </div>
            </div>
            <blockquote>{lead.message}</blockquote>
            {lead.desiredOutcome ? (
              <div className="crm-enquiry__outcome">
                <span>What they hope to achieve</span>
                <p>{lead.desiredOutcome}</p>
              </div>
            ) : null}
          </section>

          <section className="crm-panel crm-message" id="crm-message-composer">
            <div className="crm-panel__heading">
              <div>
                <p className="crm-kicker">WhatsApp reply</p>
                <h2>Write a personal response</h2>
                <span>
                  The exact text below opens in WhatsApp, ready for you to send.
                </span>
              </div>
              <MessageCircle size={22} aria-hidden="true" />
            </div>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder={`Write a message to ${firstName(lead.customer.fullName)}…`}
              rows={7}
              maxLength={2000}
            />
            <div className="crm-message__footer">
              <span>{message.length}/2000</span>
              <div>
                <button
                  className="crm-draft-button"
                  type="button"
                  onClick={() => setMessage(defaultDraft)}
                >
                  <Sparkles size={16} aria-hidden="true" />
                  Create draft message
                </button>
                <button
                  className="crm-whatsapp-send"
                  type="button"
                  onClick={openWhatsApp}
                  disabled={!phone || !message.trim() || saving === "log_contact"}
                >
                  <Send size={16} aria-hidden="true" />
                  Send via WhatsApp
                </button>
              </div>
            </div>
          </section>

          <section className="crm-panel crm-timeline">
            <div className="crm-panel__heading">
              <div>
                <p className="crm-kicker">Customer history</p>
                <h2>Activity timeline</h2>
              </div>
              <span>{activities.length + emails.length} updates</span>
            </div>
            <ol>
              {activities.map((activity: CrmActivity) => (
                <li key={`activity-${activity.id}`}>
                  <span className="crm-timeline__icon" aria-hidden="true">
                    <ActivityIcon type={activity.activity_type} />
                  </span>
                  <div>
                    <strong>{activity.summary}</strong>
                    <p>
                      {activity.actor_label || "SoulBloom"} ·{" "}
                      {formatDate(activity.occurred_at, true)}
                    </p>
                  </div>
                </li>
              ))}
              {emails.map((email) => (
                <li key={`email-${email.id}`}>
                  <span className="crm-timeline__icon" aria-hidden="true">
                    <Mail size={15} />
                  </span>
                  <div>
                    <strong>{email.subject}</strong>
                    <p>
                      Email to {email.audience} ·{" "}
                      {formatDate(email.sent_at || email.created_at, true)} ·{" "}
                      {email.status}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <form
              className="crm-note-form"
              onSubmit={async (event) => {
                event.preventDefault();
                if (
                  await perform(
                    "add_note",
                    { note },
                    "Internal note saved.",
                  )
                ) {
                  setNote("");
                }
              }}
            >
              <label htmlFor="crm-internal-note">Add a private note</label>
              <textarea
                id="crm-internal-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Add context for the next follow-up…"
                rows={3}
              />
              <button type="submit" disabled={!note.trim() || saving === "add_note"}>
                <Save size={15} aria-hidden="true" />
                Save note
              </button>
            </form>
          </section>
        </div>

        <aside className="crm-detail-side">
          <section className="crm-panel crm-update-card">
            <div className="crm-panel__heading">
              <div>
                <p className="crm-kicker">Lead control</p>
                <h2>Update customer</h2>
              </div>
              <UserRound size={20} aria-hidden="true" />
            </div>
            <label>
              Customer status
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as CrmStatus)}
              >
                <option value="new">New lead</option>
                <option value="contacted">Contacted</option>
                <option value="meeting_confirmed">Meeting confirmed</option>
                <option value="consulted">Consulted</option>
                <option value="lost">Closed</option>
              </select>
            </label>
            {status === "meeting_confirmed" ? (
              <>
                <label>
                  Meeting date and time
                  <input
                    type="datetime-local"
                    value={meetingStart}
                    onChange={(event) => setMeetingStart(event.target.value)}
                  />
                  <small>India Standard Time</small>
                </label>
                <label>
                  Meeting link <span>optional</span>
                  <input
                    type="url"
                    value={meetingUrl}
                    onChange={(event) => setMeetingUrl(event.target.value)}
                    placeholder="Zoom or Google Meet link"
                  />
                </label>
              </>
            ) : null}
            <button
              className="crm-primary-button"
              type="button"
              onClick={() =>
                perform(
                  "update_status",
                  {
                    status,
                    meetingStart: inputDateTimeToIso(meetingStart),
                    meetingUrl,
                  },
                  "Customer status updated.",
                )
              }
              disabled={saving === "update_status"}
            >
              <Save size={16} aria-hidden="true" />
              Save status
            </button>
          </section>

          <section className="crm-panel crm-update-card">
            <div className="crm-panel__heading">
              <div>
                <p className="crm-kicker">Follow-up</p>
                <h2>Priority & reminder</h2>
              </div>
              <Clock3 size={20} aria-hidden="true" />
            </div>
            <label>
              Priority
              <select
                value={priority}
                onChange={(event) =>
                  setPriority(event.target.value as CrmPriority)
                }
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>
            <label>
              Next follow-up
              <input
                type="datetime-local"
                value={followUp}
                onChange={(event) => setFollowUp(event.target.value)}
              />
              <small>India Standard Time</small>
            </label>
            <button
              className="crm-secondary-button"
              type="button"
              onClick={() =>
                perform(
                  "update_lead",
                  {
                    priority,
                    nextFollowUpAt: inputDateTimeToIso(followUp),
                  },
                  "Follow-up details updated.",
                )
              }
              disabled={saving === "update_lead"}
            >
              <Save size={16} aria-hidden="true" />
              Save follow-up
            </button>
          </section>

          <section className="crm-panel crm-payment-card">
            <div className="crm-panel__heading">
              <div>
                <p className="crm-kicker">Consultation fee</p>
                <h2>
                  {formatMoney(
                    lead.appointment?.amountMinor ?? 150000,
                    lead.appointment?.currency ?? "INR",
                  )}
                </h2>
              </div>
              <WalletCards size={21} aria-hidden="true" />
            </div>
            <div className="crm-payment-card__status">
              <span>Payment status</span>
              <strong
                className={
                  lead.appointment?.paymentStatus === "paid" ? "is-paid" : ""
                }
              >
                {lead.appointment?.paymentStatus === "paid"
                  ? "Paid"
                  : "Not recorded"}
              </strong>
            </div>
            <p>
              Record offline payment now. Razorpay transactions can connect to
              the same revenue view later.
            </p>
            {lead.appointment?.paymentStatus !== "paid" ? (
              <button
                type="button"
                onClick={() =>
                  perform(
                    "record_payment",
                    {},
                    "Payment recorded and revenue updated.",
                  )
                }
                disabled={!lead.appointment || saving === "record_payment"}
              >
                <CircleDollarSign size={16} aria-hidden="true" />
                Mark fee as paid
              </button>
            ) : (
              <span className="crm-payment-card__paid">
                <Check size={15} aria-hidden="true" />
                Included in total revenue
              </span>
            )}
          </section>

          <section className="crm-panel crm-meeting-card">
            <p className="crm-kicker">Meeting details</p>
            <h2>
              {lead.appointment
                ? formatDate(lead.appointment.scheduledStart, true)
                : "No meeting set"}
            </h2>
            {lead.appointment ? (
              <>
                <span>
                  {lead.appointment.status === "confirmed"
                    ? "Confirmed consultation"
                    : statusLabels[lead.status]}
                </span>
                {lead.appointment.meetingUrl ? (
                  <a
                    href={lead.appointment.meetingUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open meeting link
                    <ArrowRight size={15} aria-hidden="true" />
                  </a>
                ) : null}
              </>
            ) : (
              <p>Set the status to “Meeting confirmed” to schedule a call.</p>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}

function CrmDashboardView({
  onOpenCustomer,
  onLogout,
}: {
  onOpenCustomer: (leadId: string) => void;
  onLogout: () => void;
}) {
  const [dashboard, setDashboard] = useState<CrmDashboard | null>(null);
  const [active, setActive] = useState<"overview" | "customers">("overview");
  const [initialStatus, setInitialStatus] = useState<"all" | CrmStatus>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      setDashboard(await loadCrmDashboard());
    } catch (nextError) {
      const message =
        nextError instanceof Error
          ? nextError.message
          : "The CRM dashboard could not load.";
      setError(message);
      if (message.toLowerCase().includes("sign in")) onLogout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const showCustomers = (status: "all" | CrmStatus = "all") => {
    setInitialStatus(status);
    setActive("customers");
    requestAnimationFrame(() =>
      document
        .getElementById("crm-customer-list-page")
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  const contact = async (
    lead: CrmLead,
    channel: "whatsapp" | "phone",
  ) => {
    if (!lead.customer.phone) return;
    void runCrmAction("log_contact", lead.id, { channel })
      .then(() => load())
      .catch(() => {
        // The call or WhatsApp action should still proceed if activity logging
        // is temporarily unavailable.
      });
    if (channel === "phone") {
      window.location.href = `tel:${lead.customer.phone}`;
      return;
    }
    const draft = `Hi ${firstName(lead.customer.fullName)}, this is Dr. Ankita from SoulBloom. Thank you for reaching out. I’ve received your request and would be glad to understand how I can support you.`;
    window.open(
      `https://wa.me/${phoneForLink(lead.customer.phone)}?text=${encodeURIComponent(draft)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const profileName = dashboard?.profile.displayName ?? "Dr. Ankita";

  return (
    <CrmShell
      active={active}
      onShowOverview={() => setActive("overview")}
      onShowCustomers={() => showCustomers()}
      onLogout={onLogout}
      profileName={profileName}
    >
      {loading ? (
        <main className="crm-main">
          <div className="crm-detail-loading">
            <RefreshCw className="crm-spin" size={24} aria-hidden="true" />
            <p>Preparing your customer workspace…</p>
          </div>
        </main>
      ) : error ? (
        <main className="crm-main">
          <div className="crm-empty-state">
            <RefreshCw size={25} aria-hidden="true" />
            <h1>The dashboard could not load</h1>
            <p>{error}</p>
            <button type="button" onClick={load}>
              Try again
            </button>
          </div>
        </main>
      ) : dashboard && active === "overview" ? (
        <CrmOverview
          dashboard={dashboard}
          onOpenCustomer={onOpenCustomer}
          onContact={contact}
          onShowCustomers={showCustomers}
        />
      ) : dashboard ? (
        <main className="crm-main" id="crm-customer-list-page">
          <section className="crm-page-heading">
            <div>
              <p className="crm-kicker">Customers</p>
              <h1>Your complete customer list</h1>
              <p>
                Filter the pipeline, open any customer and continue the
                conversation from one place.
              </p>
            </div>
            <button className="crm-secondary-button" type="button" onClick={load}>
              <RefreshCw size={16} aria-hidden="true" />
              Refresh
            </button>
          </section>
          <CustomerList
            leads={dashboard.leads}
            onOpenCustomer={onOpenCustomer}
            onContact={contact}
            initialStatus={initialStatus}
          />
        </main>
      ) : null}
    </CrmShell>
  );
}

function routeLeadId() {
  const match = window.location.pathname.match(/^\/crm\/customer\/([^/]+)\/?$/);
  return match ? decodeURIComponent(match[1]) : null;
}

export function CrmApp() {
  const [session, setSession] = useState<CrmSession | null>(() =>
    getCrmSession(),
  );
  const [leadId, setLeadId] = useState<string | null>(() => routeLeadId());

  useEffect(() => {
    const handlePopState = () => setLeadId(routeLeadId());
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    const previousTitle = document.title;
    const robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const previousRobots = robots?.content;
    document.title = "SoulBloom CRM — Private staff workspace";
    robots?.setAttribute("content", "noindex, nofollow, noarchive");
    return () => {
      document.title = previousTitle;
      if (robots && previousRobots) robots.content = previousRobots;
    };
  }, []);

  const navigate = (path: string) => {
    window.history.pushState({}, "", path);
    setLeadId(routeLeadId());
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const logout = () => {
    clearCrmSession();
    setSession(null);
    if (window.location.pathname !== "/crm") {
      window.history.replaceState({}, "", "/crm");
      setLeadId(null);
    }
  };

  if (!session) {
    return (
      <CrmLogin
        onSignedIn={(nextSession) => {
          setSession(nextSession);
          if (window.location.pathname !== "/crm") navigate("/crm");
        }}
      />
    );
  }

  if (leadId) {
    return (
      <div className="crm-customer-route">
        <header className="crm-customer-route__bar">
          <a href="/" aria-label="SoulBloom website">
            <img
              src="/assets/soulbloom-wordmark.png"
              alt="SoulBloom by Dr. Ankita"
            />
          </a>
          <span>Private customer workspace</span>
          <button type="button" onClick={logout}>
            <LogOut size={16} aria-hidden="true" />
            Sign out
          </button>
        </header>
        <CustomerPage
          leadId={leadId}
          onBack={() => navigate("/crm")}
          onLogout={logout}
        />
      </div>
    );
  }

  return (
    <CrmDashboardView
      onOpenCustomer={(id) => navigate(`/crm/customer/${id}`)}
      onLogout={logout}
    />
  );
}
