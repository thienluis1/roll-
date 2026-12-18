import { analyzeFoodLocally } from './local-food-ai.mjs';

function buildPrompt(declaredFoodName, declaredGroup) {
  return [
    'You are a strict food verification & anti-fraud inspector for a Vietnamese lunch app.',
    `The user claims this live-camera photo shows the dish: "${declaredFoodName}" (category: "${declaredGroup}").`,
    'Analyze the photo carefully for ALL 7 checks:',
    '1. is_food: Does the image genuinely show real edible food/drink?',
    '2. detected_food: Short accurate name of the food visible (in Vietnamese when recognizable, else empty string).',
    '3. declared_food_match: Does the visible food plausibly match the user-declared dish and category?',
    '4. confidence: Number between 0 and 1 for your overall assessment confidence.',
    '5. image_quality: One of "clear", "blurry", "too_dark", "obstructed".',
    '6. suspected_screen_or_stock: True if you see screen moiré patterns, monitor/phone bezels, browser/UI overlays, watermarks, commercial studio plating typical of Internet/menu stock photos, or obvious synthetic/edited composite artifacts.',
    '7. rejection_reason: Concise explanation in Vietnamese if rejected or uncertain, else empty string.',
    'Return ONLY valid JSON matching exactly:',
    '{"is_food":boolean,"detected_food":string,"declared_food_match":boolean,"confidence":number,"image_quality":"clear"|"blurry"|"too_dark"|"obstructed","suspected_screen_or_stock":boolean,"rejection_reason":string}',
  ].join('\n');
}

function normalizeVisionPayload(raw) {
  const quality = ['clear', 'blurry', 'too_dark', 'obstructed'].includes(raw?.image_quality)
    ? raw.image_quality
    : 'blurry';
  const confidenceNum = Number(raw?.confidence);
  return {
    is_food: Boolean(raw?.is_food),
    detected_food: typeof raw?.detected_food === 'string' ? raw.detected_food.trim().slice(0, 120) : '',
    declared_food_match: Boolean(raw?.declared_food_match),
    confidence: Number.isFinite(confidenceNum) ? Math.min(1, Math.max(0, confidenceNum)) : 0,
    image_quality: quality,
    suspected_screen_or_stock: Boolean(raw?.suspected_screen_or_stock),
    rejection_reason: typeof raw?.rejection_reason === 'string' ? raw.rejection_reason.trim().slice(0, 240) : '',
  };
}

function extractJsonObject(text) {
  if (typeof text !== 'string') throw new Error('Empty AI response');
  const trimmed = text.trim();
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('Non-JSON AI response');
  return JSON.parse(trimmed.slice(start, end + 1));
}

export async function analyzeFoodWithAI({
  db,
  imageBuffer,
  imageMime,
  declaredFoodName,
  declaredGroup,
  aiConfig,
  fetchImpl = globalThis.fetch,
}) {
  if (!aiConfig || aiConfig.provider === 'none') {
    return {
      ok: false,
      code: 'AI_VISION_NOT_CONFIGURED',
      message:
        'Chưa cấu hình AI Vision trên máy chủ.',
    };
  }

  if (aiConfig.provider === 'local_self_trained') {
    return analyzeFoodLocally({
      db,
      imageBuffer,
      imageMime,
      declaredFoodName,
      declaredGroup,
    });
  }

  const prompt = buildPrompt(declaredFoodName, declaredGroup);
  const base64 = imageBuffer.toString('base64');

  try {
    if (aiConfig.provider === 'gemini') {
      if (!aiConfig.geminiKey) {
        return {
          ok: false,
          code: 'AI_VISION_NOT_CONFIGURED',
          message: 'Thiếu GEMINI_API_KEY trên máy chủ.',
        };
      }
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        aiConfig.model || 'gemini-2.0-flash'
      )}:generateContent?key=${encodeURIComponent(aiConfig.geminiKey)}`;

      const res = await fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: imageMime, data: base64 } },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!res.ok) {
        return {
          ok: false,
          code: 'AI_VISION_UPSTREAM_ERROR',
          message: `AI Vision service returned HTTP ${res.status}.`,
        };
      }

      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = normalizeVisionPayload(extractJsonObject(text));
      return { ok: true, provider: `gemini:${aiConfig.model}`, result: parsed };
    }

    // OpenAI or OpenAI-compatible Vision API
    const apiKey = aiConfig.provider === 'openai_compatible' ? aiConfig.compatKey : aiConfig.openaiKey;
    if (!apiKey) {
      return {
        ok: false,
        code: 'AI_VISION_NOT_CONFIGURED',
        message: 'Thiếu OPENAI_API_KEY hoặc AI_VISION_API_KEY trên máy chủ.',
      };
    }

    const endpoint = `${aiConfig.baseUrl}/chat/completions`;
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: aiConfig.model || 'gpt-4o-mini',
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: `data:${imageMime};base64,${base64}`, detail: 'low' } },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      return {
        ok: false,
        code: 'AI_VISION_UPSTREAM_ERROR',
        message: `AI Vision service returned HTTP ${res.status}.`,
      };
    }

    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content || '';
    const parsed = normalizeVisionPayload(extractJsonObject(text));
    return { ok: true, provider: `${aiConfig.provider}:${aiConfig.model}`, result: parsed };
  } catch (err) {
    return {
      ok: false,
      code: 'AI_VISION_UNREACHABLE',
      message: err instanceof Error ? err.message : 'AI Vision request failed.',
    };
  }
}
