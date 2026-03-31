import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LogBox } from "react-native";
import { useEffect } from "react";
import { DarkThemeProvider } from "../context/ThemeContext";
import { MyListProvider } from "../contexts/MyListContext";
import { databaseService } from "../services/database";
import { notificationService } from "../services/notificationService";
import {
  setupNotifications,
  cleanupNotifications,
} from "../src/services/notificationSetup";
import { NotificationHandler } from "../components/NotificationHandler";
import { ProtectedRoute } from "../components/ProtectedRoute";
import { useNotificationStore } from "../store/useNotificationStore";
import { useAuthStore } from "../store/useAuthStore";
import notifee, { EventType } from "@notifee/react-native";
import { downloadService } from "../services/downloadService";
import {
  updateDownloadNotification,
  clearDownloadNotification,
} from "../services/downloadNotifications";

export default function RootLayout() {
  const { register, loadNotifications } = useNotificationStore();
  const { isAuthenticated, user } = useAuthStore();
  // Removed checkAuth from here - it's called in index.tsx to avoid duplicate calls

  // Register download notification handlers
  useEffect(() => {
    console.log(
      "[RootLayout] 🚀 Registering download notification handlers...",
    );

    const handleNotificationAction = async (
      actionId: string,
      contentId?: string,
    ) => {
      console.log(
        `[RootLayout] 📝 Handler called: action=${actionId}, contentId=${contentId}`,
      );

      if (!contentId) {
        console.warn("[RootLayout] Missing contentId in notification action");
        return;
      }

      // Mark that we're handling a notification action to prevent background audio from triggering
      downloadService.markNotificationAction();

      console.log(
        `[RootLayout] ⚙️ EXECUTING: ${actionId.toUpperCase()} for ${contentId}`,
      );

      try {
        switch (actionId) {
          case "pause":
            await downloadService.pauseDownload(contentId);
            console.log(`[RootLayout] ✓ Download PAUSED`);
            break;
          case "resume":
            await downloadService.resumeDownload(contentId);
            console.log(`[RootLayout] ✓ Download RESUMED`);
            break;
          case "cancel":
            await downloadService.cancelDownload(contentId);
            await clearDownloadNotification(contentId);
            console.log(`[RootLayout] ✓ Download CANCELLED`);
            return;
          default:
            console.warn(`[RootLayout] Unknown action: ${actionId}`);
            return;
        }

        // Note: No need to manually update notification here
        // The downloadService.emit() method automatically updates notifications
        // when pause/resume/cancel is called
        console.log(
          `[RootLayout] ✅ Action completed, notification will auto-update`,
        );
      } catch (error: any) {
        console.error(
          `[RootLayout] ❌ Failed to handle ${actionId}:`,
          error?.message || error,
        );
      }
    };

    // Register foreground handler
    console.log("[RootLayout] 📝 Setting up foreground event handler...");
    const unsubscribeForeground = notifee.onForegroundEvent(async (event) => {
      console.log(`[RootLayout] 📱 FOREGROUND event: ${event.type}`);
      if (event.type === EventType.ACTION_PRESS) {
        const actionId = event.detail?.pressAction?.id;
        const contentId = event.detail?.notification?.data?.contentId as
          | string
          | undefined;
        console.log(`[RootLayout] 👆 ACTION_PRESS: action="${actionId}"`);
        if (actionId && contentId) {
          await handleNotificationAction(actionId, contentId);
        }
      }
    });
    console.log("[RootLayout] ✅ Foreground handler registered");

    // Register background handler
    console.log("[RootLayout] 📝 Setting up background event handler...");
    notifee.onBackgroundEvent(async (event) => {
      console.log(`[RootLayout] 🔄 BACKGROUND event: ${event.type}`);
      if (event.type === EventType.ACTION_PRESS) {
        const actionId = event.detail?.pressAction?.id;
        const contentId = event.detail?.notification?.data?.contentId as
          | string
          | undefined;
        console.log(
          `[RootLayout] 👆 BACKGROUND ACTION_PRESS: action="${actionId}"`,
        );
        if (actionId && contentId) {
          await handleNotificationAction(actionId, contentId);
        }
      }
    });
    console.log("[RootLayout] ✅ Background handler registered");

    console.log(
      "[RootLayout] ✅ All download notification handlers registered successfully",
    );

    return () => {
      console.log("[RootLayout] 🧹 Cleaning up foreground handler");
      unsubscribeForeground();
    };
  }, []);

  useEffect(() => {
    LogBox.ignoreLogs(["Unable to activate keep awake"]);

    LogBox.ignoreLogs(["Unable to activate keep awake"]);

    // Initialize database on app start
    databaseService.initialize().catch((error) => {
      console.error("Failed to initialize database:", error);
    });

    // Setup notification system for media controls
    setupNotifications().catch((error) => {
      console.error("Failed to setup notifications:", error);
    });

    // Configure push notification channels (separate from media controls)
    notificationService.configureNotifications();

    // Load existing notifications
    loadNotifications().catch((error) => {
      console.error("Failed to load notifications:", error);
    });

    return () => {
      cleanupNotifications();
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    // Register for push notifications only after auth so /devices/register succeeds.
    register(user?.id).catch((error) => {
      if (
        !error?.message?.includes("Expo Go") &&
        !error?.message?.includes("development build")
      ) {
        console.error("Failed to register for notifications:", error);
      }
    });
  }, [isAuthenticated, user?.id, register]);

  return (
    <SafeAreaProvider>
      <DarkThemeProvider>
        <MyListProvider>
          <StatusBar style="light" />
          <ProtectedRoute>
            <NotificationHandler />
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="login" options={{ headerShown: false }} />
              <Stack.Screen name="signup" options={{ headerShown: false }} />
              <Stack.Screen name="settings" options={{ headerShown: false }} />
              <Stack.Screen name="plans" options={{ headerShown: false }} />
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            </Stack>
          </ProtectedRoute>
        </MyListProvider>
      </DarkThemeProvider>
    </SafeAreaProvider>
  );
}
