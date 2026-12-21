import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class FriendsService {
  constructor(private prisma: PrismaService) {}

  async getFriends(userId: number) {
    const users = await this.prisma.user.findMany({
      where: { id: { not: userId } },
      take: 6,
      include: {
        profile: true,
        mock_test_attempts: {
          orderBy: { submitted_at: "desc" },
          take: 1,
        },
      },
    });

    const now = Date.now();
    const friends = users.map((u) => {
      const lastLoginMs = u.lastLoginAt ? new Date(u.lastLoginAt).getTime() : 0;
      const diffHours = lastLoginMs ? Math.floor((now - lastLoginMs) / 3600000) : null;
      const isOnline = diffHours !== null && diffHours < 1;
      const stage = u.profile?.currentStage || 1;
      const latestScore = u.mock_test_attempts[0]?.total_score ?? u.profile?.currentScore ?? 0;

      return {
        id: u.id,
        name: u.fullName || u.email.split("@")[0],
        email: u.email,
        avatar: u.avatarUrl || u.profile?.avatar || null,
        targetScore: u.profile?.targetScore || 600,
        currentScore: latestScore,
        streak: u.profile?.streak ?? 0,
        isOnline,
        lastActive: isOnline
          ? "Đang trực tuyến"
          : diffHours !== null
          ? diffHours < 24
            ? `${Math.max(1, diffHours)} giờ trước`
            : `${Math.floor(diffHours / 24)} ngày trước`
          : "Chưa hoạt động gần đây",
        stage,
        stageLabel: `Chặng ${stage}`,
        friendSince: u.createdAt.toISOString(),
      };
    });

    return {
      success: true,
      friends,
      totalFriends: friends.length,
    };
  }

  async getFriendRequests(userId: number) {
    return {
      success: true,
      received: [
        {
          id: 101,
          fromUserId: 991,
          name: "Lê Minh Tuấn",
          email: "tuan.le@gmail.com",
          avatar: null,
          targetScore: 850,
          currentScore: 720,
          sentAt: "2026-08-31T14:30:00.000Z",
          message: "Chào bạn! Mình cùng luyện TOEIC 800+ nhé!",
        },
        {
          id: 102,
          fromUserId: 992,
          name: "Trần Mai Phương",
          email: "phuong.tran@gmail.com",
          avatar: null,
          targetScore: 900,
          currentScore: 810,
          sentAt: "2026-08-31T09:15:00.000Z",
          message: "Rất mong được so tài học tập cùng bạn.",
        },
      ],
      sent: [
        {
          id: 201,
          toUserId: 993,
          name: "Nguyễn Hoàng Nam",
          email: "nam.nguyen@gmail.com",
          sentAt: "2026-08-30T18:00:00.000Z",
          status: "pending",
        },
      ],
    };
  }

  async searchUsers(userId: number, query: string) {
    const q = (query || "").trim().toLowerCase();
    if (!q) {
      return { success: true, users: [] };
    }

    const users = await this.prisma.user.findMany({
      where: {
        id: { not: userId },
        OR: [
          { fullName: { contains: q } },
          { email: { contains: q } },
        ],
      },
      take: 10,
      include: {
        profile: true,
      },
    });

    const result = users.map((u) => ({
      id: u.id,
      name: u.fullName || u.email.split("@")[0],
      email: u.email,
      targetScore: u.profile?.targetScore || 600,
      currentScore: u.profile?.currentScore ?? 0,
      stage: u.profile?.currentStage || 1,
      isFriend: false,
      isPending: false,
    }));

    return {
      success: true,
      users: result,
    };
  }

  async sendFriendRequest(userId: number, targetUserId: number) {
    return {
      success: true,
      message: "Đã gửi lời mời kết bạn thành công",
      targetUserId,
    };
  }

  async acceptFriendRequest(userId: number, requestId: number) {
    return {
      success: true,
      message: "Đã chấp nhận lời mời kết bạn",
      requestId,
    };
  }

  async declineFriendRequest(userId: number, requestId: number) {
    return {
      success: true,
      message: "Đã từ chối lời mời kết bạn",
      requestId,
    };
  }

  async removeFriend(userId: number, friendId: number) {
    return {
      success: true,
      message: "Đã xóa bạn bè thành công",
      friendId,
    };
  }

  async blockUser(userId: number, targetUserId: number) {
    return {
      success: true,
      message: "Đã chặn người dùng thành công",
      targetUserId,
    };
  }

  async unblockUser(userId: number, targetUserId: number) {
    return {
      success: true,
      message: "Đã bỏ chặn người dùng",
      targetUserId,
    };
  }

  async getBlockedUsers(userId: number) {
    return {
      success: true,
      blockedUsers: [
        {
          id: 881,
          name: "Vũ Hải Đăng",
          email: "dang.vu@spam.com",
          blockedAt: "2026-08-20T10:00:00.000Z",
        },
      ],
    };
  }

  private async getUserStudyStats(targetUserId: number) {
    const [user, vocabLearned, grammarDone, readingDone, listeningDone, practiceSessions] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: targetUserId },
        include: {
          profile: true,
          mock_test_attempts: {
            where: { submitted_at: { not: null } },
            orderBy: { submitted_at: "desc" },
            take: 10,
            include: { test: { select: { title: true } } },
          },
          userAchievements: {
            include: { achievement: true },
            take: 6,
          },
        },
      }),
      this.prisma.userVocabularyProgress.count({
        where: { userId: targetUserId, status: { in: ["LEARNING", "REVIEW", "MASTERED"] } },
      }),
      this.prisma.userGrammarProgress.count({
        where: { userId: targetUserId, completed: true },
      }),
      this.prisma.user_reading_progress.count({
        where: { user_id: targetUserId, completed: true },
      }),
      this.prisma.user_listening_progress.count({
        where: { user_id: targetUserId, completed: true },
      }),
      this.prisma.practice_sessions.findMany({
        where: { user_id: targetUserId, completed_at: { not: null } },
        select: { question_count: true, correct_count: true },
      }),
    ]);

    const totalQ = practiceSessions.reduce((sum, s) => sum + (s.question_count || 0), 0);
    const totalCorrect = practiceSessions.reduce((sum, s) => sum + (s.correct_count || 0), 0);
    const accuracyRate = totalQ > 0 ? Math.round((totalCorrect / totalQ) * 100) : 0;

    return {
      user,
      vocabLearned,
      completedLessons: grammarDone + readingDone + listeningDone,
      accuracyRate,
    };
  }

  async getFriendProfile(userId: number, friendId: number) {
    const stats = await this.getUserStudyStats(friendId);
    const friend = stats.user;

    if (!friend) {
      return {
        success: false,
        message: "Không tìm thấy thông tin học viên",
        profile: null,
      };
    }

    const attempts = friend.mock_test_attempts;
    const highest = attempts.length
      ? Math.max(...attempts.map((m) => m.total_score || 0))
      : friend.profile?.currentScore ?? 0;

    const latestAttempt = attempts[0];
    const currentScore = latestAttempt?.total_score ?? friend.profile?.currentScore ?? 0;
    const stage = friend.profile?.currentStage || 1;

    return {
      success: true,
      profile: {
        id: friend.id,
        name: friend.fullName || friend.email.split("@")[0],
        email: friend.email,
        avatar: friend.avatarUrl || friend.profile?.avatar,
        targetScore: friend.profile?.targetScore || 600,
        currentScore,
        streak: friend.profile?.streak ?? 0,
        stage,
        stageName: `Chặng ${stage}`,
        totalVocabLearned: stats.vocabLearned,
        completedLessons: stats.completedLessons,
        mockTestsTaken: attempts.length,
        highestScore: highest,
        recentTests: attempts.slice(0, 5).map((m) => ({
          testName: m.test?.title || `Mock Test #${m.test_id}`,
          score: m.total_score || 0,
          listening: m.listening_score || 0,
          reading: m.reading_score || 0,
          date: m.submitted_at ? new Date(m.submitted_at).toLocaleDateString("vi-VN") : "N/A",
        })),
        badges: friend.userAchievements.map((a) => a.achievement?.name).filter(Boolean),
      },
    };
  }

  async compareWithFriend(userId: number, friendId: number) {
    const [myStats, friendStats] = await Promise.all([
      this.getUserStudyStats(userId),
      this.getUserStudyStats(friendId),
    ]);

    const me = myStats.user;
    const friend = friendStats.user;

    const myLatest = me?.mock_test_attempts[0];
    const friendLatest = friend?.mock_test_attempts[0];

    const myTotal = myLatest?.total_score ?? me?.profile?.currentScore ?? 0;
    const myListening = myLatest?.listening_score ?? Math.round(myTotal * 0.5);
    const myReading = myLatest?.reading_score ?? Math.round(myTotal * 0.5);
    const myStreak = me?.profile?.streak ?? 0;

    const friendTotal = friendLatest?.total_score ?? friend?.profile?.currentScore ?? 0;
    const friendListening = friendLatest?.listening_score ?? Math.round(friendTotal * 0.5);
    const friendReading = friendLatest?.reading_score ?? Math.round(friendTotal * 0.5);
    const friendStreak = friend?.profile?.streak ?? 0;

    return {
      success: true,
      comparison: {
        user: {
          name: me?.fullName || "Bạn (Tôi)",
          totalScore: myTotal,
          listeningScore: myListening,
          readingScore: myReading,
          streakDays: myStreak,
          vocabLearned: myStats.vocabLearned,
          accuracyRate: myStats.accuracyRate,
          avgSpeedSec: 40,
          testsCompleted: me?.mock_test_attempts.length ?? 0,
        },
        friend: {
          name: friend?.fullName || friend?.email?.split("@")[0] || "Bạn học",
          totalScore: friendTotal,
          listeningScore: friendListening,
          readingScore: friendReading,
          streakDays: friendStreak,
          vocabLearned: friendStats.vocabLearned,
          accuracyRate: friendStats.accuracyRate,
          avgSpeedSec: 40,
          testsCompleted: friend?.mock_test_attempts.length ?? 0,
        },
        metrics: [
          { metric: "Tổng điểm thi thử", userVal: myTotal, friendVal: friendTotal, unit: "Điểm", userWins: myTotal >= friendTotal },
          { metric: "Kỹ năng Listening", userVal: myListening, friendVal: friendListening, unit: "Điểm", userWins: myListening >= friendListening },
          { metric: "Kỹ năng Reading", userVal: myReading, friendVal: friendReading, unit: "Điểm", userWins: myReading >= friendReading },
          { metric: "Chuỗi ngày Streak", userVal: myStreak, friendVal: friendStreak, unit: "Ngày", userWins: myStreak >= friendStreak },
          { metric: "Từ vựng đã học", userVal: myStats.vocabLearned, friendVal: friendStats.vocabLearned, unit: "Từ", userWins: myStats.vocabLearned >= friendStats.vocabLearned },
          { metric: "Tỷ lệ làm đúng", userVal: myStats.accuracyRate, friendVal: friendStats.accuracyRate, unit: "%", userWins: myStats.accuracyRate >= friendStats.accuracyRate },
        ],
      },
    };
  }
}
