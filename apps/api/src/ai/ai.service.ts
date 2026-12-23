import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../prisma/prisma.service";

export interface AiChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AiChatRequest {
  message: string;
  history?: AiChatMessage[];
  companion?: "bella" | "mochi";
  context?: {
    path?: string;
  };
}

export interface UserLearningSnapshot {
  userId: number;
  name: string;
  currentScore: number;
  targetScore: number;
  streak: number;
  stage: number;
  dueVocabCount: number;
  activeErrorCount: number;
}

@Injectable()
export class AiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  extractUserIdFromAuthHeader(authHeader?: string): number | null {
    if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
    const token = authHeader.slice(7).trim();
    if (!token) return null;
    try {
      const payload: any = this.jwtService.verify(token);
      const id = Number(payload?.sub ?? payload?.userId ?? payload?.id);
      return Number.isInteger(id) && id > 0 ? id : null;
    } catch {
      return null;
    }
  }

  private async getUserSnapshot(userId: number | null): Promise<UserLearningSnapshot | null> {
    if (!userId) return null;
    try {
      const now = new Date();
      const [user, dueVocabCount, errorRows] = await Promise.all([
        this.prisma.user.findUnique({
          where: { id: userId },
          include: { profile: true },
        }),
        this.prisma.userVocabularyProgress.count({
          where: {
            userId,
            status: { not: "MASTERED" },
            nextReview: { lte: now },
          },
        }),
        this.prisma.$queryRawUnsafe<Array<{ cnt: number }>>(
          `SELECT COUNT(*)::int AS cnt FROM error_logs WHERE user_id = $1 AND status = 'active'`,
          userId,
        ).catch(() => [{ cnt: 0 }]),
      ]);

      if (!user) return null;
      return {
        userId,
        name: user.fullName || user.email.split("@")[0],
        currentScore: user.profile?.currentScore ?? 0,
        targetScore: user.profile?.targetScore ?? 650,
        streak: user.profile?.streak ?? 0,
        stage: user.profile?.currentStage ?? 1,
        dueVocabCount,
        activeErrorCount: errorRows?.[0]?.cnt ?? 0,
      };
    } catch {
      return null;
    }
  }

  async getMascotTips(userId: number | null, currentPath?: string) {
    const snap = await this.getUserSnapshot(userId);
    const tips: Array<{ companion: "bella" | "mochi"; text: string; actionHref?: string }> = [];

    if (snap) {
      if (snap.dueVocabCount > 0) {
        tips.push({
          companion: "mochi",
          text: `Meo~ Có ${snap.dueVocabCount} từ vựng đến hạn ôn SRS nè ${snap.name}!`,
          actionHref: "/dashboard/review",
        });
      }
      if (snap.activeErrorCount > 0) {
        tips.push({
          companion: "bella",
          text: `Sổ tay có ${snap.activeErrorCount} câu sai chờ xử lý, ôn lại cùng BELLA nhé!`,
          actionHref: "/dashboard/error-log",
        });
      }
      if (snap.streak > 0) {
        tips.push({
          companion: "bella",
          text: `Tuyệt vời! Chuỗi học ${snap.streak} ngày liên tiếp rồi đó! 🔥`,
          actionHref: "/dashboard/streak",
        });
      } else {
        tips.push({
          companion: "mochi",
          text: `Làm 1 bài ngắn hôm nay để kích hoạt Streak ngay nào! ✨`,
          actionHref: "/dashboard/practice",
        });
      }
    }

    if (currentPath?.includes("grammar")) {
      tips.push({
        companion: "bella",
        text: "Mẹo Part 5: Nhìn trước & sau chỗ trống để xác định từ loại cực nhanh!",
        actionHref: "/dashboard/grammar/reference",
      });
    } else if (currentPath?.includes("listening")) {
      tips.push({
        companion: "mochi",
        text: "Nghe Part 2 nhớ bắt từ để hỏi Who/Where/When đầu câu nha~ 🎧",
      });
    } else if (currentPath?.includes("reading")) {
      tips.push({
        companion: "bella",
        text: "Part 7: Đọc câu hỏi trước rồi mới quét từ khóa trong đoạn văn nhé!",
      });
    }

    tips.push(
      {
        companion: "bella",
        text: "Chào bạn! Cần giải thích ngữ pháp hay tra từ vựng cứ bấm vào mình nhé! 🤖",
      },
      {
        companion: "mochi",
        text: "Mochi luôn chạy cổ vũ bạn chinh phục mục tiêu TOEIC! 🐾✨",
      },
    );

    return {
      success: true,
      tips,
      snapshot: snap,
    };
  }

  async chat(userId: number | null, dto: AiChatRequest) {
    const message = (dto.message || "").trim();
    if (!message) {
      return {
        success: true,
        reply: "Bạn hãy nhập câu hỏi về TOEIC, từ vựng hoặc ngữ pháp để mình hỗ trợ nhé!",
        companion: dto.companion || "bella",
        provider: "bella-smart-ai",
        suggestions: [],
      };
    }

    const companion = dto.companion === "mochi" ? "mochi" : "bella";
    const snap = await this.getUserSnapshot(userId);
    const systemPrompt = this.buildSystemPrompt(companion, snap, dto.context?.path);

    // 1. Try Google Gemini API if configured
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (geminiKey) {
      const geminiReply = await this.callGemini(geminiKey, systemPrompt, dto.history || [], message);
      if (geminiReply) {
        return {
          success: true,
          reply: geminiReply,
          companion,
          provider: "gemini",
          suggestions: this.inferSuggestions(message, snap),
        };
      }
    }

    // 2. Try OpenAI API if configured
    const openaiKey = process.env.OPENAI_API_KEY?.trim();
    if (openaiKey) {
      const openaiReply = await this.callOpenAi(openaiKey, systemPrompt, dto.history || [], message);
      if (openaiReply) {
        return {
          success: true,
          reply: openaiReply,
          companion,
          provider: "openai",
          suggestions: this.inferSuggestions(message, snap),
        };
      }
    }

    // 3. Built-in Smart TOEIC AI Tutor Fallback (always works reliably without external keys)
    const fallbackReply = await this.generateSmartToeicReply(message, companion, snap, dto.context?.path);
    return {
      success: true,
      reply: fallbackReply,
      companion,
      provider: "bella-smart-ai",
      suggestions: this.inferSuggestions(message, snap),
    };
  }

  private buildSystemPrompt(
    companion: "bella" | "mochi",
    snap: UserLearningSnapshot | null,
    path?: string,
  ): string {
    const persona =
      companion === "mochi"
        ? "Bạn là Mochi — mèo AI trợ lý học TOEIC dễ thương, vui vẻ, hay khích lệ nhẹ nhàng (dùng biểu tượng cảm xúc vừa phải)."
        : "Bạn là BELLA — trợ lý AI gia sư TOEIC thông minh, thân thiện, súc tích và chính xác.";

    const userContext = snap
      ? `Học viên: ${snap.name}, Điểm hiện tại: ${snap.currentScore}/990, Mục tiêu: ${snap.targetScore}, Chặng ${snap.stage}, Streak: ${snap.streak} ngày, Từ vựng đến hạn SRS: ${snap.dueVocabCount}, Câu sai chưa giải quyết: ${snap.activeErrorCount}.`
      : "Học viên đang trải nghiệm nền tảng TOEIC-AI.";

    const pageInfo = path ? `Người dùng đang ở trang: ${path}.` : "";

    return `${persona}
Nhiệm vụ: Trả lời các câu hỏi về từ vựng TOEIC, ngữ pháp (Part 5 & 6), mẹo nghe/đọc (Part 1-7), và tư vấn lộ trình học ngắn gọn, rõ ràng bằng tiếng Việt (giữ ví dụ tiếng Anh chuẩn TOEIC). Trình bày ngắn gọn trong 3-8 dòng, dễ đọc.
${userContext}
${pageInfo}`;
  }

  private async callGemini(
    apiKey: string,
    systemPrompt: string,
    history: AiChatMessage[],
    message: string,
  ): Promise<string | null> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const contents = [
        ...history.slice(-6).map((h) => ({
          role: h.role === "assistant" ? "model" : "user",
          parts: [{ text: h.content }],
        })),
        { role: "user", parts: [{ text: message }] },
      ];

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 600,
          },
        }),
      });
      clearTimeout(timeout);

      if (!res.ok) return null;
      const data: any = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      return typeof text === "string" && text.trim() ? text.trim() : null;
    } catch {
      return null;
    }
  }

  private async callOpenAi(
    apiKey: string,
    systemPrompt: string,
    history: AiChatMessage[],
    message: string,
  ): Promise<string | null> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature: 0.7,
          max_tokens: 600,
          messages: [
            { role: "system", content: systemPrompt },
            ...history.slice(-6).map((h) => ({ role: h.role, content: h.content })),
            { role: "user", content: message },
          ],
        }),
      });
      clearTimeout(timeout);

      if (!res.ok) return null;
      const data: any = await res.json();
      const text = data?.choices?.[0]?.message?.content;
      return typeof text === "string" && text.trim() ? text.trim() : null;
    } catch {
      return null;
    }
  }

  private async generateSmartToeicReply(
    rawMessage: string,
    companion: "bella" | "mochi",
    snap: UserLearningSnapshot | null,
    currentPath?: string,
  ): Promise<string> {
    const lower = rawMessage.toLowerCase();
    const prefix = companion === "mochi" ? "Meo~ " : "";

    // 1. Vocabulary lookup if asking about a word
    const wordMatch = rawMessage.match(/(?:nghĩa|từ|tra|word|define)\s+["']?([a-zA-Z-]{2,30})["']?/i)
      || (/^[a-zA-Z-]{2,25}$/.test(rawMessage.trim()) ? [null, rawMessage.trim()] : null);

    if (wordMatch && wordMatch[1]) {
      const term = wordMatch[1].trim();
      const found = await this.prisma.vocabulary.findMany({
        where: {
          OR: [
            { english: { equals: term, mode: "insensitive" } },
            { english: { contains: term, mode: "insensitive" } },
          ],
        },
        take: 3,
      });

      if (found.length > 0) {
        const lines = found.map(
          (w) =>
            `• **${w.english}** ${w.pronounce || ""} (${w.type || "n/v"}): ${w.vietnamese || "Chưa có nghĩa"}${w.example ? `\n  Ví dụ: _${w.example}_` : ""}`,
        );
        return `${prefix}Mình tìm thấy trong kho từ vựng TOEIC cho bạn nè:\n${lines.join("\n")}`;
      }
    }

    // 2. Grammar & Part 5 tips
    if (/(ngữ pháp|grammar|part 5|part 6|thì|tense|từ loại|mệnh đề|đảo ngữ|điều kiện)/i.test(lower)) {
      if (/(thì|tense)/i.test(lower)) {
        return `${prefix}**Mẹo chọn thì cực nhanh trong TOEIC Part 5:**\n1. Nhìn **dấu hiệu thời gian**: _since/for/already/recently_ → Hiện tại hoàn thành; _last/ago/yesterday_ → Quá khứ đơn.\n2. Câu có **by the time / before + S + V(s/es)** → Vế còn lại thường là Tương lai hoàn thành (**will have + V3/ed**).\n3. Nếu là lịch trình cố định/sự thật → Hiện tại đơn.`;
      }
      if (/(từ loại|word form|danh từ|tính từ|trạng từ)/i.test(lower)) {
        return `${prefix}**Công thức đoán từ loại Part 5 trong 3 giây:**\n• **Mạo từ (a/an/the) / Tính từ sở hữu + ___ + Giới từ** → Chọn **Danh từ (Noun)**.\n• **Be / Linking Verb + ___** → Chọn **Tính từ (Adjective)**.\n• **Trợ động từ + ___ + Động từ chính (V3/V-ing/V-inf)** → Chọn **Trạng từ (Adv, -ly)**.\n• Bạn có thể mở Sổ tay ngữ pháp để xem bảng đầy đủ nhé!`;
      }
      return `${prefix}**Chiến thuật chinh phục Ngữ pháp Part 5 & 6:**\n• Đọc nhanh 4 đáp án trước để phân biệt: câu hỏi **Từ loại** (cùng gốc từ) hay **Từ vựng/Ngữ nghĩa**.\n• Kiểm tra hòa hợp Chủ ngữ – Động từ, Bị động (be + V3/ed) và Giới từ đi kèm.\n• Hãy thử làm 10 câu Luyện tập Ngữ pháp ngay để hệ thống tự ghi lỗi sai nếu có nhé!`;
    }

    // 3. Listening tips
    if (/(nghe|listening|part 1|part 2|part 3|part 4|audio)/i.test(lower)) {
      return `${prefix}**Bí quyết tăng điểm Listening TOEIC:**\n• **Part 1 (Tranh)**: Quan sát người/vật trước, loại ngay đáp án có danh từ không xuất hiện trong ảnh hoặc sai thì bị động (*is being V3*).\n• **Part 2 (Hỏi - Đáp)**: Nghe kỹ **từ để hỏi đầu câu** (*Who, Where, When, Why, How*); cảnh giác các đáp án lặp lại từ giống câu hỏi (thường là bẫy!).\n• **Part 3 & 4**: Đọc lướt câu hỏi và 3–4 từ khóa trước khi băng chạy.`;
    }

    // 4. Reading / Part 7 tips
    if (/(đọc|reading|part 7|skimming|scanning|đoạn văn)/i.test(lower)) {
      return `${prefix}**Chiến thuật Reading Part 7 tiết kiệm thời gian:**\n• Dùng **Skimming** (đọc câu chủ đề) cho câu hỏi ý chính (*What is the purpose of...?*).\n• Dùng **Scanning** quét tên riêng, ngày tháng, con số cho câu hỏi chi tiết.\n• Canh tốc độ: Part 5 (~10 phút), Part 6 (~8 phút), dành ~55 phút cho Part 7.`;
    }

    // 5. Study plan / Personal progress coaching
    if (/(lộ trình|kế hoạch|học gì|hôm nay|điểm|mục tiêu|tiến độ|gợi ý|recommend)/i.test(lower)) {
      if (snap) {
        const gap = Math.max(0, snap.targetScore - snap.currentScore);
        return `${prefix}Chào **${snap.name}**! Hiện bạn đang ở mức **${snap.currentScore}/${snap.targetScore}** (còn ${gap} điểm nữa, Streak **${snap.streak} ngày**):\n1. ${snap.dueVocabCount > 0 ? `Ưu tiên ôn **${snap.dueVocabCount} từ SRS đến hạn** ngay hôm nay.` : "Học thêm 1 bài từ vựng mới để giữ nhịp!"}\n2. ${snap.activeErrorCount > 0 ? `Giải quyết **${snap.activeErrorCount} câu sai** trong Sổ tay AI để tránh mất điểm lặp lại.` : "Làm 1 phiên Practice Part 5 hoặc Listening Part 2."}\n3. Cuối tuần làm 1 Mini/Full Test để đo lại điểm thực tế nhé!`;
      }
      return `${prefix}**Lộ trình 3 bước mỗi ngày (30–45 phút):**\n1. 10 phút: Học & ôn 20 từ vựng SRS.\n2. 15 phút: Luyện 1 bài Ngữ pháp hoặc Reading/Listening theo Chặng.\n3. 10 phút: Mở Sổ tay câu sai để ôn lại lỗi hay gặp.`;
    }

    // 6. Friendly greeting / general TOEIC assistant
    const contextHint = currentPath?.includes("vocabulary")
      ? "Bạn đang ở khu vực Từ vựng — hãy gõ một từ tiếng Anh bất kỳ (vd: `negotiate`) để mình tra nhanh cho nhé!"
      : currentPath?.includes("mock-test")
      ? "Chúc bạn làm bài thi thật bình tĩnh và đạt điểm cao nhé! 💪"
      : "Bạn có thể hỏi mình về **nghĩa từ vựng**, **mẹo Part 1–7**, **công thức ngữ pháp**, hoặc **gợi ý bài học hôm nay**!";

    return `${prefix}Mình là **${companion === "mochi" ? "Mochi 🐾" : "BELLA AI 🤖"}**, bạn đồng hành luyện thi TOEIC cùng bạn!\n${contextHint}`;
  }

  private inferSuggestions(message: string, snap: UserLearningSnapshot | null) {
    const lower = message.toLowerCase();
    const suggestions: Array<{ label: string; href: string }> = [];

    if (/(từ vựng|vocab|srs|nghĩa|tra)/i.test(lower)) {
      suggestions.push({ label: "Mở Từ vựng & SRS", href: "/dashboard/vocabulary" });
    }
    if (/(ngữ pháp|grammar|part 5|part 6)/i.test(lower)) {
      suggestions.push({ label: "Sổ tay Ngữ pháp", href: "/dashboard/grammar/reference" });
      suggestions.push({ label: "Làm bài tập Ngữ pháp", href: "/dashboard/grammar/exercises" });
    }
    if (/(nghe|listening)/i.test(lower)) {
      suggestions.push({ label: "Luyện Listening", href: "/dashboard/listening" });
    }
    if (/(đọc|reading|part 7)/i.test(lower)) {
      suggestions.push({ label: "Luyện Reading", href: "/dashboard/reading" });
    }
    if (snap && snap.activeErrorCount > 0) {
      suggestions.push({ label: `Sổ tay câu sai (${snap.activeErrorCount})`, href: "/dashboard/error-log" });
    }
    if (suggestions.length === 0) {
      suggestions.push({ label: "Xem gợi ý lộ trình AI", href: "/dashboard/recommendations" });
    }
    return suggestions.slice(0, 3);
  }
}
