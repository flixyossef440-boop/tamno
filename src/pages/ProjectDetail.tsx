import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight, MapPin, Clock, DollarSign, User, Star, Send, Loader2, CheckCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link, useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/components/ui/sonner";
import ReputationScore from "@/components/ReputationScore";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

const ProjectDetail = () => {
  const { id } = useParams();
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState<any>(null);
  const [owner, setOwner] = useState<any>(null);
  const [bids, setBids] = useState<any[]>([]);
  const [media, setMedia] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [bidPrice, setBidPrice] = useState("");
  const [bidDuration, setBidDuration] = useState("");
  const [bidMessage, setBidMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Rating form
  const [showRatingForm, setShowRatingForm] = useState(false);
  const [rating, setRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      const { data: proj } = await supabase.from("projects").select("*").eq("id", id).maybeSingle();
      setProject(proj);
      if (proj) {
        const [ownerRes, bidsRes, mediaRes, reviewsRes] = await Promise.all([
          supabase.from("profiles_public").select("*").eq("user_id", proj.owner_id).maybeSingle(),
          supabase.from("bids").select("*").eq("project_id", id).order("created_at", { ascending: false }),
          supabase.from("project_media").select("*").eq("project_id", id).order("created_at", { ascending: true }),
          supabase.from("reviews").select("*").eq("project_id", id).order("created_at", { ascending: false }),
        ]);
        setOwner(ownerRes.data);
        
        // Fetch bidder names separately
        const bidsData = bidsRes.data || [];
        const bidderIds = [...new Set(bidsData.map((b: any) => b.bidder_id))];
        if (bidderIds.length > 0) {
          const { data: bidderProfiles } = await supabase.from("profiles_public").select("user_id, full_name").in("user_id", bidderIds);
          const nameMap = new Map(bidderProfiles?.map((p: any) => [p.user_id, p.full_name]) || []);
          setBids(bidsData.map((b: any) => ({ ...b, profiles: { full_name: nameMap.get(b.bidder_id) || "مستخدم" } })));
        } else {
          setBids([]);
        }
        setMedia(mediaRes.data || []);
        
        // Fetch reviewer names separately (no FK relationship)
        const reviewsData = reviewsRes.data || [];
        const reviewerIds = [...new Set(reviewsData.map((r: any) => r.reviewer_id))];
        if (reviewerIds.length > 0) {
          const { data: reviewerProfiles } = await supabase.from("profiles_public").select("user_id, full_name").in("user_id", reviewerIds);
          const reviewerMap = new Map(reviewerProfiles?.map((p: any) => [p.user_id, p.full_name]) || []);
          setReviews(reviewsData.map((r: any) => ({ ...r, reviewer: { full_name: reviewerMap.get(r.reviewer_id) || "مستخدم" } })));
        } else {
          setReviews([]);
        }
      }
      setLoading(false);
    };
    fetchData();
  }, [id]);

  // Check if current user already reviewed
  useEffect(() => {
    if (user && reviews.length > 0) {
      setHasReviewed(reviews.some(r => r.reviewer_id === user.id));
    }
  }, [user, reviews]);

  const handleSubmitBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { toast.error("يجب تسجيل الدخول أولاً"); navigate("/auth"); return; }
    setSubmitting(true);
    const { data: bidData, error } = await supabase.from("bids").insert({
      project_id: id,
      bidder_id: user.id,
      price: parseFloat(bidPrice),
      duration_days: parseInt(bidDuration),
      message: bidMessage || null,
    } as any).select("id").single();
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("تم تقديم عرضك بنجاح!");
      setBidPrice(""); setBidDuration(""); setBidMessage("");
      
      // Trigger AI review
      if (bidData) {
        try {
          await supabase.functions.invoke("ai-review-bid", {
            body: { bidId: bidData.id },
          });
        } catch (e) {
          console.log("AI bid review skipped:", e);
        }
      }
      
      const { data: refreshedBids } = await supabase.from("bids").select("*").eq("project_id", id).order("created_at", { ascending: false });
      const rBids = refreshedBids || [];
      const rIds = [...new Set(rBids.map((b: any) => b.bidder_id))];
      if (rIds.length > 0) {
        const { data: profs } = await supabase.from("profiles_public").select("user_id, full_name").in("user_id", rIds);
        const nm = new Map(profs?.map((p: any) => [p.user_id, p.full_name]) || []);
        setBids(rBids.map((b: any) => ({ ...b, profiles: { full_name: nm.get(b.bidder_id) || "مستخدم" } })));
      } else { setBids([]); }
    }
    setSubmitting(false);
  };

  const handleAcceptBid = async (bidId: string) => {
    const { error } = await supabase.from("bids").update({ status: "accepted" } as any).eq("id", bidId);
    if (error) { toast.error(error.message); return; }
    await supabase.from("projects").update({ status: "in_progress" } as any).eq("id", id);
    toast.success("تم قبول العرض!");
    const { data: proj } = await supabase.from("projects").select("*").eq("id", id).single();
    setProject(proj);
    const { data: refreshedBids2 } = await supabase.from("bids").select("*").eq("project_id", id).order("created_at", { ascending: false });
    const rBids2 = refreshedBids2 || [];
    const rIds2 = [...new Set(rBids2.map((b: any) => b.bidder_id))];
    if (rIds2.length > 0) {
      const { data: profs2 } = await supabase.from("profiles_public").select("user_id, full_name").in("user_id", rIds2);
      const nm2 = new Map(profs2?.map((p: any) => [p.user_id, p.full_name]) || []);
      setBids(rBids2.map((b: any) => ({ ...b, profiles: { full_name: nm2.get(b.bidder_id) || "مستخدم" } })));
    } else { setBids([]); }
  };

  const handleMarkComplete = async () => {
    const { error } = await supabase.from("projects").update({ status: "completed" } as any).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("تم تحديد المشروع كمكتمل!");
    setProject((prev: any) => ({ ...prev, status: "completed" }));
  };

  const handleDeleteProject = async () => {
    if (!id) return;
    // Delete related media from storage and DB
    const { data: mediaItems } = await supabase.from("project_media").select("*").eq("project_id", id);
    if (mediaItems && mediaItems.length > 0) {
      await supabase.from("project_media").delete().eq("project_id", id);
    }
    // Delete bids
    await supabase.from("bids").delete().eq("project_id", id);
    // Delete the project
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) {
      toast.error("حدث خطأ أثناء حذف المشروع: " + error.message);
      return;
    }
    toast.success("تم حذف المشروع بنجاح");
    navigate("/my-projects");
  };

  const handleSubmitReview = async () => {
    if (!user || !project || rating === 0) return;
    
    // Find the accepted bidder to review
    const acceptedBid = bids.find(b => b.status === "accepted");
    if (!acceptedBid) { toast.error("لا يوجد مقاول مقبول لتقييمه"); return; }
    
    const reviewedId = project.owner_id === user.id ? acceptedBid.bidder_id : project.owner_id;
    
    setSubmittingReview(true);
    const { error } = await supabase.from("reviews").insert({
      project_id: id,
      reviewer_id: user.id,
      reviewed_id: reviewedId,
      rating,
      comment: reviewComment || null,
    } as any);
    
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("تم إرسال التقييم بنجاح!");
      setShowRatingForm(false);
      setHasReviewed(true);
      const { data: newReviews } = await supabase.from("reviews").select("*").eq("project_id", id).order("created_at", { ascending: false });
      const newReviewerIds = [...new Set((newReviews || []).map((r: any) => r.reviewer_id))];
      if (newReviewerIds.length > 0) {
        const { data: rProfiles } = await supabase.from("profiles_public").select("user_id, full_name").in("user_id", newReviewerIds);
        const rMap = new Map(rProfiles?.map((p: any) => [p.user_id, p.full_name]) || []);
        setReviews((newReviews || []).map((r: any) => ({ ...r, reviewer: { full_name: rMap.get(r.reviewer_id) || "مستخدم" } })));
      } else {
        setReviews([]);
      }
    }
    setSubmittingReview(false);
  };

  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return "منذ دقائق";
    if (hours < 24) return `منذ ${hours} ساعة`;
    return `منذ ${Math.floor(hours / 24)} يوم`;
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">جاري التحميل...</div>;
  if (!project) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">المشروع غير موجود</div>;

  const isOwner = user?.id === project.owner_id;
  const isAdmin = role === "admin";
  const acceptedBid = bids.find(b => b.status === "accepted");
  const isBidder = acceptedBid?.bidder_id === user?.id;
  const canReview = project.status === "completed" && (isOwner || isBidder) && !hasReviewed;

  return (
    <div className="min-h-screen bg-background">
      <div className="px-4 pt-12 pb-4">
        <Link to="/projects" className="inline-flex items-center gap-2 text-sm text-muted-foreground mb-4">
          <ArrowRight className="h-4 w-4" />
          المشاريع
        </Link>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="px-4 space-y-4 pb-8">
        <div className="bg-card rounded-2xl border border-border p-5 shadow-card space-y-4">
          <div>
            <Badge variant="outline" className={`text-[10px] mb-2 ${
              project.status === "open" ? "bg-green-100 text-green-700 border-green-200" :
              project.status === "in_progress" ? "bg-primary/10 text-primary border-primary/20" :
              "bg-muted text-muted-foreground border-border"
            }`}>
              {project.status === "open" ? "مفتوح" : project.status === "in_progress" ? "قيد التنفيذ" : "مكتمل"}
            </Badge>
            <h1 className="text-lg font-bold text-foreground leading-relaxed">{project.title}</h1>
          </div>

          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            {project.budget && <span className="flex items-center gap-1"><DollarSign className="h-3.5 w-3.5" /> {project.budget.toLocaleString()} ج.م</span>}
            {project.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {project.location}</span>}
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {timeAgo(project.created_at)}</span>
          </div>

          {project.description && <p className="text-sm text-muted-foreground leading-relaxed">{project.description}</p>}

          {/* Media Gallery */}
          {media.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-border">
              <p className="text-xs font-semibold text-foreground">صور وفيديوهات المشروع</p>
              <div className="grid grid-cols-3 gap-2">
                {media.map((item: any) => (
                  <div key={item.id} className="aspect-square rounded-xl overflow-hidden border border-border">
                    {item.media_type === "image" ? (
                      <img src={item.url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <video src={item.url} controls className="w-full h-full object-cover" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {owner && (
            <div className="flex items-center gap-3 pt-2 border-t border-border">
              <Link to={`/user/${project.owner_id}`} className="flex items-center gap-3 flex-1">
                <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
                  <User className="h-5 w-5 text-accent-foreground" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground hover:text-primary">{owner.full_name || "مستخدم"}</p>
                  <p className="text-[10px] text-muted-foreground">صاحب المشروع</p>
                </div>
              </Link>
              {user && user.id !== project.owner_id && (
                <Link to={`/messages?dm=${project.owner_id}`}>
                  <Button variant="outline" size="sm" className="text-xs rounded-xl">محادثة</Button>
                </Link>
              )}
            </div>
          )}

          {/* Mark as Complete button */}
          {isOwner && project.status === "in_progress" && (
            <Button variant="hero" size="sm" className="w-full" onClick={handleMarkComplete}>
              <CheckCircle className="h-4 w-4" />
              تحديد المشروع كمكتمل
            </Button>
          )}

          {/* Delete Project button */}
          {isOwner && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="w-full text-destructive border-destructive/30 hover:bg-destructive/10">
                  <Trash2 className="h-4 w-4" />
                  حذف المشروع
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>هل أنت متأكد من حذف المشروع؟</AlertDialogTitle>
                  <AlertDialogDescription>
                    سيتم حذف المشروع وجميع العروض المرتبطة به نهائيًا. لا يمكن التراجع عن هذا الإجراء.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>إلغاء</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeleteProject} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    حذف نهائيًا
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          {acceptedBid && (
            <div className="flex gap-2 pt-2 border-t border-border">
              <Link to={`/disputes/new?project=${id}`} className="flex-1">
                <Button variant="outline" size="sm" className="w-full text-xs">فتح شكوى</Button>
              </Link>
            </div>
          )}
        </div>

        {/* Reviews Section */}
        {(reviews.length > 0 || canReview) && (
          <div className="space-y-3">
            <h2 className="font-bold text-foreground">التقييمات ({reviews.length})</h2>
            
            {reviews.map((review: any, i: number) => (
              <motion.div key={review.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="bg-card rounded-2xl border border-border p-4 shadow-card">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-bold text-foreground">{(review.reviewer as any)?.full_name || "مستخدم"}</p>
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map(s => (
                      <Star key={s} className={`h-3.5 w-3.5 ${s <= review.rating ? "text-yellow-500 fill-yellow-500" : "text-muted-foreground"}`} />
                    ))}
                  </div>
                </div>
                {review.comment && <p className="text-xs text-muted-foreground">{review.comment}</p>}
                <p className="text-[10px] text-muted-foreground mt-2">{timeAgo(review.created_at)}</p>
              </motion.div>
            ))}

            {/* Rating Form */}
            {canReview && !showRatingForm && (
              <Button variant="outline" className="w-full rounded-xl" onClick={() => setShowRatingForm(true)}>
                <Star className="h-4 w-4" />
                أضف تقييمك
              </Button>
            )}

            {showRatingForm && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="bg-card rounded-2xl border border-border p-5 shadow-card space-y-4">
                <h3 className="font-bold text-foreground">قيّم التجربة</h3>
                
                <div className="flex justify-center gap-2">
                  {[1, 2, 3, 4, 5].map(s => (
                    <button key={s} type="button" onClick={() => setRating(s)} className="p-1">
                      <Star className={`h-8 w-8 transition-colors ${s <= rating ? "text-yellow-500 fill-yellow-500" : "text-muted-foreground"}`} />
                    </button>
                  ))}
                </div>

                <textarea rows={3} value={reviewComment} onChange={e => setReviewComment(e.target.value)}
                  placeholder="اكتب تعليقك على التجربة (اختياري)..."
                  className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />

                <div className="flex gap-2">
                  <Button variant="hero" className="flex-1" onClick={handleSubmitReview} disabled={submittingReview || rating === 0}>
                    {submittingReview && <Loader2 className="h-4 w-4 animate-spin" />}
                    إرسال التقييم
                  </Button>
                  <Button variant="outline" onClick={() => setShowRatingForm(false)}>إلغاء</Button>
                </div>
              </motion.div>
            )}
          </div>
        )}

        {/* Bids */}
        <div>
          <h2 className="font-bold text-foreground mb-3">العروض المقدمة ({bids.length})</h2>
          {bids.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">لا توجد عروض بعد. كن أول من يقدم عرضًا!</p>
          ) : (
            <div className="space-y-3">
              {bids.map((bid: any, i: number) => (
                <motion.div key={bid.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                  className="bg-card rounded-2xl border border-border p-4 shadow-card">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Link to={`/user/${bid.bidder_id}`} className="w-9 h-9 rounded-xl bg-accent flex items-center justify-center text-lg">👷</Link>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <Link to={`/user/${bid.bidder_id}`} className="text-sm font-bold text-foreground hover:text-primary">{(bid.profiles as any)?.full_name || "مستخدم"}</Link>
                          <ReputationScore userId={bid.bidder_id} compact />
                        </div>
                          <Badge variant="outline" className={`text-[10px] ${bid.status === "accepted" ? "bg-green-100 text-green-700" : bid.status === "rejected" ? "bg-red-100 text-red-700" : "bg-muted text-muted-foreground"}`}>
                            {bid.status === "accepted" ? "مقبول" : bid.status === "rejected" ? "مرفوض" : "قيد المراجعة"}
                          </Badge>
                      </div>
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-bold text-primary">{bid.price?.toLocaleString()} ج.م</p>
                      <p className="text-[10px] text-muted-foreground">{bid.duration_days} يوم</p>
                    </div>
                  </div>
                  {bid.message && <p className="text-xs text-muted-foreground leading-relaxed">{bid.message}</p>}
                  {isOwner && bid.status === "pending" && (
                    <div className="flex gap-2 mt-3">
                      <Button variant="hero" size="sm" className="flex-1 text-xs" onClick={() => handleAcceptBid(bid.id)}>قبول العرض</Button>
                      <Link to={`/messages?dm=${bid.bidder_id}`}>
                        <Button variant="outline" size="sm" className="text-xs">محادثة</Button>
                      </Link>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Submit Bid (only if not owner) */}
        {!isOwner && project.status === "open" && (
          <form onSubmit={handleSubmitBid} className="bg-card rounded-2xl border border-border p-5 shadow-card space-y-3">
            <h3 className="font-bold text-foreground">قدم عرضك</h3>
            <div className="grid grid-cols-2 gap-3">
              <input type="number" required value={bidPrice} onChange={e => setBidPrice(e.target.value)} placeholder="السعر (ج.م)" dir="ltr"
                className="h-12 px-4 rounded-xl border border-border bg-background text-sm text-left focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
              <input type="number" required value={bidDuration} onChange={e => setBidDuration(e.target.value)} placeholder="المدة (يوم)" dir="ltr"
                className="h-12 px-4 rounded-xl border border-border bg-background text-sm text-left focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
            </div>
            <textarea rows={3} value={bidMessage} onChange={e => setBidMessage(e.target.value)} placeholder="اكتب رسالة مع عرضك..."
              className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
            <Button variant="hero" size="lg" className="w-full" type="submit" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <Send className="h-4 w-4" />
              تقديم العرض
            </Button>
          </form>
        )}
      </motion.div>
    </div>
  );
};

export default ProjectDetail;
