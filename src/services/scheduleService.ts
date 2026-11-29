import { BusinessHours } from "../models/businessHours";

export interface MexicoCityDateTime {
  dayOfWeek: number;
  timeString: string;
}

export function getMexicoCityDateTime(baseDate: Date = new Date()): MexicoCityDateTime {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Mexico_City",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    weekday: "short"
  });

  const parts = formatter.formatToParts(baseDate);
  const map: Record<string, string> = {};
  for (const part of parts) {
    map[part.type] = part.value;
  }

  const hour = (map.hour === "24" ? "00" : map.hour).padStart(2, "0");
  const minute = map.minute.padStart(2, "0");
  const second = map.second.padStart(2, "0");

  const weekdayMap: Record<string, number> = {
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
    Sun: 7
  };

  return {
    dayOfWeek: weekdayMap[map.weekday] || 1,
    timeString: hour + ":" + minute + ":" + second
  };
}

export class ScheduleService {
  isEstablishmentOpen(businessHours: BusinessHours[], referenceDate: Date = new Date()): boolean {
    if (!businessHours || businessHours.length === 0) {
      return false;
    }

    const { dayOfWeek, timeString } = getMexicoCityDateTime(referenceDate);

    const todayHours = businessHours.find((h) => h.dayOfWeek === dayOfWeek);

    if (todayHours && !todayHours.isClosed && todayHours.opensAt && todayHours.closesAt) {
      const opensAt = todayHours.opensAt;
      const closesAt = todayHours.closesAt;

      if (opensAt < closesAt) {
        if (timeString >= opensAt && timeString < closesAt) {
          return true;
        }
      } else if (opensAt > closesAt) {
        if (timeString >= opensAt) {
          return true;
        }
      }
    }

    const previousDay = dayOfWeek === 1 ? 7 : dayOfWeek - 1;
    const yesterdayHours = businessHours.find((h) => h.dayOfWeek === previousDay);

    if (
      yesterdayHours &&
      !yesterdayHours.isClosed &&
      yesterdayHours.opensAt &&
      yesterdayHours.closesAt
    ) {
      if (yesterdayHours.opensAt > yesterdayHours.closesAt) {
        if (timeString < yesterdayHours.closesAt) {
          return true;
        }
      }
    }

    return false;
  }
}