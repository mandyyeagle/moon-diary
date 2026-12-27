
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      error: 'Метод не поддерживается',
    });
  }

  try {
    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({
        error: 'Не настроен ключ Groq',
      });
    }

    const { audioBase64, mimeType } = req.body || {};

    if (!audioBase64 || !mimeType) {
      return res.status(400).json({
        error: 'Аудиофайл не получен',
      });
    }

    // Защита от слишком больших файлов.
    if (audioBase64.length > 6_000_000) {
      return res.status(413).json({
        error: 'Голосовое сообщение слишком большое',
      });
    }

    const audioBuffer = Buffer.from(audioBase64, 'base64');

    const extension = mimeType.includes('mp4')
      ? 'mp4'
      : mimeType.includes('ogg')
        ? 'ogg'
        : 'webm';

    const formData = new FormData();

    formData.append(
      'file',
      new Blob([audioBuffer], { type: mimeType }),
      `voice.${extension}`
    );

    formData.append('model', 'whisper-large-v3-turbo');
    formData.append('language', 'ru');
    formData.append('response_format', 'json');

    const response = await fetch(
      'https://api.groq.com/openai/v1/audio/transcriptions',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        },
        body: formData,
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Ошибка распознавания Groq:', data);

      return res.status(response.status).json({
        error: 'Не удалось распознать голосовое сообщение',
      });
    }

    return res.status(200).json({
      text: data.text || '',
    });

  } catch (error) {
    console.error('Ошибка обработки голосового сообщения:', error);

    return res.status(500).json({
      error: 'Ошибка обработки аудио',
    });
  }
}
