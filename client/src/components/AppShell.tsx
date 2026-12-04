import React, { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { EDUCATION_STAGE_LABELS, daysUntil } from "@shared/careeros";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { AccountAvatar, CareerOSLogo } from "@/components/CareerOSLogo";
import { CreateAccountDialog, PinUnlockDialog } from "@/components/AccountSwitcherModal";
import { GlobalSearchModal } from "@/components/GlobalSearchModal";
import { AICopilotDrawer } from "@/components/AICopilotDrawer";
import {
  Bell,
  BookOpen,
  Bookmark,
  Bot,
  Briefcase,
  CalendarClock,
  Check,
  ChevronDown,
  Compass,
  FolderKanban,
  IdCard,
  LayoutDashboard,
  Lock,
  LogOut,
  Map,
  Menu,
  MessageSquareCode,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Radar,
  Search,
  Settings,
  Sun,
  Target,
  UserPlus,
  Users,
  X,
  Activity,
  GraduationCap,
  Kanban,
  MessageSquare,
  Rocket,
  SearchCheck,
  Sparkles,
  UserCircle2,
  UsersRound,
} from "lucide-react";

interface NavItem {
  num: string;
  label: string;
  route: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: "teamly";
}

const CORE_MODULES: NavItem[] = [
  { num: "01", label: "Command Dashboard", route: "/", icon: LayoutDashboard },
  { num: "02", label: "Discover Career", route: "/discover", icon: Compass },
  { num: "03", label: "Dynamic Roadmap", route: "/roadmap", icon: Map },
  { num: "04", label: "Learn & Upskill", route: "/learn", icon: BookOpen },
  { num: "05", label: "Build Studio", route: "/studio", icon: FolderKanban },
  { num: "06", label: "Opportunities Radar", route: "/opportunities", icon: Radar },
  { num: "07", label: "Identity Builder", route: "/identity", icon: IdCard },
  { num: "08", label: "Internships & Jobs", route: "/internships", icon: Briefcase },
];

const WORKSPACE_MODULES: NavItem[] = [
  { num: "09", label: "AI Career Agent", route: "/agent", icon: Bot },
  { num: "10", label: "Mock Interview", route: "/interview", icon: MessageSquareCode },
  { num: "11", label: "Account Manager", route: "/accounts", icon: Users },
  { num: "12", label: "Notifications & Plan", route: "/notifications", icon: CalendarClock },
  { num: "13", label: "Vault & Export", route: "/vault", icon: Bookmark },
  { num: "14", label: "Settings & Health", route: "/settings", icon: Settings },
];

const TEAMLY_MODULES: NavItem[] = [
  { num: "T1", label: "Teamly Overview", route: "/teamly", icon: Sparkles, accent: "teamly" },
  { num: "T2", label: "Discover People", route: "/teamly/discover", icon: SearchCheck, accent: "teamly" },
  { num: "T3", label: "Find a Team", route: "/teamly/find-team", icon: UsersRound, accent: "teamly" },
  { num: "T4", label: "My Teams", route: "/teamly/teams", icon: Users, accent: "teamly" },
  { num: "T5", label: "Project Workspace", route: "/teamly/workspace", icon: Kanban, accent: "teamly" },
  { num: "T6", label: "Hackathon Teams", route: "/teamly/hackathons", icon: Rocket, accent: "teamly" },
  { num: "T7", label: "Collaborative Learning", route: "/teamly/learning", icon: GraduationCap, accent: "teamly" },
  { num: "T8", label: "Team Messages", route: "/teamly/messages", icon: MessageSquare, accent: "teamly" },
  { num: "T9", label: "Activity & Contributions", route: "/teamly/contributions", icon: Activity, accent: "teamly" },
  { num: "T10", label: "Team AI Agent", route: "/teamly/agent", icon: Bot, accent: "teamly" },
  { num: "TP", label: "Collab Profile", route: "/teamly/profile", icon: UserCircle2, accent: "teamly" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const {
    workspace,
    activeAccount,
    readiness,
    unreadNotificationsCount,
    setCopilotOpen,
    setSearchOpen,
    switchAccount,
    enterGuestMode,
    exitGuestMode,
    updateActiveAccountProfile,
    markNotificationRead,
    markAllNotificationsRead,
  } = useCareerOS();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [createAccOpen, setCreateAccOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);
  const [pinTarget, setPinTarget] = useState<{
    id: string;
    name: string;
    pin: string;
  } | null>(null);

  const handleSelectAccount = (accountId: string) => {
    const acc = workspace.accounts.find(a => a.id === accountId);
    if (!acc) return;
    if (acc.pin && (workspace.guestMode || acc.id !== activeAccount.id)) {
      setPinTarget({ id: acc.id, name: acc.name, pin: acc.pin });
      return;
    }
    switchAccount(acc.id);
  };

  const toggleTheme = () => {
    updateActiveAccountProfile({
      themePreference: activeAccount.themePreference === "dark" ? "light" : "dark",
    });
  };

  const renderNavSection = (title: string, items: NavItem[]) => (
    <div className="space-y-0.5">
      {!collapsed && (
        <div className="px-3 pt-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          {title}
        </div>
      )}
      {items.map(item => {
        const Icon = item.icon;
        const active =
          item.route === "/" || item.route === "/teamly"
            ? location === item.route
            : location.startsWith(item.route);
        const showNotifBadge =
          item.route === "/notifications" && unreadNotificationsCount > 0;
        const showVaultCount =
          item.route === "/vault" && activeAccount.vault.length > 0;
        const isTeamlyItem = item.accent === "teamly";

        return (
          <Link
            key={item.route}
            href={item.route}
            onClick={() => setMobileMenuOpen(false)}
            aria-current={active ? "page" : undefined}
            className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
              active
                ? isTeamlyItem
                  ? "bg-[var(--teamly-muted)] text-[var(--teamly)]"
                  : "bg-primary/10 text-primary"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            }`}
            title={collapsed ? `${item.num}. ${item.label}` : undefined}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active
                    ? isTeamlyItem
                      ? "text-[var(--teamly)]"
                      : "text-primary"
                    : "text-muted-foreground group-hover:text-foreground"
                }`}
              />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </div>
            {!collapsed && (
              <div className="flex items-center gap-1 shrink-0">
                {showNotifBadge && (
                  <span className="font-telemetry inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                    {unreadNotificationsCount}
                  </span>
                )}
                {showVaultCount && (
                  <span className="font-telemetry text-[10px] text-muted-foreground">
                    {activeAccount.vault.length}
                  </span>
                )}
              </div>
            )}
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      <a href="#main-content" className="skip-to-main">
        Skip to main content
      </a>
      {/* Desktop Sidebar */}
      <aside
        aria-label="Workspace sidebar"
        className={`no-print hidden lg:flex flex-col border-r border-sidebar-border bg-sidebar sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? "w-[68px]" : "w-[248px]"
        }`}
      >
        <div className="h-14 flex items-center justify-between px-3.5 border-b border-sidebar-border">
          <Link href="/" className="flex items-center">
            <CareerOSLogo compact={collapsed} />
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground"
            onClick={() => setCollapsed(c => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </Button>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
          {renderNavSection("Core Intelligence (1–8)", CORE_MODULES)}
          {renderNavSection("Teamly Collaboration", TEAMLY_MODULES)}
          {renderNavSection("AI & Workspace (9–14)", WORKSPACE_MODULES)}
        </nav>

        {/* Live Readiness Footer Card */}
        {!collapsed && (
          <div className="p-3 border-t border-sidebar-border">
            <button
              type="button"
              onClick={() => setLocation("/")}
              className="w-full rounded-lg border border-border bg-card p-2.5 text-left hover:border-primary/40 transition-colors"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-muted-foreground">Live Readiness</span>
                <span className="font-telemetry font-bold text-primary">
                  {readiness.overall}%
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${readiness.overall}%` }}
                />
              </div>
              <div className="mt-1.5 text-[11px] text-muted-foreground truncate">
                {activeAccount.activeCareerGoal.title}
              </div>
            </button>
          </div>
        )}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
            className="relative z-10 w-[268px] max-w-[85vw] bg-sidebar border-r border-sidebar-border h-full flex flex-col"
          >
            <div className="h-14 flex items-center justify-between px-4 border-b border-sidebar-border">
              <CareerOSLogo />
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <nav aria-label="Mobile navigation" className="flex-1 overflow-y-auto px-2.5 py-2 space-y-1">
              {renderNavSection("Core Intelligence (1–8)", CORE_MODULES)}
              {renderNavSection("Teamly Collaboration", TEAMLY_MODULES)}
              {renderNavSection("AI & Workspace (9–14)", WORKSPACE_MODULES)}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Bar */}
        <header className="no-print sticky top-0 z-30 h-14 border-b border-border bg-background/95 backdrop-blur-sm px-3 sm:px-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden h-8 w-8 shrink-0"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </Button>

            {/* Active Career Goal Badge */}
            <button
              type="button"
              onClick={() => setLocation("/discover")}
              className="hidden md:inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/8 hover:bg-primary/14 px-3 py-1 text-xs font-medium text-primary transition-colors max-w-[300px]"
              title="Active Career Goal — click to explore or change"
            >
              <Target className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{activeAccount.activeCareerGoal.title}</span>
              <span className="font-telemetry text-[10px] rounded bg-primary/15 px-1.5 py-0.5 shrink-0">
                {readiness.overall}%
              </span>
            </button>

            {/* Global Quick Search */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSearchOpen(true)}
              className="h-8 gap-2 text-muted-foreground px-2.5 sm:w-52 justify-between bg-muted/40"
            >
              <span className="flex items-center gap-1.5 text-xs truncate">
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">Quick search...</span>
              </span>
              <kbd className="hidden sm:inline-flex items-center rounded border bg-background px-1 font-telemetry text-[10px]">
                ⌘K
              </kbd>
            </Button>
          </div>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Slide-Over AI Co-Pilot Drawer Button */}
            <Button
              size="sm"
              variant="default"
              onClick={() => setCopilotOpen(true)}
              className="h-8 gap-1.5 text-xs px-2.5 sm:px-3 shadow-xs"
            >
              <Bot className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">AI Co-Pilot</span>
            </Button>

            {/* Notification Bell Popover */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative h-8 w-8"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotificationsCount > 0 && (
                    <span className="font-telemetry absolute -top-0.5 -right-0.5 h-4 min-w-4 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center px-1">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-0">
                <div className="flex items-center justify-between px-3.5 py-2.5 border-b">
                  <span className="text-xs font-semibold">
                    Notifications ({unreadNotificationsCount} unread)
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 text-[11px] px-2"
                    onClick={markAllNotificationsRead}
                  >
                    Mark all read
                  </Button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y">
                  {activeAccount.notifications.slice(0, 5).map(n => (
                    <div
                      key={n.id}
                      className={`p-3 text-xs space-y-1 ${
                        n.read ? "opacity-65" : "bg-primary/4"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-medium text-foreground leading-snug">
                          {n.title}
                        </span>
                        {!n.read && (
                          <button
                            type="button"
                            onClick={() => markNotificationRead(n.id, true)}
                            className="text-[10px] text-primary hover:underline shrink-0"
                          >
                            Read
                          </button>
                        )}
                      </div>
                      <p className="text-muted-foreground leading-snug">{n.message}</p>
                      {n.dueDateIso && (
                        <div className="font-telemetry text-[10px] text-amber-600 dark:text-amber-400">
                          Due in {Math.max(0, daysUntil(n.dueDateIso))} days
                        </div>
                      )}
                    </div>
                  ))}
                  {activeAccount.notifications.length === 0 && (
                    <div className="p-6 text-center text-xs text-muted-foreground">
                      All caught up!
                    </div>
                  )}
                </div>
                <div className="p-2 border-t text-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full h-7 text-xs"
                    onClick={() => setLocation("/notifications")}
                  >
                    Open Notifications &amp; Weekly Schedule
                  </Button>
                </div>
              </PopoverContent>
            </Popover>

            {/* Light/Dark Theme Switch */}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
            >
              {activeAccount.themePreference === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-muted-foreground" />
              )}
            </Button>

            {/* Account Switcher Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-lg border border-border bg-card hover:bg-accent/60 px-2 py-1 transition-colors max-w-[205px]"
                >
                  <AccountAvatar
                    name={activeAccount.name}
                    color={activeAccount.avatarColor}
                    size="sm"
                  />
                  <div className="hidden sm:flex flex-col items-start min-w-0 leading-tight">
                    <span className="text-xs font-semibold truncate max-w-[115px]">
                      {workspace.guestMode ? "Guest Mode" : activeAccount.name}
                    </span>
                    <span className="text-[10px] text-muted-foreground truncate max-w-[115px]">
                      {EDUCATION_STAGE_LABELS[activeAccount.stage]}
                    </span>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Switch Student Account (1-Click)
                </DropdownMenuLabel>
                {workspace.accounts.map(acc => {
                  const isCurrent = acc.id === activeAccount.id && !workspace.guestMode;
                  return (
                    <DropdownMenuItem
                      key={acc.id}
                      onClick={() => handleSelectAccount(acc.id)}
                      className="flex items-center justify-between gap-2 py-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AccountAvatar name={acc.name} color={acc.avatarColor} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate flex items-center gap-1.5">
                            {acc.name}
                            {acc.pin && <Lock className="h-3 w-3 text-muted-foreground" />}
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate">
                            {EDUCATION_STAGE_LABELS[acc.stage]}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {acc.isPreset && (
                          <Badge variant="outline" className="text-[9px] px-1 py-0">
                            Preset
                          </Badge>
                        )}
                        {isCurrent && <Check className="h-4 w-4 text-primary" />}
                      </div>
                    </DropdownMenuItem>
                  );
                })}

                <DropdownMenuSeparator />

                <DropdownMenuItem onClick={() => setCreateAccOpen(true)} className="gap-2 text-xs">
                  <UserPlus className="h-3.5 w-3.5 text-primary" />
                  Create New Account...
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setLocation("/accounts")} className="gap-2 text-xs">
                  <Users className="h-3.5 w-3.5" />
                  Manage Accounts &amp; JSON Backup
                </DropdownMenuItem>
                {!workspace.guestMode && (
                  <DropdownMenuItem onClick={enterGuestMode} className="gap-2 text-xs text-muted-foreground">
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out to Guest Switcher Mode
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Guest / Account Switcher Ribbon (Non-blocking — Zero Login Wall!) */}
        {workspace.guestMode && (
          <div className="no-print border-b border-primary/25 bg-primary/8 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-foreground">
              <strong className="text-primary">Guest / Account Switcher Mode:</strong> You can keep exploring immediately with zero login wall, or jump into any student workspace in one click:
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {workspace.accounts.map(acc => (
                <Button
                  key={acc.id}
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs bg-background"
                  onClick={() => handleSelectAccount(acc.id)}
                >
                  {acc.name}
                </Button>
              ))}
              <Button
                size="sm"
                className="h-7 text-xs"
                onClick={() => setCreateAccOpen(true)}
              >
                + New Account
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-xs"
                onClick={() => exitGuestMode()}
              >
                Dismiss
              </Button>
            </div>
          </div>
        )}

        {/* Active Module Content */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto focus:outline-none"
        >
          {children}
        </main>
      </div>

      {/* Global Overlays */}
      <GlobalSearchModal />
      <AICopilotDrawer />
      <CreateAccountDialog open={createAccOpen} onOpenChange={setCreateAccOpen} />
      {pinTarget && (
        <PinUnlockDialog
          accountName={pinTarget.name}
          expectedPin={pinTarget.pin}
          open={true}
          onOpenChange={open => {
            if (!open) setPinTarget(null);
          }}
          onUnlocked={() => {
            switchAccount(pinTarget.id);
            setPinTarget(null);
          }}
        />
      )}
    </div>
  );
}
