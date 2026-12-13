import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface AiResult {
  text: string;
  provider: string;
  fallback: boolean;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(private readonly config: ConfigService) {}

  async generateText(
    prompt: string,
    systemPrompt = 'Kamu adalah asisten wisata Kabupaten XYZ yang ramah, ringkas, dan akurat.',
  ): Promise<AiResult> {
    const provider = this.config
      .get<string>('AI_PROVIDER', 'groq')
      .toLowerCase();
    const apiKey = this.config.get<string>('AI_API_KEY', '').trim();

    if (!apiKey) {
      return {
        text: 'Mode AI belum memakai API key (fallback lokal aktif).',
        provider: 'fallback',
        fallback: true,
      };
    }

    try {
      if (provider === 'gemini') {
        return await this.callGemini(apiKey, prompt, systemPrompt);
      }
      return await this.callGroq(apiKey, prompt, systemPrompt);
    } catch (error) {
      this.logger.warn(`Gagal memanggil AI (${provider}): ${String(error)}`);
      return {
        text: 'Layanan AI sedang sibuk, menampilkan hasil berdasarkan aturan sistem.',
        provider: 'fallback',
        fallback: true,
      };
    }
  }

  private async callGroq(
    apiKey: string,
    prompt: string,
    systemPrompt: string,
  ): Promise<AiResult> {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        temperature: 0.6,
      }),
    });

    if (!res.ok) {
      throw new Error(`Groq HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim() ?? '';
    return { text, provider: 'groq', fallback: false };
  }

  private async callGemini(
    apiKey: string,
    prompt: string,
    systemPrompt: string,
  ): Promise<AiResult> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const text =
      data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
    return { text, provider: 'gemini', fallback: false };
  }
}