"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

const TOOLS: Record<string, ComponentType> = {
  "image-compressor": dynamic(() => import("../../image-compressor/Compressor").then((m) => m.Compressor)),
  "compress-to-target-size": dynamic(() => import("../../compress-to-target-size/TargetSize").then((m) => m.TargetSize)),
  "bulk-renamer": dynamic(() => import("../../bulk-renamer/BulkRenamer").then((m) => m.BulkRenamer)),
  "duplicate-image-finder": dynamic(() => import("../../duplicate-image-finder/DuplicateFinder").then((m) => m.DuplicateFinder)),
  "watermark-studio": dynamic(() => import("../../watermark-studio/Tool").then((m) => m.WatermarkTool)),
  "add-text-to-image": dynamic(() => import("../../add-text-to-image/Tool").then((m) => m.AddTextTool)),
  "filters-and-adjustments": dynamic(() => import("../../filters-and-adjustments/Tool").then((m) => m.FiltersTool)),
  "borders-and-rounded-corners": dynamic(() => import("../../borders-and-rounded-corners/Tool").then((m) => m.BordersTool)),
  "grain-and-vignette": dynamic(() => import("../../grain-and-vignette/Tool").then((m) => m.GrainVignetteTool)),
  "image-resizer": dynamic(() => import("../../image-resizer/Tool").then((m) => m.Tool)),
  "image-cropper": dynamic(() => import("../../image-cropper/Tool").then((m) => m.Tool)),
  "rotate-flip-and-straighten": dynamic(() => import("../../rotate-flip-and-straighten/Tool").then((m) => m.Tool)),
  "social-media-resizer": dynamic(() => import("../../social-media-resizer/Tool").then((m) => m.Tool)),
  "passport-and-id-photo-maker": dynamic(() => import("../../passport-and-id-photo-maker/Tool").then((m) => m.Tool)),
  "photo-print-layout": dynamic(() => import("../../photo-print-layout/Tool").then((m) => m.Tool)),
  "heic-to-jpg": dynamic(() => import("../../heic-to-jpg/Tool").then((m) => m.HeicToJpgTool)),
  "photo-kb-size-for-forms": dynamic(() => import("../../photo-kb-size-for-forms/Tool").then((m) => m.FormPhotoKbTool)),
  "signature-resizer": dynamic(() => import("../../signature-resizer/Tool").then((m) => m.SignatureResizerTool)),
  "photo-and-signature-combiner": dynamic(() => import("../../photo-and-signature-combiner/Tool").then((m) => m.PhotoSignatureCombinerTool)),
  "webp-to-png-jpg": dynamic(() => import("../../webp-to-png-jpg/Tool").then((m) => m.WebpConverterTool)),
  "add-background-to-png": dynamic(() => import("../../add-background-to-png/Tool").then((m) => m.AddBackgroundPngTool)),
  "make-image-square": dynamic(() => import("../../make-image-square/Tool").then((m) => m.MakeSquareTool)),
  "trim-transparent-png": dynamic(() => import("../../trim-transparent-png/Tool").then((m) => m.TrimPngTool)),
  "batch-image-resizer": dynamic(() => import("../../batch-image-resizer/Tool").then((m) => m.BatchResizerTool)),
  "make-color-transparent": dynamic(() => import("../../make-color-transparent/Tool").then((m) => m.ColorTransparentTool)),
  "visa-photo-checker": dynamic(() => import("../../visa-photo-checker/Tool").then((m) => m.VisaCheckerTool)),
  "avif-converter": dynamic(() => import("../../avif-converter/Tool").then((m) => m.AvifConverterTool)),
  "sharpen-and-denoise": dynamic(() => import("../../sharpen-and-denoise/Tool").then((m) => m.SharpenDenoiseTool)),
  "grayscale-for-printing": dynamic(() => import("../../grayscale-for-printing/Tool").then((m) => m.GrayscalePrintTool)),
  "extend-image-canvas": dynamic(() => import("../../extend-image-canvas/Tool").then((m) => m.ExtendCanvasTool)),
  "bmp-ico-converter": dynamic(() => import("../../bmp-ico-converter/Tool").then((m) => m.BmpIcoTool)),
  "photo-grid-overlay": dynamic(() => import("../../photo-grid-overlay/Tool").then((m) => m.PhotoGridTool)),
};

export function LocaleToolClient({ slug }: { slug: string }) {
  const Comp = TOOLS[slug];
  if (!Comp) return null;
  return <Comp />;
}
