import { NextResponse } from "next/server";
import { AiProviderNotConfiguredError } from "@/lib/ai/config";
import { transcribeSpeechAudio } from "@/lib/ai/speech";

const MAX_AUDIO_BYTES = 8 * 1024 * 1024; // 8 MB

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const audioFile = formData.get("audio");
    const localeHint = String(formData.get("locale") || "hi");

    if (!(audioFile instanceof Blob)) {
      return NextResponse.json(
        { error: "Audio recording is required." },
        { status: 400 }
      );
    }

    if (audioFile.size === 0) {
      return NextResponse.json(
        { error: "Recorded audio was empty. Please speak again." },
        { status: 400 }
      );
    }

    if (audioFile.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: "Voice recording exceeds the 8 MB limit." },
        { status: 413 }
      );
    }

    const arrayBuffer = await audioFile.arrayBuffer();
    const result = await transcribeSpeechAudio({
      audioBuffer: Buffer.from(arrayBuffer),
      mimeType: audioFile.type || "audio/webm",
      localeHint,
    });

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AiProviderNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, errorCode: err.errorCode },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not transcribe voice input.",
      },
      { status: 500 }
    );
  }
}
