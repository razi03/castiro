// src/pages/dashboard/TeamChat.tsx
//
// v1.2.0 — Multi-Agent Collaboration page.
// Lets the user pick 2+ Cast Members from a checklist and ask a question that
// runs through Agno's Team primitive (coordinate mode). Streamed response is
// shown live, with the member roster + metadata badged at the bottom.
//
// Behind feature flag VITE_ENABLE_TEAMS (default ON). Completely self-contained
// — no overlap with the existing single-cast ChatInterface flow.

import { useEffect, useMemo, useRef, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Send, Users, AlertTriangle } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useCastMembers } from "@/hooks/use-cast-members";
import apiClient from "@/lib/api";

interface StreamMeta {
  total_tokens?: number;
  team_members?: string[];
  team_mode?: string;
  team_error?: string;
  agent_name?: string;
}

const TEAMS_ENABLED =
  (import.meta as { env?: Record<string, string> }).env?.VITE_ENABLE_TEAMS !== "false";

const TeamChat = () => {
  const { useCastMembersQuery } = useCastMembers();
  const { data: castData, isLoading: castsLoading } = useCastMembersQuery();
  const casts = useMemo(() => castData ?? [], [castData]);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [responseText, setResponseText] = useState("");
  const [metadata, setMetadata] = useState<StreamMeta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Pre-select first two casts on first load for demo convenience
  useEffect(() => {
    if (casts.length >= 2 && selected.size === 0) {
      setSelected(new Set([casts[0].id, casts[1].id]));
    }
  }, [casts, selected.size]);

  const toggleCast = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const canSubmit = selected.size >= 2 && query.trim().length > 0 && !streaming;

  const handleSubmit = async () => {
    if (!canSubmit) return;

    setError(null);
    setResponseText("");
    setMetadata(null);
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const baseUrl = apiClient.defaults.baseURL || "";
      const res = await fetch(`${baseUrl}/team-chat`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          castIds: Array.from(selected),
          query: query.trim(),
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        throw new Error(`Server returned ${res.status}: ${txt.slice(0, 200) || "unknown error"}`);
      }
      if (!res.body) throw new Error("No response body from server");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        // Strip out metadata footer in real time (it appears once at the end)
        const metaIdx = buffer.indexOf("---METADATA---");
        if (metaIdx >= 0) {
          const visible = buffer.slice(0, metaIdx);
          setResponseText(visible);
          const endIdx = buffer.indexOf("---END---", metaIdx);
          if (endIdx >= 0) {
            try {
              const metaJson = buffer.slice(metaIdx + "---METADATA---".length, endIdx).trim();
              setMetadata(JSON.parse(metaJson));
            } catch (e) {
              // ignore metadata parse error
            }
          }
        } else {
          setResponseText(buffer);
        }
      }
    } catch (e: any) {
      if (e?.name !== "AbortError") {
        setError(e?.message || "Team chat failed.");
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const cancel = () => abortRef.current?.abort();

  if (!TEAMS_ENABLED) {
    return (
      <DashboardLayout>
        <div className="max-w-3xl mx-auto p-4 md:p-7 mt-16">
          <Card className="border-border">
            <CardHeader>
              <CardTitle>Team Chat</CardTitle>
              <CardDescription>
                Multi-agent collaboration is disabled in this build
                (<code>VITE_ENABLE_TEAMS=false</code>).
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto p-4 md:p-7 mt-16 space-y-4">
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" /> Team Chat
              <Badge variant="outline" className="ml-1 text-xs">v1.2.0 · Agno Teams</Badge>
            </CardTitle>
            <CardDescription>
              Pick two or more Cast Members and ask them to collaborate on a single question.
              The team coordinator (gpt-4o-mini) delegates to each member based on their persona
              and stitches the responses together.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Cast picker */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium">Cast Members</p>
                <p className="text-xs text-muted-foreground">
                  {selected.size} selected · need at least 2
                </p>
              </div>
              {castsLoading ? (
                <div className="text-sm text-muted-foreground flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading cast members…
                </div>
              ) : casts.length < 2 ? (
                <div className="rounded-md border border-amber-300 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-sm text-amber-900 dark:text-amber-200 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                  You need at least two Cast Members to use Team Chat. Create one from the Cast
                  Members page first.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {casts.map((c) => (
                    <label
                      key={c.id}
                      className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                        selected.has(c.id)
                          ? "border-primary bg-primary/5"
                          : "border-border hover:bg-accent/30"
                      }`}
                    >
                      <Checkbox
                        checked={selected.has(c.id)}
                        onCheckedChange={() => toggleCast(c.id)}
                      />
                      <Avatar className="h-8 w-8">
                        {c.avatar ? (
                          <img
                            src={typeof c.avatar === "string" ? c.avatar : URL.createObjectURL(c.avatar)}
                            alt={c.name}
                            className="h-full w-full object-cover rounded-full"
                          />
                        ) : (
                          <AvatarFallback className="text-xs bg-gray-500 text-white">
                            {c.name[0]?.toUpperCase() || "C"}
                          </AvatarFallback>
                        )}
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{c.name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {c.functionalRole || "AI Assistant"}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Query input */}
            <div>
              <p className="text-sm font-medium mb-2">Question for the team</p>
              <Textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder='e.g. "Brief me on the TechCorp project: Alex on technical risks, Maya on the client-comms angle. One combined response."'
                rows={3}
                disabled={streaming}
              />
            </div>

            {/* Send / cancel */}
            <div className="flex items-center gap-2">
              <Button onClick={handleSubmit} disabled={!canSubmit}>
                {streaming ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Team is thinking…
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" /> Ask the Team
                  </>
                )}
              </Button>
              {streaming && (
                <Button variant="ghost" onClick={cancel}>
                  Cancel
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Response */}
        {(responseText || error) && (
          <Card className="border-border">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                Team response
                {metadata?.team_members?.length ? (
                  <Badge variant="outline" className="text-xs">
                    {metadata.team_members.join(" + ")}
                  </Badge>
                ) : null}
                {metadata?.team_mode ? (
                  <Badge variant="outline" className="text-xs">mode: {metadata.team_mode}</Badge>
                ) : null}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {error ? (
                <div className="text-sm text-red-500 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  {error}
                </div>
              ) : (
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {responseText}
                  </ReactMarkdown>
                </div>
              )}

              {metadata?.team_error && (
                <div className="mt-3 text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2">
                  <AlertTriangle className="h-3 w-3" />
                  Team encountered an internal error: {metadata.team_error}
                </div>
              )}

              {metadata?.total_tokens ? (
                <div className="mt-4 pt-3 border-t text-xs text-muted-foreground flex gap-4 flex-wrap">
                  <span>tokens: {metadata.total_tokens}</span>
                  <span>coordinator: {metadata.agent_name || "Team"}</span>
                </div>
              ) : null}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default TeamChat;
