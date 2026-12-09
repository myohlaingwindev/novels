import { autoTranslate } from "@/controllers/auto-translate";

export function POST(request: Request): Promise<Response> {
  return autoTranslate(request);
}
