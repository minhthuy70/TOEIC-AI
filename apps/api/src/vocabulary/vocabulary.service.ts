import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { PointsService } from '../points/points.service';
import { LevelsService } from '../levels/levels.service';

import { LearnDto } from './dto/learn.dto';
import { ReviewDto } from './dto/review.dto';

@Injectable()
export class VocabularyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pointsService: PointsService,
    private readonly levelsService: LevelsService,
  ) {}

  // =====================================================
  // PRIVATE HELPERS
  // =====================================================

  private async getProfile(userId: number) {
    const profile = await this.prisma.userProfile.findUnique({
      where: {
        userId,
      },
    });

    if (!profile) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    return profile;
  }

  private getStage(score: number): number {
    if (score >= 800) return 5;
    if (score >= 650) return 4;
    if (score >= 500) return 3;
    if (score >= 300) return 2;
    return 1;
  }

  private getProfileStage(profile: { currentStage?: number | null; currentScore?: number | null }): number {
    // Prefer explicitly assigned stage (from onboarding/placement/admin)
    if (profile.currentStage && profile.currentStage >= 1 && profile.currentStage <= 5) {
      return profile.currentStage;
    }
    return this.getProfileStage(profile);
  }

  private async getStreak(userId: number): Promise<number> {
    const progress = await this.prisma.userVocabularyProgress.findMany({
      where: {
        userId,
        learnedAt: { not: null },
      },
      select: {
        learnedAt: true,
      },
      orderBy: {
        learnedAt: 'desc',
      },
    });

    if (progress.length === 0) return 0;

    const dates = new Set(
      progress.map((p) => {
        const d = new Date(p.learnedAt!);
        return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
      })
    );

    let streak = 0;
    const current = new Date();
    current.setHours(0, 0, 0, 0);

    // Check if user has learned anything today or yesterday to start counting
    const todayStr = `${current.getFullYear()}-${current.getMonth() + 1}-${current.getDate()}`;
    current.setDate(current.getDate() - 1);
    const yesterdayStr = `${current.getFullYear()}-${current.getMonth() + 1}-${current.getDate()}`;

    if (!dates.has(todayStr) && !dates.has(yesterdayStr)) {
      return 0;
    }

    let checkDate = dates.has(todayStr) ? new Date() : current;
    checkDate.setHours(0, 0, 0, 0);

    while (true) {
      const dateStr = `${checkDate.getFullYear()}-${checkDate.getMonth() + 1}-${checkDate.getDate()}`;
      if (dates.has(dateStr)) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    return streak;
  }

  // =====================================================
  // HEALTH CHECK
  // =====================================================

  async healthCheck() {
    const totalWords = await this.prisma.vocabulary.count();

    return {
      success: true,
      totalWords,
    };
  }

  // =====================================================
  // DASHBOARD
  // =====================================================

  async getDashboard(userId: number) {
    const profile = await this.getProfile(userId);

    const stage = this.getProfileStage(profile);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalWords,
      learnedToday,
      learning,
      review,
      mastered,
      totalLearned,
      totalStageWords,
    ] = await Promise.all([
      this.prisma.vocabulary.count(),

      this.prisma.userVocabularyProgress.count({
        where: {
          userId,
          learnedAt: {
            gte: today,
          },
        },
      }),

      this.prisma.userVocabularyProgress.count({
        where: {
          userId,
          status: 'LEARNING',
        },
      }),

      this.prisma.userVocabularyProgress.count({
        where: {
          userId,
          status: 'REVIEW',
        },
      }),

      this.prisma.userVocabularyProgress.count({
        where: {
          userId,
          status: 'MASTERED',
        },
      }),

      this.prisma.userVocabularyProgress.count({
        where: {
          userId,
        },
      }),

      this.prisma.vocabulary.count({
        where: {
          stage,
        },
      }),
    ]);

    return {
      success: true,

      stage,

      currentScore: profile.currentScore,

      targetScore: profile.targetScore,

      totalWords,

      totalLearned,

      totalStageWords,

      learnedToday,

      dailyGoal: 20,

      remainToday: Math.max(20 - learnedToday, 0),

      learning,

      review,

      mastered,

      progress:
        totalStageWords === 0
          ? 0
          : Math.round((totalLearned / totalStageWords) * 100),
    };
  }

  // =====================================================
  // TOPICS
  // =====================================================

  async getTopics(userId: number) {
    // Lấy tất cả từ vựng group theo topic để đếm tổng số từ
    const allTopics = await this.prisma.vocabulary.groupBy({
      by: ['topic'],
      _count: {
        id: true,
      },
      orderBy: {
        topic: 'asc',
      },
    });

    // Lấy tiến độ học của user
    const userProgress = await this.prisma.userVocabularyProgress.findMany({
      where: {
        userId,
        status: { not: 'NEW' }, // Đã học
      },
      select: {
        vocabulary: {
          select: {
            topic: true
          }
        }
      }
    });

    // Đếm số từ đã học theo từng topic
    const progressMap: Record<string, number> = {};
    for (const p of userProgress) {
      const topic = p.vocabulary?.topic;
      if (topic) {
        progressMap[topic] = (progressMap[topic] || 0) + 1;
      }
    }

    return allTopics.map((item, index) => {
      const topicName = item.topic || "Khác";
      const words = item._count.id;
      const done = item.topic ? (progressMap[item.topic] || 0) : 0;
      
      // Auto-assign colors and icons dynamically
      const colors = [
        "from-blue-600 to-blue-500",
        "from-cyan-600 to-cyan-500",
        "from-green-600 to-green-500",
        "from-purple-600 to-purple-500",
        "from-pink-600 to-pink-500",
        "from-orange-600 to-orange-500",
        "from-yellow-600 to-yellow-500",
        "from-indigo-600 to-indigo-500",
      ];
      
      const icons = ["🏢", "✈️", "🏦", "📊", "👥", "🚢", "🤝", "💻", "📚", "🛒", "🏥", "🏭", "🏠", "🎨", "🎬", "🎵"];

      return {
        id: index + 1,
        label: topicName,
        icon: icons[index % icons.length],
        words,
        done,
        color: colors[index % colors.length],
      };
    });
  }

  // =====================================================
  // LIST WORDS
  // =====================================================

  async getWords(
    page = 1,
    limit = 20,
    topic?: string,
  ) {
    const where = topic
      ? {
          topic,
        }
      : {};

    const [items, total] = await Promise.all([
      this.prisma.vocabulary.findMany({
        where,

        skip: (page - 1) * limit,

        take: limit,

        orderBy: {
          id: 'asc',
        },
      }),

      this.prisma.vocabulary.count({
        where,
      }),
    ]);

    return {
      success: true,

      total,

      page,

      limit,

      totalPages: Math.ceil(total / limit),

      items,
    };
  }

  // =====================================================
  // WORD DETAIL
  // =====================================================

  async getWord(id: number) {
    const word = await this.prisma.vocabulary.findUnique({
      where: {
        id,
      },
    });

    if (!word) {
      throw new NotFoundException('Không tìm thấy từ vựng');
    }

    return word;
  }
  // =====================================================
  // TODAY LEARNING
  // =====================================================

  async today(userId: number) {
    const profile = await this.getProfile(userId);

    const stage = this.getProfileStage(profile);

    // ------------------------------------
    // Ưu tiên từ cần ôn
    // ------------------------------------

    const reviewWords =
      await this.prisma.userVocabularyProgress.findMany({
        where: {
          userId,
          nextReview: {
            lte: new Date(),
          },
        },

        include: {
          vocabulary: true,
        },

        orderBy: {
          nextReview: 'asc',
        },

        take: 10,
      });

    if (reviewWords.length > 0) {
      return {
        success: true,
        mode: 'REVIEW',
        words: reviewWords.map((item) => ({
          ...item.vocabulary,
          isReview: true,
        })),
      };
    }

    // ------------------------------------
    // Kiểm tra mục tiêu hôm nay
    // ------------------------------------

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const learnedToday =
      await this.prisma.userVocabularyProgress.count({
        where: {
          userId,
          learnedAt: {
            gte: today,
          },
        },
      });

    const remain = Math.max(20 - learnedToday, 0);

    if (remain === 0) {
      return {
        success: true,
        mode: 'DONE_TODAY',
        words: [],
      };
    }

    // ------------------------------------
    // Lấy danh sách đã học
    // ------------------------------------

    const learned =
      await this.prisma.userVocabularyProgress.findMany({
        where: {
          userId,
        },

        select: {
          vocabularyId: true,
        },
      });

    const learnedIds = learned.map(
      (item) => item.vocabularyId,
    );

    // ------------------------------------
    // Từ mới
    // ------------------------------------

    const newWords =
      await this.prisma.vocabulary.findMany({
        where: {
          stage,

          id: {
            notIn: learnedIds,
          },
        },

        orderBy: {
          id: 'asc',
        },

        take: remain,
      });

    if (newWords.length > 0) {
      return {
        success: true,
        mode: 'NEW',

        words: newWords.map((item) => ({
          ...item,
          isReview: false,
        })),
      };
    }

    // ------------------------------------
    // Không còn từ mới
    // ------------------------------------

    const practiceWords =
      await this.prisma.vocabulary.findMany({
        where: {
          stage,
        },

        take: 10,

        orderBy: {
          id: 'asc',
        },
      });

    return {
      success: true,

      mode: 'PRACTICE',

      words: practiceWords.map((item) => ({
        ...item,
        isReview: false,
      })),
    };
  }

  // =====================================================
  // LEARN WORDS
  // (Giữ tương thích API cũ)
  // =====================================================

  async learnWords(userId: number) {
    return this.today(userId);
  }

  // =====================================================
  // SAVE LEARNING
  // =====================================================

  async learn(dto: LearnDto) {
    const exist =
      await this.prisma.userVocabularyProgress.findUnique({
        where: {
          userId_vocabularyId: {
            userId: dto.userId!,
            vocabularyId: dto.vocabularyId,
          },
        },
      });

    const now = new Date();
    const nextReview = new Date(
      now.getTime() + 30 * 60 * 1000,
    );

    if (exist) {
      if (exist.status !== 'NEW') {
        return {
          success: true,
          message: 'Đã học từ này trước đó',
        };
      }

      await this.prisma.userVocabularyProgress.update({
        where: {
          id: exist.id,
        },
        data: {
          status: 'LEARNING',
          reviewLevel: 1,
          reviewCount: 1,
          learnedAt: now,
          lastReview: now,
          nextReview,
        },
      });

      return {
        success: true,
        message: 'Đã cập nhật tiến trình học',
        reviewLevel: 1,
        nextReview,
      };
    }

    await this.prisma.userVocabularyProgress.create({
      data: {
        userId: dto.userId!,
        vocabularyId: dto.vocabularyId,
        status: 'LEARNING',
        reviewLevel: 1,
        reviewCount: 1,
        learnedAt: now,
        lastReview: now,
        nextReview,
      },
    });

    // Award points for learning vocabulary
    await this.pointsService.awardPoints(
      dto.userId!,
      'vocabulary_learn',
      'vocabulary',
      dto.vocabularyId
    );

    // Award XP for learning vocabulary
    await this.levelsService.awardXp(
      dto.userId!,
      'vocabulary_learn',
      'vocabulary',
      dto.vocabularyId
    );

    return {
      success: true,

      message: 'Đã lưu tiến trình học',

      reviewLevel: 1,

      nextReview,
    };
  }
    // =====================================================
  // REVIEW WORD
  // =====================================================

  async review(dto: ReviewDto) {
    const progress =
      await this.prisma.userVocabularyProgress.findUnique({
        where: {
          userId_vocabularyId: {
            userId: dto.userId!,
            vocabularyId: dto.vocabularyId,
          },
        },
        include: {
          vocabulary: true,
        },
      });

   if (!progress) {
  return {
    success: false,
    message: 'Từ này chưa được học',
  };
}

if (
  progress.status !== 'MASTERED' &&
  progress.nextReview &&
  progress.nextReview > new Date()
) {
  return {
    success: false,
    message: 'Chưa đến thời gian ôn tập',
  };
}

const nextLevel = Math.min(progress.reviewLevel + 1, 8);
const nextReview = new Date();

    switch (nextLevel) {
      case 2: // 3 hours
        nextReview.setHours(nextReview.getHours() + 3);
        break;

      case 3: // 10 hours
        nextReview.setHours(nextReview.getHours() + 10);
        break;

      case 4: // 24 hours
        nextReview.setHours(nextReview.getHours() + 24);
        break;

      case 5: // 3 days
        nextReview.setDate(nextReview.getDate() + 3);
        break;

      case 6: // 5 days
        nextReview.setDate(nextReview.getDate() + 5);
        break;

      case 7: // 20 days
        nextReview.setDate(nextReview.getDate() + 20);
        break;

      default: // Mastered or fallback
        nextReview.setDate(nextReview.getDate() + 20);
        break;
    }

    const status =
      nextLevel >= 8
        ? 'MASTERED'
        : 'REVIEW';

    await this.prisma.userVocabularyProgress.update({
      where: {
        userId_vocabularyId: {
          userId: dto.userId!,
          vocabularyId: dto.vocabularyId,
        },
      },

      data: {
        reviewLevel: nextLevel,

        reviewCount: {
          increment: 1,
        },

        lastReview: new Date(),

        nextReview,

        status,
      },
    });

    // Award points for reviewing vocabulary
    await this.pointsService.awardPoints(
      dto.userId!,
      'vocabulary_review',
      'vocabulary',
      dto.vocabularyId
    );

    // Award XP for reviewing vocabulary
    await this.levelsService.awardXp(
      dto.userId!,
      'vocabulary_review',
      'vocabulary',
      dto.vocabularyId
    );

    return {
      success: true,

      reviewLevel: nextLevel,

      status,

      nextReview,
    };
  }

  // =====================================================
  // SRS DASHBOARD
  // =====================================================

  async getSrsStatus(userId: number) {
    const profile = await this.getProfile(userId);

    const stage = this.getProfileStage(profile);

    const now = new Date();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      learnedToday,
      totalLearned,
      reviewNow,
      masteredCount,
      learningCount,
      totalStageWords,
      learnedStage,
      nextReviewRecord,
      levelStats,
      streak,
    ] = await Promise.all([

      this.prisma.userVocabularyProgress.count({
        where: {
          userId,
          learnedAt: {
            gte: today,
          },
        },
      }),

      this.prisma.userVocabularyProgress.count({
        where: {
          userId,
        },
      }),

      this.prisma.userVocabularyProgress.count({
        where: {
          userId,
          status: { not: 'MASTERED' },
          nextReview: {
            lte: now,
          },
        },
      }),

      this.prisma.userVocabularyProgress.count({
        where: {
          userId,
          status: 'MASTERED',
        },
      }),

      this.prisma.userVocabularyProgress.count({
        where: {
          userId,
          status: {
            in: ['LEARNING', 'REVIEW'],
          },
        },
      }),

      this.prisma.vocabulary.count({
        where: {
          stage,
        },
      }),

      this.prisma.userVocabularyProgress.count({
        where: {
          userId,
          vocabulary: {
            stage,
          },
        },
      }),

      this.prisma.userVocabularyProgress.findFirst({
        where: {
          userId,
          status: { not: 'MASTERED' },
          nextReview: {
            gt: now,
          },
        },
        orderBy: {
          nextReview: 'asc',
        },
      }),

      this.prisma.userVocabularyProgress.groupBy({
        by: ['reviewLevel'],
        where: {
          userId,
          status: { not: 'MASTERED' },
        },
        _count: {
          id: true,
        },
      }),
      this.getStreak(userId),
    ]);

    const srsLevels: Record<string, number> = {};

    levelStats.forEach((item) => {
      srsLevels[`level_${item.reviewLevel}`] =
        item._count.id;
    });

    return {
      success: true,

      stage,

      currentScore: profile.currentScore,

      targetScore: profile.targetScore,

      dailyGoal: 20,

      learnedToday,

      remainToday: Math.max(
        20 - learnedToday,
        0,
      ),

      totalLearned,

      learningCount,

      masteredCount,

      reviewNow,

      nextReview:
        nextReviewRecord?.nextReview ?? null,

      totalStageWords,

      learnedStage,

      progress:
        totalStageWords === 0
          ? 0
          : Math.round(
              (learnedStage / totalStageWords) *
                100,
            ),

      srsLevels,
      streak,
    };
  }

  // =====================================================
  // LESSONS
  // =====================================================

  async getLessons(userId: number) {
    const profile = await this.getProfile(userId);
    const stage = this.getProfileStage(profile);

    // Get all vocabulary words in the stage sorted by ID ascending
    const words = await this.prisma.vocabulary.findMany({
      where: { stage },
      orderBy: { id: 'asc' },
      select: { id: true },
    });

    // Get user's progress for this stage
    const progress = await this.prisma.userVocabularyProgress.findMany({
      where: {
        userId,
        vocabulary: { stage },
        status: { not: 'NEW' },
      },
      select: { vocabularyId: true },
    });

    const learnedSet = new Set(progress.map((p) => p.vocabularyId));

    const totalWords = words.length;
    const lessonsCount = Math.ceil(totalWords / 20);
    const lessons: any[] = [];

    let previousCompleted = true; // Lesson 1 is always unlocked because index 0 previous is true

    for (let i = 0; i < lessonsCount; i++) {
      const lessonNumber = i + 1;
      const lessonWords = words.slice(i * 20, (i + 1) * 20);
      
      const totalInLesson = lessonWords.length;
      const learnedInLesson = lessonWords.filter((w) => learnedSet.has(w.id)).length;
      const isCompleted = learnedInLesson === totalInLesson && totalInLesson > 0;

      let status: 'completed' | 'in_progress' | 'locked' = 'locked';
      if (isCompleted) {
        status = 'completed';
      } else if (previousCompleted) {
        status = 'in_progress';
      }

      lessons.push({
        lessonNumber,
        totalWords: totalInLesson,
        learnedWords: learnedInLesson,
        status,
      });

      previousCompleted = isCompleted;
    }

    return {
      success: true,
      stage,
      totalLessons: lessonsCount,
      lessons,
    };
  }

  async getLessonWords(userId: number, lessonNumber: number) {
    const profile = await this.getProfile(userId);
    const stage = this.getProfileStage(profile);

    const words = await this.prisma.vocabulary.findMany({
      where: { stage },
      orderBy: { id: 'asc' },
    });

    const totalWords = words.length;
    const lessonsCount = Math.ceil(totalWords / 20);

    if (lessonNumber < 1 || lessonNumber > lessonsCount) {
      throw new NotFoundException('Không tìm thấy bài học');
    }

    const lessonWords = words.slice((lessonNumber - 1) * 20, lessonNumber * 20);
    const wordIds = lessonWords.map((w) => w.id);

    const progress = await this.prisma.userVocabularyProgress.findMany({
      where: {
        userId,
        vocabularyId: { in: wordIds },
      },
    });

    const progressMap = new Map(progress.map((p) => [p.vocabularyId, p]));

    const wordsWithProgress = lessonWords.map((w) => {
      const prog = progressMap.get(w.id);
      return {
        ...w,
        status: prog?.status || 'NEW',
        reviewLevel: prog?.reviewLevel || 0,
        learnedAt: prog?.learnedAt || null,
        nextReview: prog?.nextReview || null,
        isReview: (prog && prog.nextReview) ? prog.nextReview <= new Date() && prog.status !== 'MASTERED' : false,
      };
    });

    return {
      success: true,
      lessonNumber,
      words: wordsWithProgress,
    };
  }

  // =====================================================
  // SRS REVIEW LEVELS
  // =====================================================

  async getReviewLevels(userId: number) {
    const now = new Date();

    const progress = await this.prisma.userVocabularyProgress.findMany({
      where: {
        userId,
        status: { not: 'MASTERED' },
        nextReview: { lte: now },
      },
      select: {
        reviewLevel: true,
      },
    });

    // We have 7 levels:
    // 1: 30 minutes, 2: 3 hours, 3: 10 hours, 4: 24 hours, 5: 3 days, 6: 5 days, 7: 20 days
    const counts = {
      level_1: 0,
      level_2: 0,
      level_3: 0,
      level_4: 0,
      level_5: 0,
      level_6: 0,
      level_7: 0,
    };

    progress.forEach((p) => {
      const key = `level_${p.reviewLevel}`;
      if (key in counts) {
        counts[key as keyof typeof counts]++;
      }
    });

    return {
      success: true,
      levels: [
        { level: 1, label: '30 phút', icon: '🔔', count: counts.level_1 },
        { level: 2, label: '3 giờ', icon: '⏰', count: counts.level_2 },
        { level: 3, label: '10 giờ', icon: '🌙', count: counts.level_3 },
        { level: 4, label: '24 giờ', icon: '📅', count: counts.level_4 },
        { level: 5, label: '3 ngày', icon: '🗓️', count: counts.level_5 },
        { level: 6, label: '5 ngày', icon: '🔄', count: counts.level_6 },
        { level: 7, label: '20 ngày', icon: '✅', count: counts.level_7 },
      ],
    };
  }

  async getReviewWords(userId: number, level: number) {
    const now = new Date();

    const progress = await this.prisma.userVocabularyProgress.findMany({
      where: {
        userId,
        reviewLevel: level,
        status: { not: 'MASTERED' },
        nextReview: { lte: now },
      },
      include: {
        vocabulary: true,
      },
      orderBy: {
        nextReview: 'asc',
      },
    });

    return {
      success: true,
      level,
      words: progress.map((p) => ({
        ...p.vocabulary,
        status: p.status,
        reviewLevel: p.reviewLevel,
        nextReview: p.nextReview,
        isReview: true,
      })),
    };
  }

  // =====================================================
  // FILTERED VOCABULARY
  // =====================================================

  async getWordsFiltered(
    userId: number,
    query: {
      stage?: number;
      topic?: string;
      search?: string;
      sort?: 'alphabet_asc' | 'alphabet_desc' | 'learned_asc' | 'learned_desc' | 'review_asc' | 'review_desc';
      page?: number;
      limit?: number;
      status?: string;
      srsLevel?: number;
    },
  ) {
    const profile = await this.getProfile(userId);
    const userMaxStage = this.getProfileStage(profile);

    const page = Number(query.page ?? 1);
    const limit = Number(query.limit ?? 20);
    const sort = query.sort || 'alphabet_asc';

    // Build Prisma where conditions
    const where: any = {};

    // Filter by stage: if not specified or "all" stage, query all stages up to userMaxStage
    if (query.stage) {
      const requestedStage = Number(query.stage);
      where.stage = requestedStage <= userMaxStage ? requestedStage : userMaxStage;
    } else {
      where.stage = { lte: userMaxStage };
    }

    if (query.topic) {
      where.topic = query.topic;
    }

    if (query.search) {
      const searchLower = query.search.trim().toLowerCase();
      where.OR = [
        { english: { contains: searchLower, mode: 'insensitive' } },
        { vietnamese: { contains: searchLower, mode: 'insensitive' } },
      ];
    }

    const isProgressSort = sort !== 'alphabet_asc' && sort !== 'alphabet_desc';

    if (isProgressSort) {
      const progWhere: any = { userId };
      if (query.status && query.status !== 'NEW') progWhere.status = query.status;
      if (query.srsLevel) progWhere.reviewLevel = Number(query.srsLevel);
      progWhere.vocabulary = { ...where }; // Apply stage, topic, search to vocabulary relation

      // If user wants 'NEW' words but sorts by learned/review date, it makes no sense as NEW words don't have progress.
      // We will just return empty if they force status=NEW and sort by progress dates.
      if (query.status === 'NEW') {
        return { success: true, total: 0, page, limit, totalPages: 0, items: [] };
      }

      const progOrderBy: any = {};
      if (sort === 'learned_asc') progOrderBy.learnedAt = 'asc';
      if (sort === 'learned_desc') progOrderBy.learnedAt = 'desc';
      if (sort === 'review_asc') progOrderBy.nextReview = 'asc';
      if (sort === 'review_desc') progOrderBy.nextReview = 'desc';

      const [progs, total] = await Promise.all([
        this.prisma.userVocabularyProgress.findMany({
          where: progWhere,
          orderBy: progOrderBy,
          skip: (page - 1) * limit,
          take: limit,
          include: { vocabulary: true },
        }),
        this.prisma.userVocabularyProgress.count({
          where: progWhere,
        }),
      ]);

      const itemsWithProgress = progs.map((p) => ({
        ...p.vocabulary,
        status: p.status,
        reviewLevel: p.reviewLevel,
        learnedAt: p.learnedAt,
        nextReview: p.nextReview,
        notes: p.notes,
        customExample: p.customExample,
        isReview: (p.nextReview) ? p.nextReview <= new Date() && p.status !== 'MASTERED' : false,
      }));

      return {
        success: true,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        items: itemsWithProgress,
      };
    }

    // Default Alphabetical Sort Logic (also handles 'NEW' status filter)
    const progressFilter: any = { userId };
    let hasProgressFilter = false;
    if (query.status && query.status !== 'NEW') {
      progressFilter.status = query.status;
      hasProgressFilter = true;
    }
    if (query.srsLevel) {
      progressFilter.reviewLevel = Number(query.srsLevel);
      hasProgressFilter = true;
    }

    if (query.status === 'NEW') {
      where.progresses = { none: { userId } };
    } else if (hasProgressFilter) {
      where.progresses = { some: progressFilter };
    }

    const orderBy = { english: sort === 'alphabet_desc' ? 'desc' as const : 'asc' as const };

    const [items, total] = await Promise.all([
      this.prisma.vocabulary.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy,
      }),
      this.prisma.vocabulary.count({
        where,
      }),
    ]);

    // Fetch user progress for these returned items
    const itemIds = items.map((item) => item.id);
    const progress = await this.prisma.userVocabularyProgress.findMany({
      where: {
        userId,
        vocabularyId: { in: itemIds },
      },
    });

    const progressMap = new Map(progress.map((p) => [p.vocabularyId, p]));

    const itemsWithProgress = items.map((w) => {
      const prog = progressMap.get(w.id);
      return {
        ...w,
        status: prog?.status || 'NEW',
        reviewLevel: prog?.reviewLevel || 0,
        learnedAt: prog?.learnedAt || null,
        nextReview: prog?.nextReview || null,
        notes: prog?.notes || null,
        customExample: prog?.customExample || null,
        isReview: (prog && prog.nextReview) ? prog.nextReview <= new Date() && prog.status !== 'MASTERED' : false,
      };
    });

    return {
      success: true,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      items: itemsWithProgress,
    };
  }

  // =====================================================
  // VOCABULARY NOTES & EXAMPLES
  // =====================================================

  async updateNotes(userId: number, vocabularyId: number, notes: string | null, customExample: string | null) {
    const exist = await this.prisma.userVocabularyProgress.findUnique({
      where: {
        userId_vocabularyId: {
          userId,
          vocabularyId,
        },
      },
    });

    if (!exist) {
      // Create progress if it doesn't exist, though typically they edit learned words
      await this.prisma.userVocabularyProgress.create({
        data: {
          userId,
          vocabularyId,
          status: 'NEW',
          notes,
          customExample,
        },
      });
    } else {
      await this.prisma.userVocabularyProgress.update({
        where: { id: exist.id },
        data: {
          notes,
          customExample,
        },
      });
    }

    return {
      success: true,
      message: 'Đã cập nhật ghi chú thành công',
    };
  }

  // =====================================================
  // BULK OPERATIONS
  // =====================================================

  async bulkResetProgress(userId: number, vocabularyIds: number[], action: 'reset' | 'delete') {
    if (action === 'delete') {
      await this.prisma.userVocabularyProgress.deleteMany({
        where: {
          userId,
          vocabularyId: { in: vocabularyIds },
        },
      });
    } else {
      await this.prisma.userVocabularyProgress.updateMany({
        where: {
          userId,
          vocabularyId: { in: vocabularyIds },
        },
        data: {
          status: 'NEW',
          reviewLevel: 0,
          reviewCount: 0,
          learnedAt: null,
          lastReview: null,
          nextReview: null,
        },
      });
    }

    return {
      success: true,
      message: `Đã ${action === 'delete' ? 'xóa' : 'đặt lại'} tiến trình ${vocabularyIds.length} từ vựng`,
    };
  }

  // =====================================================
  // STATISTICS
  // =====================================================

  async getStatistics(userId: number) {
    const profile = await this.getProfile(userId);
    const stage = this.getProfileStage(profile);

    // 1. Vocabulary Growth (Group by learnedAt)
    const allProgress = await this.prisma.userVocabularyProgress.findMany({
      where: {
        userId,
        learnedAt: { not: null },
      },
      select: {
        learnedAt: true,
        status: true,
        reviewLevel: true,
        reviewCount: true,
        vocabulary: {
          select: {
            topic: true,
          }
        }
      },
      orderBy: {
        learnedAt: 'asc',
      }
    });

    const growthMap: Record<string, number> = {};
    let cumulative = 0;
    allProgress.forEach(p => {
      if (p.learnedAt) {
        const dateStr = p.learnedAt.toISOString().split('T')[0];
        growthMap[dateStr] = (growthMap[dateStr] || 0) + 1;
      }
    });

    const growthData = Object.keys(growthMap).map(date => {
      cumulative += growthMap[date];
      return {
        date,
        newWords: growthMap[date],
        totalWords: cumulative
      };
    });

    // 2. SRS Level Distribution
    const srsDistributionMap: Record<string, number> = {
      '1': 0, '2': 0, '3': 0, '4': 0, '5': 0, '6': 0, '7': 0, '8': 0 // 8 is Mastered
    };
    
    let totalReviews = 0;
    let totalLevels = 0; // Sum of levels to estimate success/accuracy
    let masteredCount = 0;

    const topicStats: Record<string, { total: number, mastered: number, learning: number }> = {};

    allProgress.forEach(p => {
      srsDistributionMap[p.reviewLevel.toString()] = (srsDistributionMap[p.reviewLevel.toString()] || 0) + 1;
      
      totalReviews += (p.reviewCount || 0);
      totalLevels += p.reviewLevel;

      if (p.status === 'MASTERED') masteredCount++;

      // Topic Mastery
      if (p.vocabulary?.topic) {
        const topic = p.vocabulary.topic;
        if (!topicStats[topic]) {
          topicStats[topic] = { total: 0, mastered: 0, learning: 0 };
        }
        topicStats[topic].total++;
        if (p.status === 'MASTERED') {
          topicStats[topic].mastered++;
        } else {
          topicStats[topic].learning++;
        }
      }
    });

    const srsDistribution = Object.keys(srsDistributionMap).map(level => ({
      level: level === '8' ? 'Thành thạo' : `Cấp độ ${level}`,
      count: srsDistributionMap[level]
    }));

    // 3. Topic Mastery Breakdown & Weak Topics
    const topicsBreakdown = Object.keys(topicStats).map(topic => {
      const stats = topicStats[topic];
      return {
        topic,
        total: stats.total,
        mastered: stats.mastered,
        learning: stats.learning,
        masteryRate: stats.total > 0 ? Math.round((stats.mastered / stats.total) * 100) : 0
      };
    }).sort((a, b) => b.masteryRate - a.masteryRate);

    const weakTopics = [...topicsBreakdown].sort((a, b) => a.masteryRate - b.masteryRate).slice(0, 3);

    // 4. Rates (Mocked based on review count and levels)
    // If a user has high levels with low review counts, they are accurate.
    // Optimal reviews for level 8 is 8.
    const expectedReviews = totalLevels; 
    let accuracyRate = 100;
    let successRate = 100;
    
    if (totalReviews > 0) {
      // Very rough approximation: 
      // If reviewCount is much higher than reviewLevel, it means they failed often.
      const ratio = expectedReviews / (totalReviews === 0 ? 1 : totalReviews);
      accuracyRate = Math.min(Math.round(ratio * 100), 100);
      successRate = Math.min(Math.round((ratio + 0.1) * 100), 100); // usually success > accuracy slightly
    }

    const retentionRate = allProgress.length > 0 
      ? Math.round((masteredCount / allProgress.length) * 100) 
      : 0;

    // 5. Streaks
    const currentStreak = await this.getStreak(userId);
    // Rough longest streak approximation (just for UI completeness, calculating exact longest streak needs full date sorting)
    let longestStreak = currentStreak;
    let tempStreak = 0;
    let lastDate: Date | null = null;
    
    const uniqueDates = [...new Set(allProgress.filter(p => p.learnedAt).map(p => p.learnedAt!.toISOString().split('T')[0]))].sort();
    
    for (let i = 0; i < uniqueDates.length; i++) {
      const currentDate = new Date(uniqueDates[i]);
      if (!lastDate) {
        tempStreak = 1;
      } else {
        const diffTime = Math.abs(currentDate.getTime() - lastDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          tempStreak++;
        } else if (diffDays > 1) {
          tempStreak = 1;
        }
      }
      if (tempStreak > longestStreak) {
        longestStreak = tempStreak;
      }
      lastDate = currentDate;
    }

    return {
      success: true,
      growthData,
      srsDistribution,
      topicsBreakdown,
      weakTopics,
      rates: {
        accuracyRate,
        successRate,
        retentionRate,
      },
      streaks: {
        currentStreak,
        longestStreak
      },
      masteredCount,
      totalLearned: allProgress.length
    };
  }

  // =====================================================
  // Quick Dictionary Search
  // =====================================================

  async quickSearch(userId: number, q: string, limit = 10) {
    const keyword = (q || "").trim();
    if (!keyword) {
      return { success: true, query: "", total: 0, items: [] };
    }

    const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 30);

    const words = await this.prisma.vocabulary.findMany({
      where: {
        OR: [
          { english: { contains: keyword, mode: "insensitive" } },
          { vietnamese: { contains: keyword, mode: "insensitive" } },
          { topic: { contains: keyword, mode: "insensitive" } },
        ],
      },
      take: safeLimit,
      orderBy: { english: "asc" },
      include: {
        progresses: {
          where: { userId },
          take: 1,
        },
      },
    });

    const items = words.map((w) => {
      const p = w.progresses[0];
      return {
        id: w.id,
        english: w.english,
        type: w.type,
        vietnamese: w.vietnamese,
        pronounce: w.pronounce,
        example: w.example,
        exampleVietnamese: w.exampleVietnamese,
        audioUrl: w.audioUrl,
        topic: w.topic,
        stage: w.stage,
        status: p?.status ?? "NEW",
        reviewLevel: p?.reviewLevel ?? 0,
        notes: p?.notes ?? null,
        customExample: p?.customExample ?? null,
      };
    });

    return {
      success: true,
      query: keyword,
      total: items.length,
      items,
    };
  }
}
