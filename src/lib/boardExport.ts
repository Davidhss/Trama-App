import { toCanvas } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { CanvasNode } from '../types';

export type BoardExportFormat = 'png' | 'pdf';
export type BoardExportBackground = 'dark-grid' | 'dark' | 'transparent';
export type BoardExportQuality = 'standard' | 'hd' | 'ultra';
export type BoardExportPdfLayout = 'fit' | 'a4';
export type BoardExportScope = 'all' | 'selection';

export interface NodeDimMap {
  [nodeId: string]: { width: number; height: number };
}

export interface BoardExportBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  padding: number;
}

export interface BoardExportOptions {
  worldEl: HTMLElement;
  nodes: CanvasNode[];
  nodeDims: NodeDimMap;
  selectedNodeIds: string[];
  boardTitle: string;
  folderName?: string | null;
  format: BoardExportFormat;
  background: BoardExportBackground;
  quality: BoardExportQuality;
  pdfLayout: BoardExportPdfLayout;
  scope: BoardExportScope;
  includeHeader: boolean;
}

const MAX_CANVAS_DIM = 10000;
const MAX_CANVAS_AREA = 48_000_000;
const HEADER_LOGICAL_HEIGHT = 68;

export function slugifyFilename(name: string): string {
  const cleaned = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'lousa-estrategica';
}

export function computeBoardExportBounds(
  nodes: CanvasNode[],
  nodeDims: NodeDimMap,
  padding = 72
): BoardExportBounds {
  if (nodes.length === 0) {
    return {
      minX: 0,
      minY: 0,
      maxX: 1200,
      maxY: 720,
      width: 1200,
      height: 720,
      padding,
    };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const node of nodes) {
    const w = nodeDims[node.id]?.width ?? node.width ?? 280;
    const h = nodeDims[node.id]?.height ?? node.height ?? 180;
    if (node.x < minX) minX = node.x;
    if (node.y < minY) minY = node.y;
    if (node.x + w > maxX) maxX = node.x + w;
    if (node.y + h > maxY) maxY = node.y + h;
  }

  const contentW = Math.max(320, maxX - minX);
  const contentH = Math.max(220, maxY - minY);

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.ceil(contentW + padding * 2),
    height: Math.ceil(contentH + padding * 2),
    padding,
  };
}

export function computeSafeExportResolution(
  bounds: BoardExportBounds,
  quality: BoardExportQuality,
  includeHeader: boolean
): { scale: number; pixelWidth: number; pixelHeight: number } {
  const targetScale = quality === 'ultra' ? 3 : quality === 'hd' ? 2 : 1;
  const totalLogicalW = bounds.width;
  const totalLogicalH = bounds.height + (includeHeader ? HEADER_LOGICAL_HEIGHT : 0);

  const dimScaleCap = MAX_CANVAS_DIM / Math.max(totalLogicalW, totalLogicalH);
  const areaScaleCap = Math.sqrt(MAX_CANVAS_AREA / Math.max(1, totalLogicalW * totalLogicalH));
  const scale = Math.max(1, Math.min(targetScale, dimScaleCap, areaScaleCap));

  return {
    scale,
    pixelWidth: Math.round(totalLogicalW * scale),
    pixelHeight: Math.round(totalLogicalH * scale),
  };
}

function drawDotGrid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  scale: number
) {
  const step = 28 * scale;
  const radius = Math.max(1, 1.05 * scale);
  const tileSize = Math.max(8, Math.round(step));

  const patternCanvas = document.createElement('canvas');
  patternCanvas.width = tileSize;
  patternCanvas.height = tileSize;
  const pCtx = patternCanvas.getContext('2d');
  if (!pCtx) return;

  pCtx.fillStyle = 'rgba(161, 161, 170, 0.22)';
  pCtx.beginPath();
  pCtx.arc(tileSize / 2, tileSize / 2, radius, 0, Math.PI * 2);
  pCtx.fill();

  const pattern = ctx.createPattern(patternCanvas, 'repeat');
  if (!pattern) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function drawExportHeader(
  ctx: CanvasRenderingContext2D,
  width: number,
  headerHeight: number,
  scale: number,
  boardTitle: string,
  folderName?: string | null
) {
  ctx.save();

  // Header background
  ctx.fillStyle = '#121212';
  ctx.fillRect(0, 0, width, headerHeight);

  // Subtle bottom divider
  ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.fillRect(0, headerHeight - Math.max(1, scale), width, Math.max(1, scale));

  const padX = 32 * scale;
  const centerY = headerHeight / 2;

  // Left: client/board name + optional folder label
  const displayTitle = boardTitle.trim() || 'Lousa Estratégica';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  if (folderName && folderName.trim()) {
    ctx.font = `600 ${Math.round(11 * scale)}px "DM Sans", ui-sans-serif, system-ui, sans-serif`;
    ctx.fillStyle = '#a1a1aa';
    ctx.fillText(folderName.trim().toUpperCase(), padX, centerY - 12 * scale);

    ctx.font = `700 ${Math.round(19 * scale)}px "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif`;
    ctx.fillStyle = '#fafafa';
    ctx.fillText(displayTitle, padX, centerY + 10 * scale);
  } else {
    ctx.font = `700 ${Math.round(20 * scale)}px "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif`;
    ctx.fillStyle = '#fafafa';
    ctx.fillText(displayTitle, padX, centerY);
  }

  // Right: date & brand
  const dateLabel = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  ctx.textAlign = 'right';
  ctx.font = `600 ${Math.round(13 * scale)}px "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif`;
  ctx.fillStyle = '#e4e4e7';
  ctx.fillText('Trama', width - padX, centerY - 9 * scale);

  ctx.font = `500 ${Math.round(11 * scale)}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.fillStyle = '#71717a';
  ctx.fillText(dateLabel, width - padX, centerY + 10 * scale);

  ctx.restore();
}

export async function renderBoardToCanvas(
  options: BoardExportOptions
): Promise<{ canvas: HTMLCanvasElement; width: number; height: number }> {
  const {
    worldEl,
    nodes,
    nodeDims,
    selectedNodeIds,
    boardTitle,
    folderName,
    format,
    background,
    quality,
    scope,
    includeHeader,
  } = options;

  const selectedSet = new Set(selectedNodeIds);
  const useSelection = scope === 'selection' && selectedSet.size > 0;
  const targetNodes = useSelection
    ? nodes.filter((n) => selectedSet.has(n.id))
    : nodes;

  if (targetNodes.length === 0) {
    throw new Error('A lousa não possui blocos para exportar.');
  }

  const bounds = computeBoardExportBounds(targetNodes, nodeDims, 72);
  const { scale } = computeSafeExportResolution(bounds, quality, includeHeader);

  const filter = (domNode: Node) => {
    if (domNode instanceof HTMLElement || domNode instanceof SVGElement) {
      const ds = domNode.dataset;
      if (ds?.exportIgnore === 'true') return false;
      if (useSelection) {
        if (ds?.exportNodeId && !selectedSet.has(ds.exportNodeId)) {
          return false;
        }
        if (
          ds?.exportEdgeFrom &&
          ds?.exportEdgeTo &&
          (!selectedSet.has(ds.exportEdgeFrom) || !selectedSet.has(ds.exportEdgeTo))
        ) {
          return false;
        }
      }
    }
    return true;
  };

  const captureOptions = {
    width: bounds.width,
    height: bounds.height,
    pixelRatio: scale,
    cacheBust: false,
    backgroundColor: undefined as string | undefined,
    filter: filter as (node: HTMLElement) => boolean,
    style: {
      transform: `translate(${-bounds.minX + bounds.padding}px, ${-bounds.minY + bounds.padding}px) scale(1)`,
      transformOrigin: '0 0',
      width: `${bounds.width}px`,
      height: `${bounds.height}px`,
      position: 'relative',
      left: '0px',
      top: '0px',
      margin: '0px',
      overflow: 'visible',
    },
  };

  let capturedCanvas: HTMLCanvasElement;
  try {
    capturedCanvas = await toCanvas(worldEl, captureOptions);
  } catch {
    // Fallback if cross-origin stylesheet font inlining fails in some browsers
    capturedCanvas = await toCanvas(worldEl, {
      ...captureOptions,
      skipFonts: true,
    });
  }

  const headerH = includeHeader ? Math.round(HEADER_LOGICAL_HEIGHT * scale) : 0;
  const outW = capturedCanvas.width;
  const outH = capturedCanvas.height + headerH;

  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = outW;
  finalCanvas.height = outH;
  const ctx = finalCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível inicializar o contexto gráfico para exportação.');
  }

  const effectiveBg: BoardExportBackground =
    format === 'pdf' && background === 'transparent' ? 'dark-grid' : background;

  if (effectiveBg === 'dark-grid' || effectiveBg === 'dark') {
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, outW, outH);
    if (effectiveBg === 'dark-grid') {
      drawDotGrid(ctx, 0, headerH, outW, capturedCanvas.height, scale);
    }
  }

  // Draw the rendered strategy board
  ctx.drawImage(capturedCanvas, 0, headerH);

  // Draw optional presentation header on top
  if (includeHeader && headerH > 0) {
    drawExportHeader(ctx, outW, headerH, scale, boardTitle, folderName);
  }

  return { canvas: finalCanvas, width: outW, height: outH };
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Falha ao gerar arquivo PNG.'));
      },
      'image/png',
      1
    );
  });
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportBoardAsPng(options: BoardExportOptions): Promise<string> {
  const { canvas } = await renderBoardToCanvas({ ...options, format: 'png' });
  const blob = await canvasToBlob(canvas);
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `${slugifyFilename(options.boardTitle)}-${dateStr}.png`;
  triggerDownload(blob, filename);
  return filename;
}

export async function copyBoardAsPng(options: BoardExportOptions): Promise<void> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard ||
    typeof ClipboardItem === 'undefined'
  ) {
    throw new Error('Seu navegador não permite copiar imagens diretamente.');
  }
  const { canvas } = await renderBoardToCanvas({ ...options, format: 'png' });
  const blob = await canvasToBlob(canvas);
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
}

export async function exportBoardAsPdf(options: BoardExportOptions): Promise<string> {
  const { canvas, width, height } = await renderBoardToCanvas({
    ...options,
    format: 'pdf',
  });
  const dataUrl = canvas.toDataURL('image/png', 1);
  const orientation = width >= height ? 'landscape' : 'portrait';
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `${slugifyFilename(options.boardTitle)}-${dateStr}.pdf`;

  if (options.pdfLayout === 'fit') {
    // Proportional presentation canvas in mm (longest edge capped nicely for crisp digital viewing)
    const aspect = width / Math.max(1, height);
    const maxEdgeMm = 420;
    const minEdgeMm = 180;
    let pageW: number;
    let pageH: number;
    if (aspect >= 1) {
      pageW = maxEdgeMm;
      pageH = Math.max(minEdgeMm * 0.65, pageW / aspect);
    } else {
      pageH = maxEdgeMm;
      pageW = Math.max(minEdgeMm * 0.65, pageH * aspect);
    }

    const pdf = new jsPDF({
      orientation,
      unit: 'mm',
      format: [pageW, pageH],
      compress: true,
    });

    pdf.setFillColor(9, 9, 11);
    pdf.rect(0, 0, pageW, pageH, 'F');
    pdf.addImage(dataUrl, 'PNG', 0, 0, pageW, pageH, undefined, 'FAST');
    pdf.save(filename);
    return filename;
  }

  // Standard A4 layout (centered with balanced margins on dark presentation sheet)
  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const availW = pageW - margin * 2;
  const availH = pageH - margin * 2;
  const ratio = Math.min(availW / width, availH / height);
  const drawW = width * ratio;
  const drawH = height * ratio;
  const offsetX = (pageW - drawW) / 2;
  const offsetY = (pageH - drawH) / 2;

  pdf.setFillColor(9, 9, 11);
  pdf.rect(0, 0, pageW, pageH, 'F');
  pdf.addImage(dataUrl, 'PNG', offsetX, offsetY, drawW, drawH, undefined, 'FAST');
  pdf.save(filename);
  return filename;
}
