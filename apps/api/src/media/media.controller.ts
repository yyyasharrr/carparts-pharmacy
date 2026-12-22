import { Controller, Get, Header, Param, StreamableFile } from "@nestjs/common";
import { ApiExcludeController } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";
import { MediaService } from "./media.service.js";

@ApiExcludeController()
@SkipThrottle()
@Controller("media")
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Get(":file")
  @Header("Cache-Control", "public, max-age=31536000, immutable")
  @Header("X-Content-Type-Options", "nosniff")
  async read(@Param("file") file: string): Promise<StreamableFile> {
    const asset = await this.media.read(file);
    return new StreamableFile(asset.bytes, { type: asset.mimeType, length: asset.bytes.length });
  }
}
