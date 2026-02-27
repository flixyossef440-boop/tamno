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
    const { projectId } = await req.json();
    if (!projectId) {
      return new Response(JSON.stringify({ error: "projectId is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: project, error } = await supabase
      .from("projects")
      .select("title, description, category, budget, location")
      .eq("id", projectId)
      .single();

    if (error || !project) {
      return new Response(JSON.stringify({ error: "Project not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const prompt = `أنت مراجع محتوى لمنصة مقاولات عربية. راجع هذا المشروع وحدد:
1. هل المشروع حقيقي وليس سبام؟ (نعم/لا)
2. جودة المحتوى من 1-10
3. ملاحظات مختصرة

المشروع:
العنوان: ${project.title}
الوصف: ${project.description || "لا يوجد"}
التصنيف: ${project.category}
الميزانية: ${project.budget || "غير محدد"}
الموقع: ${project.location || "غير محدد"}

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

    const aiData = await aiResponse.json();
    const content = aiData.choices?.[0]?.message?.content || "";

    // Parse AI response
    let reviewResult = { is_real: true, score: 5, notes: "لم يتم المراجعة" };
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) reviewResult = JSON.parse(jsonMatch[0]);
    } catch {
      reviewResult.notes = content;
    }

    // Update project with AI review
    await supabase.from("projects").update({
      ai_review_score: reviewResult.score,
      ai_review_notes: reviewResult.notes,
      is_approved: reviewResult.is_real && reviewResult.score >= 4,
    }).eq("id", projectId);

    return new Response(JSON.stringify({ success: true, review: reviewResult }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
