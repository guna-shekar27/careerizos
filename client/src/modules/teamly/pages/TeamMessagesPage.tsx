import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { useTeamly } from "@/modules/teamly/context/TeamlyContext";
import { TeamlyHeaderBar } from "@/modules/teamly/components/TeamlyHeaderBar";
import { canManageTeam } from "@shared/teamly";
import {
  CheckCheck,
  Hash,
  Loader2,
  Megaphone,
  Pin,
  Reply,
  Send,
} from "lucide-react";

const QUICK_REACTIONS = ["👍", "🚀", "✅", "💡"];

export default function TeamMessagesPage() {
  const { activeStudentId } = useTeamly();
  const utils = trpc.useUtils();

  const myTeamsQuery = trpc.teamly.listTeams.useQuery({
    viewerStudentId: activeStudentId,
    filter: "mine",
  });

  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [channelName, setChannelName] = useState("general");
  const [messageText, setMessageText] = useState("");
  const [replyToId, setReplyToId] = useState<string | null>(null);

  // Announcement composer
  const [annTitle, setAnnTitle] = useState("");
  const [annContent, setAnnContent] = useState("");

  useEffect(() => {
    const list = myTeamsQuery.data ?? [];
    if (list.length > 0 && !list.some(t => t.id === selectedTeamId)) {
      setSelectedTeamId(list[0].id);
    }
  }, [myTeamsQuery.data, selectedTeamId]);

  const msgQuery = trpc.teamly.getTeamMessages.useQuery(
    { teamId: selectedTeamId, viewerStudentId: activeStudentId, channelName },
    { enabled: Boolean(selectedTeamId) }
  );

  const sendMutation = trpc.teamly.sendMessage.useMutation({
    onSuccess: () => {
      setMessageText("");
      setReplyToId(null);
      utils.teamly.getTeamMessages.invalidate();
    },
    onError: err => toast.error(err.message),
  });

  const reactionMutation = trpc.teamly.toggleMessageReaction.useMutation({
    onSuccess: () => utils.teamly.getTeamMessages.invalidate(),
  });

  const markReadMutation = trpc.teamly.markChannelRead.useMutation({
    onSuccess: () => {
      toast.success("Channel marked as read.");
      utils.teamly.getTeamMessages.invalidate();
    },
  });

  const annMutation = trpc.teamly.createAnnouncement.useMutation({
    onSuccess: () => {
      toast.success("Announcement pinned & teammates notified.");
      setAnnTitle("");
      setAnnContent("");
      utils.teamly.getTeamMessages.invalidate();
      utils.teamly.getOverview.invalidate();
    },
    onError: err => toast.error(err.message),
  });

  const selectedTeam = myTeamsQuery.data?.find(t => t.id === selectedTeamId);
  const canAnnounce = canManageTeam(selectedTeam?.myMembership?.role);

  const topLevelMessages = (msgQuery.data?.messages ?? []).filter(m => !m.parentMessageId);
  const getReplies = (parentId: string) =>
    (msgQuery.data?.messages ?? []).filter(m => m.parentMessageId === parentId);

  const handleSend = () => {
    if (!messageText.trim() || !selectedTeamId) return;
    const mentionedIds = (msgQuery.data?.members ?? [])
      .filter(m => messageText.includes(m.handle))
      .map(m => m.studentId);
    sendMutation.mutate({
      teamId: selectedTeamId,
      authorStudentId: activeStudentId,
      channelName,
      parentMessageId: replyToId,
      content: messageText,
      mentions: mentionedIds,
    });
  };

  return (
    <div className="max-w-7xl mx-auto">
      <TeamlyHeaderBar
        title="Team Communication & Announcements"
        subtitle="Persisted project discussions, threaded replies, mentions, emoji reactions, unread counts, and pinned announcements."
        actions={
          (myTeamsQuery.data ?? []).length > 0 && (
            <select
              aria-label="Select Team"
              value={selectedTeamId}
              onChange={e => setSelectedTeamId(e.target.value)}
              className="h-8 rounded-md border border-input bg-background px-2.5 text-xs font-medium"
            >
              {(myTeamsQuery.data ?? []).map(t => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )
        }
      />

      {!selectedTeamId ? (
        <Card>
          <CardContent className="p-8 text-center text-xs text-muted-foreground">
            Join or create a team to access team channels and announcements.
          </CardContent>
        </Card>
      ) : msgQuery.isLoading || !msgQuery.data ? (
        <div className="flex min-h-[35vh] items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--teamly)]" />
          Loading channels...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Channels Sidebar */}
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">
                  Channels
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                {msgQuery.data.channels.map(ch => (
                  <button
                    key={ch.name}
                    type="button"
                    onClick={() => setChannelName(ch.name)}
                    className={`w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                      channelName === ch.name
                        ? "bg-[var(--teamly-muted)] text-[var(--teamly)]"
                        : "hover:bg-muted text-foreground/80"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Hash className="h-3.5 w-3.5" />
                      {ch.name}
                    </span>
                    {ch.unread > 0 && (
                      <Badge className="bg-[var(--teamly)] text-[var(--teamly-foreground)] text-[10px] h-4 px-1.5">
                        {ch.unread}
                      </Badge>
                    )}
                  </button>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">
                  Quick @Mentions
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-1.5">
                {msgQuery.data.members.map(m => (
                  <button
                    key={m.studentId}
                    type="button"
                    onClick={() =>
                      setMessageText(prev => `${prev}${prev ? " " : ""}${m.handle} `)
                    }
                    className="rounded-md border border-border bg-card px-2 py-1 text-[11px] hover:border-[var(--teamly)]"
                  >
                    {m.handle}
                  </button>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Main Discussion Stream */}
          <div className="lg:col-span-2 space-y-4">
            <Card className="flex flex-col min-h-[520px]">
              <CardHeader className="pb-2.5 border-b border-border flex flex-row items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Hash className="h-4 w-4 text-[var(--teamly)]" />
                  <CardTitle className="text-sm">{channelName}</CardTitle>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs gap-1"
                  onClick={() =>
                    markReadMutation.mutate({
                      teamId: selectedTeamId,
                      channelName,
                      studentId: activeStudentId,
                    })
                  }
                >
                  <CheckCheck className="h-3.5 w-3.5 text-[var(--teamly)]" />
                  Mark read
                </Button>
              </CardHeader>

              <CardContent className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[440px]">
                {topLevelMessages.length === 0 ? (
                  <div className="text-center text-xs text-muted-foreground py-12">
                    No messages in #{channelName} yet. Start the discussion below.
                  </div>
                ) : (
                  topLevelMessages.map(msg => {
                    const replies = getReplies(msg.id);
                    const isUnread = !msg.readByStudentIds.includes(activeStudentId);
                    return (
                      <div
                        key={msg.id}
                        className={`rounded-xl border p-3 space-y-2 ${
                          isUnread
                            ? "border-[var(--teamly)]/40 bg-[var(--teamly-muted)]/20"
                            : "border-border bg-card"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                              style={{ backgroundColor: msg.authorColor }}
                            >
                              {msg.authorName.slice(0, 1).toUpperCase()}
                            </span>
                            <span className="text-xs font-semibold">{msg.authorName}</span>
                            <span className="text-[11px] text-muted-foreground">
                              {msg.authorHandle}
                            </span>
                          </div>
                          <span className="font-telemetry text-[10px] text-muted-foreground">
                            {new Date(msg.createdAt).toLocaleString(undefined, {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>

                        <p className="text-xs text-foreground/90 leading-relaxed whitespace-pre-wrap">
                          {msg.content}
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {Object.entries(msg.reactions || {}).map(([emoji, users]) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() =>
                                reactionMutation.mutate({
                                  messageId: msg.id,
                                  studentId: activeStudentId,
                                  emoji,
                                })
                              }
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] ${
                                users.includes(activeStudentId)
                                  ? "border-[var(--teamly)] bg-[var(--teamly-muted)]"
                                  : "border-border bg-muted/40"
                              }`}
                            >
                              {emoji} <span className="font-telemetry">{users.length}</span>
                            </button>
                          ))}
                          {QUICK_REACTIONS.map(emoji => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() =>
                                reactionMutation.mutate({
                                  messageId: msg.id,
                                  studentId: activeStudentId,
                                  emoji,
                                })
                              }
                              className="rounded-full px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-muted"
                              title={`React with ${emoji}`}
                            >
                              {emoji}
                            </button>
                          ))}
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-6 px-2 text-[11px] ml-auto gap-1"
                            onClick={() => setReplyToId(msg.id)}
                          >
                            <Reply className="h-3 w-3" />
                            Reply
                          </Button>
                        </div>

                        {replies.length > 0 && (
                          <div className="mt-2 pl-3 border-l-2 border-[var(--teamly)]/35 space-y-2">
                            {replies.map(rep => (
                              <div key={rep.id} className="rounded-lg bg-muted/40 p-2 text-xs">
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold">{rep.authorName}</span>
                                  <span className="font-telemetry text-[10px] text-muted-foreground">
                                    {new Date(rep.createdAt).toLocaleTimeString(undefined, {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}
                                  </span>
                                </div>
                                <p className="text-foreground/85 mt-0.5">{rep.content}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </CardContent>

              <div className="p-3 border-t border-border space-y-2">
                {replyToId && (
                  <div className="flex items-center justify-between rounded bg-muted px-2.5 py-1 text-[11px]">
                    <span>Replying to thread...</span>
                    <button
                      type="button"
                      onClick={() => setReplyToId(null)}
                      className="text-[var(--teamly)] hover:underline"
                    >
                      Cancel
                    </button>
                  </div>
                )}
                <div className="flex gap-2">
                  <Input
                    value={messageText}
                    onChange={e => setMessageText(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder={`Message #${channelName} (use @handle to mention)...`}
                    className="text-xs"
                  />
                  <Button
                    size="sm"
                    className="bg-[var(--teamly)] text-[var(--teamly-foreground)] gap-1"
                    disabled={!messageText.trim() || sendMutation.isPending}
                    onClick={handleSend}
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send
                  </Button>
                </div>
              </div>
            </Card>
          </div>

          {/* Pinned Announcements Panel */}
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-1.5">
                  <Megaphone className="h-4 w-4 text-[var(--teamly)]" />
                  Pinned Announcements
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {msgQuery.data.announcements.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No announcements posted yet.</p>
                ) : (
                  msgQuery.data.announcements.map(ann => (
                    <div
                      key={ann.id}
                      className="rounded-lg border border-border bg-muted/30 p-3 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">{ann.title}</span>
                        {ann.pinned && <Pin className="h-3 w-3 text-[var(--teamly)] shrink-0" />}
                      </div>
                      <p className="text-muted-foreground leading-relaxed">{ann.content}</p>
                      <div className="text-[10px] text-muted-foreground">
                        By {ann.authorName} · {new Date(ann.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {canAnnounce && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-semibold">Publish Announcement</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  <div className="space-y-1">
                    <Label className="text-[11px]">Title</Label>
                    <Input
                      value={annTitle}
                      onChange={e => setAnnTitle(e.target.value)}
                      placeholder="Milestone freeze / sync notice"
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">Message</Label>
                    <Textarea
                      rows={3}
                      value={annContent}
                      onChange={e => setAnnContent(e.target.value)}
                      placeholder="Details for all teammates..."
                      className="text-xs"
                    />
                  </div>
                  <Button
                    size="sm"
                    className="w-full h-8 text-xs bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                    disabled={!annTitle.trim() || !annContent.trim() || annMutation.isPending}
                    onClick={() =>
                      annMutation.mutate({
                        teamId: selectedTeamId,
                        authorStudentId: activeStudentId,
                        title: annTitle,
                        content: annContent,
                        pinned: true,
                      })
                    }
                  >
                    Pin & Notify Team
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
