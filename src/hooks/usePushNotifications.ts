import { useEffect, useRef } from "react";
import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

/**
 * Hook to register and handle Capacitor Push Notifications on native platforms.
 * On web, this is a no-op.
 */
export const usePushNotifications = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const registeredRef = useRef(false);

  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !user || registeredRef.current) return;

    const register = async () => {
      try {
        let permStatus = await PushNotifications.checkPermissions();

        if (permStatus.receive === "prompt") {
          permStatus = await PushNotifications.requestPermissions();
        }

        if (permStatus.receive !== "granted") {
          console.log("Push notification permission not granted");
          return;
        }

        await PushNotifications.register();
        registeredRef.current = true;
      } catch (err) {
        console.error("Push registration error:", err);
      }
    };

    // Listen for successful registration – save the token
    PushNotifications.addListener("registration", async (token) => {
      console.log("Push registration token:", token.value);
      // Save token to user's profile for later use with a push service
      await supabase
        .from("profiles")
        .update({ push_token: token.value } as any)
        .eq("user_id", user.id);
    });

    PushNotifications.addListener("registrationError", (err) => {
      console.error("Push registration error:", err.error);
    });

    // Handle received notifications while app is in foreground
    PushNotifications.addListener("pushNotificationReceived", (notification) => {
      console.log("Push received:", notification);
    });

    // Handle notification tap
    PushNotifications.addListener("pushNotificationActionPerformed", (action) => {
      const data = action.notification.data;
      if (data?.link) {
        navigate(data.link);
      } else {
        navigate("/notifications");
      }
    });

    register();

    return () => {
      PushNotifications.removeAllListeners();
    };
  }, [user, navigate]);
};
