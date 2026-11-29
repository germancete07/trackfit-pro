import {
  CalendarClock, CircleCheckBig, ClipboardList, Dumbbell, Flag, MessageCircle, Video, type LucideIcon,
} from "lucide-react";
import type { Notification } from "@/lib/types";

const ICONS: Record<Notification["type"], LucideIcon> = {
  session_logged: Dumbbell,
  correction_submitted: Video,
  correction_reviewed: CircleCheckBig,
  assignment_completed: Flag,
  session_rescheduled: CalendarClock,
  message_received: MessageCircle,
  routine_assigned: ClipboardList,
};

export function NotificationIcon({ type }: { type: Notification["type"] }) {
  const Icon = ICONS[type] ?? CircleCheckBig;
  return (
    <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
      <Icon className="h-4 w-4" aria-hidden />
    </span>
  );
}
