import { NextResponse } from "next/server";
import { AiProviderNotConfiguredError } from "@/lib/ai/config";
import { synthesizeSpeechAudio, TtsUnavailableError } from "@/lib/ai/speech";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      text?: string;
      locale?: string;
      speed?: number;
    };

    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text) {
      return NextResponse.json(
        { error: "Text is required for speech output." },
        { status: 400 }
      );
    }

    const result = await synthesizeSpeechAudio({
      text,
      locale: body.locale ?? "en",
      speed: typeof body.speed === "number" ? body.speed : 1.0,
    });

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AiProviderNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, errorCode: err.errorCode },
        { status: err.statusCode }
      );
    }
    if (err instanceof TtsUnavailableError) {
      return NextResponse.json(
        { error: err.message, errorCode: "TTS_UNAVAILABLE" },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Text-to-speech failed.",
      },
      { status: 500 }
    );
  }
}
