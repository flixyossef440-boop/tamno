import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, Send, ArrowRight, Users, Briefcase, ShieldAlert, Ban, Flag, MoreVertical, Check, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Link, useSearchParams } from "react-router-dom";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

interface ChatProject {
  id: string;
  title: string;
}

interface DirectChat {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  last_message?: string;
  last_time?: string;
  unread?: number;
}

const formatTime = (dateStr?: string) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", hour12: true });
  if (days === 1) return "أمس";
  if (days < 7) return d.toLocaleDateString("ar-EG", { weekday: "short" });
  return d.toLocaleDateString("ar-EG", { month: "short", day: "numeric" });
};

const formatMsgTime = (dateStr: string) => {
  const d = new Date(dateStr);
  return d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", hour12: false });
};

const Messages = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const projectIdParam = searchParams.get("project");
  const dmParam = searchParams.get("dm");

  const [tab, setTab] = useState<"direct" | "projects">(dmParam ? "direct" : projectIdParam ? "projects" : "direct");
  const [chatProjects, setChatProjects] = useState<ChatProject[]>([]);
  const [directChats, setDirectChats] = useState<DirectChat[]>([]);

  const [activeProject, setActiveProject] = useState<string | null>(projectIdParam);
  const [activeDm, setActiveDm] = useState<string | null>(dmParam);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [dmUserName, setDmUserName] = useState("");
  const [dmUserAvatar, setDmUserAvatar] = useState<string | null>(null);
  const [sendError, setSendError] = useState("");
  const [blockedUsers, setBlockedUsers] = useState<Set<string>>(new Set());
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportingUser, setReportingUser] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch blocked users
  useEffect(() => {
    if (!user) return;
    const fetchBlocked = async () => {
      const { data } = await supabase.from("blocked_users").select("blocked_id").eq("blocker_id", user.id);
      setBlockedUsers(new Set(data?.map((b: any) => b.blocked_id) || []));
    };
    fetchBlocked();
  }, [user]);

  // Fetch project chats
  useEffect(() => {
    if (!user) return;
    const fetchChats = async () => {
      const { data: owned } = await supabase.from("projects").select("id, title").eq("owner_id", user.id);
      const { data: bidded } = await supabase.from("bids").select("project_id, projects:project_id(id, title)").eq("bidder_id", user.id).eq("status", "accepted");

      const projectMap = new Map<string, ChatProject>();
      owned?.forEach((p: any) => projectMap.set(p.id, { id: p.id, title: p.title }));
      bidded?.forEach((b: any) => {
        const p = b.projects as any;
        if (p) projectMap.set(p.id, { id: p.id, title: p.title });
      });
      setChatProjects(Array.from(projectMap.values()));
    };
    fetchChats();
  }, [user]);

  // Fetch direct chats (filter out blocked)
  useEffect(() => {
    if (!user) return;
    const fetchDirectChats = async () => {
      const { data } = await supabase
        .from("direct_messages")
        .select("*")
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order("created_at", { ascending: false });

      if (!data) return;

      const chatMap = new Map<string, { last_message: string; last_time: string; unread: number }>();
      data.forEach((m: any) => {
        const otherId = m.sender_id === user.id ? m.receiver_id : m.sender_id;
        if (blockedUsers.has(otherId)) return;
        if (!chatMap.has(otherId)) {
          chatMap.set(otherId, {
            last_message: m.content,
            last_time: m.created_at,
            unread: (!m.is_read && m.receiver_id === user.id) ? 1 : 0,
          });
        } else if (!m.is_read && m.receiver_id === user.id) {
          chatMap.get(otherId)!.unread += 1;
        }
      });

      if (dmParam && !chatMap.has(dmParam) && !blockedUsers.has(dmParam)) {
        chatMap.set(dmParam, { last_message: "", last_time: "", unread: 0 });
      }

      const userIds = Array.from(chatMap.keys());
      if (userIds.length === 0) { setDirectChats([]); return; }

      const { data: profiles } = await supabase.from("profiles_public").select("user_id, full_name, avatar_url").in("user_id", userIds);

      const chats: DirectChat[] = userIds.map((uid) => {
        const prof = profiles?.find((p: any) => p.user_id === uid);
        const chat = chatMap.get(uid)!;
        return { user_id: uid, full_name: prof?.full_name || "مستخدم", avatar_url: prof?.avatar_url || null, ...chat };
      });
      setDirectChats(chats);
    };
    fetchDirectChats();
  }, [user, dmParam, blockedUsers]);

  // Fetch messages for active project chat
  useEffect(() => {
    if (!activeProject || !user) return;
    const fetchMessages = async () => {
      const { data } = await supabase.from("messages").select("*, profiles_public:sender_id(full_name)")
        .eq("project_id", activeProject).order("created_at", { ascending: true });
      setMessages(data || []);
    };
    fetchMessages();

    const channel = supabase
      .channel(`messages-${activeProject}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `project_id=eq.${activeProject}` },
        async (payload) => {
          const { data } = await supabase.from("profiles_public").select("full_name").eq("user_id", payload.new.sender_id).single();
          setMessages(prev => [...prev, { ...payload.new, profiles_public: data }]);
        }
      ).subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [activeProject, user]);

  // Fetch messages for active DM
  useEffect(() => {
    if (!activeDm || !user) return;

    const fetchDmMessages = async () => {
      const { data: prof } = await supabase.from("profiles_public").select("full_name, avatar_url").eq("user_id", activeDm).single();
      setDmUserName(prof?.full_name || "مستخدم");
      setDmUserAvatar(prof?.avatar_url || null);

      const { data } = await supabase
        .from("direct_messages")
        .select("*")
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${activeDm}),and(sender_id.eq.${activeDm},receiver_id.eq.${user.id})`)
        .order("created_at", { ascending: true });
      setMessages(data || []);

      await supabase
        .from("direct_messages")
        .update({ is_read: true } as any)
        .eq("sender_id", activeDm)
        .eq("receiver_id", user.id)
        .eq("is_read", false);
    };
    fetchDmMessages();

    const channel = supabase
      .channel(`dm-${activeDm}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "direct_messages" },
        (payload) => {
          const msg = payload.new as any;
          if ((msg.sender_id === user.id && msg.receiver_id === activeDm) ||
              (msg.sender_id === activeDm && msg.receiver_id === user.id)) {
            setMessages(prev => [...prev, msg]);
          }
        }
      ).subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [activeDm, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const parseErrorMessage = (error: any): string => {
    const msg = error?.message || error?.error_description || String(error);
    if (msg.includes("Daily message limit")) return "وصلت للحد اليومي (50 رسالة). حاول بكرة.";
    if (msg.includes("24 hours")) return "حسابك لسه جديد. لازم يمر 24 ساعة قبل ما تراسل.";
    if (msg.includes("blocked")) return "لا يمكنك مراسلة هذا المستخدم.";
    if (msg.includes("Links are not allowed")) return "غير مسموح بإرسال روابط في الرسائل.";
    if (msg.includes("Phone numbers are not allowed")) return "غير مسموح بمشاركة أرقام هواتف.";
    return "حدث خطأ أثناء إرسال الرسالة.";
  };

  const handleSendProject = async () => {
    if (!newMessage.trim() || !user || !activeProject) return;
    setSending(true);
    setSendError("");
    const { error } = await supabase.from("messages").insert({ project_id: activeProject, sender_id: user.id, content: newMessage.trim() } as any);
    if (error) {
      setSendError(parseErrorMessage(error));
    } else {
      setNewMessage("");
    }
    setSending(false);
  };

  const handleSendDm = async () => {
    if (!newMessage.trim() || !user || !activeDm) return;
    setSending(true);
    setSendError("");
    const { error } = await supabase.from("direct_messages").insert({ sender_id: user.id, receiver_id: activeDm, content: newMessage.trim() } as any);
    if (error) {
      setSendError(parseErrorMessage(error));
    } else {
      setNewMessage("");
    }
    setSending(false);
  };

  const handleSend = activeProject ? handleSendProject : handleSendDm;
  const goBack = () => { setActiveProject(null); setActiveDm(null); setMessages([]); setSendError(""); };

  const handleBlock = async (userId: string) => {
    if (!user) return;
    const { error } = await supabase.from("blocked_users").insert({ blocker_id: user.id, blocked_id: userId } as any);
    if (!error) {
      setBlockedUsers(prev => new Set([...prev, userId]));
      toast.success("تم حظر المستخدم");
      goBack();
    }
  };

  const handleReport = async () => {
    if (!user || !reportingUser || !reportReason.trim()) return;
    await supabase.from("message_reports").insert({
      reporter_id: user.id,
      reported_user_id: reportingUser,
      reason: reportReason.trim(),
      message_type: activeDm ? "direct" : "project",
    } as any);
    toast.success("تم إرسال البلاغ. سيتم مراجعته من الإدارة.");
    setReportDialogOpen(false);
    setReportReason("");
    setReportingUser(null);
  };

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 text-center">
        <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="font-bold text-foreground mb-2">سجل دخول لعرض الرسائل</h3>
        <Link to="/auth"><Button variant="hero">تسجيل الدخول</Button></Link>
      </div>
    );
  }

  // Group messages by date
  const groupMessagesByDate = (msgs: any[]) => {
    const groups: { date: string; messages: any[] }[] = [];
    let currentDate = "";
    msgs.forEach((msg) => {
      const d = new Date(msg.created_at);
      const dateStr = d.toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" });
      if (dateStr !== currentDate) {
        currentDate = dateStr;
        groups.push({ date: dateStr, messages: [msg] });
      } else {
        groups[groups.length - 1].messages.push(msg);
      }
    });
    return groups;
  };

  // Active chat view
  if (activeProject || activeDm) {
    const title = activeProject
      ? chatProjects.find(p => p.id === activeProject)?.title || "محادثة المشروع"
      : dmUserName;
    const subtitle = activeProject ? "محادثة المشروع" : "متصل";
    const otherUserId = activeDm;
    const avatarUrl = activeDm ? dmUserAvatar : null;
    const messageGroups = groupMessagesByDate(messages);

    return (
      <AnimatePresence>
        <motion.div
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ type: "tween", duration: 0.2 }}
          className="fixed inset-0 z-[60] flex flex-col bg-background"
        >
          {/* Header */}
          <div className="bg-primary text-primary-foreground px-3 pt-10 pb-3 shadow-md">
            <div className="flex items-center gap-3">
              <button onClick={goBack} className="p-1.5 rounded-full hover:bg-primary-foreground/10 transition-colors">
                <ArrowRight className="h-5 w-5" />
              </button>
              <Avatar className="h-10 w-10 border-2 border-primary-foreground/20">
                <AvatarImage src={avatarUrl || undefined} />
                <AvatarFallback className="bg-primary-foreground/20 text-primary-foreground font-bold text-sm">
                  {title?.charAt(0) || "؟"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <h2 className="font-bold text-sm line-clamp-1">{title}</h2>
                <p className="text-[10px] opacity-80">{subtitle}</p>
              </div>
              {otherUserId && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="p-1.5 rounded-full hover:bg-primary-foreground/10 transition-colors">
                      <MoreVertical className="h-5 w-5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuItem onClick={() => handleBlock(otherUserId)} className="text-destructive">
                      <Ban className="h-4 w-4 ml-2" /> حظر المستخدم
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => { setReportingUser(otherUserId); setReportDialogOpen(true); }}>
                      <Flag className="h-4 w-4 ml-2" /> إبلاغ
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>

          {/* First-time warning */}
          {messages.length === 0 && activeDm && (
            <div className="mx-3 mt-3 p-3 rounded-xl bg-accent border border-border flex items-start gap-2">
              <ShieldAlert className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground">
                هذه المنصة مخصصة للعمل فقط. لا يُسمح بمشاركة روابط أو أرقام هواتف. أي إساءة ستؤدي لحظر الحساب.
              </p>
            </div>
          )}

          {/* Messages area with chat wallpaper */}
          <div
            className="flex-1 overflow-y-auto px-3 py-3"
            style={{
              backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='0.02'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
            }}
          >
            {messages.length === 0 && (
              <div className="flex justify-center py-10">
                <div className="bg-accent/80 backdrop-blur-sm text-muted-foreground text-xs px-4 py-2 rounded-lg shadow-sm">
                  لا توجد رسائل بعد. ابدأ المحادثة!
                </div>
              </div>
            )}
            {messageGroups.map((group) => (
              <div key={group.date}>
                {/* Date separator */}
                <div className="flex justify-center my-3">
                  <span className="bg-accent/90 backdrop-blur-sm text-accent-foreground text-[10px] px-3 py-1 rounded-lg shadow-sm font-medium">
                    {group.date}
                  </span>
                </div>
                {group.messages.map((msg: any) => {
                  const isMine = msg.sender_id === user.id;
                  return (
                    <div key={msg.id} className={`flex ${isMine ? "justify-start" : "justify-end"} mb-1`}>
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ duration: 0.15 }}
                        className={`relative max-w-[80%] rounded-2xl px-3 py-2 shadow-sm ${
                          isMine
                            ? "bg-primary text-primary-foreground rounded-br-md"
                            : "bg-card border border-border rounded-bl-md"
                        }`}
                      >
                        {/* Sender name for project chats */}
                        {!isMine && activeProject && (
                          <p className="text-[10px] font-bold mb-0.5 opacity-70">
                            {(msg.profiles_public as any)?.full_name}
                          </p>
                        )}
                        <p className="text-[13px] leading-relaxed">{msg.content}</p>
                        <div className={`flex items-center gap-1 justify-end mt-0.5 ${isMine ? "opacity-70" : ""}`}>
                          <span className={`text-[9px] ${isMine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                            {formatMsgTime(msg.created_at)}
                          </span>
                          {isMine && (
                            <CheckCheck className={`h-3 w-3 ${msg.is_read ? "text-blue-300" : "text-primary-foreground/50"}`} />
                          )}
                        </div>
                      </motion.div>
                    </div>
                  );
                })}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input bar */}
          <div className="bg-background border-t border-border px-2 py-2 pb-4">
            {sendError && (
              <div className="mb-2 mx-1 p-2 rounded-xl bg-destructive/10 border border-destructive/20 flex items-start gap-2">
                <ShieldAlert className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                <p className="text-xs text-destructive">{sendError}</p>
              </div>
            )}
            <div className="flex items-end gap-2">
              <div className="flex-1 bg-card border border-border rounded-3xl px-4 py-2.5 focus-within:ring-2 focus-within:ring-primary/30 transition-all">
                <input
                  ref={inputRef}
                  value={newMessage}
                  onChange={e => { setNewMessage(e.target.value); setSendError(""); }}
                  onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleSend()}
                  placeholder="اكتب رسالة..."
                  className="w-full bg-transparent text-sm focus:outline-none placeholder:text-muted-foreground"
                />
              </div>
              <button
                onClick={handleSend}
                disabled={sending || !newMessage.trim()}
                className="h-11 w-11 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0 disabled:opacity-40 hover:brightness-110 active:scale-95 transition-all shadow-md"
              >
                <Send className="h-5 w-5 -rotate-90" />
              </button>
            </div>
          </div>

          {/* Report Dialog */}
          <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>إبلاغ عن مستخدم</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">اكتب سبب البلاغ وسيتم مراجعته من الإدارة</p>
                <select
                  value={reportReason}
                  onChange={e => setReportReason(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-border bg-background text-sm"
                >
                  <option value="">اختر السبب</option>
                  <option value="spam">رسائل مزعجة (سبام)</option>
                  <option value="harassment">تحرش أو إساءة</option>
                  <option value="scam">احتيال</option>
                  <option value="inappropriate">محتوى غير لائق</option>
                  <option value="other">أخرى</option>
                </select>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setReportDialogOpen(false)}>إلغاء</Button>
                <Button variant="destructive" onClick={handleReport} disabled={!reportReason}>إرسال البلاغ</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </motion.div>
      </AnimatePresence>
    );
  }

  // Chat list view
  return (
    <div className="min-h-screen pb-24">
      {/* Header */}
      <div className="bg-primary text-primary-foreground px-4 pt-12 pb-4">
        <h1 className="text-xl font-bold mb-1">الرسائل</h1>
        <p className="text-xs opacity-80">تواصل مع المقاولين وأصحاب المشاريع</p>
      </div>

      {/* Tabs */}
      <div className="px-4 py-3">
        <div className="flex gap-1 bg-secondary/50 rounded-xl p-1">
          <button
            onClick={() => setTab("direct")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-medium transition-all ${tab === "direct" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"}`}
          >
            <Users className="h-4 w-4" /> خاصة
          </button>
          <button
            onClick={() => setTab("projects")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-medium transition-all ${tab === "projects" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"}`}
          >
            <Briefcase className="h-4 w-4" /> المشاريع
          </button>
        </div>
      </div>

      {/* Chat list */}
      {tab === "direct" ? (
        directChats.length === 0 ? (
          <EmptyState icon={<Users className="h-10 w-10 text-accent-foreground" />} title="لا توجد محادثات خاصة" subtitle="ابحث عن مستخدمين في صفحة الاستكشاف وابدأ محادثة" />
        ) : (
          <div className="divide-y divide-border">
            {directChats.map((c, i) => (
              <motion.button
                key={c.user_id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                onClick={() => setActiveDm(c.user_id)}
                className="w-full px-4 py-3 text-right hover:bg-accent/50 transition-colors active:bg-accent flex items-center gap-3"
              >
                <div className="relative">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={c.avatar_url || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary font-bold text-base">
                      {c.full_name?.charAt(0) || "؟"}
                    </AvatarFallback>
                  </Avatar>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <p className="font-bold text-sm text-foreground">{c.full_name}</p>
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap mr-2">
                      {formatTime(c.last_time)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground line-clamp-1 flex-1">
                      {c.last_message || "اضغط لفتح المحادثة"}
                    </p>
                    {(c.unread ?? 0) > 0 && (
                      <span className="bg-primary text-primary-foreground text-[10px] font-bold rounded-full min-w-[20px] h-[20px] flex items-center justify-center px-1.5 mr-2">
                        {c.unread}
                      </span>
                    )}
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        )
      ) : (
        chatProjects.length === 0 ? (
          <EmptyState icon={<Briefcase className="h-10 w-10 text-accent-foreground" />} title="لا توجد محادثات مشاريع" subtitle="عند قبول عرض على مشروعك، ستتمكن من التواصل مع المقاول هنا" />
        ) : (
          <div className="divide-y divide-border">
            {chatProjects.map((p, i) => (
              <motion.button
                key={p.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                onClick={() => setActiveProject(p.id)}
                className="w-full px-4 py-3 text-right hover:bg-accent/50 transition-colors active:bg-accent flex items-center gap-3"
              >
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <Briefcase className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm text-foreground line-clamp-1">{p.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">اضغط لفتح المحادثة</p>
                </div>
              </motion.button>
            ))}
          </div>
        )
      )}
    </div>
  );
};

const EmptyState = ({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) => (
  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
    className="flex flex-col items-center justify-center px-4 py-20 text-center">
    <div className="w-20 h-20 rounded-full bg-accent flex items-center justify-center mb-4">
      {icon}
    </div>
    <h3 className="font-bold text-foreground mb-1">{title}</h3>
    <p className="text-sm text-muted-foreground max-w-[250px]">{subtitle}</p>
  </motion.div>
);

export default Messages;
