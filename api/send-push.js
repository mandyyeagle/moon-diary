
import webpush from "web-push";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    // Защита от посторонних запросов
    const secret = process.env.PUSH_CRON_SECRET;
    const authHeader = req.headers.authorization;

    if (!secret || authHeader !== `Bearer ${secret}`) {
      return res.status(401).json({
        error: "Unauthorized"
      });
    }

    // Проверяем настройки
    const {
      VAPID_PUBLIC_KEY,
      VAPID_PRIVATE_KEY,
      VAPID_SUBJECT,
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY
    } = process.env;

    if (
      !VAPID_PUBLIC_KEY ||
      !VAPID_PRIVATE_KEY ||
      !VAPID_SUBJECT ||
      !SUPABASE_URL ||
      !SUPABASE_SERVICE_ROLE_KEY
    ) {
      return res.status(500).json({
        error: "Server environment variables are missing"
      });
    }

    webpush.setVapidDetails(
      VAPID_SUBJECT,
      VAPID_PUBLIC_KEY,
      VAPID_PRIVATE_KEY
    );

    // Получаем активные подписки из Supabase
    const dbResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/push_subscriptions?select=id,subscription,timezone,reminder_time&enabled=eq.true`,
      {
        headers: {
          apikey: SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
        }
      }
    );

    if (!dbResponse.ok) {
      const error = await dbResponse.text();
      console.error("Supabase error:", error);

      return res.status(500).json({
        error: "Could not load subscriptions"
      });
    }

    const subscriptions = await dbResponse.json();

    // Текст уведомления
    const body =
      typeof req.body === "string"
        ? JSON.parse(req.body || "{}")
        : req.body || {};

    const payload = JSON.stringify({
      title: body.title || "МУУН 🌙",
      body: body.message || "твой совет дня уже ждёт тебя",
      url: body.url || "/"
    });

    let sent = 0;
    let failed = 0;

    // Отправляем уведомления
    for (const item of subscriptions) {
      try {
        await webpush.sendNotification(
          item.subscription,
          payload
        );

        sent++;
      } catch (error) {
        failed++;

        console.error(
          "Push error for subscription:",
          item.id,
          error.statusCode,
          error.message
        );

        // Удаляем недействительные подписки
        if (error.statusCode === 404 || error.statusCode === 410) {
          await fetch(
            `${SUPABASE_URL}/rest/v1/push_subscriptions?id=eq.${item.id}`,
            {
              method: "DELETE",
              headers: {
                apikey: SUPABASE_SERVICE_ROLE_KEY,
                Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
              }
            }
          );
        }
      }
    }

    return res.status(200).json({
      success: true,
      total: subscriptions.length,
      sent,
      failed
    });

  } catch (error) {
    console.error("Push sending error:", error);

    return res.status(500).json({
      error: "Push sending failed"
    });
  }
}
