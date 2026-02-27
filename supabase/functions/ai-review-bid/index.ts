import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { bidId } = await req.json();
    if (!bidId) {
      return new Response(JSON.stringify({ error: "bidId is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch bid with project info
    const { data: bid, error: bidError } = await supabase
      .from("bids")
      .select("id, price, duration_days, message, project_id")
      .eq("id", bidId)
      .single();

    if (bidError || !bid) {
      return new Response(JSON.stringify({ error: "Bid not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: project } = await supabase
      .from("projects")
      .select("title, category, budget, duration_days")
      .eq("id", bid.project_id)
      .single();

    const prompt = `أنت مراجع محتوى لمنصة مقاولات عربية. راجع هذا العرض المقدم على مشروع وحدد:
1. هل العرض حقيقي وجاد وليس سبام؟ (نعم/لا)
2. جودة العرض من 1-10
3. ملاحظات مختصرة

المشروع:
العنوان: ${project?.title || "غير معروف"}
التصنيف: ${project?.category || "غير محدد"}
الميزانية المتوقعة: ${project?.budget || "غير محدد"}
المدة المتوقعة: ${project?.duration_days || "غير محدد"} يوم

العرض المقدم:
السعر: ${bid.price} ج.م
المدة: ${bid.duration_days} يوم
الرسالة: ${bid.message || "لا توجد رسالة"}

قيّم العرض بناءً على:
- هل السعر منطقي مقارنة بالميزانية؟
- هل المدة معقولة؟
- هل الرسالة احترافية وليست سبام؟
- هل يبدو عرضاً جاداً من مقاول حقيقي؟

أجب بتنسيق JSON فقط:
{"is_real": true/false, "score": 1-10, "notes": "ملاحظاتك"}`;

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${Deno.env.get("LOVABLE_API_KEY")}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
      }),
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      console.error("AI gateway error:", aiResponse.status, errText);
      // Auto-approve on AI failure
      await supabase.from("bids").update({
        is_approved: true,
        ai_review_score: 5,
        ai_review_notes: "تمت الموافقة تلقائياً - خطأ في المراجعة",
      }).eq("id", bidId);
      return new Response(JSON.stringify({ success: true, review: { is_real: true, score: 5, notes: "Auto-approved" } }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiData = await aiResponse.json();
    const content = aiData.choices?.[0]?.message?.content || "";

    let reviewResult = { is_real: true, score: 5, notes: "لم يتم المراجعة" };
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) reviewResult = JSON.parse(jsonMatch[0]);
    } catch {
      reviewResult.notes = content;
    }

    await supabase.from("bids").update({
      ai_review_score: reviewResult.score,
      ai_review_notes: reviewResult.notes,
      is_approved: reviewResult.is_real && reviewResult.score >= 4,
    }).eq("id", bidId);

    return new Response(JSON.stringify({ success: true, review: reviewResult }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
