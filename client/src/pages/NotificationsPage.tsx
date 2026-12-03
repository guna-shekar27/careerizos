import React, { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { daysUntil, type ScheduleBlock } from "@shared/careeros";
import { useCareerOS } from "@/contexts/CareerOSContext";
import {
  Bell,
  CalendarClock,
  CalendarPlus,
  CheckCheck,
  Clock,
  ExternalLink,
  Plus,
  Trash2,
} from "lucide-react";

const DAYS: ScheduleBlock["day"][] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function NotificationsPage() {
  const [, setLocation] = useLocation();
  const {
    activeAccount,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    snoozeNotification,
    dismissNotification,
    addNotification,
    addScheduleBlock,
    toggleScheduleBlock,
    deleteScheduleBlock,
    syncWeeklyPlanToSchedule,
  } = useCareerOS();

  const [notifFilter, setNotifFilter] = useState<"all" | "unread" | "deadline" | "opportunity">("all");
  const [remTitle, setRemTitle] = useState("");
  const [remMsg, setRemMsg] = useState("");

  const [blockDay, setBlockDay] = useState<ScheduleBlock["day"]>("Mon");
  const [blockTime, setBlockTime] = useState("18:00–19:30");
  const [blockTitle, setBlockTitle] = useState("");
  const [blockCat, setBlockCat] = useState<ScheduleBlock["category"]>("study");

  const visibleNotifs = useMemo(() => {
    const now = Date.now();
    return activeAccount.notifications.filter(n => {
      if (n.snoozedUntilIso && new Date(n.snoozedUntilIso).getTime() > now) return false;
      if (notifFilter === "unread") return !n.read;
      if (notifFilter === "deadline") return n.type === "deadline";
      if (notifFilter === "opportunity") return n.type === "opportunity";
      return true;
    });
  }, [activeAccount.notifications, notifFilter]);

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim()) return;
    addNotification({
      title: remTitle.trim(),
      message: remMsg.trim() || "Custom reminder created in Notification Center.",
      type: "deadline",
      dueDateIso: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    });
    setRemTitle("");
    setRemMsg("");
  };

  const handleAddBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockTitle.trim()) return;
    addScheduleBlock({
      day: blockDay,
      timeSlot: blockTime.trim() || "18:00–19:00",
      title: blockTitle.trim(),
      category: blockCat,
    });
    setBlockTitle("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <CalendarClock className="h-4 w-4" />
            <span>MODULE 12 · DEADLINES, REMINDERS &amp; WEEKLY PLANNER</span>
          </div>
          <h1 className="text-2xl font-bold mt-1">Notifications, Reminders &amp; Weekly Schedule</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Track synced hackathon/internship reminders with read &amp; snooze controls alongside your Mon–Sun study schedule.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={syncWeeklyPlanToSchedule}
            className="gap-1.5 text-xs"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            Import AI Weekly Plan
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={markAllNotificationsRead}
            className="gap-1.5 text-xs"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark All Read ({unreadNotificationsCount})
          </Button>
        </div>
      </div>

      {/* Main Split: Notification Center (5 cols) + Weekly Planner (7 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <Card className="xl:col-span-5">
          <CardHeader className="pb-3 border-b space-y-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Bell className="h-4 w-4 text-primary" />
                Notification Center
              </CardTitle>
              <Badge variant="secondary" className="font-telemetry text-xs">
                {unreadNotificationsCount} unread
              </Badge>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(["all", "unread", "deadline", "opportunity"] as const).map(f => (
                <Button
                  key={f}
                  size="sm"
                  variant={notifFilter === f ? "default" : "outline"}
                  className="h-7 text-xs capitalize"
                  onClick={() => setNotifFilter(f)}
                >
                  {f}
                </Button>
              ))}
            </div>
          </CardHeader>

          <CardContent className="p-4 space-y-3">
            <form onSubmit={handleAddReminder} className="rounded-lg border bg-muted/35 p-3 space-y-2">
              <div className="text-xs font-semibold">Quick Reminder</div>
              <Input
                value={remTitle}
                onChange={e => setRemTitle(e.target.value)}
                placeholder="Reminder title (e.g., Submit GSoC draft)"
                className="h-8 text-xs bg-background"
              />
              <div className="flex gap-2">
                <Input
                  value={remMsg}
                  onChange={e => setRemMsg(e.target.value)}
                  placeholder="Optional details..."
                  className="h-8 text-xs bg-background"
                />
                <Button type="submit" size="sm" className="h-8 text-xs shrink-0 gap-1">
                  <Plus className="h-3 w-3" />
                  Add
                </Button>
              </div>
            </form>

            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
              {visibleNotifs.map(n => (
                <div
                  key={n.id}
                  className={`rounded-lg border p-3 text-xs space-y-2 ${
                    n.read ? "opacity-70 bg-card" : "border-primary/35 bg-primary/4"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline" className="text-[9px] capitalize py-0">
                          {n.type}
                        </Badge>
                        {n.dueDateIso && (
                          <span className="font-telemetry text-[10px] text-amber-600 dark:text-amber-400">
                            {Math.max(0, daysUntil(n.dueDateIso))}d left
                          </span>
                        )}
                      </div>
                      <div className="font-semibold text-foreground">{n.title}</div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-muted-foreground hover:text-destructive shrink-0"
                      onClick={() => dismissNotification(n.id)}
                      aria-label="Dismiss notification"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <p className="text-muted-foreground leading-relaxed">{n.message}</p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-border/60">
                    <div className="flex flex-wrap items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-[11px]"
                        onClick={() => markNotificationRead(n.id, !n.read)}
                      >
                        {n.read ? "Mark Unread" : "Mark Read"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-[11px] gap-1"
                        onClick={() => snoozeNotification(n.id, 1)}
                      >
                        <Clock className="h-3 w-3" />
                        Snooze 1d
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-[11px]"
                        onClick={() => snoozeNotification(n.id, 3)}
                      >
                        3d
                      </Button>
                    </div>
                    {n.linkRoute && (
                      <Button
                        size="sm"
                        variant="link"
                        className="h-6 px-1 text-[11px] gap-1"
                        onClick={() => setLocation(n.linkRoute!)}
                      >
                        Open
                        <ExternalLink className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              {visibleNotifs.length === 0 && (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No active notifications in this filter.
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Right 7-col Weekly Schedule Planner */}
        <Card className="xl:col-span-7">
          <CardHeader className="pb-3 border-b">
            <CardTitle className="text-base">Weekly Study &amp; Milestone Schedule</CardTitle>
            <CardDescription className="text-xs">
              Time-block study drills, build studio sprints, mock interviews, and deadline submissions
            </CardDescription>
          </CardHeader>

          <CardContent className="p-4 space-y-4">
            <form
              onSubmit={handleAddBlock}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 rounded-lg border bg-muted/35 p-3"
            >
              <Select
                value={blockDay}
                onValueChange={v => setBlockDay(v as ScheduleBlock["day"])}
              >
                <SelectTrigger className="sm:col-span-2 h-8 text-xs bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DAYS.map(d => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                value={blockTime}
                onChange={e => setBlockTime(e.target.value)}
                placeholder="18:00–19:30"
                className="sm:col-span-3 h-8 text-xs font-telemetry bg-background"
              />
              <Input
                value={blockTitle}
                onChange={e => setBlockTitle(e.target.value)}
                placeholder="Block title (e.g., DSA Graphs Practice)"
                className="sm:col-span-4 h-8 text-xs bg-background"
              />
              <Select
                value={blockCat}
                onValueChange={v => setBlockCat(v as ScheduleBlock["category"])}
              >
                <SelectTrigger className="sm:col-span-2 h-8 text-xs bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="study">Study</SelectItem>
                  <SelectItem value="project">Project</SelectItem>
                  <SelectItem value="interview">Interview</SelectItem>
                  <SelectItem value="deadline">Deadline</SelectItem>
                  <SelectItem value="milestone">Milestone</SelectItem>
                </SelectContent>
              </Select>
              <Button type="submit" size="sm" className="sm:col-span-1 h-8 px-2">
                <Plus className="h-4 w-4" />
              </Button>
            </form>

            <div className="space-y-2.5">
              {DAYS.map(day => {
                const blocks = activeAccount.schedule.filter(b => b.day === day);
                return (
                  <div key={day} className="rounded-lg border bg-card p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-primary">
                        {day}
                      </span>
                      <span className="font-telemetry text-[11px] text-muted-foreground">
                        {blocks.filter(b => b.completed).length}/{blocks.length} done
                      </span>
                    </div>
                    {blocks.length === 0 ? (
                      <div className="text-[11px] text-muted-foreground italic">
                        Open day — add a study or project block above.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {blocks.map(b => (
                          <div
                            key={b.id}
                            className="flex items-center justify-between gap-2 rounded-md bg-muted/40 px-2.5 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Checkbox
                                checked={b.completed}
                                onCheckedChange={() => toggleScheduleBlock(b.id)}
                              />
                              <span className="font-telemetry text-[11px] text-muted-foreground shrink-0">
                                {b.timeSlot}
                              </span>
                              <span
                                className={`truncate font-medium ${
                                  b.completed ? "line-through text-muted-foreground" : ""
                                }`}
                              >
                                {b.title}
                              </span>
                              <Badge variant="outline" className="text-[9px] capitalize py-0 shrink-0">
                                {b.category}
                              </Badge>
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 text-muted-foreground hover:text-destructive shrink-0"
                              onClick={() => deleteScheduleBlock(b.id)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
