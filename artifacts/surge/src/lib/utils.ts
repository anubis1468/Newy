import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, isToday, isYesterday, formatDistanceToNow } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTimeRelative(dateString: string | undefined | null) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (isToday(date)) return format(date, "h:mm a");
  if (isYesterday(date)) return "Yesterday";
  return format(date, "MMM d");
}

export function formatFullDate(dateString: string | undefined | null) {
  if (!dateString) return "";
  return format(new Date(dateString), "MMM d, yyyy 'at' h:mm a");
}
