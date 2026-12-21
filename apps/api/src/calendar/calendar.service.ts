import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

const ICS_DAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

const CATEGORY_META: Record<string, { category: string; color: string; path: string }> = {
  vocabulary: { category: "Vocabulary", color: "red", path: "/dashboard/vocabulary" },
  listening: { category: "Listening", color: "blue", path: "/dashboard/listening" },
  reading: { category: "Reading", color: "emerald", path: "/dashboard/reading" },
  grammar: { category: "Grammar", color: "purple", path: "/dashboard/grammar" },
  test: { category: "Mock Test", color: "amber", path: "/dashboard/mock-test" },
};

@Injectable()
export class CalendarService {
  constructor(private readonly prisma: PrismaService) {}

  private buildNextOccurrence(dayOfWeek: number, timeStr: string): Date {
    const [hoursStr, minsStr] = (timeStr || "08:00").split(":");
    const hours = Number(hoursStr) || 8;
    const mins = Number(minsStr) || 0;
    const now = new Date();
    const result = new Date(now);
    const diff = (dayOfWeek - now.getDay() + 7) % 7;
    result.setDate(now.getDate() + diff);
    result.setHours(hours, mins, 0, 0);
    return result;
  }

  private formatIcsUtc(date: Date): string {
    return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  }

  async getEvents(userId: number) {
    const [schedules, tasks, reminderSetting] = await Promise.all([
      this.prisma.studySchedule.findMany({
        where: { userId },
        orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
      }),
      this.prisma.dailyTask.findMany({
        where: { userId, completed: false },
        orderBy: { taskDate: "asc" },
        take: 10,
      }),
      this.prisma.studyReminderSetting.findUnique({
        where: { userId },
      }),
    ]);

    const events: any[] = [];

    for (const s of schedules) {
      const meta = CATEGORY_META[s.sessionType?.toLowerCase()] || {
        category: s.sessionType || "Study",
        color: "blue",
        path: "/dashboard",
      };
      const start = this.buildNextOccurrence(s.dayOfWeek, s.startTime);
      const end = this.buildNextOccurrence(s.dayOfWeek, s.endTime);
      if (end <= start) {
        end.setMinutes(start.getMinutes() + 45);
      }
      const icsDay = ICS_DAYS[s.dayOfWeek] || "MO";

      events.push({
        id: `sched-${s.id}`,
        title: s.title,
        description: `Phiên học ${meta.category} (${s.startTime} - ${s.endTime}) trong thời khóa biểu cá nhân.`,
        location: `https://toeic-ai.vn${meta.path}`,
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        isRecurring: s.isRecurring,
        recurrenceRule: s.isRecurring ? `FREQ=WEEKLY;BYDAY=${icsDay}` : "",
        category: meta.category,
        color: meta.color,
      });
    }

    for (const t of tasks) {
      const start = new Date(t.taskDate);
      start.setHours(19, 0, 0, 0);
      const end = new Date(start.getTime() + (t.duration || 30) * 60 * 1000);

      events.push({
        id: `task-${t.id}`,
        title: t.title,
        description: t.notes || `Nhiệm vụ học tập dự kiến ${t.duration || 30} phút.`,
        location: "https://toeic-ai.vn/dashboard/planner",
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        isRecurring: false,
        recurrenceRule: "",
        category: "Planner",
        color: "emerald",
      });
    }

    // Provide smart default templates when user hasn't created any schedules/tasks yet
    if (events.length === 0) {
      const today = new Date();
      today.setHours(8, 0, 0, 0);
      const todayEnd = new Date(today.getTime() + 30 * 60 * 1000);
      const sundayStart = this.buildNextOccurrence(0, "08:00");
      const sundayEnd = new Date(sundayStart.getTime() + 120 * 60 * 1000);

      events.push(
        {
          id: "default-vocab",
          title: "Ôn tập Từ Vựng TOEIC Hàng Ngày (Daily Vocab)",
          description: "Ôn tập theo thuật toán ngắt quãng Spaced Repetition trên hệ thống BELLA TOEIC AI.",
          location: "https://toeic-ai.vn/dashboard/vocabulary",
          startDate: today.toISOString(),
          endDate: todayEnd.toISOString(),
          isRecurring: true,
          recurrenceRule: "FREQ=DAILY;INTERVAL=1",
          category: "Vocabulary",
          color: "red",
        },
        {
          id: "default-mock",
          title: "Thi Thử TOEIC Cuối Tuần (Weekly Mock Test)",
          description: "Thi thử đề thi chuẩn ETS 200 câu để kiểm tra tiến độ điểm số.",
          location: "https://toeic-ai.vn/dashboard/mock-test",
          startDate: sundayStart.toISOString(),
          endDate: sundayEnd.toISOString(),
          isRecurring: true,
          recurrenceRule: "FREQ=WEEKLY;BYDAY=SU",
          category: "Mock Test",
          color: "amber",
        }
      );
    }

    return {
      success: true,
      events,
      settings: {
        reminderMinutesBefore: reminderSetting?.snoozeMinutes ?? 15,
        syncVocabDrills: true,
        syncListeningSessions: true,
        syncReadingPassages: true,
        syncMockContests: true,
      },
    };
  }

  async getSyncUrls(userId: number) {
    const eventsData = await this.getEvents(userId);
    const primary = eventsData.events[0];
    const startIcs = primary ? this.formatIcsUtc(new Date(primary.startDate)) : "20260902T010000Z";
    const endIcs = primary ? this.formatIcsUtc(new Date(primary.endDate)) : "20260902T013000Z";

    const title = encodeURIComponent(primary?.title || "Ôn tập TOEIC AI Hàng Ngày");
    const details = encodeURIComponent(
      primary?.description || "Phiên học từ vựng và luyện đề tại https://toeic-ai.vn/dashboard"
    );
    const location = encodeURIComponent(primary?.location || "https://toeic-ai.vn/dashboard");

    const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&location=${location}&dates=${startIcs}/${endIcs}&recur=RRULE:FREQ=DAILY`;
    const outlookCalendarUrl = `https://outlook.live.com/calendar/0/deeplink/compose?subject=${title}&body=${details}&location=${location}&startdt=${encodeURIComponent(primary?.startDate || new Date().toISOString())}&enddt=${encodeURIComponent(primary?.endDate || new Date().toISOString())}`;
    const appleWebcalUrl = `webcal://api.toeic-ai.vn/calendar/feed/${userId}.ics`;

    return {
      success: true,
      urls: {
        googleCalendarUrl,
        outlookCalendarUrl,
        appleWebcalUrl,
        icalDownloadUrl: `/calendar/export-ics`,
      },
    };
  }

  async generateIcsFile(userId: number): Promise<string> {
    const now = this.formatIcsUtc(new Date());
    const { events, settings } = await this.getEvents(userId);
    const reminderMins = settings?.reminderMinutesBefore || 15;

    const icsLines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//BELLA TOEIC AI//Study Calendar 1.0//VI",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:Lịch Học TOEIC AI 900+",
      "X-WR-TIMEZONE:Asia/Ho_Chi_Minh",
      "",
    ];

    for (const evt of events) {
      const startIcs = this.formatIcsUtc(new Date(evt.startDate));
      const endIcs = this.formatIcsUtc(new Date(evt.endDate));
      icsLines.push(
        "BEGIN:VEVENT",
        `UID:toeic-${evt.id}-${userId}@toeic-ai.vn`,
        `DTSTAMP:${now}`,
        `DTSTART:${startIcs}`,
        `DTEND:${endIcs}`,
      );
      if (evt.recurrenceRule) {
        icsLines.push(`RRULE:${evt.recurrenceRule}`);
      }
      icsLines.push(
        `SUMMARY:${evt.title}`,
        `DESCRIPTION:${evt.description}`,
        `LOCATION:${evt.location}`,
        "STATUS:CONFIRMED",
        "BEGIN:VALARM",
        `TRIGGER:-PT${reminderMins}M`,
        "ACTION:DISPLAY",
        `DESCRIPTION:Nhắc nhở: ${evt.title}`,
        "END:VALARM",
        "END:VEVENT",
        "",
      );
    }

    icsLines.push("END:VCALENDAR");
    return icsLines.join("\r\n");
  }
}
