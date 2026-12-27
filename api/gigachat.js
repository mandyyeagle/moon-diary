import calendar from "../src/data/astroCalendar.json" with { type: "json" };
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Метод не поддерживается' });
  }

  try {
    if (!process.env.GROQ_API_KEY) {
      console.error('GROQ_API_KEY не найден');
      return res.status(500).json({ error: 'Не настроен ключ Groq' });
    }

    const date = /^\d{4}-\d{2}-\d{2}$/.test(req.body?.date || '') ? req.body.date : new Date().toISOString().slice(0,10);
    const day = calendar[date];
    const history = (Array.isArray(req.body?.messages) ? req.body.messages : []).filter(m => ['user','assistant'].includes(m.role) && typeof m.content === 'string').slice(-16).map(m => ({role:m.role,content:m.content.slice(0,6000)}));
    if (!history.length) return res.status(400).json({error:'Нет сообщения'});
    const system = `Ты — МУУН, помощник по самопознанию. Отвечай по-русски, грамотно, прямо на вопрос, обычно 2–5 коротких связанных предложений. Не повторяй мысли, избегай лишней поэзии. Дай один конкретный совет, если уместно. Не выдумывай астрономические данные и не обещай событий. Астрология — символическая интерпретация, не научный прогноз. Не ставь диагнозы. Дата пользователя: ${date}. Данные на 12:00 UTC: ${day ? JSON.stringify(day) : 'нет данных; не угадывай'}. Если спрашивают о другой дате, не переноси эти данные на неё. События указаны в UTC. Проверь связность ответа.`;
    const response = await fetch(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'openai/gpt-oss-120b',
          messages: [{role:"system",content:system}, ...history],
          temperature: 0.3,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Ошибка ответа Groq:', data);
      return res.status(response.status).json(data);
    }

    return res.status(200).json(data);

  } catch (error) {
    console.error('Ошибка Groq:', error);
    return res.status(500).json({ error: 'Ошибка соединения с Groq' });
  }
}