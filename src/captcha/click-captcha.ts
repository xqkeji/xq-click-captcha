import {
  BaseCaptcha,
  CanvasAdapter,
  CanvasSurface,
  type CaptchaContext,
  type CaptchaData,
  type CaptchaHooks,
  type TrackPoint,
} from 'xq-captcha-core';
import { resolveOptions, type Options } from './core/options';
import { BOUND_ATTR, CLS, SEL } from './core/selectors';
import { ClickHandler } from './click/click-handler';
import { MarkerRenderer } from './click/marker-renderer';
import { Ripple } from './click/ripple';
import { buildModal, LOADING_SPEC } from './ui/template';

const HOOKS: CaptchaHooks = {
  logPrefix: 'xq-click-captcha',
  type: 'click',
  defaultOptions: resolveOptions({}),
  shell: {
    modal: SEL.modal,
    content: SEL.content,
    shakeClass: CLS.shake,
    messages: { msgOk: SEL.msgOk, msgError: SEL.msgError },
    refresh: SEL.refresh,
    hint: SEL.hint,
    boundAttr: BOUND_ATTR,
  },
  loading: LOADING_SPEC,
  // 通过态沿用实心 btn-success（摘掉 btn-outline-primary），呼吸点类名是本包自有的。
  trigger: {
    selector: SEL.trigger,
    classes: { ripple: CLS.triggerPulse, success: 'btn-success', successSolid: true },
  },
};

/**
 * 点选类型的适配器：画布几何、序号标记、波纹与点击输入。
 * 弹窗骨架、加载遮罩、反馈条、守卫与轮次状态机全部由 core 提供，
 * 背景图的渲染仪式走 `CanvasAdapter`，答案通过 `ctx.commit()` 交回内核，本类不直接发校验请求。
 */
class ClickAdapter extends CanvasAdapter {
  private markers!: MarkerRenderer;
  private ripple!: Ripple;
  private click!: ClickHandler;

  override bindContext(ctx: CaptchaContext): void {
    super.bindContext(ctx);
    // core 只有一张背景画布；换图时用 visibility 收起，舞台高度才不会塌。
    this.canvas = new CanvasSurface(ctx.dom, ctx.state, { selectors: [SEL.image], hide: 'visibility' });
    this.markers = new MarkerRenderer(ctx.dom, this.canvas);
    this.ripple = new Ripple(ctx.dom);
    this.click = new ClickHandler(ctx, this.markers, this.ripple);
  }

  buildModal(): HTMLElement {
    return buildModal(this.ctx.options as Options);
  }

  override attach(): void {
    super.attach();
    this.click.attach();
  }

  override detach(): void {
    super.detach();
    this.click.detach();
  }

  override destroy(): void {
    this.markers.dispose();
  }

  reset(): void {
    this.click.reset();
    this.markers.clear();
  }

  /**
   * 换图前的清理刻意不调 `super.prepareRefresh()`：默认实现里的 reset()
   * 会立刻抹掉徽标，而这里要让上一轮的点位淡出 260ms 再清空。
   */
  override prepareRefresh(): void {
    this.click.reset();
    this.markers.fadeOut();
    this.ripple.clear();
    this.clearCanvas();
  }

  /**
   * 画布以 `.w-100` 铺满模态内容盒，`scale` 取决于弹窗真正定稿后的显示宽度：
   * 首绘时 Bootstrap 还没补滚动条宽度，折算基准会偏，`shown` 之后重测一次才对。
   * 标记层用百分比定位，跟着盒子走，不需要重画。
   */
  override onShown(): void {
    this.canvas.measure();
  }

  async render(data: CaptchaData): Promise<void> {
    this.click.expect(data.char_count);
    this.ctx.setHint(data.hint ?? (this.ctx.options as Options).hintText);
    const image = await this.paintBackground(data);

    if (!image) {
      // 解码在途时已换图：晚到的清理会抹掉新一轮已点的标记，什么都不做才对。
      return;
    }

    this.markers.clear();
    this.markReady();
  }

  collectAnswer(): Record<string, unknown> {
    return { points: this.click.samples };
  }

  override markFailures(): void {
    this.markers.markErrors(this.click.samples);
  }

  /** 本轮已采集的点击坐标。 */
  get points(): TrackPoint[] {
    return this.click.samples;
  }
}

/**
 * 文字点选验证码前端门面。
 * 公开 API 与轮次状态机由 xq-captcha-core 的 BaseCaptcha 提供。
 */
export class ClickCaptcha extends BaseCaptcha<ClickAdapter> {
  constructor(options: Partial<Options> = {}) {
    super(new ClickAdapter(), HOOKS, options);
  }

  /** 本轮已采集的点击坐标（图片像素系），供宿主演示与自测查看。 */
  getClickPoints(): TrackPoint[] {
    return this.adapter.points;
  }
}
