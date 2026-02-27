import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Bell, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

const Notifications = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchNotifications = async () => {
      const { data } = await supabase.from("notifications").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
      setNotifications(data || []);
      setLoading(false);
    };
    fetchNotifications();

    // Realtime subscription for new notifications
    const channel = supabase
      .channel("notifications-realtime")
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${user.id}`,
      }, (payload) => {
        setNotifications(prev => [payload.new as any, ...prev]);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const markAsRead = async (id: string) => {
    await supabase.from("notifications").update({ is_read: true } as any).eq("id", id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
  };

  const markAllRead = async () => {
    await supabase.from("notifications").update({ is_read: true } as any).eq("user_id", user!.id).eq("is_read", false);
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
  };

  const handleNotificationClick = (n: any) => {
    if (!n.is_read) markAsRead(n.id);
    if (n.link) navigate(n.link);
  };

  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return "منذ دقائق";
    if (hours < 24) return `منذ ${hours} ساعة`;
    return `منذ ${Math.floor(hours / 24)} يوم`;
  };

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 text-center">
        <Bell className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="font-bold text-foreground mb-2">سجل دخول لعرض الإشعارات</h3>
        <Link to="/auth"><Button variant="hero">تسجيل الدخول</Button></Link>
      </div>
    );
  }

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="min-h-screen bg-background">
      <div className="px-4 pt-12 pb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">الإشعارات</h1>
            {unreadCount > 0 && <p className="text-xs text-muted-foreground">{unreadCount} غير مقروء</p>}
          </div>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" onClick={markAllRead} className="text-xs text-primary">
              <Check className="h-4 w-4" /> قراءة الكل
            </Button>
          )}
        </div>
      </div>

      <div className="px-4 space-y-2 pb-8">
        {loading ? (
          <p className="text-center text-muted-foreground py-10">جاري التحميل...</p>
        ) : notifications.length === 0 ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 rounded-2xl bg-accent flex items-center justify-center mb-4">
              <Bell className="h-10 w-10 text-accent-foreground" />
            </div>
            <h3 className="font-bold text-foreground mb-1">لا توجد إشعارات</h3>
            <p className="text-sm text-muted-foreground">ستظهر هنا عند تلقي تحديثات على مشاريعك</p>
          </motion.div>
        ) : (
          notifications.map((n: any, i: number) => (
            <motion.button key={n.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
              onClick={() => handleNotificationClick(n)}
              className={`w-full text-right bg-card rounded-2xl border p-4 transition-colors ${n.is_read ? "border-border" : "border-primary/30 bg-primary/5"}`}>
              <div className="flex items-start gap-3">
                <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${n.is_read ? "bg-transparent" : "bg-primary"}`} />
                <div className="flex-1">
                  <p className="text-sm font-bold text-foreground">{n.title}</p>
                  {n.body && <p className="text-xs text-muted-foreground mt-1">{n.body}</p>}
                  <p className="text-[10px] text-muted-foreground mt-2">{timeAgo(n.created_at)}</p>
                </div>
              </div>
            </motion.button>
          ))
        )}
      </div>
    </div>
  );
};

export default Notifications;
