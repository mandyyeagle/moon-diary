
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { subscription, timezone, reminderTime } =
      typeof req.body === 'string'
        ? JSON.parse(req.body)
        : req.body || {};

    if (!subscription?.endpoint || !subscription?.keys) {
      return res.status(400).json({
        error: 'Invalid subscription',
      });
    }

    const supabaseUrl = process.env.SUPABASE_URL?.trim();
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!supabaseUrl || !supabaseKey) {
      console.error('Missing Supabase environment variables');

      return res.status(500).json({
        error: 'Supabase environment variables are missing',
      });
    }

    const response = await fetch(
      `${supabaseUrl.replace(/\/$/, '')}/rest/v1/push_subscriptions?on_conflict=subscription`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({
          subscription,
          timezone: timezone || 'Europe/Amsterdam',
          reminder_time: reminderTime || '11:11',
          enabled: true,
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();

      console.error('Supabase subscription error:', {
        status: response.status,
        response: errorText,
      });

      return res.status(500).json({
        error: 'Supabase error: ' + errorText,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Subscription saved',
    });
  } catch (error) {
    console.error('Subscribe handler error:', error);

    return res.status(500).json({
      error: error.message || 'Server error',
    });
  }
}
