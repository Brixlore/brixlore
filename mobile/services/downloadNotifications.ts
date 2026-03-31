import { Platform } from "react-native";
import notifee, { AndroidImportance } from "@notifee/react-native";
import type { DownloadProgress } from "./downloadService";

const CHANNEL_ID = "downloads";
const SMALL_ICON = "ic_launcher";

let channelReady = false;

async function ensureChannel(): Promise<void> {
  if (channelReady || Platform.OS !== "android") return;
  console.log(
    "[DownloadNotifications] Creating notification channel with HIGH importance",
  );
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: "Downloads",
    importance: AndroidImportance.HIGH,
    sound: "default",
    vibration: true,
    allowBubbles: true,
  });
  channelReady = true;
}

function notificationId(contentId: string): string {
  return `download-${contentId}`;
}

function progressBody(progress: DownloadProgress): string {
  if (progress.status === "queued") return "Queued";
  if (progress.status === "paused") return "Paused";
  if (progress.status === "completed") return "Download complete";
  if (progress.status === "error") return "Download failed";
  return `Downloading • ${progress.progress}%`;
}

export async function updateDownloadNotification(
  progress: DownloadProgress,
): Promise<void> {
  if (Platform.OS !== "android") return;
  await ensureChannel();

  const isPaused = progress.status === "paused";
  const isQueued = progress.status === "queued";
  const isActive = progress.status === "downloading" || isQueued || isPaused;

  if (!isActive) return;

  const actions = isPaused
    ? [
        {
          title: "Resume",
          pressAction: { id: "resume" },
        },
        {
          title: "Cancel",
          pressAction: { id: "cancel" },
        },
      ]
    : [
        {
          title: "Pause",
          pressAction: { id: "pause" },
        },
        {
          title: "Cancel",
          pressAction: { id: "cancel" },
        },
      ];

  try {
    const contentIdStr = String(progress.contentId); // Ensure it's a string
    const notificationPayload = {
      id: notificationId(progress.contentId),
      title: progress.title ?? "Downloading",
      body: progressBody(progress),
      data: {
        contentId: contentIdStr,
      },
      android: {
        channelId: CHANNEL_ID,
        smallIcon: SMALL_ICON,
        color: "#E50914",
        ongoing: progress.status === "downloading" || isQueued,
        autoCancel: false,
        progress: {
          max: 100,
          current: Math.max(0, Math.min(100, progress.progress)),
          indeterminate: isQueued,
        },
        actions: actions.map((action) => ({
          title: action.title,
          pressAction: {
            id: action.pressAction.id,
            launchActivity: "default",
          },
          foreground: true,
          authorizationRequired: false,
        })),
      },
    };

    await notifee.displayNotification(notificationPayload);
  } catch (error: any) {
    console.warn(
      "[DownloadNotifications] Failed to display notification:",
      error?.message,
    );
  }
}

export async function clearDownloadNotification(
  contentId: string,
): Promise<void> {
  if (Platform.OS !== "android") return;
  await notifee.cancelNotification(notificationId(contentId));
}
