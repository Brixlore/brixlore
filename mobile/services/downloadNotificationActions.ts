import notifee, { EventType } from "@notifee/react-native";
import { downloadService } from "./downloadService";
import {
  updateDownloadNotification,
  clearDownloadNotification,
} from "./downloadNotifications";

console.log(
  "[DownloadNotificationActions] 🚀 Module loading - registering Notifee handlers NOW",
);

async function handleActionPress(
  actionId: string,
  contentId?: string,
): Promise<void> {
  if (!contentId) {
    console.warn(
      "[DownloadNotificationActions] Missing contentId in action press",
    );
    return;
  }

  console.log(
    `[DownloadNotificationActions] ⚙️  EXECUTING: ${actionId.toUpperCase()} for ${contentId}`,
  );

  try {
    switch (actionId) {
      case "pause":
        await downloadService.pauseDownload(contentId);
        console.log(`[DownloadNotificationActions] ✓ Download PAUSED`);
        break;
      case "resume":
        await downloadService.resumeDownload(contentId);
        console.log(`[DownloadNotificationActions] ✓ Download RESUMED`);
        break;
      case "cancel":
        await downloadService.cancelDownload(contentId);
        await clearDownloadNotification(contentId);
        console.log(`[DownloadNotificationActions] ✓ Download CANCELLED`);
        return; // Don't update notification after cancel
      default:
        console.warn(
          `[DownloadNotificationActions] Unknown action: ${actionId}`,
        );
        return;
    }

    // Small delay to allow service state to update
    await new Promise((resolve) => setTimeout(resolve, 100));

    const progress = downloadService.getProgress(contentId);
    if (progress) {
      console.log(
        `[DownloadNotificationActions] 🔄 Refreshing notification: ${progress.status} (${progress.progress}%)`,
      );
      await updateDownloadNotification(progress);
    }
  } catch (error: any) {
    console.error(
      `[DownloadNotificationActions] ❌ Failed to handle ${actionId}:`,
      error?.message || error,
    );
  }
}

// ─── Register Handlers at Module Load Time (SYNCHRONOUSLY) ────────────────
console.log(
  "[DownloadNotificationActions] 📝 Registering FOREGROUND handler...",
);
notifee.onForegroundEvent(async (event) => {
  console.log(
    `[DownloadNotificationActions] 📱 FOREGROUND: event type = ${event.type}`,
  );

  if (event.type === EventType.ACTION_PRESS) {
    const actionId = event.detail?.pressAction?.id;
    const contentId = event.detail?.notification?.data?.contentId as
      | string
      | undefined;

    console.log(
      `[DownloadNotificationActions] 👆 ACTION_PRESS: action="${actionId}", contentId="${contentId}"`,
    );

    if (actionId && contentId) {
      try {
        await handleActionPress(actionId, contentId);
      } catch (error) {
        console.error(
          "[DownloadNotificationActions] Error in foreground action:",
          error,
        );
      }
    }
  }
});
console.log("[DownloadNotificationActions] ✅ FOREGROUND handler registered");

console.log(
  "[DownloadNotificationActions] 📝 Registering BACKGROUND handler...",
);
notifee.onBackgroundEvent(async (event) => {
  console.log(
    `[DownloadNotificationActions] 🔄 BACKGROUND: event type = ${event.type}`,
  );

  if (event.type === EventType.ACTION_PRESS) {
    const actionId = event.detail?.pressAction?.id;
    const contentId = event.detail?.notification?.data?.contentId as
      | string
      | undefined;

    console.log(
      `[DownloadNotificationActions] 👆 ACTION_PRESS: action="${actionId}", contentId="${contentId}"`,
    );

    if (actionId && contentId) {
      try {
        await handleActionPress(actionId, contentId);
      } catch (error) {
        console.error(
          "[DownloadNotificationActions] Error in background action:",
          error,
        );
      }
    }
  }
});
console.log("[DownloadNotificationActions] ✅ BACKGROUND handler registered");

console.log(
  "[DownloadNotificationActions] 🎯 READY: All handlers initialized and listening for notification actions",
);
