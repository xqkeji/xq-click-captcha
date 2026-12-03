import { PointRecorder, type CaptchaContext, type TrackPoint } from 'xq-captcha-core';
import { SEL } from '../core/selectors';
import type { MarkerRenderer } from './marker-renderer';
import type { Ripple } from './ripple';

/** 画布边缘外的点击容差（图片像素）。 */
const EDGE_SLACK = 10;
/** 后端未下发 char_count 时要求的点击数。 */
const DEFAULT_CHAR_COUNT = 4;

/**
 * 点选验证码输入。坐标换算到图片像素后累计，达到本轮要求的个数即请求内核提交。
 * 采集与计时用 core 的 PointRecorder：不预先 begin，t 以首次点击为 0 点，
 * 与后端 ClickTimingValidator 的口径一致。
 *
 * 能否作答只问内核的 `ctx.acceptsInput()`（图片就绪且轮次 ready），本类不维护输入锁。
 */
export class ClickHandler {
  private readonly recorder = new PointRecorder();
  private charCount = DEFAULT_CHAR_COUNT;
  private listener: ((event: MouseEvent) => void) | null = null;

  constructor(
    private readonly ctx: CaptchaContext,
    private readonly markers: MarkerRenderer,
    private readonly ripple: Ripple,
  ) {}

  get samples(): TrackPoint[] {
    return this.recorder.samples;
  }

  /** 本轮要点几个字（出图数据下发）。 */
  expect(count: number | undefined): void {
    this.charCount = count || DEFAULT_CHAR_COUNT;
  }

  attach(): void {
    const canvas = this.ctx.dom.query<HTMLCanvasElement>(SEL.image);

    if (!canvas || this.listener) {
      return;
    }

    this.listener = (event) => this.handle(event);
    canvas.addEventListener('click', this.listener);
  }

  detach(): void {
    const canvas = this.ctx.dom.query<HTMLCanvasElement>(SEL.image);

    if (canvas && this.listener) {
      canvas.removeEventListener('click', this.listener);
    }

    this.listener = null;
  }

  reset(): void {
    this.recorder.reset();
  }

  private handle(event: MouseEvent): void {
    const { state } = this.ctx;

    if (!this.ctx.acceptsInput()) {
      return;
    }

    const canvas = event.currentTarget as HTMLCanvasElement;
    const rect = canvas.getBoundingClientRect();

    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const x = Math.round(((event.clientX - rect.left) * canvas.width) / rect.width);
    const y = Math.round(((event.clientY - rect.top) * canvas.height) / rect.height);
    const { imgWidth, imgHeight } = state;

    if (x < -EDGE_SLACK || x > imgWidth + EDGE_SLACK || y < -EDGE_SLACK || y > imgHeight + EDGE_SLACK) {
      return;
    }

    const safeX = Math.max(0, Math.min(x, imgWidth));
    const safeY = Math.max(0, Math.min(y, imgHeight));
    this.recorder.record(safeX, safeY);

    const count = this.recorder.samples.length;

    this.markers.mark(safeX, safeY, count);
    this.ripple.at(event.clientX, event.clientY);

    if (count >= this.charCount) {
      this.ctx.commit();
    }
  }
}
